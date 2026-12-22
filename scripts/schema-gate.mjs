// NFR-027 (exactly six tables) and NFR-022 (no personal-data column), checked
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
  "habit_family",
  "plants",
  "push_subscriptions",
];

// Statements D1 refuses, and that would let a migration reach past the
// in-memory database (ATTACH and VACUUM INTO write files).
const OUT_OF_BOUNDS = new Set(["attach", "detach", "vacuum", "load_extension"]);

/**
 * The bare words of a SQL text, outside strings, quoted identifiers and
 * comments, in one left-to-right pass (so a quote inside a comment, or a
 * comment marker inside a string, is read the way SQLite reads it).
 */
export function sqlWords(sql) {
  const words = [];
  let i = 0;
  let word = "";
  const flush = () => {
    if (word) words.push(word.toLowerCase());
    word = "";
  };
  const skipTo = (close) => {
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
      i += 1;
    }
  }
  flush();
  return words;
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
];
// Too short to match as fragments (hotel, adobe): whole words, and dob also
// at the end of a word (userdob).
const PII_WORDS = new Set(["tel", "dob"]);
// Names that only look like personal data. Empty on purpose: add one only
// for a real column, with the reason beside it.
const NOT_PII = new Set([]);

/** @param {string} column */
export function isPersonalDataColumn(column) {
  const lower = column.toLowerCase();
  if (NOT_PII.has(lower)) return false;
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

const PII_WHY =
  "The database stores no personal data: no email, name, phone, profile, address or birthday column (NFR-022).";

/** Every `table.column` the database holds, temp tables included. */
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
        .prepare("SELECT name FROM pragma_table_info(?)")
        .all(t)
        .map((c) => ({ table: t, column: String(c.name) })),
    ),
  };
}

/**
 * Apply the migrations in order to a fresh in-memory SQLite. Each new
 * personal-data column is reported against the migration that added it, and
 * stays reported if a later migration drops it: applied migrations are never
 * edited, so personal data must never be written in the first place.
 * @param {{ path: string, text: string }[]} migrations
 * @returns {Violation[]}
 */
export function checkMigrations(migrations) {
  if (migrations.length === 0) return [];
  /** @type {Violation[]} */
  const found = [];
  const db = new DatabaseSync(":memory:");
  try {
    const seen = new Set();
    for (const { path, text } of [...migrations].sort((a, b) => a.path.localeCompare(b.path))) {
      const banned = sqlWords(text).find((w) => OUT_OF_BOUNDS.has(w));
      if (banned) {
        found.push({
          rule: "NFR-027 migration",
          path,
          line: 0,
          found: banned.toUpperCase(),
          why: "D1 refuses this statement, and it reaches outside the database the gate checks.",
        });
        return found;
      }
      try {
        db.exec(text);
      } catch (e) {
        found.push({
          rule: "NFR-027 migration",
          path,
          line: 0,
          found: e instanceof Error ? e.message : String(e),
          why: "Every migration must apply to SQLite so the schema can be checked (NFR-027).",
        });
        return found;
      }
      for (const { table, column } of schemaColumns(db).columns) {
        const key = `${table}.${column}`;
        if (seen.has(key)) continue;
        seen.add(key);
        if (isPersonalDataColumn(column))
          found.push({ rule: "NFR-022 personal data", path, line: 0, found: key, why: PII_WHY });
      }
    }
    const got = [...new Set(schemaColumns(db).tables)].sort();
    if (got.join() !== SCHEMA_TABLES.join())
      found.push({
        rule: "NFR-027 six tables",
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
