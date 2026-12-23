import { describe, expect, it } from "vitest";
import { applyBand, applySeason, isPartnerPath } from "../../src/client/dev/band";

describe("the developer menu's light band (D16, design §3.10, §6.28)", () => {
  it("shows a band, then hands the page back to the light it loaded in", () => {
    const attrs = new Map<string, string>();
    const root = { setAttribute: (k: string, v: string) => void attrs.set(k, v) };
    applyBand("night", root, "day");
    expect(Object.fromEntries(attrs)).toEqual({ "data-band": "night", "data-theme": "dark" });
    applyBand(null, root, "day");
    expect(Object.fromEntries(attrs)).toEqual({ "data-band": "day", "data-theme": "light" });
  });

  it("hands back the garden's own season, even one that began meanwhile", () => {
    const garden = { dataset: { season: "autumn" } } as unknown as HTMLElement;
    applySeason("summer", garden);
    applySeason("spring", garden);
    applySeason(null, garden);
    expect(garden.dataset.season).toBe("autumn");
    applySeason("summer", garden);
    garden.dataset.season = "winter"; // the app redraws it for a new date
    applySeason(null, garden);
    expect(garden.dataset.season).toBe("winter");
  });

  it("stays off the partner's pages (NFR-011)", () => {
    expect(["/g", "/g/", "/g/ABC"].every(isPartnerPath)).toBe(true);
    expect(["/", "/garden"].some(isPartnerPath)).toBe(false);
  });
});
