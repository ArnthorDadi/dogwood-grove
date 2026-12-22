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
async function openStore(checkin: (init: RequestInit) => Promise<Response>, clock = { now: NOON }) {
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
    GardenScreen({ screen: garden(screen), online, onTap: () => {}, onRetry: () => {} }),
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

  it("rolls a grown plant back to its earlier stage", async () => {
    let answer = Promise.resolve(jsonRes(seedling));
    const clock = { now: NOON };
    const { store } = await openStore(() => answer, clock);
    await store.recordHabit("core.read");
    clock.now += 86_400_000; // the next day
    answer = Promise.reject(new TypeError("Failed to fetch"));
    const before = read(store.getSnapshot());
    await store.recordHabit("core.read");
    expect(read(store.getSnapshot())?.plants).toEqual(before?.plants);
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

  it("draws one button for the Read bed, the empty-garden note, and no other habit", async () => {
    const { store } = await openStore(() => new Promise(() => {}));
    const html = markup(store.getSnapshot());
    expect(html).toContain('aria-label="Read. Tilled soil. Not yet today."');
    expect(html).toContain("Tap a bed to plant something.");
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).not.toContain("Exercise");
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
