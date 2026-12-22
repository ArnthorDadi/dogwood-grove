/**
 * What the owner's habits look like today, read from the tables (§8.2). The
 * window and the day marks come from `checkins`, always (§8.4 rule 3); each
 * plant's stage is worked out for the garden's own date (R-14, R-24).
 */
import type { Habit } from "../shared/definitions/habits";
import { addDays, dayIn, marksFor, type Plant, stageFor, windowOf } from "../shared/garden";
import type { HabitsResponse } from "../shared/schema";

export interface PlantRow {
  id: number;
  plot_id: string;
  family: Plant["family"];
  variety: string;
  planted_on: string;
  growth: number;
  matured_on: string | null;
  is_cross: number;
}

/** The garden's timezone and its current date there, or null before setup. */
export async function gardenToday(env: Env): Promise<{ timezone: string; today: string } | null> {
  const owner = await env.DB.prepare(
    "SELECT timezone FROM access WHERE role = 'owner' LIMIT 1",
  ).first<{ timezone: string }>();
  if (owner === null) return null;
  return { timezone: owner.timezone, today: dayIn(owner.timezone, Date.now()) };
}

export function toPlant(row: PlantRow): Plant {
  return {
    family: row.family,
    variety: row.variety,
    growth: row.growth,
    is_cross: row.is_cross === 1,
    planted_on: row.planted_on,
    matured_on: row.matured_on,
  };
}

/** The days in the 7-day window ending today that each listed habit was done. */
export async function windowDays(
  env: Env,
  today: string,
  habitIds: readonly string[],
): Promise<Map<string, string[]>> {
  const placeholders = habitIds.map(() => "?").join(", ");
  const { results } = await env.DB.prepare(
    `SELECT habit_id, day FROM checkins WHERE day BETWEEN ? AND ? AND habit_id IN (${placeholders})`,
  )
    .bind(addDays(today, -6), today, ...habitIds)
    .all<{ habit_id: string; day: string }>();
  const days = new Map<string, string[]>();
  for (const { habit_id, day } of results) days.set(habit_id, [...(days.get(habit_id) ?? []), day]);
  return days;
}

/** One habit's entry in `GET /api/habits`. Plants are in the order they were added. */
export function habitEntry(
  habit: Habit,
  days: readonly string[],
  plants: readonly PlantRow[],
  today: string,
): HabitsResponse["habits"][number] {
  const marks = marksFor(days, today);
  return {
    habit_id: habit.id,
    label: habit.name,
    target: habit.target,
    kind: habit.kind,
    window: windowOf(marks),
    marks,
    plants: plants.map((row) => {
      const plant = toPlant(row);
      return { ...plant, stage: stageFor(plant, today) };
    }),
  };
}
