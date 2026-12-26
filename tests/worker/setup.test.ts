import { env, SELF } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";
import { bytesToBase64, bytesToBase64Url, bytesToHex } from "../../src/shared/encoding";
import { newGarden } from "../../src/shared/economy";
import { ErrorBody, OwnerState, SetupState } from "../../src/shared/schema";
import { RECOVERY } from "./recovery-fixture";

const BASE = "https://dogwood-grove.test";

const randomToken = () => bytesToBase64Url(crypto.getRandomValues(new Uint8Array(32)));
const sha256 = async (s: string) =>
  bytesToHex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))));

const validSetup = (token = randomToken()) => ({
  token,
  timezone: "Atlantic/Reykjavik",
  kdf: "argon2id",
  kdf_salt: bytesToBase64(crypto.getRandomValues(new Uint8Array(16))),
  kdf_iterations: 3,
  kdf_memory_cost: 65536,
  kdf_parallelism: 1,
});

const post = (path: string, body: unknown) =>
  SELF.fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const getWith = (path: string, token?: string) =>
  SELF.fetch(`${BASE}${path}`, token ? { headers: { authorization: `Bearer ${token}` } } : {});

const accessRows = () => env.DB.prepare("SELECT * FROM access").all<Record<string, unknown>>();

beforeEach(async () => {
  await env.DB.prepare("DELETE FROM access").run();
});

describe("GET /api/setup (FR-058, FR-059)", () => {
  it("answers { kdf: null } before setup, never cached", async () => {
    const res = await getWith("/api/setup");
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ kdf: null });
  });

  it("answers only the KDF parameters after setup: no token, hash or timezone", async () => {
    const setup = validSetup();
    await post("/api/setup", setup);
    const body = await (await getWith("/api/setup")).json();
    expect(body).toEqual({
      kdf: setup.kdf,
      kdf_salt: setup.kdf_salt,
      kdf_iterations: setup.kdf_iterations,
      kdf_memory_cost: setup.kdf_memory_cost,
      kdf_parallelism: setup.kdf_parallelism,
    });
    expect(SetupState.safeParse(body).success).toBe(true);
  });
});

describe("recovery in a fresh context (FR-058)", () => {
  it("hands back the parameters that re-derive a token /api/habits accepts", async () => {
    // Setup, as her first device made it. The node project proves this
    // passphrase and these parameters derive RECOVERY.token with Argon2id.
    const made = await post("/api/setup", {
      token: RECOVERY.token,
      timezone: "Atlantic/Reykjavik",
      ...RECOVERY.params,
    });
    expect(made.status).toBe(200);

    // A new device: nothing stored, only the passphrase in her head.
    const res = await SELF.fetch(`${BASE}/api/setup`);
    expect(await res.json()).toEqual(RECOVERY.params);
    expect((await getWith("/api/habits", RECOVERY.token)).status).toBe(200);
  });
});

describe("POST /api/setup (FR-045, FR-046)", () => {
  it("stores the token's SHA-256 hash with the KDF parameters, never the token", async () => {
    const setup = validSetup();
    const res = await post("/api/setup", setup);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });

    const { results } = await accessRows();
    expect(results).toHaveLength(1);
    const row = results[0];
    expect(row).toMatchObject({
      token_hash: await sha256(setup.token),
      role: "owner",
      kdf: "argon2id",
      kdf_salt: setup.kdf_salt,
      kdf_iterations: 3,
      kdf_memory_cost: 65536,
      kdf_parallelism: 1,
      timezone: "Atlantic/Reykjavik",
      revoked_at: null,
    });
    // FR-051's method, applied to the owner token: the plaintext is nowhere.
    expect(JSON.stringify(results)).not.toContain(setup.token);
  });

  it("refuses a second setup with 409 and changes nothing", async () => {
    const first = validSetup();
    await post("/api/setup", first);
    const res = await post("/api/setup", validSetup());
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ error: { code: "conflict" } });
    const { results } = await accessRows();
    expect(results).toHaveLength(1);
    expect(results[0]?.token_hash).toBe(await sha256(first.token));
  });

  it("leaves one owner row when two setups arrive at once", async () => {
    const responses = await Promise.all([
      post("/api/setup", validSetup()),
      post("/api/setup", validSetup()),
      post("/api/setup", validSetup()),
    ]);
    expect(responses.map((r) => r.status).sort()).toEqual([200, 409, 409]);
    expect((await accessRows()).results).toHaveLength(1);
  });

  it.each([
    ["a body that is not JSON", "{"],
    [
      "a missing field",
      (() => {
        const body: Partial<ReturnType<typeof validSetup>> = validSetup();
        delete body.timezone;
        return body;
      })(),
    ],
    ["a passphrase field", { ...validSetup(), passphrase: "correct horse battery staple" }],
    ["a short token", { ...validSetup(), token: "abc" }],
    ["an unknown timezone", { ...validSetup(), timezone: "Mars/Olympus" }],
    ["a UTC offset in place of a zone name", { ...validSetup(), timezone: "+05:00" }],
    ["a 15-byte salt", { ...validSetup(), kdf_salt: bytesToBase64(new Uint8Array(15)) }],
    ["an unknown KDF", { ...validSetup(), kdf: "md5" }],
    ["a cheap Argon2id", { ...validSetup(), kdf_memory_cost: 1024 }],
    ["Argon2id without its memory cost", { ...validSetup(), kdf_memory_cost: null }],
    [
      "a cheap PBKDF2",
      {
        ...validSetup(),
        kdf: "pbkdf2-sha256",
        kdf_iterations: 1000,
        kdf_memory_cost: null,
        kdf_parallelism: null,
      },
    ],
  ])("refuses %s with 400, the fixed error shape and no row (FR-100)", async (_name, body) => {
    const res = await post("/api/setup", body);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: { code: "invalid_request", message: "That request wasn't understood." },
    });
    expect((await accessRows()).results).toHaveLength(0);
  });

  it("accepts PBKDF2-SHA256 at 600,000 iterations", async () => {
    const res = await post("/api/setup", {
      ...validSetup(),
      kdf: "pbkdf2-sha256",
      kdf_iterations: 600_000,
      kdf_memory_cost: null,
      kdf_parallelism: null,
    });
    expect(res.status).toBe(200);
  });

  it("answers another method with 405 (FR-104)", async () => {
    const res = await SELF.fetch(`${BASE}/api/setup`, { method: "PUT" });
    expect(res.status).toBe(405);
  });
});

describe("tokens and errors (FR-045, FR-055, FR-102, FR-103, FR-105)", () => {
  it("lets the owner token in and turns a viewer token away with 403", async () => {
    const setup = validSetup();
    await post("/api/setup", setup);

    const owner = await getWith("/api/habits", setup.token);
    expect(owner.status).toBe(200);
    expect(owner.headers.get("cache-control")).toBe("no-store");
    const habits = OwnerState.parse(await owner.json());
    expect(habits).toEqual(newGarden({ timezone: "Atlantic/Reykjavik", day: habits.day }));

    // A viewer token is 26 Crockford Base32 characters (FR-050).
    const crockford = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
    const viewer = Array.from(
      crypto.getRandomValues(new Uint8Array(26)),
      (b) => crockford[b % 32],
    ).join("");
    await env.DB.prepare("INSERT INTO access (token_hash, role) VALUES (?, 'viewer')")
      .bind(await sha256(viewer))
      .run();
    const res = await getWith("/api/habits", viewer);
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ error: { code: "forbidden" } });
  });

  it("answers 401 with no token, an unknown token, a revoked token, or a token in the URL", async () => {
    const setup = validSetup();
    await post("/api/setup", setup);
    expect((await getWith("/api/habits")).status).toBe(401);
    expect((await getWith("/api/habits", randomToken())).status).toBe(401);
    expect((await SELF.fetch(`${BASE}/api/habits?token=${setup.token}`)).status).toBe(401);
    expect(
      (await SELF.fetch(`${BASE}/api/habits`, { headers: { authorization: setup.token } })).status,
    ).toBe(401);

    await env.DB.prepare("UPDATE access SET revoked_at = 1").run();
    expect((await getWith("/api/habits", setup.token)).status).toBe(401);
  });

  it("gives an unknown path and an unknown token the same body", async () => {
    const unknownPath = await getWith("/api/nope");
    const unknownToken = await getWith("/api/habits", randomToken());
    expect(unknownPath.status).toBe(404);
    expect(unknownToken.status).toBe(401);
    expect(await unknownPath.text()).toBe(await unknownToken.text());
  });

  it("draws every error body's code from the fixed enum, with nothing internal in it", async () => {
    const responses = [
      await getWith("/api/nope"),
      await getWith("/api/habits"),
      await post("/api/setup", "{"),
      await SELF.fetch(`${BASE}/api/setup`, { method: "DELETE" }),
    ];
    await post("/api/setup", validSetup());
    responses.push(await post("/api/setup", validSetup()));
    for (const res of responses) {
      const text = await res.text();
      expect(ErrorBody.safeParse(JSON.parse(text)).success).toBe(true);
      expect(text).not.toMatch(/trace|sqlite|SQLITE|at Object\.|access|token_hash/);
    }
  });
});
