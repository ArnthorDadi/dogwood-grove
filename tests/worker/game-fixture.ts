// A garden in the real Worker and its real D1, for the game's tests.
import { env, SELF } from "cloudflare:test";
import { bytesToBase64, bytesToBase64Url } from "../../src/shared/encoding";
import { dayIn } from "../../src/shared/garden";
import { type Action, ActionResponse, ACTIONS, OwnerState } from "../../src/shared/schema";

export const BASE = "https://dogwood-grove.test";
// No DST and UTC+0 all year, so the garden's date is the UTC date.
export const TIMEZONE = "Atlantic/Reykjavik";
export const today = () => dayIn(TIMEZONE, Date.now());
export const randomToken = () => bytesToBase64Url(crypto.getRandomValues(new Uint8Array(32)));

const TABLES = ["access", "checkins", "plants", "yard", "purse", "stock", "found", "favours"];

/** Empties the garden and sets a new one up through the API. Returns its owner token. */
export async function freshGarden(): Promise<string> {
  await env.DB.batch(
    [...TABLES, "favour_menu"].map((table) => env.DB.prepare(`DELETE FROM ${table}`)),
  );
  const token = randomToken();
  const res = await SELF.fetch(`${BASE}/api/setup`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      token,
      timezone: TIMEZONE,
      kdf: "argon2id",
      kdf_salt: bytesToBase64(crypto.getRandomValues(new Uint8Array(16))),
      kdf_iterations: 3,
      kdf_memory_cost: 65536,
      kdf_parallelism: 1,
    }),
  });
  if (res.status !== 200) throw new Error(`setup answered ${res.status}`);
  return token;
}

const auth = (token: string) => ({ authorization: `Bearer ${token}` });

export const send = (token: string, action: Action) => {
  const { method, path } = ACTIONS[action.name];
  return SELF.fetch(`${BASE}${path}`, {
    method,
    headers: { "content-type": "application/json", ...auth(token) },
    body: JSON.stringify(action.body),
  });
};

/** Sends an action that has to go through, and returns its answer. */
export async function act(token: string, action: Action): Promise<ActionResponse> {
  const res = await send(token, action);
  if (res.status !== 200) throw new Error(`${action.name} answered ${res.status}`);
  return ActionResponse.parse(await res.json());
}

export async function ownerState(token: string): Promise<OwnerState> {
  const res = await SELF.fetch(`${BASE}/api/habits`, { headers: auth(token) });
  return OwnerState.parse(await res.json());
}

/** Every row of every game table, to show that a refused action wrote nothing. */
export async function everything(): Promise<unknown> {
  const results = await env.DB.batch(TABLES.map((t) => env.DB.prepare(`SELECT * FROM ${t}`)));
  return results.map((r) => r.results);
}

export const sql = (text: string, ...values: (string | number)[]) =>
  env.DB.prepare(text)
    .bind(...values)
    .run();
