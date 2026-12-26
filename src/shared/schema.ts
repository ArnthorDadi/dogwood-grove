/**
 * The endpoint contracts (FRD §8), the one module both the client and the
 * Worker import (FR-101). Every request body is parsed with these before any
 * handler logic runs (FR-100).
 */
import { z } from "zod";
import { GOAL_IDS } from "./definitions/goals";
import { KINDS, RECIPE_IDS } from "./definitions/kinds";
import { PLOTS } from "./definitions/plots";
import { errorStatus, type ErrorCode } from "./errors";
import { SEASONS, STAGES } from "./garden";

/** The owner token: 32 bytes from the KDF, base64url without padding. */
export const OwnerToken = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

/** A token as it arrives in `Authorization: Bearer`: owner (43) or viewer (26). */
export const BearerToken = z.string().regex(/^[A-Za-z0-9_-]{26,43}$/);

/** 16 bytes of salt from `crypto.getRandomValues()`, base64 (FR-046). */
export const KdfSalt = z.string().regex(/^[A-Za-z0-9+/]{22}==$/);

export const KdfName = z.enum(["argon2id", "pbkdf2-sha256"]);
export type KdfName = z.infer<typeof KdfName>;

/** An IANA zone name the runtime knows (R-24). */
export const Timezone = z
  .string()
  .min(1)
  .max(64)
  // An IANA zone name (§8.1), never a bare UTC offset such as "+05:00".
  .regex(/^[A-Za-z][A-Za-z0-9_+\-/]*$/)
  .refine((zone) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: zone });
      return true;
    } catch {
      return false;
    }
  });

/**
 * The cost floors the server accepts, so a setup can never store a cheap
 * derivation (FR-049). Argon2id: FRD §10 Q1 (64 MiB, t = 3; the fallback is
 * 19 MiB, t = 2). PBKDF2-SHA256: 600,000 iterations (Q1's listed option).
 * Memory is in KiB, as hash-wasm takes it.
 */
export const KDF_FLOOR = {
  argon2id: { iterations: 2, memoryKiB: 19 * 1024, parallelism: 1 },
  "pbkdf2-sha256": { iterations: 600_000 },
} as const;

const KdfParamsShape = z.strictObject({
  kdf: KdfName,
  kdf_salt: KdfSalt,
  kdf_iterations: z.int().min(1).max(10_000_000),
  kdf_memory_cost: z
    .int()
    .min(1)
    .max(4 * 1024 * 1024)
    .nullable(),
  kdf_parallelism: z.int().min(1).max(16).nullable(),
});

function meetsFloor(p: z.infer<typeof KdfParamsShape>): boolean {
  if (p.kdf === "argon2id") {
    const floor = KDF_FLOOR.argon2id;
    return (
      p.kdf_iterations >= floor.iterations &&
      p.kdf_memory_cost !== null &&
      p.kdf_memory_cost >= floor.memoryKiB &&
      p.kdf_parallelism !== null &&
      p.kdf_parallelism >= floor.parallelism
    );
  }
  return (
    p.kdf_iterations >= KDF_FLOOR["pbkdf2-sha256"].iterations &&
    p.kdf_memory_cost === null &&
    p.kdf_parallelism === null
  );
}

/** The KDF identifier, salt and cost a device needs to derive the token again. */
export const KdfParams = KdfParamsShape.refine(meetsFloor);
export type KdfParams = z.infer<typeof KdfParams>;

/** `POST /api/setup` (§8.1). The token is the derived value, never the passphrase. */
export const SetupRequest = z
  .strictObject({
    token: OwnerToken,
    timezone: Timezone,
    ...KdfParamsShape.shape,
  })
  .refine(meetsFloor);
export type SetupRequest = z.infer<typeof SetupRequest>;

/** `GET /api/setup` (§8.2): `{ kdf: null }` before setup, the parameters after. */
export const SetupState = z.union([z.strictObject({ kdf: z.null() }), KdfParams]);
export type SetupState = z.infer<typeof SetupState>;

/** `POST /api/setup` success (§8.2). */
export const SetupOk = z.strictObject({ ok: z.literal(true) });

/** A calendar day in the owner's timezone, `YYYY-MM-DD` (R-24). */
export const Day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  // A real calendar date: 2026-02-30 is refused. Zod 4 runs a refinement even
  // after the regex fails, so this must not throw on any string.
  .refine((day) => {
    const date = new Date(`${day}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(day);
  });

const KindName = z.enum(KINDS.map((kind) => kind.id));
const RecipeName = z.enum(RECIPE_IDS);
const PlotName = z.enum(PLOTS);
const StageName = z.enum(STAGES);
const SeasonName = z.enum(SEASONS);
const GoalName = z.enum(GOAL_IDS);
const RoofPartName = z.enum(["house", "garden"]);
const PaintName = z.enum(["clay", "teal", "dusk", "lantern", "grass", "soil"]);
const GiftName = z.enum(["coins", "seed"]);

/**
 * A habit id as it travels, checked by shape only. The habit list itself lives
 * in definitions/habits.ts, which this module never imports, so nothing that
 * reaches the partner's route carries it (FR-013); the handler looks the id up.
 */
export const HabitIdShape = z.string().regex(/^(core|bonus)\.[a-z-]{1,40}$/);

/** A favour's id, by shape only: the list is private (invariant 15). */
export const FavourId = z.string().regex(/^[a-z0-9-]{1,40}$/);

const balance = z.int().min(0);
const bag = z.partialRecord(KindName, z.int().min(1)).readonly();

/** A plant on her own page (§8.2). The partner's projection has its own, smaller one. */
const OwnerPlant = z
  .strictObject({
    kind: KindName,
    water: balance,
    watered_today: z.boolean(),
    stage: StageName,
  })
  .readonly();

/** The owner state (§8.2), deeply read-only: `act` is the only way to change it (FR-126). */
export const OwnerState = z
  .strictObject({
    owner: z.strictObject({ timezone: z.string() }).readonly(),
    day: Day,
    /** The garden's first day, so her page can turn the season itself (FR-128). */
    started_on: Day,
    season: SeasonName,
    /** The habits told today, and nothing older (FR-039). */
    today: z.array(HabitIdShape).readonly(),
    purse: z.strictObject({ water: balance, coins: balance, hearts: balance }).readonly(),
    /** The open plots, in order. */
    plots: z
      .array(z.strictObject({ id: PlotName, plant: OwnerPlant.nullable() }).readonly())
      .max(12)
      .readonly(),
    roofs: z.strictObject({ house: PaintName, garden: PaintName }).readonly(),
    seeds: bag,
    flowers: bag,
    /** The kinds that have bloomed. */
    collection: z.array(KindName).readonly(),
    /** The seasons something has bloomed in, for "All year round" (R-32). */
    seasons: z.array(SeasonName).readonly(),
    recipes: z.array(RecipeName).readonly(),
    goals: z.array(GoalName).readonly(),
    gifts: z.strictObject({ coins: z.boolean(), seed: z.boolean() }).readonly(),
    wish: z.array(KindName).length(3).readonly().nullable(),
    vase: z.array(KindName).max(3).readonly(),
    favours: z
      .array(z.strictObject({ id: FavourId, title: z.string(), price: z.int() }).readonly())
      .readonly(),
    tickets: z
      .array(
        z
          .strictObject({
            /** Below zero on her page only, until the server has given it its own. */
            id: z.int(),
            favour_id: FavourId,
            picked_on: Day,
            done: z.boolean(),
          })
          .readonly(),
      )
      .readonly(),
  })
  .readonly();
export type OwnerState = z.infer<typeof OwnerState>;

/** What an action did, in order (§8.2). */
export const GameEvent = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("told"), habit_id: HabitIdShape }),
  z.strictObject({ type: z.literal("untold"), habit_id: HabitIdShape }),
  z.strictObject({ type: z.literal("watered"), plot: PlotName, kind: KindName }),
  z.strictObject({
    type: z.literal("bloomed"),
    plot: PlotName,
    kind: KindName,
    hearts: balance,
    /** The first time this kind has bloomed here. */
    first: z.boolean(),
  }),
  z.strictObject({ type: z.literal("planted"), plot: PlotName, kind: KindName }),
  z.strictObject({ type: z.literal("gathered"), plot: PlotName, kind: KindName }),
  z.strictObject({ type: z.literal("bought"), kind: KindName }),
  z.strictObject({ type: z.literal("plot"), plot: PlotName }),
  z.strictObject({ type: z.literal("painted"), part: RoofPartName, color: PaintName }),
  z.strictObject({ type: z.literal("crafted"), kind: KindName, first: z.boolean() }),
  z.strictObject({ type: z.literal("goal"), id: GoalName, hearts: balance }),
  z.strictObject({ type: z.literal("gift"), which: GiftName }),
  z.strictObject({ type: z.literal("bouquet"), hearts: balance }),
  z.strictObject({
    type: z.literal("picked"),
    favour_id: FavourId,
    /** What his phone shows (FR-155); null until the server has answered. */
    line: z.string().nullable(),
  }),
]);
export type GameEvent = z.infer<typeof GameEvent>;

/** Every game write's success body (§8.2). */
export const ActionResponse = z.strictObject({
  ok: z.literal(true),
  state: OwnerState,
  events: z.array(GameEvent),
});
export type ActionResponse = z.infer<typeof ActionResponse>;

const HabitDay = z.strictObject({ habit_id: HabitIdShape, day: Day });
const NoBody = z.strictObject({});

/**
 * Every game write: its method, its path and what it carries (§8.1). The client
 * sends from this table and the Worker routes from it. Each body names the
 * action's subject and never an amount, a price, a reward or a stage (FR-136).
 */
export const ACTIONS = {
  tell: { method: "POST", path: "/api/checkin", body: HabitDay },
  untell: { method: "DELETE", path: "/api/checkin", body: HabitDay },
  water: {
    method: "POST",
    path: "/api/water",
    body: z.strictObject({
      plots: z
        .array(PlotName)
        .min(1)
        .max(12)
        .refine((plots) => new Set(plots).size === plots.length),
      day: Day,
    }),
  },
  plant: {
    method: "POST",
    path: "/api/plant",
    body: z.strictObject({ plot: PlotName, kind: KindName, day: Day, buy: z.boolean() }),
  },
  gather: {
    method: "POST",
    path: "/api/gather",
    body: z.strictObject({ plot: PlotName, day: Day, replant: z.boolean() }),
  },
  seed: {
    method: "POST",
    path: "/api/shop/seed",
    body: z.strictObject({ kind: KindName }),
  },
  plot: { method: "POST", path: "/api/shop/plot", body: NoBody },
  paint: {
    method: "POST",
    path: "/api/shop/paint",
    body: z.strictObject({ part: RoofPartName, color: PaintName }),
  },
  craft: {
    method: "POST",
    path: "/api/craft",
    body: z.strictObject({ a: KindName, b: KindName }),
  },
  gift: { method: "POST", path: "/api/gift", body: z.strictObject({ which: GiftName }) },
  bouquet: { method: "POST", path: "/api/bouquet", body: z.strictObject({ day: Day }) },
  favour: {
    method: "POST",
    path: "/api/favour",
    body: z.strictObject({ favour_id: FavourId, day: Day }),
  },
  happened: {
    method: "POST",
    path: "/api/favour/done",
    body: z.strictObject({ id: z.int().min(1), done: z.boolean() }),
  },
} as const;

export type ActionName = keyof typeof ACTIONS;

/** One action with its body, as `apply` and `act` take it and the Worker parses it. */
export const Action = z.discriminatedUnion("name", [
  z.strictObject({ name: z.literal("tell"), body: ACTIONS.tell.body }),
  z.strictObject({ name: z.literal("untell"), body: ACTIONS.untell.body }),
  z.strictObject({ name: z.literal("water"), body: ACTIONS.water.body }),
  z.strictObject({ name: z.literal("plant"), body: ACTIONS.plant.body }),
  z.strictObject({ name: z.literal("gather"), body: ACTIONS.gather.body }),
  z.strictObject({ name: z.literal("seed"), body: ACTIONS.seed.body }),
  z.strictObject({ name: z.literal("plot"), body: ACTIONS.plot.body }),
  z.strictObject({ name: z.literal("paint"), body: ACTIONS.paint.body }),
  z.strictObject({ name: z.literal("craft"), body: ACTIONS.craft.body }),
  z.strictObject({ name: z.literal("gift"), body: ACTIONS.gift.body }),
  z.strictObject({ name: z.literal("bouquet"), body: ACTIONS.bouquet.body }),
  z.strictObject({ name: z.literal("favour"), body: ACTIONS.favour.body }),
  z.strictObject({ name: z.literal("happened"), body: ACTIONS.happened.body }),
]);
export type Action = Readonly<z.infer<typeof Action>>;

const ERROR_CODES = Object.keys(errorStatus) as [ErrorCode, ...ErrorCode[]];

/** Every error body (§8.3, FR-105). */
export const ErrorBody = z.strictObject({
  error: z.strictObject({ code: z.enum(ERROR_CODES), message: z.string() }),
});
