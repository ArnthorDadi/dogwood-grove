/**
 * The endpoint contracts (FRD §8), the one module both the client and the
 * Worker import (FR-101). Every request body is parsed with these before any
 * handler logic runs (FR-100).
 */
import { z } from "zod";
import { FAMILIES } from "./definitions/plots";
import { errorStatus, type ErrorCode } from "./errors";
import { MATURE_GROWTH, STAGES } from "./garden";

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

const FamilyName = z.enum(FAMILIES);
const StageName = z.enum(STAGES);

/**
 * A habit id as it travels, checked by shape only. The habit list itself lives
 * in definitions/habits.ts, which this module never imports, so nothing that
 * reaches the partner's route carries it (FR-013); the handler looks the id up.
 */
export const HabitIdShape = z.string().regex(/^(core|bonus)\.[a-z-]{1,40}$/);

/** A plant in the owner's habit list (§8.2): `growth` is never displayed (FR-040). */
export const OwnerPlant = z.strictObject({
  family: FamilyName,
  variety: z.string(),
  stage: StageName,
  growth: z.int().min(1).max(MATURE_GROWTH),
  is_cross: z.boolean(),
  planted_on: Day,
  matured_on: Day.nullable(),
});

/** `GET /api/habits` (§8.2). Crosses arrive with their own ticket; the list is empty until then. */
export const HabitsResponse = z.strictObject({
  owner: z.strictObject({ timezone: z.string() }),
  habits: z.array(
    z.strictObject({
      habit_id: z.string(),
      label: z.string(),
      target: z.string(),
      kind: z.enum(["core", "bonus"]),
      window: z.int().min(0).max(7),
      marks: z.array(z.boolean()).length(7),
      plants: z.array(OwnerPlant),
    }),
  ),
  crosses: z.array(z.never()),
});
export type HabitsResponse = z.infer<typeof HabitsResponse>;

/** `POST /api/checkin` (§8.1): a habit and the day of the tap, nothing else (§8.4). */
export const CheckinRequest = z.strictObject({ habit_id: HabitIdShape, day: Day });
export type CheckinRequest = z.infer<typeof CheckinRequest>;

/** `POST /api/checkin` success (§8.2): the plant on the plot after the write. */
export const CheckinResponse = z.strictObject({
  ok: z.literal(true),
  plant: z.strictObject({
    id: z.int().min(1),
    plot_id: z.string(),
    family: FamilyName,
    variety: z.string(),
    stage: StageName,
    growth: z.int().min(1).max(MATURE_GROWTH),
    matured_on: Day.nullable(),
    in_flower: z.boolean(),
  }),
  window: z.int().min(0).max(7),
  crosses: z.array(z.never()),
});
export type CheckinResponse = z.infer<typeof CheckinResponse>;

const ERROR_CODES = Object.keys(errorStatus) as [ErrorCode, ...ErrorCode[]];

/** Every error body (§8.3, FR-105). */
export const ErrorBody = z.strictObject({
  error: z.strictObject({ code: z.enum(ERROR_CODES), message: z.string() }),
});
