import { describe, expect, it } from "vitest";
import { applyStoredTheme, THEME_KEY } from "../../src/client/theme";

function run(getItem: (key: string) => string | null) {
  const attrs = new Map<string, string>();
  const theme = applyStoredTheme(
    { setAttribute: (name, value) => attrs.set(name, value) },
    { getItem },
  );
  return { theme, attr: attrs.get("data-theme") };
}

describe("applyStoredTheme", () => {
  it("defaults to dark when nothing is stored", () => {
    expect(run(() => null)).toEqual({ theme: "dark", attr: "dark" });
  });

  it("uses light only when light is stored", () => {
    expect(run((key) => (key === THEME_KEY ? "light" : null))).toEqual({
      theme: "light",
      attr: "light",
    });
  });

  it("falls back to dark on an unknown value", () => {
    expect(run(() => "sepia")).toEqual({ theme: "dark", attr: "dark" });
  });

  it("falls back to dark when storage throws", () => {
    expect(
      run(() => {
        throw new Error("storage unavailable");
      }),
    ).toEqual({ theme: "dark", attr: "dark" });
  });
});
