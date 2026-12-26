/**
 * What he says (FRD R-25, R-36; design §7.5): the guide's lessons, his line of
 * the day and his answers. Pure functions of the garden and a short memory kept
 * on her device only (FR-174). Eight words or fewer, always; he never mentions
 * a habit she did not tell him, a day away, a number or a comparison (FR-122).
 */
import { ABOUT } from "../shared/definitions/answers";
import { HABITS, type HabitId } from "../shared/definitions/habits";
import { childOf, familyOf, kindOf, type KindId } from "../shared/definitions/kinds";
import { FAMILIES } from "../shared/definitions/plants";
import { PLOTS } from "../shared/definitions/plots";
import { TUNING } from "../shared/definitions/tuning";
import {
  canDrink,
  countOf,
  craftPrice,
  forSale,
  kindsIn,
  nextPlot,
  thirstyPlots,
  wishReady,
} from "../shared/economy";
import { daysBetween } from "../shared/garden";
import type { OwnerState } from "../shared/schema";

/** The lessons that end by being seen, or come back three days after being passed by. */
export type Topic = "favours" | "plot" | "craft" | "room";
type Recurring = "ready" | "pick" | "paint";

export interface Memory {
  /** She asked him to skip his tips. */
  readonly skipped: boolean;
  readonly seen: readonly Topic[];
  /** The day a lesson was last passed by. */
  readonly passed: Readonly<Partial<Record<Topic, string>>>;
  /** The lesson showing, and the day it showed. */
  readonly showing: { readonly topic: Topic; readonly day: string } | null;
  /** He has asked for a bouquet once. */
  readonly asked: boolean;
  /** How many plots were open when he last mentioned another. */
  readonly plotsAt: number;
  readonly said: Readonly<Partial<Record<Recurring, string>>>;
  readonly line: { readonly day: string; readonly text: string } | null;
  /** Where each rotation of answers stands. A place in a loop, never a count (R-31). */
  readonly heard: Readonly<Record<string, number>>;
  readonly shared: number;
  readonly answers: { readonly day: string; readonly of: Readonly<Record<string, string>> };
}

export const NEW_MEMORY: Memory = {
  skipped: false,
  seen: [],
  passed: {},
  showing: null,
  asked: false,
  plotsAt: 0,
  said: {},
  line: null,
  heard: {},
  shared: 0,
  answers: { day: "", of: {} },
};

export type Target =
  | { readonly at: "him"; readonly gift?: "coins" | "seed" }
  /** A plot by its place in the yard; the next one is its sign. */
  | { readonly at: "plot"; readonly index: number }
  | { readonly at: "favours" | "craft" | "nothing" };

export type Lesson = Target & { readonly say: string; readonly topic?: Topic };

const plot = (say: string, index: number): Lesson => ({ say, at: "plot", index });
const him = (say: string, gift?: "coins" | "seed"): Lesson => ({
  say,
  at: "him",
  ...(gift === undefined ? {} : { gift }),
});

/** The guide runs until her first craft, or until she skips him (FR-171, FR-173). */
export const isGuiding = (state: OwnerState, memory: Memory) =>
  !memory.skipped && state.recipes.length === 0;

const due = (memory: Memory, topic: Topic, day: string) => {
  const passed = memory.passed[topic];
  return !memory.seen.includes(topic) && (passed === undefined || daysBetween(passed, day) > 3);
};

const aFamily = (kind: KindId) => {
  const family = familyOf(kind);
  const name = family === null ? kindOf(kind).name : FAMILIES[family].name;
  return `${/^[aeiou]/i.test(name) ? "an" : "a"} ${name.toLowerCase()}`;
};

/** The first two flowers in her bag that make something she can pay for. */
function pairToMix(state: OwnerState): readonly [KindId, KindId] | null {
  const bag = kindsIn(state.flowers);
  for (const a of bag)
    for (const b of bag) {
      const child = childOf(a, b);
      if (child !== null && state.purse.coins >= craftPrice(state, child)) return [a, b];
    }
  return null;
}

/** A bloom that makes something new with a flower in her bag or with another bloom. */
function bloomToMix({ plots, flowers }: OwnerState): number {
  const blooms = plots.map(({ plant }) => (plant?.stage === "bloom" ? plant.kind : null));
  const others = [...kindsIn(flowers), ...blooms.filter((kind) => kind !== null)];
  return blooms.findIndex((a) => a !== null && others.some((b) => childOf(a, b) !== null));
}

/**
 * The next step, read from the garden itself, so doing a thing in any order ends
 * its lesson and nothing is locked. Null when he has nothing to teach today.
 */
export function lessonFor(state: OwnerState, memory: Memory): Lesson | null {
  if (!isGuiding(state, memory)) return null;
  const { purse, plots, day } = state;
  const rest: Lesson = { say: "All done today. It grows more tomorrow.", at: "nothing" };
  const canTell = state.today.length < HABITS.length;
  const earn = canTell ? him("Tell me about your day. It earns coins.") : rest;
  const hasSeed = kindsIn(state.seeds).length > 0;
  const cheapest = Math.min(...forSale(state).map((kind) => kind.price));
  const canSeed = hasSeed || cheapest <= purse.coins;
  const empty = plots.findIndex(({ plant }) => plant === null);
  const firstPlant = state.collection.length === 0;

  const next = nextPlot(state);
  // From the third plot on he waits until water is going spare.
  const spare = plots.length === 1 || (!firstPlant && purse.water > plots.length);
  const more: Lesson | null =
    next !== null &&
    empty < 0 &&
    spare &&
    purse.coins >= next.price + (hasSeed ? 0 : cheapest) &&
    due(memory, "plot", day)
      ? { ...plot("You have enough. Let's open another plot.", plots.length), topic: "plot" }
      : null;

  if (!state.gifts.coins) return him("Come here. I have something for you.", "coins");

  if (firstPlant) {
    if (plots.length === 0)
      return next !== null && purse.coins >= next.price
        ? plot("Open our first plot with those coins.", 0)
        : earn;
    if (plots.every(({ plant }) => plant === null))
      return canSeed ? plot("Now a seed. Tap the soil.", 0) : earn;
    const [thirsty] = thirstyPlots(state);
    const at = plots.findIndex(({ id }) => id === thirsty);
    const plant = plots[at]?.plant;
    if (plant) {
      const left = kindOf(plant.kind).liters - plant.water;
      if (plant.water === 0) return plot("Now water it. Just tap it.", at);
      return plot(
        left === 1 ? "One more liter and it blooms." : "It would like another liter.",
        at,
      );
    }
    const dry = plots.some(({ plant }) => plant !== null && canDrink(plant));
    if (canTell && dry) return him("The can is empty. How was your day?");
    if (canTell && state.today.length === 0) return him("How was your day? Tell me.");
    if (empty >= 0 && canSeed) return plot("Now a seed. Tap the soil.", empty);
    return more ?? rest;
  }

  if (due(memory, "favours", day))
    return {
      say: "Blooms earn hearts. They buy favours from me.",
      at: "favours",
      topic: "favours",
    };
  if (!state.gifts.seed) return him("I saved you a seed. Come here.", "seed");
  const pair = pairToMix(state);
  if (pair !== null && due(memory, "craft", day))
    return {
      say: `Try mixing ${aFamily(pair[0])} with ${aFamily(pair[1])}.`,
      at: "craft",
      topic: "craft",
    };
  if (hasSeed && empty >= 0) return plot("Your seed can go there. Tap the soil.", empty);
  const mixes = pair === null ? bloomToMix(state) : -1;
  if (mixes >= 0 && due(memory, "craft", day))
    return { ...plot("Gather that flower. We can mix it.", mixes), topic: "craft" };
  if (more !== null) return more;
  if (empty >= 0 && canSeed) return plot("Now a seed. Tap the soil.", empty);
  const bloom = plots.findIndex(({ plant }) => plant?.stage === "bloom");
  if (hasSeed && bloom >= 0 && due(memory, "room", day))
    return { ...plot("Gather that flower. Your seed needs room.", bloom), topic: "room" };
  return null;
}

export const MORNINGS = [
  "Morning. Sleep well?",
  "Morning. Coffee is on.",
  "Morning. The garden smells good today.",
  "Morning, you. No rush today.",
  "Morning. Come sit with me a minute.",
  "Morning. Tell me later how it goes.",
  "Morning. I like it out here with you.",
  "Morning. What are we growing next?",
] as const;

/** His line of the day, in R-25's order, and what he then remembers saying. */
export function lineFor(state: OwnerState, memory: Memory): { text: string; memory: Memory } {
  const { day, plots, purse } = state;
  const number = daysBetween(state.started_on, day);
  const plain = MORNINGS[((number % MORNINGS.length) + MORNINGS.length) % MORNINGS.length] ?? "";
  const say = (text: string, next: Partial<Memory> = {}) => ({
    text,
    memory: { ...memory, ...next, line: { day, text } },
  });
  const again = (what: Recurring, after: number) => {
    const last = memory.said[what];
    return last === undefined || daysBetween(last, day) >= after;
  };
  const saying = (what: Recurring) => ({ said: { ...memory.said, [what]: day } });

  if (lessonFor(state, memory) !== null) return say(plain);
  if (state.wish !== null && !memory.asked && state.vase.length === 0)
    return say("Morning. I'd love a bouquet. See Goals.", { asked: true });
  if (wishReady(state) && again("ready", 3))
    return say("Morning. Are those flowers for me?", saying("ready"));
  const next = nextPlot(state);
  if (
    next !== null &&
    purse.coins >= next.price &&
    plots.every(({ plant }) => plant !== null) &&
    memory.plotsAt !== plots.length &&
    !isGuiding(state, memory)
  )
    return say("Morning. Room for a new plot?", { plotsAt: plots.length });
  if (plots.length > 0 && plots.every(({ plant }) => plant?.stage === "bloom") && again("pick", 3))
    return say("Morning. Those look ready to pick.", saying("pick"));
  if (
    plots.length === PLOTS.length &&
    state.recipes.length > 0 &&
    purse.coins >= 3 * TUNING.paintPrice &&
    again("paint", 7)
  )
    return say("Morning. Shall we paint a roof?", saying("paint"));
  return say(plain);
}

/** A new day: a lesson that was showing and not taken up has been passed by. */
export function passedBy(memory: Memory, day: string): Memory {
  const { showing } = memory;
  if (showing === null || showing.day === day) return memory;
  if (showing.topic === "room") return { ...memory, showing: null, seen: [...memory.seen, "room"] };
  return {
    ...memory,
    showing: null,
    passed: { ...memory.passed, [showing.topic]: showing.day },
  };
}

const ANY = [
  "I like hearing about it.",
  "Tell me more over dinner?",
  "I'm glad you told me.",
  "That sounds lovely.",
  "Nice one. Go see your plants.",
  "And how was it?",
  "You made my day better.",
  "Come here, tell me properly.",
  "The garden will like that.",
  "I was hoping you'd say that.",
  "Good. What else?",
  "That made me smile.",
] as const;

/**
 * His answer to a habit, in rotation: its own lines and the shared ones by
 * turns. Told, untold and told again on one day, it gets the same answer.
 */
export function answerTo(
  habit: HabitId,
  day: string,
  memory: Memory,
): { text: string; memory: Memory } {
  const today = memory.answers.day === day ? memory.answers.of : {};
  const known = today[habit];
  if (known !== undefined) return { text: known, memory };
  const heard = memory.heard[habit] ?? 0;
  const own = (heard + HABITS.findIndex(({ id }) => id === habit)) % 2 === 0;
  const text = (own ? ABOUT[habit][(heard >> 1) % 3] : ANY[memory.shared % ANY.length]) ?? ANY[0];
  return {
    text,
    memory: {
      ...memory,
      heard: { ...memory.heard, [habit]: (heard + 1) % 6 },
      shared: (memory.shared + (own ? 0 : 1)) % ANY.length,
      answers: { day, of: { ...today, [habit]: text } },
    },
  };
}

/** For the test that every line is in design §7.5, and short enough (FR-121). */
export const ANSWERS: readonly string[] = [...Object.values(ABOUT).flat(), ...ANY];

/** Whether her only flower of a kind is one he asked for: a recipe leaves it alone. */
export const keptForHim = (state: OwnerState, kind: KindId) =>
  state.wish?.includes(kind) === true && countOf(state.flowers, kind) === 1;
