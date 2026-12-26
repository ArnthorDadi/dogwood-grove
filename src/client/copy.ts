/**
 * The words for what an action did, or why it could not be done: the toast's
 * one line (design §6.22, FR-177). Every string is design §7.5's.
 */
import { GOALS } from "../shared/definitions/goals";
import { kindOf, mixes } from "../shared/definitions/kinds";
import { PAINTS, ROOF_PARTS, TUNING } from "../shared/definitions/tuning";
import { countOf, type Refusal, wishReady } from "../shared/economy";
import type { GameEvent, OwnerState } from "../shared/schema";

/** "1 liter", "4 liters". */
export const many = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

const goalLine = (events: readonly GameEvent[]) =>
  events.flatMap((e) =>
    e.type === "goal" ? [`${GOALS[e.id].name}: ${many(e.hearts, "heart")}.`] : [],
  );

function watered(events: readonly GameEvent[]): string {
  const poured = events.filter((e) => e.type === "watered").length;
  const blooms = events.flatMap((e) => (e.type === "bloomed" ? [e] : []));
  const hearts = blooms.reduce((sum, e) => sum + e.hearts, 0);
  const [bloom] = blooms;
  if (poured > 1) {
    const all = `${poured} plants watered.`;
    if (blooms.length === 0) return all;
    return `${all} ${blooms.length} ${blooms.length === 1 ? "is" : "are"} in bloom: ${many(hearts, "heart")} for you.`;
  }
  if (bloom === undefined) return "";
  const { name, crafted } = kindOf(bloom.kind);
  const first = bloom.first && crafted ? " for the first time" : "";
  return `${name} is in bloom${first}. ${many(hearts, "heart")} for you.`;
}

function gathered(event: Extract<GameEvent, { type: "gathered" }>, after: OwnerState): string {
  const { kind } = event;
  if (after.wish?.includes(kind) === true && wishReady(after) && countOf(after.flowers, kind) === 1)
    return "Gathered. That makes all three for his bouquet.";
  return mixes(kind)
    ? "Gathered. The flower is in your bag, ready for crafting."
    : "Gathered. The flower is in your bag.";
}

/** What an action changed, in one message; empty when the yard has said it all. */
export function saying(events: readonly GameEvent[], after: OwnerState): string {
  const lines = events.flatMap((e): string[] => {
    switch (e.type) {
      case "gathered":
        // Gathered and replanted in one tap: the flower is the news.
        return [gathered(e, after)];
      case "planted":
        return events.some((other) => other.type === "gathered")
          ? []
          : [`${kindOf(e.kind).name} planted.`];
      case "bought":
        return events.some((other) => other.type === "planted")
          ? []
          : [`${kindOf(e.kind).name} seed is in the bag.`];
      case "plot":
        return ["A new plot is open."];
      case "painted":
        return [`${ROOF_PARTS[e.part]} in ${PAINTS[e.color].toLowerCase()}.`];
      case "crafted":
        return [
          e.first
            ? `You made something new: ${kindOf(e.kind).name}.`
            : `${kindOf(e.kind).name} seed is in the bag.`,
        ];
      case "gift":
        return e.which === "seed" ? [`${kindOf(TUNING.giftSeed).name} seed is in the bag.`] : [];
      case "bouquet":
        return [`He put them on his table. ${many(e.hearts, "heart")} for you.`];
      default:
        return [];
    }
  });
  return [watered(events), ...lines, ...goalLine(events)].filter((line) => line !== "").join(" ");
}

/** A fact and the way on, never a scolding (design §6.22). Empty when there is nothing to say. */
export function whyNot(refusal: Refusal): string {
  switch (refusal.why) {
    case "coins":
      return {
        plot: `The next plot costs ${refusal.price} coins.`,
        seed: `That costs ${refusal.price} coins.`,
        craft: `Crafting costs ${refusal.price} coins.`,
        paint: `Paint costs ${refusal.price} coins.`,
      }[refusal.what];
    case "hearts":
      return `That one is ${many(refusal.price, "heart")}.`;
    case "wet":
      return "The soil is still wet. More tomorrow.";
    case "dry":
      return "The can is empty. Tell him about your day to fill it.";
    case "in-bloom":
      return "It is in full bloom already.";
    case "same-color":
      return "It is that color already.";
    case "spent":
      return "Its water or coins are already used, so this one stays.";
    case "no-mix":
      return "Those two do not mix. You keep both flowers.";
    case "bouquet-missing":
      return "Some of its flowers are still to come.";
    default:
      return "";
  }
}
