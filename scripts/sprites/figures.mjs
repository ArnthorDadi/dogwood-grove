// The two figures of the loop prototype (design §6.23, §6.24; sprite brief
// §3.7, §3.8), drawn into the app's 16 × 32 frames. They are scenery: no frame
// here is a mood.
import { framed, shifted } from "./canvas.mjs";

/** @typedef {import("./canvas.mjs").Rect} Rect */
/** @typedef {(key: string) => string} Ramp */

/** The figures' own tones, the only colours outside the ramps (sprite brief §2.1). */
const T = {
  skin: "#f1c7a3",
  skinD: "#d9a47f",
  cheek: "#e7a68f",
  mouth: "#c9806d",
  hair: "#6b4426",
  hairD: "#4e2f1a",
  hairL: "#86593a",
  sweater: "#a13a5c",
  sweaterD: "#782a45",
  sweaterL: "#bf5577",
  jeans: "#4b5a7a",
  jeansD: "#3a4762",
  wine: "#7a2e3a",
  wineD: "#5a2029",
  wineL: "#94404b",
  shirt: "#5e7a52",
  shirtD: "#475e3e",
};

/** @typedef {"stand" | "blink" | "left" | "right" | "water"} Pose */
/** @typedef {"down" | "up" | "side"} Facing the side faces right; CSS mirrors it */

/**
 * The owner's figure, 24 px tall, standing on the frame's last row.
 * @param {Rect} pen @param {Facing} facing @param {Pose} pose
 * @param {number} drops which of the watering frames' drops to draw, 0..2
 * @param {boolean} lantern @param {Ramp} c
 */
function drawOwner(pen, facing, pose, drops, lantern, c) {
  const q = shifted(pen, 0, 8);
  const back = facing === "up";
  const side = facing === "side";
  const water = pose === "water";
  const eye = pose === "blink" ? T.skinD : c("wood-950");
  const boot = c("wood-800");

  q(4, 1, 8, 2, T.hair);
  q(3, 2, 10, 3, T.hair);
  q(4, 1, 4, 1, T.hairL);
  q(3, 5, 1, 5, T.hair);
  q(12, 5, 1, 5, T.hair);
  if (back) {
    q(3, 3, 10, 6, T.hair);
    q(5, 4, 2, 5, T.hairL);
  } else if (side) {
    q(5, 4, 7, 6, T.skin);
    q(4, 4, 4, 6, T.hair);
    q(5, 4, 7, 1, T.hair);
    q(9, 7, 1, 1, eye);
    q(10, 8, 1, 1, T.cheek);
    q(10, 9, 1, 1, T.mouth);
  } else {
    q(4, 4, 8, 6, T.skin);
    q(4, 4, 8, 1, T.hair);
    q(4, 5, 2, 1, T.hair);
    q(10, 5, 2, 1, T.hair);
    q(7, 4, 1, 1, T.hairL);
    q(5, 7, 2, 1, eye);
    q(9, 7, 2, 1, eye);
    q(5, 8, 1, 1, T.cheek);
    q(10, 8, 1, 1, T.cheek);
    q(7, 9, 2, 1, T.mouth);
  }

  q(4, 10, 8, 7, T.sweater);
  q(4, 16, 8, 1, T.sweaterD);
  q(5, 10, 6, 1, T.sweaterL);
  q(7, 12, 2, 1, T.sweaterD);
  if (!back) q(7, 10, 2, 1, T.skin);
  q(3, 11, 1, 5, T.sweater);
  if (water) {
    q(12, 11, 2, 2, T.sweater);
    q(13, 12, 1, 2, T.skin);
    q(12, 14, 3, 3, c("teal-500")); // the can
    q(12, 14, 3, 1, c("teal-300"));
    q(15, 14, 1, 1, c("teal-500"));
    for (const [x = 0, y = 0] of [
      [15, 16],
      [14, 18],
      [15, 20],
    ])
      q(x, y + drops, 1, 1, c("teal-300"));
  } else {
    q(12, 11, 1, 5, T.sweater);
    q(3, 16, 1, 1, T.skin);
    q(12, 16, 1, 1, T.skin);
  }
  if (lantern) {
    const x = water ? 0 : 12; // the can is in that hand now
    q(x + 1, 15, 1, 2, boot);
    q(x, 17, 3, 4, boot);
    q(x + 1, 18, 1, 2, c("lantern-100"));
  }
  if (back) {
    q(3, 9, 10, 5, T.hair);
    q(4, 14, 8, 1, T.hairD);
    q(5, 9, 2, 4, T.hairL);
  } else if (side) {
    q(3, 10, 3, 4, T.hair);
    q(3, 14, 3, 1, T.hairD);
  } else {
    q(3, 10, 2, 4, T.hair);
    q(11, 10, 2, 4, T.hair);
    q(3, 14, 2, 1, T.hairD);
    q(11, 14, 2, 1, T.hairD);
  }
  // Mid-step, the far leg is lifted a pixel and in shade.
  const [near, far] = pose === "right" ? [3, 4] : pose === "left" ? [4, 3] : [4, 4];
  q(5, 17, 3, near, pose === "right" ? T.jeansD : T.jeans);
  q(8, 17, 3, far, pose === "right" ? T.jeans : T.jeansD);
  q(5, 17 + near, 3, 2, boot);
  q(8, 17 + far, 3, 2, boot);
}

/**
 * A coming frame: her face in a paper bubble, a tail towards the edge she comes
 * from, and two footprints on the other side of it.
 * @param {Rect} pen @param {boolean} above @param {number} step 0 or 1
 * @param {boolean} night @param {Ramp} c
 */
function drawComing(pen, above, step, night, c) {
  // The bubble hangs from the frame's top edge, or stands on its bottom one.
  const q = shifted(pen, 0, above ? 0 : 6);
  const by = above ? 2 : 10;
  const rim = c("wood-700");
  const paper = c(night ? "lantern-100" : "sand-50");
  const print = c(night ? "lantern-300" : "wood-700");
  q(4, by, 8, 1, rim);
  q(2, by + 1, 12, 1, rim);
  q(1, by + 2, 14, 2, rim);
  q(0, by + 4, 16, 6, rim);
  q(1, by + 10, 14, 2, rim);
  q(2, by + 12, 12, 1, rim);
  q(4, by + 13, 8, 1, rim);
  q(4, by + 1, 8, 12, paper);
  q(2, by + 2, 12, 10, paper);
  q(1, by + 4, 14, 6, paper);
  q(6, above ? by - 1 : by + 14, 4, 1, rim);
  q(7, above ? by - 2 : by + 15, 2, 1, rim);
  q(6, above ? by : by + 13, 4, 1, paper);

  const y = by + 2;
  q(5, y, 6, 2, T.hair);
  q(4, y + 1, 8, 2, T.hair);
  q(5, y + 3, 6, 6, T.skin);
  q(5, y + 3, 6, 1, T.hair);
  q(5, y + 4, 1, 1, T.hair);
  q(10, y + 4, 1, 1, T.hair);
  q(7, y + 2, 1, 1, T.hairL);
  q(6, y + 5, 1, 1, c("wood-950"));
  q(9, y + 5, 1, 1, c("wood-950"));
  q(5, y + 6, 1, 1, T.cheek);
  q(10, y + 6, 1, 1, T.cheek);
  q(7, y + 7, 2, 1, T.mouth);
  q(5, y + 9, 6, 1, T.sweater);
  q(4, y + 3, 1, 7, T.hair);
  q(11, y + 3, 1, 7, T.hair);
  if (night) {
    q(12, y + 5, 1, 1, c("wood-800"));
    q(11, y + 6, 3, 4, c("wood-800"));
    q(12, y + 7, 1, 2, c("lantern-200"));
  }
  const near = above ? 19 : 5;
  const far = above ? 23 : 1;
  q(5, step ? near : far, 2, 2, print);
  q(9, step ? far : near, 2, 2, print);
}

/** The sheet's order (sprite brief §1.2): three walks, idle, watering. @type {[Facing, Pose, number][]} */
const OWNER_FRAMES = [
  .../** @type {Facing[]} */ (["down", "up", "side"]).flatMap((facing) =>
    /** @type {Pose[]} */ (["left", "stand", "right", "stand"]).map(
      (pose) => /** @type {[Facing, Pose, number]} */ ([facing, pose, 0]),
    ),
  ),
  ["down", "stand", 0],
  ["down", "blink", 0],
  ["side", "water", 0],
  ["side", "water", 1],
  ["side", "water", 2],
];

/** @param {Rect} pen @param {boolean} lantern @param {Ramp} c */
export function drawOwnerSheet(pen, lantern, c) {
  OWNER_FRAMES.forEach(([facing, pose, drops], i) =>
    drawOwner(framed(pen, i * 16, 0, 16, 32), facing, pose, drops, lantern, c),
  );
  for (let i = 0; i < 4; i++)
    drawComing(framed(pen, (OWNER_FRAMES.length + i) * 16, 0, 16, 32), i < 2, i % 2, lantern, c);
}

/** Seated, blink, two frames of lifting the mug, sip. @param {Rect} sheet @param {Ramp} c */
export function drawPartnerSheet(sheet, c) {
  for (let i = 0; i < 5; i++) {
    const q = shifted(framed(sheet, i * 16, 0, 16, 32), -18, -68);
    const eye = i === 1 ? T.skinD : c("wood-950");
    const boot = c("wood-800");
    q(20, 75, 8, 2, T.wine);
    q(19, 76, 10, 5, T.wine);
    q(20, 75, 3, 1, T.wineL);
    q(20, 77, 8, 6, T.skin);
    q(20, 77, 8, 1, T.wine);
    q(22, 79, 1, 1, eye);
    q(25, 79, 1, 1, eye);
    q(20, 81, 8, 3, T.wine); // the beard
    q(21, 84, 6, 1, T.wineD);
    q(23, 82, 2, 1, T.skinD);
    q(19, 85, 10, 6, T.shirt);
    q(19, 90, 10, 1, T.shirtD);
    q(18, 86, 1, 4, T.shirt);
    q(18, 90, 1, 1, T.skin);
    q(20, 91, 8, 3, T.jeansD);
    q(20, 94, 3, 4, T.jeansD);
    q(25, 94, 3, 4, T.jeansD);
    q(20, 98, 3, 1, boot);
    q(25, 98, 3, 1, boot);
    if (i < 2) {
      q(29, 86, 1, 4, T.shirt);
      q(29, 90, 1, 1, T.skin);
      q(30, 88, 3, 3, c("sand-50"));
      q(31, 88, 1, 1, c("wood-500"));
    } else {
      const y = [86, 84, 81][i - 2] ?? 86;
      q(28, y + 2, 2, 88 - y, T.shirt);
      q(28, y + 1, 1, 1, T.skin);
      q(i === 4 ? 26 : 28, y, 3, 3, c("sand-50"));
    }
  }
}
