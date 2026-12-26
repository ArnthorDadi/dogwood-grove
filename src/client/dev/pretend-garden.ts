/**
 * The developer menu's pretend garden (D16, design §6.28): the owner's own
 * store, given a stand-in for the network, the token and the clock. It lives in
 * this page's memory. No request leaves the page, nothing is stored, and a
 * reload forgets it, so its days can be moved without touching the real garden.
 * It has no favours: their list is private and only the server holds it (R-33).
 */
import { HABITS } from "../../shared/definitions/habits";
import { apply, newGarden, thirstyPlots, turnTo, wishFor } from "../../shared/economy";
import { addDays, dayIn, daysBetween } from "../../shared/garden";
import { Action, ACTIONS, type OwnerState } from "../../shared/schema";
import type { Fetch } from "../api";
import { createGuide, type Guide } from "../guide";
import { createOwnerStore, type OwnerStore } from "../owner-store";

export interface PretendGarden {
  /** What the app draws while the pretend garden is on. */
  store: OwnerStore;
  /** What he says there; he forgets it with the page. */
  guide: Guide;
  /** How many days its date is from the real one. */
  moved: () => number;
  moveDays: (days: number) => Promise<void>;
  /** Back to the real date; the plants stay as they are. */
  backToToday: () => Promise<void>;
  /** Tells him all twelve habits and waters every plant that can drink. */
  tapEveryBed: () => Promise<void>;
  /** A new garden, on the real date. */
  clear: () => Promise<void>;
}

export function createPretendGarden(clock: () => number = Date.now): PretendGarden {
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
  let moved = 0;

  // The calendar date is moved, never the hour: a day is not always 24 hours
  // long where the clocks change. The store reads it as noon UTC of that date.
  const today = () => addDays(dayIn(timeZone, clock()), moved);
  const now = () => Date.parse(`${today()}T12:00:00Z`);
  const fresh = () => newGarden({ timezone: "UTC", day: today() });
  let garden: OwnerState = fresh();
  let bouquets = 0;

  /** The Worker's part: the date, the rules, and his next wish. */
  const turned = (state: OwnerState): OwnerState => {
    const next = turnTo(state, today());
    return next.wish === null && next.day !== state.day
      ? { ...next, wish: wishFor(next.collection, bouquets, next.vase) }
      : next;
  };

  const answer: Fetch = (path, init) => {
    const reply = (body: unknown, status = 200) => Promise.resolve(Response.json(body, { status }));
    if (path === "/api/habits") return reply(garden);
    const name = Object.entries(ACTIONS).find(
      ([, { method, path: at }]) => method === init.method && at === path,
    )?.[0];
    const body: unknown = typeof init.body === "string" ? JSON.parse(init.body) : null;
    const action = Action.safeParse({ name, body });
    if (!action.success) return reply({}, 404);
    const outcome = apply(garden, action.data);
    if (!outcome.ok) return reply({}, 409);
    if (action.data.name === "bouquet") bouquets++;
    garden = outcome.state;
    return reply({ ok: true, state: garden, events: outcome.events });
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
  const guide = createGuide(store, { getItem: () => null, setItem: () => undefined });

  // Ready before anyone switches it on, so the swap never shows a loading page.
  void inner.boot();

  const moveTo = (days: number) => {
    const back = days < moved;
    moved = days;
    // A garden never goes back a day; a pretend one is only drawn for another.
    garden = back
      ? { ...garden, day: today(), today: [], started_on: earlier(garden.started_on, today()) }
      : turned(garden);
    return inner.boot();
  };

  return {
    store,
    guide,
    moved: () => moved,
    moveDays: (n) => moveTo(moved + n),
    backToToday: () => moveTo(0),
    tapEveryBed: async () => {
      const acts = HABITS.map(({ id }) =>
        store.act(({ day }) => ({ name: "tell", body: { habit_id: id, day } })),
      );
      acts.push(
        store.act((state) => ({
          name: "water",
          body: { plots: thirstyPlots(state), day: state.day },
        })),
      );
      await Promise.all(acts.flatMap((act) => (act.ok ? [act.written] : [])));
    },
    clear: () => {
      moved = 0;
      bouquets = 0;
      garden = fresh();
      return inner.boot();
    },
  };
}

const earlier = (a: string, b: string) => (daysBetween(a, b) < 0 ? b : a);
