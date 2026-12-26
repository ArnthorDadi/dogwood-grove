// The 33 kinds a plot can hold, worked out from the families and the recipes.
// A kind's id is also its sprite sheet's name.
import { FAMILIES, RECIPES, type Family, type RecipeId } from "./plants";
import { TUNING } from "./tuning";

type ShopKindOf<F extends Family> = F extends Family
  ? `${F}-${(typeof FAMILIES)[F]["varieties"][number]}`
  : never;
export type ShopKindId = ShopKindOf<Family>;
export type KindId = ShopKindId | RecipeId;

interface KindBase {
  readonly id: KindId;
  readonly name: string;
  readonly liters: number;
  /** What its bloom pays, before a crafted kind's first-time extra (R-18). */
  readonly hearts: number;
}
export interface ShopKind extends KindBase {
  readonly crafted: false;
  readonly family: Family;
  readonly price: number;
  /** The kind whose first bloom puts this one in the shop (R-08). */
  readonly opensAfter: KindId | null;
}
export interface CraftedKind extends KindBase {
  readonly crafted: true;
  readonly parents: readonly [Family, Family];
}
export type Kind = ShopKind | CraftedKind;

/** Names that do not follow "Colour family". */
const OWN_NAME = new Map<string, string>([
  ["perennial-lavender", "Lavender"],
  ["perennial-foxglove", "Wild foxglove"],
  ["perennial-cosmos", "Cosmos"],
  ["bluebell-hybrid", "Woodland bluebell"],
]);

const hearts = (liters: number) => Math.round(liters * TUNING.heartsPerLiter);
const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

function keysOf<K extends string>(record: Readonly<Record<K, unknown>>): K[] {
  const keys: K[] = [];
  for (const key in record) keys.push(key);
  return keys;
}

export const FAMILY_IDS: readonly Family[] = keysOf(FAMILIES);
export const RECIPE_IDS: readonly RecipeId[] = keysOf(RECIPES);

function shopKinds<F extends Family>(family: F): ShopKind[] {
  const { name, liters, price, varieties } = FAMILIES[family];
  let opensAfter: KindId | null = null;
  return varieties.map((variety): ShopKind => {
    const id = shopKindId(family, variety);
    const kind: ShopKind = {
      id,
      name: OWN_NAME.get(id) ?? `${capital(variety)} ${name.toLowerCase()}`,
      liters,
      hearts: hearts(liters),
      crafted: false,
      family,
      price,
      opensAfter,
    };
    opensAfter = id;
    return kind;
  });
}

function shopKindId(family: Family, variety: string): ShopKindId {
  const id = SHOP_IDS.find((known) => known === `${family}-${variety}`);
  if (id === undefined) throw new Error(`No kind ${family}-${variety}`);
  return id;
}

/** Spelled out so the ids are a literal type with no assertion; a test ties it to FAMILIES. */
export const SHOP_IDS = [
  "marigold-french",
  "marigold-african",
  "marigold-signet",
  "bluebell-english",
  "bluebell-spanish",
  "bluebell-hybrid",
  "foxglove-purple",
  "foxglove-white",
  "foxglove-pink",
  "perennial-lavender",
  "perennial-foxglove",
  "perennial-cosmos",
  "tomato-beefsteak",
  "tomato-cherry",
  "tomato-brandywine",
  "iris-violet",
  "iris-yellow",
  "iris-white",
  "sunflower-giant",
  "sunflower-dwarf",
  "sunflower-chocolate",
] as const satisfies readonly ShopKindId[];

/** Shop kinds first, in family order, then the crafted ones (the collection's order). */
export const KINDS: readonly Kind[] = [
  ...FAMILY_IDS.flatMap((family) => shopKinds(family)),
  ...RECIPE_IDS.map((id): CraftedKind => {
    const { name, parents } = RECIPES[id];
    const [a, b] = parents;
    const liters =
      Math.round((FAMILIES[a].liters + FAMILIES[b].liters) / 2) + TUNING.craftedExtraLiters;
    return { id, name, liters, hearts: hearts(liters), crafted: true, parents };
  }),
];

const BY_ID = new Map<string, Kind>(KINDS.map((kind) => [kind.id, kind]));

export function isKindId(id: string): id is KindId {
  return BY_ID.has(id);
}

export function kindOf(id: KindId): Kind {
  const kind = BY_ID.get(id);
  if (kind === undefined) throw new Error(`No kind ${id}`);
  return kind;
}

/** The shop families a kind can stand for in a recipe: its own, or none when crafted. */
export function familyOf(id: KindId): Family | null {
  const kind = kindOf(id);
  return kind.crafted ? null : kind.family;
}

/** The kind two flowers make, or null when they do not mix (R-09). */
export function childOf(a: KindId, b: KindId): CraftedKind | null {
  const [one, two] = [familyOf(a), familyOf(b)];
  if (one === null || two === null || one === two) return null;
  for (const kind of KINDS) {
    if (kind.crafted && kind.parents.includes(one) && kind.parents.includes(two)) return kind;
  }
  return null;
}

/** Whether a kind is in any recipe: border flowers and crafted plants are not. */
export function mixes(id: KindId): boolean {
  const family = familyOf(id);
  return family !== null && KINDS.some((kind) => kind.crafted && kind.parents.includes(family));
}
