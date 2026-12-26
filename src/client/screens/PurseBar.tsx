/**
 * What she has now: liters, coins and hearts (design §6.29). A number shows what
 * has arrived, so it goes up as each reward lands and never before (FR-175). A
 * balance and nothing else: no total, no goal, no bar.
 */
import { useSyncExternalStore } from "react";
import type { OwnerState } from "../../shared/schema";
import { many } from "../copy";
import type { Currency, Juice } from "../juice";
import { Icon } from "./parts";

export function PurseBar({ purse, juice }: { purse: OwnerState["purse"]; juice: Juice }) {
  const coming = useSyncExternalStore(juice.subscribe, juice.getSnapshot, juice.getSnapshot);
  const chips: readonly [Currency, string][] = [
    ["water", `${many(purse.water, "liter")} of water`],
    ["coins", many(purse.coins, "coin")],
    ["hearts", many(purse.hearts, "heart")],
  ];
  return (
    <div className="purse" role="group" aria-label="Purse">
      {chips.map(([kind, label]) => (
        <span key={kind} className="purse__chip" data-chip={kind}>
          <Icon name={kind} scale={2} />
          <span aria-hidden="true" className="purse__number">
            {Math.max(0, purse[kind] - coming[kind])}
          </span>
          <span className="sr-only" aria-live="polite">
            {label}
          </span>
        </span>
      ))}
    </div>
  );
}
