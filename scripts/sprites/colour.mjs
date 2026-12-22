// Sprite colours: the token ramps (read from the token file, never restated),
// the plant variety colours (design §3.8, the only entries outside the ramps)
// and the hybrid colour rule (design §11.5).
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

// ── OKLCH (Björn Ottosson's OKLab, the CSS Color 4 definition) ───────────────

/** @param {number} c 0..1 sRGB channel */
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
/** @param {number} c linear channel */
const toGamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

/**
 * @param {string} hex
 * @returns {[number, number, number]} L (0..1), C, H (degrees)
 */
export function hexToOklch(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => toLinear(v / 255));
  const R = r ?? 0;
  const G = g ?? 0;
  const B = b ?? 0;
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.hypot(a, bb);
  const H = ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360;
  return [L, C, H];
}

/**
 * @param {number} L
 * @param {number} C
 * @param {number} H degrees
 */
export function oklchToHex(L, C, H) {
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return `#${rgb
    .map((c) => Math.round(Math.min(1, Math.max(0, toGamma(c))) * 255))
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("")}`;
}

/** @param {number} a @param {number} b degrees; the mean along the shorter arc */
export function shortestArcMean(a, b) {
  const d = ((b - a + 540) % 360) - 180;
  return (a + d / 2 + 360) % 360;
}

/** The design §11.5 chroma bump: a hybrid is a little more vivid than its parents. */
export const CHROMA_BUMP = 0.045;

/**
 * C_MAX (design §11.5): the most saturated variety colour's chroma plus one
 * bump. Every hybrid keeps its full bump, so none matches a parent, and none
 * is more than one bump louder than the loudest plant in the yard.
 */
export const C_MAX =
  Math.max(
    ...Object.values(VARIETY_COLOUR).flatMap((v) =>
      Object.values(v).map((hex) => hexToOklch(hex)[1]),
    ),
  ) + CHROMA_BUMP;

/**
 * The hybrid colour for two parent colours (design §11.5).
 * @param {string} a @param {string} b
 */
export function hybridColour(a, b) {
  const [La, Ca, Ha] = hexToOklch(a);
  const [Lb, Cb, Hb] = hexToOklch(b);
  return oklchToHex(
    (La + Lb) / 2,
    Math.min(C_MAX, (Ca + Cb) / 2 + CHROMA_BUMP),
    shortestArcMean(Ha, Hb),
  );
}
