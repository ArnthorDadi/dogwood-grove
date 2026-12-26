import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";

const dir = join(import.meta.dirname, "../../migrations");
const files = readdirSync(dir).sort();

function migrated(before: string) {
  const db = new DatabaseSync(":memory:");
  const run = (names: string[]) => {
    for (const f of names) db.exec(readFileSync(join(dir, f), "utf8"));
  };
  run(files.filter((f) => f < "0003"));
  db.exec(before);
  run(files.filter((f) => f >= "0003"));
  return db;
}

describe("0003, on a garden from before the economy (G2, R-02, R-04)", () => {
  const db = migrated(`
    INSERT INTO access (token_hash, role, timezone) VALUES ('h', 'owner', 'Atlantic/Reykjavik');
    INSERT INTO checkins VALUES ('core.x', '2026-12-20', 1);
    INSERT INTO plants (plot_id, family, variety, planted_on, growth, matured_on) VALUES
      ('plot.01', 'foxglove', 'purple', '2026-12-01', 7, '2026-12-08'),
      ('plot.01', 'foxglove', 'white', '2026-12-09', 3, NULL);`);

  it("keeps every plant, its growth and its bloom", () => {
    expect(
      db.prepare("SELECT plot_id, kind, planted_on, water, bloomed_on FROM plants").all(),
    ).toEqual([
      {
        plot_id: "plot.01",
        kind: "foxglove-purple",
        planted_on: "2026-12-01",
        water: 7,
        bloomed_on: "2026-12-08",
      },
      {
        plot_id: "plot.01",
        kind: "foxglove-white",
        planted_on: "2026-12-09",
        water: 3,
        bloomed_on: null,
      },
    ]);
    expect(db.prepare("SELECT COUNT(*) AS n FROM checkins").get()).toEqual({ n: 1 });
  });

  it("starts the economy from the beginning, with every plot free", () => {
    expect(db.prepare("SELECT started_on, water, coins, hearts FROM purse").get()).toEqual({
      started_on: "2026-12-01",
      water: 1,
      coins: 0,
      hearts: 0,
    });
    expect(db.prepare("SELECT plots_open, roof_house, vase FROM yard").get()).toEqual({
      plots_open: 0,
      roof_house: "clay",
      vase: "",
    });
    expect(db.prepare("SELECT COUNT(*) AS n FROM plants WHERE gathered_on IS NULL").get()).toEqual({
      n: 0,
    });
  });

  it("leaves an unclaimed garden without a purse, for setup to add", () => {
    expect(migrated("").prepare("SELECT COUNT(*) AS n FROM purse").get()).toEqual({ n: 0 });
  });
});
