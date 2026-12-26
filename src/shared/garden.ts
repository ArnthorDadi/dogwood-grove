/**
 * Calendar days, seasons and stages as pure functions (FRD R-01, R-15, R-24).
 * A day is a `YYYY-MM-DD` string in the owner's timezone. Nothing here reads a
 * clock except through the instant the caller passes. The partner's route may
 * import this file: it names no habit and no balance.
 */
import { kindOf, type KindId } from "./definitions/kinds";
import { TUNING } from "./definitions/tuning";

export const STAGES = ["seedling", "sprout", "bud", "bloom"] as const;
export type Stage = (typeof STAGES)[number];

export const SEASONS = ["spring", "summer", "autumn", "winter"] as const;
export type Season = (typeof SEASONS)[number];

const MS_PER_DAY = 86_400_000;

function dayToUtc(day: string): number {
  const [y, m, d] = day.split("-").map(Number);
  return Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1);
}

/** Whole days from `from` to `to`, negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((dayToUtc(to) - dayToUtc(from)) / MS_PER_DAY);
}

export function addDays(day: string, n: number): string {
  return new Date(dayToUtc(day) + n * MS_PER_DAY).toISOString().slice(0, 10);
}

/**
 * The calendar day an instant falls on in a timezone (R-24): `en-CA` formats
 * as `YYYY-MM-DD` natively, and the platform knows the zone's DST rules.
 */
export function dayIn(timeZone: string, instant: number | Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}

/** R-15, FR-016: 28 days each from the garden's first day, spring first. */
export function seasonOn(startedOn: string, day: string): Season {
  const block = Math.floor(daysBetween(startedOn, day) / TUNING.daysPerSeason);
  return SEASONS[((block % 4) + 4) % 4] ?? "spring";
}

/** R-01: seedling at none, sprout from the first liter, bud from half, bloom at all. */
export function stageFor(kind: KindId, water: number): Stage {
  const { liters } = kindOf(kind);
  if (water >= liters) return "bloom";
  if (water * 2 >= liters) return "bud";
  return water > 0 ? "sprout" : "seedling";
}
