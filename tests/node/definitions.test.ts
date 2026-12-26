import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { HABITS } from "../../src/shared/definitions/habits";
import { KINDS, RECIPE_IDS, SHOP_IDS } from "../../src/shared/definitions/kinds";
import { PLOTS } from "../../src/shared/definitions/plots";

const root = join(import.meta.dirname, "../..");
const read = (path: string) => readFileSync(join(root, path), "utf8");

function sourceFiles(dir: string): string[] {
  return readdirSync(join(root, dir)).flatMap((name) => {
    const path = `${dir}/${name}`;
    if (statSync(join(root, path)).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx|js|mjs|html)$/.test(name)
      ? [relative(root, join(root, path)).split(sep).join("/")]
      : [];
  });
}

describe("the shared definitions (FR-001, FR-010, FR-013, R-08)", () => {
  it("has twelve plots with neutral ids that sort into the yard's order (FR-001)", () => {
    expect(PLOTS).toHaveLength(12);
    expect([...PLOTS].sort()).toEqual(PLOTS);
    for (const id of PLOTS) expect(id).toMatch(/^plot\.\d\d$/);
  });

  it("has twelve equal habits with no family, plot or amount (FR-010, R-16)", () => {
    expect(HABITS.map((h) => h.name)).toEqual([
      "Read",
      "Exercise",
      "Hydrate",
      "Cook",
      "House task",
      "Paint",
      "Tidy up",
      "Cook something new",
      "Call a friend",
      "Music practice",
      "Stretch",
      "Journal",
    ]);
    for (const h of HABITS) expect(Object.keys(h).sort()).toEqual(["id", "name"]);
  });

  it("has 21 shop kinds in family order and twelve crafted ones (R-08, R-09)", () => {
    expect(KINDS.filter((k) => !k.crafted).map((k) => k.id)).toEqual([...SHOP_IDS]);
    expect(KINDS.filter((k) => k.crafted).map((k) => k.id)).toEqual([...RECIPE_IDS]);
    expect(KINDS).toHaveLength(33);
    expect(new Set(KINDS.map((k) => k.name)).size).toBe(33);
  });

  it("keeps the retired habit_family table in the schema, and reads it nowhere (FR-012)", () => {
    const db = new DatabaseSync(":memory:");
    for (const f of readdirSync(join(root, "migrations"))
      .filter((f) => f.endsWith(".sql"))
      .sort()) {
      db.exec(read(`migrations/${f}`));
    }
    const rows = db.prepare("SELECT COUNT(*) AS n FROM habit_family").all();
    db.close();
    expect(rows).toEqual([{ n: 12 }]);
    expect(sourceFiles("src").filter((p) => read(p).includes("habit_family"))).toEqual([]);
  });

  it("is the only source file that declares a habit or a plot (FR-013)", () => {
    // A habit id, a plot id (literal or built), or a habit's name as a string.
    const names = HABITS.map((h) =>
      h.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+"),
    ).join("|");
    // A habit or plot id, whole or partial, as a literal (`"core.read"`,
    // `'plot.07'`) or built (`plot.0${n}`, "plot.0" + n, `core.read-${x}`);
    // a habit's name as a string or as JSX text, even across lines. A file
    // name such as "core.js" or "plot.ts" is not an id.
    const declares = new RegExp(
      [
        `["'\`](?:core|bonus)\\.(?!(?:[cm]?[jt]sx?|json|css|html|md)["'\`])[a-z0-9-]*(?:["'\`]|\\$\\{)`,
        `["'\`]plot\\.\\d*(?:["'\`]|\\$\\{)`,
        `["'\`]\\s*(?:${names})\\s*["'\`]`,
        `>\\s*(?:${names})\\s*<`,
      ].join("|"),
    );
    // The pattern itself catches what it is for.
    for (const planted of [
      '"core.read"',
      "'bonus.call-a-friend'",
      "`core.${x}`",
      "`plot.${n}`",
      '"plot." + n',
      "'plot.07'",
      "'plot.1'",
      "`plot.0${n}`",
      '"plot.0" + n',
      "`core.read-${x}`",
      '"core.house-" + x',
      '"core.read2"',
      '"House task"',
      "<p>Read</p>",
      "<p>\n  Read\n</p>",
      "<p>\n  House\n  task\n</p>",
    ]) {
      expect(planted).toMatch(declares);
    }
    for (const fine of [
      'from "./core.js"',
      'from "./core.tsx"',
      'import "plot.ts"',
      'import "bonus.css"',
      'className="plot.big"',
      "<button>Read more</button>",
    ]) {
      expect(fine).not.toMatch(declares);
    }
    const elsewhere = sourceFiles("src").filter(
      (p) => !p.startsWith("src/shared/definitions/") && declares.test(read(p)),
    );
    expect(elsewhere).toEqual([]);
  });

  it("keeps habits out of every module the partner's route may import (FR-013)", () => {
    for (const file of ["plots", "plants", "kinds", "goals", "tuning"]) {
      const source = read(`src/shared/definitions/${file}.ts`);
      expect(source).not.toMatch(/from "\.\/habits"/);
      for (const h of HABITS) {
        expect(source).not.toContain(h.id);
        expect(source).not.toMatch(new RegExp(`["'\`]${h.name}["'\`]`));
      }
    }
    for (const file of ["garden", "economy", "schema"]) {
      expect(read(`src/shared/${file}.ts`)).not.toMatch(/import[^;]*definitions\/habits"/);
    }
  });
});
