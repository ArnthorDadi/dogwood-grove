import { env } from "cloudflare:test";
import { beforeAll, describe, expect, it } from "vitest";
import { HABITS } from "../../src/shared/definitions/habits";
import { KINDS } from "../../src/shared/definitions/kinds";
import { PLOTS } from "../../src/shared/definitions/plots";
import { addDays } from "../../src/shared/garden";
import { stateReads } from "../../src/worker/owner-state";
import { freshGarden, today } from "./game-fixture";

// NFR-019 has to hold for years, not weeks: an action reads the same few rows
// however long the garden has grown. Ten years of every habit every day, and of
// four plants a day, are seeded; the rows read are D1's own count.
const DAYS = 3650;

async function seed(days: number): Promise<void> {
  const start = addDays(today(), -days);
  const statements: D1PreparedStatement[] = [
    env.DB.prepare("UPDATE purse SET started_on = ?").bind(start),
    env.DB.prepare("UPDATE yard SET plots_open = 12"),
  ];
  for (let d = 0; d < days; d++) {
    const day = addDays(start, d);
    for (const { id } of HABITS)
      statements.push(
        env.DB.prepare("INSERT INTO checkins (habit_id, day, created_at) VALUES (?, ?, 0)").bind(
          id,
          day,
        ),
      );
    for (let p = 0; p < 4; p++)
      statements.push(
        env.DB.prepare(
          `INSERT INTO plants (plot_id, kind, planted_on, water, bloomed_on, gathered_on)
           VALUES (?1, ?2, ?3, 9, ?3, ?3)`,
        ).bind(PLOTS[p] ?? "", KINDS[(d * 4 + p) % KINDS.length]?.id ?? "", day),
      );
  }
  for (const plot of PLOTS)
    statements.push(
      env.DB.prepare(
        "INSERT INTO plants (plot_id, kind, planted_on) VALUES (?, 'iris-violet', ?)",
      ).bind(plot, today()),
    );
  for (let k = 0; k < statements.length; k += 500) await env.DB.batch(statements.slice(k, k + 500));
}

const rowsRead = async () =>
  (await env.DB.batch(stateReads(env.DB, today()))).map((r) => r.meta.rows_read);
const sum = (reads: number[]) => reads.reduce((a, b) => a + b, 0);

describe("the owner state's reads (NFR-019, FRD §7.3)", () => {
  let early: number[];
  let late: number[];
  beforeAll(async () => {
    await freshGarden();
    await seed(120);
    await env.DB.prepare("INSERT INTO found VALUES ('goal', 'seasons', ?)").bind(today()).run();
    early = await rowsRead();
    await freshGarden();
    await seed(DAYS);
    await env.DB.prepare("INSERT INTO found VALUES ('goal', 'seasons', ?)").bind(today()).run();
    late = await rowsRead();
  }, 120_000);

  it("are no more in year ten than in month four", () => {
    expect(late).toEqual(early);
    expect(sum(late)).toBeLessThan(200);
  });

  it("stay one seek a season block for a garden that has not seen all four", async () => {
    await env.DB.prepare("DELETE FROM found").run();
    const blocks = DAYS / 28;
    expect(sum(await rowsRead()) - sum(late)).toBeLessThan(blocks * 8);
  });
});
