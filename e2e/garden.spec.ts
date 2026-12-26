import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

// SC-01 and its sheets on the built app in the real runtime (D14): her first day
// with the server behind it, then every surface at 320 and 390 CSS px in both
// themes with zero axe-core WCAG A/AA violations (NFR-023). The tests share one
// garden and run in order. The keys are the ones the client reads.
const TOKEN_KEY = "dogwood-grove.owner-token";
const THEME_KEY = "dogwood-grove.theme";
const WIDTHS = [320, 390] as const;
const THEMES = ["dark", "light"] as const;

async function openGarden(page: Page, width: number, theme: string) {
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
  await expect(page.getByRole("group", { name: "The grove" })).toBeVisible();
}

const him = (page: Page) => page.getByRole("button", { name: /^Him: / });
const number = (page: Page, kind: string) =>
  page.locator(`main > .purse [data-chip="${kind}"] .purse__number`);
const closeSheet = async (page: Page) => {
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
};

async function violations(page: Page) {
  // A colour halfway through a fade is not the colour it settles on.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().iterations === 1)
        .map((a) => a.finished.catch(() => null)),
    ),
  );
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  return result.violations.map(
    (v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`,
  );
}

/** NFR-007: every control on show is at least 44 × 44 CSS px. */
async function expectTouchable(page: Page, scope: string) {
  for (const target of await page.locator(`${scope} button:visible`).all()) {
    const box = await target.boundingBox();
    const name = await target.evaluate((b) => b.ariaLabel ?? b.textContent);
    expect(Math.round(box?.width ?? 0), name).toBeGreaterThanOrEqual(44);
    expect(Math.round(box?.height ?? 0), name).toBeGreaterThanOrEqual(44);
  }
}

test("her first day: his gift, a plot, a seed, a liter, and telling him", async ({ page }) => {
  await openGarden(page, 390, "light");
  await expect(him(page)).toHaveAccessibleName(/^Him: Come here\. I have something for you\./);
  await him(page).click();
  await expect(number(page, "coins")).toHaveText("16");

  await page.getByRole("button", { name: "Open a new plot, 10 coins." }).click();
  await page.getByRole("button", { name: "Empty plot. Plant here." }).click();
  await page.getByRole("button", { name: /^Buy and plant a French marigold/ }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: /^French marigold, seedling\. 0 of 2 liters/ }).click();
  await expect(
    page.getByRole("button", { name: "French marigold, bud. 1 of 2 liters. Watered today." }),
  ).toBeVisible();

  // Her habits: told, taken back by the same tap, and told again.
  await him(page).click();
  const sheet = page.getByRole("dialog", { name: "What did you do today?" });
  const habit = sheet.getByRole("button", { name: "Read", exact: true });
  await expect(habit).toHaveAttribute("aria-pressed", "false");
  await habit.click();
  await expect(habit).toHaveAttribute("aria-pressed", "true");
  await habit.click();
  await expect(sheet.getByText("No problem, forgotten.")).toBeVisible();
  for (const name of ["Read", "Exercise", "Cook"])
    await sheet.getByRole("button", { name, exact: true }).click();
  await closeSheet(page);
  await expect(him(page)).toBeFocused();
  await expect(number(page, "coins")).toHaveText("15");

  // The server recorded all of it.
  await page.reload();
  await expect(number(page, "coins")).toHaveText("15");
  await expect(number(page, "water")).toHaveText("3");
  await expect(page.getByRole("button", { name: /^French marigold, bud/ })).toBeVisible();
});

test("a favour: asked once more, then hers, with its line from the server", async ({ page }) => {
  await openGarden(page, 390, "light");
  // A second plot is the goal "Room to grow", which pays two hearts.
  await page.getByRole("button", { name: "Open a new plot, 15 coins." }).click();
  await expect(number(page, "hearts")).toHaveText("2");
  await page.getByRole("button", { name: "Favours", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Favours" });
  await sheet.getByRole("button", { name: "A test favour, 2 hearts" }).click();
  await expect(sheet.getByText(/^This uses 2 of your 2 hearts\./)).toBeVisible();
  await sheet.getByRole("button", { name: /^Yes, spend/ }).click();
  await expect(sheet.getByText("A test line.")).toBeVisible();
  await sheet.getByRole("button", { name: "Bag", exact: true }).click();
  const ticket = page.getByRole("button", { name: /^A test favour\. Picked on .*It happened\.$/ });
  await expect(ticket).toBeEnabled();
  await ticket.click();
  await expect(page.getByText("A good memory.")).toBeVisible();
});

test("a write that does not go through is taken back, and can be tried again", async ({ page }) => {
  await openGarden(page, 390, "light");
  await page.route("**/api/checkin", (route) => route.abort());
  await him(page).click();
  const habit = page.getByRole("button", { name: "Journal", exact: true });
  await habit.click();
  await expect(page.getByText("The garden couldn't be updated just now.")).toBeVisible();
  await expect(habit).toHaveAttribute("aria-pressed", "false");
  await expect(number(page, "coins")).toHaveText("0");
  await page.unroute("**/api/checkin");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(habit).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("The garden couldn't be updated just now.")).toHaveCount(0);
  await habit.click();
  await expect(habit).toHaveAttribute("aria-pressed", "false");
});

test("a habit told before midnight counts again after it, with the sheet left open", async ({
  page,
}) => {
  await openGarden(page, 390, "light");
  await him(page).click();
  const habit = page.getByRole("button", { name: "Read", exact: true });
  await expect(habit).toHaveAttribute("aria-pressed", "true");
  const sent = page.waitForRequest("**/api/checkin");
  await page.clock.setFixedTime(new Date(new Date().setUTCHours(24, 3, 0, 0)));
  await habit.click();
  expect((await sent).method()).toBe("POST");
  await expect(habit).toHaveAttribute("aria-pressed", "true");
  await habit.click(); // leave the garden as it was
  await expect(habit).toHaveAttribute("aria-pressed", "false");
});

test("offline: nothing writes, and the sheets still open (FR-124)", async ({ page, context }) => {
  await openGarden(page, 390, "light");
  await context.setOffline(true);
  await expect(page.getByText("You're offline.")).toBeVisible();
  await him(page).click();
  const habit = page.getByRole("button", { name: "Stretch", exact: true });
  await expect(habit).toHaveAttribute("aria-disabled", "true");
  await habit.dispatchEvent("click");
  await expect(habit).toHaveAttribute("aria-pressed", "false");
});

test("reduced motion: the numbers change at once, and nothing travels", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openGarden(page, 390, "light");
  await him(page).click();
  const habit = page.getByRole("button", { name: "Stretch", exact: true });
  await habit.click();
  expect(await page.locator(".flight").count()).toBe(0);
  expect(await page.locator("dialog .purse__number").nth(1).textContent()).toBe("5");
  await habit.click();
  await closeSheet(page);
});

for (const width of WIDTHS) {
  for (const theme of THEMES) {
    test(`the garden and its sheets at ${width} px, ${theme} theme`, async ({ page }) => {
      await openGarden(page, width, theme);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await expectTouchable(page, "main");
      const overflow = () =>
        page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(await overflow()).toBeLessThanOrEqual(0); // never sideways (§6.1)
      expect(await violations(page)).toEqual([]);

      const bar = page.getByRole("navigation", { name: "Garden" });
      const openers = [
        ["What did you do today?", him(page)],
        ["How it works", page.getByRole("button", { name: "How it works" })],
        ["Seed shop", bar.getByRole("button", { name: "Shop" })],
        ["Craft a new plant", bar.getByRole("button", { name: "Craft" })],
        ["Bag", bar.getByRole("button", { name: "Bag" })],
        ["Goals", bar.getByRole("button", { name: /^Goals/ })],
        ["Favours", bar.getByRole("button", { name: "Favours" })],
      ] as const;
      for (const [title, opener] of openers) {
        await opener.click();
        const sheet = page.getByRole("dialog", { name: title });
        await expect(sheet.getByRole("heading", { name: title, exact: true })).toBeFocused();
        await expectTouchable(page, "dialog");
        const wide = await sheet.locator(".sheet").evaluate((s) => s.scrollWidth - s.clientWidth);
        expect(wide, title).toBeLessThanOrEqual(0);
        expect(await violations(page), title).toEqual([]);
        await closeSheet(page);
        await expect(opener).toBeFocused();
      }
    });
  }
}
