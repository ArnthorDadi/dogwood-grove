// The sprite manifest of docs/SPRITE-BRIEF.md §1.1–§1.2: every sheet's file
// name, size and frame count. 57 plant sheets and 17 scene and utility sheets.

/**
 * Sprite brief §1.1 / FRD R-08: the families and their variety order. Kept
 * equal to src/shared/definitions/plots.ts by tests/node/sprites.test.ts.
 */
export const VARIETIES = {
  foxglove: ["purple", "white", "pink"],
  sunflower: ["giant", "dwarf", "chocolate"],
  bluebell: ["english", "spanish", "hybrid"],
  tomato: ["beefsteak", "cherry", "brandywine"],
  marigold: ["french", "african", "signet"],
  iris: ["violet", "yellow", "white"],
  perennial: ["lavender", "foxglove", "cosmos"],
};

/** The six families that cross (FRD R-12, R-17: never the perennials). */
export const CORE_FAMILIES = ["foxglove", "sunflower", "bluebell", "tomato", "marigold", "iris"];

/**
 * @typedef {{ kind: "plant", family: string, variety: string }
 *   | { kind: "hybrid", family: string, a: string, b: string }
 *   | { kind: "scene" }} SheetKind
 * @typedef {{ name: string, width: number, height: number, frames: number } & SheetKind} Sheet
 */

/** Plant sheets: 4 × 1 strips of 32 × 32 frames (seedling, sprout, bud, bloom). */
const plant = { width: 128, height: 32, frames: 4 };

/** @type {Sheet[]} */
const plants = Object.entries(VARIETIES).flatMap(([family, varieties]) =>
  varieties.map((variety) => ({
    name: `${family}-${variety}.png`,
    kind: /** @type {const} */ ("plant"),
    family,
    variety,
    ...plant,
  })),
);

/** One hybrid per unordered pair, same-variety pairs included, in family order. */
/** @type {Sheet[]} */
const hybrids = CORE_FAMILIES.flatMap((family) => {
  const v = VARIETIES[/** @type {keyof typeof VARIETIES} */ (family)];
  return v.flatMap((a, i) =>
    v.slice(i).map((b) => ({
      name: `${family}-hybrid-${a}-${b}.png`,
      kind: /** @type {const} */ ("hybrid"),
      family,
      a,
      b,
      ...plant,
    })),
  );
});

/** Sprite brief §1.2. */
/** @type {Sheet[]} */
const scene = /** @type {const} */ ([
  ["plot-soil.png", 160, 32, 4],
  ["ground-spring.png", 256, 32, 8],
  ["ground-summer.png", 256, 32, 8],
  ["ground-autumn.png", 256, 32, 8],
  ["ground-winter.png", 256, 32, 8],
  ["house.png", 256, 80, 2],
  ["porch.png", 96, 48, 2],
  ["doghouse.png", 48, 32, 1],
  ["lantern-post.png", 48, 48, 3],
  ["name-plank.png", 32, 16, 1],
  ["season-sign.png", 32, 32, 1],
  ["collection-note.png", 32, 32, 1],
  ["season-props.png", 256, 32, 8],
  ["cross-ring.png", 96, 32, 3],
  ["owner-avatar.png", 336, 32, 21],
  ["owner-avatar-lantern.png", 336, 32, 21],
  ["partner-avatar.png", 80, 32, 5],
]).map(([name, width, height, frames]) => ({
  name,
  width,
  height,
  frames,
  kind: /** @type {const} */ ("scene"),
}));

/** All 74 sheets. */
export const MANIFEST = [...plants, ...hybrids, ...scene];
