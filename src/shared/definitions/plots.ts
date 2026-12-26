// The yard's fixed shape: twelve plots, opened one at a time in this order
// (FRD R-07; FR-001, FR-013). No plot belongs to a habit or to a family.
//
// This file imports nothing: `scripts/sprites/manifest.mjs` loads it in plain
// Node, and the partner's route may import it.

/** Neutral and zero-padded, so sorting by id gives the yard's order (§10 Q11). */
export const PLOTS = [
  "plot.01",
  "plot.02",
  "plot.03",
  "plot.04",
  "plot.05",
  "plot.06",
  "plot.07",
  "plot.08",
  "plot.09",
  "plot.10",
  "plot.11",
  "plot.12",
] as const;

export type PlotId = (typeof PLOTS)[number];
