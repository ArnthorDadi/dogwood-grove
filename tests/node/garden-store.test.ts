import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Fetch } from "../../src/client/api";
import { createOwnerStore, OWNER_TOKEN_KEY, type Screen } from "../../src/client/owner-store";
import { GardenScreen } from "../../src/client/screens/GardenScreen";
import { plotLabel } from "../../src/client/screens/plot-label";
import type { CheckinResponse } from "../../src/shared/schema";
import { habitsBody } from "./habits-fixture";

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type IsReadonlyArray<T> = T extends unknown[] ? false : T extends readonly unknown[] ? true : false;
type IsReadonlyKey<T, K extends keyof T> = Equal<Pick<T, K>, Readonly<Pick<T, K>>>;

const TOKEN = "t".repeat(43);
// 10:00 on 22 December 2026 in Reykjavik (UTC+0).
const NOON = Date.UTC(2026, 11, 22, 10);

const jsonRes = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

const seedling: CheckinResponse = {
  ok: true,
  plant: {
    id: 1,
    plot_id: "plot.01",
    family: "foxglove",
    variety: "purple",
    stage: "seedling",
    growth: 1,
    matured_on: null,
    in_flower: false,
  },
  window: 1,
  crosses: [],
};

/** A store opened on an empty garden, with the check-in answered by `checkin`. */
async function openStore(
  checkin: (init: RequestInit) => Promise<Response>,
  clock = { now: NOON },
  extra: { onReturn?: (callback: () => void) => void } = {},
) {
  const posts: RequestInit[] = [];
  const fetch: Fetch = (url, init) => {
    if (url === "/api/habits") return Promise.resolve(jsonRes(habitsBody()));
    if (url === "/api/checkin") {
      posts.push(init);
      return checkin(init);
    }
    return Promise.reject(new TypeError("network down"));
  };
  const storage = new Map([[OWNER_TOKEN_KEY, TOKEN]]);
  const store = createOwnerStore({
    fetch,
    storage: { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => void storage.set(k, v) },
    now: () => clock.now,
    ...extra,
  });
  await store.boot();
  return { store, posts, storage };
}

const garden = (screen: Screen) => {
  if (screen.name !== "garden") throw new Error(`expected the garden, got ${screen.name}`);
  return screen;
};
const read = (screen: Screen) =>
  garden(screen).garden.habits.find((h) => h.habit_id === "core.read");

const markup = (screen: Screen, online = true) =>
  renderToStaticMarkup(
    createElement(GardenScreen, {
      screen: garden(screen),
      online,
      onTap: () => Promise.resolve(true),
    }),
  ).replaceAll("&#x27;", "'");

describe("the tap shows at once, before any answer (FR-020, FR-021, FR-022)", () => {
  it("plants a seedling and marks today while the write is still in flight", async () => {
    const { store, posts } = await openStore(() => new Promise(() => {}));
    void store.recordHabit("core.read");
    const shown = garden(store.getSnapshot());
    expect(read(shown)?.plants).toEqual([
      expect.objectContaining({ family: "foxglove", variety: "purple", growth: 1 }),
    ]);
    expect(read(shown)?.marks.at(-1)).toBe(true);
    expect(shown.pending).toEqual(["core.read"]);
    expect(shown.motion).toMatchObject({ habitId: "core.read", kind: "sprout" });
    expect(posts).toHaveLength(1);
  });

  it("sends only the habit and the day of the tap, in the garden's timezone (§8.4, FR-037)", async () => {
    const { store, posts } = await openStore(() => Promise.resolve(jsonRes(seedling)));
    await store.recordHabit("core.read");
    expect(JSON.parse(posts[0]?.body as string)).toEqual({
      habit_id: "core.read",
      day: "2026-12-22",
    });
    expect((posts[0]?.headers as Record<string, string>)["authorization"]).toBe(`Bearer ${TOKEN}`);
  });

  it("takes the server's plant and window once it answers, and a second tap sends nothing", async () => {
    const { store, posts } = await openStore(() =>
      Promise.resolve(jsonRes({ ...seedling, plant: { ...seedling.plant, variety: "white" } })),
    );
    await store.recordHabit("core.read");
    const after = garden(store.getSnapshot());
    expect(read(after)?.plants.at(-1)?.variety).toBe("white");
    expect(after.pending).toEqual([]);

    await store.recordHabit("core.read");
    expect(posts).toHaveLength(1); // FR-023, FR-027: a no-op, no second request
    expect(store.getSnapshot()).toBe(after);
  });
});

describe("a failed write rolls back (G8, FR-025, FR-026, FR-126)", () => {
  const grown = (growth: number) => jsonRes({ ...seedling, plant: { ...seedling.plant, growth } });

  it.each([
    ["a 500", () => Promise.resolve(jsonRes({ error: { code: "internal_error" } }, 500))],
    ["no connection", () => Promise.reject(new TypeError("Failed to fetch"))],
    ["an answer that is not a check-in", () => Promise.resolve(jsonRes({ ok: true }))],
  ])("after %s: the snapshot before the tap, the banner, nothing pending", async (_name, fail) => {
    const { store, storage } = await openStore(fail);
    const before = garden(store.getSnapshot());
    await store.recordHabit("core.read");
    const after = garden(store.getSnapshot());

    expect(after.garden).toEqual(before.garden);
    expect(after.pending).toEqual([]);
    expect(after.writeFailed).toBe("core.read");
    expect([...storage.keys()]).toEqual([OWNER_TOKEN_KEY]); // no outbox anywhere

    const html = markup(after);
    expect(html).toContain("The garden couldn't be updated just now.");
    expect(html).toContain("Try again");
    expect(html).toContain('role="alert"');
  });

  it("rolls a grown plant back to its earlier stage, and fades the grown one out", async () => {
    let answer = () => Promise.resolve(grown(1));
    const clock = { now: NOON };
    let comeBack = () => {};
    const { store } = await openStore(() => answer(), clock, {
      onReturn: (callback) => {
        comeBack = callback;
      },
    });
    await store.recordHabit("core.read");
    clock.now += 86_400_000;
    answer = () => Promise.resolve(grown(2));
    await store.recordHabit("core.read");

    // A day of growth inside one stage draws nothing new, so nothing fades.
    clock.now += 86_400_000; // she comes back the third day
    comeBack();
    answer = () => Promise.reject(new TypeError("Failed to fetch"));
    const before = garden(store.getSnapshot()).garden;
    await store.recordHabit("core.read"); // growth 3 would be a sprout
    const after = garden(store.getSnapshot());
    expect(after.garden).toEqual(before);
    expect(after.motion).toMatchObject({ kind: "rollback", leaving: { growth: 3 } });
    expect(markup(store.getSnapshot())).toContain("plot__plant--leaving");
  });

  it("keeps the old stage to fade out when a plant moves up one (design §8.2)", async () => {
    let growth = 1;
    const clock = { now: NOON };
    const { store } = await openStore(() => Promise.resolve(grown(growth)), clock);
    for (; growth <= 3; growth++) {
      await store.recordHabit("core.read");
      clock.now += 86_400_000;
    }
    expect(garden(store.getSnapshot()).motion).toMatchObject({
      kind: "unfurl",
      leaving: { growth: 2 },
    });
    expect(markup(store.getSnapshot())).not.toContain("plot__plant--undone");
  });

  it("fades a new seedling out over bare soil", async () => {
    const { store } = await openStore(() => Promise.reject(new TypeError("Failed to fetch")));
    await store.recordHabit("core.read");
    const after = garden(store.getSnapshot());
    expect(read(after)?.plants).toEqual([]);
    expect(after.motion).toMatchObject({ kind: "rollback", leaving: { growth: 1 } });
    expect(markup(store.getSnapshot())).toContain("plot__plant--leaving");
  });

  it("fades nothing out when the rolled-back plant looked the same", async () => {
    let answer = () => Promise.resolve(jsonRes(seedling));
    const clock = { now: NOON };
    const { store } = await openStore(() => answer(), clock);
    await store.recordHabit("core.read");
    clock.now += 86_400_000;
    answer = () => Promise.reject(new TypeError("Failed to fetch"));
    const shownBefore = garden(store.getSnapshot()).motion;
    await store.recordHabit("core.read"); // growth 2 is still a seedling
    const after = garden(store.getSnapshot());
    expect(after.motion).toBe(shownBefore); // no remount, no blink
    expect(markup(store.getSnapshot())).not.toContain("plot__plant--rollback");
    expect(read(after)?.marks.slice(-2)).toEqual([true, false]);
  });

  it("records again on Try again", async () => {
    let fail = true;
    const { store, posts } = await openStore(() =>
      fail ? Promise.reject(new TypeError("Failed to fetch")) : Promise.resolve(jsonRes(seedling)),
    );
    await store.recordHabit("core.read");
    fail = false;
    await store.recordHabit("core.read");
    const after = garden(store.getSnapshot());
    expect(posts).toHaveLength(2);
    expect(after.writeFailed).toBeNull();
    expect(read(after)?.plants).toHaveLength(1);
  });
});

describe("the date moves on while the page is open (FR-037, FR-128)", () => {
  it("moves the marks along and sends the new day when the next tap comes after midnight", async () => {
    const clock = { now: NOON };
    const { store, posts } = await openStore(() => Promise.resolve(jsonRes(seedling)), clock);
    await store.recordHabit("core.read");
    clock.now = Date.UTC(2026, 11, 23, 0, 2); // 00:02 the next day
    await store.recordHabit("core.read");
    expect(JSON.parse(posts[1]?.body as string)).toMatchObject({ day: "2026-12-23" });
    const shown = garden(store.getSnapshot());
    expect(shown.garden.today).toBe("2026-12-23");
    expect(read(shown)?.marks.slice(-2)).toEqual([true, true]);
  });
});

describe("coming back to the page after midnight (FR-128)", () => {
  it("moves the soil and marks to the new date with no request", async () => {
    const clock = { now: NOON };
    let comeBack = () => {};
    const { store, posts } = await openStore(() => Promise.resolve(jsonRes(seedling)), clock, {
      onReturn: (callback) => {
        comeBack = callback;
      },
    });
    await store.recordHabit("core.read");
    clock.now += 86_400_000;
    comeBack();
    const shown = garden(store.getSnapshot());
    expect(shown.garden.today).toBe("2026-12-23");
    expect(read(shown)?.marks.slice(-2)).toEqual([true, false]);
    expect(markup(store.getSnapshot())).toContain("Not yet today.");
    expect(posts).toHaveLength(1);
  });
});

describe("the token on a tap", () => {
  it("still writes when storage refused the token at setup", async () => {
    let posted = 0;
    const fetch: Fetch = (url, init) => {
      if (url === "/api/setup") {
        return Promise.resolve(jsonRes(init.method === "POST" ? { ok: true } : { kdf: null }));
      }
      if (url === "/api/habits") return Promise.resolve(jsonRes(habitsBody()));
      posted++;
      return Promise.resolve(jsonRes(seedling));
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
      now: () => NOON,
    });
    await store.boot(); // no garden yet: the setup screen
    await store.createGarden("a sentence of twenty letters", "Atlantic/Reykjavik");
    await store.recordHabit("core.read");
    expect(posted).toBe(1);
    expect(read(store.getSnapshot())?.plants).toHaveLength(1);
  });

  it("goes back to the way in when the server refuses the token (FRD §8.3)", async () => {
    const fetch: Fetch = (url) => {
      if (url === "/api/habits") return Promise.resolve(jsonRes(habitsBody()));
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
      now: () => NOON,
    });
    await store.boot();
    await store.recordHabit("core.read");
    expect(store.getSnapshot()).toMatchObject({ name: "recovery", status: "idle" });
  });
});

describe("the Read bed on the garden screen (design §6.2, §7.1, §7.5; NFR-024)", () => {
  it("names the habit, the plant and whether today is done", () => {
    expect(plotLabel("Read", { kind: "tilled" }, false)).toBe("Read. Tilled soil. Not yet today.");
    expect(
      plotLabel("Read", { kind: "plant", family: "foxglove", stage: "bud", inFlower: false }, true),
    ).toBe("Read. Foxglove, bud. Today is done.");
    expect(
      plotLabel(
        "Read",
        { kind: "plant", family: "foxglove", stage: "bloom", inFlower: true },
        false,
      ),
    ).toBe("Read. Foxglove in flower. Not yet today.");
  });

  it("draws the six open beds with their planks, and the empty-garden note", async () => {
    const { store } = await openStore(() => new Promise(() => {}));
    const html = markup(store.getSnapshot());
    expect(html).toContain('aria-label="Read. Tilled soil. Not yet today."');
    expect(html).toContain("Tap a bed to plant something.");
    // Six open beds, each with its plank; the six bonus plots are only lawn.
    expect(html.match(/class="plot"/g)).toHaveLength(6);
    expect(html.match(/<button/g)).toHaveLength(12);
    expect(html).toContain('aria-label="Paint. Details."');
    expect(html).not.toContain("Tidy up");
  });

  it("disables the bed offline and says so quietly (FR-124)", async () => {
    const { store } = await openStore(() => new Promise(() => {}));
    const html = markup(store.getSnapshot(), false);
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain("You're offline. The garden can't be updated right now.");
  });

  it("keeps the snapshot readonly at every level (NFR-014)", () => {
    // Checked by tsc: each line fails to compile if that level is writable.
    type GardenShown = Extract<Screen, { name: "garden" }>;
    type Habit = GardenShown["garden"]["habits"][number];
    const checks: [
      IsReadonlyArray<GardenShown["garden"]["habits"]>,
      IsReadonlyArray<Habit["plants"]>,
      IsReadonlyArray<Habit["marks"]>,
      IsReadonlyArray<GardenShown["pending"]>,
      IsReadonlyKey<Habit["plants"][number], "growth">,
      IsReadonlyKey<GardenShown["garden"], "today">,
      IsReadonlyKey<GardenShown, "writeFailed">,
    ] = [true, true, true, true, true, true, true];
    expect(checks.every(Boolean)).toBe(true);
  });
});
