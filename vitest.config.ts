import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

// The real migrations, applied to each test run's fresh local D1 by
// tests/worker/apply-migrations.ts.
const migrations = await readD1Migrations("./migrations");

export default defineConfig({
  test: {
    projects: [
      {
        // Integration tests: the real Worker in workerd with its real bindings.
        plugins: [
          cloudflareTest({
            wrangler: { configPath: "./wrangler.jsonc" },
            miniflare: { bindings: { TEST_MIGRATIONS: migrations } },
          }),
        ],
        test: {
          name: "worker",
          include: ["tests/worker/**/*.test.ts"],
          setupFiles: ["./tests/worker/apply-migrations.ts"],
        },
      },
      {
        // Unit tests that need Node (lint rules, gates, definitions).
        test: { name: "node", include: ["tests/node/**/*.test.ts"], environment: "node" },
      },
    ],
  },
});
