// PreToolUse on Edit|Write|MultiEdit: block an edit that would write a gate
// violation, or that touches a generated research document. Same rules as
// `pnpm gates` (scripts/gate-rules.mjs), applied to the text being written.
import { checkText, formatViolation, isGeneratedDoc } from "../gate-rules.mjs";
import { block, projectPath, readInput } from "./read-input.mjs";

const { tool_input: input = {} } = readInput();
const path = projectPath(input.file_path);
if (path === null) process.exit(0);

if (isGeneratedDoc(path)) {
  block(
    `✗ ${path} is generated. Edit research/<doc>/source/ and run python3 build_report.py in that folder (AGENTS.md, "The canonical documents").`,
  );
}

const text = [input.content, input.new_string, ...(input.edits ?? []).map((e) => e?.new_string)]
  .filter((t) => typeof t === "string")
  .join("\n");
const found = checkText(path, text);
if (found.length > 0) {
  block(
    `Blocked by the project gates:\n${found.map((v) => formatViolation({ ...v, line: 0 })).join("\n")}`,
  );
}
