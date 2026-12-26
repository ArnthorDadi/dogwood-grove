/**
 * A plot's accessible name (design §6.2, §7.5; NFR-024): the plant, its stage,
 * its liters and today. No plot names a habit, because none belongs to one.
 */
import { kindOf } from "../../shared/definitions/kinds";
import type { OwnerPlant } from "../../shared/economy";
import { many } from "../copy";

export const litersLabel = (water: number, liters: number) =>
  `${water} of ${many(liters, "liter")}`;

export function plotLabel(plant: OwnerPlant | null): string {
  if (plant === null) return "Empty plot. Plant here.";
  const { name, liters } = kindOf(plant.kind);
  if (plant.stage === "bloom") return `${name}, in bloom. Ready to gather.`;
  const today = plant.watered_today ? "Watered today." : "Thirsty.";
  return `${name}, ${plant.stage}. ${litersLabel(plant.water, liters)}. ${today}`;
}
