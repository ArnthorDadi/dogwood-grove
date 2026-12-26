import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";

// The schema as the real migration leaves a fresh local D1 (NFR-027, FR-012,
// FR-023, FR-024). The d1_migrations bookkeeping table is wrangler's, not ours.
const appTables = async () =>
  (
    await env.DB.prepare(
      `SELECT name FROM sqlite_master
       WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'
         AND name <> 'd1_migrations'
       ORDER BY name`,
    ).all<{ name: string }>()
  ).results.map((r) => r.name);

const columns = async (table: string) =>
  (await env.DB.prepare(`PRAGMA table_info(${table})`).all<{ name: string }>()).results.map(
    (r) => r.name,
  );

describe("the schema the migrations leave", () => {
  it("creates exactly the twelve tables (NFR-027)", async () => {
    expect(await appTables()).toEqual([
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
    ]);
  });

  it("gives plants and yard the columns of §7.2, and no habit column (FR-012)", async () => {
    expect((await columns("plants")).sort()).toEqual([
      "bloomed_on",
      "gathered_on",
      "id",
      "kind",
      "planted_on",
      "plot_id",
      "water",
      "watered_on",
    ]);
    const cols = [...(await columns("plants")), ...(await columns("yard"))];
    expect(cols.filter((c) => /habit/i.test(c))).toEqual([]);
  });

  it("keeps one check-in per (habit_id, day) at the database level (FR-023, FR-024)", async () => {
    const insert = env.DB.prepare(
      "INSERT OR IGNORE INTO checkins (habit_id, day, created_at) VALUES (?, ?, ?)",
    );
    await insert.bind("core.read", "2026-12-22", 1).run();
    const second = await insert.bind("core.read", "2026-12-22", 2).run();
    expect(second.meta.changes).toBe(0);

    await expect(
      env.DB.prepare("INSERT INTO checkins (habit_id, day, created_at) VALUES (?, ?, ?)")
        .bind("core.read", "2026-12-22", 3)
        .run(),
    ).rejects.toThrow(/UNIQUE constraint failed/);

    const rows = await env.DB.prepare(
      "SELECT created_at FROM checkins WHERE habit_id = ? AND day = ?",
    )
      .bind("core.read", "2026-12-22")
      .all<{ created_at: number }>();
    expect(rows.results).toEqual([{ created_at: 1 }]);
  });

  it("lets one plant stand in a plot at a time (FR-009)", async () => {
    const plant = env.DB.prepare(
      "INSERT INTO plants (plot_id, kind, planted_on) VALUES ('plot.01', 'iris-violet', '2026-12-22')",
    );
    await plant.run();
    await expect(plant.run()).rejects.toThrow(/UNIQUE constraint failed/);
    await env.DB.prepare("UPDATE plants SET gathered_on = '2026-12-23'").run();
    await plant.run();
  });

  it("refuses a balance below zero at the database level (FR-135)", async () => {
    await env.DB.prepare("INSERT INTO purse (id, started_on) VALUES (1, '2026-12-22')").run();
    for (const column of ["water", "coins", "hearts"]) {
      await expect(env.DB.prepare(`UPDATE purse SET ${column} = -1`).run()).rejects.toThrow(
        /CHECK constraint failed/,
      );
    }
  });

  it("seeds habit_family with the twelve habits and leaves decorations empty", async () => {
    const seeded = await env.DB.prepare("SELECT COUNT(*) AS n FROM habit_family").first<{
      n: number;
    }>();
    const decorations = await env.DB.prepare("SELECT COUNT(*) AS n FROM decorations").first<{
      n: number;
    }>();
    expect(seeded?.n).toBe(12);
    expect(decorations?.n).toBe(0);
  });
});
