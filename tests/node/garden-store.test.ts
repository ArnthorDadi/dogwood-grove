import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Fetch } from "../../src/client/api";
import { createGuide } from "../../src/client/guide";
import { createJuice } from "../../src/client/juice";
import {
  type Act,
  createOwnerStore,
  OWNER_TOKEN_KEY,
  type OwnerStore,
  type Screen,
} from "../../src/client/owner-store";
import { GardenScreen } from "../../src/client/screens/GardenScreen";
import { plotLabel } from "../../src/client/screens/plot-label";
import { createSound } from "../../src/client/sound";
import { turnTo } from "../../src/shared/economy";
import type { Action, OwnerState } from "../../src/shared/schema";
import {
  bodyOf,
  DAY_MS,
  gardenBody,
  jsonRes,
  MORNING,
  openStore,
  shown,
  TOKEN,
} from "./client-fixture";

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type IsReadonlyArray<T> = T extends unknown[] ? false : T extends readonly unknown[] ? true : false;
type IsReadonlyKey<T, K extends keyof T> = Equal<Pick<T, K>, Readonly<Pick<T, K>>>;

const tell =
  (habit_id: "core.read" | "core.cook") =>
  ({ day }: OwnerState): Action => ({ name: "tell", body: { habit_id, day } });
const untell = ({ day }: OwnerState): Action => ({
  name: "untell",
  body: { habit_id: "core.read", day },
});
const buy = (): Action => ({ name: "seed", body: { kind: "marigold-french" } });

const recorded = async (act: Act) => {
  if (!act.ok) throw new Error(`refused: ${act.refusal?.why}`);
  return act.written;
};
const garden = (store: OwnerStore) => shown(store.getSnapshot()).garden;
const lost = () => Promise.reject(new TypeError("Failed to fetch"));

const noStorage = { getItem: () => null, setItem: () => undefined };
const markup = (store: OwnerStore, online = true) => {
  const sound = createSound(noStorage);
  return renderToStaticMarkup(
    createElement(GardenScreen, {
      screen: shown(store.getSnapshot()),
      online,
      store,
      sound,
      guide: createGuide(store, noStorage),
      juice: createJuice(sound.play),
    }),
  ).replaceAll("&#x27;", "'");
};

describe("a tap shows at once, before any answer (FR-020, FR-021, FR-022)", () => {
  it("pays the liter and the coins while the write is still in flight", async () => {
    const { store, writes } = await openStore({}, () => new Promise(() => {}));
    const act = store.act(tell("core.read"));
    expect(act).toMatchObject({ ok: true, events: [{ type: "told", habit_id: "core.read" }] });
    expect(garden(store)).toMatchObject({ today: ["core.read"], purse: { water: 2, coins: 5 } });
    expect(writes).toHaveLength(1);
  });

  it("sends the subject and the day of the tap, never an amount (§8.4, FR-037, FR-136)", async () => {
    const { store, writes } = await openStore();
    await recorded(store.act(tell("core.read")));
    expect(writes[0]).toMatchObject({ path: "/api/checkin", init: { method: "POST" } });
    expect(bodyOf(writes[0]?.init)).toEqual({
      habit_id: "core.read",
      day: "2026-12-22",
    });
    expect(writes[0]?.init.headers).toMatchObject({ authorization: `Bearer ${TOKEN}` });
  });

  it("sends nothing for a tap the rules refuse, and says why", async () => {
    const { store, writes } = await openStore();
    const before = store.getSnapshot();
    expect(store.act(buy)).toEqual({
      ok: false,
      refusal: { why: "coins", what: "seed", price: 6 },
    });
    expect(store.getSnapshot()).toBe(before);
    expect(writes).toHaveLength(0);
  });

  it("sends her taps one at a time, in the order she made them", async () => {
    const answers: (() => void)[] = [];
    const { store, writes } = await openStore(
      {},
      (reply) => new Promise((resolve) => answers.push(() => resolve(reply()))),
    );
    const first = store.act(tell("core.read"));
    const second = store.act(untell);
    expect(garden(store).today).toEqual([]);
    expect(writes).toHaveLength(1);
    answers[0]?.();
    await recorded(first);
    // The first answer does not undo what the second tap already shows.
    expect(garden(store).today).toEqual([]);
    await Promise.resolve();
    expect(writes.map(({ init }) => init.method)).toEqual(["POST", "DELETE"]);
    answers[1]?.();
    await recorded(second);
    expect(garden(store)).toEqual(gardenBody());
  });
});

describe("a failed write is taken back (G8, FR-025, FR-026, FR-126)", () => {
  it.each([
    ["a 500", () => Promise.resolve(jsonRes({ error: { code: "internal_error" } }, 500))],
    ["no connection", lost],
    ["an answer that is not one", () => Promise.resolve(jsonRes({ ok: true }))],
  ])("after %s: the garden before the tap, the banner, nothing pending", async (_name, fail) => {
    const { store, storage } = await openStore({}, fail);
    const before = garden(store);
    expect(await recorded(store.act(tell("core.read")))).toBeNull();
    expect(shown(store.getSnapshot())).toMatchObject({
      garden: before,
      pending: [],
      writeFailed: true,
    });
    expect([...storage.keys()]).toEqual([OWNER_TOKEN_KEY]); // no outbox anywhere
    const html = markup(store);
    expect(html).toContain("The garden couldn't be updated just now.");
    expect(html).toContain("Try again");
    expect(html).toContain('role="alert"');
  });

  it("takes back every tap that came after it too, and sends none of them", async () => {
    let fail = () => {};
    const { store, writes } = await openStore(
      { purse: { water: 0, coins: 1, hearts: 0 } },
      () => new Promise((_, reject) => (fail = () => reject(new TypeError("lost")))),
    );
    const first = store.act(tell("core.read"));
    const second = store.act(buy); // paid for with the first one's coins
    fail();
    expect(await Promise.all([recorded(first), recorded(second)])).toEqual([null, null]);
    expect(garden(store)).toMatchObject({ today: [], seeds: {}, purse: { coins: 1 } });
    expect(writes).toHaveLength(1);
  });

  it("shows the newer garden after a conflict with another page of hers", async () => {
    const { store, server } = await openStore({}, () => Promise.resolve(jsonRes({}, 409)));
    server.state = gardenBody({ today: ["core.cook"], purse: { water: 2, coins: 5, hearts: 0 } });
    await recorded(store.act(tell("core.read")));
    expect(garden(store).today).toEqual(["core.cook"]);
  });

  it("does the same taps again on Try again", async () => {
    let failing = true;
    const { store, writes } = await openStore({}, (reply) =>
      failing ? lost() : Promise.resolve(reply()),
    );
    await recorded(store.act(tell("core.read")));
    failing = false;
    const acts = await store.retry();
    await Promise.all(acts.map(recorded));
    expect(writes).toHaveLength(2);
    expect(shown(store.getSnapshot())).toMatchObject({
      writeFailed: false,
      garden: { today: ["core.read"], purse: { coins: 5 } },
    });
  });

  it("does them again after midnight too: a new date is no sign it was recorded", async () => {
    let failing = true;
    const { store, server, clock, writes } = await openStore(
      { purse: { water: 1, coins: 12, hearts: 0 } },
      (reply) => (failing ? lost() : Promise.resolve(reply())),
    );
    await recorded(store.act(buy));
    failing = false;
    clock.now += DAY_MS;
    server.state = turnTo(server.state, "2026-12-23");
    await Promise.all((await store.retry()).map(recorded));
    expect(writes).toHaveLength(2);
    expect(garden(store)).toMatchObject({ day: "2026-12-23", purse: { coins: 6 } });
  });

  it("still does the taps that were never sent when the first answer was lost", async () => {
    let failing = true;
    const { store, writes } = await openStore({}, (reply) => {
      const res = reply();
      return failing ? lost() : Promise.resolve(res);
    });
    const acts = [store.act(tell("core.read")), store.act(tell("core.cook"))];
    await Promise.all(acts.map(recorded));
    failing = false;
    await Promise.all((await store.retry()).map(recorded));
    expect(writes).toHaveLength(2);
    expect(garden(store)).toMatchObject({
      today: ["core.read", "core.cook"],
      purse: { coins: 10 },
    });
  });

  it("says what was in the way, with no Try again, when another page spent it (§8.3)", async () => {
    const { store, server } = await openStore({ purse: { water: 0, coins: 6, hearts: 0 } }, () =>
      Promise.resolve(jsonRes({}, 409)),
    );
    server.state = { ...server.state, purse: { water: 0, coins: 0, hearts: 0 } };
    await recorded(store.act(buy));
    expect(shown(store.getSnapshot())).toMatchObject({
      writeFailed: false,
      inTheWay: { why: "coins", what: "seed", price: 6 },
      garden: { purse: { coins: 0 } },
    });
  });

  it("does not do it twice when only the answer was lost", async () => {
    let failing = true;
    const { store, writes } = await openStore(
      { purse: { water: 1, coins: 12, hearts: 0 } },
      (reply) => {
        const res = reply(); // the server did write it
        return failing ? lost() : Promise.resolve(res);
      },
    );
    await recorded(store.act(buy));
    failing = false;
    expect(await store.retry()).toEqual([]);
    expect(writes).toHaveLength(1);
    expect(garden(store)).toMatchObject({
      seeds: { "marigold-french": 1 },
      purse: { coins: 6 },
    });
    expect(shown(store.getSnapshot()).writeFailed).toBe(false);
  });
});

describe("the date moves on while the page is open (FR-037, FR-128)", () => {
  it("sends the new day when the next tap comes after midnight", async () => {
    const { store, writes, clock } = await openStore();
    await recorded(store.act(tell("core.read")));
    clock.now = Date.UTC(2026, 11, 23, 0, 2);
    await recorded(store.act(tell("core.read")));
    expect(bodyOf(writes[1]?.init)).toMatchObject({ day: "2026-12-23" });
    expect(garden(store)).toMatchObject({ day: "2026-12-23", purse: { coins: 10 } });
  });

  it("dries the soil when she comes back, with no request", async () => {
    const { store, writes, clock, comeBack } = await openStore({
      today: ["core.read"],
      plots: [
        {
          id: "plot.01",
          plant: { kind: "marigold-french", water: 1, watered_today: true, stage: "bud" },
        },
      ],
    });
    expect(markup(store)).toContain("Watered today.");
    clock.now += DAY_MS;
    comeBack();
    expect(garden(store)).toMatchObject({ day: "2026-12-23", today: [] });
    expect(markup(store)).toContain("Thirsty.");
    expect(writes).toHaveLength(0);
  });

  it("never goes back a day for a device whose clock is behind", async () => {
    const { store, clock, comeBack } = await openStore();
    clock.now -= 2 * DAY_MS;
    comeBack();
    expect(garden(store).day).toBe("2026-12-22");
  });
});

describe("the token on a tap", () => {
  it("still writes when storage refused the token at setup", async () => {
    let authorization: unknown;
    const fetch: Fetch = (url, init) => {
      if (url === "/api/setup")
        return Promise.resolve(jsonRes(init.method === "POST" ? { ok: true } : { kdf: null }));
      if (url === "/api/habits") return Promise.resolve(jsonRes(gardenBody()));
      authorization = new Headers(init.headers).get("authorization");
      return lost();
    };
    const store = createOwnerStore({
      fetch,
      storage: {
        getItem: () => null,
        setItem: () => {
          throw new Error("QuotaExceededError");
        },
      },
      derive: () => Promise.resolve("d".repeat(43)),
      now: () => MORNING,
    });
    await store.boot(); // no garden yet: the setup screen
    await store.createGarden("a sentence of twenty letters", "Atlantic/Reykjavik");
    await recorded(store.act(tell("core.read")));
    expect(authorization).toBe(`Bearer ${"d".repeat(43)}`);
  });

  it("goes back to the way in when the server refuses the token (FRD §8.3)", async () => {
    const fetch: Fetch = (url) => {
      if (url === "/api/habits") return Promise.resolve(jsonRes(gardenBody()));
      if (url === "/api/checkin") return Promise.resolve(jsonRes({}, 401));
      return Promise.resolve(
        jsonRes({
          kdf: "argon2id",
          kdf_salt: "AAECAwQFBgcICQoLDA0ODw==",
          kdf_iterations: 3,
          kdf_memory_cost: 65536,
          kdf_parallelism: 1,
        }),
      );
    };
    const store = createOwnerStore({
      fetch,
      storage: { getItem: () => TOKEN, setItem: () => {} },
      now: () => MORNING,
    });
    await store.boot();
    await recorded(store.act(tell("core.read")));
    expect(store.getSnapshot()).toMatchObject({ name: "recovery", status: "idle" });
  });
});

describe("the garden screen (design §6.2, §7.1, §7.5; NFR-024)", () => {
  it("names a plot by its plant, its stage, its liters and today", () => {
    const plant = { kind: "marigold-french", water: 1, watered_today: true, stage: "bud" } as const;
    expect(plotLabel(plant)).toBe("French marigold, bud. 1 of 2 liters. Watered today.");
    expect(plotLabel({ ...plant, watered_today: false })).toBe(
      "French marigold, bud. 1 of 2 liters. Thirsty.",
    );
    expect(plotLabel({ ...plant, water: 2, stage: "bloom" })).toBe(
      "French marigold, in bloom. Ready to gather.",
    );
    expect(plotLabel(null)).toBe("Empty plot. Plant here.");
  });

  it("draws a new garden: one sign, no soil, his first line, the purse and the bar", async () => {
    const { store } = await openStore();
    const html = markup(store);
    expect(html).toContain('aria-label="Open a new plot, 10 coins."');
    expect(html.match(/class="plot"/g)).toHaveLength(1);
    expect(html).toContain(
      'aria-label="Him: Come here. I have something for you. Tell him about your day."',
    );
    for (const text of ["1 liter of water", "0 coins", "0 hearts"]) expect(html).toContain(text);
    for (const name of ["Shop", "Craft", "Bag", "Goals", "Favours"]) expect(html).toContain(name);
    expect(html).not.toContain("Water all");
  });

  it("disables what writes when offline, and says so quietly (FR-124)", async () => {
    const { store } = await openStore();
    const html = markup(store, false);
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain("You're offline. The garden can't be updated right now.");
  });

  it("keeps the snapshot readonly at every level (NFR-014)", () => {
    // Checked by tsc: each line fails to compile if that level is writable.
    type GardenShown = Extract<Screen, { name: "garden" }>;
    type Garden = GardenShown["garden"];
    const checks: [
      IsReadonlyArray<Garden["plots"]>,
      IsReadonlyArray<Garden["today"]>,
      IsReadonlyArray<GardenShown["pending"]>,
      IsReadonlyKey<Garden["purse"], "coins">,
      IsReadonlyKey<Garden["plots"][number], "plant">,
      IsReadonlyKey<Garden, "day">,
      IsReadonlyKey<GardenShown, "writeFailed">,
    ] = [true, true, true, true, true, true, true];
    expect(checks.every(Boolean)).toBe(true);
  });
});
