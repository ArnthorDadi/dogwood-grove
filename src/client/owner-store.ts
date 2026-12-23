/**
 * Which screen the owner's app shows, and the two ways in: create the garden
 * (SC-03/setup) or come back to it (SC-03/recovery). A hand-written store read
 * with `useSyncExternalStore`; the first fetch starts here, outside React.
 *
 * The passphrase is never held here. It is passed to an action, derived, and
 * dropped; only the derived token is stored or sent (FR-044).
 *
 * Once in, `recordHabit` is the one path that records anything (NFR-014): the
 * tap shows at once, the write follows, and a failed write is rolled back with
 * nothing kept to send later (FR-021, FR-025, FR-126). The only other change
 * to the garden is the return listener, which re-dates what the client
 * already holds when the date has moved on (FR-128), and records nothing.
 */
import { apiFetch, type Fetch } from "./api";
import { type Derive, deriveForSetup, deriveToken } from "./auth/kdf";
import { passphraseShortfall } from "./auth/strength";
import { dayIn, type Plant, stageFor } from "../shared/garden";
import { CheckinResponse, HabitsResponse, type KdfParams, SetupState } from "../shared/schema";
import {
  advanceTo,
  confirmed,
  type Garden,
  type MotionKind,
  replaceHabit,
  tapped,
  toGarden,
} from "./garden-model";

/** Owner data lives in localStorage on her device only (FR-069). */
export const OWNER_TOKEN_KEY = "dogwood-grove.owner-token";

export type Screen =
  | { readonly name: "loading" }
  | { readonly name: "unreachable" }
  | {
      readonly name: "garden";
      readonly garden: Garden;
      /** Habits whose write is in flight: the plank's breathing dot. */
      readonly pending: readonly string[];
      /** The habit whose last write failed, for the banner's "Try again". */
      readonly writeFailed: string | null;
      /** The latest tap's movement; `seq` restarts the animation each time. */
      readonly motion: {
        readonly habitId: string;
        readonly kind: MotionKind;
        readonly seq: number;
        /** The plant that was on show before this change; it fades out (design §8.2). */
        readonly leaving?: Plant;
      } | null;
    }
  | { readonly name: "setup"; readonly status: "idle" | "busy" | "error" }
  | {
      readonly name: "recovery";
      readonly params: Readonly<KdfParams>;
      readonly status: "idle" | "busy" | "mismatch" | "error";
    };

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
  /** The one way the garden changes (NFR-014). */
  recordHabit: (habitId: string) => Promise<void>;
}

export function createOwnerStore(deps: OwnerStoreDeps): OwnerStore {
  const derive = deps.derive ?? deriveToken;
  const now = deps.now ?? (() => Date.now());
  let motionSeq = 0;

  // FR-128: back on the page after the date changed, the soil, marks, season
  // and stages move to the new date from what the client already holds.
  deps.onReturn?.(() => {
    if (screen.name !== "garden") return;
    const garden = advanceTo(screen.garden, dayIn(screen.garden.timezone, now()));
    if (garden !== screen.garden) set({ ...screen, garden });
  });
  const listeners = new Set<() => void>();
  let screen: Screen = { name: "loading" };

  const set = (next: Screen) => {
    screen = next;
    for (const l of listeners) l();
  };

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
  const accepts = async (token: string): Promise<Garden | false | null> => {
    try {
      const res = await apiFetch(deps.fetch, "/api/habits", { method: "GET", token });
      if (res.status === 401) return false;
      if (!res.ok) return null;
      const parsed = HabitsResponse.safeParse(await res.json());
      if (!parsed.success) return null;
      return toGarden(parsed.data, dayIn(parsed.data.owner.timezone, now()));
    } catch {
      return null;
    }
  };

  const openGarden = (garden: Garden) =>
    set({ name: "garden", garden, pending: [], writeFailed: null, motion: null });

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

    recordHabit: async (habitId) => {
      if (screen.name !== "garden") return;
      const token = readToken();
      // The day is computed once, here, at the tap, in the garden's timezone
      // (FR-037). If the date has moved on, the picture moves with it first.
      const garden = advanceTo(screen.garden, dayIn(screen.garden.timezone, now()));
      const prior = garden.habits.find((h) => h.habit_id === habitId);
      const tap = tapped(garden, habitId);
      if (tap === null || prior === undefined || token === null) {
        if (garden !== screen.garden) set({ ...screen, garden });
        return;
      }
      const day = garden.today;
      // The plant that stood there fades out as the new stage comes in (§8.2).
      const outgoing = prior.plants.at(-1);
      set({
        ...screen,
        garden: tap.garden,
        pending: [...screen.pending, habitId],
        writeFailed: null,
        motion:
          tap.motion === null
            ? screen.motion
            : {
                habitId,
                kind: tap.motion,
                seq: ++motionSeq,
                ...(outgoing === undefined ? {} : { leaving: outgoing }),
              },
      });

      let result: CheckinResponse | null = null;
      let refused = false;
      try {
        const res = await apiFetch(deps.fetch, "/api/checkin", {
          method: "POST",
          token,
          body: { habit_id: habitId, day },
        });
        refused = res.status === 401;
        const parsed = res.ok ? CheckinResponse.safeParse(await res.json()) : null;
        if (parsed?.success) result = parsed.data;
      } catch {
        // No connection: the same as a refused write. Nothing is queued (FR-126).
      }

      // The token no longer opens this garden: ask the way in again, as a
      // load does (FRD §8.3, R-21). Nothing was recorded.
      if (refused) {
        heldToken = null;
        return askSetup();
      }
      const current = screen;
      if (current.name !== "garden") return;
      const pending = current.pending.filter((id) => id !== habitId);
      if (result !== null) {
        return set({ ...current, garden: confirmed(current.garden, habitId, result), pending });
      }
      // FR-025: the plot goes back to how it stood before the tap.
      // The bed as it stood, carried to the garden's date now, in case she came
      // back after midnight while the write was in flight (FR-128).
      const restored =
        advanceTo({ ...garden, habits: [prior] }, current.garden.today).habits[0] ?? prior;
      // The plant the tap showed fades out, unless it looks the same as the one
      // restored (design §8.2): a day of growth inside one stage draws nothing new.
      const shownByTap = current.garden.habits.find((h) => h.habit_id === habitId)?.plants.at(-1);
      const before = prior.plants.at(-1);
      const looksAlike =
        shownByTap !== undefined &&
        before !== undefined &&
        shownByTap.variety === before.variety &&
        stageFor(shownByTap, current.garden.today) === stageFor(before, current.garden.today);
      const leaving = looksAlike ? undefined : shownByTap;
      set({
        ...current,
        garden: replaceHabit(current.garden, restored),
        pending,
        writeFailed: habitId,
        // Nothing to cross-fade when the plot looks as it did: keep the motion
        // as it was, so the restored plant is not remounted and does not blink.
        motion: looksAlike
          ? current.motion
          : {
              habitId,
              kind: "rollback",
              seq: ++motionSeq,
              ...(leaving === undefined ? {} : { leaving }),
            },
      });
    },
  };
}
