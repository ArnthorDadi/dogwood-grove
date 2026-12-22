/**
 * Which screen the owner's app shows, and the two ways in: create the garden
 * (SC-03/setup) or come back to it (SC-03/recovery). A hand-written store read
 * with `useSyncExternalStore`; the first fetch starts here, outside React.
 *
 * The passphrase is never held here. It is passed to an action, derived, and
 * dropped; only the derived token is stored or sent (FR-044).
 */
import { apiFetch, type Fetch } from "./api";
import { type Derive, deriveForSetup, deriveToken } from "./auth/kdf";
import { passphraseShortfall } from "./auth/strength";
import { type KdfParams, SetupState } from "../shared/schema";

/** Owner data lives in localStorage on her device only (FR-069). */
export const OWNER_TOKEN_KEY = "dogwood-grove.owner-token";

export type Screen =
  | { readonly name: "loading" }
  | { readonly name: "unreachable" }
  | { readonly name: "garden" }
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
}

/** Arrow-typed members: `useSyncExternalStore` takes them detached. */
export interface OwnerStore {
  getSnapshot: () => Screen;
  subscribe: (listener: () => void) => () => void;
  boot: () => Promise<void>;
  createGarden: (passphrase: string, timezone: string) => Promise<void>;
  recover: (passphrase: string) => Promise<void>;
}

export function createOwnerStore(deps: OwnerStoreDeps): OwnerStore {
  const derive = deps.derive ?? deriveToken;
  const listeners = new Set<() => void>();
  let screen: Screen = { name: "loading" };

  const set = (next: Screen) => {
    screen = next;
    for (const l of listeners) l();
  };

  const readToken = (): string | null => {
    try {
      return deps.storage.getItem(OWNER_TOKEN_KEY);
    } catch {
      return null;
    }
  };

  const saveToken = (token: string) => {
    try {
      deps.storage.setItem(OWNER_TOKEN_KEY, token);
    } catch {
      // Private mode can refuse storage; the garden still opens this time.
    }
  };

  /** Does the server accept this owner token? null when it cannot be asked. */
  const accepts = async (token: string): Promise<boolean | null> => {
    try {
      const res = await apiFetch(deps.fetch, "/api/habits", { method: "GET", token });
      if (res.ok) return true;
      if (res.status === 401) return false;
      return null;
    } catch {
      return null;
    }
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
      const ok = await accepts(token);
      if (ok === true) return set({ name: "garden" });
      if (ok === false) return askSetup();
      set({ name: "unreachable" });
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
          return set({ name: "garden" });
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
      const ok = await accepts(token);
      if (ok === true) {
        saveToken(token);
        return set({ name: "garden" });
      }
      set({ name: "recovery", params, status: ok === false ? "mismatch" : "error" });
    },
  };
}
