/**
 * The garden's rules as pure functions over calendar days (FRD R-01–R-06,
 * R-13–R-15, R-24). The Worker uses them to decide what a check-in does; the
 * owner's client uses the same ones for the optimistic tap (FR-021), so the
 * picture she sees at once is the one the server then confirms.
 *
 * A day is a `YYYY-MM-DD` string in the owner's timezone. Nothing here reads
 * a clock: the caller passes the day.
 */
import { type Family, VARIETY_ORDER } from "./definitions/plots";

export const STAGES = ["seedling", "sprout", "bud", "bloom"] as const;
export type Stage = (typeof STAGES)[number];

/** A plant blooms on its seventh completed day (R-02, R-05). */
export const MATURE_GROWTH = 7;

export const SEASONS = ["spring", "summer", "autumn", "winter"] as const;
export type Season = (typeof SEASONS)[number];

/** Day 0 of the 28-day year: Monday 5 January 2026, the first day of a spring (R-15). */
const YEAR_START = "2026-01-05";

/** The families in flower in each season (R-13). */
const IN_FLOWER: Record<Season, readonly Family[]> = {
  spring: ["foxglove", "bluebell", "iris"],
  summer: ["sunflower", "tomato"],
  autumn: ["marigold"],
  winter: [],
};

/** A plant as the owner's client holds it (§8.2 `GET /api/habits`). */
export interface Plant {
  readonly family: Family;
  readonly variety: string;
  readonly growth: number;
  readonly is_cross: boolean;
  readonly planted_on: string;
  readonly matured_on: string | null;
}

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

/** Which 7-day season block a day is in, counted from YEAR_START. */
function seasonBlock(day: string): number {
  return Math.floor(daysBetween(YEAR_START, day) / 7);
}

/** R-15: the season of a day, from the real date, never stored. */
export function seasonFor(day: string): Season {
  const index = ((seasonBlock(day) % 4) + 4) % 4;
  return SEASONS[index] ?? "spring";
}

/** R-05: seedling at 1–2 days, sprout at 3–4, bud at 5–6, bloom at 7. */
export function stageForGrowth(growth: number): Stage {
  if (growth >= MATURE_GROWTH) return "bloom";
  if (growth >= 5) return "bud";
  if (growth >= 3) return "sprout";
  return "seedling";
}

/**
 * R-14: a plant that matured in the current winter holds at `bud` until that
 * winter ends. It compares dates, so nothing has to run when spring comes, and
 * a plant that has opened never closes again. A hybrid blooms in every season.
 */
export function stageFor(plant: Plant, today: string): Stage {
  const stage = stageForGrowth(plant.growth);
  if (stage !== "bloom" || plant.is_cross || plant.matured_on === null) return stage;
  const heldThisWinter =
    seasonFor(today) === "winter" && seasonBlock(plant.matured_on) === seasonBlock(today);
  return heldThisWinter ? "bud" : stage;
}

/** R-13, FR-016: in bloom, and its family is in flower this season. */
export function isInFlower(family: Family, season: Season, stage: Stage): boolean {
  return stage === "bloom" && IN_FLOWER[season].includes(family);
}

/** R-08, FR-019: the n-th plant of a family takes entry n % 3, hybrids not counted. */
export function varietyFor(family: Family, plantsSoFar: number): string {
  const order = VARIETY_ORDER[family];
  return order[plantsSoFar % order.length] ?? order[0];
}

/** How many plants of a family have been planted, hybrids not counted (R-08). */
export function plantedOf(family: Family, plants: readonly Plant[]): number {
  return plants.filter((p) => p.family === family && !p.is_cross).length;
}

/** FR-039: one mark per day of the last seven, oldest first, today last. */
export function marksFor(days: Iterable<string>, today: string): boolean[] {
  const done = new Set(days);
  return [6, 5, 4, 3, 2, 1, 0].map((back) => done.has(addDays(today, -back)));
}

/** FR-003: how many of the last seven days have a completion, 0 to 7. */
export function windowOf(marks: readonly boolean[]): number {
  return marks.filter(Boolean).length;
}

/**
 * FR-004, FR-009: the first completion of a day grows the plant on show by a
 * day, or plants a new one when it has finished growing (or none stands
 * there). `today` is the garden's own date, which a plant matures on (FR-007).
 */
export function grow(
  plants: readonly Plant[],
  next: { family: Family; plantsSoFar: number; day: string; today: string },
): Plant[] {
  const shown = plants.at(-1);
  if (shown !== undefined && shown.growth < MATURE_GROWTH) {
    const growth = shown.growth + 1;
    return [
      ...plants.slice(0, -1),
      { ...shown, growth, matured_on: growth === MATURE_GROWTH ? next.today : null },
    ];
  }
  return [
    ...plants,
    {
      family: next.family,
      variety: varietyFor(next.family, next.plantsSoFar),
      growth: 1,
      is_cross: false,
      planted_on: next.day,
      matured_on: null,
    },
  ];
}
