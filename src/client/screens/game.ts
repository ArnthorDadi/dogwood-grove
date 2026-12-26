import type { KindId } from "../../shared/definitions/kinds";
import type { Action, OwnerState } from "../../shared/schema";
import type { Act } from "../owner-store";

/** Every sheet the garden can open. */
export type SheetName =
  | { readonly name: "tell" | "shop" | "paint" | "craft" | "bag" | "goals" | "favours" | "help" }
  /** The two sheets of a plot, by its place in the yard. */
  | { readonly name: "planting"; readonly index: number }
  | { readonly name: "in-bloom"; readonly index: number; readonly kind: KindId };

/** What a sheet is given: the garden, and the one way to change it. */
export interface Game {
  readonly garden: OwnerState;
  readonly online: boolean;
  /** Does the action, says it in the toast and sends its rewards from `from`. */
  readonly run: (make: (garden: OwnerState) => Action, from?: Element | null) => Act;
  readonly open: (sheet: SheetName) => void;
  readonly close: () => Promise<void>;
}
