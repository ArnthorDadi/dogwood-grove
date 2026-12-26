/**
 * Which screen the owner's app shows, and the two ways in: create the garden
 * (SC-03/setup) or come back to it (SC-03/recovery). A hand-written store read
 * with `useSyncExternalStore`; the first fetch starts here, outside React.
 *
 * The passphrase is never held here. It is passed to an action, derived, and
 * dropped; only the derived token is stored or sent (FR-044).
 *
 * Once in, `act` is the one path that changes the garden (NFR-014). The shared
 * rules show the result at once, the writes follow one at a time in the order
 * she tapped, and a write that does not go through takes back itself and every
 * tap after it (FR-021, FR-025). Nothing is kept to send later (FR-126). The
 * return listener only turns the garden to a new date (FR-128).
 */
import { apply, type Refusal, turnTo } from "../shared/economy";
import { dayIn, daysBetween } from "../shared/garden";
import {
  type Action,
  ActionResponse,
  ACTIONS,
  type GameEvent,
  type KdfParams,
  OwnerState,
  SetupState,
} from "../shared/schema";
import type { PlotId } from "../shared/definitions/plots";
import { apiFetch, type Fetch } from "./api";
import { type Derive, deriveForSetup, deriveToken } from "./auth/kdf";
import { passphraseShortfall } from "./auth/strength";

/** Owner data lives in localStorage on her device only (FR-069). */
export const OWNER_TOKEN_KEY = "dogwood-grove.owner-token";

export type Screen =
  | { readonly name: "loading" }
  | { readonly name: "unreachable" }
  | {
      readonly name: "garden";
      readonly garden: OwnerState;
      /** Plots with a write in flight: the plank's breathing dot. */
      readonly pending: readonly PlotId[];
      /** The last write did not go through: the banner with "Try again". */
      readonly writeFailed: boolean;
      /** What was in the way of the last write, when another page got there first (§8.3). */
      readonly inTheWay: Refusal | null;
    }
  | { readonly name: "setup"; readonly status: "idle" | "busy" | "error" }
  | {
      readonly name: "recovery";
      readonly params: Readonly<KdfParams>;
      readonly status: "idle" | "busy" | "mismatch" | "error";
    };

/** What a tap did, known at once; `written` says later whether it was recorded. */
export type Act =
  | {
      readonly ok: true;
      readonly before: OwnerState;
      readonly after: OwnerState;
      readonly events: readonly GameEvent[];
      /** The server's own events, or null when nothing was recorded. */
      readonly written: Promise<readonly GameEvent[] | null>;
    }
  | { readonly ok: false; readonly refusal: Refusal | null };

export interface OwnerStoreDeps {
  fetch: Fetch;
  storage: Pick<Storage, "getItem" | "setItem">;
  derive?: Derive;
  /** The clock, read once per tap and per load (R-24). */
  now?: () => number;
  /**
   * Calls back when she comes back to the page (`visibilitychange`), so the
   * garden can catch up with the date with no request and no timer (FR-128).
   */
  onReturn?: (callback: () => void) => void;
}

/** Arrow-typed members: `useSyncExternalStore` takes them detached. */
export interface OwnerStore {
  getSnapshot: () => Screen;
  subscribe: (listener: () => void) => () => void;
  boot: () => Promise<void>;
  createGarden: (passphrase: string, timezone: string) => Promise<void>;
  recover: (passphrase: string) => Promise<void>;
  /** The one way the garden changes (NFR-014). `make` gets the garden on today's date. */
  act: (make: (garden: OwnerState) => Action) => Act;
  /** "Try again": the taps that were taken back, unless they did go through. */
  retry: () => Promise<readonly Act[]>;
}

interface Tap {
  readonly action: Action;
  readonly day: string;
  readonly plots: readonly PlotId[];
  readonly settle: (events: readonly GameEvent[] | null) => void;
}

/** A garden on a later date; never moved back by a device whose clock is behind. */
const forward = (garden: OwnerState, day: string): OwnerState =>
  daysBetween(garden.day, day) > 0 ? turnTo(garden, day) : garden;

export function createOwnerStore(deps: OwnerStoreDeps): OwnerStore {
  const derive = deps.derive ?? deriveToken;
  const now = deps.now ?? (() => Date.now());
  const listeners = new Set<() => void>();
  let screen: Screen = { name: "loading" };

  const set = (next: Screen) => {
    screen = next;
    for (const l of listeners) l();
  };

  /** The garden as the server last gave it, and the taps it has not answered yet. */
  let confirmed: OwnerState | null = null;
  let queue: Tap[] = [];
  let takenBack: readonly Action[] = [];
  let inTheWay: Refusal | null = null;
  let sending = false;

  const today = (garden: OwnerState) => forward(garden, dayIn(garden.owner.timezone, now()));

  /** What she sees: the server's garden, her waiting taps, and today's date. */
  const show = () => {
    if (confirmed === null) return;
    let garden = confirmed;
    for (const { action, day } of queue) {
      const outcome = apply(forward(garden, day), action);
      if (outcome.ok) garden = outcome.state;
    }
    set({
      name: "garden",
      garden: today(garden),
      pending: queue.flatMap((tap) => tap.plots),
      writeFailed: takenBack.length > 0,
      inTheWay,
    });
  };

  const send = async () => {
    if (sending) return;
    sending = true;
    try {
      for (let tap = queue[0]; tap !== undefined; tap = queue[0]) await write(tap);
    } finally {
      sending = false;
    }
  };

  const write = async (tap: Tap) => {
    const token = readToken();
    let status = 0;
    let answer: ActionResponse | null = null;
    try {
      const { method, path } = ACTIONS[tap.action.name];
      const res = await apiFetch(deps.fetch, path, {
        method,
        body: tap.action.body,
        ...(token === null ? {} : { token }),
      });
      status = res.status;
      const parsed = res.ok ? ActionResponse.safeParse(await res.json()) : null;
      if (parsed?.success) answer = parsed.data;
    } catch {
      // No connection: the same as a refused write. Nothing is queued (FR-126).
    }
    // The garden was closed or opened again meanwhile; this answer is about the old one.
    if (!queue.includes(tap)) return tap.settle(answer?.events ?? null);
    if (answer !== null) {
      confirmed = answer.state;
      queue = queue.slice(1);
      show();
      return tap.settle(answer.events);
    }
    // Another page of hers got there first: show the garden as it now is.
    const newer = status === 409 && token !== null ? await accepts(token) : null;
    if (newer) confirmed = newer;
    const dropped = queue;
    queue = [];
    takenBack = dropped.map(({ action }) => action);
    if (newer) {
      // The rules now refuse it: that is said in words, and trying again is no use.
      const outcome = apply(today(newer), tap.action);
      if (!outcome.ok) {
        inTheWay = outcome.refusal;
        takenBack = takenBack.slice(1);
      }
    }
    if (status === 401) {
      // The token no longer opens this garden: ask the way in again (R-21).
      heldToken = null;
      takenBack = [];
      await askSetup();
    } else show();
    for (const { settle } of dropped) settle(null);
  };

  const act: OwnerStore["act"] = (make) => {
    if (screen.name !== "garden") return { ok: false, refusal: null };
    const before = today(screen.garden);
    const action = make(before);
    const outcome = apply(before, action);
    if (!outcome.ok) {
      if (before !== screen.garden) show();
      return { ok: false, refusal: outcome.refusal };
    }
    const { events } = outcome;
    let settle: Tap["settle"] = () => undefined;
    const written = new Promise<readonly GameEvent[] | null>((resolve) => {
      settle = resolve;
    });
    const plots = events.flatMap((event) => ("plot" in event ? [event.plot] : []));
    takenBack = [];
    inTheWay = null;
    queue = [...queue, { action, day: before.day, plots, settle }];
    show();
    void send();
    return { ok: true, before, after: outcome.state, events, written };
  };

  // FR-128: back on the page after the date changed, the soil, the told habits
  // and the season move to the new date from what the client already holds.
  deps.onReturn?.(() => {
    if (screen.name === "garden" && today(screen.garden) !== screen.garden) show();
  });

  /** The token this page is using, kept in memory too in case storage refuses it. */
  let heldToken: string | null = null;

  const readToken = (): string | null => {
    if (heldToken !== null) return heldToken;
    try {
      return deps.storage.getItem(OWNER_TOKEN_KEY);
    } catch {
      return null;
    }
  };

  const saveToken = (token: string) => {
    heldToken = token;
    try {
      deps.storage.setItem(OWNER_TOKEN_KEY, token);
    } catch {
      // Private mode can refuse storage; the garden still opens this time.
    }
  };

  /**
   * The garden this owner token opens, false when the server turns the token
   * away, null when it cannot be asked.
   */
  const accepts = async (token: string): Promise<OwnerState | false | null> => {
    try {
      const res = await apiFetch(deps.fetch, "/api/habits", { method: "GET", token });
      if (res.status === 401) return false;
      if (!res.ok) return null;
      const parsed = OwnerState.safeParse(await res.json());
      return parsed.success ? parsed.data : null;
    } catch {
      return null;
    }
  };

  const openGarden = (garden: OwnerState) => {
    confirmed = garden;
    queue = [];
    takenBack = [];
    inTheWay = null;
    show();
  };

  /**
   * No usable token: ask whether a garden exists (R-21, §10 Q15). When the
   * question gets no answer, show `otherwise`.
   */
  const askSetup = async (otherwise: Screen = { name: "unreachable" }): Promise<void> => {
    try {
      const res = await apiFetch(deps.fetch, "/api/setup", { method: "GET" });
      const parsed = res.ok ? SetupState.safeParse(await res.json()) : null;
      if (!parsed?.success) return set(otherwise);
      const state = parsed.data;
      if (state.kdf === null) return set({ name: "setup", status: "idle" });
      set({ name: "recovery", params: state, status: "idle" });
    } catch {
      set(otherwise);
    }
  };

  return {
    getSnapshot: () => screen,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    boot: async () => {
      set({ name: "loading" });
      const token = readToken();
      if (token === null) return askSetup();
      const garden = await accepts(token);
      if (garden === false) return askSetup();
      if (garden === null) return set({ name: "unreachable" });
      openGarden(garden);
    },

    createGarden: async (passphrase, timezone) => {
      if (screen.name !== "setup" || screen.status === "busy") return;
      if (passphraseShortfall(passphrase) !== null) return;
      set({ name: "setup", status: "busy" });
      try {
        const { token, params } = await deriveForSetup(passphrase, derive);
        const res = await apiFetch(deps.fetch, "/api/setup", {
          method: "POST",
          body: { token, timezone, ...params },
        });
        if (res.ok) {
          saveToken(token);
          const garden = await accepts(token);
          return garden ? openGarden(garden) : set({ name: "unreachable" });
        }
        // A garden already exists, or this setup's reply was lost: come back in.
        // If that question goes unanswered, stay on setup so the typed
        // passphrase is kept.
        if (res.status === 409) return askSetup({ name: "setup", status: "error" });
      } catch {
        // A derivation or request that throws shows the same banner.
      }
      set({ name: "setup", status: "error" });
    },

    recover: async (passphrase) => {
      if (screen.name !== "recovery" || screen.status === "busy") return;
      const { params } = screen;
      set({ name: "recovery", params, status: "busy" });
      let token: string;
      try {
        token = await derive(passphrase, params);
      } catch {
        return set({ name: "recovery", params, status: "error" });
      }
      // The stored token is replaced only once the new one works (R-21).
      const garden = await accepts(token);
      if (garden) {
        saveToken(token);
        return openGarden(garden);
      }
      set({ name: "recovery", params, status: garden === false ? "mismatch" : "error" });
    },

    act,

    retry: async () => {
      const token = readToken();
      const again = takenBack;
      if (token === null || confirmed === null || again.length === 0) return [];
      const latest = await accepts(token);
      // Tapped on, or tried again twice, while the question was out.
      if (takenBack !== again) return [];
      if (latest === false) {
        await askSetup();
        return [];
      }
      if (latest === null) return [];
      // A lost answer is not a lost write: if the garden has moved on, the first
      // tap did go through, and doing it again would do it twice. The date moving
      // on is no sign of that. The taps after it were never sent.
      const same = JSON.stringify(latest) === JSON.stringify(forward(confirmed, latest.day));
      openGarden(latest);
      return (same ? again : again.slice(1)).map((action) => act(() => action));
    },
  };
}
