import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Ticket #10: SC-01 and its habit sheet at 320 and 390 CSS px, in the dark and
// the light theme, with zero axe-core WCAG A/AA violations (NFR-023, D14). The keys are the
// ones the client reads (owner-store, light); the token comes from setup.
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

      const beds = page.getByRole("button", { name: /\. Not yet today\.$|\. Today is done\.$/ });
      const planks = page.getByRole("button", { name: /\. Details\.$/ });
      await expect(beds).toHaveCount(6);
      await expect(planks).toHaveCount(6);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);

      // NFR-007: every bed and plank is at least 44 × 44 CSS px.
      for (const target of [...(await beds.all()), ...(await planks.all())]) {
        const box = await target.boundingBox();
        expect(box?.width).toBeGreaterThanOrEqual(44);
        expect(box?.height).toBeGreaterThanOrEqual(44);
      }
      // The yard scrolls vertically, never horizontally (design §6–§7).
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);

      const violations = async () => {
        const result = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        return result.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);
      };
      expect(await violations()).toEqual([]);

      // SC-02: a plank opens the sheet, and Escape hands focus back to it.
      const plank = page.getByRole("button", { name: "Read. Details." });
      await plank.click();
      const sheet = page.getByRole("dialog", { name: "Read" });
      await expect(sheet.getByRole("img", { name: /^[0-7] of the last 7 days$/ })).toBeVisible();
      expect(await violations()).toEqual([]);
      await page.keyboard.press("Escape");
      await expect(sheet).toHaveCount(0);
      await expect(plank).toBeFocused();
    });
  }
}
