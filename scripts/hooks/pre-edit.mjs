// PreToolUse on Edit|Write|MultiEdit: block an edit that would write a gate
// violation, or that touches a generated research document. Same rules as
// `pnpm gates` (scripts/gate-rules.mjs), applied to the text being written.
import {
  checkPackageFragment,
  checkText,
  COPY_PATTERN,
  formatViolation,
  isGeneratedDoc,
  isUiSource,
} from "../gate-rules.mjs";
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
if (path === "package.json") found.push(...checkPackageFragment(path, text));
// An Edit fragment of bare JSX text ("You missed a day") parses as code, not
// as a string. A fragment with no code punctuation is read as copy.
if (isUiSource(path) && !/[;{}()=<>`"']/.test(text)) {
  const m = COPY_PATTERN.exec(text);
  if (m)
    found.push({
      rule: "NFR-010 copy",
      path,
      line: 0,
      found: m[0],
      why: "No deficit, failure or comparison copy (AGENTS.md invariant 12, NFR-010). Use the approved copy in design §7.5.",
    });
}
if (found.length > 0) {
  block(
    `Blocked by the project gates:\n${found.map((v) => formatViolation({ ...v, line: 0 })).join("\n")}`,
  );
}
