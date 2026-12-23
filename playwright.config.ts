import { defineConfig, devices } from "@playwright/test";

// D14: browser checks on the built app in the real runtime. Chromium only;
// VoiceOver, iOS push and "is it pleasant" stay human checks.
const port = Number(process.env.E2E_PORT ?? 8788);

export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/global-setup.ts",
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://localhost:${port}`,
    // workers.dev and some proxies refuse default library User-Agents.
    userAgent: "dogwood-grove-e2e/1.0",
  },
  webServer: {
    command: "scripts/e2e-server.sh",
    url: `http://localhost:${port}/api/health`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: { E2E_PORT: String(port) },
  },
});
