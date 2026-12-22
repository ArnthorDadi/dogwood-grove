// A `GET /api/habits` body for client tests: the twelve habits, nothing done yet.
import { HABITS } from "../../src/shared/definitions/habits";
import type { HabitsResponse } from "../../src/shared/schema";

export function habitsBody(timezone = "Atlantic/Reykjavik"): HabitsResponse {
  return {
    owner: { timezone },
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
}
