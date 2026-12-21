#!/usr/bin/env python3
"""Keep the assistant's name out of commit messages and pull request text.

Owner decision, 2026-12-21: the repository is public and its history should
read as the project's own. Two entry points share one rule:

  no_claude.py commit-msg <file>
      Git commit-msg hook (see .githooks/commit-msg). Removes attribution
      lines from the message file, then rejects the commit if the word is
      still there.

  no_claude.py pretool
      Claude Code PreToolUse hook on Bash (see .claude/settings.json). For
      `gh pr create`, `gh pr edit` and `gh pr comment`: removes attribution
      lines from a --body-file in place, then blocks the call (exit 2) if the
      title or body still names the assistant. Inline text is never rewritten
      behind the user's back; the call is blocked and the reason explains why.

The rule: lines that are pure attribution are removed —
  Co-Authored-By: ... Claude / ...@anthropic.com
  any line "Generated with ... Claude ..." (with or without the robot emoji)
Anything else that still contains "claude" (any case) is refused, so it can be
reworded by a person rather than mangled by a regex.
"""
import json
import re
import shlex
import sys

WORD = re.compile(r"claude", re.IGNORECASE)
ATTRIBUTION = [
    re.compile(r"^\s*co-authored-by:.*(claude|anthropic\.com)", re.IGNORECASE),
    re.compile(r"generated\s+(with|by)\b.*claude", re.IGNORECASE),
]


def strip_attribution(text):
    """Return text without attribution lines and without trailing blank lines."""
    kept = [line for line in text.splitlines() if not any(p.search(line) for p in ATTRIBUTION)]
    while kept and not kept[-1].strip():
        kept.pop()
    out = "\n".join(kept)
    return out + "\n" if text.endswith("\n") and out else out


def offending_lines(text):
    return [line.strip() for line in text.splitlines() if WORD.search(line)]


# ── git commit-msg ──────────────────────────────────────────────────────────
def commit_msg(path):
    with open(path, encoding="utf-8") as f:
        original = f.read()
    cleaned = strip_attribution(original)
    if cleaned != original:
        with open(path, "w", encoding="utf-8") as f:
            f.write(cleaned)
        print("commit-msg: removed attribution lines naming the assistant.", file=sys.stderr)
    # Git drops '#' comment lines itself (the editor template), so skip them.
    left = offending_lines("\n".join(l for l in cleaned.splitlines() if not l.startswith("#")))
    if left:
        print(
            "commit-msg: the message still names the assistant. The repository is public and\n"
            "its history must read as the project's own (owner decision, 2026-12-21).\n"
            "Reword these lines:\n  " + "\n  ".join(left),
            file=sys.stderr,
        )
        return 1
    return 0


# ── Claude Code PreToolUse on Bash ──────────────────────────────────────────
HEREDOC = re.compile(r"<<-?\s*(['\"]?)(\w+)\1[^\n]*\n(.*?)\n[ \t]*\2[ \t]*(?=\n|$)", re.DOTALL)
SEPARATORS = {";", "&&", "||", "|", "&", "\n"}


def pr_calls(command):
    """Yield (subcommand, options, stdin_text) for each `gh pr create|edit|comment`."""
    heredocs = [m.group(3) for m in HEREDOC.finditer(command)]
    # Drop heredoc bodies so shlex only sees the command lines.
    stripped = HEREDOC.sub(lambda m: "<<" + m.group(2), command)
    try:
        lex = shlex.shlex(stripped, posix=True, punctuation_chars=";&|")
        lex.whitespace_split = True
        tokens = list(lex)
    except ValueError:
        tokens = None

    if tokens is None:
        # Unparseable quoting: be safe, look at the whole text near a gh pr call.
        if re.search(r"\bgh\s+pr\s+(create|edit|comment)\b", command):
            yield "unparsed", {"text": command}, None
        return

    i = 0
    while i < len(tokens):
        if tokens[i] == "gh" and i + 2 < len(tokens) and tokens[i + 1] == "pr" \
                and tokens[i + 2] in ("create", "edit", "comment"):
            sub = tokens[i + 2]
            opts = {}
            j = i + 3
            while j < len(tokens) and tokens[j] not in SEPARATORS:
                tok = tokens[j]
                key, val = tok, None
                if tok.startswith("--") and "=" in tok:
                    key, val = tok.split("=", 1)
                if key in ("--title", "-t", "--body", "-b", "--body-file", "-F"):
                    if val is None and j + 1 < len(tokens):
                        val = tokens[j + 1]
                        j += 1
                    name = {"-t": "--title", "-b": "--body", "-F": "--body-file"}.get(key, key)
                    opts[name] = val
                j += 1
            stdin_text = heredocs[0] if opts.get("--body-file") == "-" and heredocs else None
            yield sub, opts, stdin_text
            i = j
        else:
            i += 1


def pretool():
    try:
        data = json.load(sys.stdin)
    except ValueError:
        return 0
    if data.get("tool_name") != "Bash":
        return 0
    command = (data.get("tool_input") or {}).get("command") or ""
    if "gh" not in command or "pr" not in command:
        return 0

    problems = []
    for sub, opts, stdin_text in pr_calls(command):
        if sub == "unparsed":
            if WORD.search(re.sub(r"\S*/\.?claude[\w./-]*", "", opts["text"])):
                problems.append("a gh pr call whose quoting could not be parsed mentions the assistant")
            continue
        for field in ("--title", "--body"):
            val = opts.get(field)
            if val is not None:
                if any(p.search(val) for p in ATTRIBUTION) or offending_lines(val):
                    problems.append(field + ": " + "; ".join(offending_lines(val)))
        path = opts.get("--body-file")
        if path and path != "-":
            try:
                with open(path, encoding="utf-8") as f:
                    original = f.read()
            except OSError:
                original = None
            if original is not None:
                cleaned = strip_attribution(original)
                if cleaned != original:
                    with open(path, "w", encoding="utf-8") as f:
                        f.write(cleaned)
                    print("removed attribution lines from " + path, file=sys.stderr)
                left = offending_lines(cleaned)
                if left:
                    problems.append("--body-file " + path + ": " + "; ".join(left))
        if stdin_text is not None:
            left = offending_lines(stdin_text)
            if left:
                problems.append("body on stdin: " + "; ".join(left))

    if problems:
        print(
            "Blocked: pull request text must not name the assistant (owner decision,\n"
            "2026-12-21; the repository is public). Remove attribution lines and reword:\n  - "
            + "\n  - ".join(problems),
            file=sys.stderr,
        )
        return 2
    return 0


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else ""
    if mode == "commit-msg" and len(sys.argv) > 2:
        sys.exit(commit_msg(sys.argv[2]))
    if mode == "pretool":
        sys.exit(pretool())
    print("usage: no_claude.py commit-msg <file> | pretool", file=sys.stderr)
    sys.exit(0)
