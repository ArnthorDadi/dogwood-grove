// Stop: before Claude ends a turn, refuse newly skipped or focused tests on
// this branch, and when code changed, run typecheck, lint and the gates.
// Exit 2 sends Claude back to work with the output. Vitest stays in
// pre-commit and CI (slow). The scripts run on the system Node: no wrangler.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { block, projectDir, readInput } from "./read-input.mjs";

const input = readInput();
if (input.stop_hook_active) process.exit(0);

const git = (...args) =>
  execFileSync("git", args, {
    cwd: projectDir,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
const tryGit = (...args) => {
  try {
    return git(...args);
  } catch {
    return "";
  }
};
const nul = (out) => out.split("\0").filter(Boolean);

const failures = [];

// "Do not delete, skip or weaken a test" (AGENTS.md), made mechanical: every
// line this branch adds, committed or not, since it left main.
const WEAKENED =
  /\.(skip|only|skipIf|runIf)\b|\b(it|test|describe)\.todo\b|\bx(it|describe|test)\(/;
const base = (
  tryGit("merge-base", "HEAD", "origin/main") || tryGit("merge-base", "HEAD", "main")
).trim();
const addedLines = (base ? tryGit("diff", base, "-U0", "--", "tests", "src") : "")
  .split("\n")
  .filter((l) => l.startsWith("+") && !l.startsWith("+++"));
const untracked = nul(
  tryGit("ls-files", "-z", "--others", "--exclude-standard", "--", "tests", "src"),
);
for (const p of untracked) {
  if (!/\.test\.tsx?$/.test(p)) continue;
  try {
    addedLines.push(...readFileSync(join(projectDir, p), "utf8").split("\n"));
  } catch {
    // Gone already; nothing to scan.
  }
}
const weakened = addedLines.filter((l) => WEAKENED.test(l));
if (weakened.length > 0) {
  failures.push(
    `── skipped or focused test added (AGENTS.md: never skip or weaken a test)\n${weakened.join("\n")}`,
  );
}

// Typecheck, lint and gates only when code changed in the working tree.
const CODE = /\.(ts|tsx|js|mjs|cjs|css|html|json|jsonc|sql|webmanifest)$/;
const changed = [
  ...nul(tryGit("diff", "-z", "--name-only", "HEAD")),
  ...nul(tryGit("ls-files", "-z", "--others", "--exclude-standard")),
].filter((p) => CODE.test(p) && !p.startsWith("research/"));

if (changed.length > 0) {
  const bin = (name) => join(projectDir, "node_modules/.bin", name);
  const steps = [
    ["tsc app", bin("tsc"), ["-p", "tsconfig.app.json", "--noEmit"]],
    ["tsc worker", bin("tsc"), ["-p", "tsconfig.worker.json", "--noEmit"]],
    ["tsc node", bin("tsc"), ["-p", "tsconfig.node.json", "--noEmit"]],
    ["eslint", bin("eslint"), ["."]],
    [
      "gates",
      process.execPath,
      ["--disable-warning=ExperimentalWarning", join(projectDir, "scripts/gates.mjs"), projectDir],
    ],
  ];
  for (const [label, cmd, args] of steps) {
    try {
      execFileSync(cmd, args, { cwd: projectDir, encoding: "utf8", stdio: "pipe" });
    } catch (e) {
      failures.push(
        `── ${label} failed\n${String(e.stdout ?? "")}${String(e.stderr ?? "")}`.trim(),
      );
    }
  }
}

if (failures.length > 0) block(failures.join("\n\n"));
