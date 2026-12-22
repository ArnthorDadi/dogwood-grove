import { env, SELF } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";
import { bytesToBase64, bytesToBase64Url, bytesToHex } from "../../src/shared/encoding";
import { addDays, dayIn, seasonFor } from "../../src/shared/garden";
import { CheckinResponse, HabitsResponse } from "../../src/shared/schema";

const BASE = "https://dogwood-grove.test";
// No DST and UTC+0 all year, so the garden's date is the UTC date.
const TIMEZONE = "Atlantic/Reykjavik";

const randomToken = () => bytesToBase64Url(crypto.getRandomValues(new Uint8Array(32)));

let token: string;
const today = () => dayIn(TIMEZONE, Date.now());

const checkin = (body: unknown, bearer: string | null = token) =>
  SELF.fetch(`${BASE}/api/checkin`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(bearer === null ? {} : { authorization: `Bearer ${bearer}` }),
    },
    body: JSON.stringify(body),
  });

const read = (day: string) => checkin({ habit_id: "core.read", day });

const habits = async () =>
  HabitsResponse.parse(
    await (
      await SELF.fetch(`${BASE}/api/habits`, { headers: { authorization: `Bearer ${token}` } })
    ).json(),
  );

const count = async (table: "checkins" | "plants") =>
  (await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first<{ n: number }>())?.n;

beforeEach(async () => {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM access"),
    env.DB.prepare("DELETE FROM checkins"),
    env.DB.prepare("DELETE FROM plants"),
  ]);
  token = randomToken();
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
  expect(res.status).toBe(200);
});

describe("idempotency: the primary key, not a check (G7, NFR-018, FR-023, FR-024)", () => {
  it("leaves one check-in, one plant at growth 1, and the same response after two identical posts", async () => {
    const first = await read(today());
    const second = await read(today());
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(await second.text()).toBe(await first.text());
    expect(await count("checkins")).toBe(1);
    expect(await count("plants")).toBe(1);
    const plant = await env.DB.prepare("SELECT growth FROM plants").first<{ growth: number }>();
    expect(plant?.growth).toBe(1);
  });

  it("stays at one row and one day of growth when the two posts race", async () => {
    await read(addDays(today(), -1));
    const [a, b] = await Promise.all([read(today()), read(today())]);
    expect(await a.text()).toBe(await b.text());
    expect(await count("checkins")).toBe(2);
    const plant = await env.DB.prepare("SELECT growth FROM plants").first<{ growth: number }>();
    expect(plant?.growth).toBe(2);
  });
});

describe("two days racing on one plot (FRD §7.2)", () => {
  it("grows one plant by both days, never two seedlings or a lost day", async () => {
    await Promise.all([read(addDays(today(), -1)), read(today())]);
    const { results } = await env.DB.prepare("SELECT growth FROM plants").all<{ growth: number }>();
    expect(results).toEqual([{ growth: 2 }]);
    expect(await count("checkins")).toBe(2);
  });

  it("repairs a plot whose plants lag its check-ins, on the next write", async () => {
    await read(addDays(today(), -1));
    // A check-in that, by some past fault, grew nothing.
    await env.DB.prepare("INSERT INTO checkins (habit_id, day, created_at) VALUES (?, ?, 0)")
      .bind("core.read", addDays(today(), -2))
      .run();
    await read(today());
    const plant = await env.DB.prepare("SELECT growth FROM plants").first<{ growth: number }>();
    expect(plant?.growth).toBe(2);
  });
});

describe("POST /api/checkin grows the plant on the habit's plot (FR-004, FR-007, FR-009, FR-019)", () => {
  it("plants a purple foxglove seedling on the first tap and answers per §8.2", async () => {
    const res = await read(today());
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = CheckinResponse.parse(await res.json());
    expect(body).toMatchObject({
      ok: true,
      plant: {
        plot_id: "plot.01",
        family: "foxglove",
        variety: "purple",
        stage: "seedling",
        growth: 1,
        matured_on: null,
        in_flower: false,
      },
      window: 1,
      crosses: [],
    });
    const row = await env.DB.prepare("SELECT * FROM checkins").first<Record<string, unknown>>();
    expect(row).toMatchObject({ habit_id: "core.read", day: today() });
    expect(typeof row?.["created_at"]).toBe("number");
  });

  it("grows one stage step per completed day, matures on the seventh, then starts a new plant", async () => {
    const start = addDays(today(), -7);
    const stages: string[] = [];
    for (let i = 0; i < 7; i++) {
      const body = CheckinResponse.parse(await (await read(addDays(start, i))).json());
      stages.push(body.plant.stage);
    }
    // A plant maturing in winter holds at bud until spring (R-14).
    const opened = seasonFor(today()) === "winter" ? "bud" : "bloom";
    expect(stages).toEqual(["seedling", "seedling", "sprout", "sprout", "bud", "bud", opened]);

    const mature = await env.DB.prepare("SELECT * FROM plants").first<Record<string, unknown>>();
    expect(mature).toMatchObject({ growth: 7, matured_on: today(), planted_on: start });

    const next = CheckinResponse.parse(await (await read(today())).json());
    expect(next.plant).toMatchObject({ variety: "white", growth: 1, stage: "seedling" });
    // The mature plant is kept (FR-009).
    expect(await count("plants")).toBe(2);
  });

  it("takes each new plant's variety from the family order, cycling (FR-019, FR-019a)", async () => {
    const start = addDays(today(), -21);
    for (let i = 0; i <= 21; i++) await read(addDays(start, i));
    const { results } = await env.DB.prepare("SELECT variety FROM plants ORDER BY id").all<{
      variety: string;
    }>();
    expect(results.map((r) => r.variety)).toEqual(["purple", "white", "pink", "purple"]);
  });

  it("counts only the last seven days in the window (FR-003)", async () => {
    await read(addDays(today(), -9));
    await read(addDays(today(), -6));
    const body = CheckinResponse.parse(await (await read(today())).json());
    expect(body.window).toBe(2);
  });
});

describe("GET /api/habits shows what was recorded, so a reload keeps it", () => {
  it("returns the window, the seven marks and the plants for Read, and nothing for the rest", async () => {
    await read(addDays(today(), -2));
    await read(today());
    const { habits: list } = await habits();
    const readHabit = list.find((h) => h.habit_id === "core.read");
    expect(readHabit).toMatchObject({
      window: 2,
      marks: [false, false, false, false, true, false, true],
      plants: [
        {
          family: "foxglove",
          variety: "purple",
          stage: "seedling",
          growth: 2,
          is_cross: false,
          planted_on: addDays(today(), -2),
          matured_on: null,
        },
      ],
    });
    for (const other of list.filter((h) => h.habit_id !== "core.read")) {
      expect(other).toMatchObject({ window: 0, plants: [] });
    }
  });
});

describe("what POST /api/checkin refuses", () => {
  it.each([
    ["a missing day", { habit_id: "core.read" }],
    ["a day that is not a date", { habit_id: "core.read", day: "2026-02-30" }],
    ["a timestamp", { habit_id: "core.read", day: "2026-12-22T10:00:00Z" }],
    ["an unknown habit", { habit_id: "core.nope", day: "2026-12-22" }],
    ["a client-chosen plant", { habit_id: "core.read", day: "2026-12-22", family: "iris" }],
    ["a client-chosen window", { habit_id: "core.read", day: "2026-12-22", window: 7 }],
  ])("refuses %s with 400 and writes nothing (FR-100, §8.4)", async (_name, body) => {
    const res = await checkin(body);
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: { code: "invalid_request" } });
    expect(await count("checkins")).toBe(0);
    expect(await count("plants")).toBe(0);
  });

  it("answers 401 without the owner token and 403 for a viewer token", async () => {
    expect((await checkin({ habit_id: "core.read", day: today() }, null)).status).toBe(401);
    expect((await checkin({ habit_id: "core.read", day: today() }, randomToken())).status).toBe(
      401,
    );
    const viewer = "0123456789ABCDEFGHJKMNPQRS";
    const hash = bytesToHex(
      new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(viewer))),
    );
    await env.DB.prepare("INSERT INTO access (token_hash, role) VALUES (?, 'viewer')")
      .bind(hash)
      .run();
    expect((await checkin({ habit_id: "core.read", day: today() }, viewer)).status).toBe(403);
    expect(await count("checkins")).toBe(0);
  });

  it("answers GET with 405 (FR-104)", async () => {
    expect((await SELF.fetch(`${BASE}/api/checkin`)).status).toBe(405);
  });
});
