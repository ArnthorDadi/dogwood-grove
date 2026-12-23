import { afterEach, describe, expect, it, vi } from "vitest";
import { createPretendGarden, type PretendGarden } from "../../src/client/dev/pretend-garden";
import { settled } from "../../src/client/dev/settled";
import type { OwnerStore } from "../../src/client/owner-store";
import { stageFor } from "../../src/shared/garden";

// Midday in the season blocks' first spring week, far from any winter hold.
const NOON = Date.UTC(2026, 0, 6, 12);

const shown = ({ store }: PretendGarden) => {
  const screen = store.getSnapshot();
  if (screen.name !== "garden") throw new Error(`expected the garden, got ${screen.name}`);
  return screen.garden;
};
const read = (pretend: PretendGarden) => {
  const garden = shown(pretend);
  const habit = garden.habits.find((h) => h.habit_id === "core.read");
  if (habit === undefined) throw new Error("no Read bed");
  const plant = habit.plants.at(-1);
  return { ...habit, stage: plant && stageFor(plant, garden.today) };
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
  it("starts as bare soil, and sends and stores nothing", async () => {
    const fetch = vi.fn();
    const storage = { getItem: vi.fn(), setItem: vi.fn() };
    vi.stubGlobal("fetch", fetch);
    vi.stubGlobal("localStorage", storage);
    const pretend = await open();
    expect(shown(pretend).habits.every((h) => h.plants.length === 0)).toBe(true);
    await pretend.tapEveryBed();
    await pretend.moveDays(1);
    await pretend.clear();
    expect(fetch).not.toHaveBeenCalled();
    expect(storage.getItem).not.toHaveBeenCalled();
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("grows a plant through all four stages, a tapped day at a time", async () => {
    const pretend = await open();
    const stages = [];
    for (let day = 1; day <= 7; day++) {
      await pretend.tapEveryBed();
      stages.push(read(pretend).stage);
      await pretend.moveDays(1);
    }
    expect(stages).toEqual(["seedling", "seedling", "sprout", "sprout", "bud", "bud", "bloom"]);
    // The eighth day's tap starts the next plant, in the next variety.
    await pretend.tapEveryBed();
    expect(read(pretend).plants.map((p) => p.growth)).toEqual([7, 1]);
    const [first, second] = read(pretend).plants;
    expect(second?.variety).not.toBe(first?.variety);
  });

  it("counts a day once, and forgets it after a week", async () => {
    const pretend = await open();
    await pretend.tapEveryBed();
    await pretend.tapEveryBed();
    expect(read(pretend)).toMatchObject({ window: 1, plants: [{ growth: 1 }] });
    await pretend.moveDays(7);
    expect(read(pretend)).toMatchObject({ window: 0, plants: [{ growth: 1 }] });
  });

  it("goes back to today with its plants, and clears to bare soil", async () => {
    const pretend = await open();
    await pretend.moveDays(3);
    await pretend.tapEveryBed();
    expect(pretend.moved()).toBe(3);
    await pretend.backToToday();
    expect(pretend.moved()).toBe(0);
    expect(read(pretend).plants).toHaveLength(1);
    await pretend.moveDays(-1);
    await pretend.clear();
    expect(pretend.moved()).toBe(0);
    expect(read(pretend).plants).toHaveLength(0);
  });

  it("grows nothing for a day already tapped, when the date moves back to it", async () => {
    const pretend = await open();
    await pretend.tapEveryBed();
    await pretend.moveDays(1);
    await pretend.moveDays(-1);
    await pretend.tapEveryBed();
    expect(read(pretend).plants).toMatchObject([{ growth: 1 }]);
  });

  it.each([
    ["spring", "2026-03-28T22:30:00Z", "2026-03-29"],
    ["autumn", "2026-10-24T22:30:00Z", "2026-10-26"],
  ])("moves one calendar day when the clocks change in %s", async (_, instant, next) => {
    vi.stubEnv("TZ", "Europe/Paris");
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe("Europe/Paris");
    const pretend = createPretendGarden(() => Date.parse(instant));
    await pretend.moveDays(1);
    expect(shown(pretend).today).toBe(next);
  });

  it("does not play the last tap's movement again when it is handed over", async () => {
    const pretend = await open();
    await pretend.store.recordHabit("core.read");
    const motion = (store: OwnerStore) => {
      const screen = store.getSnapshot();
      return screen.name === "garden" ? screen.motion : undefined;
    };
    expect(motion(pretend.store)).toMatchObject({ kind: "sprout" });
    const store = settled(pretend.store);
    expect(motion(store)).toBeNull();
    expect(store.getSnapshot()).toBe(store.getSnapshot());
    await store.recordHabit("core.cook");
    expect(motion(store)).toMatchObject({ habitId: "core.cook", kind: "sprout" });
  });

  it("keeps the garden on screen while the date moves, so nothing blinks", async () => {
    const pretend = await open();
    const seen = new Set<string>();
    pretend.store.subscribe(() => seen.add(pretend.store.getSnapshot().name));
    await pretend.moveDays(1);
    expect([...seen]).toEqual(["garden"]);
  });
});
