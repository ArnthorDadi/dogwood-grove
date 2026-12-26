// Draws one sheet of the manifest (sprite brief §6.0): the loop prototype's art
// at the exact sizes, in the token ramps' colours; no black, white or red.
import { Canvas } from "./canvas.mjs";
import { VARIETY_COLOUR } from "./colour.mjs";
import { drawCrafted } from "./crafted.mjs";
import { drawPlant } from "./plants.mjs";
import { SCENE } from "./scene.mjs";

/**
 * A ramp colour by key, such as `grass-500`. A missing key throws: a silent
 * empty colour would encode as black (NFR-009).
 * @param {Record<string, string>} r @param {string} key
 */
function pick(r, key) {
  const hex = r[key];
  if (!hex) throw new Error(`no sprite colour ${key}`);
  return hex;
}

/**
 * @param {import("./manifest.mjs").Sheet} sheet
 * @param {Record<string, string>} r the token ramps
 * @returns {Canvas}
 */
export function drawSheet(sheet, r) {
  const c = new Canvas(sheet.width, sheet.height);
  /** @param {string} key */
  const ramp = (key) => pick(r, key);
  if (sheet.kind === "scene") {
    const draw = SCENE[sheet.name];
    if (!draw) throw new Error(`no placeholder drawing for ${sheet.name}`);
    draw(c.rect, ramp);
    return c;
  }
  if (sheet.kind === "crafted") {
    for (let stage = 0; stage < 4; stage++) drawCrafted(c.rect, stage * 32, sheet.plant, stage);
    return c;
  }
  /** @type {Record<string, Record<string, string>>} */
  const colours = VARIETY_COLOUR;
  const petal = pick(colours[sheet.family] ?? {}, sheet.variety);
  for (let stage = 0; stage < 4; stage++)
    drawPlant(c.rect, stage * 32, sheet.family, stage, petal, ramp);
  return c;
}
