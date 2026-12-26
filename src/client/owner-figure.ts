/**
 * The owner's figure (design §6.23): she follows the scroll and waters the plot
 * that was tapped. She is scenery. Nothing waits for her, she knows no habit
 * and no result, and she looks the same whatever was or was not done.
 *
 * The motion lives outside React: `attach` is a ref callback on the garden, and
 * a frame is only asked for while she walks. Every position is a whole art
 * pixel, written as a custom property on her sprite and her light (NFR-012).
 */
import { isRight, PATH_X, plotAt } from "./yard-layout";

/** Her range on the path, from the front door to the last row of beds. */
const TOP_Y = 108;
const BOTTOM_Y = 406;
/** Art pixels a second. */
const PACE = 40;
/** On her way to water she is never longer than this, so the plant can answer her. */
const HURRY_MS = 600;
const STEP_MS = 160;
const WATER_MS = 1000;
/** How long the page must rest before she sets off. */
const SETTLE_MS = 160;
/** From the top of her 32 px frame to the middle of her body. */
const WAIST = 20;

type Facing = "down" | "up" | "left" | "right";
type Point = readonly [x: number, y: number];

/** owner-avatar.png's frames (sprite brief §1.2); the side walk faces right. */
const WALK: Record<Facing, number> = { down: 0, up: 4, right: 8, left: 8 };
const IDLE = 12;
const WATER = 14;
/** Four coming frames: from above on either foot, then from below. */
export const COMING = 17;

export interface OwnerFigure {
  /** A ref callback for the garden's root element. */
  attach: (garden: HTMLElement | null) => (() => void) | undefined;
  /** She walks to the n-th bed and waters it; the answer is when she gets there. */
  water: (plot: number) => number;
  /** She pours where she stands, for every plant at once. */
  pour: () => void;
  /** The write for that bed did not go through: she stops where she is. */
  stop: (plot: number) => void;
}

/** One step along a route: at most `distance`, one axis at a time. */
export function step(
  from: Point,
  to: Point,
  distance: number,
): { at: Point; left: number; facing: Facing } {
  const [x, y] = from;
  const [dx, dy] = [to[0] - x, to[1] - y];
  const sideways = dx !== 0;
  const gap = sideways ? dx : dy;
  const go = Math.min(distance, Math.abs(gap)) * Math.sign(gap);
  return {
    at: sideways ? [x + go, y] : [x, y + go],
    left: distance - Math.abs(go),
    facing: sideways ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down",
  };
}

export function createOwnerFigure(): OwnerFigure {
  let garden: HTMLElement | null = null;
  let at: Point = [PATH_X, TOP_Y];
  let facing: Facing = "down";
  let route: Point[] = [];
  let arrived: (() => void) | null = null;
  /** The bed she is on her way to, or watering. */
  let bound: number | null = null;
  let frameId = 0;
  let last = 0;
  let walked = 0;
  let pace = PACE;
  let scrollTimer = 0;
  let pourTimer = 0;

  const part = (name: string) => garden?.querySelector<HTMLElement>(name) ?? null;
  const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const pose = (frame: number) => {
    const her = part(".figure--owner");
    if (her === null) return;
    const [x, y] = [Math.round(at[0]), Math.round(at[1])];
    her.style.setProperty("--x", String(x));
    her.style.setProperty("--y", String(y));
    her.style.setProperty("--frame", String(frame));
    // Her lantern hand; while she waters, the can is in that hand.
    const right = (facing !== "left") !== frame >= WATER;
    const light = part(".yard__glow--hand");
    light?.style.setProperty("--x", String(x + (right ? 13 : 3)));
    light?.style.setProperty("--y", String(y + 27));
    her.classList.toggle("figure--mirrored", facing === "left");
    her.classList.toggle("figure--idle", frame === IDLE);
  };

  /** The bubble with her face, while she walks towards the screen from off it. */
  const showComing = (stride: number) => {
    const her = part(".figure--owner");
    const bubble = part(".figure__coming");
    if (her === null || bubble === null) return;
    const { top, bottom } = her.getBoundingClientRect();
    const above = bottom <= 0;
    bubble.hidden = route.length === 0 || !(above || top >= window.innerHeight);
    if (bubble.hidden) return;
    bubble.classList.toggle("figure__coming--below", !above);
    bubble.style.setProperty("--frame", String(COMING + (above ? 0 : 2) + (stride % 2)));
  };

  /** The plants of a row lean as she reaches it. */
  const sway = (from: number, to: number) => {
    if (garden === null) return;
    for (const plant of Array.from(garden.querySelectorAll<HTMLElement>("[data-plot]"))) {
      const row = plotAt(Number(plant.dataset.plot)).y - 4;
      if ((from < row && to >= row) || (from > row && to <= row))
        plant.classList.add("plot__plant--sway");
    }
  };

  const rest = () => {
    facing = "down";
    pose(IDLE);
  };

  const arrive = () => {
    cancelAnimationFrame(frameId);
    frameId = 0;
    route = [];
    showComing(0);
    rest();
    const then = arrived;
    arrived = null;
    then?.();
  };

  const stride = (now: number) => {
    if (still()) return walk(route, arrived); // switched on mid-walk
    const elapsed = last === 0 ? 0 : Math.min(now - last, 100);
    last = now;
    walked += elapsed;
    let distance = (pace * elapsed) / 1000;
    while (route[0] !== undefined) {
      const [x, y] = route[0];
      if (x === at[0] && y === at[1]) {
        route.shift();
        continue;
      }
      if (distance <= 0) break;
      const from = at[1];
      const next = step(at, route[0], distance);
      at = next.at;
      distance = next.left;
      facing = next.facing;
      sway(from, at[1]);
    }
    if (route.length === 0) return arrive();
    const foot = Math.floor(walked / STEP_MS);
    pose(WALK[facing] + (foot % 4));
    showComing(foot);
    frameId = requestAnimationFrame(stride);
  };

  const walk = (points: Point[], then: (() => void) | null = null) => {
    clearTimeout(pourTimer);
    arrived = then;
    route = points;
    const end = points.at(-1);
    if (still() && end !== undefined) {
      at = end; // reduced motion: she is placed, not walked
      return arrive();
    }
    if (frameId !== 0) return;
    last = 0;
    frameId = requestAnimationFrame(stride);
  };

  /** The path beside the middle of the screen. */
  const middle = (): number => {
    const yard = part(".yard");
    if (yard === null) return TOP_Y;
    const { top, width } = yard.getBoundingClientRect();
    const px = width / 120;
    const y = (window.innerHeight / 2 - top) / px - WAIST;
    return Math.round(Math.max(TOP_Y, Math.min(BOTTOM_Y, y)));
  };

  const follow = () => {
    bound = null;
    pace = PACE;
    walk([
      [PATH_X, at[1]],
      [PATH_X, middle()],
    ]);
  };

  const pourOut = () => {
    const pour = (n: number) => {
      if (n === 3) {
        bound = null;
        return rest();
      }
      pose(WATER + n);
      // Reduced motion: one watering frame, then she stands (§8.2).
      if (still()) pourTimer = window.setTimeout(pour, STEP_MS, 3);
      else pourTimer = window.setTimeout(pour, WATER_MS / 3, n + 1);
    };
    pour(0);
  };

  const onScroll = () => {
    // Once, when scrolling stops.
    clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(follow, SETTLE_MS);
  };

  const onAnimationEnd = (e: AnimationEvent) => {
    if (e.animationName === "sway" && e.target instanceof HTMLElement)
      e.target.classList.remove("plot__plant--sway");
  };

  return {
    attach: (element) => {
      if (element === null) return undefined;
      garden = element;
      at = [PATH_X, middle()];
      rest();
      window.addEventListener("scroll", onScroll, { passive: true });
      element.addEventListener("animationend", onAnimationEnd);
      return () => {
        window.removeEventListener("scroll", onScroll);
        element.removeEventListener("animationend", onAnimationEnd);
        cancelAnimationFrame(frameId);
        clearTimeout(scrollTimer);
        clearTimeout(pourTimer);
        frameId = 0;
        route = [];
        arrived = null;
        garden = null;
      };
    },

    water: (plot) => {
      const y = plotAt(plot).y - 3;
      bound = plot;
      clearTimeout(scrollTimer);
      const x = isRight(plot) ? 56 : 48;
      const far = Math.abs(PATH_X - at[0]) + Math.abs(y - at[1]) + Math.abs(x - PATH_X);
      pace = Math.max(PACE, (far * 1000) / HURRY_MS);
      const there = still() ? 0 : (far * 1000) / pace;
      walk(
        [
          [PATH_X, at[1]],
          [PATH_X, y],
          [x, y],
        ],
        () => {
          facing = isRight(plot) ? "right" : "left";
          pourOut();
        },
      );
      return there;
    },

    pour: () => {
      clearTimeout(scrollTimer);
      arrived = null;
      arrive();
      pourOut();
    },

    stop: (plot) => {
      if (bound !== plot) return;
      bound = null;
      clearTimeout(pourTimer);
      arrived = null;
      arrive();
    },
  };
}
