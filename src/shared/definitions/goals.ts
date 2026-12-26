// The sixteen goals (FRD R-32, FR-151, FR-152). Each is a fact about the garden
// that stays true: found once, paid once, kept for good. What meets a goal and
// how far along it is are in ../economy.ts.
import { FAMILIES, type Family } from "./plants";
import { FAMILY_IDS } from "./kinds";

export const GOAL_IDS = [
  "first-bloom",
  "first-plot",
  "first-craft",
  "full-yard",
  "one-each",
  "all-marigold",
  "all-bluebell",
  "all-foxglove",
  "all-perennial",
  "all-tomato",
  "all-iris",
  "all-sunflower",
  "seasons",
  "all-plots",
  "all-shop",
  "everything",
] as const;
export type GoalId = (typeof GOAL_IDS)[number];

export interface Goal {
  readonly name: string;
  readonly text: string;
  readonly hearts: number;
}

const family = (id: Family): Goal => ({
  name: `Every ${FAMILIES[id].name.toLowerCase()}`,
  text: `Bloom all three ${FAMILIES[id].many} from the seed shop.`,
  hearts: 5,
});

export const GOALS: Readonly<Record<GoalId, Goal>> = {
  "first-bloom": {
    name: "First flower",
    text: "Grow any plant all the way to bloom.",
    hearts: 3,
  },
  "first-plot": { name: "Room to grow", text: "Open a new plot.", hearts: 2 },
  "first-craft": {
    name: "Something new",
    text: "Bring a plant you crafted to bloom.",
    hearts: 5,
  },
  "full-yard": {
    name: "A yard in flower",
    text: "Have five plants in bloom at the same time.",
    hearts: 6,
  },
  "one-each": { name: "One of each", text: "Bloom every kind of flower once.", hearts: 8 },
  "all-marigold": family("marigold"),
  "all-bluebell": family("bluebell"),
  "all-foxglove": family("foxglove"),
  "all-perennial": family("perennial"),
  "all-tomato": family("tomato"),
  "all-iris": family("iris"),
  "all-sunflower": family("sunflower"),
  seasons: {
    name: "All year round",
    text: "See a plant bloom in each season.",
    hearts: 10,
  },
  "all-plots": { name: "The whole yard", text: "Open every plot.", hearts: 10 },
  "all-shop": {
    name: "Seed collector",
    text: "Bloom every plant from the seed shop.",
    hearts: 25,
  },
  everything: {
    name: "The whole grove",
    text: "Bloom every plant there is, crafted ones too.",
    hearts: 60,
  },
};

/** The family an "Every …" goal is about, or null. */
export function goalFamily(goal: GoalId): Family | null {
  return FAMILY_IDS.find((id) => goal === `all-${id}`) ?? null;
}
