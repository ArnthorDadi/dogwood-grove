/**
 * `GET /api/habits` (§8.2), owner token only. This ticket serves the twelve
 * habits with an empty log, which is the whole truth while no check-in can be
 * written; ticket #9 computes `window`, `marks` and `plants` from the tables.
 * It is also how a recovering device learns its derived token works (FR-058).
 */
import { HABITS } from "../../shared/definitions/habits";
import type { HabitsResponse } from "../../shared/schema";
import { requireRole } from "../auth";
import { errorResponse, jsonNoStore } from "../respond";

export async function getHabits(request: Request, env: Env): Promise<Response> {
  const auth = await requireRole(request, env, "owner");
  if (!auth.ok) return auth.response;
  const owner = await env.DB.prepare(
    "SELECT timezone FROM access WHERE role = 'owner' LIMIT 1",
  ).first<{ timezone: string }>();
  if (owner === null) return errorResponse("unauthorized");
  const body: HabitsResponse = {
    owner: { timezone: owner.timezone },
    habits: HABITS.map((h) => ({
      habit_id: h.id,
      label: h.name,
      target: h.target,
      kind: h.kind,
      window: 0,
      marks: [false, false, false, false, false, false, false],
      plants: [],
    })),
    crosses: [],
  };
  return jsonNoStore(body);
}
