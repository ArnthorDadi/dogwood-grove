// PreToolUse on Bash: block installing an auth or state library (G4, G5).
import { forbiddenPackage } from "../gate-rules.mjs";
import { block, readInput } from "./read-input.mjs";

const { tool_input: input = {} } = readInput();
const command = typeof input.command === "string" ? input.command : "";

// pnpm add x, pnpm -w add x, pnpm --filter app add "x@1", npm i x, yarn add x …
const INSTALL = /\b(?:pnpm|npm|yarn|bun)\b[^;&|\n]*?\s(?:add|install|i)\s([^;&|\n]*)/g;
for (const m of command.matchAll(INSTALL)) {
  for (const raw of (m[1] ?? "").trim().split(/\s+/)) {
    const arg = raw.replace(/^["']|["']$/g, "");
    if (!arg || arg.startsWith("-")) continue;
    const name = arg.replace(/^(@?[^@]+).*$/, "$1");
    const hit = forbiddenPackage(name);
    if (hit) block(`✗ ${hit.rule}  ${name}\n    ${hit.why}`);
  }
}
