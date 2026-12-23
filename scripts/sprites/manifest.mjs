// The sprite manifest of docs/SPRITE-BRIEF.md §1.1–§1.2: every sheet's file
// name, size and frame count. 57 plant sheets and 18 scene and utility sheets.

import { VARIETY_ORDER } from "../../src/shared/definitions/plots.ts";

/** FRD R-08: each family's variety order, from the one shared declaration (FR-013). */
export const VARIETIES = VARIETY_ORDER;

/** The six families that cross (FRD R-12, R-17: never the perennials). */
export const CORE_FAMILIES = Object.keys(VARIETIES).filter((f) => f !== "perennial");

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
  ["plot-soil.png", 160, 192, 24],
  ["ground-spring.png", 64, 64, 1],
  ["ground-summer.png", 64, 64, 1],
  ["ground-autumn.png", 64, 64, 1],
  ["ground-winter.png", 64, 64, 1],
  ["path.png", 88, 72, 4],
  ["house.png", 256, 80, 2],
  ["porch.png", 104, 52, 2],
  ["doghouse.png", 44, 42, 1],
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

/** All 75 sheets. */
export const MANIFEST = [...plants, ...hybrids, ...scene];
