// The plants of the loop prototype, drawn into the app's sheets (sprite brief
// §6.0): one shape per family, recoloured for each variety and hybrid.
//
// Each frame is a 32 × 32 grid of keys. The plant stands on a soil mound (rows
// 30–31), its stem on column 15, and its top row is at 30 - H for the stage
// heights H = 8 / 14 / 20 / 26 (design §6.3). "." is empty; lower-case keys are
// the greens and the soil; upper-case keys are the variety's own colours.
import { mix, shade } from "./canvas.mjs";

/** Sprite brief §2 rule 3: the four stage heights, above the 2 px mound. */
export const STAGE_HEIGHTS = [8, 14, 20, 26];
export const MOUND_TOP = 30;
const STEM = 15;

/** @typedef {Record<string, string>} Colours a key or ramp name to its hex */

/** Thin shapes need lighter greens to read on dark soil. */
const THIN = {
  l: "grass-200",
  m: "grass-300",
  g: "grass-400",
  s: "grass-500",
  d: "grass-600",
  o: "soil-500",
  O: "soil-700",
};
/** The two fuller blooms carry broad leaves in deeper greens. */
const FULL = {
  l: "grass-300",
  g: "grass-400",
  d: "grass-500",
  s: "grass-600",
  o: "soil-500",
  O: "soil-700",
};
const FULL_BLOOMS = ["foxglove", "sunflower"];

/**
 * A family's second flower colour where the flower has one of its own: the
 * throat, the disc, the calyx, the beard. A variety whose petals are that
 * colour already takes the darker step.
 * @type {Record<string, string>}
 */
const ACCENT = {
  foxglove: "#e8e2d0",
  sunflower: "#6b4423",
  tomato: "#d1bf53",
  iris: "#d1bf53",
};

/**
 * A variety's flower keys: A petal, B its lit side, C the accent, D its shadow,
 * S the shaded side, e the outline (sprite brief §2 rule 6).
 * @param {string} family @param {string} petal @returns {Colours}
 */
function flowerColours(family, petal) {
  const accent = ACCENT[family] ?? shade(petal, 0.88);
  return {
    A: petal,
    B: mix(petal, "#f4f0e6", 0.28),
    C: accent === petal ? shade(petal, 0.6) : accent,
    D: shade(petal, 0.8),
    S: shade(petal, 0.74),
    e: shade(petal, 0.58),
  };
}

const SEED_BROAD = ["ll...ll", "lgg.ggd", ".ggsgd."];
const SEED_BLADE = ["..l..", "..g.l", "l.g.g", "g.g.g", "g.gg.", ".ggd.", ".dgd.", "..d.."];
const SPROUT_TIP = ["..l..", ".lgl.", "lgsgd"];

/** Bud heads, centred on the stem. @type {Record<string, string[]>} */
const BUDS = {
  sunflower: ["...g...", "..gAg..", ".gAAAg.", "dgADAgd", ".dgggd."],
  foxglove: ["..l..", ".gsg.", ".gsD.", ".DsA.", "AAs..", "..sAA", "..s.."],
  bluebell: [
    ".....sss...",
    ".....s..s..",
    ".....s..D..",
    ".....s.DAD.",
    ".....ss....",
    ".....sD....",
    ".....s.....",
  ],
  tomato: ["...C...", "..CsC..", ".s.s.s.", "s..s..s", "ll.s.ll", "ll.s.ll"],
  marigold: [".BAB.", "gAAAg", ".ggg."],
  iris: [".B.", ".A.", "gAg", "dAg", ".g."],
  perennial: ["..g..", ".gAg.", ".AsA.", "..s..", ".AsA.", "..s.."],
};

/** Bloom heads of the stamped plants. @type {Record<string, string[]>} */
const HEADS = {
  bluebell: [
    ".....sss...",
    ".....s..s..",
    ".....s..B..",
    ".....s.BAB.",
    ".....s.AAA.",
    ".....s.C.C.",
    ".....ss....",
    ".....sBAB..",
    ".....sAAA..",
    ".....sC.C..",
    "....ss.....",
    "..BABs.....",
    "..AAAs.....",
    "..C.Cs.....",
  ],
  tomato: [
    "......C......",
    ".....CsC.....",
    "...C..s..C...",
    "...sssssss...",
    "..BAB.s.BAB..",
    "..AAA.s.AAA..",
    "..DAD.s.DAD..",
    "......sss....",
    "......s.BA...",
    "......s.AA...",
  ],
  marigold: [
    "..B.B.B..",
    ".BABABAB.",
    "BAADDDAAB",
    "ACADDDACA",
    "BAADDDAAB",
    ".BACACAB.",
    "..A.A.A..",
  ],
  iris: [
    ".....B.....",
    "....BAB....",
    "....AAA....",
    "..B..A..B..",
    ".BAA.A.AAB.",
    "BAAACCCAAAB",
    "AAD..s..DAA",
    ".AD..s..DA.",
    "..D..s..D..",
  ],
  perennial: [
    "......B......",
    ".....BAB.....",
    "..B..AsA..B..",
    ".BAB.BsB.BAB.",
    ".AsA.AsA.AsA.",
    ".BsB.DsD.BsB.",
    ".AsA..s..AsA.",
    ".DsD.AsA.DsD.",
    "..s..DsD..s..",
    "..ss..s..ss..",
    "...ss.s.ss...",
    "....sssss....",
  ],
};

/**
 * Leaf stamps: rows and the x of their left column. Left ones end on column
 * 14, right ones start on 16, so the stem stays visible.
 * @type {Record<string, [string[], number]>}
 */
const LEAF = {
  L: [[".lg", "lgg", "gd."], 12],
  R: [["gl.", "ggl", ".dg"], 16],
  bigL: [["..lg.", ".lggg", "lgggg", ".ddg."], 10],
  bigR: [[".gl..", "gggl.", "ggggl", ".gdd."], 16],
  tomL: [["l.l", "ggg", "dgd"], 12],
  tomR: [["l.l", "ggg", "dgd"], 16],
  feaL: [["l.", "lg", ".g"], 13],
  feaR: [[".l", "gl", "g."], 16],
  miniR: [[".B.", "BAB", ".A.", "s.."], 16], // a second, smaller marigold
};

/**
 * Where the leaves go, per stage from the sprout on: [stamp, top row].
 * @type {Record<string, [string, number][][]>}
 */
const LEAVES = {
  sunflower: [
    [
      ["bigL", 23],
      ["R", 20],
    ],
    [
      ["bigL", 24],
      ["bigR", 19],
    ],
  ],
  tomato: [
    [
      ["tomL", 24],
      ["tomR", 21],
    ],
    [
      ["tomL", 25],
      ["tomR", 22],
      ["tomL", 19],
    ],
    [
      ["tomL", 25],
      ["tomR", 22],
      ["tomL", 19],
      ["tomR", 16],
    ],
  ],
  marigold: [
    [
      ["feaL", 24],
      ["feaR", 21],
    ],
    [
      ["feaL", 25],
      ["feaR", 22],
      ["feaL", 19],
      ["feaR", 17],
    ],
    [
      ["feaL", 26],
      ["feaR", 23],
      ["feaL", 20],
      ["miniR", 15],
      ["feaL", 14],
    ],
  ],
  foxglove: [
    [["R", 22]],
    [
      ["L", 23],
      ["R", 20],
    ],
  ],
  perennial: [
    [
      ["feaL", 25],
      ["feaR", 22],
    ],
    [
      ["feaL", 26],
      ["feaR", 24],
      ["feaL", 21],
      ["feaR", 19],
    ],
    [
      ["feaL", 26],
      ["feaR", 24],
      ["feaL", 21],
      ["feaR", 19],
    ],
  ],
};
/** The foxglove's leaf rosette on the soil. */
const ROSETTE = [".lm.......ml.", "lggm.....mggl", "dgggm.s.mgggd"];
/** The bluebell's arching straps, mirrored about the stem: outer, then inner. */
const STRAPS = [
  [
    [14, 29],
    [14, 28],
    [13, 27],
    [13, 26],
    [12, 25],
    [12, 24],
    [11, 23],
  ],
  [
    [14, 27],
    [14, 26],
    [14, 25],
    [13, 24],
    [13, 23],
    [13, 22],
  ],
];
/**
 * The iris's blades, column and length, per stage from the sprout on. The
 * sprout's middle blade stands where the stem comes later.
 * @type {[number, number][][]}
 */
const BLADES = [
  [
    [12, 6],
    [13, 10],
    [15, 14],
    [17, 9],
  ],
  [
    [12, 8],
    [13, 12],
    [17, 11],
    [18, 7],
  ],
  [
    [12, 10],
    [13, 15],
    [17, 14],
    [18, 9],
  ],
];

/** One 32 × 32 frame of keys. */
class Grid {
  /** @type {string[]} */
  keys = Array(32 * 32).fill(".");

  /** @param {number} x @param {number} y */
  at(x, y) {
    return x >= 0 && x < 32 && y >= 0 && y < 32 ? (this.keys[y * 32 + x] ?? ".") : ".";
  }
  /** @param {number} x @param {number} y @param {string} key */
  put(x, y, key) {
    if (x >= 0 && x < 32 && y >= 0 && y < 32) this.keys[y * 32 + x] = key;
  }
  /** @param {number} x @param {number} y @param {number} w @param {number} h @param {string} key */
  box(x, y, w, h, key) {
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) this.put(x + c, y + r, key);
  }
  /** @param {readonly string[]} rows @param {number} x @param {number} y */
  stamp(rows, x, y) {
    rows.forEach((row, r) =>
      [...row].forEach((key, c) => {
        if (key !== ".") this.put(x + c, y + r, key);
      }),
    );
  }
}

/** @param {Grid} g @param {string} family @param {number} stage @param {number} top */
function drawStamped(g, family, stage, top) {
  const blade = family === "iris" || family === "bluebell";
  const head =
    stage === 0
      ? blade
        ? SEED_BLADE
        : SEED_BROAD
      : stage === 1
        ? family === "iris"
          ? []
          : SPROUT_TIP
        : ((stage === 2 ? BUDS : HEADS)[family] ?? []);

  // The stem, from under the head down to the soil.
  const stemless = (stage === 0 && blade) || (stage === 1 && family === "iris");
  if (!stemless)
    for (let y = top + head.length; y < MOUND_TOP; y++) {
      g.put(STEM, y, "s");
      if (family === "sunflower" && stage === 2) g.put(STEM + 1, y, "d"); // a thick stalk
    }

  if (stage >= 1) {
    for (const [name, y] of LEAVES[family]?.[stage - 1] ?? []) {
      const leaf = LEAF[name];
      if (leaf) g.stamp(leaf[0], leaf[1], y);
    }
    if (family === "foxglove") g.stamp(ROSETTE, 9, 27);
    if (family === "bluebell")
      STRAPS.forEach((points, inner) => {
        const n = stage + (inner ? 3 : 4);
        points.slice(0, n).forEach(([x = 0, y = 0], j) => {
          const key = j === n - 1 ? "l" : inner ? "m" : "g";
          g.put(x, y, key);
          g.put(2 * STEM - x, y, key);
        });
      });
    if (family === "iris")
      for (const [x, length] of BLADES[stage - 1] ?? [])
        for (let j = 0; j < length; j++) {
          // Outer blades lean out over their top third.
          const lean = j > length * 0.66 ? (x <= 12 ? -1 : x >= 18 ? 1 : 0) : 0;
          const key = j === length - 1 ? "l" : x === 13 || x === 17 ? "m" : "g";
          g.put(x + lean, MOUND_TOP - 1 - j, key);
        }
  }
  if (head.length > 0) g.stamp(head, STEM - ((head[0]?.length ?? 1) - 1) / 2, top);
}

/** The foxglove and sunflower blooms: broad leaves and a large head. @param {Grid} g @param {string} family @param {number} top */
function drawFull(g, family, top) {
  for (let y = top + 6; y < MOUND_TOP; y++) {
    g.put(STEM - 1, y, "l");
    g.put(STEM, y, "s");
    g.put(STEM + 1, y, "d");
  }
  // Leaf pairs that rise from the stem, lit on the left.
  for (const [y = 0, length = 0] of [
    [27, 7],
    [22, 6],
    [17, 5],
  ])
    for (let i = 1; i <= length; i++) {
      const up = y - (i >> 1);
      g.put(STEM - i, up, "g");
      g.put(STEM + i, up, "g");
      if (i < length) {
        g.put(STEM - i, up - 1, "l");
        g.put(STEM - i, up + 1, "d");
        g.put(STEM + i, up - 1, "g");
        g.put(STEM + i, up + 1, "d");
      }
    }

  if (family === "foxglove") {
    g.box(STEM, top, 1, 3, "l");
    for (let k = 0; k < 6; k++) {
      // Bells down both sides, wider lower down.
      const y = top + 1 + k * 3;
      const w = k < 2 ? 4 : 5;
      const x = k % 2 ? STEM + 1 : STEM - w;
      g.box(x, y, w, 4, "A");
      g.box(x, y, w, 1, "B");
      g.box(x + 1, y + 3, w - 2, 1, "S");
      g.put(x + 2, y + 2, "C");
    }
    return;
  }
  for (let b = -7; b <= 7; b++)
    for (let a = -7; a <= 7; a++) {
      const d = a * a + b * b;
      if (d > 50) continue;
      const disc = (a + b) % 3 === 0 && d > 2 ? "D" : "C";
      const petal = d > 34 ? ((a + b) % 2 ? "S" : "A") : a + b < 0 ? "B" : "A"; // toothed tips
      g.put(STEM + a, top + 7 + b, d <= 13 ? disc : petal);
    }
}

/**
 * Light comes from the top left, so an empty pixel just below or right of a
 * flower pixel takes the petal's outline shade (owner decision, 2026-12-21).
 * @param {Grid} g
 */
function drawPetalEdge(g) {
  /** @param {string} key */
  const isFlower = (key) => /[A-Z]/.test(key);
  /** @type {[number, number][]} */
  const edge = [];
  for (let y = 0; y < MOUND_TOP; y++)
    for (let x = 0; x < 32; x++)
      if (g.at(x, y) === "." && (isFlower(g.at(x, y - 1)) || isFlower(g.at(x - 1, y))))
        edge.push([x, y]);
  for (const [x, y] of edge) g.put(x, y, "e");
}

/**
 * One plant frame, its left edge at `ox`.
 * @param {import("./canvas.mjs").Rect} pen @param {number} ox
 * @param {string} family @param {number} stage 0..3
 * @param {string} petal the variety's or hybrid's colour
 * @param {(key: string) => string} ramp
 */
export function drawPlant(pen, ox, family, stage, petal, ramp) {
  const g = new Grid();
  const top = MOUND_TOP - (STAGE_HEIGHTS[stage] ?? 8);
  const full = stage === 3 && FULL_BLOOMS.includes(family);
  if (full) drawFull(g, family, top);
  else drawStamped(g, family, stage, top);
  if (stage >= 2) drawPetalEdge(g);
  g.box(12, MOUND_TOP, 7, 1, "o");
  g.box(10, MOUND_TOP + 1, 11, 1, "O");

  /** @type {Colours} */
  const greens = full ? FULL : THIN;
  const flower = flowerColours(family, petal);
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 32; x++) {
      const key = g.at(x, y);
      if (key !== ".") pen(ox + x, y, 1, 1, flower[key] ?? ramp(greens[key] ?? ""));
    }
}
