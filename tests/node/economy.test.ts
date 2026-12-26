import { describe, expect, it } from "vitest";
import { GOAL_IDS, GOALS } from "../../src/shared/definitions/goals";
import { childOf, familyOf, KINDS, kindOf, type KindId } from "../../src/shared/definitions/kinds";
import { PLOTS } from "../../src/shared/definitions/plots";
import {
  apply,
  craftPrice,
  flowersFor,
  forSale,
  goalProgress,
  newGarden,
  nextPlot,
  thirstyPlots,
  turnTo,
  wishFor,
} from "../../src/shared/economy";
import { SEASONS } from "../../src/shared/garden";
import { type Action, OwnerState } from "../../src/shared/schema";
import { Player } from "./player";

const DAY = "2026-12-26";
const fresh = newGarden({ timezone: "Atlantic/Reykjavik", day: DAY });
const garden = (over: Partial<OwnerState> = {}): OwnerState => ({ ...fresh, ...over });
const purse = (water: number, coins: number, hearts = 0) => ({ water, coins, hearts });
const standing = (kind: KindId, water: number, over = {}) => {
  const { liters } = kindOf(kind);
  const stage = water >= liters ? ("bloom" as const) : ("sprout" as const);
  return { kind, water, watered_today: false, stage, ...over };
};

function done(state: OwnerState, action: Action) {
  const outcome = apply(state, action);
  if (!outcome.ok) throw new Error(`refused: ${outcome.refusal.why}`);
  return outcome;
}
function refusal(state: OwnerState, action: Action) {
  const outcome = apply(state, action);
  return outcome.ok ? null : outcome.refusal;
}
const read: Action = { name: "tell", body: { habit_id: "core.x", day: DAY } };
const unread: Action = { name: "untell", body: { habit_id: "core.x", day: DAY } };
const pour = (...plots: (typeof PLOTS)[number][]): Action => ({
  name: "water",
  body: { plots, day: DAY },
});

describe("telling him (R-03, R-31, FR-027, FR-150)", () => {
  it("pays one liter and five coins, no heart, and nothing the second time", () => {
    const { state } = done(garden(), read);
    expect(state.purse).toEqual(purse(2, 5));
    expect(refusal(state, read)).toEqual({ why: "already-told" });
  });

  it("is taken back the same day while its liter and coins are there", () => {
    const told = done(garden(), read).state;
    expect(done(told, unread).state).toEqual(garden());
    expect(refusal({ ...told, purse: purse(0, 5) }, unread)).toEqual({ why: "spent" });
    expect(refusal({ ...told, purse: purse(1, 4) }, unread)).toEqual({ why: "spent" });
  });
});

describe("water (R-05, R-18)", () => {
  const yard = garden({
    purse: purse(3, 0),
    plots: [
      { id: "plot.01", plant: standing("iris-violet", 1) },
      { id: "plot.02", plant: standing("marigold-french", 1) },
      { id: "plot.03", plant: null },
    ],
  });

  it("gives a plant one liter a day at most", () => {
    const { state } = done(yard, pour("plot.01"));
    expect(state.plots[0]?.plant).toMatchObject({ water: 2, watered_today: true });
    expect(refusal(state, pour("plot.01"))).toEqual({ why: "wet" });
    expect(refusal(turnTo(state, "2026-12-27"), pour("plot.01"))).toBeNull();
  });

  it("pays half the liters in hearts at the bloom, and the goals it meets", () => {
    const { state, events } = done(yard, pour("plot.02"));
    expect(events).toEqual([
      { type: "watered", plot: "plot.02", kind: "marigold-french" },
      { type: "bloomed", plot: "plot.02", kind: "marigold-french", hearts: 1, first: true },
      { type: "goal", id: "first-bloom", hearts: 3 },
      { type: "goal", id: "first-plot", hearts: 2 },
    ]);
    expect(state.purse.hearts).toBe(6);
    expect(state.seasons).toEqual(["spring"]);
    expect(refusal(state, pour("plot.02"))).toEqual({ why: "in-bloom" });
  });

  it("pays a crafted kind three more, the first time only", () => {
    const vine = (collection: KindId[]) =>
      garden({
        collection,
        goals: [...GOAL_IDS],
        plots: [{ id: "plot.01", plant: standing("lantern-bell", 4) }],
      });
    expect(done(vine([]), pour("plot.01")).state.purse.hearts).toBe(6);
    expect(done(vine(["lantern-bell"]), pour("plot.01")).state.purse.hearts).toBe(3);
  });

  it("pours on all the named plots or on none", () => {
    expect(refusal(yard, pour("plot.01", "plot.03"))).toEqual({ why: "no-plant" });
    expect(refusal({ ...yard, purse: purse(1, 0) }, pour("plot.01", "plot.02"))).toEqual({
      why: "dry",
    });
  });

  it("takes the plant nearest to blooming first when the can is short", () => {
    expect(thirstyPlots(yard)).toEqual(["plot.02", "plot.01"]);
    expect(thirstyPlots({ ...yard, purse: purse(1, 0) })).toEqual(["plot.02"]);
  });

  it("does the same in every season, apart from the bloom's season (FR-017)", () => {
    const results = SEASONS.map((season) => {
      const { seasons, ...rest } = done({ ...yard, season }, pour("plot.02")).state;
      expect(seasons).toEqual([season]);
      return { ...rest, season: null };
    });
    for (const result of results) expect(result).toEqual(results[0]);
  });
});

describe("the shop (R-08, R-16, R-35)", () => {
  it("opens with seven kinds, and a bloom adds the next colour and nothing else (FR-019)", () => {
    expect(forSale(fresh)).toHaveLength(7);
    const after = forSale(garden({ collection: ["marigold-french"] })).map((k) => k.id);
    expect(after.filter((id) => !forSale(fresh).some((k) => k.id === id))).toEqual([
      "marigold-african",
    ]);
  });

  it("sells a seed for exactly its price (FR-130)", () => {
    const buy: Action = { name: "seed", body: { kind: "marigold-french" } };
    expect(done(garden({ purse: purse(1, 6) }), buy).state).toMatchObject({
      purse: purse(1, 0),
      seeds: { "marigold-french": 1 },
    });
    expect(refusal(garden({ purse: purse(1, 5) }), buy)).toMatchObject({ why: "coins", price: 6 });
    expect(
      refusal(garden({ purse: purse(1, 99) }), { name: "seed", body: { kind: "iris-white" } }),
    ).toEqual({ why: "not-on-sale" });
  });

  it("opens twelve plots at the prices of R-16, and never a thirteenth (FR-132)", () => {
    let state = garden({ purse: purse(1, 865), goals: [...GOAL_IDS] });
    const prices: (number | undefined)[] = [];
    for (const id of PLOTS) {
      const next = nextPlot(state);
      expect(next?.id).toBe(id);
      prices.push(next?.price);
      state = done(state, { name: "plot", body: {} }).state;
    }
    expect(prices).toEqual([10, 15, 15, 20, 30, 45, 60, 80, 100, 130, 160, 200]);
    expect(state.purse.coins).toBe(0);
    expect(refusal(state, { name: "plot", body: {} })).toEqual({ why: "all-open" });
  });

  it("paints a roof for 60 coins, never the colour already on it (FR-133)", () => {
    const paint: Action = { name: "paint", body: { part: "house", color: "lantern" } };
    const rich = garden({ purse: purse(1, 120), recipes: ["lantern-bell"] });
    const { state } = done(rich, paint);
    expect(state.roofs).toEqual({ house: "lantern", garden: "teal" });
    expect(state.purse.coins).toBe(60);
    expect(refusal(state, paint)).toEqual({ why: "same-color" });
    expect(refusal({ ...rich, recipes: [] }, paint)).toEqual({ why: "not-on-sale" });
  });
});

describe("planting and gathering (R-07, R-17)", () => {
  const empty = [{ id: "plot.01", plant: null }] as const;

  it("plants every kind in any open plot, from the bag (FR-009, FR-010)", () => {
    for (const { id } of KINDS) {
      const { state } = done(garden({ plots: empty, seeds: { [id]: 1 } }), {
        name: "plant",
        body: { plot: "plot.01", kind: id, day: DAY, buy: false },
      });
      expect(state.plots[0]?.plant).toEqual(standing(id, 0, { stage: "seedling" }));
      expect(state.seeds).toEqual({});
    }
  });

  it("refuses a full plot, a closed plot, and no seed", () => {
    const plant = (plot: (typeof PLOTS)[number]): Action => ({
      name: "plant",
      body: { plot, kind: "marigold-french", day: DAY, buy: false },
    });
    const seeds = { "marigold-french": 1 };
    const full = [{ id: "plot.01", plant: standing("iris-violet", 0) }] as const;
    expect(refusal(garden({ plots: full, seeds }), plant("plot.01"))).toEqual({ why: "not-empty" });
    expect(refusal(garden({ plots: empty, seeds }), plant("plot.02"))).toEqual({ why: "no-plot" });
    expect(refusal(garden({ plots: empty }), plant("plot.01"))).toEqual({ why: "no-seed" });
  });

  it("gathers a bloom and not a bud, and replants from the bag or the shop (FR-140, FR-141)", () => {
    const gather = (replant: boolean): Action => ({
      name: "gather",
      body: { plot: "plot.01", day: DAY, replant },
    });
    const bloom = [{ id: "plot.01", plant: standing("marigold-french", 2) }] as const;
    const bud = [{ id: "plot.01", plant: standing("marigold-french", 1) }] as const;
    expect(refusal(garden({ plots: bud }), gather(false))).toEqual({ why: "growing" });
    expect(done(garden({ plots: bloom }), gather(false)).state).toMatchObject({
      plots: [{ id: "plot.01", plant: null }],
      flowers: { "marigold-french": 1 },
    });
    const seeded = garden({ plots: bloom, seeds: { "marigold-french": 1 }, purse: purse(1, 6) });
    expect(done(seeded, gather(true)).state.purse.coins).toBe(6);
    expect(done({ ...seeded, seeds: {} }, gather(true)).state.purse.coins).toBe(0);
    expect(refusal({ ...seeded, seeds: {}, purse: purse(1, 5) }, gather(true))).toMatchObject({
      why: "coins",
    });
  });
});

describe("crafting (R-09 to R-12)", () => {
  const craft = (a: KindId, b: KindId): Action => ({ name: "craft", body: { a, b } });
  const flowers = { "marigold-french": 1, "marigold-african": 1, "bluebell-english": 2 };

  it("takes two flowers and the price, and gives the seed and the recipe (FR-142)", () => {
    const { state, events } = done(
      garden({ flowers, purse: purse(1, 10) }),
      craft("bluebell-english", "marigold-french"),
    );
    expect(events).toEqual([{ type: "crafted", kind: "lantern-bell", first: true }]);
    expect(state).toMatchObject({ seeds: { "lantern-bell": 1 }, recipes: ["lantern-bell"] });
    expect(state.flowers).toEqual({ "marigold-african": 1, "bluebell-english": 1 });
    expect(state.purse.coins).toBe(0);
  });

  it("refuses one family, no recipe, border and crafted flowers, and what she lacks (FR-143)", () => {
    const rich = garden({
      flowers: { ...flowers, "sunflower-giant": 1, "perennial-lavender": 1, moonflower: 1 },
      purse: purse(1, 99),
    });
    for (const [a, b] of [
      ["marigold-french", "marigold-african"],
      ["marigold-french", "sunflower-giant"],
      ["marigold-french", "perennial-lavender"],
      ["marigold-french", "moonflower"],
    ] as const) {
      expect(refusal(rich, craft(a, b))).toEqual({ why: "no-mix" });
    }
    expect(refusal(rich, craft("marigold-french", "iris-violet"))).toEqual({ why: "no-flower" });
    expect(
      refusal({ ...rich, purse: purse(1, 9) }, craft("marigold-french", "bluebell-english")),
    ).toMatchObject({ why: "coins", price: 10 });
  });

  it("costs ten more for each recipe found, sixty at most, ten for a known one (FR-146)", () => {
    const crafted = KINDS.flatMap((k) => (k.crafted ? [k] : []));
    const recipes = OwnerState.unwrap().shape.recipes.parse(crafted.map((k) => k.id));
    const prices = crafted.map((k, n) => craftPrice(garden({ recipes: recipes.slice(0, n) }), k));
    expect(prices).toEqual([10, 20, 30, 40, 50, 60, 60, 60, 60, 60, 60, 60]);
    for (const k of crafted) expect(craftPrice(garden({ recipes }), k)).toBe(10);
  });

  it("gives each mixing family four partners and leaves border flowers out", () => {
    const firsts = forSale(fresh);
    const partners = firsts.map((a) => firsts.filter((b) => childOf(a.id, b.id) !== null).length);
    expect(firsts.map((k, i) => `${k.family} ${partners[i] ?? 0}`)).toEqual([
      "marigold 4",
      "bluebell 4",
      "foxglove 4",
      "perennial 0",
      "tomato 4",
      "iris 4",
      "sunflower 4",
    ]);
  });

  it("never picks her only flower of a kind he asked for, and picks a spare (FR-145)", () => {
    const recipe = childOf("marigold-french", "bluebell-english");
    if (recipe === null) throw new Error("no recipe");
    const wish = ["marigold-french", "bluebell-english", "iris-violet"] as const;
    expect(
      flowersFor(
        garden({ wish, flowers: { "marigold-french": 1, "bluebell-english": 1 } }),
        recipe,
      ),
    ).toEqual([null, null]);
    expect(flowersFor(garden({ wish, flowers }), recipe)).toEqual([
      "marigold-african",
      "bluebell-english",
    ]);
  });
});

describe("gifts, favours and the bouquet (R-33, R-34, R-36)", () => {
  it("gives each gift once, and the seed only after a bloom (FR-170)", () => {
    const gift = (which: "coins" | "seed"): Action => ({ name: "gift", body: { which } });
    const first = done(garden(), gift("coins")).state;
    expect(first.purse.coins).toBe(16);
    expect(refusal(first, gift("coins"))).toEqual({ why: "already-given" });
    expect(refusal(first, gift("seed"))).toEqual({ why: "no-bloom-yet" });
    const second = done({ ...first, collection: ["marigold-french"] }, gift("seed")).state;
    expect(second.seeds).toEqual({ "bluebell-english": 1 });
  });

  it("takes a favour's hearts and leaves a ticket (FR-154, FR-156)", () => {
    const favours = [{ id: "a", title: "First test favour", price: 7 }];
    const pick: Action = { name: "favour", body: { favour_id: "a", day: DAY } };
    const { state } = done(garden({ favours, purse: purse(0, 0, 8) }), pick);
    expect(state.purse.hearts).toBe(1);
    expect(state.tickets).toEqual([{ id: -1, favour_id: "a", picked_on: DAY, done: false }]);
    expect(refusal(garden({ favours, purse: purse(0, 0, 6) }), pick)).toEqual({
      why: "hearts",
      price: 7,
    });
    const marked = done(state, { name: "happened", body: { id: -1, done: true } }).state;
    expect(marked.tickets[0]?.done).toBe(true);
    expect(marked.purse).toEqual(state.purse);
  });

  it("gives the bouquet only with all three flowers (FR-159)", () => {
    const wish = ["marigold-french", "bluebell-english", "iris-violet"] as const;
    const give: Action = { name: "bouquet", body: { day: DAY } };
    const two = { "marigold-french": 2, "bluebell-english": 1 };
    expect(refusal(garden(), give)).toEqual({ why: "no-wish" });
    expect(refusal(garden({ wish, flowers: two }), give)).toEqual({ why: "bouquet-missing" });
    const { state } = done(garden({ wish, flowers: { ...two, "iris-violet": 1 } }), give);
    expect(state).toMatchObject({ wish: null, vase: wish, purse: { hearts: 4 } });
    expect(state.flowers).toEqual({ "marigold-french": 1 });
  });
});

describe("the goals (R-32, FR-151)", () => {
  it("are sixteen, 164 hearts in all", () => {
    expect(GOAL_IDS).toHaveLength(16);
    expect(GOAL_IDS.reduce((sum, id) => sum + GOALS[id].hearts, 0)).toBe(164);
  });

  it("pay once, and stay found when the garden changes", () => {
    const five = PLOTS.slice(0, 5).map((id, i) => ({
      id,
      plant: standing("marigold-french", i === 0 ? 1 : 2),
    }));
    const seen = garden({ plots: five, collection: ["marigold-french"], goals: [] });
    const { state } = done(seen, pour("plot.01"));
    expect(state.goals).toContain("full-yard");
    const after = done(state, {
      name: "gather",
      body: { plot: "plot.01", day: DAY, replant: false },
    });
    expect(after.state.goals).toContain("full-yard");
    expect(after.events.filter((e) => e.type === "goal")).toEqual([]);
  });

  it("name what is still to come (FR-152)", () => {
    const state = garden({ collection: ["marigold-french", "marigold-african"] });
    expect(goalProgress(state, "all-marigold")).toEqual({
      have: 2,
      of: 3,
      left: ["Signet marigold"],
    });
  });
});

describe("a simulated year (R-34, FR-135, FR-158)", () => {
  const player = new Player(garden());
  for (let day = 0; day < 365; day++) {
    player.day(3);
    // Every state along the way is one the contract accepts: no balance below zero.
    OwnerState.parse({ ...player.state, tickets: [] });
    player.sleep();
  }

  it("finds every goal and never runs out of bouquets", () => {
    expect(KINDS.filter((k) => !player.state.collection.includes(k.id))).toEqual([]);
    expect([...player.state.goals].sort()).toEqual([...GOAL_IDS].sort());
    expect(player.state.recipes).toHaveLength(12);
    expect(player.bouquets).toBeGreaterThan(10);
  });

  it("never asks twice running for the same three, nor for one family with others to spare", () => {
    for (const { wish, last, known } of player.wishes) {
      expect(new Set(wish).size).toBe(3);
      expect([...wish].sort()).not.toEqual([...last].sort());
      const families = wish.flatMap((id) => familyOf(id) ?? []);
      const toSpare = new Set(known.flatMap((id) => familyOf(id) ?? [])).size;
      expect(new Set(families).size).toBe(Math.min(families.length, toSpare));
    }
  });

  it("puts a crafted flower in every third bouquet", () => {
    const collection = KINDS.map((k) => k.id);
    const crafted = [0, 1, 2, 3, 4, 5].map(
      (n) => wishFor(collection, n, [])?.filter((id) => kindOf(id).crafted).length,
    );
    expect(crafted).toEqual([0, 0, 1, 0, 0, 1]);
  });

  it("asks for nothing before a crafted bloom and three shop kinds", () => {
    const three = ["marigold-french", "bluebell-english", "iris-violet"] as const;
    expect(wishFor(three, 0, [])).toBeNull();
    expect(wishFor(["marigold-french", "lantern-bell"], 0, [])).toBeNull();
    expect(wishFor([...three, "lantern-bell"], 0, [])).toHaveLength(3);
  });
});
