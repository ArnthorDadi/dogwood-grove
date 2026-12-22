// D15 / AGENTS.md invariant 14: no React effect hooks in this repository.
// Read external state with useSyncExternalStore; do DOM work in event handlers
// or ref callbacks; start the initial fetch in the store module.
const BANNED = ["useEffect", "useLayoutEffect", "useInsertionEffect"];
const PATTERN = `/^(${BANNED.join("|")})$/`;
const MESSAGE =
  "Effect hooks are banned (D15, AGENTS.md invariant 14). Use useSyncExternalStore, an event handler or a ref callback.";

/** @type {import("eslint").Linter.RulesRecord} */
export const effectBanRules = {
  "no-restricted-imports": [
    "error",
    { paths: [{ name: "react", importNames: BANNED, message: MESSAGE }] },
  ],
  "no-restricted-syntax": [
    "error",
    // React.useEffect and React["useEffect"]
    { selector: `MemberExpression[property.name=${PATTERN}]`, message: MESSAGE },
    { selector: `MemberExpression[property.value=${PATTERN}]`, message: MESSAGE },
    // const { useEffect } = React and const { "useEffect": e } = React
    { selector: `ObjectPattern > Property[key.name=${PATTERN}]`, message: MESSAGE },
    { selector: `ObjectPattern > Property[key.value=${PATTERN}]`, message: MESSAGE },
  ],
};
