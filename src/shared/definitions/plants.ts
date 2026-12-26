// Every plant in the game: the seven shop families with their three kinds, and
// the twelve crafted ones (FRD R-08, R-09; FR-019, FR-145). The only place these
// are declared; the client and the Worker import them (FR-013).
//
// This file imports nothing and names no habit: `scripts/sprites/manifest.mjs`
// loads it in plain Node, and the partner's route may import it.

/** The shop families, in the shop's order, with the kinds in the order they turn up. */
export const FAMILIES = {
  marigold: {
    name: "Marigold",
    many: "marigolds",
    liters: 2,
    price: 6,
    varieties: ["french", "african", "signet"],
  },
  bluebell: {
    name: "Bluebell",
    many: "bluebells",
    liters: 4,
    price: 15,
    varieties: ["english", "spanish", "hybrid"],
  },
  foxglove: {
    name: "Foxglove",
    many: "foxgloves",
    liters: 4,
    price: 15,
    varieties: ["purple", "white", "pink"],
  },
  perennial: {
    name: "Border flower",
    many: "border flowers",
    liters: 4,
    price: 15,
    varieties: ["lavender", "foxglove", "cosmos"],
  },
  tomato: {
    name: "Tomato",
    many: "tomatoes",
    liters: 6,
    price: 20,
    varieties: ["beefsteak", "cherry", "brandywine"],
  },
  iris: {
    name: "Iris",
    many: "irises",
    liters: 6,
    price: 20,
    varieties: ["violet", "yellow", "white"],
  },
  sunflower: {
    name: "Sunflower",
    many: "sunflowers",
    liters: 8,
    price: 25,
    varieties: ["giant", "dwarf", "chocolate"],
  },
} as const;

export type Family = keyof typeof FAMILIES;

/**
 * The twelve recipes: two different families, in any colour. Each family that
 * mixes has four partners and one it does not mix with; border flowers do not
 * mix at all.
 */
export const RECIPES = {
  "lantern-bell": { name: "Lantern bell", parents: ["marigold", "bluebell"] },
  "ember-spire": { name: "Ember spire", parents: ["marigold", "foxglove"] },
  "honey-pumpkin": { name: "Honey pumpkin", parents: ["marigold", "tomato"] },
  "sunset-fan": { name: "Sunset fan", parents: ["marigold", "iris"] },
  moonflower: { name: "Moonflower", parents: ["sunflower", "bluebell"] },
  pinwheel: { name: "Pinwheel", parents: ["sunflower", "foxglove"] },
  "berry-tree": { name: "Berry tree", parents: ["sunflower", "tomato"] },
  "peacock-bloom": { name: "Peacock bloom", parents: ["sunflower", "iris"] },
  "weeping-wisteria": { name: "Weeping wisteria", parents: ["bluebell", "foxglove"] },
  "bubble-cactus": { name: "Bubble cactus", parents: ["bluebell", "tomato"] },
  "butterfly-orchid": { name: "Butterfly orchid", parents: ["foxglove", "iris"] },
  "heart-vine": { name: "Heart vine", parents: ["tomato", "iris"] },
} as const satisfies Record<
  string,
  { readonly name: string; readonly parents: readonly [Family, Family] }
>;

export type RecipeId = keyof typeof RECIPES;
