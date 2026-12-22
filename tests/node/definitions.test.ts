import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { familyOf, HABITS } from "../../src/shared/definitions/habits";
import { PLOTS, VARIETY_ORDER } from "../../src/shared/definitions/plots";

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

describe("the shared definitions (FR-001, FR-011, FR-013, R-08)", () => {
  it("has the twelve plots with the ids and kinds of R-07 (FR-001)", () => {
    expect(PLOTS.map((p) => `${p.id} ${p.kind}`)).toEqual([
      "plot.01 core",
      "plot.02 core",
      "plot.03 core",
      "plot.04 core",
      "plot.05 core",
      "plot.06 core",
      "plot.07 bonus",
      "plot.08 bonus",
      "plot.09 bonus",
      "plot.10 bonus",
      "plot.11 bonus",
      "plot.12 bonus",
    ]);
  });

  it("maps each core habit to its family, and every bonus habit to perennial (FR-011)", () => {
    expect(HABITS.map((h) => `${h.name} → ${familyOf(h)}`)).toEqual([
      "Read → foxglove",
      "Exercise → sunflower",
      "Hydrate → bluebell",
      "Cook → tomato",
      "House task → marigold",
      "Paint → iris",
      "Tidy up → perennial",
      "Cook something new → perennial",
      "Call a friend → perennial",
      "Music practice → perennial",
      "Stretch → perennial",
      "Journal → perennial",
    ]);
  });

  it("gives each habit its own plot of its own kind (R-07, FR-010)", () => {
    expect(new Set(HABITS.map((h) => h.plotId)).size).toBe(12);
    for (const h of HABITS) {
      expect(PLOTS.find((p) => p.id === h.plotId)?.kind).toBe(h.kind);
    }
  });

  it("holds the variety order of R-08", () => {
    expect(VARIETY_ORDER).toEqual({
      foxglove: ["purple", "white", "pink"],
      sunflower: ["giant", "dwarf", "chocolate"],
      bluebell: ["english", "spanish", "hybrid"],
      tomato: ["beefsteak", "cherry", "brandywine"],
      marigold: ["french", "african", "signet"],
      iris: ["violet", "yellow", "white"],
      perennial: ["lavender", "foxglove", "cosmos"],
    });
  });

  it("seeds habit_family, as the migrations leave it, from exactly these definitions", () => {
    const db = new DatabaseSync(":memory:");
    for (const f of readdirSync(join(root, "migrations"))
      .filter((f) => f.endsWith(".sql"))
      .sort()) {
      db.exec(read(`migrations/${f}`));
    }
    const rows = db
      .prepare("SELECT habit_id, family FROM habit_family ORDER BY rowid")
      .all()
      .map((r) => `${String(r.habit_id)} ${String(r.family)}`);
    db.close();
    expect(rows).toEqual(HABITS.map((h) => `${h.id} ${familyOf(h)}`));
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

  it("keeps habits out of the plot file, which the partner's route may import (FR-013)", () => {
    const plots = read("src/shared/definitions/plots.ts");
    expect(plots).not.toMatch(/from "\.\/habits"/);
    for (const h of HABITS) {
      expect(plots).not.toContain(h.id);
      expect(plots).not.toMatch(new RegExp(`\\b${h.name}\\b`, "i"));
    }
  });
});
