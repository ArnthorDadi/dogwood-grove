import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "../..");

function hook(script: string, input: unknown) {
  const r = spawnSync(process.execPath, [join(root, "scripts/hooks", script)], {
    input: JSON.stringify(input),
    encoding: "utf8",
    env: { ...process.env, CLAUDE_PROJECT_DIR: root },
  });
  return { code: r.status, stderr: r.stderr };
}

const edit = (file: string, new_string: string) =>
  hook("pre-edit.mjs", {
    tool_name: "Edit",
    tool_input: { file_path: join(root, file), old_string: "x", new_string },
  });

const bash = (command: string) =>
  hook("pre-bash.mjs", { tool_name: "Bash", tool_input: { command } });

// Assembled at run time so this file never holds a literal install command.
const install = (manager: string, verb: string, pkg: string) => `${manager} ${verb} ${pkg}`;

describe("Claude Code PreToolUse hooks", () => {
  it.each([
    ["useEffect", 'import { useEffect } from "react";', "D15 effect hook"],
    ["setInterval", "setInterval(load, 5000);", "G1 realtime"],
    ["#FFFFFF", "color: #FFFFFF;", "NFR-009 colour"],
  ])("block an edit that writes %s", (_name, text, rule) => {
    const r = edit("src/client/App.tsx", text);
    expect(r.code).toBe(2);
    expect(r.stderr).toContain(rule);
  });

  it("blocks a Write of a whole file too", () => {
    const r = hook("pre-edit.mjs", {
      tool_name: "Write",
      tool_input: { file_path: join(root, "src/client/x.css"), content: "a { color: #ffffff }" },
    });
    expect(r.code).toBe(2);
  });

  it("gates an agent worktree by its own repo paths", () => {
    expect(edit(".claude/worktrees/w1/src/client/App.tsx", "setInterval(f, 1);").code).toBe(2);
    expect(edit(".claude/worktrees/w1/research/frd/FRD.html", "<p>hi</p>").code).toBe(2);
  });

  it("blocks a fragment of bare deficit copy, and a G4/G5 package added to package.json", () => {
    expect(edit("src/client/App.tsx", "You missed a day").code).toBe(2);
    expect(edit("package.json", '"zustand": "5.0.0",').code).toBe(2);
    expect(edit("package.json", '"web-push": "3.6.7",').code).toBe(0);
  });

  it("blocks an edit to a generated research document", () => {
    const r = edit("research/frd/FRD.html", "<p>hi</p>");
    expect(r.code).toBe(2);
    expect(r.stderr).toContain("build_report.py");
  });

  it("allows a clean edit, and tests or docs that name the banned APIs", () => {
    expect(edit("src/client/App.tsx", "<p>Tap a bed to plant something.</p>").code).toBe(0);
    expect(edit("tests/node/x.test.ts", "setInterval(useEffect)").code).toBe(0);
    expect(edit("research/frd/source/frd-source.md", "#FFFFFF").code).toBe(0);
  });

  it("blocks installing an auth or state library, and allows others", () => {
    expect(bash(install("pnpm", "add", "zustand")).code).toBe(2);
    expect(bash(install("pnpm", "add -D", "@clerk/clerk-react@5")).code).toBe(2);
    expect(bash(`${install("npm", "install", "next-auth")} && echo done`).code).toBe(2);
    expect(bash(install("pnpm", "add", '"zustand"')).code).toBe(2);
    expect(bash(install("pnpm -w", "add", "jotai")).code).toBe(2);
    expect(bash(install("pnpm --filter app", "add", "valtio")).code).toBe(2);
    expect(bash(install("pnpm", "add -D", "web-push")).code).toBe(0);
    expect(bash("pnpm install --frozen-lockfile").code).toBe(0);
  });
});
