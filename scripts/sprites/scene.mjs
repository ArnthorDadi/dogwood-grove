// The farmyard of the loop prototype, drawn into the app's sheets: lawn, path,
// soil, house, porch, dog house and lamps (design §6.1, §11.2). Coordinates
// inside the buildings are the yard's own art pixels, shifted into the frame.
import { framed, hash, mix, shifted } from "./canvas.mjs";
import { drawOwnerSheet, drawPartnerSheet } from "./figures.mjs";

/** @typedef {import("./canvas.mjs").Rect} Rect */
/** @typedef {(key: string) => string} Ramp */

/** Flower-box colours, from design §3.8. */
const PINK = "#c76a92";
const GOLD = "#e0a52c";

/** @param {Rect} pen @param {number} x @param {number} y @param {number} w @param {number} h @param {Ramp} c */
const shadow = (pen, x, y, w, h, c) => pen(x, y, w, h, c("grass-600"), 0.45);

export const SEASONS = /** @type {const} */ (["spring", "summer", "autumn", "winter"]);
/** @typedef {(typeof SEASONS)[number]} Season */

/** A season's lawn: base, blade, lit blade (design §3.7). @type {Record<Season, [string, string, string]>} */
const LAWN = {
  spring: ["grass-400", "grass-500", "grass-300"],
  summer: ["grass-500", "grass-600", "grass-400"],
  autumn: ["grass-400", "sand-500", "lantern-200"], // green turning gold
  winter: ["grass-200", "grass-300", "grass-50"],
};
/** A season's path: sand, stone, lit stone. @type {Record<Season, [string, string, string]>} */
const SAND = {
  spring: ["sand-200", "sand-300", "sand-100"],
  summer: ["sand-200", "sand-300", "sand-100"],
  autumn: ["sand-300", "sand-400", "sand-200"],
  winter: ["sand-100", "sand-200", "sand-50"],
};

/** A 64 px tile that wraps, so the repeat has no seam. @param {Rect} pen @param {Season} season @param {Ramp} c */
function drawLawn(pen, season, c) {
  const [base, blade, lit] = /** @type {[string, string, string]} */ (LAWN[season].map(c));
  pen(0, 0, 64, 64, base);
  const faint = mix(base, blade, 0.55);
  const fallen = season === "autumn" ? 3 : 1; // autumn's gold is spread wider
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 64; x++) {
      const v = hash(x, y);
      if (v < 0.045 * fallen) pen(x, y, 1, 1, faint);
      else if (v > 0.95) pen(x, y, 1, 1, lit);
    }
  for (let i = 0; i < 34; i++) {
    const x = Math.floor(hash(i, 1) * 64);
    const y = Math.floor(hash(i, 2) * 64);
    pen(x, y, 1, 1, blade);
    pen(x, (y + 1) % 64, 1, 1, blade);
    pen((x + 1) % 64, (y + 63) % 64, 1, 1, lit);
  }
  if (season === "spring")
    for (let i = 0; i < 5; i++)
      pen(
        Math.floor(hash(i, 7) * 64),
        Math.floor(hash(i, 8) * 64),
        1,
        1,
        i % 2 ? c("sand-50") : PINK,
      );
}

/** Ragged edges and flat stepping stones, a 72 px repeat. @param {Rect} pen @param {Season} season @param {Ramp} c */
function drawPath(pen, season, c) {
  const [sand, stone, lit] = /** @type {[string, string, string]} */ (SAND[season].map(c));
  for (let y = 0; y < 72; y++) {
    const left = 1 + Math.round(hash(1, y >> 2));
    const right = 21 - Math.round(hash(2, y >> 2));
    pen(left, y, right - left, 1, sand);
    pen(left, y, 1, 1, stone);
    pen(right - 1, y, 1, 1, stone);
  }
  for (let k = 0; k < 8; k++) {
    const x = 4 + (k % 2) * 8;
    pen(x, 3 + k * 9, 5, 3, stone);
    pen(x + 1, 3 + k * 9, 3, 1, lit);
  }
  if (season === "autumn")
    // Fallen leaves.
    for (let i = 0; i < 7; i++) {
      const x = 3 + Math.floor(hash(i, 21) * 15);
      const y = Math.floor(hash(i, 22) * 70);
      pen(x, y, 2, 1, i % 2 ? GOLD : c("clay-400"));
      pen(x + 1, y + 1, 1, 1, c("clay-600"));
    }
}

/** Soil cut into the lawn, ragged so no two beds of a row match. @param {Rect} frame @param {number} seed @param {boolean} wet @param {Ramp} c */
function drawSoil(frame, seed, wet, c) {
  const pen = shifted(frame, 3, 3);
  const base = c(wet ? "soil-700" : "soil-600");
  const dark = c(wet ? "soil-800" : "soil-700");
  const [w, h] = [34, 26];
  for (let y = 0; y < h; y++) {
    const edge = y < 2 || y > h - 3;
    const inset = edge ? 2 + Math.round(hash(seed, y) * 2) : Math.round(hash(seed, y) * 1.4);
    pen(inset, y, w - inset * 2, 1, base);
    if (y % 6 === 3)
      for (let x = inset + 2; x < w - inset - 2; x++) if (hash(x, y) > 0.3) pen(x, y, 1, 1, dark);
    pen(inset, y, 1, 1, dark);
    if (y === 0) pen(inset, y, w - inset * 2, 1, dark);
  }
  for (let k = 0; k < 14; k++) {
    // Grass over the edge.
    const x = Math.floor(hash(k, seed + 9) * (w - 1));
    const y = k % 2 ? -1 : h - 2;
    pen(x, y, 1, 2, c("grass-500"));
    pen(x + 1, y, 1, 1, c("grass-300"));
  }
  if (wet)
    for (let j = 0; j < 8; j++)
      pen(
        4 + Math.floor(hash(j, seed) * 26),
        3 + Math.floor(hash(seed, j) * 20),
        1,
        1,
        c("soil-300"),
      );
}

/** A plot that is not open yet: wild grass and a stake. @param {Rect} frame @param {number} seed @param {Ramp} c */
function drawWild(frame, seed, c) {
  const pen = shifted(frame, 3, 3);
  for (let k = 0; k < 30; k++) {
    const x = 3 + Math.floor(hash(seed, k) * 28);
    const y = 2 + Math.floor(hash(k, seed) * 22);
    pen(x, y, 1, 2, c("grass-600"));
    pen(x, y + 2, 1, 1, c("grass-500"));
    pen(x - 1, y + 1, 1, 1, c("grass-300"));
  }
  shadow(pen, 19, 18, 4, 2, c);
  pen(16, 6, 3, 14, c("wood-700"));
  pen(17, 5, 1, 14, c("wood-500"));
}

/** An overlay: small wildflowers around the plant's base, clear of its stem. @param {Rect} pen @param {number} seed @param {Ramp} c */
function drawWildflowers(pen, seed, c) {
  for (const [i, [x, y]] of /** @type {[number, number][]} */ ([
    [8, 20],
    [11, 24],
    [15, 26],
    [24, 26],
    [28, 24],
    [31, 20],
  ]).entries()) {
    const petal = [PINK, c("sand-50"), GOLD][(i + seed) % 3] ?? PINK;
    pen(x, y + 1, 1, 2, c("grass-400"));
    pen(x - 1, y, 3, 1, petal);
    pen(x, y - 1, 1, 1, petal);
    pen(x, y, 1, 1, petal === GOLD ? c("wood-700") : GOLD);
  }
}

/** One variant per bed of a half yard. */
export const SOIL_ROWS = 6;

/** @param {Rect} sheet @param {Ramp} c */
function drawPlotSoil(sheet, c) {
  for (let row = 0; row < SOIL_ROWS; row++) {
    /** @param {number} col */
    const frame = (col) => framed(sheet, col * 40, row * 32, 40, 32);
    drawSoil(frame(0), row, false, c);
    drawSoil(frame(1), row, true, c);
    drawWild(frame(2), row + SOIL_ROWS, c);
    drawWildflowers(frame(3), row, c);
  }
}

/** @param {Rect} pen the yard's own coordinates @param {boolean} lit @param {Ramp} c */
function drawHouse(pen, lit, c) {
  const wall = c("wood-100");
  const wallD = c("wood-200");
  const [frame, sill] = [c("wood-700"), c("wood-500")];
  shadow(pen, 13, 72, 100, 4, c);
  pen(10, 36, 100, 36, wall);
  pen(10, 62, 100, 10, wallD);
  pen(10, 36, 1, 36, wallD);
  pen(109, 36, 1, 36, wallD);
  for (const x of [20, 84]) {
    const y = 45;
    pen(x - 1, y - 1, 18, 16, frame);
    pen(x, y, 16, 14, c(lit ? "lantern-200" : "dusk-600"));
    pen(x, y + 10, 16, 4, c(lit ? "lantern-300" : "dusk-700"));
    if (lit) pen(x + 1, y + 1, 5, 4, c("lantern-100"));
    pen(x + 7, y, 2, 14, frame);
    pen(x, y + 6, 16, 2, frame);
    pen(x - 2, y + 15, 20, 3, frame);
    pen(x - 2, y + 15, 20, 1, sill);
    for (let f = 0; f < 4; f++) pen(x + f * 4, y + 13, 3, 2, f % 2 ? GOLD : PINK);
  }
  pen(52, 46, 16, 26, frame);
  pen(53, 47, 14, 25, sill);
  pen(53, 47, 14, 1, c("wood-400"));
  pen(60, 48, 1, 24, frame, 0.5);
  pen(64, 60, 1, 1, c("lantern-200"));
}

/** @param {Rect} pen from the porch's own left edge, in the yard's rows @param {boolean} lit @param {Ramp} c */
function drawPorch(pen, lit, c) {
  const post = c("wood-800");
  shadow(pen, 6, 114, 44, 3, c);
  pen(3, 80, 45, 32, c("wood-700"));
  pen(4, 81, 43, 30, c("wood-500"));
  for (let y = 83; y < 111; y += 3) pen(4, y, 43, 1, c("wood-400"));
  pen(4, 75, 43, 12, c("wood-200")); // the wall behind the bench
  pen(12, 86, 26, 4, c("wood-700"));
  pen(12, 90, 26, 2, post);
  pen(13, 92, 2, 5, post);
  pen(35, 92, 2, 5, post);
  pen(3, 72, 3, 42, post);
  pen(45, 72, 3, 42, post);
  pen(40, 75, 1, 2, post);
  pen(39, 77, 3, 4, c(lit ? "lantern-200" : "dusk-600")); // the porch lamp
  pen(39, 77, 3, 1, post);
  if (lit) pen(40, 78, 1, 2, c("lantern-100"));
  pen(3, 101, 45, 2, post);
  pen(3, 101, 45, 1, c("wood-400"));
  pen(3, 108, 45, 2, post);
  for (let x = 6; x < 46; x += 5) pen(x, 103, 1, 5, c("wood-700"));
}

/** No bowl, name or lead: nothing that implies a missing dog. @param {Rect} frame @param {Ramp} c */
function drawDogHouse(frame, c) {
  const pen = shifted(frame, -85, -76);
  shadow(pen, 90, 113, 36, 3, c);
  pen(90, 92, 34, 22, c("wood-700"));
  pen(91, 93, 32, 21, c("wood-400"));
  for (let y = 96; y < 114; y += 4) pen(91, y, 32, 1, c("wood-500"));
  pen(101, 101, 12, 13, c("wood-800"));
  pen(102, 99, 10, 2, c("wood-800"));
  pen(92, 107, 8, 5, c("wood-500")); // the flower box
  pen(92, 107, 8, 1, c("wood-700"));
  pen(93, 106, 1, 1, PINK);
  pen(95, 105, 1, 2, GOLD);
  pen(97, 106, 1, 1, PINK);
  pen(98, 105, 1, 2, GOLD);
}

/** The six paints in the shop's order: a roof's body, its dark rows and its lit rows. */
const PAINT_SHADES = /** @type {const} */ ([
  ["clay-500", "clay-600", "clay-400"],
  ["teal-600", "teal-700", "teal-500"],
  ["dusk-500", "dusk-600", "dusk-400"],
  ["lantern-400", "lantern-500", "lantern-300"],
  ["grass-600", "grass-700", "grass-500"],
  ["soil-600", "soil-700", "soil-500"],
]);

/** @param {Rect} pen the house's own coordinates @param {readonly [string, string, string]} shades */
function drawHouseRoof(pen, [roof, roofD, roofL]) {
  for (let i = 0; i < 30; i++)
    pen(3 + i * 1.6, 38 - i, 114 - i * 3.2, 1, i % 4 === 0 ? roofD : i > 24 ? roofL : roof);
  pen(3, 38, 114, 3, roofD);
  pen(3, 38, 114, 1, roofL);
  pen(83, 8, 8, 16, roofD);
  pen(84, 8, 6, 1, roofL);
}

/** The porch roof, then the dog house roof, side by side in one frame. @param {Rect} frame @param {readonly [string, string, string]} shades */
function drawGardenRoofs(frame, [roof, roofD, roofL]) {
  const porch = shifted(frame, 0, -66);
  for (let i = 0; i < 6; i++)
    porch(1 + i, 72 - i, 49 - i * 2, 1, i % 2 ? roofD : i > 3 ? roofL : roof);
  porch(1, 72, 49, 3, roofD);
  porch(1, 72, 49, 1, roofL);
  const dog = shifted(frame, 52 - 85, -76);
  for (let i = 0; i < 16; i++)
    dog(86 + i, 94 - i, 42 - i * 2, 1, i % 3 === 0 ? roofD : i > 11 ? roofL : roof);
}

/** A small picture from rows of letters, one per pixel. @param {Rect} pen @param {number} x @param {number} y @param {readonly string[]} rows @param {Record<string, string>} key */
function stamp(pen, x, y, rows, key) {
  rows.forEach((row, j) =>
    [...row].forEach((k, i) => {
      const hex = key[k];
      if (hex) pen(x + i, y + j, 1, 1, hex);
    }),
  );
}

/** The next plot's sign: plain wood, or the leaf green board. @param {Rect} pen @param {boolean} canPay @param {Ramp} c */
function drawPlotSign(pen, canPay, c) {
  shadow(pen, 6, 22, 12, 2, c);
  pen(11, 14, 2, 9, c("wood-700"));
  pen(11, 14, 1, 9, c("wood-500"));
  pen(1, 3, 22, 12, c(canPay ? "grass-700" : "wood-700"));
  pen(2, 4, 20, 10, c(canPay ? "grass-200" : "wood-200"));
  pen(2, 4, 20, 1, c(canPay ? "grass-100" : "wood-100"));
}

/** His mug alone, or with the vase beside it. @param {Rect} pen @param {boolean} vase @param {Ramp} c */
function drawVase(pen, vase, c) {
  pen(11, 11, 4, 4, c("clay-600"));
  pen(11, 11, 3, 3, c("clay-400"));
  pen(15, 12, 1, 2, c("clay-600"));
  if (!vase) return;
  pen(3, 9, 6, 6, c("teal-700"));
  pen(4, 9, 4, 5, c("teal-500"));
  pen(4, 9, 1, 5, c("teal-300"));
  pen(3, 8, 6, 1, c("teal-700"));
}

/** The sixteen icons, in design §11.2's order: 12 or fewer pixels across, centred. */
const ICONS = /** @type {const} */ ([
  // drop
  [
    "....d....",
    "....d....",
    "...dbd...",
    "...dbd...",
    "..dlbbd..",
    ".dlbbbbd.",
    ".dlbbbbd.",
    "dblbbbbbd",
    "dbbbbbbbd",
    "dbbbbbbbd",
    ".dbbbbbd.",
    "..ddddd..",
  ],
  // coin
  [
    "...oooo...",
    ".oogggGoo.",
    ".ogyyggGo.",
    "ogyggogGGo",
    "ogygggogGo",
    "oggoggogGo",
    "oggogggGGo",
    ".oggooGGo.",
    ".ooGGGGoo.",
    "...oooo...",
  ],
  // heart
  [
    ".rrr...rrr.",
    "rppprrrpppr",
    "rpwpppppppr",
    "rpwpppppppr",
    "rpppppppppr",
    ".rpppppppr.",
    "..rpppppr..",
    "...rpppr...",
    "....rpr....",
    ".....r.....",
  ],
  // shop: a seed packet stall
  [
    "wwwwwwwwwwww",
    "wtattattattw",
    "wtattattattw",
    ".w.ww..ww.w.",
    ".w........w.",
    ".w.LL..pp.w.",
    ".w.LL..pp.w.",
    ".wwwwwwwwww.",
    ".wAAAAAAAAw.",
    ".wAAAAAAAAw.",
    ".wwwwwwwwww.",
  ],
  // craft: a mortar with a leaf
  [
    "........LL..",
    "..w....LLl..",
    "..ww..LLl...",
    "...ww.Ll....",
    "....wwl.....",
    "wwwwwwwwwwww",
    "wAAAAAAAAAAw",
    ".wAAAAAAAAw.",
    ".wAAAAAAAAw.",
    "..wAAAAAAw..",
    "...wwwwww...",
    "..wwwwwwww..",
  ],
  // bag
  [
    "....wwww....",
    "...w....w...",
    "...w....w...",
    ".wwwwwwwwww.",
    ".wAAAAAAAAw.",
    "wAAAAAAAAAAw",
    "wAAALLLLAAAw",
    "wAAALllLAAAw",
    "wAAALLLLAAAw",
    "wAAAAAAAAAAw",
    ".wwwwwwwwww.",
  ],
  // goals: a flower on a page
  [
    "wwwwwwwwww",
    "wssssssssw",
    "wsssppsssw",
    "wsspggpssw",
    "wsspggpssw",
    "wsssppsssw",
    "wsLsLsLssw",
    "wssLLLsssw",
    "wsssLssssw",
    "wssssssssw",
    "wwwwwwwwww",
  ],
  // favours: a gift with a bow
  [
    "...rr..rr...",
    "..rpprrppr..",
    "...rrpprr...",
    "wwwwwppwwwww",
    "wAAAAppAAAAw",
    "wwwwwppwwwww",
    ".wAAAppAAAw.",
    ".wAAAppAAAw.",
    ".wAAAppAAAw.",
    ".wAAAppAAAw.",
    ".wwwwwwwwww.",
  ],
  // help
  [
    ".wwwww.",
    "ww...ww",
    "ww...ww",
    "....www",
    "...www.",
    "..www..",
    "..ww...",
    ".......",
    "..ww...",
    "..ww...",
  ],
  // sound off
  [
    "....ww......",
    "...www......",
    "wwwwAw.w...w",
    "wAAAAw..w.w.",
    "wAAAAw...w..",
    "wAAAAw..w.w.",
    "wwwwAw.w...w",
    "...www......",
    "....ww......",
  ],
  // sound on
  [
    "....ww....w.",
    "...www..w..w",
    "wwwwAw..w..w",
    "wAAAAw.w.w.w",
    "wAAAAw.w.w.w",
    "wAAAAw.w.w.w",
    "wwwwAw..w..w",
    "...www..w..w",
    "....ww....w.",
  ],
  // ribbon bow
  ["rr...rr", "rpr.rpr", "rpprppr", ".rrprr.", "..rpr..", ".rp.pr.", ".r...r."],
  // tick
  [
    ".........LL",
    "........LLL",
    ".......LLL.",
    "LL....LLL..",
    "LLL..LLL...",
    ".LLLLLL....",
    "..LLLL.....",
    "...LL......",
  ],
  // seed packet
  [
    "wwwwwwwwww",
    "wssssssssw",
    "wwwwwwwwww",
    "wssspssssw",
    "wsspgpsssw",
    "wssspssssw",
    "wsssLssssw",
    "wssLLLsssw",
    "wsssLssssw",
    "wssssssssw",
    "wwwwwwwwww",
  ],
  // petal, tinted by the page where it falls
  ["pp", "pp"],
  // water sprite
  ["l.", "bb", "bb"],
]);

/** @param {Rect} pen @param {number} i @param {Ramp} c */
function drawIcon(pen, i, c) {
  const rows = ICONS[i] ?? [];
  const width = Math.max(...rows.map((row) => row.length));
  stamp(pen, Math.floor((16 - width) / 2), Math.floor((16 - rows.length) / 2), rows, {
    b: "#4a7fb5",
    d: "#2f5478",
    l: "#9ec3e6",
    o: c("lantern-700"),
    g: c("lantern-400"),
    G: c("lantern-500"),
    y: c("lantern-200"),
    r: "#a13a5c",
    p: PINK,
    w: c("wood-700"),
    A: c("wood-300"),
    a: c("sand-100"),
    s: c("sand-100"),
    t: c("teal-600"),
    L: c("grass-600"),
  });
}

/** Pointing down, then left. @param {Rect} pen @param {boolean} left @param {Ramp} c */
function drawArrow(pen, left, c) {
  const rows = [
    "...ooooo...",
    "...oygGo...",
    "...oygGo...",
    "...oygGo...",
    "oooogggoooo",
    "oygggggggGo",
    ".oygggggGo.",
    "..oygggGo..",
    "...oygGo...",
    "....ogo....",
    ".....o.....",
  ];
  const turned = rows.map((_, x) => rows.map((row) => row[x] ?? ".").join(""));
  stamp(pen, 0, 0, left ? turned.map((row) => [...row].reverse().join("")) : rows, {
    o: c("lantern-700"),
    y: c("lantern-200"),
    g: c("lantern-400"),
    G: c("lantern-500"),
  });
}

/** Unlit, lit, lit bright. The post is centred on columns 6–7. @param {Rect} frame @param {number} light @param {Ramp} c */
function drawLamp(frame, light, c) {
  const pen = shifted(frame, 4, 0);
  shadow(pen, 4, 45, 4, 2, c);
  pen(2, 7, 2, 40, c("wood-700"));
  pen(2, 7, 1, 40, c("wood-500"));
  pen(1, 0, 4, 1, c("wood-800"));
  pen(0, 1, 6, 7, c("wood-800"));
  pen(1, 2, 4, 5, c(light ? "lantern-200" : "dusk-600"));
  pen(1, 6, 4, 1, c(light ? "lantern-300" : "dusk-700"));
  if (light) pen(2, 3, 2, light, c("lantern-100"));
}

/** The board is a nine-slice, 2 px on each side (design §6.4). @param {Rect} pen @param {Ramp} c */
function drawPlank(pen, c) {
  pen(0, 0, 32, 16, c("wood-700"));
  pen(1, 1, 30, 14, c("wood-200"));
  pen(1, 1, 30, 1, c("wood-100")); // the lit top edge
}

/** @param {Rect} sheet @param {number} fw @param {number} fh @param {number} n @param {(pen: Rect, i: number) => void} draw */
const strip = (sheet, fw, fh, n, draw) => {
  for (let i = 0; i < n; i++) draw(framed(sheet, i * fw, 0, fw, fh), i);
};

/** @param {number} i @param {Ramp} c @returns {[string, string, string]} */
const shadesOf = (i, c) => {
  const [roof, dark, lit] = PAINT_SHADES[i] ?? PAINT_SHADES[0];
  return [c(roof), c(dark), c(lit)];
};

/** @type {Record<string, (pen: Rect, c: Ramp) => void>} */
export const SCENE = {
  "plot-soil.png": drawPlotSoil,
  ...Object.fromEntries(
    SEASONS.map((season) => [
      `ground-${season}.png`,
      /** @param {Rect} pen @param {Ramp} c */ (pen, c) => drawLawn(pen, season, c),
    ]),
  ),
  "path.png": (sheet, c) =>
    strip(sheet, 22, 72, 4, (pen, i) => drawPath(pen, SEASONS[i] ?? "spring", c)),
  "house.png": (sheet, c) =>
    strip(sheet, 128, 80, 2, (pen, i) => drawHouse(shifted(pen, 4, 0), i === 1, c)),
  "porch.png": (sheet, c) =>
    strip(sheet, 52, 52, 2, (pen, i) => drawPorch(shifted(pen, 0, -66), i === 1, c)),
  "doghouse.png": drawDogHouse,
  "lantern-post.png": (sheet, c) =>
    strip(sheet, 16, 48, 3, (pen, i) => drawLamp(pen, i && i + 1, c)),
  "name-plank.png": drawPlank,
  "season-sign.png": (pen, c) => {
    pen(4, 4, 24, 16, c("wood-300"));
    pen(15, 20, 2, 12, c("wood-600"));
  },
  "collection-note.png": (pen, c) => {
    pen(6, 6, 20, 22, c("sand-100"));
    pen(15, 4, 2, 4, c("teal-500"));
  },
  "season-props.png": (sheet, c) =>
    strip(sheet, 32, 32, 8, (pen, i) => {
      if (i < 2) for (const x of [8, 14, 20]) pen(x, 24, 3, 3, c("clay-300"));
      else if (i < 4) pen(10 + (i - 2) * 6, 26, 6, 3, c("clay-500"));
      else pen(2, 4 + (i - 4) * 6, 28, 4, c("dusk-50"));
    }),
  "roof-house.png": (sheet, c) =>
    strip(sheet, 128, 36, 6, (pen, i) => drawHouseRoof(shifted(pen, 4, -6), shadesOf(i, c))),
  "roof-garden.png": (sheet, c) =>
    strip(sheet, 96, 20, 6, (pen, i) => drawGardenRoofs(pen, shadesOf(i, c))),
  "plot-sign.png": (sheet, c) => strip(sheet, 24, 24, 2, (pen, i) => drawPlotSign(pen, i === 1, c)),
  "vase.png": (sheet, c) => strip(sheet, 16, 16, 2, (pen, i) => drawVase(pen, i === 1, c)),
  "purse-icons.png": (sheet, c) => strip(sheet, 16, 16, 16, (pen, i) => drawIcon(pen, i, c)),
  "guide-arrow.png": (sheet, c) => strip(sheet, 12, 12, 2, (pen, i) => drawArrow(pen, i === 1, c)),
  "owner-avatar.png": (pen, c) => drawOwnerSheet(pen, false, c),
  "owner-avatar-lantern.png": (pen, c) => drawOwnerSheet(pen, true, c),
  "partner-avatar.png": drawPartnerSheet,
};
