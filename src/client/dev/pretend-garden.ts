/**
 * The developer menu's pretend garden (D16, design §6.28): the owner's own
 * store, given a stand-in for the network, the token and the clock. It lives in
 * this page's memory. No request leaves the page, nothing is stored, and a
 * reload forgets it, so its days can be moved without touching the real garden.
 */
import { familyOf, HABITS } from "../../shared/definitions/habits";
import {
  addDays,
  dayIn,
  grow,
  isInFlower,
  marksFor,
  plantedOf,
  type Plant,
  seasonFor,
  stageFor,
  windowOf,
} from "../../shared/garden";
import { CheckinRequest, type CheckinResponse, type HabitsResponse } from "../../shared/schema";
import type { Fetch } from "../api";
import { createOwnerStore, type OwnerStore } from "../owner-store";

export interface PretendGarden {
  /** What the app draws while the pretend garden is on. */
  store: OwnerStore;
  /** How many days its date is from the real one. */
  moved: () => number;
  moveDays: (days: number) => Promise<void>;
  /** Back to the real date; the plants stay as they are. */
  backToToday: () => Promise<void>;
  tapEveryBed: () => Promise<void>;
  /** Bare soil, on the real date. */
  clear: () => Promise<void>;
}

export function createPretendGarden(clock: () => number = Date.now): PretendGarden {
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
  const days = new Map<string, Set<string>>();
  const plants = new Map<string, Plant[]>();
  let moved = 0;

  // The calendar date is moved, never the hour: a day is not always 24 hours
  // long where the clocks change. The store reads it as noon UTC of that date.
  const today = () => addDays(dayIn(timeZone, clock()), moved);
  const now = () => Date.parse(`${today()}T12:00:00Z`);
  const doneOn = (id: string) => days.get(id) ?? new Set<string>();
  const marksOf = (id: string) => marksFor(doneOn(id), today());

  const habits = (): HabitsResponse => ({
    owner: { timezone: "UTC" },
    habits: HABITS.map((h) => {
      const marks = marksOf(h.id);
      return {
        habit_id: h.id,
        label: h.name,
        target: h.target,
        kind: h.kind,
        window: windowOf(marks),
        marks,
        plants: (plants.get(h.id) ?? []).map((p) => ({ ...p, stage: stageFor(p, today()) })),
      };
    }),
    crosses: [],
  });

  /** The Worker's rule for a check-in: the first one of a day grows the plant. */
  const checkin = (body: unknown): CheckinResponse | null => {
    const { habit_id: id, day } = CheckinRequest.parse(body);
    const habit = HABITS.find((h) => h.id === id);
    if (habit === undefined) return null;
    const family = familyOf(habit);
    if (!doneOn(id).has(day)) {
      const plantsSoFar = plantedOf(family, [...plants.values()].flat());
      plants.set(id, grow(plants.get(id) ?? [], { family, plantsSoFar, day, today: today() }));
      days.set(id, new Set([...doneOn(id), day]));
    }
    const shown = plants.get(id)?.at(-1);
    if (shown === undefined) return null;
    const stage = stageFor(shown, today());
    return {
      ok: true,
      plant: {
        id: HABITS.indexOf(habit) + 1,
        plot_id: habit.plotId,
        family,
        variety: shown.variety,
        stage,
        growth: shown.growth,
        matured_on: shown.matured_on,
        in_flower: isInFlower(family, seasonFor(today()), stage),
      },
      window: windowOf(marksOf(id)),
      crosses: [],
    };
  };

  /** Stands in for the network: it answers the garden's two calls and no other. */
  const answer: Fetch = (path, init) => {
    const body =
      path === "/api/habits"
        ? habits()
        : path === "/api/checkin" && typeof init.body === "string"
          ? checkin(JSON.parse(init.body))
          : null;
    return Promise.resolve(Response.json(body, { status: body === null ? 404 : 200 }));
  };

  const inner = createOwnerStore({
    fetch: answer,
    // The store only asks whether there is a token; this one opens nothing.
    storage: { getItem: () => "pretend", setItem: () => undefined },
    now,
  });
  // Moving the date loads the garden again. The last garden stays on screen
  // meanwhile, so the page does not blink or lose its place.
  let shown = inner.getSnapshot();
  inner.subscribe(() => {
    const latest = inner.getSnapshot();
    if (latest.name === "garden") shown = latest;
  });
  const store: OwnerStore = { ...inner, getSnapshot: () => shown };

  // Ready before anyone switches it on, so the swap never shows a loading page.
  void inner.boot();

  const moveTo = (days: number) => {
    moved = days;
    return inner.boot();
  };

  return {
    store,
    moved: () => moved,
    moveDays: (n) => moveTo(moved + n),
    backToToday: () => moveTo(0),
    tapEveryBed: async () => {
      await Promise.all(
        HABITS.filter((h) => h.kind === "core").map((h) => inner.recordHabit(h.id)),
      );
    },
    clear: () => {
      days.clear();
      plants.clear();
      return moveTo(0);
    },
  };
}
