import { describe, expect, it } from "vitest";
import { BANDS, bandAt, loadedBand, showBand, THEME_KEY } from "../../src/client/light";

const storage = (value: string | null) => ({
  getItem: (key: string) => (key === THEME_KEY ? value : null),
});

describe("the clock's light (design §3.2, §3.10)", () => {
  it("changes band at 5, 10, 17 and 20", () => {
    expect([0, 4, 5, 9, 10, 16, 17, 19, 20, 23].map(bandAt)).toEqual([
      "night",
      "night",
      "morning",
      "morning",
      "day",
      "day",
      "golden",
      "golden",
      "night",
      "night",
    ]);
  });

  it("is light in the morning and by day, dark at golden hour and at night", () => {
    const themes = BANDS.map((band) => {
      const attrs = new Map<string, string>();
      showBand({ setAttribute: (k, v) => void attrs.set(k, v) }, band);
      return [attrs.get("data-band"), attrs.get("data-theme")];
    });
    expect(themes).toEqual([
      ["morning", "light"],
      ["day", "light"],
      ["golden", "dark"],
      ["night", "dark"],
    ]);
  });

  it("is pinned by the stored Lighting preference", () => {
    expect(loadedBand(storage("light"), 23)).toBe("day");
    expect(loadedBand(storage("dark"), 12)).toBe("night");
  });

  it("follows the clock with nothing stored, an unknown value, or no storage", () => {
    const refusing = {
      getItem: () => {
        throw new Error("storage unavailable");
      },
    };
    expect(loadedBand(storage(null), 12)).toBe("day");
    expect(loadedBand(storage("sepia"), 18)).toBe("golden");
    expect(loadedBand(refusing, 7)).toBe("morning");
  });
});
