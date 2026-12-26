import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { checkAssetBudget, checkPng, checkText } from "../../scripts/gate-rules.mjs";
import { runGates } from "../../scripts/gates.mjs";

function tree(files: Record<string, string | Buffer>) {
  const root = mkdtempSync(join(tmpdir(), "gates-"));
  for (const [path, body] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), body);
  }
  return root;
}

const rules = (root: string) => runGates(root).map((v) => `${v.rule} ${v.path}:${v.line}`);

const CLEAN = {
  "package.json": JSON.stringify({ dependencies: { react: "19.3.1" } }, null, 2),
  "src/client/App.tsx": 'export const App = () => <p className="x">Foxglove, in flower.</p>;\n',
  "src/client/index.css": "html { background-color: var(--color-surface-page); }\n",
};

// A 1×1 PNG of one colour, as RGB (type 2) or indexed (type 3).
function png(rgb: [number, number, number], indexed: boolean) {
  const chunk = (name: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    return Buffer.concat([len, Buffer.from(name, "latin1"), data, Buffer.alloc(4)]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(1, 0);
  ihdr.writeUInt32BE(1, 4);
  ihdr[8] = 8;
  ihdr[9] = indexed ? 3 : 2;
  const pixels = indexed ? Buffer.from([0, 0]) : Buffer.from([0, ...rgb]);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    ...(indexed ? [chunk("PLTE", Buffer.from(rgb))] : []),
    chunk("IDAT", deflateSync(pixels)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

describe("pnpm gates", () => {
  it("passes on a clean tree", () => {
    expect(rules(tree(CLEAN))).toEqual([]);
  });

  it.each([
    [
      "a planted useEffect",
      "src/client/A.tsx",
      'import { useEffect } from "react";\n',
      "D15 effect hook src/client/A.tsx:1",
    ],
    [
      "a planted setInterval",
      "src/client/poll.ts",
      "setInterval(load, 5000);\n",
      "G1 realtime src/client/poll.ts:1",
    ],
    [
      "a planted #FFFFFF",
      "src/client/x.css",
      "a {\n  color: #FFFFFF;\n}\n",
      "NFR-009 colour src/client/x.css:2",
    ],
    [
      "shorthand white",
      "src/client/y.css",
      "a { color: #fff }\n",
      "NFR-009 colour src/client/y.css:1",
    ],
    [
      "a WebSocket in the Worker",
      "src/worker/ws.ts",
      "new WebSocket(url);\n",
      "G1 realtime src/worker/ws.ts:1",
    ],
    [
      "deficit copy in JSX",
      "src/client/Copy.tsx",
      "export const C = () => <p>You missed a day</p>;\n",
      "NFR-010 copy src/client/Copy.tsx:1",
    ],
    [
      "deficit copy in a string",
      "src/shared/copy.ts",
      'export const s = "Sorry, try again";\n',
      "NFR-010 copy src/shared/copy.ts:1",
    ],
    [
      "DROP TABLE in a migration",
      "migrations/0002_x.sql",
      "DROP TABLE plants;\n",
      "G2 destructive migration migrations/0002_x.sql:1",
    ],
    [
      "a committed GitHub token",
      "notes.txt",
      `token ghp_${"a".repeat(36)}\n`,
      "G3 secret notes.txt:1",
    ],
    [
      "a key in JSON",
      "wrangler.jsonc",
      `{ "VAPID_PRIVATE_KEY": "${"k".repeat(43)}" }\n`,
      "G3 secret wrangler.jsonc:1",
    ],
    [
      "deficit copy in the Worker",
      "src/worker/push.ts",
      'export const body = "You missed it";\n',
      "NFR-010 copy src/worker/push.ts:1",
    ],
    [
      "interpolated deficit copy",
      "src/client/n.ts",
      "export const s = (n: number) => `only ${n} of 6`;\n",
      "NFR-010 copy src/client/n.ts:1",
    ],
    [
      "a named colour",
      "src/client/z.css",
      "a {\n  color: red;\n}\n",
      "NFR-009 colour src/client/z.css:2",
    ],
    [
      "rgb() white",
      "src/client/w.css",
      "a { color: rgb(255, 255, 255); }\n",
      "NFR-009 colour src/client/w.css:1",
    ],
    [
      "a manifest colour",
      "public/manifest.webmanifest",
      '{ "theme_color": "#ffffff" }\n',
      "NFR-009 colour public/manifest.webmanifest:1",
    ],
    [
      "WebSocketPair in the Worker",
      "src/worker/ws2.ts",
      "const [a, b] = Object.values(new WebSocketPair());\n",
      "G1 realtime src/worker/ws2.ts:1",
    ],
    [
      "DROP TABLE across lines",
      "migrations/0003_y.sql",
      "-- x\nDROP\n  TABLE plants;\n",
      "G2 destructive migration migrations/0003_y.sql:2",
    ],
  ])("fails on %s", (_name, path, body, expected) => {
    expect(rules(tree({ ...CLEAN, [path]: body }))).toContain(expected);
  });

  describe("the schema the migrations build (NFR-027, NFR-022)", () => {
    const dir = join(import.meta.dirname, "../../migrations");
    const real = Object.fromEntries(
      readdirSync(dir).map((f) => [`migrations/${f}`, readFileSync(join(dir, f))]),
    );
    const found = (extra: string) =>
      runGates(tree({ ...CLEAN, ...real, "migrations/9999_x.sql": extra })).map(
        (v) => `${v.rule}: ${v.found}`,
      );
    const TWELVE = [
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
    const withTable = (name: string) => [...TWELVE, name].sort().join(", ");

    it("passes the real migrations", () => {
      expect(found("SELECT 1;")).toEqual([]);
    });

    it.each([
      ["a plain extra table", "CREATE TABLE streaks (n INTEGER);", withTable("streaks")],
      ["STRICT", "CREATE TABLE streaks (n INTEGER) STRICT;", withTable("streaks")],
      [
        "WITHOUT ROWID, no semicolon",
        "CREATE TABLE s (k TEXT PRIMARY KEY) WITHOUT ROWID",
        withTable("s"),
      ],
      ["AS SELECT", "CREATE TABLE streaks AS SELECT 1 AS n;", withTable("streaks")],
      ["a schema prefix", "CREATE TABLE main.streaks (n INTEGER);", withTable("streaks")],
      ["a temp table", "CREATE TEMP TABLE streaks (n INTEGER);", withTable("streaks")],
      [
        "a rename",
        "ALTER TABLE plants RENAME TO flowers;",
        [...TWELVE.filter((t) => t !== "plants"), "flowers"].sort().join(", "),
      ],
    ])("fails on %s", (_name, sql, tables) => {
      expect(found(sql)).toEqual([`NFR-027 twelve tables: ${tables}`]);
    });

    it("ignores tables inside comments", () => {
      expect(found("/* CREATE TABLE streaks (n INTEGER); */ -- CREATE TABLE x (n);")).toEqual([]);
    });

    it.each([
      ["ADD COLUMN", "ALTER TABLE access ADD COLUMN email TEXT;", "access.email"],
      ["a quoted column", 'ALTER TABLE access ADD COLUMN "userEmail" TEXT;', "access.userEmail"],
      ["a rename", "ALTER TABLE access RENAME COLUMN role TO first_name;", "access.first_name"],
      ["a name word", "ALTER TABLE access ADD COLUMN owner_name TEXT;", "access.owner_name"],
      ["an IP address", "ALTER TABLE access ADD COLUMN ip_address TEXT;", "access.ip_address"],
      ["a birth date", "ALTER TABLE access ADD COLUMN date_of_birth TEXT;", "access.date_of_birth"],
      [
        "a phone line outside the favour menu",
        "ALTER TABLE access ADD COLUMN phone_line TEXT;",
        "access.phone_line",
      ],
      ["a numbered phone", "ALTER TABLE access ADD COLUMN phone1 TEXT;", "access.phone1"],
      [
        "one run-together word",
        "ALTER TABLE access ADD COLUMN emailaddress TEXT;",
        "access.emailaddress",
      ],
      ["tel", "ALTER TABLE access ADD COLUMN tel TEXT;", "access.tel"],
      ["a profile word", "ALTER TABLE access ADD COLUMN profile_json TEXT;", "access.profile_json"],
    ])("fails on a personal-data column by %s", (_name, sql, column) => {
      expect(found(sql)).toEqual([`NFR-022 personal data: ${column}`]);
    });

    it("names the migration that added a personal-data column", () => {
      const v = runGates(
        tree({
          ...CLEAN,
          ...real,
          "migrations/9999_x.sql": "ALTER TABLE access ADD COLUMN email TEXT;",
        }),
      );
      expect(v.map((x) => x.path)).toEqual(["migrations/9999_x.sql"]);
    });

    it.each([
      ["username"],
      ["firstname"],
      ["fullname"],
      ["displayname"],
      ["e_mail"],
      ["mail"],
      ["mobilenumber"],
      ["userprofile"],
      ["userdob"],
      ["lastname"],
      ["realname"],
      ["ownername"],
      ["user_mail"],
      ["bday"],
    ])("fails on the run-together or short form %s", (column) => {
      expect(found(`ALTER TABLE access ADD COLUMN ${column} TEXT;`)).toEqual([
        `NFR-022 personal data: access.${column}`,
      ]);
    });

    it("passes columns with no personal-data fragment", () => {
      expect(found("ALTER TABLE plants ADD COLUMN hotel_count INTEGER;")).toEqual([]);
    });

    it.each([
      ["ATTACH", "ATTACH DATABASE ':memory:' AS x; CREATE TABLE x.streaks (email TEXT);"],
      ["VACUUM INTO", "VACUUM INTO 'copy.db';"],
      ["after a string holding --", "SELECT '--'; VACUUM INTO 'copy.db';"],
      ["inside fake comment strings", "SELECT '/*'; ATTACH 'copy.db' AS z; SELECT '*/';"],
      ["after a quoted identifier with a quote", `SELECT 1 AS "it's"; VACUUM INTO 'copy.db';`],
      ["after a bracketed identifier with a quote", "SELECT 1 AS [it's]; ATTACH 'copy.db' AS q;"],
      ["after an identifier holding --", `SELECT 1 AS "--"; ATTACH 'copy.db' AS z;`],
      ["after an escaped quote", "SELECT 'it''s'; ATTACH 'copy.db' AS z;"],
    ])("refuses ATTACH or VACUUM %s", (_name, sql) => {
      expect(found(sql)).toEqual([
        `NFR-027 migration: ${/ATTACH/.test(sql) ? "ATTACH" : "VACUUM"}`,
      ]);
    });

    it.each([
      ["DETACH", "DETACH DATABASE x;"],
      ["LOAD_EXTENSION", "SELECT load_extension('x');"],
    ])("refuses %s", (word, sql) => {
      expect(found(sql)).toEqual([`NFR-027 migration: ${word}`]);
    });

    it.each([
      ["a $ variable holding a quote", "SELECT $a('); ATTACH 'copy.db' AS z; --');"],
      ["a $ variable holding a comment marker", "SELECT $a(--); ATTACH 'copy.db' AS z;"],
      ["an @ variable", `SELECT @a::("); ATTACH 'copy.db' AS z; --");`],
      ["a ? marker", "SELECT ?;"],
      ["a : marker", "SELECT :x;"],
    ])("refuses a parameter marker: %s", (_name, sql) => {
      expect(found(sql)).toHaveLength(1);
      expect(found(sql)[0]).toMatch(/^NFR-027 migration: [$@?:]$/);
    });

    it("reads a generated column", () => {
      expect(
        found("ALTER TABLE access ADD COLUMN email TEXT GENERATED ALWAYS AS (token_hash) VIRTUAL;"),
      ).toEqual(["NFR-022 personal data: access.email"]);
    });

    it("fails a personal-data column added and dropped in one migration", () => {
      expect(
        found("ALTER TABLE access ADD COLUMN email TEXT; ALTER TABLE access DROP COLUMN email;"),
      ).toEqual(["NFR-022 personal data: access.email"]);
    });

    it("applies a trigger whose body holds semicolons", () => {
      const sql =
        "CREATE TRIGGER t AFTER INSERT ON checkins BEGIN SELECT 1; SELECT 2; END; DROP TRIGGER t;";
      expect(found(sql)).toEqual([]);
    });

    it.each([
      ["a line comment", "DROP -- y\n TABLE decorations; CREATE TABLE decorations (x);"],
      ["a block comment", "DROP/*x*/TABLE decorations; CREATE TABLE decorations (x);"],
    ])("fails a DROP TABLE split by %s (G2)", (_name, sql) => {
      expect(found(sql)).toEqual(["G2 destructive migration: DROP TABLE (split by a comment)"]);
    });

    it("reports a plain DROP TABLE once", () => {
      expect(found("DROP TABLE decorations; CREATE TABLE decorations (x);")).toEqual([
        "G2 destructive migration: DROP TABLE",
      ]);
    });

    it("does not read ATTACH in a string, a comment or a quoted name as a statement", () => {
      expect(found(`-- never ATTACH\nSELECT 'ATTACH', 1 AS "vacuum", 2 AS [detach];`)).toEqual([]);
    });

    it("reports a migration SQLite refuses", () => {
      expect(found("CREATE TABLE (;")[0]).toMatch(/^NFR-027 migration: /);
    });
  });

  it("reads only what git tracks, plus dist/: ignored local secrets pass", () => {
    const root = tree({
      ...CLEAN,
      ".gitignore": ".dev.vars\ndist/\n",
      ".dev.vars": `VAPID_PRIVATE_KEY=${"k".repeat(43)}\n`,
      "dist/assets/a.css": "a{color:#fff}",
    });
    execFileSync("git", ["init", "-q"], { cwd: root });
    expect(rules(root)).toEqual(["NFR-009 colour dist/assets/a.css:1"]);
  });

  it.each([
    ["auth"],
    ["zustand"],
    ["@clerk/clerk-react"],
    ["next-auth"],
    ["@tanstack/react-query"],
  ])("fails on the %s dependency", (name) => {
    const pkg = JSON.stringify({ dependencies: { react: "19.3.1", [name]: "1.0.0" } }, null, 2);
    expect(runGates(tree({ ...CLEAN, "package.json": pkg })).map((v) => v.found)).toEqual([name]);
  });

  it("fails on pure white or red in a sprite PNG, RGB or indexed", () => {
    expect(checkPng("public/a.png", png([255, 255, 255], false))[0]?.found).toBe(
      "pixel #ffffff at 0,0",
    );
    expect(checkPng("public/b.png", png([255, 0, 0], true))[0]?.found).toBe("palette #ff0000");
    expect(checkPng("public/c.png", png([244, 240, 230], false))).toEqual([]);
  });

  it("allows what only looks like a violation", () => {
    // Word boundaries: "flower" contains "owe".
    expect(checkText("src/client/a.tsx", "export const a = <p>Foxglove, in flower.</p>;")).toEqual(
      [],
    );
    // Alpha and transparent hexes are other colours; so is near-white.
    expect(checkText("src/client/a.css", "a { box-shadow: 0 0 1px #0009; color: #0000; }")).toEqual(
      [],
    );
    expect(checkText("src/client/a.css", "a { color: #fffdf5; }")).toEqual([]);
    // Tests and tooling may name the banned APIs; only shipped source is gated.
    expect(checkText("tests/node/x.test.ts", "setInterval(useEffect)")).toEqual([]);
    // Identifiers are not copy: only strings and JSX text are.
    expect(checkText("src/client/a.ts", "const failed = false;")).toEqual([]);
  });
});

describe("the NFR-006 asset budget", () => {
  // Hash output does not compress, so its gzipped size is about its size.
  const noise = (n: number) => {
    const blocks: Buffer[] = [];
    for (let i = 0; blocks.length * 32 < n; i++)
      blocks.push(createHash("sha256").update(String(i)).digest());
    return Buffer.concat(blocks).subarray(0, n);
  };

  it("refuses one sprite or audio file over 200 KB transferred", () => {
    const big = noise(210_000);
    expect(
      checkAssetBudget([{ path: "public/sprites/house.png", buf: big }]).map((v) => v.rule),
    ).toEqual(["NFR-006 budget"]);
  });

  it("refuses sprites and audio over 2 MB transferred in all", () => {
    const assets = Array.from({ length: 11 }, (_, i) => ({
      path: `public/audio/a${i}.ogg`,
      buf: noise(195_000),
    }));
    expect(checkAssetBudget(assets).map((v) => v.path)).toEqual(["public/"]);
  });

  it("measures the gzipped size, as NFR-006 says", () => {
    expect(
      checkAssetBudget([{ path: "public/sprites/x.png", buf: Buffer.alloc(400_000) }]),
    ).toEqual([]);
  });

  it("reads public/sprites and public/audio in the tree", () => {
    const root = tree({ ...CLEAN, "public/audio/planting.ogg": noise(210_000) });
    expect(rules(root)).toContain("NFR-006 budget public/audio/planting.ogg:0");
  });
});
