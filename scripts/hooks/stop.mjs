// Stop: before Claude ends a turn with code changes, run typecheck, lint and
// the gates, and refuse newly skipped or focused tests. Exit 2 sends Claude
// back to work with the output. Vitest stays in pre-commit and CI (slow).
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { block, projectDir, readInput } from "./read-input.mjs";

const input = readInput();
if (input.stop_hook_active) process.exit(0);

const git = (...args) => execFileSync("git", args, { cwd: projectDir, encoding: "utf8" });
const CODE = /\.(ts|tsx|js|mjs|cjs|css|html|json|jsonc|sql)$/;
const changed = git("status", "--porcelain", "--untracked-files=all")
  .split("\n")
  .map((l) => l.slice(3).trim())
  .filter((p) => p && CODE.test(p) && !p.startsWith("research/") && !p.startsWith(".claude/"));
if (changed.length === 0) process.exit(0);

const bin = (name) => join(projectDir, "node_modules/.bin", name);
const steps = [
  ["tsc app", bin("tsc"), ["-p", "tsconfig.app.json", "--noEmit"]],
  ["tsc worker", bin("tsc"), ["-p", "tsconfig.worker.json", "--noEmit"]],
  ["tsc node", bin("tsc"), ["-p", "tsconfig.node.json", "--noEmit"]],
  ["eslint", bin("eslint"), ["."]],
  ["gates", process.execPath, [join(projectDir, "scripts/gates.mjs"), projectDir]],
];
const failures = [];
for (const [label, cmd, args] of steps) {
  try {
    execFileSync(cmd, args, { cwd: projectDir, encoding: "utf8", stdio: "pipe" });
  } catch (e) {
    failures.push(`── ${label} failed\n${String(e.stdout ?? "")}${String(e.stderr ?? "")}`.trim());
  }
}

// "Do not delete, skip or weaken a test" (AGENTS.md), made mechanical.
const WEAKENED = /\.(skip|only)\(|\b(it|test|describe)\.todo\(|\bx(it|describe|test)\(/;
const added = git("diff", "HEAD", "-U0", "--", "tests", "src")
  .split("\n")
  .filter((l) => l.startsWith("+") && !l.startsWith("+++"));
const untrackedTests = changed.filter((p) => p.startsWith("tests/") && /\.test\.tsx?$/.test(p));
for (const p of untrackedTests) {
  try {
    added.push(...readFileSync(join(projectDir, p), "utf8").split("\n"));
  } catch {
    // Deleted in the working tree; nothing to scan.
  }
}
const weakened = added.filter((l) => WEAKENED.test(l));
if (weakened.length > 0) {
  failures.push(
    `── skipped or focused test added (AGENTS.md: never skip or weaken a test)\n${weakened.join("\n")}`,
  );
}

if (failures.length > 0) block(failures.join("\n\n"));
