// NFR-027 (exactly twelve tables) and NFR-022 (no personal-data column), checked
// on the schema the migrations really build: every migration is applied, in
// order, to an in-memory SQLite (D1 is SQLite) and the schema is read back.
// No SQL is parsed by regex, so table options, quoting, comments, AS SELECT
// and RENAME count exactly as SQLite counts them.
//
// Only `pnpm gates` imports this file. The per-edit hooks import
// gate-rules.mjs, so they never load node:sqlite.
import { DatabaseSync } from "node:sqlite";

/** @typedef {import("./gate-rules.mjs").Violation} Violation */

export const SCHEMA_TABLES = [
  "access",
  "checkins",
  "decorations",
  "favour_menu",
  "favours",
  "found",
  "habit_family",
  "plants",
  "purse",
  "push_subscriptions",
  "stock",
  "yard",
];

// Statements D1 refuses, and that would let a migration reach past the
// in-memory database (ATTACH and VACUUM INTO write files).
const OUT_OF_BOUNDS = new Set(["attach", "detach", "vacuum", "load_extension"]);
// Parameter markers. A migration binds nothing, and SQLite reads `$a(...)`
// and `@a::(...)` as one token whose brackets may hold quotes or comment
// markers, so refusing them keeps this scanner in step with SQLite.
const PARAMETER = /[$@:?]/;

/**
 * Read a SQL text the way SQLite tokenises it, in one left-to-right pass:
 * strings, quoted identifiers and comments are skipped as wholes (so a quote
 * inside a comment, or a comment marker inside a string, is read as SQLite
 * reads it). Returns the unquoted words (lowercased), the first parameter
 * marker if any, and the text split at top-level semicolons.
 * @param {string} sql
 */
export function scanSql(sql) {
  /** @type {string[]} */
  const words = [];
  /** @type {string[]} */
  const statements = [];
  /** @type {string | undefined} */
  let parameter;
  let i = 0;
  let start = 0;
  let word = "";
  const flush = () => {
    if (word) words.push(word.toLowerCase());
    word = "";
  };
  const skipTo = (/** @type {string} */ close) => {
    const end = sql.indexOf(close, i);
    i = end === -1 ? sql.length : end + close.length;
  };
  while (i < sql.length) {
    const c = sql[i] ?? "";
    const two = sql.slice(i, i + 2);
    if (two === "--") {
      flush();
      i += 2;
      skipTo("\n");
    } else if (two === "/*") {
      flush();
      i += 2;
      skipTo("*/");
    } else if (c === "'" || c === '"' || c === "`") {
      flush();
      // A doubled quote inside is an escaped quote, not the end.
      i += 1;
      for (;;) {
        const end = sql.indexOf(c, i);
        if (end === -1) {
          i = sql.length;
          break;
        }
        if (sql[end + 1] === c) {
          i = end + 2;
          continue;
        }
        i = end + 1;
        break;
      }
    } else if (c === "[") {
      flush();
      i += 1;
      skipTo("]");
    } else if (/[A-Za-z0-9_]/.test(c)) {
      word += c;
      i += 1;
    } else {
      flush();
      if (PARAMETER.test(c)) parameter ??= c;
      i += 1;
      if (c === ";") {
        statements.push(sql.slice(start, i));
        start = i;
      }
    }
  }
  flush();
  if (sql.slice(start).trim()) statements.push(sql.slice(start));
  return { words, parameter, statements };
}

// Personal data (NFR-022: email, name, phone, profile, address, birthday).
// Matched as fragments anywhere in the name, so username, e_mail, ip_address,
// date_of_birth and phone1 all fail. Deliberately wide: a guard that
// refuses `microphone_on` is cheaper than one that lets `full_name` through.
const PII_FRAGMENTS = [
  "mail",
  "phone",
  "birth",
  "surname",
  "nickname",
  "address",
  "name",
  "profile",
  "mobile",
  "bday",
];
// Too short to match as fragments (hotel, adobe): whole words, and dob also
// at the end of a word (userdob).
const PII_WORDS = new Set(["tel", "dob"]);

/** @param {string} column */
export function isPersonalDataColumn(column) {
  const lower = column.toLowerCase();
  const words = column
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(Boolean);
  return (
    PII_FRAGMENTS.some((f) => lower.includes(f)) ||
    words.some((w) => PII_WORDS.has(w) || w.endsWith("dob"))
  );
}

// The one column whose name says "phone" and holds no phone number: the sentence
// his phone shows for a favour (FRD §7.3, R-33). Named in full, so any other
// column with the word still fails.
const NOT_PERSONAL = new Set(["favour_menu.phone_line"]);

const PII_WHY =
  "The database stores no personal data: no email, name, phone, profile, address or birthday column (NFR-022).";

/** Every `table.column` the database holds: temp tables and generated columns included. */
function schemaColumns(db) {
  const tables = ["sqlite_master", "sqlite_temp_master"].flatMap((master) =>
    db
      .prepare(`SELECT name FROM ${master} WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`)
      .all()
      .map((r) => String(r.name)),
  );
  return {
    tables,
    columns: tables.flatMap((t) =>
      db
        .prepare("SELECT name FROM pragma_table_xinfo(?)")
        .all(t)
        .map((c) => ({ table: t, column: String(c.name) })),
    ),
  };
}

/**
 * Apply the migrations in order to a fresh in-memory SQLite, one statement at
 * a time, reading the schema after each. A personal-data column is reported
 * against the migration that added it, and stays reported if a later
 * statement drops it: applied migrations are never edited, so personal data
 * must never be written in the first place.
 * @param {{ path: string, text: string }[]} migrations
 * @returns {Violation[]}
 */
export function checkMigrations(migrations) {
  if (migrations.length === 0) return [];
  /** @type {Violation[]} */
  const found = [];
  const refuse = (
    /** @type {string} */ path,
    /** @type {string} */ what,
    /** @type {string} */ why,
  ) => {
    found.push({ rule: "NFR-027 migration", path, line: 0, found: what, why });
    return found;
  };
  const db = new DatabaseSync(":memory:");
  try {
    const seen = new Set();
    const readColumns = (/** @type {string} */ path) => {
      for (const { table, column } of schemaColumns(db).columns) {
        const key = `${table}.${column}`;
        if (seen.has(key)) continue;
        seen.add(key);
        if (isPersonalDataColumn(column) && !NOT_PERSONAL.has(key))
          found.push({ rule: "NFR-022 personal data", path, line: 0, found: key, why: PII_WHY });
      }
    };
    for (const { path, text } of [...migrations].sort((a, b) => a.path.localeCompare(b.path))) {
      const { words, parameter, statements } = scanSql(text);
      // G2 reads the raw text for DROP TABLE; a comment between the two
      // words hides it from that regex but not from SQLite, so check the
      // scanned words too (reported here only when the regex missed it).
      if (
        !/\bDROP\s+TABLE\b/i.test(text) &&
        words.some((w, i) => w === "drop" && words[i + 1] === "table")
      )
        found.push({
          rule: "G2 destructive migration",
          path,
          line: 0,
          found: "DROP TABLE (split by a comment)",
          why: "Migrations never drop a table (AGENTS.md, G2). Add a new migration that keeps the data.",
        });
      const banned = words.find((w) => OUT_OF_BOUNDS.has(w));
      if (banned)
        return refuse(
          path,
          banned.toUpperCase(),
          "D1 refuses this statement, and it reaches outside the database the gate checks.",
        );
      if (parameter)
        return refuse(
          path,
          parameter,
          "A migration binds no parameters; a parameter marker outside a string is refused so the gate reads the SQL as SQLite does.",
        );
      // A trigger body holds semicolons: keep adding pieces while SQLite
      // says the statement is not finished yet.
      let pending = "";
      for (const piece of statements) {
        pending += piece;
        try {
          db.exec(pending);
        } catch (e) {
          const message = e instanceof Error ? e.message : String(e);
          if (/incomplete input/.test(message)) continue;
          return refuse(
            path,
            message,
            "Every migration must apply to SQLite so the schema can be checked (NFR-027).",
          );
        }
        pending = "";
        readColumns(path);
      }
      if (pending.trim())
        return refuse(
          path,
          "incomplete input",
          "Every migration must apply to SQLite so the schema can be checked (NFR-027).",
        );
    }
    const got = [...new Set(schemaColumns(db).tables)].sort();
    if (got.join() !== SCHEMA_TABLES.join())
      found.push({
        rule: "NFR-027 twelve tables",
        path: "migrations/",
        line: 0,
        found: got.join(", "),
        why: `The schema is exactly ${SCHEMA_TABLES.join(", ")} (FRD §7, NFR-027). A new table is a decision in the FRD first.`,
      });
    return found;
  } finally {
    db.close();
  }
}
