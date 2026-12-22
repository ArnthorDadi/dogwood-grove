// The garden's fixed shape: twelve plots, seven families and each family's
// variety order (FRD R-07, R-08; FR-001, FR-011, FR-019). The only place these
// are declared; the client and the Worker import them (FR-013).
//
// This file names no habit. The partner's route may import it. The habits and
// which plot each one grows on live in ./habits.ts, which the partner's route
// never imports.

export const FAMILIES = [
  "foxglove",
  "sunflower",
  "bluebell",
  "tomato",
  "marigold",
  "iris",
  "perennial",
] as const;
export type Family = (typeof FAMILIES)[number];

/**
 * The n-th plant of a family (hybrids not counted) takes entry n % 3, so the
 * set is completed by repetition, never by chance (R-08, FR-019).
 */
export const VARIETY_ORDER = {
  foxglove: ["purple", "white", "pink"],
  sunflower: ["giant", "dwarf", "chocolate"],
  bluebell: ["english", "spanish", "hybrid"],
  tomato: ["beefsteak", "cherry", "brandywine"],
  marigold: ["french", "african", "signet"],
  iris: ["violet", "yellow", "white"],
  perennial: ["lavender", "foxglove", "cosmos"],
} as const satisfies Record<Family, readonly [string, string, string]>;

export type PlotKind = "core" | "bonus";

export interface Plot {
  /** Neutral and zero-padded, so sorting by id gives the yard's order (§10 Q11). */
  readonly id: PlotId;
  readonly kind: PlotKind;
  readonly family: Family;
}

export const PLOTS = [
  { id: "plot.01", kind: "core", family: "foxglove" },
  { id: "plot.02", kind: "core", family: "sunflower" },
  { id: "plot.03", kind: "core", family: "bluebell" },
  { id: "plot.04", kind: "core", family: "tomato" },
  { id: "plot.05", kind: "core", family: "marigold" },
  { id: "plot.06", kind: "core", family: "iris" },
  { id: "plot.07", kind: "bonus", family: "perennial" },
  { id: "plot.08", kind: "bonus", family: "perennial" },
  { id: "plot.09", kind: "bonus", family: "perennial" },
  { id: "plot.10", kind: "bonus", family: "perennial" },
  { id: "plot.11", kind: "bonus", family: "perennial" },
  { id: "plot.12", kind: "bonus", family: "perennial" },
] as const satisfies readonly {
  readonly id: string;
  readonly kind: PlotKind;
  readonly family: Family;
}[];

export type PlotId = (typeof PLOTS)[number]["id"];
