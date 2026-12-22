import { Linter } from "eslint";
import tseslint from "typescript-eslint";
import { describe, expect, it } from "vitest";
import { effectBanRules } from "../../eslint/effect-ban.js";

const linter = new Linter();
const config = [
  {
    files: ["**/*.tsx"],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: effectBanRules,
  },
];
const lint = (code: string) => linter.verify(code, config, { filename: "planted.tsx" });

describe("effect-hook ban (D15)", () => {
  it.each([
    ['import { useEffect } from "react"; useEffect(() => {}, []);'],
    ['import { useLayoutEffect as l } from "react"; l(() => {});'],
    ['import { useInsertionEffect } from "react";'],
    ['import React from "react"; React.useEffect(() => {});'],
    ['import * as R from "react"; R.useLayoutEffect(() => {});'],
    ['import React from "react"; const { useEffect: e } = React; e(() => {});'],
    ['import React from "react"; const { "useEffect": e } = React; e(() => {});'],
    ['import React from "react"; React["useLayoutEffect"](() => {});'],
  ])("flags %s", (code) => {
    expect(lint(code).length).toBeGreaterThan(0);
  });

  it("allows useSyncExternalStore", () => {
    expect(lint('import { useSyncExternalStore } from "react";')).toEqual([]);
  });
});
