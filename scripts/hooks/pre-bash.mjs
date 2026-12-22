// PreToolUse on Bash: block installing an auth or state library (G4, G5).
import { forbiddenPackage } from "../gate-rules.mjs";
import { block, readInput } from "./read-input.mjs";

const { tool_input: input = {} } = readInput();
const command = typeof input.command === "string" ? input.command : "";

for (const m of command.matchAll(/\b(?:pnpm|npm|yarn|bun)\s+(?:add|install|i)\b([^;&|]*)/g)) {
  for (const arg of (m[1] ?? "").trim().split(/\s+/)) {
    if (!arg || arg.startsWith("-")) continue;
    const name = arg.replace(/^(@?[^@]+).*$/, "$1");
    const why = forbiddenPackage(name);
    if (why) block(`✗ ${name}: ${why}`);
  }
}
