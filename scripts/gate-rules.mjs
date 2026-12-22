// The content gates (docs/ENGINEERING.md §4.1–4.2), as pure functions over
// (path, text). `scripts/gates.mjs` walks the repo with them; the Claude Code
// PreToolUse hook (`scripts/hooks/pre-edit.mjs`) runs the same rules on the
// text an edit is about to write. One definition, three callers.
import { DatabaseSync } from "node:sqlite";
import { inflateSync } from "node:zlib";
import ts from "typescript";

/** @typedef {{ rule: string, path: string, line: number, found: string, why: string }} Violation */

const CODE_EXT = /\.(ts|tsx|js|jsx|mjs|cjs|html)$/;
const HEX_EXT = /\.(css|html|ts|tsx|js|jsx|mjs|svg|json|webmanifest)$/;

/** Source that ships to the browser or the Worker. Tests and tooling are out. */
export const isShippedCode = (path) =>
  (path.startsWith("src/") || path.startsWith("public/") || path === "index.html") &&
  CODE_EXT.test(path);

/** Everything that can carry a colour into the rendered output. */
export const isColourSource = (path) =>
  (path.startsWith("src/") ||
    path.startsWith("public/") ||
    path.startsWith("dist/") ||
    path === "index.html" ||
    path === "vite.config.ts" ||
    path === "research/design/design-tokens.css") &&
  HEX_EXT.test(path);

/** Hand-written stylesheets, where a named colour keyword is a colour. */
const isAuthoredCss = (path) =>
  isColourSource(path) && !path.startsWith("dist/") && path.endsWith(".css");

/** Source whose strings can reach a screen or a notification. */
export const isUiSource = (path) =>
  (path.startsWith("src/") && /\.(ts|tsx)$/.test(path)) || path === "index.html";

export const isMigration = (path) => /^migrations\/.*\.sql$/.test(path);

/** Generated documents: edit research/<doc>/source/ and run build_report.py. */
export const isGeneratedDoc = (path) => /^research\/[^/]+\/[^/]+\.html$/.test(path);

// ── Text rules: a regex over shipped text, reported at the matching line ──
// Comments count too: a gate that a comment can trip is cheaper than one a
// commented-out call can slip past.

const COLOUR_WHY =
  "No pure black, white or red in the rendered output (AGENTS.md invariant 11, NFR-009). Use a token from design-tokens.css.";

/** @type {{ rule: string, applies: (path: string) => boolean, pattern: RegExp, why: string }[]} */
export const TEXT_RULES = [
  {
    rule: "G1 realtime",
    applies: isShippedCode,
    // WebSocket\w* also covers the Worker's WebSocketPair.
    pattern: /\bsetInterval\b|\bEventSource\b|\bWebSocket\w*|\bsendBeacon\b/g,
    why: "No realtime and no polling: one transport, plain HTTP request/response (AGENTS.md invariant 1; FR-081, FR-083, FR-128).",
  },
  {
    rule: "D15 effect hook",
    applies: isShippedCode,
    pattern: /\b(useEffect|useLayoutEffect|useInsertionEffect)\b/g,
    why: "Effect hooks are banned (AGENTS.md invariant 14, D15). Use useSyncExternalStore, an event handler or a ref callback.",
  },
  {
    rule: "NFR-009 colour",
    applies: isColourSource,
    // The three exact colours as hex (3-, 4-, 6- or 8-digit, opaque) or rgb().
    // Alpha forms (#0009) and transparent (#0000) are other colours.
    pattern:
      /#(?:000(?:000)?|fff(?:fff)?|f00(?:00)?|000f|ffff|f00f|000000ff|ffffffff|ff0000ff)(?![0-9a-f])|rgba?\(\s*(?:0[\s,]+0[\s,]+0|255[\s,]+255[\s,]+255|255[\s,]+0[\s,]+0)\s*(?:[,/]\s*(?:1|100%)\s*)?\)/gi,
    why: COLOUR_WHY,
  },
  {
    rule: "NFR-009 colour",
    applies: isAuthoredCss,
    // A keyword as a declaration value: `color: red`, `border: 1px solid white`.
    pattern: /:[^;{}]*?\b(?:black|white|red)\b(?![-\w])/gi,
    why: COLOUR_WHY,
  },
  {
    rule: "G2 destructive migration",
    applies: isMigration,
    pattern: /\bDROP\s+TABLE\b/gi,
    why: "Migrations never drop a table (AGENTS.md, G2). Add a new migration that keeps the data.",
  },
];

// ── NFR-010: the copy regex over user-visible strings ─────────────────────

// FRD NFR-010: behind, missed, failed, streak, owe, only \d of, sorry, oops,
// you failed. Word-bounded so "flower" and "power" stay legal.
export const COPY_PATTERN =
  /\b(behind|missed|failed|streak\w*|owe[sd]?|owing|only \d+ of|sorry|oops)\b/i;
const COPY_WHY =
  "No deficit, failure or comparison copy (AGENTS.md invariant 12, NFR-010). Use the approved copy in design §7.5.";

/** Every string literal, template literal and JSX text in a TS/TSX file. */
function uiStrings(path, text) {
  const kind = path.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, kind);
  /** @type {{ text: string, pos: number }[]} */
  const out = [];
  const visit = (node) => {
    if (ts.isTemplateExpression(node)) {
      // `only ${n} of 6` reads as "only 0 of 6": a digit stands in for each hole.
      const joined = node.head.text + node.templateSpans.map((s) => `0${s.literal.text}`).join("");
      out.push({ text: joined, pos: node.getStart(file) });
      node.templateSpans.forEach((s) => visit(s.expression));
      return;
    }
    const isModuleName =
      ts.isStringLiteral(node) &&
      (ts.isImportDeclaration(node.parent) || ts.isExportDeclaration(node.parent));
    if (
      !isModuleName &&
      (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isJsxText(node))
    ) {
      out.push({ text: node.text, pos: node.getStart(file) });
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return out.map((s) => ({
    text: s.text,
    line: file.getLineAndCharacterOfPosition(s.pos).line + 1,
  }));
}

/** Text and attribute values of an HTML file, tags stripped. */
function htmlStrings(text) {
  return text.split("\n").map((raw, i) => ({
    // Keep attribute values (title, aria-label, alt) and the text between tags.
    text: raw.replace(/<[^>]*>/g, (tag) =>
      [...tag.matchAll(/"([^"]*)"|'([^']*)'/g)].map((m) => ` ${m[1] ?? m[2] ?? ""} `).join(""),
    ),
    line: i + 1,
  }));
}

// ── Checks ────────────────────────────────────────────────────────────────

/**
 * Run every text rule that applies to `path` over `text`.
 * @returns {Violation[]}
 */
export function checkText(path, text) {
  /** @type {Violation[]} */
  const found = [];
  const lineAt = (index) => text.slice(0, index).split("\n").length;
  // CSS comments never render: blank them, keeping line numbers.
  const scanned = path.endsWith(".css")
    ? text.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "))
    : text;
  for (const r of TEXT_RULES) {
    if (!r.applies(path)) continue;
    // Over the whole text, so a match may span lines (DROP\nTABLE).
    for (const m of scanned.matchAll(r.pattern)) {
      found.push({ rule: r.rule, path, line: lineAt(m.index), found: m[0].trim(), why: r.why });
    }
  }
  if (isUiSource(path)) {
    const strings = path.endsWith(".html") ? htmlStrings(text) : uiStrings(path, text);
    for (const s of strings) {
      const m = COPY_PATTERN.exec(s.text);
      if (m) found.push({ rule: "NFR-010 copy", path, line: s.line, found: m[0], why: COPY_WHY });
    }
  }
  return found;
}

// ── G3: secrets in any tracked file ───────────────────────────────────────

const SECRET_PATTERNS = [
  /\bghp_[A-Za-z0-9]{36}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{40,}/,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  // KEY=value, KEY: value and "KEY": "value" (JSON, wrangler.jsonc).
  /\b(?:VAPID_PRIVATE_KEY|GITHUB_TOKEN|CLOUDFLARE_API_TOKEN|OWNER_TOKEN|VIEWER_TOKEN)["']?\s*[=:]\s*["']?[A-Za-z0-9_\-+/]{20,}/,
];

/** @returns {Violation[]} */
export function checkSecrets(path, text) {
  /** @type {Violation[]} */
  const found = [];
  text.split("\n").forEach((l, i) => {
    for (const p of SECRET_PATTERNS) {
      const m = p.exec(l);
      if (m)
        found.push({
          rule: "G3 secret",
          path,
          line: i + 1,
          found: `${m[0].slice(0, 12)}…`,
          why: "Secrets live in Wrangler secrets or GitHub secrets, never in a tracked file (G3).",
        });
    }
  });
  return found;
}

// ── G4 / G5: forbidden dependencies ───────────────────────────────────────

const AUTH = [
  /^auth$/,
  /^next-auth$/,
  /^@auth\//,
  /^@clerk\//,
  /^firebase(-admin)?$/,
  /^@supabase\//,
  /^lucia$/,
  /^better-auth$/,
  /^passport(-.*)?$/,
  /^auth0$/,
  /^@auth0\//,
];
const STATE = [
  /^zustand$/,
  /^redux$/,
  /^@reduxjs\//,
  /^react-redux$/,
  /^@tanstack\/react-query$/,
  /^react-query$/,
  /^jotai$/,
  /^mobx(-.*)?$/,
  /^valtio$/,
  /^recoil$/,
];

/** @returns {{ rule: string, why: string } | null} the gate a package name breaks, if any */
export function forbiddenPackage(name) {
  if (AUTH.some((p) => p.test(name)))
    return {
      rule: "G4 auth library",
      why: "No accounts and no auth libraries (AGENTS.md invariant 6, FR-057).",
    };
  if (STATE.some((p) => p.test(name)))
    return {
      rule: "G5 state library",
      why: "A hand-written store and useSyncExternalStore only (NFR-015).",
    };
  return null;
}

/** Quoted names in a package.json fragment that break G4/G5. @returns {Violation[]} */
export function checkPackageFragment(path, text) {
  return [...text.matchAll(/"(@?[\w.-]+(?:\/[\w.-]+)?)"\s*:/g)].flatMap((m) => {
    const hit = forbiddenPackage(m[1] ?? "");
    return hit ? [{ ...hit, path, line: 0, found: m[1] ?? "" }] : [];
  });
}

/** @returns {Violation[]} */
export function checkPackageJson(path, text) {
  const pkg = JSON.parse(text);
  /** @type {Violation[]} */
  const found = [];
  for (const section of [
    "dependencies",
    "devDependencies",
    "peerDependencies",
    "optionalDependencies",
  ]) {
    for (const name of Object.keys(pkg[section] ?? {})) {
      const hit = forbiddenPackage(name);
      if (hit) {
        const line = text.split("\n").findIndex((l) => l.includes(`"${name}"`)) + 1;
        found.push({ ...hit, path, line, found: name });
      }
    }
  }
  return found;
}

// ── NFR-009 in sprite PNGs: palette entries and opaque pixels ─────────────

const BANNED_RGB = new Set(["000000", "ffffff", "ff0000"]);
const hex = (r, g, b) => [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");

/** @returns {Violation[]} */
export function checkPng(path, buf) {
  const fail = (
    found,
    why = "A sprite uses pure black, white or red (NFR-009). Recolour it from the shared sprite palette.",
  ) => [{ rule: "NFR-009 colour", path, line: 0, found, why }];
  if (buf.readUInt32BE(0) !== 0x89504e47)
    return fail("not a PNG", "Could not read this PNG to check NFR-009.");
  let off = 8;
  let width = 0,
    height = 0,
    depth = 0,
    type = 0,
    interlace = 0;
  /** @type {Buffer | null} */ let plte = null;
  /** @type {Buffer | null} */ let trns = null;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const name = buf.toString("latin1", off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (name === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      depth = data[8] ?? 0;
      type = data[9] ?? 0;
      interlace = data[12] ?? 0;
    } else if (name === "PLTE") plte = data;
    else if (name === "tRNS") trns = data;
    else if (name === "IDAT") idat.push(data);
    off += 12 + len;
  }
  if (type === 3 && plte) {
    for (let i = 0; i * 3 + 2 < plte.length; i++) {
      const alpha = trns && i < trns.length ? trns[i] : 255;
      const c = hex(plte[i * 3] ?? 0, plte[i * 3 + 1] ?? 0, plte[i * 3 + 2] ?? 0);
      if (alpha !== 0 && BANNED_RGB.has(c)) return fail(`palette #${c}`);
    }
    return [];
  }
  if ((type !== 2 && type !== 6) || depth !== 8 || interlace !== 0)
    return fail(
      `PNG colour type ${type}, depth ${depth}, interlace ${interlace}`,
      "Sprites must be non-interlaced 8-bit RGB or RGBA (or indexed) PNGs so NFR-009 can be checked.",
    );
  const bpp = type === 6 ? 4 : 3;
  const stride = width * bpp;
  const raw = inflateSync(Buffer.concat(idat));
  const prev = Buffer.alloc(stride);
  const row = Buffer.alloc(stride);
  for (let y = 0; y < height; y++) {
    const base = y * (stride + 1);
    const filter = raw[base];
    for (let x = 0; x < stride; x++) {
      const v = raw[base + 1 + x] ?? 0;
      const a = x >= bpp ? (row[x - bpp] ?? 0) : 0;
      const b = prev[x] ?? 0;
      const c = x >= bpp ? (prev[x - bpp] ?? 0) : 0;
      let pred = 0;
      if (filter === 1) pred = a;
      else if (filter === 2) pred = b;
      else if (filter === 3) pred = (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a),
          pb = Math.abs(p - b),
          pc = Math.abs(p - c);
        pred = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      row[x] = (v + pred) & 0xff;
    }
    for (let x = 0; x < stride; x += bpp) {
      if (bpp === 4 && row[x + 3] === 0) continue;
      const c = hex(row[x] ?? 0, row[x + 1] ?? 0, row[x + 2] ?? 0);
      if (BANNED_RGB.has(c)) return fail(`pixel #${c} at ${x / bpp},${y}`);
    }
    row.copy(prev);
  }
  return [];
}

// ── NFR-027 / NFR-022: the schema the migrations build ────────────────────
// The migrations are applied, in order, to an in-memory SQLite (D1 is SQLite),
// and the real schema is read back. No SQL is parsed by regex, so table
// options, quoting, comments, AS SELECT and RENAME all count as SQLite counts
// them.

export const SCHEMA_TABLES = [
  "access",
  "checkins",
  "decorations",
  "habit_family",
  "plants",
  "push_subscriptions",
];

// A column is personal data when its words (snake_case or camelCase) include
// one of these, or are exactly one of the name or address forms.
const PII_WORDS = new Set(["email", "mail", "phone", "mobile", "birthday", "birthdate", "dob"]);
const PII_EXACT = new Set([
  "name",
  "first name",
  "last name",
  "full name",
  "user name",
  "display name",
  "username",
  "firstname",
  "lastname",
  "fullname",
  "address",
  "home address",
  "postal address",
  "street address",
  "profile",
]);
const words = (column) =>
  column
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
export const isPersonalDataColumn = (column) => {
  const w = words(column);
  return w.some((x) => PII_WORDS.has(x)) || PII_EXACT.has(w.join(" "));
};
const PII_WHY =
  "The database stores no personal data: no email, name, phone, profile, address or birthday column (NFR-022).";

/**
 * Across all migrations, in order: exactly the six FRD §7 tables (NFR-027) and
 * no personal-data column (NFR-022). A migration SQLite refuses is reported.
 * @param {{ path: string, text: string }[]} migrations
 * @returns {Violation[]}
 */
export function checkMigrations(migrations) {
  if (migrations.length === 0) return [];
  /** @type {Violation[]} */
  const found = [];
  const db = new DatabaseSync(":memory:");
  for (const { path, text } of [...migrations].sort((a, b) => a.path.localeCompare(b.path))) {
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
  }
  const tables = ["sqlite_master", "sqlite_temp_master"].flatMap((master) =>
    db
      .prepare(`SELECT name FROM ${master} WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`)
      .all()
      .map((r) => String(r.name)),
  );
  for (const table of tables) {
    for (const col of db.prepare("SELECT name FROM pragma_table_info(?)").all(table)) {
      if (isPersonalDataColumn(String(col.name)))
        found.push({
          rule: "NFR-022 personal data",
          path: "migrations/",
          line: 0,
          found: `${table}.${String(col.name)}`,
          why: PII_WHY,
        });
    }
  }
  const got = [...new Set(tables)].sort();
  if (got.join() !== SCHEMA_TABLES.join())
    found.push({
      rule: "NFR-027 six tables",
      path: "migrations/",
      line: 0,
      found: got.join(", "),
      why: `The schema is exactly ${SCHEMA_TABLES.join(", ")} (FRD §7, NFR-027). A new table is a decision in the FRD first.`,
    });
  db.close();
  return found;
}

/** @param {Violation} v */
export const formatViolation = (v) =>
  `✗ ${v.rule}  ${v.path}${v.line ? `:${v.line}` : ""}  "${v.found}"\n    ${v.why}`;
