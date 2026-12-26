/**
 * The feel (FRD R-37, design §8): the squashes, the flights, the petals and the
 * drops, started from event handlers with the Web Animations API. The rules
 * answer a tap at once; this only lets the yard catch up with them. Nothing here
 * is waited for, and with reduced motion the end state simply appears (§8.5).
 */
import type { SoundName } from "./sound";

export type Currency = "water" | "coins" | "hearts";
type Amounts = Readonly<Record<Currency, number>>;

const EMPHASIZED = "cubic-bezier(0.2, 0, 0, 1)";
/** purse-icons.png, sixteen icons in a row (sprite brief §1.2). */
const ICON: Record<Currency, number> = { water: 0, coins: 1, hearts: 2 };
const NOTHING: Amounts = { water: 0, coins: 0, hearts: 0 };

export const isStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Every scripted motion starts here; under reduced motion none does. */
export function play(
  element: Element | null | undefined,
  frames: Keyframe[],
  how: KeyframeAnimationOptions,
): Animation | null {
  return element && !isStill() ? element.animate(frames, how) : null;
}

/** An open sheet is in the browser's top layer, so what flies has to be in it too. */
const topLayer = (): Element => document.querySelector("dialog[open]") ?? document.body;

const middle = (rect: DOMRect) => ({ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 });

/** An amount in at most five parts that add up to it (§6.11). */
export function parts(amount: number): number[] {
  const count = Math.min(5, amount);
  return Array.from({ length: count }, (_, i) => Math.floor((amount + i) / count));
}

export interface Juice {
  subscribe: (listener: () => void) => () => void;
  /** What has been earned and is still on its way, so a counter can leave it out (FR-175). */
  getSnapshot: () => Amounts;
  /** Holds an amount back from its counter until `fly` lands it. */
  expect: (kind: Currency, amount: number) => void;
  /** Sends an expected amount from where it was earned to its counter. */
  fly: (kind: Currency, amount: number, from: DOMRect | undefined, wait?: number) => void;
  /** Coins or hearts leave their counter for what they bought (§8.2). */
  spend: (kind: Currency, amount: number, to: DOMRect | undefined) => void;
  /** Runs `then` after a moment, unless the yard has been set right in between. */
  later: (ms: number, then: () => void) => void;
  /** A write did not go through: everything on its way is gone at once. */
  reset: () => void;
}

export function createJuice(sound: (name: SoundName) => void): Juice {
  const listeners = new Set<() => void>();
  let coming = NOTHING;
  let era = 0;
  const flying = new Set<Element>();

  const set = (next: Amounts) => {
    coming = next;
    for (const listener of listeners) listener();
  };
  const later = (ms: number, then: () => void) => {
    const now = era;
    window.setTimeout(() => {
      if (now === era) then();
    }, ms);
  };

  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => coming,
    expect: (kind, amount) => {
      if (!isStill()) set({ ...coming, [kind]: coming[kind] + amount });
    },
    fly: (kind, amount, from, wait = 0) => {
      if (isStill()) return;
      const layer = topLayer();
      const chip = (layer === document.body ? document : layer).querySelector(
        `[data-chip="${kind}"]`,
      );
      const start = from ? middle(from) : null;
      const seen = start !== null && start.y > 0 && start.y < window.innerHeight;
      parts(amount).forEach((share, i) => {
        const delay = wait + i * 60;
        const land = () => {
          set({ ...coming, [kind]: Math.max(0, coming[kind] - share) });
          play(chip, [{ scale: 1 }, { scale: 1.18 }, { scale: 1 }], {
            duration: 220,
            easing: EMPHASIZED,
          });
          if (i === 0) sound("arriving");
        };
        if (!seen || chip === null) return later(delay, land);
        const sprite = document.createElement("span");
        sprite.className = "icon flight";
        sprite.setAttribute("aria-hidden", "true");
        sprite.style.setProperty("--icon", String(ICON[kind]));
        layer.append(sprite);
        flying.add(sprite);
        const to = middle(chip.getBoundingClientRect());
        const side = (i % 2 === 1 ? 1 : -1) * (6 + i * 5);
        const at = (x: number, y: number, scale: number) =>
          `translate(${Math.round(x - 16)}px, ${Math.round(y - 16)}px) scale(${scale})`;
        play(
          sprite,
          [
            { transform: at(start.x, start.y, 0.4), easing: EMPHASIZED },
            {
              transform: at(start.x + side, start.y - 26, 1),
              offset: 0.35,
              easing: "cubic-bezier(0.5, 0, 0.8, 0.6)",
            },
            { transform: at(to.x, to.y, 0.8) },
          ],
          { duration: 620, delay, fill: "both" },
        );
        later(delay + 620, () => {
          sprite.remove();
          flying.delete(sprite);
          land();
        });
      });
    },
    spend: (kind, amount, to) => {
      if (isStill() || to === undefined) return;
      const layer = topLayer();
      const chip = (layer === document.body ? document : layer).querySelector(
        `[data-chip="${kind}"]`,
      );
      if (chip === null) return;
      const [start, end] = [middle(chip.getBoundingClientRect()), middle(to)];
      const at = ({ x, y }: { x: number; y: number }, scale: number) =>
        `translate(${Math.round(x - 16)}px, ${Math.round(y - 16)}px) scale(${scale})`;
      for (let i = 0; i < Math.min(3, amount); i++) {
        const sprite = document.createElement("span");
        sprite.className = "icon flight";
        sprite.setAttribute("aria-hidden", "true");
        sprite.style.setProperty("--icon", String(ICON[kind]));
        layer.append(sprite);
        flying.add(sprite);
        play(sprite, [{ transform: at(start, 0.8) }, { transform: at(end, 0.5) }], {
          duration: 380,
          delay: i * 60,
          easing: "cubic-bezier(0.2, 0, 0.2, 1)",
          fill: "both",
        });
        later(380 + i * 60, () => {
          sprite.remove();
          flying.delete(sprite);
        });
      }
    },
    later,
    reset: () => {
      era++;
      for (const sprite of flying) sprite.remove();
      flying.clear();
      set(NOTHING);
    },
  };
}

/** A flower or a seed goes to the Bag button (§6.11). */
export function carryToBag(from: DOMRect | undefined, sheet: string | null): void {
  const layer = topLayer();
  const bag = (layer === document.body ? document : layer).querySelector('[data-bar="bag"]');
  if (from === undefined || bag === null || isStill()) return;
  const sprite = document.createElement("span");
  sprite.className = sheet === null ? "icon flight" : "flight flight--bloom";
  sprite.setAttribute("aria-hidden", "true");
  if (sheet === null) sprite.style.setProperty("--icon", "13");
  else sprite.style.backgroundImage = `url(/sprites/${sheet})`;
  layer.append(sprite);
  const [start, end] = [middle(from), middle(bag.getBoundingClientRect())];
  const at = (x: number, y: number, scale: number) =>
    `translate(${Math.round(x - 16)}px, ${Math.round(y - 16)}px) scale(${scale})`;
  const flight = play(
    sprite,
    [
      { transform: at(start.x, start.y, 1), easing: EMPHASIZED },
      { transform: at(start.x + 8, start.y - 26, 1.2), offset: 0.35, easing: "ease-in" },
      { transform: at(end.x, end.y, 0.8) },
    ],
    { duration: 620, fill: "both" },
  );
  if (flight === null) sprite.remove();
  else flight.onfinish = () => sprite.remove();
}

// ── The yard ────────────────────────────────────────────────────────────────

const plantIn = (plot: number) => document.querySelector(`[data-plot="${plot}"] .plot__plant`);
const art = (n: number) => `calc(${n} * var(--px))`;

/** Squashed to `low`, stretched to `high`, then at rest: one settle (§8.4). */
const settle = (low: number, high: number): Keyframe[] => [
  { transform: `scale(${2 - low}, ${low})` },
  { transform: `scale(${2 - high}, ${high})`, offset: 0.45 },
  { transform: "none" },
];

/** A liter lands: a small pop, or a larger one onto a new stage (§8.2). */
export function answer(plot: number, grew: boolean): void {
  play(plantIn(plot), grew ? settle(0.65, 1.16) : settle(0.86, 1.08), {
    duration: grew ? 520 : 420,
    easing: "ease-out",
  });
}

/** The bud gathers itself before it opens. */
export const HELD_MS = 240;
export function gatherItself(plot: number): void {
  play(plantIn(plot), [{ transform: "none" }, { transform: "scale(1.1, 0.86)" }], {
    duration: HELD_MS,
    easing: EMPHASIZED,
    fill: "forwards",
  });
}

/** Opens the bloom, with the wildflowers around it and its own petals. */
export function openBloom(plot: number, sheet: string): void {
  const plant = plantIn(plot);
  for (const animation of plant?.getAnimations() ?? []) animation.cancel();
  play(
    plant,
    [
      { transform: "scale(1.1, 0.86)" },
      { transform: "scale(0.94, 1.2)", offset: 0.4 },
      { transform: "scale(1.04, 0.96)", offset: 0.7 },
      { transform: "none" },
    ],
    { duration: 600, easing: "ease-out" },
  );
  const slot = plant?.closest(".plot-slot");
  play(slot?.querySelector(".plot__ring"), [{ opacity: 0 }, { opacity: 1 }], {
    duration: 500,
    easing: "steps(4, end)",
  });
  const stand = slot?.querySelector(".plot__stand");
  if (stand) petals(stand, sheet);
}

/** Pieces of the flower's own bloom, so a petal is always its colour. */
function petals(stand: Element, sheet: string): void {
  if (isStill()) return;
  for (let n = 0; n < 7; n++) {
    const swing = (n % 2 === 1 ? 1 : -1) * (5 + ((n * 5) % 11));
    const fall = 16 + ((n * 7) % 7);
    const move = (x: number, y: number) =>
      `translate(${art(Math.round(x))}, ${art(Math.round(y))})`;
    const petal = document.createElement("span");
    petal.className = "speck";
    petal.style.cssText =
      `left:${art(19)};top:${art(-2 + ((n * 3) % 5))};background-image:url(/sprites/${sheet});` +
      `background-size:auto ${art(32)};background-position:${art(-(96 + 12 + (n % 5)))} ${art(-(7 + (n % 4)))}`;
    stand.append(petal);
    const drift = play(
      petal,
      [
        { transform: "none", opacity: 1 },
        { transform: move(swing, -5), offset: 0.25 },
        { transform: move(swing * 1.4, fall * 0.4), offset: 0.6 },
        { transform: move(swing * 1.2, fall), opacity: 1, offset: 0.9 },
        { transform: move(swing * 1.2, fall), opacity: 0 },
      ],
      { duration: 1100 + (n % 3) * 50, fill: "both" },
    );
    if (drift === null) petal.remove();
    else drift.onfinish = () => petal.remove();
  }
}

/** Water arcs from the path side onto the soil, in whole art pixels. */
export function pour(plot: number, fromLeft: boolean): void {
  const stand = document.querySelector(`[data-plot="${plot}"]`);
  if (stand === null || isStill()) return;
  for (let n = 0; n < 5; n++) {
    const dx = (fromLeft ? 1 : -1) * (12 + ((n * 7) % 14));
    const dy = 8 + ((n * 3) % 5);
    const drop = document.createElement("span");
    drop.className = "speck speck--water";
    drop.style.cssText = `left:${art(fromLeft ? -4 : 42)};top:${art(12)}`;
    stand.append(drop);
    const arc = play(
      drop,
      [0, 0.25, 0.5, 0.75, 1].map((t) => ({
        transform: `translate(${art(Math.round(dx * t))}, ${art(Math.round(dy * t - 28 * t * (1 - t)))})`,
      })),
      { duration: 280, delay: n * 42, fill: "both", easing: "steps(5, end)" },
    );
    if (arc === null) drop.remove();
    else arc.onfinish = () => drop.remove();
  }
}

/** The newest drop on the plank fills in with a pop. */
export function fillDrop(plot: number): void {
  const drops = document
    .querySelector(`[data-plot="${plot}"]`)
    ?.closest(".plot-slot")
    ?.querySelectorAll(".drop--full");
  play(
    drops?.[drops.length - 1],
    [{ transform: "scale(0)" }, { transform: "scale(1.8)" }, { transform: "none" }],
    { duration: 260, easing: EMPHASIZED },
  );
  play(
    document
      .querySelector(`[data-plot="${plot}"]`)
      ?.closest(".plot-slot")
      ?.querySelector(".plot__wet"),
    [{ opacity: 0 }, { opacity: 1 }],
    { duration: 360, easing: "steps(4, end)" },
  );
}

/** The seedling drops into the soil and settles. */
export function pressIn(plot: number): void {
  play(
    plantIn(plot),
    [
      { transform: `translateY(${art(-9)})`, easing: "ease-in" },
      { transform: "scale(1.2, 0.7)", offset: 0.45, easing: "ease-out" },
      { transform: "scale(0.96, 1.08)", offset: 0.75 },
      { transform: "none" },
    ],
    { duration: 420 },
  );
}

/** New soil, a painted roof: a step from what was there. */
export function stepIn(element: Element | null | undefined): void {
  play(element, [{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: "steps(4, end)" });
}

/** A write that was taken back: what stood there before comes back, quietly. */
export function setRight(plot: number): void {
  play(plantIn(plot), [{ opacity: 0 }, { opacity: 1 }], {
    duration: 200,
    easing: "cubic-bezier(0.3, 0, 1, 1)",
  });
}

/** A new recipe's plant steps out of its well (§8.2). */
export function reveal(element: Element | null | undefined, first: boolean): void {
  play(
    element,
    [
      { transform: "scale(0.3)" },
      { transform: "scale(1.25)", offset: 0.45 },
      { transform: "scale(0.94)", offset: 0.75 },
      { transform: "none" },
    ],
    { duration: first ? 560 : 380, easing: "ease-out" },
  );
}

/** The chip she is short of shows its number in the alert colour for a moment. */
export function showShort(kind: Currency): void {
  for (const chip of Array.from(document.querySelectorAll(`[data-chip="${kind}"]`))) {
    chip.setAttribute("data-short", "");
    window.setTimeout(() => chip.removeAttribute("data-short"), 1200);
  }
}
