/**
 * A plot's accessible name (design §6.2, §9.2; NFR-024): the habit's name,
 * the plant's state, and whether today is done, e.g.
 * "Read. Foxglove, bud. Today is done." The strings are design §7.5's.
 */
import type { Family } from "../../shared/definitions/plots";
import type { Stage } from "../../shared/garden";

export type PlotState =
  | { readonly kind: "tilled" }
  | {
      readonly kind: "plant";
      readonly family: Family;
      readonly stage: Stage;
      readonly inFlower: boolean;
    };

const capitalised = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

export function plotLabel(habitName: string, state: PlotState, doneToday: boolean): string {
  const plant =
    state.kind === "tilled"
      ? "Tilled soil."
      : state.inFlower
        ? `${capitalised(state.family)} in flower.`
        : `${capitalised(state.family)}, ${state.stage}.`;
  return `${habitName}. ${plant} ${doneToday ? "Today is done." : "Not yet today."}`;
}
