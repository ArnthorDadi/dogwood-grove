/**
 * `POST /api/checkin` (§8.1), owner token only: one tap on a habit records
 * that day (FR-020, FR-035) and grows the plant on its plot (FR-004).
 *
 * Idempotency is the primary key, never a read-then-insert (FR-023, FR-024).
 * The check-in insert and the plant write run in one batch, which D1 runs as
 * one transaction; the plant write is guarded by `changes() = 1`, so it
 * happens only when this request's insert added the row. A second identical
 * request inserts nothing, grows nothing, and gets the same answer.
 */
import { familyOf, HABITS } from "../../shared/definitions/habits";
import { isInFlower, MATURE_GROWTH, seasonFor, stageFor, varietyFor } from "../../shared/garden";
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
  const { day } = body.value;
  const family = familyOf(habit);
  const [shown, count] = await env.DB.batch<{ id: number; growth: number } | { n: number }>([
    env.DB.prepare("SELECT id, growth FROM plants WHERE plot_id = ? ORDER BY id DESC LIMIT 1").bind(
      habit.plotId,
    ),
    env.DB.prepare("SELECT COUNT(*) AS n FROM plants WHERE family = ? AND is_cross = 0").bind(
      family,
    ),
  ]);
  const shownRow = shown?.results[0];
  const growing = shownRow !== undefined && "growth" in shownRow && shownRow.growth < MATURE_GROWTH;
  const countRow = count?.results[0];
  const plantsSoFar = countRow !== undefined && "n" in countRow ? countRow.n : 0;

  const plantWrite = growing
    ? env.DB.prepare(
        `UPDATE plants
            SET growth = growth + 1,
                matured_on = CASE WHEN growth + 1 = ? THEN ? ELSE matured_on END
          WHERE id = ? AND growth < ? AND changes() = 1`,
      ).bind(MATURE_GROWTH, garden.today, shownRow.id, MATURE_GROWTH)
    : env.DB.prepare(
        `INSERT INTO plants (plot_id, family, variety, planted_on, growth, is_cross)
         SELECT ?, ?, ?, ?, 1, 0 WHERE changes() = 1`,
      ).bind(habit.plotId, family, varietyFor(family, plantsSoFar), day);

  await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO checkins (habit_id, day, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
    ).bind(habit.id, day, Date.now()),
    plantWrite,
  ]);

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
