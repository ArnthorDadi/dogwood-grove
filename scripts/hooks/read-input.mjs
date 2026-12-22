// Shared by the Claude Code hooks: read the hook's JSON from stdin and resolve
// paths against the project root.
import { readFileSync } from "node:fs";
import { relative, resolve, sep } from "node:path";

export const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

/** @returns {any} */
export function readInput() {
  const raw = readFileSync(0, "utf8");
  return raw.trim() ? JSON.parse(raw) : {};
}

/** Forward-slash path relative to the project, or null when outside it. */
export function projectPath(filePath) {
  if (typeof filePath !== "string") return null;
  const rel = relative(projectDir, resolve(projectDir, filePath));
  if (rel.startsWith("..")) return null;
  // An agent worktree is a full checkout: gate it by its own repo paths.
  return rel
    .split(sep)
    .join("/")
    .replace(/^\.claude\/worktrees\/[^/]+\//, "");
}

/** Exit 2: Claude Code blocks the action and shows stderr to Claude. */
export function block(message) {
  process.stderr.write(`${message}\n`);
  process.exit(2);
}
