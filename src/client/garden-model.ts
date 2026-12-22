/**
 * The owner's garden as the client holds it, and the pure steps a tap takes
 * through it (FR-021, FR-025, FR-128). The store owns the one mutation path,
 * `recordHabit`; these functions only build new values from old ones.
 *
 * Every type here is deeply readonly (NFR-014): the snapshot React reads can
 * only change by the store swapping in a new one.
 */
import { familyOf, HABITS } from "../shared/definitions/habits";
import {
  addDays,
  daysBetween,
  grow,
  marksFor,
  type Plant,
  type Stage,
  stageFor,
  windowOf,
} from "../shared/garden";
import type { CheckinResponse, HabitsResponse } from "../shared/schema";

export type DeepReadonly<T> = T extends (infer U)[]
  ? readonly DeepReadonly<U>[]
  : T extends object
    ? { readonly [K in keyof T]: DeepReadonly<T[K]> }
    : T;

export type GardenHabit = DeepReadonly<{
  habit_id: string;
  label: string;
  target: string;
  kind: "core" | "bonus";
  window: number;
  /** The last seven days, oldest first, today last (FR-039). */
  marks: boolean[];
  /** In the order added: the last is the plant on show (§8.2). */
  plants: Plant[];
}>;

export type Garden = DeepReadonly<{
  timezone: string;
  /** The garden's date the marks and stages are drawn for (R-24). */
  today: string;
  habits: GardenHabit[];
}>;

/** How a tapped plant moves (design §8.2); null when only the soil changes. */
export type MotionKind = "sprout" | "unfurl" | "open" | "bloom" | "rollback";

export function toGarden(res: HabitsResponse, today: string): Garden {
  return {
    timezone: res.owner.timezone,
    today,
    habits: res.habits.map((h) => ({
      habit_id: h.habit_id,
      label: h.label,
      target: h.target,
      kind: h.kind,
      window: h.window,
      marks: h.marks,
      plants: h.plants.map((p) => ({
        family: p.family,
        variety: p.variety,
        growth: p.growth,
        is_cross: p.is_cross,
        planted_on: p.planted_on,
        matured_on: p.matured_on,
      })),
    })),
  };
}

/**
 * FR-128: the date moved on while the page was open. The marks move along
 * from what the client already holds; no request is made. Soil, season and
 * stages follow from `today` when the garden is drawn.
 */
export function advanceTo(garden: Garden, today: string): Garden {
  if (daysBetween(garden.today, today) <= 0) return garden;
  return {
    ...garden,
    today,
    habits: garden.habits.map((h) => {
      const done = h.marks.flatMap((m, i) => (m ? [addDays(garden.today, i - 6)] : []));
      const marks = marksFor(done, today);
      return { ...h, marks, window: windowOf(marks) };
    }),
  };
}

const stageOf = (plants: readonly Plant[], today: string): Stage | null => {
  const shown = plants.at(-1);
  return shown === undefined ? null : stageFor(shown, today);
};

function motionBetween(before: readonly Plant[], after: readonly Plant[], today: string) {
  if (after.length > before.length) return "sprout";
  const from = stageOf(before, today);
  const to = stageOf(after, today);
  if (from === to) return null;
  return to === "sprout" ? "unfurl" : to === "bud" ? "open" : "bloom";
}

/**
 * The tap's optimistic transition (FR-021): today's mark, and the plant on
 * show grown or a new one planted, by the same rule the server applies. Null
 * when today is already done, which makes the tap a no-op (FR-023, FR-027).
 */
export function tapped(
  garden: Garden,
  habitId: string,
): { garden: Garden; motion: MotionKind | null } | null {
  const habit = garden.habits.find((h) => h.habit_id === habitId);
  const definition = HABITS.find((h) => h.id === habitId);
  if (habit === undefined || definition === undefined || habit.marks.at(-1) === true) return null;
  const family = familyOf(definition);
  const plantsSoFar = garden.habits
    .flatMap((h) => h.plants)
    .filter((p) => p.family === family && !p.is_cross).length;
  const plants = grow(habit.plants, {
    family,
    plantsSoFar,
    day: garden.today,
    today: garden.today,
  });
  const marks = [...habit.marks.slice(0, -1), true];
  const next: GardenHabit = { ...habit, plants, marks, window: windowOf(marks) };
  return {
    garden: replaceHabit(garden, next),
    motion: motionBetween(habit.plants, plants, garden.today),
  };
}

/** The server's word on the plant on show and the window replaces the guess. */
export function confirmed(garden: Garden, habitId: string, res: CheckinResponse): Garden {
  const habit = garden.habits.find((h) => h.habit_id === habitId);
  const shown = habit?.plants.at(-1);
  if (habit === undefined || shown === undefined) return garden;
  const plant: Plant = {
    ...shown,
    family: res.plant.family,
    variety: res.plant.variety,
    growth: res.plant.growth,
    matured_on: res.plant.matured_on,
  };
  return replaceHabit(garden, {
    ...habit,
    plants: [...habit.plants.slice(0, -1), plant],
    window: res.window,
  });
}

export function replaceHabit(garden: Garden, habit: GardenHabit): Garden {
  return {
    ...garden,
    habits: garden.habits.map((h) => (h.habit_id === habit.habit_id ? habit : h)),
  };
}
