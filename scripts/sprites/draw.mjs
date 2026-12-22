// Placeholder art (sprite brief §6.0): flat shapes at the exact sizes, in the
// token ramps' colours. Not pretty, only correct: plant stages at 8 / 14 / 20 /
// 26 px on the bottom 2 px row, horizontally centred; no black, white or red.
import { hybridColour, VARIETY_COLOUR } from "./colour.mjs";

/** Sprite brief §2 rule 3: the four stage heights at the 32 px tile. */
export const STAGE_HEIGHTS = [8, 14, 20, 26];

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

/** An indexed drawing surface; index 0 is transparent. */
export class Canvas {
  /** @param {number} width @param {number} height */
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.pixels = new Uint8Array(width * height);
    /** @type {string[]} */
    this.palette = [];
  }

  /** @param {string} hex */
  index(hex) {
    const at = this.palette.indexOf(hex);
    if (at >= 0) return at + 1;
    this.palette.push(hex);
    return this.palette.length;
  }

  /** @param {number} x @param {number} y @param {number} w @param {number} h @param {string} hex */
  rect(x, y, w, h, hex) {
    const i = this.index(hex);
    for (let yy = Math.max(0, y); yy < Math.min(this.height, y + h); yy++)
      for (let xx = Math.max(0, x); xx < Math.min(this.width, x + w); xx++)
        this.pixels[yy * this.width + xx] = i;
  }

  /**
   * A row of width `w` centred on the line between columns cx-1 and cx.
   * @param {number} cx @param {number} y @param {number} w @param {string} hex
   */
  row(cx, y, w, hex) {
    this.rect(cx - w / 2, y, w, 1, hex);
  }
}

/**
 * Each family's flower head, as centred row widths from the top of the bloom
 * frame down. The same silhouette for every variety, so a variety reads as
 * the same plant in another colour (sprite brief §3.1).
 */
const HEADS = {
  foxglove: [2, 4, 4, 6, 4, 6, 6, 4, 6, 4, 2],
  sunflower: [6, 10, 12, 12, 10, 6],
  bluebell: [2, 4, 4, 6, 6, 8, 6, 2],
  tomato: [4, 8, 10, 10, 8, 4],
  marigold: [4, 8, 12, 12, 8, 4],
  iris: [2, 6, 10, 6, 10, 6, 2],
  perennial: [2, 6, 8, 8, 6, 2],
};

/** Where the two-pixel leaves sit, as distances up from the base row. */
const LEAVES = [[4], [4, 9], [4, 9, 14], [4, 9, 14]];

/**
 * One plant frame at x offset `ox`.
 * @param {Canvas} c @param {number} ox @param {number} stage 0..3
 * @param {string} family @param {string} flower the petal colour
 * @param {Record<string, string>} r ramps
 */
function plantFrame(c, ox, stage, family, flower, r) {
  const h = STAGE_HEIGHTS[stage] ?? 8;
  const top = 32 - h;
  const cx = ox + 16;
  c.rect(cx - 1, top, 2, h, pick(r, "grass-600"));
  for (const up of LEAVES[stage] ?? []) {
    const y = 31 - up;
    c.rect(cx - 4, y, 2, 2, pick(r, "grass-400"));
    c.rect(cx + 2, y, 2, 2, pick(r, "grass-400"));
  }
  if (stage === 2) [2, 4, 4].forEach((w, i) => c.row(cx, top + i, w, flower));
  if (stage === 3) {
    const head = HEADS[/** @type {keyof typeof HEADS} */ (family)] ?? HEADS.perennial;
    head.forEach((w, i) => c.row(cx, top + i, w, flower));
    if (family === "sunflower")
      [0, 4, 6, 6, 4].forEach((w, i) => w && c.row(cx, top + i, w, pick(r, "soil-700")));
  }
}

/** @param {string} family @param {string} flower @param {Record<string, string>} r */
function plantSheet(family, flower, r) {
  const c = new Canvas(128, 32);
  for (let s = 0; s < 4; s++) plantFrame(c, s * 32, s, family, flower, r);
  return c;
}

/**
 * @param {import("./manifest.mjs").Sheet} sheet
 * @param {Record<string, string>} r the token ramps
 * @returns {Canvas}
 */
export function drawSheet(sheet, r) {
  /** @type {Record<string, Record<string, string>>} */
  const colours = VARIETY_COLOUR;
  if (sheet.kind === "plant")
    return plantSheet(sheet.family, pick(colours[sheet.family] ?? {}, sheet.variety), r);
  if (sheet.kind === "hybrid") {
    const v = colours[sheet.family] ?? {};
    return plantSheet(sheet.family, hybridColour(pick(v, sheet.a), pick(v, sheet.b)), r);
  }
  const draw = SCENE[sheet.name];
  if (!draw) throw new Error(`no placeholder drawing for ${sheet.name}`);
  const c = new Canvas(sheet.width, sheet.height);
  draw(c, r);
  return c;
}

/**
 * Every frame of a sheet, drawn by `frame(c, x, i)`.
 * @param {Canvas} c @param {number} fw @param {number} n @param {(x: number, i: number) => void} frame
 */
const frames = (c, fw, n, frame) => {
  for (let i = 0; i < n; i++) frame(i * fw, i);
};

/** @param {string} grass @param {string} path */
const ground = (grass, path) => /** @param {Canvas} c @param {Record<string, string>} r */ (c, r) =>
  frames(c, 32, 8, (x, i) => {
    c.rect(x, 0, 32, 32, i < 4 ? pick(r, grass) : pick(r, path));
    if (i < 4) c.rect(x + 4 + i * 6, 8 + i * 4, 2, 2, pick(r, "grass-700"));
  });

/** @param {boolean} lantern */
const owner = (lantern) => /** @param {Canvas} c @param {Record<string, string>} r */ (c, r) =>
  frames(c, 16, 21, (x, i) => {
    const bob = i % 2;
    c.rect(x + 5, 4 + bob, 6, 6, pick(r, "soil-200")); // head
    c.rect(x + 5, 3 + bob, 6, 2, pick(r, "wood-800")); // hair
    c.rect(x + 4, 10 + bob, 8, 12, pick(r, "teal-500")); // coat
    c.rect(x + 5, 22, 2, 8, pick(r, "wood-700")); // legs
    c.rect(x + 9, 22, 2, 8, pick(r, "wood-700"));
    if (lantern) c.rect(x + 12, 16, 3, 4, pick(r, "lantern-300"));
  });

/** @type {Record<string, (c: Canvas, r: Record<string, string>) => void>} */
const SCENE = {
  "plot-soil.png": (c, r) =>
    frames(c, 40, 4, (x, i) => {
      if (i === 3) {
        for (const dx of [6, 12, 26, 32]) c.rect(x + dx, 22, 2, 2, pick(r, "clay-300"));
        return;
      }
      const soil = i === 0 ? "soil-500" : i === 1 ? "soil-700" : "grass-500";
      c.rect(x + 3, 4, 34, 26, pick(r, soil));
      // Watered has a few light glints, so it differs from tilled without colour (§3.4).
      if (i === 1)
        for (const [gx, gy] of [
          [9, 9],
          [27, 12],
          [14, 22],
          [30, 24],
        ])
          c.rect(x + gx, gy, 2, 1, pick(r, "soil-300"));
      if (i === 2) c.rect(x + 19, 8, 2, 14, pick(r, "wood-500"));
    }),
  "ground-spring.png": ground("grass-400", "sand-300"),
  "ground-summer.png": ground("grass-500", "sand-300"),
  "ground-autumn.png": ground("lantern-300", "sand-400"),
  "ground-winter.png": ground("grass-100", "sand-200"),
  "house.png": (c, r) =>
    frames(c, 128, 2, (x, i) => {
      c.rect(x + 8, 32, 112, 48, pick(r, "wood-300"));
      c.rect(x + 4, 8, 120, 24, pick(r, "clay-500"));
      c.rect(x + 56, 52, 16, 28, pick(r, "wood-600"));
      const glass = i === 0 ? "dusk-300" : "lantern-300";
      c.rect(x + 20, 44, 20, 16, pick(r, glass));
      c.rect(x + 88, 44, 20, 16, pick(r, glass));
    }),
  "porch.png": (c, r) =>
    frames(c, 48, 2, (x, i) => {
      c.rect(x, 36, 48, 12, pick(r, "wood-400"));
      c.rect(x + 8, 24, 32, 6, pick(r, "wood-600"));
      c.rect(x + 2, 4, 2, 32, pick(r, "wood-700"));
      c.rect(x + 1, 2, 4, 4, pick(r, i === 0 ? "dusk-300" : "lantern-300"));
    }),
  "doghouse.png": (c, r) => {
    c.rect(6, 14, 36, 18, pick(r, "wood-500"));
    c.rect(2, 6, 44, 8, pick(r, "clay-500"));
    c.rect(18, 20, 12, 12, pick(r, "wood-800"));
  },
  "lantern-post.png": (c, r) =>
    frames(c, 16, 3, (x, i) => {
      c.rect(x + 7, 12, 2, 36, pick(r, "wood-700"));
      c.rect(x + 4, 2, 8, 10, pick(r, ["dusk-300", "lantern-300", "lantern-200"][i] ?? ""));
    }),
  "name-plank.png": (c, r) => {
    c.rect(2, 2, 28, 10, pick(r, "wood-300"));
    c.rect(6, 12, 2, 4, pick(r, "wood-600"));
    c.rect(24, 12, 2, 4, pick(r, "wood-600"));
  },
  "season-sign.png": (c, r) => {
    c.rect(4, 4, 24, 16, pick(r, "wood-300"));
    c.rect(15, 20, 2, 12, pick(r, "wood-600"));
  },
  "collection-note.png": (c, r) => {
    c.rect(6, 6, 20, 22, pick(r, "sand-100"));
    c.rect(15, 4, 2, 4, pick(r, "teal-500"));
  },
  "season-props.png": (c, r) =>
    frames(c, 32, 8, (x, i) => {
      if (i < 2) for (const dx of [8, 14, 20]) c.rect(x + dx, 24, 3, 3, pick(r, "clay-300"));
      else if (i < 4) c.rect(x + 10 + (i - 2) * 6, 26, 6, 3, pick(r, "clay-500"));
      else c.rect(x + 2, 4 + (i - 4) * 6, 28, 4, pick(r, "dusk-50"));
    }),
  "cross-ring.png": (c, r) =>
    frames(c, 32, 3, (x, i) => {
      const twine = pick(r, ["sand-500", "sand-600", "lantern-400"][i] ?? "");
      c.rect(x + 8, 12, 16, 2, twine);
      c.rect(x + 8, 20, 16, 2, twine);
      c.rect(x + 8, 12, 2, 10, twine);
      c.rect(x + 22, 12, 2, 10, twine);
    }),
  "owner-avatar.png": owner(false),
  "owner-avatar-lantern.png": owner(true),
  "partner-avatar.png": (c, r) =>
    frames(c, 16, 5, (x, i) => {
      c.rect(x + 5, 6, 6, 6, pick(r, "soil-300"));
      c.rect(x + 5, 5, 6, 2, pick(r, "wood-900"));
      c.rect(x + 4, 12, 8, 12, pick(r, "clay-600"));
      c.rect(x + 4, 24, 10, 4, pick(r, "wood-700"));
      if (i >= 2) c.rect(x + 11, 13 - (i - 2), 3, 3, pick(r, "sand-200")); // the mug
    }),
};
