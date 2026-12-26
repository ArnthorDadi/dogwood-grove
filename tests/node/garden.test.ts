import { describe, expect, it } from "vitest";
import { KINDS } from "../../src/shared/definitions/kinds";
import { addDays, dayIn, daysBetween, seasonOn, stageFor } from "../../src/shared/garden";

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

describe("the season (R-15, FR-016)", () => {
  it("is 28 days, spring first, counted from the garden's first day", () => {
    const start = "2026-12-26";
    const season = (day: number) => seasonOn(start, addDays(start, day - 1));
    expect([1, 28, 29, 56, 57, 84, 85, 112, 113].map(season)).toEqual([
      "spring",
      "spring",
      "summer",
      "summer",
      "autumn",
      "autumn",
      "winter",
      "winter",
      "spring",
    ]);
  });
});

describe("the stage (R-01, FR-002)", () => {
  it("is a seedling at none, a sprout from the first, a bud from half, a bloom at all", () => {
    expect([0, 1, 2, 3, 4, 5, 6].map((n) => stageFor("iris-violet", n))).toEqual([
      "seedling",
      "sprout",
      "sprout",
      "bud",
      "bud",
      "bud",
      "bloom",
    ]);
  });

  it("changes on the first liter for every kind, and never goes back", () => {
    const order = ["seedling", "sprout", "bud", "bloom"];
    for (const { id, liters } of KINDS) {
      const stages = Array.from({ length: liters + 1 }, (_, n) => order.indexOf(stageFor(id, n)));
      expect(stages[0]).toBe(0);
      expect(stages[1]).toBeGreaterThan(0);
      expect(stages.at(-1)).toBe(3);
      expect(stages.at(-2)).toBeLessThan(3);
      expect([...stages].sort()).toEqual(stages);
    }
  });
});
