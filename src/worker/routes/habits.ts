/**
 * `GET /api/habits` (§8.2), owner token only: the whole owner state. It is also
 * how a recovering device learns its derived token works (FR-058). It reads and
 * never writes.
 */
import { requireRole } from "../auth";
import { gardenToday, loadState } from "../owner-state";
import { errorResponse, jsonNoStore } from "../respond";

export async function getHabits(request: Request, env: Env): Promise<Response> {
  const auth = await requireRole(request, env, "owner");
  if (!auth.ok) return auth.response;
  const garden = await gardenToday(env);
  if (garden === null) return errorResponse("unauthorized");
  const { state } = await loadState(env, { timezone: garden.timezone, day: garden.today });
  return jsonNoStore(state);
}
