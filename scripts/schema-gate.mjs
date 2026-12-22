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
const OUT_OF_BOUNDS = /\b(ATTACH|DETACH|VACUUM|load_extension)\b/i;
const stripCommentsAndStrings = (sql) =>
  sql
    .replace(/--[^\n]*/g, " ")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/'(?:[^']|'')*'/g, "''");

// Personal data (NFR-022: email, name, phone, profile, address, birthday).
// A fragment anywhere in the name: emailAddress, phone1, date_of_birth.
const PII_FRAGMENTS = ["email", "phone", "birth", "surname", "nickname", "address"];
// A whole word of the name: owner_name, user_profile, tel, dob.
const PII_WORDS = new Set(["name", "names", "profile", "profiles", "tel", "dob", "mobile"]);
// Names that only look like personal data. Adding one needs a reason here.
const NOT_PII = new Set([
  "endpoint_name", // never a person's name
  "profile_id", // a reference, not the profile itself
  "mobile_layout", // a layout flag
]);

/** @param {string} column */
export function isPersonalDataColumn(column) {
  const lower = column.toLowerCase();
  if (NOT_PII.has(lower)) return false;
  const words = column
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(Boolean);
  return PII_FRAGMENTS.some((f) => lower.includes(f)) || words.some((w) => PII_WORDS.has(w));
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
 * personal-data column is reported against the migration that added it.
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
      const banned = OUT_OF_BOUNDS.exec(stripCommentsAndStrings(text));
      if (banned) {
        found.push({
          rule: "NFR-027 migration",
          path,
          line: 0,
          found: banned[0],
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
