import { env, SELF } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";
import { bytesToHex } from "../../src/shared/encoding";
import { addDays } from "../../src/shared/garden";
import { type Action, ACTIONS, type ActionName, ErrorBody } from "../../src/shared/schema";
import { act, BASE, everything, freshGarden, ownerState, send, sql, today } from "./game-fixture";

let token: string;
beforeEach(async () => {
  token = await freshGarden();
});

const tell = (day = today(), habit_id = "core.read"): Action => ({
  name: "tell",
  body: { habit_id, day },
});
const untell = (day = today()): Action => ({
  name: "untell",
  body: { habit_id: "core.read", day },
});
const water = (...plots: ("plot.01" | "plot.02")[]): Action => ({
  name: "water",
  body: { plots, day: today() },
});
const plot: Action = { name: "plot", body: {} };
const checkins = async () =>
  (await env.DB.prepare("SELECT habit_id, day FROM checkins ORDER BY day").all()).results;

/** The action is refused with a 409 and no row anywhere changes. */
async function refused(action: Action) {
  const before = await everything();
  const res = await send(token, action);
  expect(res.status).toBe(409);
  expect(ErrorBody.parse(await res.json()).error.code).toBe("conflict");
  expect(await everything()).toEqual(before);
}

/** Plants standing in the first plots, with the liters given. */
async function standing(...plants: [kind: string, liters: number][]) {
  await sql("UPDATE yard SET plots_open = ?", plants.length);
  for (const [i, [kind, liters]] of plants.entries()) {
    await sql(
      "INSERT INTO plants (plot_id, kind, planted_on, water) VALUES (?, ?, ?, ?)",
      `plot.0${i + 1}`,
      kind,
      addDays(today(), -3),
      liters,
    );
  }
}

describe("telling him (G7, NFR-018, FR-023, FR-024, FR-027, FR-037)", () => {
  it("pays once for two identical posts, one after the other or racing", async () => {
    expect((await act(token, tell())).events).toEqual([{ type: "told", habit_id: "core.read" }]);
    expect((await act(token, tell())).events).toEqual([]);
    await Promise.all([1, 2, 3].map(() => act(token, tell(today(), "core.cook"))));
    expect((await ownerState(token)).purse).toEqual({ water: 3, coins: 10, hearts: 0 });
    expect(await checkins()).toHaveLength(2);
  });

  it("stores the day of the tap, and shows today's habits only (FR-039)", async () => {
    const yesterday = addDays(today(), -1);
    const { state } = await act(token, tell(yesterday));
    expect(await checkins()).toEqual([{ habit_id: "core.read", day: yesterday }]);
    expect(state.today).toEqual([]);
    expect(state.purse.coins).toBe(5);
    await refused(tell(addDays(today(), -2)));
    await refused(tell(addDays(today(), 2)));
  });

  it("takes a habit back only today, and only while its liter and coins are there", async () => {
    const before = await ownerState(token);
    await act(token, tell());
    expect((await act(token, untell())).state).toEqual(before);
    expect(await checkins()).toEqual([]);
    await act(token, tell());
    await sql("UPDATE purse SET water = 0");
    await refused(untell());
    await act(token, tell(addDays(today(), -1)));
    await refused(untell(addDays(today(), -1)));
  });

  it("answers 400 to a habit that does not exist", async () => {
    expect((await send(token, tell(today(), "core.x"))).status).toBe(400);
    expect(await checkins()).toEqual([]);
  });
});

describe("a first garden, played through the API (R-36)", () => {
  it("goes from his coins to a bloom, and every answer is what a fresh read gives", async () => {
    await act(token, { name: "gift", body: { which: "coins" } });
    await refused({ name: "gift", body: { which: "coins" } });
    await refused({ name: "gift", body: { which: "seed" } });
    await act(token, plot);
    await act(token, {
      name: "plant",
      body: { plot: "plot.01", kind: "marigold-french", day: today(), buy: true },
    });
    const first = await act(token, water("plot.01"));
    expect(first.state).toMatchObject({
      purse: { water: 0, coins: 0, hearts: 0 },
      plots: [
        {
          id: "plot.01",
          plant: { kind: "marigold-french", water: 1, watered_today: true, stage: "bud" },
        },
      ],
    });
    await act(token, tell());
    await refused(water("plot.01"));

    await sql("UPDATE plants SET watered_on = ?", addDays(today(), -1));
    const { state, events } = await act(token, water("plot.01"));
    expect(events).toEqual([
      { type: "watered", plot: "plot.01", kind: "marigold-french" },
      { type: "bloomed", plot: "plot.01", kind: "marigold-french", hearts: 1, first: true },
      { type: "goal", id: "first-bloom", hearts: 3 },
    ]);
    expect(state).toMatchObject({
      purse: { water: 0, coins: 5, hearts: 4 },
      collection: ["marigold-french"],
      seasons: ["spring"],
      goals: ["first-bloom"],
    });
    expect(await ownerState(token)).toEqual(state);

    const seed = await act(token, { name: "gift", body: { which: "seed" } });
    expect(seed.state.seeds).toEqual({ "bluebell-english": 1 });
    const gathered = await act(token, {
      name: "gather",
      body: { plot: "plot.01", day: today(), replant: false },
    });
    expect(gathered.state).toMatchObject({
      flowers: { "marigold-french": 1 },
      collection: ["marigold-french"],
      goals: ["first-bloom"],
      plots: [{ id: "plot.01", plant: null }],
    });
    const rows = await env.DB.prepare("SELECT gathered_on FROM plants").all();
    expect(rows.results).toEqual([{ gathered_on: today() }]);
  });
});

describe("requests that arrive together (FR-135)", () => {
  it("cannot both buy with coins for one", async () => {
    await sql("UPDATE purse SET coins = 6");
    const seed: Action = { name: "seed", body: { kind: "marigold-french" } };
    const answers = await Promise.all([send(token, seed), send(token, seed), send(token, seed)]);
    expect(answers.map((r) => r.status).sort()).toEqual([200, 409, 409]);
    expect(await ownerState(token)).toMatchObject({
      purse: { coins: 0 },
      seeds: { "marigold-french": 1 },
    });
  });

  it("lose nothing when both are allowed", async () => {
    await sql("UPDATE purse SET coins = 100");
    await Promise.all([
      act(token, plot),
      act(token, tell()),
      act(token, { name: "seed", body: { kind: "marigold-french" } }),
      act(token, { name: "seed", body: { kind: "marigold-french" } }),
    ]);
    const state = await ownerState(token);
    expect(state.purse).toMatchObject({ water: 2, coins: 100 - 10 + 5 - 12 });
    expect(state.seeds).toEqual({ "marigold-french": 2 });
    expect(state.plots).toHaveLength(1);
  });

  it("water a plant once, and pay a bloom and its goal once", async () => {
    await standing(["marigold-french", 1]);
    await sql("UPDATE purse SET water = 5");
    const answers = await Promise.all([1, 2, 3].map(() => send(token, water("plot.01"))));
    expect(answers.map((r) => r.status).sort()).toEqual([200, 409, 409]);
    expect((await ownerState(token)).purse).toEqual({ water: 4, coins: 0, hearts: 4 });
  });

  it("pay a crafted kind's first bloom once, when two of them bloom together (R-18)", async () => {
    await standing(["lantern-bell", 4], ["lantern-bell", 4]);
    await sql("UPDATE purse SET water = 2");
    await Promise.all([act(token, water("plot.01")), act(token, water("plot.02"))]);
    // 3 for each bloom and 3 for the first; the goals add 3, 2 and 5.
    expect((await ownerState(token)).purse.hearts).toBe(9 + 10);
  });
});

describe("the shop, the bench and the bag", () => {
  it("opens the next plot and paints a roof at their prices (FR-132, FR-133)", async () => {
    await sql("UPDATE purse SET coins = 85");
    await act(token, plot);
    await act(token, plot);
    const paint: Action = { name: "paint", body: { part: "garden", color: "dusk" } };
    await refused(paint); // no recipe yet
    await sql(
      "INSERT INTO found (what, id, found_on) VALUES ('recipe', 'lantern-bell', ?)",
      today(),
    );
    const { state } = await act(token, paint);
    expect(state.roofs).toEqual({ house: "clay", garden: "dusk" });
    expect(state.purse.coins).toBe(0);
    await refused(paint);
  });

  it("crafts a seed from two flowers, and refuses what is no recipe (FR-142, FR-143)", async () => {
    for (const kind of ["marigold-french", "bluebell-english", "perennial-lavender"])
      await sql("INSERT INTO stock (item, kind, count) VALUES ('flower', ?, 1)", kind);
    const craft = (a: string, b: string) =>
      ({ name: "craft", body: ACTIONS.craft.body.parse({ a, b }) }) as const;
    await refused(craft("marigold-french", "bluebell-english")); // no coins
    await sql("UPDATE purse SET coins = 10");
    await refused(craft("marigold-french", "perennial-lavender"));
    await refused(craft("marigold-french", "iris-violet"));
    const { state, events } = await act(token, craft("marigold-french", "bluebell-english"));
    expect(events).toEqual([{ type: "crafted", kind: "lantern-bell", first: true }]);
    expect(state).toMatchObject({
      purse: { coins: 0 },
      seeds: { "lantern-bell": 1 },
      flowers: { "perennial-lavender": 1 },
      recipes: ["lantern-bell"],
    });
  });

  it("replants with a seed from the bag, then with coins, then not at all (FR-141)", async () => {
    const replant: Action = {
      name: "gather",
      body: { plot: "plot.01", day: today(), replant: true },
    };
    await standing(["marigold-french", 2]);
    const bloom = () => sql("UPDATE plants SET water = 2, bloomed_on = ?", today());
    await bloom();
    await sql("INSERT INTO stock (item, kind, count) VALUES ('seed', 'marigold-french', 1)");
    expect((await act(token, replant)).state.seeds).toEqual({});
    await bloom();
    await sql("UPDATE purse SET coins = 6");
    const { state } = await act(token, replant);
    expect(state.purse.coins).toBe(0);
    expect(state.plots[0]?.plant).toMatchObject({ water: 0, stage: "seedling" });
    await bloom();
    await refused(replant);
  });
});

describe("favours and the bouquet (R-33, R-34)", () => {
  const favour: Action = { name: "favour", body: { favour_id: "test-one", day: today() } };

  it("takes the price once, leaves a ticket and quotes his line (FR-154 to FR-156)", async () => {
    await sql(
      `INSERT INTO favour_menu (id, title, price, phone_line, position)
       VALUES ('test-one', 'First test title', 7, 'First test line.', 1)`,
    );
    await refused(favour);
    await sql("UPDATE purse SET hearts = 7");
    const picked = await act(token, favour);
    expect(picked.events).toEqual([
      { type: "picked", favour_id: "test-one", line: "First test line." },
    ]);
    expect(picked.state.purse.hearts).toBe(0);
    expect(JSON.stringify(picked.state)).not.toContain("First test line.");
    const id = picked.state.tickets[0]?.id ?? 0;
    const done = await act(token, { name: "happened", body: { id, done: true } });
    expect(done.state.tickets).toEqual([
      { id, favour_id: "test-one", picked_on: today(), done: true },
    ]);
    const undone = await act(token, { name: "happened", body: { id, done: false } });
    expect(undone.state).toEqual(picked.state);
    await refused({ name: "happened", body: { id: id + 1, done: true } });
  });

  it("stores his wish with the day's first write, keeps it, and takes the flowers (FR-159)", async () => {
    const shop = ["marigold-french", "bluebell-english", "iris-violet", "tomato-beefsteak"];
    for (const kind of [...shop, "lantern-bell"])
      await sql(
        `INSERT INTO plants (plot_id, kind, planted_on, water, bloomed_on, gathered_on)
         VALUES ('plot.01', ?1, ?2, 9, ?2, ?2)`,
        kind,
        today(),
      );
    const { wish } = await ownerState(token);
    if (wish === null) throw new Error("no wish");
    const stored = async () =>
      (await env.DB.prepare("SELECT wish FROM purse").first<{ wish: string | null }>())?.wish;
    expect(await stored()).toBeNull(); // a read writes nothing
    await act(token, tell());
    expect(await stored()).toBe(wish.join(","));

    const give: Action = { name: "bouquet", body: { day: today() } };
    for (const kind of wish.slice(1))
      await sql("INSERT INTO stock (item, kind, count) VALUES ('flower', ?, 1)", kind);
    await refused(give);
    await sql("INSERT INTO stock (item, kind, count) VALUES ('flower', ?, 2)", wish[0] ?? "");
    const hearts = (await ownerState(token)).purse.hearts;
    const { state } = await act(token, give);
    expect(state).toMatchObject({ wish: null, vase: wish, flowers: { [wish[0] ?? ""]: 1 } });
    expect(state.purse.hearts).toBeGreaterThanOrEqual(hearts + 4);
    expect((await ownerState(token)).wish).toBeNull(); // the next one is for tomorrow
    await sql("UPDATE purse SET bouquet_on = ?", addDays(today(), -1));
    const next = (await ownerState(token)).wish;
    expect([...(next ?? [])].sort()).not.toEqual([...wish].sort());
  });
});

describe("who may write, and what (FR-100, FR-102, FR-104, FR-136)", () => {
  const bodies: Record<ActionName, unknown> = {
    tell: { habit_id: "core.read", day: today() },
    untell: { habit_id: "core.read", day: today() },
    water: { plots: ["plot.01"], day: today() },
    plant: { plot: "plot.01", kind: "iris-violet", day: today(), buy: true },
    gather: { plot: "plot.01", day: today(), replant: false },
    seed: { kind: "iris-violet" },
    plot: {},
    paint: { part: "house", color: "dusk" },
    craft: { a: "iris-violet", b: "marigold-french" },
    gift: { which: "coins" },
    bouquet: { day: today() },
    favour: { favour_id: "a", day: today() },
    happened: { id: 1, done: true },
  };
  let name: ActionName;
  for (name in ACTIONS) {
    const { method, path } = ACTIONS[name];
    const body = bodies[name];
    const post = (headers: Record<string, string>, sent: unknown) =>
      SELF.fetch(`${BASE}${path}`, { method, headers, body: JSON.stringify(sent) });

    it(`${method} ${path}: 401 with no token, 403 for a viewer, 400 with an amount`, async () => {
      const viewer = "0123456789ABCDEFGHJKMNPQRS";
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(viewer));
      await sql(
        "INSERT INTO access (token_hash, role) VALUES (?, 'viewer')",
        bytesToHex(new Uint8Array(digest)),
      );
      const before = await everything();
      expect((await post({}, body)).status).toBe(401);
      expect((await post({ authorization: `Bearer ${viewer}` }, body)).status).toBe(403);
      const owner = { authorization: `Bearer ${token}` };
      for (const extra of [{ coins: 99 }, { price: 0 }, { stage: "bloom" }, { hearts: 1 }]) {
        expect((await post(owner, { ...Object(body), ...extra })).status).toBe(400);
      }
      expect(await everything()).toEqual(before);
    });
  }

  it.each([
    ["a missing day", { habit_id: "core.read" }],
    ["a day that is not a date", { habit_id: "core.read", day: "2026-02-30" }],
    ["a timestamp", { habit_id: "core.read", day: `${today()}T10:00:00Z` }],
    ["an unknown habit", { habit_id: "core.nope", day: today() }],
  ])("refuses %s with 400 and writes nothing (FR-100, §8.4)", async (_name, body) => {
    const before = await everything();
    const res = await SELF.fetch(`${BASE}/api/checkin`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    expect(res.status).toBe(400);
    expect(ErrorBody.parse(await res.json()).error.code).toBe("invalid_request");
    expect(await everything()).toEqual(before);
  });

  it("answers about tomorrow when her phone is already there (FR-037, FR-038)", async () => {
    const tomorrow = addDays(today(), 1);
    const told = await act(token, tell(tomorrow));
    expect(told.state).toMatchObject({ day: tomorrow, today: ["core.read"] });
    expect((await act(token, untell(tomorrow))).state.today).toEqual([]);
  });

  it("opens a plot with no body at all (§8.1), and answers 405 to a method it lacks", async () => {
    await sql("UPDATE purse SET coins = 10");
    const headers = { authorization: `Bearer ${token}` };
    const url = `${BASE}/api/shop/plot`;
    expect((await SELF.fetch(url, { method: "POST", headers })).status).toBe(200);
    expect((await SELF.fetch(url, { method: "DELETE", headers })).status).toBe(405);
  });
});
