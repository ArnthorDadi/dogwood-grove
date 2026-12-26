// The twelve habits she can tell him about (FRD R-16; FR-010, FR-013). Owner
// build and Worker only: the partner's route never imports this file, and
// neither does any economy module, so no habit id or name can reach a viewer
// (AGENTS.md invariants 2 and 13; NFR-011).
//
// Every habit pays the same (R-31). Names are user-visible copy (design §7.5).
// Ids are stable: they are the `checkins.habit_id` values.
export interface Habit {
  readonly id: string;
  readonly name: string;
}

export const HABITS = [
  { id: "core.read", name: "Read" },
  { id: "core.exercise", name: "Exercise" },
  { id: "core.hydrate", name: "Hydrate" },
  { id: "core.cook", name: "Cook" },
  { id: "core.house-task", name: "House task" },
  { id: "core.paint", name: "Paint" },
  { id: "bonus.tidy-up", name: "Tidy up" },
  { id: "bonus.cook-something-new", name: "Cook something new" },
  { id: "bonus.call-a-friend", name: "Call a friend" },
  { id: "bonus.music-practice", name: "Music practice" },
  { id: "bonus.stretch", name: "Stretch" },
  { id: "bonus.journal", name: "Journal" },
] as const satisfies readonly Habit[];

export type HabitId = (typeof HABITS)[number]["id"];

export function isHabitId(id: string): id is HabitId {
  return HABITS.some((habit) => habit.id === id);
}
