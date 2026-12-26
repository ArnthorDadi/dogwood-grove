// The twelve crafted plants (design §11.5), one silhouette each: four 32 × 32
// frames, stem on column 15, on the mound every plant stands on. Drawn by hand;
// no colour is computed.
import { shade } from "./canvas.mjs";

/** @typedef {import("./canvas.mjs").Rect} Rect */
/** @typedef {string | ((x: number, y: number, d: number) => string)} Paint */
/** @typedef {ReturnType<typeof frame>} Pen */

const C = {
  leaf: "#82a256",
  lit: "#a0bd7b",
  deep: "#4a6718",
  bark: "#80500c",
  barkLit: "#a16a25",
  gold: "#d9a845",
  pale: "#f4ddb2",
  cream: "#f4f0e6",
  orange: "#d18a20",
  ember: "#b8452f",
  clay: "#ce7d60",
  pink: "#c76a92",
  blush: "#f6bba6",
  rose: "#a13a5c",
  violet: "#6e56b1",
  lilac: "#bba6de",
  plum: "#7a4a86",
  blue: "#4a7fb5",
  sky: "#9eafe2",
  ice: "#d6dff8",
  teal: "#008989",
  mint: "#96d9d8",
  brown: "#6b4423",
};
const X = 15,
  SOIL = 30;

/** One frame's pen; `end` lays the outline and the mound. @param {Rect} pen @param {number} ox */
function frame(pen, ox) {
  /** @type {Map<string, string>} */
  const px = new Map();
  /** @param {number} x @param {number} y @param {string | undefined} c */
  const put = (x, y, c) => {
    if (c && x >= 0 && x < 32 && y >= 0 && y < SOIL) px.set(`${x},${y}`, c);
  };
  const g = {
    put,
    // Both sides of the stem at once.
    /** @param {number} dx @param {number} y @param {string | undefined} c @param {string | undefined} [c2] */
    pair: (dx, y, c, c2 = c) => {
      put(X - dx, y, c);
      put(X + dx, y, c2);
    },
    /** @param {number} x @param {number} y @param {number} w @param {number} h @param {string} c */
    box: (x, y, w, h, c) => {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, c);
    },
    /** @param {number} top @param {string} [c] @param {number} [w] */
    stem: (top, c = C.leaf, w = 1) => {
      for (let y = top; y < SOIL; y++) for (let i = 0; i < w; i++) put(X + i, y, i ? C.deep : c);
    },
    /** @param {number} cx @param {number} cy @param {number} rx @param {number} ry @param {Paint | undefined} colour */
    disc: (cx, cy, rx, ry, colour) => {
      for (let y = Math.ceil(cy - ry); y <= cy + ry; y++)
        for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) {
          const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
          if (d > 1.02) continue;
          const c = typeof colour === "function" ? colour(x - cx, y - cy, d) : colour;
          if (c) put(x, y, c);
        }
    },
    // A closed bud: green all round, with a sliver of the color to come.
    /** @param {number} cx @param {number} cy @param {number} rx @param {number} ry @param {string} hint */
    bud: (cx, cy, rx, ry, hint) => {
      g.disc(cx, cy, rx, ry, (x) => (x < 0 ? C.lit : C.leaf));
      for (let y = -Math.floor(ry) + 1; y < ry; y += 1)
        g.put(cx + (y < 0 ? 0 : 1), cy + y, y < ry * 0.3 ? hint : C.deep);
    },
    /** @param {string[]} rows @param {number} x @param {number} y @param {Record<string, string>} key */
    stamp: (rows, x, y, key) =>
      rows.forEach((r, j) =>
        [...r].forEach((k, i) => {
          put(x + i, y + j, key[k]);
        }),
      ),
    /** @param {number} y @param {number} [n] */
    leaves: (y, n = 5) => {
      for (let i = 1; i <= n; i++) {
        const u = y - (i >> 1);
        g.pair(i, u, C.leaf);
        if (i < n) {
          g.pair(i, u - 1, C.lit, C.leaf);
          g.pair(i, u + 1, C.deep);
        }
      }
    },
    end: () => {
      // A darker edge of each part's own colour, so the shape reads on soil and lawn.
      /** @type {Map<string, string>} */
      const edge = new Map();
      for (const [at, c] of px) {
        const [x = 0, y = 0] = at.split(",").map(Number);
        for (const [dx = 0, dy = 0] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const n = `${x + dx},${y + dy}`;
          if (!px.has(n) && x + dx >= 0 && x + dx < 32 && y + dy >= 0 && y + dy < SOIL)
            edge.set(n, shade(c, 0.5));
        }
      }
      for (const m of [edge, px])
        for (const [at, c] of m) {
          const [x = 0, y = 0] = at.split(",").map(Number);
          pen(ox + x, y, 1, 1, c);
        }
      pen(ox + 12, 30, 7, 1, "#a06841");
      pen(ox + 10, 31, 11, 1, "#613a1e");
    },
  };
  return g;
}

// Each draws its bud (big = false) and its bloom (big = true). A bud keeps the
// bloom a surprise: closed and green, with a hint of its color.
/** @type {Record<string, (g: Pen, big: boolean) => void>} */
const DRAW = {
  // marigold × bluebell: two paper lanterns on a yoke
  "lantern-bell"(g, big) {
    if (!big) {
      g.stem(13);
      for (let i = 1; i <= 5; i++) g.pair(i, 13 + (i > 3 ? 1 : 0), C.leaf);
      g.leaves(27, 5);
      for (const s of [-1, 1]) {
        g.disc(X + s * 5, 17, 1, 2, C.lit);
        g.put(X + s * 5, 19, C.gold);
      }
      return;
    }
    const top = big ? 6 : 13,
      reach = big ? 8 : 5;
    g.stem(top);
    for (let i = 1; i <= reach; i++) g.pair(i, top + (i > reach - 2 ? 1 : 0), C.leaf);
    g.leaves(27, 5);
    const r = big ? 4 : 2,
      cy = top + r + 3;
    for (const cx of [X - reach, X + reach]) {
      g.put(cx, top + 2, C.deep);
      g.disc(cx, cy, r, r + 1, (x, y, d) =>
        d < 0.45 ? C.pale : Math.abs(x) === 2 ? C.orange : C.gold,
      );
      g.put(cx, cy + r + 2, C.orange);
    }
    if (big) {
      g.disc(X, top - 1, 2, 2, C.orange);
      g.put(X, top - 1, C.pale);
    }
  },
  // marigold × foxglove: a burning torch
  "ember-spire"(g, big) {
    if (!big) {
      g.stem(18, C.leaf, 2);
      g.leaves(28, 7);
      g.leaves(24, 4);
      g.bud(X, 15, 2, 5, C.clay);
      return;
    }
    g.stem(20, C.leaf, 2);
    g.leaves(28, 7);
    g.leaves(24, 4);
    const top = big ? 3 : 11,
      h = big ? 18 : 10,
      bands = [C.pale, C.gold, C.orange, C.clay, C.ember];
    for (let j = 0; j < h; j++) {
      const t = j / (h - 1),
        w = Math.round((big ? 5 : 3) * Math.sin(Math.PI * (0.12 + t * 0.72)));
      for (let i = -w; i <= w; i++)
        g.put(X + i, top + j, bands[Math.min(4, Math.floor(t * 4 + ((i + j) % 2 ? 0.7 : 0)))]);
      if (big && j > 3 && j % 3 === 0)
        g.pair(w + 1, top + j - 1, bands[Math.min(4, Math.floor(t * 4))]);
    }
  },
  // marigold × tomato: a pumpkin on the ground
  "honey-pumpkin"(g, big) {
    if (!big) {
      g.disc(X, 26, 4, 3, (x) => (x === 0 ? C.gold : x % 2 ? C.lit : C.leaf));
      g.box(X, 21, 1, 2, C.deep);
      g.put(X + 1, 20, C.deep);
      for (let i = 1; i <= 5; i++) {
        g.put(X - i, 22 - (i % 3 ? 1 : 0), C.leaf);
        g.put(X + i + 1, 22 - (i % 2), C.leaf);
      }
      g.leaves(29, 7);
      return;
    }
    const rx = big ? 11 : 6,
      ry = big ? 8 : 5,
      cy = SOIL - 1 - ry;
    g.disc(X, cy, rx, ry, (x, y) => {
      const rib = Math.abs(Math.round((x / rx) * 3.4));
      return y < -ry * 0.45 && x < 0 ? C.pale : [C.gold, C.orange, C.gold, C.orange][rib];
    });
    const t = cy - ry;
    g.box(X, t - 3, 2, 4, C.deep);
    g.put(X + 2, t - 4, C.deep);
    g.put(X + 3, t - 4, C.leaf);
    for (let i = 2; i <= (big ? 7 : 4); i++) {
      g.put(X - i, t - 1 - (i % 3 ? 1 : 0), C.leaf);
      g.put(X - i, t, C.lit);
    }
    if (big) {
      g.disc(X + 7, t - 1, 2, 2, C.cream);
      g.put(X + 7, t - 1, C.gold);
    }
  },
  // marigold × iris: a sunset fan
  "sunset-fan"(g, big) {
    if (!big) {
      g.stem(18, C.leaf, 2);
      g.leaves(28, 5);
      for (let j = 0; j < 7; j++) {
        const w = 3 - Math.floor(j / 2);
        for (let i = -w; i <= w; i++) g.put(X + i, 12 + j, i % 2 ? C.leaf : C.lit);
      }
      for (const i of [-2, 0, 2]) g.put(X + i, 12, C.violet);
      return;
    }
    const r = big ? 13 : 7,
      cy = big ? 18 : 20,
      bands = [C.pale, C.gold, C.orange, C.clay, C.rose, C.violet];
    g.stem(cy, C.leaf, 2);
    g.leaves(28, 5);
    for (let y = -r; y <= 0; y++)
      for (let x = -r; x <= r; x++) {
        const d = Math.hypot(x, y);
        if (d > r + 0.3) continue;
        const a = (Math.atan2(-y, x) / Math.PI) * 7;
        if (d > r - 1.5 && Math.abs(a - Math.round(a)) < 0.12) continue;
        g.put(X + x, cy + y, bands[Math.min(5, Math.floor((d / r) * 6))]);
      }
  },
  // sunflower × bluebell: a full moon
  moonflower(g, big) {
    if (!big) {
      g.stem(17, C.teal, 2);
      g.leaves(28, 6);
      g.disc(X, 15, 3, 3, (x) => (x < 0 ? C.lit : C.leaf));
      for (const [x = 0, y = 0] of [
        [1, -2],
        [2, -1],
        [2, 0],
        [1, 1],
      ])
        g.put(X + x, 15 + y, C.sky);
      return;
    }
    const r = big ? 9 : 5,
      cy = big ? 12 : 16;
    g.stem(cy, C.teal, 2);
    g.leaves(28, 6);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * Math.PI;
      g.disc(
        Math.round(X + Math.cos(a) * (r - 1)),
        Math.round(cy + Math.sin(a) * (r - 1)),
        big ? 2 : 1,
        big ? 2 : 1,
        i % 2 ? C.blue : C.sky,
      );
    }
    g.disc(X, cy, r - 2, r - 2, (x, y) => (Math.hypot(x - 3, y + 2) < r - 3 ? C.sky : C.cream));
    if (big) {
      g.put(X + 2, cy - 3, C.cream);
      g.put(X + 4, cy + 1, C.cream);
      g.put(X + 1, cy + 2, C.cream);
    }
  },
  // sunflower × foxglove: a paper pinwheel
  pinwheel(g, big) {
    if (!big) {
      g.stem(18, C.leaf, 2);
      g.leaves(28, 5);
      g.disc(X, 15, 2, 4, (x, y) =>
        (x + y + 12) % 4 === 0 ? C.pink : (x + y + 12) % 4 < 2 ? C.lit : C.leaf,
      );
      return;
    }
    const r = big ? 11 : 6,
      cy = big ? 14 : 17;
    g.stem(cy, C.leaf, 2);
    g.leaves(28, 5);
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        const d = Math.hypot(x, y);
        if (d > r) continue;
        const a = ((Math.atan2(y, x) / (2 * Math.PI) + 1) * 6 + (d / r) * 0.7) % 1;
        const blade = Math.floor(((Math.atan2(y, x) / (2 * Math.PI) + 1) * 6 + (d / r) * 0.7) % 6);
        if (a > 1.05 - (d / r) * 0.55) continue;
        g.put(X + x, cy + y, blade % 2 ? (a < 0.3 ? C.pale : C.gold) : a < 0.3 ? C.blush : C.pink);
      }
    g.disc(X, cy, big ? 2 : 1, big ? 2 : 1, C.plum);
  },
  // sunflower × tomato: a small tree
  "berry-tree"(g, big) {
    const r = big ? 9 : 6,
      cy = big ? 12 : 17;
    g.box(X - 1, cy, 3, SOIL - cy, C.bark);
    g.box(X - 1, cy, 1, SOIL - cy, C.barkLit);
    g.pair(2, 29, C.bark);
    g.disc(X, cy, r + 2, r - 1, (x, y, d) =>
      x + y < -r * 0.6 ? C.lit : d > 0.8 && y > 0 ? C.deep : C.leaf,
    );
    for (const [x = 0, y = 0] of big
      ? [
          [-7, 0],
          [-3, -4],
          [3, -5],
          [7, -1],
          [0, 1],
          [-4, 4],
          [5, 4],
        ]
      : [
          [-3, 0],
          [3, -2],
        ]) {
      g.box(X + x, cy + y, 2, 2, C.ember);
      g.put(X + x, cy + y, big ? C.gold : C.lit);
    }
  },
  // sunflower × iris: a peacock's tail
  "peacock-bloom"(g, big) {
    if (!big) {
      g.stem(24, C.leaf, 2);
      g.leaves(28, 4);
      for (const s of [-1, 0, 1]) {
        for (let d = 0; d < 9; d++)
          g.put(X + Math.round(s * d * 0.45), 25 - d, d % 3 ? C.deep : C.leaf);
        g.disc(X + s * 4, 15 + Math.abs(s), 1, 1, C.lit);
        g.put(X + s * 4, 14 + Math.abs(s), C.teal);
      }
      return;
    }
    const len = big ? 19 : 11,
      base = 25;
    g.stem(24, C.leaf, 2);
    g.leaves(28, 4);
    for (const a of big ? [-62, -40, -20, 0, 20, 40, 62] : [-40, 0, 40]) {
      const t = (a / 180) * Math.PI,
        l = len * (Math.abs(a) > 50 ? 0.8 : 1);
      for (let d = 0; d < l; d++)
        g.put(
          Math.round(X + Math.sin(t) * d * 0.95),
          Math.round(base - Math.cos(t) * d),
          d % 3 ? C.teal : C.mint,
        );
      const ex = Math.round(X + Math.sin(t) * l * 0.95),
        ey = Math.round(base - Math.cos(t) * l);
      g.disc(ex, ey, 2, 2, C.gold);
      g.put(ex, ey, C.violet);
      g.put(ex, ey + 1, C.violet);
    }
  },
  // bluebell × foxglove: a weeping tree
  "weeping-wisteria"(g, big) {
    if (!big) {
      g.box(X, 14, 2, SOIL - 14, C.bark);
      g.box(X, 14, 1, SOIL - 14, C.barkLit);
      for (let i = 0; i <= 7; i++) {
        const y = 12 + Math.round((i / 7) ** 2 * 4);
        g.pair(i, y, C.lit, C.leaf);
        g.pair(i, y + 1, C.leaf, C.deep);
      }
      for (const [i = 0, y = 0] of [
        [2, 14],
        [5, 16],
        [7, 18],
      ]) {
        g.pair(i, y, C.leaf);
        g.pair(i, y + 1, C.plum);
      }
      return;
    }
    const top = big ? 5 : 12,
      reach = big ? 12 : 7;
    g.box(X, top + 2, 2, SOIL - top - 2, C.bark);
    g.box(X, top + 2, 1, SOIL - top - 2, C.barkLit);
    for (let i = 0; i <= reach; i++) {
      const y = top + Math.round((i / reach) ** 2 * 4);
      g.pair(i, y, C.lit, C.leaf);
      g.pair(i, y + 1, C.leaf, C.deep);
    }
    for (let i = big ? 3 : 2; i <= reach; i += 3) {
      const y0 = top + 2 + Math.round((i / reach) ** 2 * 4),
        l = big ? 9 + (i % 2) * 4 : 5;
      for (let j = 0; j < l; j++) {
        const c = [C.plum, C.violet, C.lilac, C.ice][Math.min(3, Math.floor((j / l) * 4))];
        g.pair(i, y0 + j, c);
        if (j % 2 && j < l - 2) g.pair(i - 1, y0 + j, c);
      }
    }
  },
  // bluebell × tomato: a round cactus in flower
  "bubble-cactus"(g, big) {
    const r = big ? 8 : 5,
      cy = SOIL - r;
    g.disc(X, cy, r, r, (x, y) =>
      (x + 20) % 4 === 0 ? ((y + 20) % 3 ? C.deep : C.cream) : x < -2 ? C.lit : C.leaf,
    );
    if (big)
      for (const [s = 0, y = 0] of [
        [-1, cy - 4],
        [1, cy - 7],
      ]) {
        g.disc(X + s * 10, y, 3, 4, (x) => (x < 0 ? C.lit : C.leaf));
        g.disc(X + s * 10, y - 5, 1, 1, C.sky);
      }
    const t = cy - r;
    if (big) {
      g.stamp(["..b.b..", ".bsbsb.", "bssgssb", ".bsgsb.", "..bbb.."], X - 3, t - 4, {
        b: C.blue,
        s: C.ice,
        g: C.gold,
      });
    } else g.disc(X, t, 1, 1, C.blue);
  },
  // foxglove × iris: butterflies on a bough
  "butterfly-orchid"(g, big) {
    const path = big
      ? [
          [15, 29],
          [14, 25],
          [13, 20],
          [14, 14],
          [17, 9],
          [22, 6],
          [26, 7],
        ]
      : [
          [15, 29],
          [14, 25],
          [14, 20],
          [16, 15],
          [19, 13],
        ];
    path.slice(1).forEach(([x = 0, y = 0], i) => {
      const [a = 0, b = 0] = path[i] ?? [],
        n = Math.max(Math.abs(x - a), Math.abs(y - b));
      for (let k = 0; k <= n; k++)
        g.put(Math.round(a + ((x - a) * k) / n), Math.round(b + ((y - b) * k) / n), C.deep);
    });
    for (let i = 1; i < 9; i++) {
      g.pair(i, 28 - (i > 5 ? 0 : i > 2 ? 1 : 0), C.leaf);
      g.pair(i, 29, C.deep);
    }
    const fly = ["pp...pp", "pwp.pwp", "pwwgwwp", ".pwvwp.", "..pvp..", ".pp.pp."],
      key = { p: C.pink, w: C.cream, g: C.gold, v: C.violet };
    if (big) {
      g.stamp(fly, 22, 7, key);
      g.stamp(fly, 7, 7, key);
      g.stamp(fly, 15, 15, key);
    } else {
      g.disc(19, 14, 2, 2, C.pink);
      g.disc(13, 19, 1, 1, C.pink);
    }
  },
  // tomato × iris: a vine trained into a heart
  "heart-vine"(g, big) {
    const k = big ? 0.68 : 0.4,
      cy = big ? 15 : 20;
    g.stem(cy + Math.round(16 * k), C.bark);
    for (let i = 0; i < 220; i++) {
      const t = (i / 220) * 2 * Math.PI,
        x = 16 * Math.sin(t) ** 3,
        y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      const px = Math.round(X + x * k),
        py = Math.round(cy + y * k);
      g.put(px, py, i % 9 < 4 ? C.lit : C.leaf);
      g.put(px, py + 1, C.deep);
    }
    if (!big) return g.pair(4, cy - 2, C.rose);
    for (const [dx = 0, y = 0] of [
      [10, cy - 3],
      [5, cy - 8],
      [8, cy + 3],
      [4, cy + 7],
    ])
      for (const s of [-1, 1]) {
        g.disc(X + s * dx, y, 1, 1, C.rose);
        g.put(X + s * dx, y, C.blush);
      }
    g.disc(X, cy - 3, 1, 1, C.rose);
    g.put(X, cy - 3, C.blush);
  },
};

/** The crafted kinds that have art, by id. */
export const CRAFTED = Object.keys(DRAW);

/**
 * @param {Rect} pen @param {number} ox the frame's left edge @param {string} kind
 * @param {number} stage 0 seedling to 3 bloom
 */
export function drawCrafted(pen, ox, kind, stage) {
  const draw = DRAW[kind];
  if (!draw) throw new Error(`no drawing for the crafted plant ${kind}`);
  const g = frame(pen, ox);
  if (stage === 0) {
    g.stem(25);
    g.leaves(26, 3);
  } else if (stage === 1) {
    g.stem(18);
    g.leaves(27, 5);
    g.leaves(22, 4);
    g.disc(X, 17, 1, 2, C.lit);
  } else draw(g, stage === 3);
  g.end();
}
