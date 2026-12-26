/**
 * The game writes (§8.1), owner token only. Each request names an action and its
 * subject; the shared rules decide what it pays, takes, grows and finds
 * (FR-136), and one transaction writes it. The answer is the whole owner state
 * after the write, read in that same transaction.
 */
import { isHabitId } from "../../shared/definitions/habits";
import { TUNING } from "../../shared/definitions/tuning";
import { apply } from "../../shared/economy";
import { daysBetween } from "../../shared/garden";
import { Action, type ActionName, type ActionResponse, type GameEvent } from "../../shared/schema";
import { requireRole } from "../auth";
import { gameWrites } from "../game-writes";
import { gardenToday, loadState, stateReads, toState } from "../owner-state";
import { errorResponse, jsonNoStore } from "../respond";

/** How often an action is decided again when another request got in between. */
const TRIES = 4;

export function actionHandler(name: ActionName) {
  return async (request: Request, env: Env): Promise<Response> => {
    const auth = await requireRole(request, env, "owner");
    if (!auth.ok) return auth.response;
    const action = await readAction(request, name);
    if (action === null) return errorResponse("invalid_request");
    const garden = await gardenToday(env);
    if (garden === null) return errorResponse("unauthorized");
    const { timezone, today } = garden;

    // The day is the one of her tap (R-24, FR-037). A request can cross midnight,
    // and her clock can be a little off; further away is not a day she can act on.
    const day = "day" in action.body ? action.body.day : today;
    if (Math.abs(daysBetween(today, day)) > 1) return errorResponse("conflict");

    // Her phone can already be on tomorrow: the answer is then about that day too.
    const shown = daysBetween(today, day) > 0 ? day : today;

    const answer = async (writes: D1PreparedStatement[]) => {
      const results = await env.DB.batch([...writes, ...stateReads(env.DB, shown)]);
      const loaded = toState(results.slice(writes.length), { timezone, day: shown });
      return { loaded, results };
    };
    const respond = (state: ActionResponse["state"], events: GameEvent[]) =>
      jsonNoStore({ ok: true, state, events } satisfies ActionResponse);

    if (action.name === "tell" || action.name === "untell") {
      const { habit_id } = action.body;
      if (!isHabitId(habit_id)) return errorResponse("invalid_request");
      const telling = action.name === "tell";
      if (!telling && day !== shown) return errorResponse("conflict");
      const { loaded, results } = await answer(
        telling ? tell(env.DB, habit_id, day) : untell(env.DB, habit_id, day),
      );
      const changed = results[0]?.meta.changes === 1;
      if (!changed && !telling) return errorResponse("conflict");
      if (loaded.wishIsNew) await storeWish(env.DB, loaded);
      // Telling the same thing again pays nothing and is no error (FR-023).
      return respond(
        loaded.state,
        changed ? [{ type: telling ? "told" : "untold", habit_id }] : [],
      );
    }

    for (let attempt = 1; attempt <= TRIES; attempt++) {
      const before = await loadState(env, { timezone, day });
      const outcome = apply(before.state, action);
      if (!outcome.ok) return errorResponse("conflict");
      try {
        const { loaded } = await answer(gameWrites(env.DB, before, outcome, action));
        return respond(
          loaded.state,
          outcome.events.map((event) =>
            event.type === "picked"
              ? { ...event, line: before.lines.get(event.favour_id) ?? null }
              : event,
          ),
        );
      } catch (error) {
        // A row had changed since it was read: nothing was written, so decide again.
        if (!(error instanceof Error && /constraint failed/i.test(error.message))) throw error;
      }
    }
    return errorResponse("conflict");
  };
}

async function readAction(request: Request, name: ActionName): Promise<Action | null> {
  try {
    const text = await request.text();
    const body: unknown = text === "" ? {} : JSON.parse(text);
    return Action.safeParse({ name, body }).data ?? null;
  } catch {
    return null;
  }
}

/** The primary key decides whether it is new, and only a new one pays (FR-023, FR-024). */
function tell(db: D1Database, habit: string, day: string): D1PreparedStatement[] {
  return [
    db
      .prepare("INSERT OR IGNORE INTO checkins (habit_id, day, created_at) VALUES (?, ?, ?)")
      .bind(habit, day, Date.now()),
    db
      .prepare("UPDATE purse SET water = water + ?, coins = coins + ? WHERE changes() = 1")
      .bind(TUNING.waterPerHabit, TUNING.coinsPerHabit),
  ];
}

/** Taken back only while the purse still holds what it paid (FR-027). */
function untell(db: D1Database, habit: string, day: string): D1PreparedStatement[] {
  return [
    db
      .prepare(
        `DELETE FROM checkins WHERE habit_id = ? AND day = ?
            AND EXISTS (SELECT 1 FROM purse WHERE water >= ? AND coins >= ?)`,
      )
      .bind(habit, day, TUNING.waterPerHabit, TUNING.coinsPerHabit),
    db
      .prepare("UPDATE purse SET water = water - ?, coins = coins - ? WHERE changes() = 1")
      .bind(TUNING.waterPerHabit, TUNING.coinsPerHabit),
  ];
}

/** His wish is set by the first write of a day, and stays until she gives it (R-34). */
async function storeWish(
  db: D1Database,
  { state, bouquets }: Awaited<ReturnType<typeof loadState>>,
) {
  await db
    .prepare("UPDATE purse SET wish = ? WHERE id = 1 AND wish IS NULL AND bouquets = ?")
    .bind(state.wish?.join(",") ?? null, bouquets)
    .run();
}
