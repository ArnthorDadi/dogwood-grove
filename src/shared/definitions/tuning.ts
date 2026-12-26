// The game's numbers (FRD R-31, FR-134). A change here is a change to the table
// in R-31 as well. Nothing in this file is random, timed or sent by the client.
export const TUNING = {
  /** Telling him one habit fills the can with this and pays this (R-31). */
  waterPerHabit: 1,
  coinsPerHabit: 5,
  /** One pour to begin with, so the empty can is what sends her to him. */
  startWater: 1,
  /** His gift: the first plot and a marigold seed, exactly (R-36). */
  giftCoins: 16,
  giftSeed: "bluebell-english",
  /** The price of the 1st to the 12th plot (R-07). */
  plotPrices: [10, 15, 15, 20, 30, 45, 60, 80, 100, 130, 160, 200],
  /** The first recipe; each one found adds a step, up to the most (R-09). */
  craftPrice: 10,
  craftPriceStep: 10,
  craftPriceMost: 60,
  craftKnownPrice: 10,
  /** A crafted plant drinks the mean of its parents and this much more. */
  craftedExtraLiters: 2,
  /** Hearts on top, the first time a crafted kind blooms (R-18). */
  craftedFirstHearts: 3,
  bouquetHearts: 4,
  paintPrice: 60,
  heartsPerLiter: 0.5,
  daysPerSeason: 28,
} as const;

/** The six roof colours and the two parts they go on (R-35). */
export const PAINTS = {
  clay: "Brick",
  teal: "Sea green",
  dusk: "Night blue",
  lantern: "Honey",
  grass: "Moss",
  soil: "Cocoa",
} as const;
export type Paint = keyof typeof PAINTS;

export const ROOF_PARTS = { house: "House roof", garden: "Porch and shed roofs" } as const;
export type RoofPart = keyof typeof ROOF_PARTS;
