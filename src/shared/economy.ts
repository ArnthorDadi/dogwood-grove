/**
 * The game's rules as one pure function: `apply(state, action)` gives the state
 * after the action and what happened, or why it cannot be done (FRD R-31, §8.4).
 *
 * The Worker decides with it and her page shows the result at once with it, so
 * the picture she sees is the one the server then confirms (FR-021, FR-136).
 * Nothing here reads a clock or a random number, and nothing names a habit. An
 * action happens on `state.day`: the caller brings the state to the day first.
 */
import { GOAL_IDS, GOALS, goalFamily, type GoalId } from "./definitions/goals";
import {
  childOf,
  FAMILY_IDS,
  familyOf,
  KINDS,
  kindOf,
  RECIPE_IDS,
  type CraftedKind,
  type KindId,
  type ShopKind,
} from "./definitions/kinds";
import { FAMILIES, type Family } from "./definitions/plants";
import { PLOTS, type PlotId } from "./definitions/plots";
import { TUNING } from "./definitions/tuning";
import { SEASONS, seasonOn, stageFor } from "./garden";
import type { Action, GameEvent, OwnerState } from "./schema";

export type Bag = OwnerState["seeds"];
export type OwnerPlot = OwnerState["plots"][number];
export type OwnerPlant = NonNullable<OwnerPlot["plant"]>;

/** Why an action cannot be done. The client puts it in the words of design §7.5. */
export type Refusal =
  | {
      readonly why:
        | "already-told"
        | "not-told"
        | "spent"
        | "no-plot"
        | "no-plant"
        | "wet"
        | "dry"
        | "in-bloom"
        | "growing"
        | "not-empty"
        | "no-seed"
        | "not-on-sale"
        | "all-open"
        | "same-color"
        | "no-mix"
        | "no-flower"
        | "already-given"
        | "no-bloom-yet"
        | "no-wish"
        | "bouquet-missing"
        | "no-favour"
        | "no-ticket";
    }
  | {
      readonly why: "coins";
      readonly what: "plot" | "seed" | "craft" | "paint";
      readonly price: number;
    }
  | { readonly why: "hearts"; readonly price: number };

export type Outcome =
  | { readonly ok: true; readonly state: OwnerState; readonly events: readonly GameEvent[] }
  | { readonly ok: false; readonly refusal: Refusal };

type Step = Outcome;

const no = (refusal: Refusal): Step => ({ ok: false, refusal });
const yes = (state: OwnerState, ...events: GameEvent[]): Step => ({ ok: true, state, events });

// ── What the state says ─────────────────────────────────────────────────────

/** How many of a kind a bag holds. */
export function countOf(bag: Bag, kind: KindId): number {
  return bag[kind] ?? 0;
}

/** The kinds a bag holds, in the collection's order. */
export function kindsIn(bag: Bag): KindId[] {
  return KINDS.map((kind) => kind.id).filter((id) => countOf(bag, id) > 0);
}

export function hasBloomed(state: OwnerState, kind: KindId): boolean {
  return state.collection.includes(kind);
}

/** FR-019: the first kind of each family, and each next one once the last has bloomed. */
export function forSale(state: OwnerState): ShopKind[] {
  return KINDS.flatMap((kind) =>
    !kind.crafted && (kind.opensAfter === null || hasBloomed(state, kind.opensAfter)) ? [kind] : [],
  );
}

/** The next plot to open and its price, or null when all twelve are (R-16). */
export function nextPlot(state: OwnerState): { id: PlotId; price: number } | null {
  const id = PLOTS[state.plots.length];
  const price = TUNING.plotPrices[state.plots.length];
  return id === undefined || price === undefined ? null : { id, price };
}

/** FR-146: more for each recipe found, a flat price for one she already has. */
export function craftPrice(state: OwnerState, recipe: CraftedKind): number {
  if (state.recipes.some((id) => id === recipe.id)) return TUNING.craftKnownPrice;
  const price = TUNING.craftPrice + TUNING.craftPriceStep * state.recipes.length;
  return Math.min(TUNING.craftPriceMost, price);
}

/** R-35: the shop offers paint once she has found a recipe. */
export function paintOnSale(state: OwnerState): boolean {
  return state.recipes.length > 0;
}

/** The hearts a bloom pays: a crafted kind's first one pays more (R-18). */
export function bloomHearts(state: OwnerState, kind: KindId): number {
  const { hearts, crafted } = kindOf(kind);
  return hearts + (crafted && !hasBloomed(state, kind) ? TUNING.craftedFirstHearts : 0);
}

export function canDrink(plant: OwnerPlant): boolean {
  return plant.stage !== "bloom" && !plant.watered_today;
}

/** The plots "Water all" pours on: nearest to blooming first, as far as the can goes (R-05). */
export function thirstyPlots(state: OwnerState): PlotId[] {
  return state.plots
    .flatMap(({ id, plant }) =>
      plant !== null && canDrink(plant)
        ? [{ id, left: kindOf(plant.kind).liters - plant.water }]
        : [],
    )
    .sort((a, b) => a.left - b.left)
    .slice(0, state.purse.water)
    .map(({ id }) => id);
}

export function wishReady(state: OwnerState): boolean {
  return state.wish !== null && state.wish.every((kind) => countOf(state.flowers, kind) > 0);
}

/**
 * The flowers a recipe would use from the bag, a spare one first. It never takes
 * her only flower of a kind he has asked for (R-34, FR-145).
 */
export function flowersFor(state: OwnerState, recipe: CraftedKind): (KindId | null)[] {
  return recipe.parents.map((family) => {
    const free = kindsIn(state.flowers)
      .filter((id) => familyOf(id) === family)
      .filter((id) => !(state.wish?.includes(id) === true && countOf(state.flowers, id) === 1))
      .sort((a, b) => countOf(state.flowers, b) - countOf(state.flowers, a));
    return free[0] ?? null;
  });
}

// ── Goals ───────────────────────────────────────────────────────────────────

export interface Progress {
  readonly have: number;
  readonly of: number;
  /** What is still to come, by name, when the list is short enough to say. */
  readonly left: readonly string[];
}

function progressOf(names: readonly { name: string; met: boolean }[]): Progress {
  return {
    have: names.filter((n) => n.met).length,
    of: names.length,
    left: names.filter((n) => !n.met).map((n) => n.name),
  };
}

/** How far along a goal is (FR-152). It is met when `have` reaches `of`. */
export function goalProgress(state: OwnerState, goal: GoalId): Progress {
  const bloomed = new Set(state.collection);
  const some = (met: boolean): Progress => ({ have: met ? 1 : 0, of: 1, left: [] });
  const count = (have: number, of: number): Progress => ({
    have: Math.min(have, of),
    of,
    left: [],
  });
  const family = goalFamily(goal);
  if (family !== null) {
    return progressOf(
      KINDS.filter((kind) => familyOf(kind.id) === family).map((kind) => ({
        name: kind.name,
        met: bloomed.has(kind.id),
      })),
    );
  }
  switch (goal) {
    case "first-bloom":
      return some(bloomed.size > 0);
    case "first-plot":
      return some(state.plots.length > 1);
    case "first-craft":
      return some(RECIPE_IDS.some((id) => bloomed.has(id)));
    case "full-yard":
      return count(state.plots.filter(({ plant }) => plant?.stage === "bloom").length, 5);
    case "one-each":
      return progressOf(
        FAMILY_IDS.map((id) => ({
          name: FAMILIES[id].name,
          met: state.collection.some((kind) => familyOf(kind) === id),
        })),
      );
    case "seasons":
      return progressOf(
        SEASONS.map((season) => ({
          name: season.charAt(0).toUpperCase() + season.slice(1),
          met: state.seasons.includes(season),
        })),
      );
    case "all-plots":
      return count(state.plots.length, PLOTS.length);
    case "all-shop":
      return count(
        KINDS.filter((kind) => !kind.crafted && bloomed.has(kind.id)).length,
        KINDS.filter((kind) => !kind.crafted).length,
      );
    default:
      return count(bloomed.size, KINDS.length);
  }
}

// ── His wish ────────────────────────────────────────────────────────────────

/**
 * FR-158: the three flowers he asks for, from the collection, how many bouquets
 * he has had and the last one. Different families while she has families to
 * spare, a crafted flower in every third, never the same three twice running.
 */
export function wishFor(
  collection: readonly KindId[],
  bouquets: number,
  lastBouquet: readonly KindId[],
): readonly KindId[] | null {
  const known = KINDS.filter((kind) => collection.includes(kind.id));
  const shop = known.flatMap((kind) => (kind.crafted ? [] : [kind]));
  const crafted = known.filter((kind) => kind.crafted);
  if (crafted.length === 0 || shop.length < 3) return null;

  const families = new Set(shop.map((kind) => kind.family)).size;
  const key = (kinds: readonly KindId[]) => [...kinds].sort().join();
  const build = (shift: number): KindId[] => {
    const extra = crafted[Math.floor(bouquets / 3) % crafted.length];
    const first = bouquets % 3 === 2 && extra !== undefined ? [extra.id] : [];
    const picked: ShopKind[] = [];
    const clashes = (kind: ShopKind) =>
      picked.includes(kind) ||
      (picked.length < families && picked.some((other) => other.family === kind.family));
    let at = bouquets * 5 + Math.floor(bouquets / shop.length) + shift;
    while (first.length + picked.length < 3) {
      let next = shop[at % shop.length];
      while (next !== undefined && clashes(next)) next = shop[++at % shop.length];
      if (next === undefined) break;
      picked.push(next);
      at += 1 + (bouquets % 4);
    }
    return [...first, ...picked.map((kind) => kind.id)];
  };
  for (let shift = 0; shift < shop.length; shift++) {
    const wish = build(shift);
    if (key(wish) !== key(lastBouquet)) return wish;
  }
  return build(0);
}

// ── A new day ───────────────────────────────────────────────────────────────

/**
 * FR-128: the garden brought to a later date from the data already held. The
 * soil dries, the told habits are yesterday's, the season follows the date.
 * Nothing is taken away. His next wish comes with the day's first answer.
 */
export function turnTo(state: OwnerState, day: string): OwnerState {
  if (day === state.day) return state;
  return {
    ...state,
    day,
    season: seasonOn(state.started_on, day),
    today: [],
    plots: state.plots.map((plot) =>
      plot.plant === null ? plot : { ...plot, plant: { ...plot.plant, watered_today: false } },
    ),
  };
}

// ── The actions ─────────────────────────────────────────────────────────────

const put = (bag: Bag, kind: KindId): Bag => ({ ...bag, [kind]: countOf(bag, kind) + 1 });

/** One fewer; a kind she has none of left is not in the bag. */
function take(bag: Bag, kind: KindId): Bag {
  const { [kind]: had = 0, ...rest } = bag;
  return had > 1 ? { ...rest, [kind]: had - 1 } : rest;
}

const pay = (state: OwnerState, coins: number): OwnerState => ({
  ...state,
  purse: { ...state.purse, coins: state.purse.coins - coins },
});
const addHearts = (state: OwnerState, hearts: number): OwnerState => ({
  ...state,
  purse: { ...state.purse, hearts: state.purse.hearts + hearts },
});
const setPlant = (state: OwnerState, id: PlotId, plant: OwnerPlant | null): OwnerState => ({
  ...state,
  plots: state.plots.map((plot) => (plot.id === id ? { id, plant } : plot)),
});

/** Runs a second step on the first one's result, and keeps both lists of events. */
function then(first: Step, next: (state: OwnerState) => Step): Step {
  if (!first.ok) return first;
  const second = next(first.state);
  if (!second.ok) return second;
  return { ok: true, state: second.state, events: [...first.events, ...second.events] };
}

function waterOne(state: OwnerState, id: PlotId): Step {
  const plot = state.plots.find((p) => p.id === id);
  if (plot === undefined) return no({ why: "no-plot" });
  const { plant } = plot;
  if (plant === null) return no({ why: "no-plant" });
  if (plant.stage === "bloom") return no({ why: "in-bloom" });
  if (plant.watered_today) return no({ why: "wet" });
  if (state.purse.water < 1) return no({ why: "dry" });

  const { kind } = plant;
  const water = plant.water + 1;
  const stage = stageFor(kind, water);
  const poured = setPlant(
    { ...state, purse: { ...state.purse, water: state.purse.water - 1 } },
    id,
    { kind, water, watered_today: true, stage },
  );
  const watered: GameEvent = { type: "watered", plot: id, kind };
  if (stage !== "bloom") return yes(poured, watered);

  const first = !hasBloomed(state, kind);
  const hearts = bloomHearts(state, kind);
  const season = state.season;
  return yes(
    addHearts(
      {
        ...poured,
        collection: first ? [...poured.collection, kind] : poured.collection,
        seasons: poured.seasons.includes(season) ? poured.seasons : [...poured.seasons, season],
      },
      hearts,
    ),
    watered,
    { type: "bloomed", plot: id, kind, hearts, first },
  );
}

function buySeed(state: OwnerState, kind: KindId): Step {
  const onSale = forSale(state).find((k) => k.id === kind);
  if (onSale === undefined) return no({ why: "not-on-sale" });
  const { price } = onSale;
  if (state.purse.coins < price) return no({ why: "coins", what: "seed", price });
  return yes({ ...pay(state, price), seeds: put(state.seeds, kind) }, { type: "bought", kind });
}

function plantSeed(state: OwnerState, id: PlotId, kind: KindId): Step {
  const plot = state.plots.find((p) => p.id === id);
  if (plot === undefined) return no({ why: "no-plot" });
  if (plot.plant !== null) return no({ why: "not-empty" });
  if (countOf(state.seeds, kind) < 1) return no({ why: "no-seed" });
  return yes(
    setPlant({ ...state, seeds: take(state.seeds, kind) }, id, {
      kind,
      water: 0,
      watered_today: false,
      stage: "seedling",
    }),
    { type: "planted", plot: id, kind },
  );
}

function gather(state: OwnerState, id: PlotId, replant: boolean): Step {
  const plot = state.plots.find((p) => p.id === id);
  if (plot === undefined) return no({ why: "no-plot" });
  if (plot.plant === null) return no({ why: "no-plant" });
  if (plot.plant.stage !== "bloom") return no({ why: "growing" });
  const { kind } = plot.plant;
  const gathered = yes(setPlant({ ...state, flowers: put(state.flowers, kind) }, id, null), {
    type: "gathered",
    plot: id,
    kind,
  });
  if (!replant) return gathered;
  // A seed in the bag goes in first; without one it is bought (FR-141).
  const seeded = then(gathered, (s) => (countOf(s.seeds, kind) > 0 ? yes(s) : buySeed(s, kind)));
  return then(seeded, (s) => plantSeed(s, id, kind));
}

function craft(state: OwnerState, a: KindId, b: KindId): Step {
  const child = childOf(a, b);
  if (child === null) return no({ why: "no-mix" });
  if (countOf(state.flowers, a) < 1 || countOf(state.flowers, b) < 1)
    return no({ why: "no-flower" });
  const price = craftPrice(state, child);
  if (state.purse.coins < price) return no({ why: "coins", what: "craft", price });
  const recipe = RECIPE_IDS.find((id) => id === child.id);
  if (recipe === undefined) return no({ why: "no-mix" });
  const first = !state.recipes.includes(recipe);
  return yes(
    {
      ...pay(state, price),
      flowers: take(take(state.flowers, a), b),
      seeds: put(state.seeds, child.id),
      recipes: first ? [...state.recipes, recipe] : state.recipes,
    },
    { type: "crafted", kind: child.id, first },
  );
}

function bouquet(state: OwnerState): Step {
  if (state.wish === null) return no({ why: "no-wish" });
  if (!wishReady(state)) return no({ why: "bouquet-missing" });
  const hearts = TUNING.bouquetHearts;
  return yes(
    addHearts(
      {
        ...state,
        flowers: state.wish.reduce(take, state.flowers),
        vase: state.wish,
        wish: null,
      },
      hearts,
    ),
    { type: "bouquet", hearts },
  );
}

function step(state: OwnerState, action: Action): Step {
  switch (action.name) {
    case "tell": {
      const { habit_id } = action.body;
      if (state.today.includes(habit_id)) return no({ why: "already-told" });
      const { water, coins, hearts } = state.purse;
      return yes(
        {
          ...state,
          today: [...state.today, habit_id],
          purse: {
            water: water + TUNING.waterPerHabit,
            coins: coins + TUNING.coinsPerHabit,
            hearts,
          },
        },
        { type: "told", habit_id },
      );
    }
    case "untell": {
      const { habit_id } = action.body;
      if (!state.today.includes(habit_id)) return no({ why: "not-told" });
      const { water, coins, hearts } = state.purse;
      if (water < TUNING.waterPerHabit || coins < TUNING.coinsPerHabit) return no({ why: "spent" });
      return yes(
        {
          ...state,
          today: state.today.filter((id) => id !== habit_id),
          purse: {
            water: water - TUNING.waterPerHabit,
            coins: coins - TUNING.coinsPerHabit,
            hearts,
          },
        },
        { type: "untold", habit_id },
      );
    }
    case "water":
      // All of the named plots or none: a repeated "Water all" pours nothing twice.
      return action.body.plots.reduce<Step>(
        (done, plot) => then(done, (s) => waterOne(s, plot)),
        yes(state),
      );
    case "plant": {
      const { plot, kind, buy } = action.body;
      return then(buy ? buySeed(state, kind) : yes(state), (s) => plantSeed(s, plot, kind));
    }
    case "gather":
      return gather(state, action.body.plot, action.body.replant);
    case "seed":
      return buySeed(state, action.body.kind);
    case "plot": {
      const next = nextPlot(state);
      if (next === null) return no({ why: "all-open" });
      const { id, price } = next;
      if (state.purse.coins < price) return no({ why: "coins", what: "plot", price });
      const paid = pay(state, price);
      return yes(
        { ...paid, plots: [...paid.plots, { id, plant: null }] },
        { type: "plot", plot: id },
      );
    }
    case "paint": {
      const { part, color } = action.body;
      const price = TUNING.paintPrice;
      if (!paintOnSale(state)) return no({ why: "not-on-sale" });
      if (state.roofs[part] === color) return no({ why: "same-color" });
      if (state.purse.coins < price) return no({ why: "coins", what: "paint", price });
      return yes(
        { ...pay(state, price), roofs: { ...state.roofs, [part]: color } },
        { type: "painted", part, color },
      );
    }
    case "craft":
      return craft(state, action.body.a, action.body.b);
    case "gift": {
      const { which } = action.body;
      if (state.gifts[which]) return no({ why: "already-given" });
      if (which === "seed" && state.collection.length === 0) return no({ why: "no-bloom-yet" });
      const given = { ...state, gifts: { ...state.gifts, [which]: true } };
      return yes(
        which === "coins"
          ? pay(given, -TUNING.giftCoins)
          : { ...given, seeds: put(given.seeds, TUNING.giftSeed) },
        { type: "gift", which },
      );
    }
    case "bouquet":
      return bouquet(state);
    case "favour": {
      const { favour_id } = action.body;
      const favour = state.favours.find((f) => f.id === favour_id);
      if (favour === undefined) return no({ why: "no-favour" });
      if (state.purse.hearts < favour.price) return no({ why: "hearts", price: favour.price });
      const ticket = {
        id: Math.min(0, ...state.tickets.map((t) => t.id)) - 1,
        favour_id,
        picked_on: state.day,
        done: false,
      };
      return yes(
        { ...addHearts(state, -favour.price), tickets: [...state.tickets, ticket] },
        { type: "picked", favour_id, line: null },
      );
    }
    case "happened": {
      const { id, done } = action.body;
      if (!state.tickets.some((t) => t.id === id)) return no({ why: "no-ticket" });
      return yes({
        ...state,
        tickets: state.tickets.map((t) => (t.id === id ? { ...t, done } : t)),
      });
    }
  }
}

/** FR-151: every goal the state now meets, paid once and kept. */
function findGoals(state: OwnerState): Step {
  const met = GOAL_IDS.filter((id) => {
    const { have, of } = goalProgress(state, id);
    return !state.goals.includes(id) && have >= of;
  });
  return met.reduce<Step>(
    (done, id) =>
      then(done, (s) => {
        const { hearts } = GOALS[id];
        return yes(addHearts({ ...s, goals: [...s.goals, id] }, hearts), {
          type: "goal",
          id,
          hearts,
        });
      }),
    yes(state),
  );
}

export function apply(state: OwnerState, action: Action): Outcome {
  return then(step(state, action), findGoals);
}

/** The state before anything has happened: a new garden (R-36). */
export function newGarden(owner: { timezone: string; day: string }): OwnerState {
  return {
    owner: { timezone: owner.timezone },
    day: owner.day,
    started_on: owner.day,
    season: "spring",
    today: [],
    purse: { water: TUNING.startWater, coins: 0, hearts: 0 },
    plots: [],
    roofs: { house: "clay", garden: "teal" },
    seeds: {},
    flowers: {},
    collection: [],
    seasons: [],
    recipes: [],
    goals: [],
    gifts: { coins: false, seed: false },
    wish: null,
    vase: [],
    favours: [],
    tickets: [],
  };
}

/** The families of a recipe, for "Marigold + bluebell". */
export function parentNames(recipe: CraftedKind): readonly [string, string] {
  const name = (family: Family) => FAMILIES[family].name;
  return [name(recipe.parents[0]), name(recipe.parents[1])];
}
