import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";
import { familyOf, HABITS } from "../../src/shared/definitions/habits";
import { PLOTS, VARIETY_ORDER } from "../../src/shared/definitions/plots";

const root = join(import.meta.dirname, "../..");
const read = (path: string) => readFileSync(join(root, path), "utf8");

function sourceFiles(dir: string): string[] {
  return readdirSync(join(root, dir)).flatMap((name) => {
    const path = `${dir}/${name}`;
    if (statSync(join(root, path)).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [relative(root, join(root, path)).split(sep).join("/")] : [];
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

  it("seeds habit_family in the migration from exactly these definitions", () => {
    const sql = read("migrations/0001_initial.sql");
    const seeded = [...sql.matchAll(/\('([a-z.-]+)', '([a-z]+)'\)/g)].map((m) => `${m[1]} ${m[2]}`);
    expect(seeded).toEqual(HABITS.map((h) => `${h.id} ${familyOf(h)}`));
  });

  it("is the only source file that declares a habit id or a plot id (FR-013)", () => {
    const declares = /["'`](?:core|bonus)\.[a-z]|["'`]plot\.\d\d["'`]/;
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
