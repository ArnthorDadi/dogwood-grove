import { describe, expect, it } from "vitest";
import { applyBand, BANDS, isPartnerPath } from "../../src/client/dev/band";
import { THEME_KEY } from "../../src/client/theme";

function page() {
  const attrs = new Map<string, string>();
  return {
    attrs,
    root: {
      setAttribute: (k: string, v: string) => void attrs.set(k, v),
      removeAttribute: (k: string) => void attrs.delete(k),
    },
    storage: { getItem: (k: string) => (k === THEME_KEY ? "light" : null) },
  };
}

describe("the developer menu's light band (D16, design §3.10, §6.28)", () => {
  it("is light in the morning and by day, dark at golden hour and at night", () => {
    const drawn = BANDS.map((band) => {
      const { attrs, root, storage } = page();
      applyBand(band, root, storage);
      return [attrs.get("data-band"), attrs.get("data-theme")];
    });
    expect(drawn).toEqual([
      ["morning", "light"],
      ["day", "light"],
      ["golden", "dark"],
      ["night", "dark"],
    ]);
  });

  it("hands the page back to the app's own theme", () => {
    const { attrs, root, storage } = page();
    applyBand("night", root, storage);
    applyBand(null, root, storage);
    expect(Object.fromEntries(attrs)).toEqual({ "data-theme": "light" });
  });

  it("stays off the partner's pages (NFR-011)", () => {
    expect(["/g", "/g/", "/g/ABC"].every(isPartnerPath)).toBe(true);
    expect(["/", "/garden"].some(isPartnerPath)).toBe(false);
  });
});
