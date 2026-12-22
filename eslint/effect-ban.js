// D15 / AGENTS.md invariant 14: no React effect hooks in this repository.
// Read external state with useSyncExternalStore; do DOM work in event handlers
// or ref callbacks; start the initial fetch in the store module.
const BANNED = ["useEffect", "useLayoutEffect", "useInsertionEffect"];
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
    {
      selector: `MemberExpression[property.name=/^(${BANNED.join("|")})$/]`,
      message: MESSAGE,
    },
    {
      selector: `ObjectPattern > Property[key.name=/^(${BANNED.join("|")})$/]`,
      message: MESSAGE,
    },
  ],
};
