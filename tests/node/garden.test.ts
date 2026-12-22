import { describe, expect, it } from "vitest";
import {
  addDays,
  dayIn,
  daysBetween,
  grow,
  isInFlower,
  marksFor,
  type Plant,
  seasonFor,
  STAGES,
  stageFor,
  stageForGrowth,
  varietyFor,
  windowOf,
} from "../../src/shared/garden";

const plant = (over: Partial<Plant> = {}): Plant => ({
  family: "foxglove",
  variety: "purple",
  growth: 1,
  is_cross: false,
  planted_on: "2026-12-01",
  matured_on: null,
  ...over,
});

describe("calendar days", () => {
  it("adds and counts days across month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(daysBetween("2026-01-05", "2027-01-05")).toBe(365);
  });

  it("puts 00:02 on the new day and 23:58 on the old, across a DST change (FR-036)", () => {
    // Europe/Berlin moves to summer time at 01:00 UTC on 29 March 2026.
    const berlin = (iso: string) => dayIn("Europe/Berlin", new Date(iso));
    expect(berlin("2026-03-28T22:58:00Z")).toBe("2026-03-28"); // 23:58 CET
    expect(berlin("2026-03-28T23:02:00Z")).toBe("2026-03-29"); // 00:02 CET
    expect(berlin("2026-03-29T21:58:00Z")).toBe("2026-03-29"); // 23:58 CEST
    expect(berlin("2026-03-29T22:02:00Z")).toBe("2026-03-30"); // 00:02 CEST
    // And back to winter time on 25 October.
    expect(berlin("2026-10-25T22:58:00Z")).toBe("2026-10-25"); // 23:58 CET
    expect(berlin("2026-10-25T23:02:00Z")).toBe("2026-10-26");
  });
});

describe("the season (R-15)", () => {
  it("starts a spring on Monday 5 January 2026 and turns every seven days", () => {
    expect(seasonFor("2026-01-05")).toBe("spring");
    expect(seasonFor("2026-01-11")).toBe("spring");
    expect(seasonFor("2026-01-12")).toBe("summer");
    expect(seasonFor("2026-01-19")).toBe("autumn");
    expect(seasonFor("2026-01-26")).toBe("winter");
    expect(seasonFor("2026-02-02")).toBe("spring");
    // Before day 0 the cycle runs backwards: the week before is a winter.
    expect(seasonFor("2026-01-04")).toBe("winter");
  });
});

describe("stages (R-01, R-05, R-14)", () => {
  it("has exactly four stages, in order", () => {
    expect(STAGES).toEqual(["seedling", "sprout", "bud", "bloom"]);
  });

  it.each([
    [1, "seedling"],
    [2, "seedling"],
    [3, "sprout"],
    [4, "sprout"],
    [5, "bud"],
    [6, "bud"],
    [7, "bloom"],
  ] as const)("growth %i is %s", (growth, stage) => {
    expect(stageForGrowth(growth)).toBe(stage);
  });

  // 2026-01-26 to 2026-02-01 is a winter; 2026-02-02 starts the next spring.
  it("holds a plant that matured this winter at bud, and opens it when winter ends", () => {
    const matured = plant({ growth: 7, matured_on: "2026-01-27" });
    expect(stageFor(matured, "2026-01-27")).toBe("bud");
    expect(stageFor(matured, "2026-02-01")).toBe("bud");
    expect(stageFor(matured, "2026-02-02")).toBe("bloom");
  });

  it("keeps a plant that opened before winter at bloom (it never regresses)", () => {
    expect(stageFor(plant({ growth: 7, matured_on: "2026-01-25" }), "2026-01-27")).toBe("bloom");
  });

  it("opens a plant from an earlier winter, and a hybrid in any season", () => {
    expect(stageFor(plant({ growth: 7, matured_on: "2026-01-27" }), "2026-02-24")).toBe("bloom");
    expect(
      stageFor(plant({ growth: 7, matured_on: "2026-01-27", is_cross: true }), "2026-01-27"),
    ).toBe("bloom");
  });
});

describe("in flower (R-13, FR-016)", () => {
  it("needs both the bloom stage and the family's season", () => {
    expect(isInFlower("foxglove", "spring", "bloom")).toBe(true);
    expect(isInFlower("foxglove", "spring", "bud")).toBe(false);
    expect(isInFlower("foxglove", "summer", "bloom")).toBe(false);
    expect(isInFlower("sunflower", "summer", "bloom")).toBe(true);
    expect(isInFlower("marigold", "autumn", "bloom")).toBe(true);
    for (const family of [
      "foxglove",
      "sunflower",
      "bluebell",
      "tomato",
      "marigold",
      "iris",
    ] as const) {
      expect(isInFlower(family, "winter", "bloom")).toBe(false);
    }
  });
});

describe("the window and its marks (FR-003, FR-039)", () => {
  it("marks the last seven days oldest first, today last, and ignores older days", () => {
    const marks = marksFor(["2026-12-22", "2026-12-20", "2026-12-15", "2026-12-10"], "2026-12-22");
    expect(marks).toEqual([false, false, false, false, true, false, true]);
    expect(windowOf(marks)).toBe(2);
    expect(windowOf(marksFor([], "2026-12-22"))).toBe(0);
  });
});

describe("a tap's plant transition (FR-004, FR-007, FR-009, FR-019)", () => {
  const next = {
    family: "foxglove",
    plantsSoFar: 0,
    day: "2026-12-22",
    today: "2026-12-22",
  } as const;

  it("plants a seedling of the next variety where none stands", () => {
    expect(grow([], next)).toEqual([plant({ planted_on: "2026-12-22" })]);
    expect(grow([], { ...next, plantsSoFar: 4 })[0]?.variety).toBe("white");
  });

  it("grows the plant on show by one day, and matures it on the garden's date at seven", () => {
    expect(grow([plant({ growth: 3 })], next)).toEqual([plant({ growth: 4 })]);
    expect(grow([plant({ growth: 6 })], { ...next, today: "2026-12-23" })).toEqual([
      plant({ growth: 7, matured_on: "2026-12-23" }),
    ]);
  });

  it("starts a new plant once the one on show has finished growing, keeping it", () => {
    const mature = plant({ growth: 7, matured_on: "2026-12-20" });
    const after = grow([mature], { ...next, plantsSoFar: 1 });
    expect(after).toEqual([mature, plant({ variety: "white", planted_on: "2026-12-22" })]);
  });

  it("never takes a variety by chance (FR-019a)", () => {
    expect([0, 1, 2, 3].map((n) => varietyFor("iris", n))).toEqual([
      "violet",
      "yellow",
      "white",
      "violet",
    ]);
  });
});
