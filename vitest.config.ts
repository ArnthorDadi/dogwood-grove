import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        // Integration tests: the real Worker in workerd with its real bindings.
        plugins: [cloudflareTest({ wrangler: { configPath: "./wrangler.jsonc" } })],
        test: { name: "worker", include: ["tests/worker/**/*.test.ts"] },
      },
      {
        // Unit tests that need Node (lint rules, client helpers).
        test: { name: "node", include: ["tests/node/**/*.test.ts"], environment: "node" },
      },
    ],
  },
});
