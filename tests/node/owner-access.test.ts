import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import type { Fetch } from "../../src/client/api";
import {
  ARGON2_FALLBACK,
  ARGON2_PRIMARY,
  deriveForSetup,
  deriveToken,
} from "../../src/client/auth/kdf";
import { passphraseShortfall } from "../../src/client/auth/strength";
import { createOwnerStore, OWNER_TOKEN_KEY } from "../../src/client/owner-store";
import type { KdfParams } from "../../src/shared/schema";
import { SetupRequest } from "../../src/shared/schema";
import { RECOVERY } from "../worker/recovery-fixture";
import { gardenBody } from "./client-fixture";

const root = join(import.meta.dirname, "../..");

describe("the passphrase strength rule (FR-047)", () => {
  it.each([
    ["", "length"],
    ["short", "length"],
    ["elevenchars", "length"],
    ["twelvechars!", "classes"], // 12, two classes
    ["alllowercaseletter", "classes"], // 18, one class
    ["Twelvechars1", null], // 12, three classes
    ["twelve chars 1", null], // 14: lowercase, symbol (space), digit
    ["a sentence of twenty", null], // 20, any classes
    ["aaaaaaaaaaaaaaaaaaaa", null], // 20 of one letter: the rule says accept
    ["🌱🌱🌱🌱🌱🌱🌱🌱🌱🌱🌱", "length"], // 11 code points, 22 UTF-16 units
  ] as const)("%j → %s", (passphrase, expected) => {
    expect(passphraseShortfall(passphrase)).toBe(expected);
  });
});

const SALT = "AAECAwQFBgcICQoLDA0ODw==";
const fast: KdfParams = {
  kdf: "argon2id",
  kdf_salt: SALT,
  kdf_iterations: 2,
  kdf_memory_cost: 19 * 1024,
  kdf_parallelism: 1,
};

describe("deriving the owner token (FR-043, FR-046, FR-049)", () => {
  it("gives the same 43-character base64url token for the same passphrase and salt", async () => {
    const a = await deriveToken("a sentence of twenty", fast);
    const b = await deriveToken("a sentence of twenty", fast);
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(b).toBe(a);
  });

  it("gives another token for another salt or passphrase", async () => {
    const base = await deriveToken("a sentence of twenty", fast);
    expect(await deriveToken("a sentence of twentY", fast)).not.toBe(base);
    expect(
      await deriveToken("a sentence of twenty", { ...fast, kdf_salt: "DwAAAAAAAAAAAAAAAAAAAA==" }),
    ).not.toBe(base);
  });

  it("normalises the passphrase, so a composed and a decomposed é derive alike", async () => {
    const composed = "caf\u00e9 au lait at dawn";
    const decomposed = "cafe\u0301 au lait at dawn";
    expect(await deriveToken(composed, fast)).toBe(await deriveToken(decomposed, fast));
  });

  it("derives PBKDF2-SHA256 for a garden made with it", async () => {
    const token = await deriveToken("a sentence of twenty", {
      kdf: "pbkdf2-sha256",
      kdf_salt: SALT,
      kdf_iterations: 600_000,
      kdf_memory_cost: null,
      kdf_parallelism: null,
    });
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it("uses Q1's parameters with a fresh 16-byte salt, and passes the server's floor", async () => {
    const seen: KdfParams[] = [];
    const { token, params } = await deriveForSetup("a sentence of twenty", (_p, prm) => {
      seen.push(prm);
      return Promise.resolve("x".repeat(43));
    });
    expect(params).toMatchObject(ARGON2_PRIMARY);
    expect(Buffer.from(params.kdf_salt, "base64")).toHaveLength(16);
    expect(seen).toEqual([params]);
    expect(SetupRequest.safeParse({ token, timezone: "UTC", ...params }).success).toBe(true);
  });

  it("falls back to 19 MiB when 64 MiB cannot be allocated, with the same salt", async () => {
    const { params } = await deriveForSetup("a sentence of twenty", (_p, prm) => {
      if (prm.kdf_memory_cost === ARGON2_PRIMARY.kdf_memory_cost)
        throw new RangeError("out of memory");
      return Promise.resolve("x".repeat(43));
    });
    expect(params).toMatchObject(ARGON2_FALLBACK);
    expect(
      SetupRequest.safeParse({ token: "x".repeat(43), timezone: "UTC", ...params }).success,
    ).toBe(true);
  });

  it("falls back to 19 MiB when 64 MiB takes longer than 1.5 s (Q1)", async () => {
    let clock = 0;
    const seen: number[] = [];
    const { params } = await deriveForSetup(
      "a sentence of twenty",
      (_p, prm) => {
        seen.push(prm.kdf_memory_cost ?? 0);
        clock += prm.kdf_memory_cost === ARGON2_PRIMARY.kdf_memory_cost ? 1501 : 400;
        return Promise.resolve("x".repeat(43));
      },
      () => clock,
    );
    expect(seen).toEqual([ARGON2_PRIMARY.kdf_memory_cost, ARGON2_FALLBACK.kdf_memory_cost]);
    expect(params).toMatchObject(ARGON2_FALLBACK);
  });

  it("keeps a slow 64 MiB token when the fallback cannot run", async () => {
    let clock = 0;
    const { token, params } = await deriveForSetup(
      "a sentence of twenty",
      (_p, prm) => {
        if (prm.kdf_memory_cost === ARGON2_FALLBACK.kdf_memory_cost)
          return Promise.reject(new RangeError("no"));
        clock += 1501;
        return Promise.resolve("s".repeat(43));
      },
      () => clock,
    );
    expect({ token, params }).toMatchObject({ token: "s".repeat(43), params: ARGON2_PRIMARY });
  });

  it("keeps 64 MiB when it finishes within 1.5 s", async () => {
    let clock = 0;
    const { params } = await deriveForSetup(
      "a sentence of twenty",
      () => {
        clock += 1500;
        return Promise.resolve("x".repeat(43));
      },
      () => clock,
    );
    expect(params).toMatchObject(ARGON2_PRIMARY);
  });

  it("derives the recovery fixture's token from its passphrase and parameters (FR-058)", async () => {
    expect(await deriveToken(RECOVERY.passphrase, RECOVERY.params)).toBe(RECOVERY.token);
  });

  it("makes a different salt every time", async () => {
    const derive = () => Promise.resolve("x".repeat(43));
    const a = await deriveForSetup("a sentence of twenty", derive);
    const b = await deriveForSetup("a sentence of twenty", derive);
    expect(a.params.kdf_salt).not.toBe(b.params.kdf_salt);
  });
});

/** A fake Worker that records every request the client makes. */
function fakeWorker(routes: Record<string, (init: RequestInit) => Response>) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetch: Fetch = (url, init) => {
    calls.push({ url, init });
    const route = routes[`${init.method ?? "GET"} ${url}`];
    if (!route) return Promise.reject(new TypeError("network down"));
    return Promise.resolve(route(init));
  };
  return { fetch, calls };
}

const jsonRes = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function memoryStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  };
}

const PASSPHRASE = "a sentence of twenty letters";
const fakeDerive = (passphrase: string, params: KdfParams) =>
  Promise.resolve(
    Buffer.from(`${passphrase}|${params.kdf_salt}`)
      .toString("base64url")
      .slice(0, 43)
      .padEnd(43, "A"),
  );

describe("the owner's way in, as the client makes it (FR-043, FR-044, FR-055, FR-056, FR-058)", () => {
  const params: KdfParams = { ...ARGON2_PRIMARY, kdf_salt: SALT };

  it("sets up a new garden: the token in the body once, never the passphrase, never a URL", async () => {
    let posted: Record<string, unknown> = {};
    const worker = fakeWorker({
      "GET /api/setup": () => jsonRes({ kdf: null }),
      "POST /api/setup": (init) => {
        posted = JSON.parse(init.body as string) as Record<string, unknown>;
        return jsonRes({ ok: true });
      },
      "GET /api/habits": () => jsonRes(gardenBody()),
    });
    const storage = memoryStorage();
    const store = createOwnerStore({ fetch: worker.fetch, storage, derive: fakeDerive });
    await store.boot();
    expect(store.getSnapshot()).toEqual({ name: "setup", status: "idle" });

    await store.createGarden(PASSPHRASE, "Atlantic/Reykjavik");
    expect(store.getSnapshot()).toMatchObject({ name: "garden", pending: [], writeFailed: false });
    const token = storage.map.get(OWNER_TOKEN_KEY);
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);

    expect(Object.keys(posted).sort()).toEqual(
      [
        "kdf",
        "kdf_iterations",
        "kdf_memory_cost",
        "kdf_parallelism",
        "kdf_salt",
        "timezone",
        "token",
      ].sort(),
    );
    expect(posted["token"]).toBe(token);
    for (const call of worker.calls) {
      expect(call.url.startsWith("/api/")).toBe(true); // same origin only (FR-056)
      expect(call.url).not.toContain(String(token)); // never in a URL (FR-055)
      expect(JSON.stringify(call.init)).not.toContain(PASSPHRASE); // never sent (FR-044)
      expect(call.init.credentials).toBe("omit");
    }
  });

  it("does not set up with a weak passphrase", async () => {
    const worker = fakeWorker({ "GET /api/setup": () => jsonRes({ kdf: null }) });
    const store = createOwnerStore({
      fetch: worker.fetch,
      storage: memoryStorage(),
      derive: fakeDerive,
    });
    await store.boot();
    await store.createGarden("too short", "UTC");
    expect(worker.calls.map((c) => c.init.method)).toEqual(["GET"]);
  });

  it("moves to recovery when the garden already exists (409)", async () => {
    const worker = fakeWorker({
      "GET /api/setup": (() => {
        let n = 0;
        return () => jsonRes(n++ === 0 ? { kdf: null } : params);
      })(),
      "POST /api/setup": () => jsonRes({ error: { code: "conflict", message: "x" } }, 409),
    });
    const store = createOwnerStore({
      fetch: worker.fetch,
      storage: memoryStorage(),
      derive: fakeDerive,
    });
    await store.boot();
    await store.createGarden(PASSPHRASE, "UTC");
    expect(store.getSnapshot()).toEqual({ name: "recovery", params, status: "idle" });
  });

  it("stays on setup, passphrase kept, when the 409's follow-up question goes unanswered", async () => {
    const worker = fakeWorker({
      "GET /api/setup": (() => {
        let n = 0;
        return () => (n++ === 0 ? jsonRes({ kdf: null }) : jsonRes({}, 503));
      })(),
      "POST /api/setup": () => jsonRes({ error: { code: "conflict", message: "x" } }, 409),
    });
    const store = createOwnerStore({
      fetch: worker.fetch,
      storage: memoryStorage(),
      derive: fakeDerive,
    });
    await store.boot();
    await store.createGarden(PASSPHRASE, "UTC");
    expect(store.getSnapshot()).toEqual({ name: "setup", status: "error" });
  });

  it("shows the setup banner when the setup cannot be made", async () => {
    const worker = fakeWorker({ "GET /api/setup": () => jsonRes({ kdf: null }) });
    const store = createOwnerStore({
      fetch: worker.fetch,
      storage: memoryStorage(),
      derive: fakeDerive,
    });
    await store.boot();
    await store.createGarden(PASSPHRASE, "UTC");
    expect(store.getSnapshot()).toEqual({ name: "setup", status: "error" });
  });

  it("recovers on a new device: parameters from GET /api/setup, token in a Bearer header", async () => {
    const expected = await fakeDerive(PASSPHRASE, params);
    const worker = fakeWorker({
      "GET /api/setup": () => jsonRes(params),
      "GET /api/habits": (init) => {
        const auth = (init.headers as Record<string, string>)["authorization"];
        return auth === `Bearer ${expected}` ? jsonRes(gardenBody()) : jsonRes({}, 401);
      },
    });
    const storage = memoryStorage();
    const store = createOwnerStore({ fetch: worker.fetch, storage, derive: fakeDerive });
    await store.boot();
    expect(store.getSnapshot()).toMatchObject({ name: "recovery", status: "idle" });

    await store.recover("not the passphrase at all");
    expect(store.getSnapshot()).toMatchObject({ name: "recovery", status: "mismatch" });
    expect(storage.map.has(OWNER_TOKEN_KEY)).toBe(false);

    await store.recover(PASSPHRASE);
    expect(store.getSnapshot()).toMatchObject({ name: "garden", pending: [], writeFailed: false });
    expect(storage.map.get(OWNER_TOKEN_KEY)).toBe(expected);
    for (const call of worker.calls) {
      expect(call.url).not.toContain(expected);
      expect(JSON.stringify(call.init)).not.toContain(PASSPHRASE);
    }
  });

  it("keeps a stored token until the replacement works, and asks again on a 401", async () => {
    const worker = fakeWorker({
      "GET /api/habits": () => jsonRes({}, 401),
      "GET /api/setup": () => jsonRes(params),
    });
    const storage = memoryStorage({ [OWNER_TOKEN_KEY]: "old".padEnd(43, "A") });
    const store = createOwnerStore({ fetch: worker.fetch, storage, derive: fakeDerive });
    await store.boot();
    expect(store.getSnapshot()).toMatchObject({ name: "recovery" });
    await store.recover("not the passphrase at all");
    expect(storage.map.get(OWNER_TOKEN_KEY)).toBe("old".padEnd(43, "A"));
  });

  it("opens the garden with a stored token the server accepts", async () => {
    const worker = fakeWorker({ "GET /api/habits": () => jsonRes(gardenBody()) });
    const storage = memoryStorage({ [OWNER_TOKEN_KEY]: "t".repeat(43) });
    const store = createOwnerStore({ fetch: worker.fetch, storage, derive: fakeDerive });
    await store.boot();
    expect(store.getSnapshot()).toMatchObject({ name: "garden", pending: [], writeFailed: false });
  });

  it("never shows a passphrase field when GET /api/setup cannot be reached", async () => {
    const store = createOwnerStore({
      fetch: fakeWorker({}).fetch,
      storage: memoryStorage(),
      derive: fakeDerive,
    });
    await store.boot();
    expect(store.getSnapshot()).toEqual({ name: "unreachable" });
  });
});

function sourceFiles(dir: string): string[] {
  return readdirSync(join(root, dir)).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(join(root, path)).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

describe("where the passphrase and the token may go (FR-044, FR-055, FR-057)", () => {
  it("never names the passphrase in the Worker", () => {
    for (const file of sourceFiles("src/worker")) {
      const code = readFileSync(join(root, file), "utf8").replace(
        /\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,
        "",
      );
      expect(code, file).not.toMatch(/passphrase/i);
    }
  });

  it("keeps the passphrase to the derivation, the store's actions and the screens", () => {
    const allowed = ["src/client/auth/", "src/client/owner-store.ts", "src/client/screens/"];
    for (const file of sourceFiles("src")) {
      const code = readFileSync(join(root, file), "utf8").replace(
        /\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,
        "",
      );
      if (!/passphrase/i.test(code)) continue;
      expect(
        allowed.some((a) => relative(root, join(root, file)).startsWith(a)),
        file,
      ).toBe(true);
    }
  });

  it("never logs, and never builds an /api URL from a value", () => {
    for (const file of sourceFiles("src/client")) {
      const code = readFileSync(join(root, file), "utf8");
      expect(code, file).not.toMatch(/console\.|[?&]token=|["'`]\/api\/[^"'`]*\$\{/);
    }
  });

  it("depends on no auth library", () => {
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as Record<
      string,
      Record<string, string>
    >;
    const names = Object.keys({ ...pkg["dependencies"], ...pkg["devDependencies"] });
    expect(
      names.filter((n) => /next-auth|^auth\.js$|^@clerk\/|^@supabase\/|^firebase/.test(n)),
    ).toEqual([]);
  });
});
