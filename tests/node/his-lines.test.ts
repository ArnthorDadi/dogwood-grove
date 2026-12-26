import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { saying, whyNot } from "../../src/client/copy";
import { createGuide, GUIDE_KEY } from "../../src/client/guide";
import {
  ANSWERS,
  answerTo,
  lessonFor,
  lineFor,
  MORNINGS,
  NEW_MEMORY,
  passedBy,
} from "../../src/client/his-lines";
import type { KindId } from "../../src/shared/definitions/kinds";
import { PLOTS } from "../../src/shared/definitions/plots";
import { apply, thirstyPlots, turnTo } from "../../src/shared/economy";
import { addDays } from "../../src/shared/garden";
import type { Action, GameEvent, OwnerState } from "../../src/shared/schema";
import { gardenBody, openStore } from "./client-fixture";

const design = readFileSync(
  join(import.meta.dirname, "../../research/design/source/design-source.md"),
  "utf8",
);
const table = design.slice(design.indexOf("### 7.5"), design.indexOf("### 7.6"));
/** The bodies of the table's strings; the plant names in them are examples. */
const inTable = (text: string) => table.includes(`\`${text}\``);

const must = (state: OwnerState, action: Action) => {
  const outcome = apply(state, action);
  if (!outcome.ok) throw new Error(`${action.name}: ${outcome.refusal.why}`);
  return outcome;
};

describe("following his arrow from an empty garden (FR-170, FR-171)", () => {
  it("reaches the first craft, with every line in design §7.5 and eight words at most", () => {
    let state = gardenBody();
    let memory = NEW_MEMORY;
    const lines = new Set<string>();
    const act = (action: Action) => {
      state = must(state, action).state;
    };
    const cheapest = "marigold-french";
    for (let steps = 0; state.recipes.length === 0; steps++) {
      expect(steps, [...lines].at(-1)).toBeLessThan(200);
      const lesson = lessonFor(state, memory);
      if (lesson !== null) lines.add(lesson.say);
      const { day } = state;
      if (lesson === null || lesson.at === "nothing") {
        state = turnTo(state, addDays(day, 1));
        memory = passedBy(memory, state.day);
      } else if (lesson.at === "him") {
        if (lesson.gift) act({ name: "gift", body: { which: lesson.gift } });
        else {
          act({ name: "tell", body: { habit_id: "core.read", day } });
          act({ name: "tell", body: { habit_id: "core.cook", day } });
          act({ name: "tell", body: { habit_id: "core.paint", day } });
        }
      } else if (lesson.at === "favours") {
        memory = { ...memory, seen: [...memory.seen, "favours"] };
      } else if (lesson.at === "craft") {
        const kinds = Object.keys(state.flowers);
        expect(kinds).toEqual(expect.arrayContaining([cheapest, "bluebell-english"]));
        act({ name: "craft", body: { a: cheapest, b: "bluebell-english" } });
      } else if (lesson.at === "plot") {
        const plot = state.plots[lesson.index];
        if (plot === undefined) act({ name: "plot", body: {} });
        else if (plot.plant === null) {
          const mine = state.seeds["bluebell-english"] !== undefined;
          const kind = mine ? "bluebell-english" : cheapest;
          act({ name: "plant", body: { plot: plot.id, kind, day, buy: !mine } });
        } else if (plot.plant.stage === "bloom")
          act({ name: "gather", body: { plot: plot.id, day, replant: false } });
        else act({ name: "water", body: { plots: [plot.id], day } });
      }
      // What she would do anyway once he has gone quiet for the day.
      if (lesson === null) {
        const plots = thirstyPlots(state);
        if (plots.length > 0) act({ name: "water", body: { plots, day: state.day } });
        else if (state.purse.water === 0)
          act({ name: "tell", body: { habit_id: "core.read", day: state.day } });
        for (const { id, plant } of state.plots)
          if (plant?.stage === "bloom" && state.gifts.seed)
            act({ name: "gather", body: { plot: id, day: state.day, replant: false } });
      }
    }
    expect(lines.size).toBeGreaterThan(8);
    for (const say of lines) {
      expect(say.split(/\s+/).length, say).toBeLessThanOrEqual(8);
      if (!say.startsWith("Try mixing")) expect(inTable(say), say).toBe(true);
    }
    expect(lessonFor(state, memory)).toBeNull();
  });

  const plots = (...kinds: readonly (KindId | null)[]) =>
    kinds.map((kind, i) => ({
      id: PLOTS[i] ?? "plot.01",
      plant:
        kind === null ? null : { kind, water: 9, watered_today: false, stage: "bloom" as const },
    }));
  const later = (over: Partial<OwnerState>) =>
    lessonFor(
      gardenBody({
        gifts: { coins: true, seed: true },
        collection: ["marigold-french"],
        purse: { water: 9, coins: 200, hearts: 0 },
        ...over,
      }),
      { ...NEW_MEMORY, seen: ["favours"] },
    );

  it("points at a bloom that would mix, before it talks about another plot", () => {
    const two = later({ plots: plots("marigold-french", "bluebell-english") });
    expect(two).toMatchObject({ say: "Gather that flower. We can mix it.", at: "plot", index: 0 });
    // The marigold is in the bag, so the bluebell is the one to gather now.
    const one = later({
      plots: plots(null, "bluebell-english"),
      flowers: { "marigold-french": 1 },
    });
    expect(one).toMatchObject({ say: "Gather that flower. We can mix it.", index: 1 });
  });

  it("offers another plot only when none stands empty", () => {
    expect(later({ plots: plots("marigold-french") })?.say).toContain("another plot");
    expect(later({ plots: plots("marigold-french", null, null) })).toMatchObject({
      say: "Now a seed. Tap the soil.",
      index: 1,
    });
  });

  it("goes quiet when she skips his tips, and brings a passed lesson back after three days", () => {
    const state = gardenBody();
    expect(lessonFor(state, { ...NEW_MEMORY, skipped: true })).toBeNull();
    const seen = { ...NEW_MEMORY, showing: { topic: "plot", day: "2026-12-20" } } as const;
    expect(passedBy(seen, "2026-12-20")).toBe(seen);
    expect(passedBy(seen, "2026-12-21")).toMatchObject({
      showing: null,
      passed: { plot: "2026-12-20" },
    });
  });
});

describe("what he says (FR-120 – FR-122)", () => {
  it("has every greeting and answer in design §7.5, in eight words or fewer", () => {
    for (const line of [...MORNINGS, ...ANSWERS, "Tell me everything.", "No problem, forgotten."]) {
      expect(inTable(line), line).toBe(true);
      expect(line.split(/\s+/).length, line).toBeLessThanOrEqual(8);
    }
  });

  it("asks once for a bouquet, then says when it is ready, every third morning", () => {
    const skipped = { ...NEW_MEMORY, skipped: true };
    const wish: OwnerState["wish"] = ["marigold-french", "bluebell-english", "tomato-cherry"];
    const asking = gardenBody({ wish });
    const asked = lineFor(asking, skipped);
    expect(asked.text).toBe("Morning. I'd love a bouquet. See Goals.");
    expect(MORNINGS).toContain(lineFor(asking, asked.memory).text);

    const flowers = Object.fromEntries(wish.map((kind) => [kind, 1]));
    const ready = lineFor({ ...asking, flowers }, asked.memory);
    expect(ready.text).toBe("Morning. Are those flowers for me?");
    const on = (days: number) =>
      lineFor({ ...asking, flowers, day: addDays(asking.day, days) }, ready.memory).text;
    expect(MORNINGS).toContain(on(1));
    expect(on(3)).toBe("Morning. Are those flowers for me?");
  });

  it("gives a habit the same answer when it is told again that day, and another later", () => {
    const first = answerTo("core.read", "2026-12-22", NEW_MEMORY);
    const again = answerTo("core.read", "2026-12-22", first.memory);
    expect(again.text).toBe(first.text);
    expect(answerTo("core.read", "2026-12-23", again.memory).text).not.toBe(first.text);
  });

  it("keeps his memory on this device, one line a day, and holds it while water falls", async () => {
    const { store, writes } = await openStore();
    const kept = new Map<string, string>();
    const storage = {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => void kept.set(key, value),
    };
    const guide = createGuide(store, storage);
    const { line, lesson } = guide.getSnapshot();
    expect(lesson?.say).toBe("Come here. I have something for you.");
    expect(createGuide(store, storage).getSnapshot().line).toBe(line);
    expect([...kept.keys()]).toEqual([GUIDE_KEY]);

    guide.hold();
    store.act(() => ({ name: "gift", body: { which: "coins" } }));
    expect(guide.getSnapshot().lesson).toMatchObject({ gift: "coins" });
    guide.release();
    expect(guide.getSnapshot().lesson?.say).toBe("Open our first plot with those coins.");
    expect(JSON.stringify(writes)).not.toContain("line");
  });

  it("starts afresh from a memory it cannot read", async () => {
    const { store } = await openStore();
    const guide = createGuide(store, { getItem: () => "{nonsense", setItem: () => undefined });
    expect(guide.getSnapshot().guiding).toBe(true);
  });
});

describe("one message for what an action changed (FR-177, design §7.5)", () => {
  const bloom = (kind: "marigold-french" | "lantern-bell", hearts: number, first = false) =>
    ({ type: "bloomed", plot: "plot.01", kind, hearts, first }) satisfies GameEvent;
  const watered = { type: "watered", plot: "plot.01", kind: "marigold-french" } as const;

  it.each([
    [[watered], ""],
    [[watered, bloom("marigold-french", 1)], "French marigold is in bloom. 1 heart for you."],
    [
      [watered, bloom("lantern-bell", 6, true)],
      "Lantern bell is in bloom for the first time. 6 hearts for you.",
    ],
    [
      [
        watered,
        watered,
        watered,
        watered,
        watered,
        bloom("marigold-french", 1),
        bloom("lantern-bell", 2),
      ],
      "5 plants watered. 2 are in bloom: 3 hearts for you.",
    ],
    [[{ type: "plot", plot: "plot.01" }], "A new plot is open."],
    [[{ type: "painted", part: "house", color: "lantern" }], "House roof in honey."],
    [[{ type: "bouquet", hearts: 4 }], "He put them on his table. 4 hearts for you."],
    [[{ type: "goal", id: "first-bloom", hearts: 3 }], "First flower: 3 hearts."],
  ] satisfies [GameEvent[], string][])("%j", (events, text) => {
    expect(saying(events, gardenBody())).toBe(text);
    if (text !== "") expect(inTable(text), text).toBe(true);
  });

  it("states a refusal as a fact, in the approved words", () => {
    const lines = [
      whyNot({ why: "coins", what: "plot", price: 15 }),
      whyNot({ why: "coins", what: "seed", price: 15 }),
      whyNot({ why: "coins", what: "craft", price: 20 }),
      whyNot({ why: "coins", what: "paint", price: 60 }),
      whyNot({ why: "wet" }),
      whyNot({ why: "dry" }),
      whyNot({ why: "in-bloom" }),
      whyNot({ why: "same-color" }),
      whyNot({ why: "spent" }),
      whyNot({ why: "no-mix" }),
      whyNot({ why: "bouquet-missing" }),
    ];
    for (const line of lines) expect(inTable(line), line).toBe(true);
  });
});
