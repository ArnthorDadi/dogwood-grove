/**
 * What an action writes, as the statements of one `batch()`, which D1 runs as
 * one transaction (FRD §7.3, FR-135).
 *
 * The shared rules decided what happens from the state read just before. Each
 * statement here changes its row only if that row is still as it was read, and
 * is followed by a check that stops the whole transaction when it changed
 * nothing. So two requests arriving together can never both spend the same
 * coins: one goes through, the other leaves no trace and is decided again.
 */
import type { KindId } from "../shared/definitions/kinds";
import { countOf, kindsIn, type Bag } from "../shared/economy";
import type { Action, GameEvent, OwnerState } from "../shared/schema";
import type { Loaded } from "./owner-state";

const joined = (kinds: readonly KindId[] | null) => (kinds === null ? null : kinds.join(","));

export function gameWrites(
  db: D1Database,
  before: Loaded,
  after: { state: OwnerState; events: readonly GameEvent[] },
  action: Action,
): D1PreparedStatement[] {
  const { state: from } = before;
  const { state: to, events } = after;
  const day = from.day;
  const writes: D1PreparedStatement[] = [];
  /** A write that has to change a row. If it did not, `water >= 0` fails and nothing is kept. */
  const must = (statement: D1PreparedStatement) => {
    writes.push(statement, db.prepare("UPDATE purse SET water = -1 WHERE changes() = 0"));
  };

  const gave = events.some((e) => e.type === "bouquet");
  const purse = (state: OwnerState, wish: OwnerState["wish"]) => [
    state.purse.water,
    state.purse.coins,
    state.purse.hearts,
    Number(state.gifts.coins),
    Number(state.gifts.seed),
    joined(wish),
  ];
  const had = purse(from, before.wishIsNew ? null : from.wish);
  const has = purse(to, to.wish);
  if (gave || had.some((value, i) => value !== has[i])) {
    must(
      db
        .prepare(
          `UPDATE purse SET water = ?, coins = ?, hearts = ?, gift_coins = ?, gift_seed = ?,
                  wish = ?, bouquets = ?, bouquet_on = ?
            WHERE id = 1 AND water = ? AND coins = ? AND hearts = ? AND gift_coins = ?
              AND gift_seed = ? AND wish IS ? AND bouquets = ?`,
        )
        .bind(
          ...has,
          before.bouquets + (gave ? 1 : 0),
          gave ? day : before.bouquetOn,
          ...had,
          before.bouquets,
        ),
    );
  }

  const stock = (item: "seed" | "flower", was: Bag, is: Bag) => {
    for (const kind of new Set([...kindsIn(was), ...kindsIn(is)])) {
      const [old, count] = [countOf(was, kind), countOf(is, kind)];
      if (old === count) continue;
      must(
        db
          .prepare(
            `INSERT INTO stock (item, kind, count) VALUES (?1, ?2, ?3)
             ON CONFLICT (item, kind) DO UPDATE SET count = ?3 WHERE count = ?4`,
          )
          .bind(item, kind, count, old),
      );
    }
  };
  stock("seed", from.seeds, to.seeds);
  stock("flower", from.flowers, to.flowers);

  for (const event of events) {
    switch (event.type) {
      case "watered": {
        const water = from.plots.find((p) => p.id === event.plot)?.plant?.water ?? 0;
        must(
          db
            .prepare(
              `UPDATE plants SET water = water + 1, watered_on = ?1
                WHERE plot_id = ?2 AND gathered_on IS NULL AND water = ?3
                  AND (watered_on IS NULL OR watered_on < ?1)`,
            )
            .bind(day, event.plot, water),
        );
        break;
      }
      case "bloomed":
        must(
          db
            .prepare(
              `UPDATE plants SET bloomed_on = ?
                WHERE plot_id = ? AND gathered_on IS NULL AND bloomed_on IS NULL`,
            )
            .bind(day, event.plot),
        );
        break;
      case "gathered":
        must(
          db
            .prepare(
              `UPDATE plants SET gathered_on = ?
                WHERE plot_id = ? AND kind = ? AND gathered_on IS NULL
                  AND bloomed_on IS NOT NULL`,
            )
            .bind(day, event.plot, event.kind),
        );
        break;
      case "planted":
        // `plants_standing` refuses a second plant in the plot (FR-009).
        must(
          db
            .prepare("INSERT INTO plants (plot_id, kind, planted_on) VALUES (?, ?, ?)")
            .bind(event.plot, event.kind, day),
        );
        break;
      case "plot":
        must(
          db
            .prepare("UPDATE yard SET plots_open = ? WHERE id = 1 AND plots_open = ?")
            .bind(to.plots.length, from.plots.length),
        );
        break;
      case "painted":
        must(
          db
            .prepare("UPDATE yard SET roof_house = ?, roof_garden = ? WHERE id = 1")
            .bind(to.roofs.house, to.roofs.garden),
        );
        break;
      case "bouquet":
        must(db.prepare("UPDATE yard SET vase = ? WHERE id = 1").bind(joined(to.vase)));
        break;
      case "crafted":
        // The primary key of `found` refuses the same find twice (FR-151).
        if (event.first) must(find(db, "recipe", event.kind, day));
        break;
      case "goal":
        must(find(db, "goal", event.id, day));
        break;
      case "picked": {
        const price = from.favours.find((f) => f.id === event.favour_id)?.price ?? 0;
        must(
          db
            .prepare("INSERT INTO favours (favour_id, price, picked_on) VALUES (?, ?, ?)")
            .bind(event.favour_id, price, day),
        );
        break;
      }
    }
  }
  if (action.name === "happened") {
    must(
      db
        .prepare("UPDATE favours SET done = ? WHERE id = ?")
        .bind(Number(action.body.done), action.body.id),
    );
  }
  return writes;
}

function find(db: D1Database, what: "recipe" | "goal", id: string, day: string) {
  return db.prepare("INSERT INTO found (what, id, found_on) VALUES (?, ?, ?)").bind(what, id, day);
}
