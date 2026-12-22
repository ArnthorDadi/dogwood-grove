/**
 * `GET /api/habits` (§8.2), owner token only: each habit with its 7-day
 * window, its day marks and the plants grown on its plot. It is also how a
 * recovering device learns its derived token works (FR-058).
 */
import { HABITS } from "../../shared/definitions/habits";
import type { HabitsResponse } from "../../shared/schema";
import { requireRole } from "../auth";
import { gardenToday, habitEntry, type PlantRow, windowDays } from "../garden-state";
import { errorResponse, jsonNoStore } from "../respond";

export async function getHabits(request: Request, env: Env): Promise<Response> {
  const auth = await requireRole(request, env, "owner");
  if (!auth.ok) return auth.response;
  const garden = await gardenToday(env);
  if (garden === null) return errorResponse("unauthorized");
  const [days, { results: plants }] = await Promise.all([
    windowDays(
      env,
      garden.today,
      HABITS.map((h) => h.id),
    ),
    env.DB.prepare("SELECT * FROM plants ORDER BY id").all<PlantRow>(),
  ]);
  const body: HabitsResponse = {
    owner: { timezone: garden.timezone },
    habits: HABITS.map((h) =>
      habitEntry(
        h,
        days.get(h.id) ?? [],
        plants.filter((p) => p.plot_id === h.plotId),
        garden.today,
      ),
    ),
    crosses: [],
  };
  return jsonNoStore(body);
}
