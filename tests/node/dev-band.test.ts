import { describe, expect, it } from "vitest";
import { applyBand, isPartnerPath } from "../../src/client/dev/band";

describe("the developer menu's light band (D16, design §3.10, §6.28)", () => {
  it("shows a band, then hands the page back to the light it loaded in", () => {
    const attrs = new Map<string, string>();
    const root = { setAttribute: (k: string, v: string) => void attrs.set(k, v) };
    const storage = { getItem: () => null };
    applyBand("night", root, storage, 12);
    expect(Object.fromEntries(attrs)).toEqual({ "data-band": "night", "data-theme": "dark" });
    applyBand(null, root, storage, 12);
    expect(Object.fromEntries(attrs)).toEqual({ "data-band": "day", "data-theme": "light" });
  });

  it("stays off the partner's pages (NFR-011)", () => {
    expect(["/g", "/g/", "/g/ABC"].every(isPartnerPath)).toBe(true);
    expect(["/", "/garden"].some(isPartnerPath)).toBe(false);
  });
});
