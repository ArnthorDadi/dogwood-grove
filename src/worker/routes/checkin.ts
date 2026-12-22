/**
 * `POST /api/checkin` (§8.1), owner token only: one tap on a habit records
 * that day (FR-020, FR-035) and grows the plant on its plot (FR-004).
 *
 * Idempotency is the primary key, never a read-then-insert (FR-023, FR-024).
 * The check-in insert and the plant statements of FRD §7.2 run in one batch,
 * which D1 runs as one transaction. A second identical request inserts
 * nothing, grows nothing, and gets the same answer.
 */
import { familyOf, HABITS } from "../../shared/definitions/habits";
import { VARIETY_ORDER } from "../../shared/definitions/plots";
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
  const { day } = body.value;
  const family = familyOf(habit);
  const [first, second, third] = VARIETY_ORDER[family];
  // FRD §7.2: on every plot, its plants' growth (hybrids left out) adds up
  // to its habit's check-ins. Each plant statement restores that equality,
  // so nothing is read first and a repeat, or a race, changes nothing.
  const behind = `(SELECT COUNT(*) FROM checkins WHERE habit_id = ?1)
      > (SELECT TOTAL(growth) FROM plants WHERE plot_id = ?2 AND is_cross = 0)`;
  await env.DB.batch([
    env.DB.prepare(
      "INSERT OR IGNORE INTO checkins (habit_id, day, created_at) VALUES (?1, ?2, ?3)",
    ).bind(habit.id, day, Date.now()),
    // 1. A plant is still growing: it grows by one.
    env.DB.prepare(
      `UPDATE plants SET
         growth = growth + 1,
         matured_on = CASE WHEN growth = ?3 THEN ?4 ELSE matured_on END
       WHERE id = (SELECT MAX(id) FROM plants WHERE plot_id = ?2) AND growth < ?5
         AND ${behind}`,
    ).bind(habit.id, habit.plotId, MATURE_GROWTH - 1, garden.today, MATURE_GROWTH),
    // 2. Otherwise a new one is planted. After step 1 has run, this adds nothing.
    env.DB.prepare(
      `INSERT INTO plants (plot_id, family, variety, planted_on)
       SELECT ?2, ?3,
         CASE (SELECT COUNT(*) FROM plants WHERE family = ?3 AND is_cross = 0) % 3
           WHEN 0 THEN ?4 WHEN 1 THEN ?5 ELSE ?6 END,
         ?7
       WHERE ${behind}`,
    ).bind(habit.id, habit.plotId, family, first, second, third, day),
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
