// The twelve habits and the plot each one grows on (FRD R-07, R-16; FR-010,
// FR-011, FR-013). Owner build and Worker only: the partner's route never
// imports this file, so no habit id, name or target can reach a viewer
// (AGENTS.md invariants 2 and 13; NFR-011).
//
// Names and targets are user-visible copy (design §7.5). Ids are stable:
// they are the `checkins.habit_id` and `habit_family.habit_id` values.
import { PLOTS, type Family, type PlotId, type PlotKind } from "./plots";

export interface Habit {
  readonly id: string;
  readonly kind: PlotKind;
  /** The name plank and the start of the plot's accessible name. */
  readonly name: string;
  /** A floor she clears with one tap, never a quota (FRD §2 "Habit target"). */
  readonly target: string;
  readonly plotId: PlotId;
}

export const HABITS = [
  { id: "core.read", kind: "core", name: "Read", target: "20 minutes", plotId: "plot.01" },
  { id: "core.exercise", kind: "core", name: "Exercise", target: "20 minutes", plotId: "plot.02" },
  { id: "core.hydrate", kind: "core", name: "Hydrate", target: "6 glasses", plotId: "plot.03" },
  { id: "core.cook", kind: "core", name: "Cook", target: "1 meal", plotId: "plot.04" },
  { id: "core.house-task", kind: "core", name: "House task", target: "1 task", plotId: "plot.05" },
  { id: "core.paint", kind: "core", name: "Paint", target: "15 minutes", plotId: "plot.06" },
  { id: "bonus.tidy-up", kind: "bonus", name: "Tidy up", target: "1 session", plotId: "plot.07" },
  {
    id: "bonus.cook-something-new",
    kind: "bonus",
    name: "Cook something new",
    target: "1 new recipe",
    plotId: "plot.08",
  },
  {
    id: "bonus.call-a-friend",
    kind: "bonus",
    name: "Call a friend",
    target: "1 call",
    plotId: "plot.09",
  },
  {
    id: "bonus.music-practice",
    kind: "bonus",
    name: "Music practice",
    target: "15 minutes",
    plotId: "plot.10",
  },
  { id: "bonus.stretch", kind: "bonus", name: "Stretch", target: "10 minutes", plotId: "plot.11" },
  { id: "bonus.journal", kind: "bonus", name: "Journal", target: "1 entry", plotId: "plot.12" },
] as const satisfies readonly Habit[];

export type HabitId = (typeof HABITS)[number]["id"];

/** A habit's family is its plot's (FR-011): the `habit_family` seed. */
export function familyOf(habit: Pick<Habit, "plotId">): Family {
  const plot = PLOTS.find((p) => p.id === habit.plotId);
  if (!plot) throw new Error(`No plot ${habit.plotId}`);
  return plot.family;
}
