/**
 * `POST /api/checkin` (§8.1), owner token only: one tap on a habit records
 * that day (FR-020, FR-035) and grows the plant on its plot (FR-004).
 *
 * Idempotency is the primary key, never a read-then-insert (FR-023, FR-024).
 * The check-in insert and the plant write run in one batch, which D1 runs as
 * one transaction (FRD §7.2). The plant write happens only when the insert
 * added the row (`changes() = 1`), so a repeat inserts nothing and grows
 * nothing, and two days racing each add one day of growth to the plot. Every lookup is
 * an index seek, so a tap reads the same few rows in year ten as on day one.
 */
import { familyOf, HABITS } from "../../shared/definitions/habits";
import { type Family, VARIETY_ORDER } from "../../shared/definitions/plots";
import { isInFlower, MATURE_GROWTH, seasonFor, stageFor } from "../../shared/garden";
import { CheckinRequest, type CheckinResponse } from "../../shared/schema";
import { requireRole } from "../auth";
import { gardenToday, type PlantRow, toPlant, windowDays } from "../garden-state";
import { errorResponse, jsonNoStore, readBody } from "../respond";

export async function postCheckin(request: Request, env: Env): Promise<Response> {
  const auth = await requireRole(request, env, "owner");
  if (!auth.ok) return auth.response;
  const body = await readBody(request, CheckinRequest);
  if (!body.ok) return body.response;
  const habit = HABITS.find((h) => h.id === body.value.habit_id);
  if (habit === undefined) return errorResponse("invalid_request");
  const garden = await gardenToday(env);
  if (garden === null) return errorResponse("unauthorized");

  // The client's `day` is trusted: only the owner token writes, and it is
  // her day (R-24). The garden's own date decides maturity (FR-007).
  await env.DB.batch(
    checkinWrite(
      env.DB,
      { habit: habit.id, plot: habit.plotId, family: familyOf(habit) },
      {
        day: body.value.day,
        today: garden.today,
        now: Date.now(),
      },
    ),
  );

  const [row, days] = await Promise.all([
    env.DB.prepare("SELECT * FROM plants WHERE plot_id = ? ORDER BY id DESC LIMIT 1")
      .bind(habit.plotId)
      .first<PlantRow>(),
    windowDays(env, garden.today, [habit.id]),
  ]);
  if (row === null) return errorResponse("internal_error");
  const plant = toPlant(row);
  const stage = stageFor(plant, garden.today);
  const result: CheckinResponse = {
    ok: true,
    plant: {
      id: row.id,
      plot_id: row.plot_id,
      family: plant.family,
      variety: plant.variety,
      stage,
      growth: plant.growth,
      matured_on: plant.matured_on,
      in_flower: isInFlower(plant.family, seasonFor(garden.today), stage),
    },
    window: days.get(habit.id)?.length ?? 0,
    crosses: [],
  };
  return jsonNoStore(result);
}

/**
 * The check-in write (FRD §7.2): the check-in row, then one plant statement.
 *
 * The plant statement reads `changes()` from the insert before it, so it acts
 * only when this request added the check-in. It names the newest plant on the
 * plot when that plant is still growing: the row exists, and the conflict
 * grows it by one, setting `matured_on` on its seventh day. Otherwise the id
 * is NULL and a new plant is planted, its variety the successor of the
 * family's newest variety (sequential and cyclic, FR-019).
 */
export function checkinWrite(
  db: D1Database,
  target: { habit: string; plot: string; family: Family },
  at: { day: string; today: string; now: number },
): D1PreparedStatement[] {
  const [first, second, third] = VARIETY_ORDER[target.family];
  return [
    db
      .prepare("INSERT OR IGNORE INTO checkins (habit_id, day, created_at) VALUES (?1, ?2, ?3)")
      .bind(target.habit, at.day, at.now),
    db
      .prepare(
        `INSERT INTO plants (id, plot_id, family, variety, planted_on)
         SELECT
           (SELECT id FROM plants
             WHERE id = (SELECT MAX(id) FROM plants WHERE plot_id = ?1) AND growth < ?7),
           ?1, ?2,
           CASE (SELECT variety FROM plants WHERE family = ?2 AND is_cross = 0
                 ORDER BY id DESC LIMIT 1)
             WHEN ?3 THEN ?4 WHEN ?4 THEN ?5 ELSE ?3 END,
           ?6
         WHERE changes() = 1
         ON CONFLICT (id) DO UPDATE SET
           growth = growth + 1,
           matured_on = CASE WHEN growth = ?7 - 1 THEN ?8 ELSE matured_on END`,
      )
      .bind(target.plot, target.family, first, second, third, at.day, MATURE_GROWTH, at.today),
  ];
}
