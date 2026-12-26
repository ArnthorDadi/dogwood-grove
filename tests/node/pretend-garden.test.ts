import { afterEach, describe, expect, it, vi } from "vitest";
import { createPretendGarden, type PretendGarden } from "../../src/client/dev/pretend-garden";

// Midday, far from any change of season.
const NOON = Date.UTC(2026, 0, 6, 12);

const shown = ({ store }: PretendGarden) => {
  const screen = store.getSnapshot();
  if (screen.name !== "garden") throw new Error(`expected the garden, got ${screen.name}`);
  return screen.garden;
};
/** Two gifts of coins' worth: the first plot, with a marigold in it. */
const plantOne = async ({ store }: PretendGarden) => {
  const acts = [
    store.act(() => ({ name: "gift", body: { which: "coins" } })),
    store.act(() => ({ name: "plot", body: {} })),
    store.act(({ day }) => ({
      name: "plant",
      body: { plot: "plot.01", kind: "marigold-french", day, buy: true },
    })),
  ];
  await Promise.all(acts.map((act) => (act.ok ? act.written : Promise.reject(new Error("no")))));
};
const open = async () => {
  const pretend = createPretendGarden(() => NOON);
  await pretend.moveDays(0);
  return pretend;
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("the developer menu's pretend garden (D16, design §6.28)", () => {
  it("starts as a new garden, and sends and stores nothing", async () => {
    const fetch = vi.fn();
    const storage = { getItem: vi.fn(), setItem: vi.fn() };
    vi.stubGlobal("fetch", fetch);
    vi.stubGlobal("localStorage", storage);
    const pretend = await open();
    expect(shown(pretend)).toMatchObject({ plots: [], purse: { coins: 0 }, favours: [] });
    await plantOne(pretend);
    await pretend.tapEveryBed();
    await pretend.moveDays(1);
    await pretend.clear();
    expect(fetch).not.toHaveBeenCalled();
    expect(storage.getItem).not.toHaveBeenCalled();
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("tells and waters a day at a time, until the plant blooms", async () => {
    const pretend = await open();
    await plantOne(pretend);
    await pretend.tapEveryBed();
    await pretend.tapEveryBed(); // a day counts once
    expect(shown(pretend)).toMatchObject({
      plots: [{ plant: { water: 1, watered_today: true, stage: "bud" } }],
      purse: { water: 12, coins: 60 },
    });
    await pretend.moveDays(1);
    expect(shown(pretend)).toMatchObject({
      today: [],
      plots: [{ plant: { watered_today: false } }],
    });
    await pretend.tapEveryBed();
    expect(shown(pretend)).toMatchObject({
      plots: [{ plant: { stage: "bloom" } }],
      collection: ["marigold-french"],
    });
  });

  it("goes back to today with its plants, and clears to a new garden", async () => {
    const pretend = await open();
    await plantOne(pretend);
    await pretend.moveDays(3);
    expect(pretend.moved()).toBe(3);
    await pretend.backToToday();
    expect(pretend.moved()).toBe(0);
    expect(shown(pretend)).toMatchObject({ day: "2026-01-06", plots: [{ id: "plot.01" }] });
    await pretend.moveDays(-1);
    await pretend.clear();
    expect(pretend.moved()).toBe(0);
    expect(shown(pretend).plots).toHaveLength(0);
  });

  it.each([
    ["spring", "2026-03-28T22:30:00Z", "2026-03-29"],
    ["autumn", "2026-10-24T22:30:00Z", "2026-10-26"],
  ])("moves one calendar day when the clocks change in %s", async (_, instant, next) => {
    vi.stubEnv("TZ", "Europe/Paris");
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe("Europe/Paris");
    const pretend = createPretendGarden(() => Date.parse(instant));
    await pretend.moveDays(1);
    expect(shown(pretend).day).toBe(next);
  });

  it("keeps the garden on screen while the date moves, so nothing blinks", async () => {
    const pretend = await open();
    const seen = new Set<string>();
    pretend.store.subscribe(() => seen.add(pretend.store.getSnapshot().name));
    await pretend.moveDays(1);
    expect([...seen]).toEqual(["garden"]);
  });
});
