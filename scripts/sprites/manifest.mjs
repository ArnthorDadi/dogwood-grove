// The sprite manifest of docs/SPRITE-BRIEF.md §1 and design §11.2: every sheet's
// file name, size and frame count. 33 plant sheets and 23 scene sheets.
import { FAMILIES, RECIPES } from "../../src/shared/definitions/plants.ts";

/**
 * @typedef {{ kind: "plant", family: string, variety: string }
 *   | { kind: "crafted", plant: string }
 *   | { kind: "scene" }} SheetKind
 * @typedef {{ name: string, width: number, height: number, frames: number } & SheetKind} Sheet
 */

/** Plant sheets: 4 × 1 strips of 32 × 32 frames (seedling, sprout, bud, bloom). */
const plant = { width: 128, height: 32, frames: 4 };

/** @type {Sheet[]} */
const shop = Object.entries(FAMILIES).flatMap(([family, { varieties }]) =>
  varieties.map((variety) => ({
    name: `${family}-${variety}.png`,
    kind: /** @type {const} */ ("plant"),
    family,
    variety,
    ...plant,
  })),
);

/** @type {Sheet[]} */
const crafted = Object.keys(RECIPES).map((id) => ({
  name: `${id}.png`,
  kind: /** @type {const} */ ("crafted"),
  plant: id,
  ...plant,
}));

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
  ["roof-house.png", 768, 36, 6],
  ["roof-garden.png", 576, 20, 6],
  ["porch.png", 104, 52, 2],
  ["doghouse.png", 44, 42, 1],
  ["lantern-post.png", 48, 48, 3],
  ["name-plank.png", 32, 16, 1],
  ["plot-sign.png", 48, 24, 2],
  ["season-sign.png", 32, 32, 1],
  ["collection-note.png", 32, 32, 1],
  ["season-props.png", 256, 32, 8],
  ["vase.png", 32, 16, 2],
  ["purse-icons.png", 256, 16, 16],
  ["guide-arrow.png", 24, 12, 2],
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

/** All 56 sheets. */
export const MANIFEST = [...shop, ...crafted, ...scene];
