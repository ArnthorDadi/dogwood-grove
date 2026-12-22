// PostToolUse on Edit|Write|MultiEdit: format the file with Prettier. Never
// blocks; .prettierignore decides what is skipped.
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { projectDir, projectPath, readInput } from "./read-input.mjs";

const { tool_input: input = {} } = readInput();
const path = projectPath(input.file_path);
if (path !== null) {
  try {
    execFileSync(
      join(projectDir, "node_modules/.bin/prettier"),
      ["--write", "--ignore-unknown", "--log-level=silent", path],
      { cwd: projectDir, stdio: "ignore" },
    );
  } catch {
    // A formatting failure is lint's job to report, not this hook's.
  }
}
