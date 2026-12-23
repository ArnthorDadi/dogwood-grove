import { env } from "cloudflare:test";
import { beforeAll, describe, expect, it } from "vitest";
import { familyOf, HABITS } from "../../src/shared/definitions/habits";
import { addDays } from "../../src/shared/garden";
import { checkinWrite } from "../../src/worker/routes/checkin";

// NFR-019 at the FRD's scale must hold for years, not weeks: the check-in
// write reads the same few rows however long the garden has grown. Ten years
// of every habit, every day, are seeded; the write's rows read are summed
// from D1's own meta and pinned.
const YEARS = 10;
const START = "2017-01-02";
const ROWS_READ_BOUND = 10;

async function seed(): Promise<void> {
  const days = 365 * YEARS;
  for (const habit of HABITS) {
    const statements: D1PreparedStatement[] = [];
    for (let d = 0; d < days; d++) {
      statements.push(
        env.DB.prepare("INSERT INTO checkins (habit_id, day, created_at) VALUES (?, ?, 0)").bind(
          habit.id,
          addDays(START, d),
        ),
      );
    }
    // Every plant but the last has bloomed; the last holds the remainder.
    const full = Math.floor(days / 7);
    for (let p = 0; p < full; p++) {
      statements.push(
        env.DB.prepare(
          "INSERT INTO plants (plot_id, family, variety, planted_on, growth, matured_on) VALUES (?, ?, 'seeded', ?, 7, ?)",
        ).bind(habit.plotId, familyOf(habit), START, START),
      );
    }
    statements.push(
      env.DB.prepare(
        "INSERT INTO plants (plot_id, family, variety, planted_on, growth) VALUES (?, ?, 'seeded', ?, ?)",
      ).bind(habit.plotId, familyOf(habit), START, days % 7 || 7),
    );
    for (let k = 0; k < statements.length; k += 500) {
      await env.DB.batch(statements.slice(k, k + 500));
    }
  }
}

async function rowsRead(statements: D1PreparedStatement[]): Promise<number> {
  const results = await env.DB.batch(statements);
  return results.reduce((sum, r) => sum + r.meta.rows_read, 0);
}

describe(`the check-in write after ${YEARS} years of history`, () => {
  beforeAll(async () => {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM checkins"),
      env.DB.prepare("DELETE FROM plants"),
    ]);
    await seed();
  }, 120_000);

  const core = HABITS.find((h) => h.id.startsWith("core."));
  // The six bonus habits share one family, so its line is six times longer.
  const bonus = HABITS.find((h) => h.id.startsWith("bonus."));
  if (core === undefined || bonus === undefined) throw new Error("no habits");
  const target = { habit: core.id, plot: core.plotId, family: familyOf(core) };
  const after = addDays(START, 365 * YEARS);

  for (const habit of [core, bonus]) {
    it(`reads at most ${ROWS_READ_BOUND} rows for each tap on ${familyOf(habit)}`, async () => {
      const at = { habit: habit.id, plot: habit.plotId, family: familyOf(habit) };
      const reads: number[] = [];
      // Eight new days take the plot through growth and at least one planting.
      for (let d = 0; d < 8; d++) {
        const day = addDays(after, d);
        reads.push(await rowsRead(checkinWrite(env.DB, at, { day, today: day, now: 0 })));
      }
      expect(Math.max(...reads)).toBeLessThanOrEqual(ROWS_READ_BOUND);
    });
  }

  it("reads at most as many rows for a repeat, and writes nothing", async () => {
    const day = addDays(after, 30);
    await env.DB.batch(checkinWrite(env.DB, target, { day, today: day, now: 0 }));
    const results = await env.DB.batch(checkinWrite(env.DB, target, { day, today: day, now: 0 }));
    expect(results.reduce((sum, r) => sum + r.meta.rows_read, 0)).toBeLessThanOrEqual(
      ROWS_READ_BOUND,
    );
    expect(results.reduce((sum, r) => sum + r.meta.changes, 0)).toBe(0);
  });
});
