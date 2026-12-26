/**
 * The owner state (§8.2), read from the tables. Every lookup is an index seek
 * over what is open, standing, held or found, so it costs the same few rows in
 * year ten as on day one (NFR-019, FRD §7.3).
 */
import { HABITS } from "../shared/definitions/habits";
import { PLOTS } from "../shared/definitions/plots";
import { TUNING } from "../shared/definitions/tuning";
import { wishFor } from "../shared/economy";
import { dayIn, SEASONS, seasonOn, stageFor } from "../shared/garden";
import { isKindId } from "../shared/definitions/kinds";
import { OwnerState } from "../shared/schema";

/** The garden's timezone and its current date there, or null before setup. */
export async function gardenToday(env: Env): Promise<{ timezone: string; today: string } | null> {
  const owner = await env.DB.prepare(
    "SELECT timezone FROM access WHERE role = 'owner' LIMIT 1",
  ).first<{ timezone: string }>();
  if (owner === null) return null;
  return { timezone: owner.timezone, today: dayIn(owner.timezone, Date.now()) };
}

export interface Loaded {
  readonly state: OwnerState;
  /** Whether `state.wish` is due and not stored yet: the next write stores it (R-34). */
  readonly wishIsNew: boolean;
  readonly bouquets: number;
  readonly bouquetOn: string | null;
  /** What his phone shows for each favour (R-33). */
  readonly lines: ReadonlyMap<string, string>;
}

/**
 * The reads, as statements, so a write can add them to its own batch and answer
 * with the state that write left.
 */
export function stateReads(db: D1Database, day: string): D1PreparedStatement[] {
  return [
    db.prepare("SELECT * FROM purse WHERE id = 1"),
    db.prepare("SELECT * FROM yard WHERE id = 1"),
    db.prepare("SELECT plot_id, kind, water, watered_on FROM plants WHERE gathered_on IS NULL"),
    db.prepare("SELECT item, kind, count FROM stock WHERE count > 0"),
    db.prepare("SELECT what, id FROM found ORDER BY rowid"),
    db.prepare("SELECT id, title, price, phone_line FROM favour_menu ORDER BY position, id"),
    db.prepare("SELECT id, favour_id, picked_on, done FROM favours ORDER BY id"),
    // The kinds that have bloomed: one seek to each next kind in the index, not
    // a scan of every plant there has been.
    db.prepare(
      `WITH RECURSIVE bloomed (kind) AS (
         SELECT (SELECT MIN(kind) FROM plants WHERE bloomed_on IS NOT NULL)
         UNION ALL
         SELECT (SELECT MIN(p.kind) FROM plants p
                  WHERE p.bloomed_on IS NOT NULL AND p.kind > bloomed.kind)
           FROM bloomed WHERE bloomed.kind IS NOT NULL)
       SELECT kind FROM bloomed WHERE kind IS NOT NULL`,
    ),
    // The first bloom of each season block, one seek a block. Once a bloom has
    // been seen in all four seasons the goal is found and nothing is read.
    db
      .prepare(
        `WITH RECURSIVE first (day) AS (
           SELECT (SELECT MIN(bloomed_on) FROM plants WHERE bloomed_on IS NOT NULL)
            WHERE NOT EXISTS (SELECT 1 FROM found WHERE what = 'goal' AND id = 'seasons')
           UNION ALL
           SELECT (SELECT MIN(p.bloomed_on) FROM plants p
                    WHERE p.bloomed_on IS NOT NULL
                      AND p.bloomed_on >= date(first.day, '+' ||
                        (?1 - CAST(julianday(first.day)
                                 - julianday((SELECT started_on FROM purse)) AS INTEGER) % ?1)
                        || ' days'))
             FROM first WHERE first.day IS NOT NULL)
         SELECT day FROM first WHERE day IS NOT NULL`,
      )
      .bind(TUNING.daysPerSeason),
    db
      .prepare(
        `SELECT habit_id FROM checkins WHERE day = ?
            AND habit_id IN (${HABITS.map(() => "?").join(", ")}) ORDER BY created_at`,
      )
      .bind(day, ...HABITS.map((habit) => habit.id)),
  ];
}

const list = (joined: unknown): string[] =>
  typeof joined === "string" && joined !== "" ? joined.split(",") : [];

/** Builds the state from the results of `stateReads`, in the same order. */
export function toState(
  results: readonly D1Result[],
  at: { timezone: string; day: string },
): Loaded {
  const rows = (n: number): Record<string, unknown>[] =>
    (results[n]?.results ?? []).flatMap((row) =>
      typeof row === "object" && row !== null ? [{ ...row }] : [],
    );
  const purse = rows(0)[0];
  const yard = rows(1)[0];
  if (purse === undefined || yard === undefined) throw new Error("no purse or yard row");
  const standing = new Map(rows(2).map((row) => [row.plot_id, row]));
  const stock = (item: string): Record<string, unknown> => {
    const bag: Record<string, unknown> = {};
    for (const row of rows(3)) if (row.item === item) bag[String(row.kind)] = row.count;
    return bag;
  };
  const found = (what: string) =>
    rows(4)
      .filter((row) => row.what === what)
      .map((row) => row.id);
  const menu = rows(5);
  const goals = found("goal");
  const startedOn = String(purse.started_on);

  // Parsed with the contract: a row the contract does not know is an error
  // here, and never a wrong picture on her page.
  const stored = OwnerState.parse({
    owner: { timezone: at.timezone },
    day: at.day,
    started_on: startedOn,
    season: seasonOn(startedOn, at.day),
    today: rows(9).map((row) => row.habit_id),
    purse: { water: purse.water, coins: purse.coins, hearts: purse.hearts },
    plots: PLOTS.slice(0, Number(yard.plots_open)).map((id) => {
      const row = standing.get(id);
      if (row === undefined) return { id, plant: null };
      const kind = String(row.kind);
      if (!isKindId(kind)) throw new Error("unknown kind");
      const water = Number(row.water);
      const watered_today = typeof row.watered_on === "string" && row.watered_on >= at.day;
      return { id, plant: { kind, water, watered_today, stage: stageFor(kind, water) } };
    }),
    roofs: { house: yard.roof_house, garden: yard.roof_garden },
    seeds: stock("seed"),
    flowers: stock("flower"),
    collection: rows(7).map((row) => row.kind),
    seasons: goals.includes("seasons")
      ? SEASONS
      : [...new Set(rows(8).map((row) => seasonOn(startedOn, String(row.day))))],
    recipes: found("recipe"),
    goals,
    gifts: { coins: purse.gift_coins === 1, seed: purse.gift_seed === 1 },
    wish: purse.wish === null ? null : list(purse.wish),
    vase: list(yard.vase),
    favours: menu.map(({ id, title, price }) => ({ id, title, price })),
    tickets: rows(6).map((row) => ({
      id: row.id,
      favour_id: row.favour_id,
      picked_on: row.picked_on,
      done: row.done === 1,
    })),
  });

  // FR-158: his next wish, when he has none and the last bouquet was on an
  // earlier day. It is worked out here and stored by the next write.
  const bouquets = Number(purse.bouquets);
  const bouquetOn = typeof purse.bouquet_on === "string" ? purse.bouquet_on : null;
  const due = stored.wish === null && (bouquetOn === null || bouquetOn < at.day);
  const wish = due ? wishFor(stored.collection, bouquets, stored.vase) : stored.wish;
  return {
    state: { ...stored, wish },
    wishIsNew: due && wish !== null,
    bouquets,
    bouquetOn,
    lines: new Map(menu.map((row) => [String(row.id), String(row.phone_line)])),
  };
}

export async function loadState(env: Env, at: { timezone: string; day: string }): Promise<Loaded> {
  return toState(await env.DB.batch(stateReads(env.DB, at.day)), at);
}
