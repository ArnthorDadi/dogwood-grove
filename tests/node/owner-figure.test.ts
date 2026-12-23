import { describe, expect, it } from "vitest";
import { PLOTS } from "../../src/shared/definitions/plots";
import { step } from "../../src/client/owner-figure";
import { lampAt, PATH_X, plotAt, YARD_HEIGHT } from "../../src/client/yard-layout";

describe("the owner's figure walks (design §6.23)", () => {
  it("goes sideways first, then along the path, never diagonally", () => {
    const across = step([48, 130], [52, 200], 3);
    expect(across).toEqual({ at: [51, 130], left: 0, facing: "right" });
    expect(step([52, 130], [52, 200], 3)).toEqual({ at: [52, 133], left: 0, facing: "down" });
    expect(step([52, 130], [52, 110], 3).facing).toBe("up");
    expect(step([52, 130], [48, 130], 3).facing).toBe("left");
  });

  it("stops on the point and keeps what is left of the stride", () => {
    expect(step([52, 130], [52, 132], 5)).toEqual({ at: [52, 132], left: 3, facing: "down" });
  });
});

describe("the yard's layout (design §6.1, §11.3)", () => {
  it("puts six rows of two either side of the path, 52 apart, inside the yard", () => {
    const spots = PLOTS.map((_, i) => plotAt(i));
    expect(spots.slice(0, 4)).toEqual([
      { x: 2, y: 133 },
      { x: 78, y: 133 },
      { x: 2, y: 185 },
      { x: 78, y: 185 },
    ]);
    for (const { x, y } of spots) {
      expect(x + 40 <= PATH_X || x >= PATH_X + 16).toBe(true);
      expect(y + 32).toBeLessThan(YARD_HEIGHT);
    }
  });

  it("stands each lamp on its plot's path side", () => {
    expect(lampAt(0).x).toBeGreaterThan(plotAt(0).x);
    expect(lampAt(1).x).toBeLessThan(plotAt(1).x);
  });
});
