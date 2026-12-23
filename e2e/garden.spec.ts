import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Ticket #10: SC-01 at 320 and 390 CSS px, in the dark and the light theme,
// with zero axe-core WCAG A/AA violations (NFR-023, D14). The keys are the
// ones the client reads (owner-store, theme); the token comes from setup.
const TOKEN_KEY = "dogwood-grove.owner-token";
const THEME_KEY = "dogwood-grove.theme";
const WIDTHS = [320, 390] as const;
const THEMES = ["dark", "light"] as const;

for (const width of WIDTHS) {
  for (const theme of THEMES) {
    test(`the garden at ${width} px, ${theme} theme`, async ({ page }) => {
      const token = process.env.E2E_OWNER_TOKEN;
      expect(token, "global setup stores the owner token").toBeDefined();
      await page.setViewportSize({ width, height: 800 });
      await page.addInitScript(
        ([tokenKey, themeKey, value, chosen]) => {
          localStorage.setItem(tokenKey, value);
          localStorage.setItem(themeKey, chosen);
        },
        [TOKEN_KEY, THEME_KEY, token ?? "", theme] as const,
      );
      await page.goto("/");

      const bed = page.getByRole("button", { name: /\. Not yet today\.$|\. Today is done\.$/ });
      await expect(bed).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);

      // NFR-007: the bed is at least 44 × 44 CSS px.
      const box = await bed.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(44);
      expect(box?.height).toBeGreaterThanOrEqual(44);
      // The yard scrolls vertically, never horizontally (design §6–§7).
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);

      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
    });
  }
}
