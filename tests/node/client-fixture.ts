// A garden for client tests, answered the way the Worker would by the same rules.
import type { Fetch } from "../../src/client/api";
import { createOwnerStore, OWNER_TOKEN_KEY, type Screen } from "../../src/client/owner-store";
import { apply, newGarden, turnTo } from "../../src/shared/economy";
import { dayIn } from "../../src/shared/garden";
import { Action, ACTIONS, type OwnerState } from "../../src/shared/schema";

export const TOKEN = "t".repeat(43);
// 10:00 on 22 December 2026 in Reykjavik (UTC+0).
export const MORNING = Date.UTC(2026, 11, 22, 10);
export const DAY_MS = 86_400_000;

export const gardenBody = (over: Partial<OwnerState> = {}): OwnerState => ({
  ...newGarden({ timezone: "Atlantic/Reykjavik", day: "2026-12-22" }),
  ...over,
});

export const jsonRes = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

/** What a write carried. */
export const bodyOf = (init: RequestInit | undefined): unknown =>
  typeof init?.body === "string" ? JSON.parse(init.body) : null;

/** A store opened on `start`; `answer` replaces the Worker's answer to a write. */
export async function openStore(
  start: Partial<OwnerState> = {},
  answer?: (reply: () => Response) => Promise<Response>,
) {
  const clock = { now: MORNING };
  const server = { state: gardenBody(start) };
  const writes: { path: string; init: RequestInit }[] = [];
  let comeBack = () => {};
  const fetch: Fetch = (path, init) => {
    if (path === "/api/habits") return Promise.resolve(jsonRes(server.state));
    writes.push({ path, init });
    const reply = () => {
      const name = Object.entries(ACTIONS).find(
        ([, a]) => a.path === path && a.method === init.method,
      )?.[0];
      const action = Action.parse({ name, body: bodyOf(init) });
      const today = dayIn(server.state.owner.timezone, clock.now);
      const outcome = apply(turnTo(server.state, today), action);
      if (!outcome.ok) return jsonRes({}, 409);
      server.state = outcome.state;
      return jsonRes({ ok: true, state: outcome.state, events: outcome.events });
    };
    return answer === undefined ? Promise.resolve(reply()) : answer(reply);
  };
  const storage = new Map([[OWNER_TOKEN_KEY, TOKEN]]);
  const store = createOwnerStore({
    fetch,
    storage: { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => void storage.set(k, v) },
    now: () => clock.now,
    onReturn: (callback) => {
      comeBack = callback;
    },
  });
  await store.boot();
  return { store, writes, storage, clock, server, comeBack: () => comeBack() };
}

export const shown = (screen: Screen) => {
  if (screen.name !== "garden") throw new Error(`expected the garden, got ${screen.name}`);
  return screen;
};
