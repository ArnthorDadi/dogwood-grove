import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import { effectBanRules } from "./eslint/effect-ban.js";

export default tseslint.config(
  {
    ignores: [
      "dist/",
      ".wrangler/",
      "playwright-report/",
      "test-results/",
      "worker-configuration.d.ts",
      "research/",
      "docs/",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      ...effectBanRules,
      "@typescript-eslint/no-unnecessary-type-assertion": "error",
    },
  },
  { files: ["**/*.{js,mjs}"], ...tseslint.configs.disableTypeChecked },
  {
    files: ["src/client/**/*.{ts,tsx}"],
    languageOptions: { globals: globals.browser },
  },
  {
    files: [
      "*.config.{js,ts}",
      "eslint/**/*.js",
      "scripts/**/*.mjs",
      "tests/node/**/*.ts",
      "e2e/**/*.ts",
    ],
    languageOptions: { globals: globals.node },
  },
);
