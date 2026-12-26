// Sprite colours: the token ramps (read from the token file, never restated)
// and the shop plants' variety colours (design §3.8).
import { readFileSync } from "node:fs";

/** Design §3.8 / sprite brief §2.3: each variety's own art colour. */
export const VARIETY_COLOUR = {
  foxglove: { purple: "#7a4a86", white: "#e8e2d0", pink: "#c76a92" },
  sunflower: { giant: "#d8a328", dwarf: "#c08a26", chocolate: "#6b4423" },
  bluebell: { english: "#4a7fb5", spanish: "#3f96b8", hybrid: "#5f86c0" },
  tomato: { beefsteak: "#b8452f", cherry: "#c9543f", brandywine: "#8e4a2c" },
  marigold: { french: "#d18a20", african: "#e0a52c", signet: "#c98a2e" },
  iris: { violet: "#6e56b1", yellow: "#d1bf53", white: "#dddcec" },
  perennial: { lavender: "#8e74b4", foxglove: "#7a4a86", cosmos: "#a86a94" },
};

const RAMPS = ["grass", "soil", "wood", "sand", "clay", "teal", "lantern", "dusk"];

/**
 * The eight sprite ramps from the token file (sprite brief §2.1), keyed
 * `grass-500` and so on.
 * @param {string} css the text of research/design/design-tokens.css
 * @returns {Record<string, string>}
 */
export function readRamps(css) {
  /** @type {Record<string, string>} */
  const ramps = {};
  const re = new RegExp(`--color-(${RAMPS.join("|")})-(\\d+):\\s*(#[0-9a-fA-F]{6})`, "g");
  for (const [, family, step, hex] of css.matchAll(re)) {
    const key = `${family}-${step}`;
    ramps[key] ??= (hex ?? "").toLowerCase();
  }
  return ramps;
}

/** @param {URL | string} tokenFile */
export function loadRamps(tokenFile) {
  return readRamps(readFileSync(tokenFile, "utf8"));
}
