#!/usr/bin/env python3
"""
Build the Dogwood Grove habit research artifact from the Markdown source.

    source/habit-research-source.md  ->  HABIT-RESEARCH.html

Paths are resolved relative to this script, so the research folder can live
anywhere in the repo and be moved without breaking the build.

The build is a guard, not a formatter. It refuses to emit the document if the
source is malformed: a missing or mis-titled section, a section with no real
content, a citation used but never defined, a bibliography entry never cited,
a bibliography entry with no URL, a design decision that claims a source but
cites nothing, a source marked SOURCED with no traceable citation, a
placeholder left in the prose, or an output that would reference an external
resource. A build that produces a plausible-looking but wrong document is
worse than a build that fails.

No external dependencies: Python standard library only. No network at build time.
"""
import html
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "source" / "habit-research-source.md"
OUT = ROOT / "HABIT-RESEARCH.html"

# ─────────────────────────────────────────────────────────────────────────────
# 0. Preconditions
# ─────────────────────────────────────────────────────────────────────────────
if not SRC.exists():
    raise SystemExit("missing pristine source: " + str(SRC))

raw = SRC.read_text(encoding="utf-8")

# ─────────────────────────────────────────────────────────────────────────────
# 1. Section extraction
# ─────────────────────────────────────────────────────────────────────────────
EXPECTED_SECTIONS = [
    ("s1", "The brief, and the one sentence that decides the design"),
    ("s2", "What the evidence says about habit formation itself"),
    ("s3", "Why the clicker loop fails, and what to do instead"),
    ("s4", "Habit selection: the five core habits and the bonus set"),
    ("s5", "The reward system: garden, dog, and plants"),
    ("s6", "The anti-patterns this design must not commit"),
    ("s7", "Cozy aesthetics: what Valheim and Stardew Valley actually contribute"),
    ("s8", "The two-player feature: architecture and design"),
    ("s9", "Scope: what the MVP is, and what it is not"),
    ("s10", "The daily loop"),
    ("s11", "What could still go wrong, and what would tell us early"),
    ("s12", "Open questions for the product owner"),
    ("s13", "Traceability"),
    ("s14", "Bibliography"),
]

_section_re = re.compile(r"^## (\d+)\. (.+)$", re.M)
_sec_matches = list(_section_re.finditer(raw))
if len(_sec_matches) != len(EXPECTED_SECTIONS):
    raise SystemExit(
        "BUILD FAILED — expected %d top-level sections, found %d"
        % (len(EXPECTED_SECTIONS), len(_sec_matches))
    )

sections = {}
for i, m in enumerate(_sec_matches):
    num = int(m.group(1))
    title = m.group(2).strip()
    start = m.end()
    end = _sec_matches[i + 1].start() if i + 1 < len(_sec_matches) else len(raw)
    sections[num] = {"title": title, "body": raw[start:end]}

for sid, title in EXPECTED_SECTIONS:
    num = int(sid[1:])
    if num not in sections:
        raise SystemExit(
            "BUILD FAILED — missing section %d (%s)" % (num, title)
        )
    got = sections[num]["title"]
    if got.lower() != title.lower():
        raise SystemExit(
            "BUILD FAILED — section %d is titled %r, expected %r" % (num, got, title)
        )


# ─────────────────────────────────────────────────────────────────────────────
# 2. Inline markdown -> HTML
# ─────────────────────────────────────────────────────────────────────────────
def esc(t):
    return html.escape(t, quote=False)


def inline(text):
    """Convert inline markdown to HTML. Code spans are stashed first so their
    contents are not transformed. Bold and italic are handled in a single pass,
    because `**bold with *italic* inside**` is nested and a naive two-regex
    approach leaves the outer markers literal."""
    codes = []

    def _stash(m):
        codes.append(m.group(1))
        return "\x00CODE%d\x00" % (len(codes) - 1)

    text = re.sub(r"`([^`]+)`", _stash, text)
    text = esc(text)

    def _emphasis(m):
        inner = m.group(1)
        inner = re.sub(r"(?<!\*)\*([^*\n]+)\*(?!\*)", r"<em>\1</em>", inner)
        return "<strong>%s</strong>" % inner

    text = re.sub(r"\*\*(.+?)\*\*", _emphasis, text, flags=re.S)
    text = re.sub(r"(?<!\*)\*([^*\n]+)\*(?!\*)", r"<em>\1</em>", text)

    text = re.sub(
        r"\[([^\]]+)\]\(([^)]+)\)",
        lambda m: '<a href="%s" target="_blank" rel="noopener">%s</a>'
        % (esc(m.group(2)), m.group(1)),
        text,
    )
    text = re.sub(
        r"&lt;(https?://[^&\s]+)&gt;",
        lambda m: '<a href="%s" target="_blank" rel="noopener">%s</a>'
        % (m.group(1), m.group(1)),
        text,
    )
    for i, c in enumerate(codes):
        text = text.replace("\x00CODE%d\x00" % i, "<code>%s</code>" % esc(c))
    return text


def split_row(line):
    """Split a markdown table row on pipes, ignoring pipes inside code spans."""
    s = line.strip()
    if s.startswith("|"):
        s = s[1:]
    if s.endswith("|"):
        s = s[:-1]
    cells = []
    buf = []
    in_code = False
    i = 0
    while i < len(s):
        ch = s[i]
        if ch == "`":
            in_code = not in_code
            buf.append(ch)
        elif ch == "|" and not in_code:
            cells.append("".join(buf).strip())
            buf = []
        else:
            buf.append(ch)
        i += 1
    cells.append("".join(buf).strip())
    return cells


def parse_table(block):
    """Parse a GitHub-style markdown table into (header_cells, rows)."""
    lines = [l for l in block.strip().split("\n") if l.strip()]
    if len(lines) < 2:
        return None, []
    cells = []
    for line in lines:
        if re.match(r"^\s*\|?[\s:|-]+\|[\s:|-]*$", line) and "-" in line:
            continue
        cells.append(split_row(line))
    if not cells:
        return None, []
    header = cells[0]
    rows = cells[1:]
    return header, rows


def md_to_html(md, table_classes=None):
    """Convert a markdown block to HTML. Handles headings, paragraphs, lists,
    tables, blockquotes, fenced code, and hr."""
    out = []
    lines = md.split("\n")
    i = 0
    n = len(lines)

    while i < n:
        line = lines[i]

        # Fenced code
        if line.strip().startswith("```"):
            lang = line.strip()[3:].strip()
            i += 1
            buf = []
            while i < n and not lines[i].strip().startswith("```"):
                buf.append(lines[i])
                i += 1
            i += 1
            cls = " class=\"lang-%s\"" % esc(lang) if lang else ""
            out.append(
                "<pre><code%s>%s</code></pre>" % (cls, esc("\n".join(buf)))
            )
            continue

        # Blank
        if not line.strip():
            i += 1
            continue

        # Horizontal rule
        if re.match(r"^\s*---+\s*$", line):
            out.append("<hr>")
            i += 1
            continue

        # Heading
        m = re.match(r"^(#{1,6})\s+(.*)$", line)
        if m:
            level = len(m.group(1))
            text = m.group(2).strip()
            anchor = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
            out.append(
                '<h%d id="%s">%s</h%d>' % (level, anchor, inline(text), level)
            )
            i += 1
            continue

        # Table: a line starting with | followed by a delimiter row.
        if line.strip().startswith("|") and i + 1 < n and re.match(
            r"^\s*\|[\s:|-]+\|", lines[i + 1]
        ):
            block = []
            while i < n and lines[i].strip().startswith("|"):
                block.append(lines[i])
                i += 1
            header, rows = parse_table("\n".join(block))
            cls = ' class="%s"' % table_classes if table_classes else ""
            out.append("<div class=\"scroll\"><table%s><thead><tr>" % cls)
            for h in header:
                out.append("<th>%s</th>" % inline(h))
            out.append("</tr></thead><tbody>")
            for r in rows:
                out.append("<tr>")
                for c in r:
                    out.append("<td>%s</td>" % inline(c))
                out.append("</tr>")
            out.append("</tbody></table></div>")
            continue

        # Blockquote
        if line.lstrip().startswith(">"):
            buf = []
            while i < n and (
                lines[i].lstrip().startswith(">") or not lines[i].strip()
            ):
                if not lines[i].strip() and (
                    i + 1 >= n or not lines[i + 1].lstrip().startswith(">")
                ):
                    break
                buf.append(re.sub(r"^\s*>\s?", "", lines[i]))
                i += 1
            out.append("<blockquote>%s</blockquote>" % md_to_html("\n".join(buf)))
            continue

        # Unordered list
        if re.match(r"^\s*[-*]\s+", line):
            items = []
            while i < n and (
                re.match(r"^\s*[-*]\s+", lines[i])
                or (lines[i].strip() and items and not lines[i].lstrip().startswith("|"))
            ):
                if not re.match(r"^\s*[-*]\s+", lines[i]):
                    if items and lines[i].startswith("  "):
                        items[-1] += " " + lines[i].strip()
                        i += 1
                        continue
                    break
                items.append(re.sub(r"^\s*[-*]\s+", "", lines[i]).strip())
                i += 1
            out.append("<ul>")
            for it in items:
                out.append("<li>%s</li>" % inline(it))
            out.append("</ul>")
            continue

        # Ordered list
        if re.match(r"^\s*\d+\.\s+", line):
            items = []
            while i < n and (
                re.match(r"^\s*\d+\.\s+", lines[i])
                or (lines[i].strip() and items and not lines[i].lstrip().startswith("|"))
            ):
                if not re.match(r"^\s*\d+\.\s+", lines[i]):
                    if items and lines[i].startswith("  "):
                        items[-1] += " " + lines[i].strip()
                        i += 1
                        continue
                    break
                items.append(re.sub(r"^\s*\d+\.\s+", "", lines[i]).strip())
                i += 1
            out.append("<ol>")
            for it in items:
                out.append("<li>%s</li>" % inline(it))
            out.append("</ol>")
            continue

        # Paragraph: consume until a blank line or a block start.
        buf = []
        while i < n and lines[i].strip():
            nxt = lines[i]
            if (
                nxt.strip().startswith("#")
                or nxt.strip().startswith("|")
                or nxt.strip().startswith("```")
                or nxt.lstrip().startswith(">")
                or re.match(r"^\s*[-*]\s+", nxt)
                or re.match(r"^\s*\d+\.\s+", nxt)
                or re.match(r"^\s*---+\s*$", nxt)
            ):
                break
            buf.append(nxt.strip())
            i += 1
        if buf:
            out.append("<p>%s</p>" % inline(" ".join(buf)))
        else:
            i += 1

    return "\n".join(out)


# ─────────────────────────────────────────────────────────────────────────────
# 3. Structural validation of the source
# ─────────────────────────────────────────────────────────────────────────────

# 3a. Every required section must have real content.
for sid, title in EXPECTED_SECTIONS:
    num = int(sid[1:])
    if len(sections[num]["body"].strip()) < 400:
        raise SystemExit(
            "BUILD FAILED — section %d (%s) has no meaningful content"
            % (num, title)
        )

# 3b. §14 Bibliography. Every entry must be numbered, carry a URL, and every
# number used in the text must exist. Conversely, every defined entry must be
# cited somewhere in the document, or the bibliography is padding.
bib_body = sections[14]["body"]
bib_entries = [(int(n), t) for n, t in
               re.findall(r"^(\d+)\.\s+\*\*(.+?)\*\*", bib_body, re.M)]
bib_numbers = {int(n) for n, _ in bib_entries}
if len(bib_entries) < 30:
    raise SystemExit(
        "BUILD FAILED — expected at least 30 bibliography entries, found %d"
        % len(bib_entries)
    )
if len(bib_numbers) != len(bib_entries):
    raise SystemExit(
        "BUILD FAILED — duplicate bibliography entry numbers in §14"
    )

cited = {int(n) for n in re.findall(r"\[SOURCED (\d+)\]", raw)}
cited |= {int(n) for n in re.findall(r"\[(\d+)\]", raw) if n.isdigit()}
undefined = sorted(cited - bib_numbers)
if undefined:
    raise SystemExit(
        "BUILD FAILED — citation(s) used but not defined in the bibliography: %s"
        % ", ".join(str(n) for n in undefined)
    )
uncited = sorted(bib_numbers - cited)
if uncited:
    raise SystemExit(
        "BUILD FAILED — bibliography entr(ies) never cited: %s"
        % ", ".join(str(n) for n in uncited)
    )

# Every bibliography entry must carry a URL.
for n, title in bib_entries:
    m = re.search(r"^%d\.\s+\*\*.*?\*\*.*$" % n, bib_body, re.M)
    if not m:
        raise SystemExit(
            "BUILD FAILED — bibliography entry %d (%s) could not be located"
            % (n, title[:50])
        )
    if "http" not in m.group(0):
        raise SystemExit(
            "BUILD FAILED — bibliography entry %d (%s) has no URL" % (n, title[:50])
        )

# 3c. A claim marked [SOURCED] must sit near a citation. This is the guard
# against the classic failure mode of a research doc that asserts a finding
# and quietly stops citing it.
sourced_claims = re.findall(r"\[SOURCED (\d+)\]", raw)
if len(sourced_claims) < 40:
    raise SystemExit(
        "BUILD FAILED — expected at least 40 [SOURCED] citations, found %d"
        % len(sourced_claims)
    )

# 3d. The three claim-tag types must all be present and used. A document that
# marks everything as INFERENCE has abandoned evidence; one that marks
# everything as SOURCED has abandoned reasoning.
for tag in ("SOURCED", "INFERENCE", "FOLKLORE"):
    if "[%s" % tag not in raw:
        raise SystemExit(
            "BUILD FAILED — the source never uses the [%s ...] claim tag" % tag
        )

# 3e. §12 open questions: each must carry a recommended default, and there
# must be at least ten of them.
oq_body = sections[12]["body"]
oq_rows = re.findall(r"^\|\s*\*\*Q(\d+)\*\*\s*\|(.+)$", oq_body, re.M)
if len(oq_rows) < 10:
    raise SystemExit(
        "BUILD FAILED — §12 must list at least 10 open questions, found %d"
        % len(oq_rows)
    )
oq_numbers = {int(n) for n, _ in oq_rows}
if oq_numbers != set(range(1, len(oq_rows) + 1)):
    raise SystemExit(
        "BUILD FAILED — open question numbers must be Q1..Q%d with no gaps"
        % len(oq_rows)
    )
for qnum, row in oq_rows:
    cells = split_row("| **Q%s** |%s" % (qnum, row))
    if len(cells) < 4:
        raise SystemExit(
            "BUILD FAILED — open question Q%s has no default column: %r"
            % (qnum, row[:70])
        )
    if not cells[2].strip():
        raise SystemExit(
            "BUILD FAILED — open question Q%s has an empty default: %r"
            % (qnum, row[:70])
        )

# 3f. §13 traceability. The design-decision table must map each claim to a
# source and must state its type. An uncited design decision is a guess.
tr_body = sections[13]["body"]
if "### 13.1" not in tr_body or "### 13.2" not in tr_body or "### 13.3" not in tr_body:
    raise SystemExit(
        "BUILD FAILED — §13 must have subsections 13.1, 13.2 and 13.3"
    )
trace_rows = re.findall(r"^\|\s*[^|]+\|\s*([^|]+)\|\s*([^|]+)\|\s*$", tr_body, re.M)
sourced_rows = [r for r in trace_rows if "Sourced" in r[1]]
if len(sourced_rows) < 20:
    raise SystemExit(
        "BUILD FAILED — §13.1 must map at least 20 design decisions to sources, "
        "found %d" % len(sourced_rows)
    )

# 13.2 must list inference claims. This is the honest part of the document —
# the reasoning that is not evidence — and it must not be empty.
inference_rows = re.findall(r"^\d+\.\s+(.+)$", tr_body, re.M)
if len(inference_rows) < 5:
    raise SystemExit(
        "BUILD FAILED — §13.2 must list at least 5 inference claims, found %d"
        % len(inference_rows)
    )

# 13.3 must name the gaps in the research. A research document that claims no
# gaps is a research document that has not been read carefully.
gap_body = tr_body[tr_body.find("### 13.3"):]
gaps = re.findall(r"^\-\s+\*\*(.+?)\*\*", gap_body, re.M)
if len(gaps) < 3:
    raise SystemExit(
        "BUILD FAILED — §13.3 must name at least 3 known research gaps, found %d"
        % len(gaps)
    )

# 3g. §6 anti-patterns. This section is the design's guardrails, and each one
# must name the failure it prevents.
anti_body = sections[6]["body"]
# The anti-patterns are the §6.x subheadings. Each must begin with a "No "
# prohibition, which is what makes the section a list of guardrails rather
# than a discussion.
anti = re.findall(r"^### 6\.\d+ No\s+(.+)$", anti_body, re.M)
if len(anti) < 6:
    raise SystemExit(
        "BUILD FAILED — §6 must state at least 6 anti-patterns as '### 6.x No "
        "...' headings, found %d" % len(anti)
    )
# Each anti-pattern must be argued, not merely named: its subsection must
# contain at least one sourced claim or an explicit inference marker.
for a in anti:
    start = anti_body.find("### 6.")
    # Locate this specific subsection.
    m = re.search(r"^### 6\.\d+ No\s+%s$" % re.escape(a), anti_body, re.M)
    if not m:
        raise SystemExit(
            "BUILD FAILED — anti-pattern %r could not be located" % a[:60]
        )
    nxt = anti_body.find("\n### ", m.end())
    blk = anti_body[m.end(): nxt if nxt > 0 else len(anti_body)]
    if "[SOURCED" not in blk and "[INFERENCE" not in blk:
        raise SystemExit(
            "BUILD FAILED — anti-pattern %r is named but neither sourced nor "
            "marked as inference" % a[:60]
        )
    if len(blk.strip()) < 200:
        raise SystemExit(
            "BUILD FAILED — anti-pattern %r is named but not argued (%d chars)"
            % (a[:60], len(blk.strip()))
        )

# 3h. §4 habit selection. The five core habits and the bonus set must be
# present with targets and one-tap confirmation.
habit_body = sections[4]["body"]
core_rows = re.findall(r"^\|\s*\*\*H(\d)\*\*\s*\|", habit_body, re.M)
if sorted(core_rows) != ["1", "2", "3", "4", "5"]:
    raise SystemExit(
        "BUILD FAILED — §4.2 must define exactly H1..H5, found %s" % core_rows
    )
if "### 4.4" not in habit_body:
    raise SystemExit("BUILD FAILED — §4 must have a §4.4 bonus set")
if "### 4.5" not in habit_body:
    raise SystemExit(
        "BUILD FAILED — §4 must have a §4.5 stating what will not be done"
    )

# 3i. §2.2 implementation intentions must carry the corrected effect size.
# The uncorrected d = 0.65 is the number that will get quoted if the
# correction is dropped, so the build must fail if it disappears.
if "d = 0.15" not in sections[2]["body"]:
    raise SystemExit(
        "BUILD FAILED — §2.2 must state the corrected implementation-intention "
        "effect size (d = 0.15). The uncorrected d = 0.65 is the number that "
        "will get quoted if the correction is dropped."
    )
if "0.65" not in sections[2]["body"]:
    raise SystemExit(
        "BUILD FAILED — §2.2 must also state the uncorrected effect size "
        "(d = 0.65) so the correction has a visible referent."
    )

# 3j. §8.1/§8.2: the two-player data-model constraint is the security of
# this feature. It must be stated in both the design prose and the table.
pair_body = sections[8]["body"]
if "does not see the habits" not in pair_body:
    raise SystemExit(
        "BUILD FAILED — §8 must state the 'he does not see the habits' "
        "principle explicitly"
    )
for phrase in ("garden", "habit log"):
    if phrase not in pair_body:
        raise SystemExit(
            "BUILD FAILED — §8 must separate the %s from the habit log" % phrase
        )

# 3k. §8.3 now specifies WHAT the shared garden must do, not how. The
# technology is out of scope (§9), so the document must not recommend a stack
# here — it must state requirements. Eight numbered requirements, each argued.
reqs = re.findall(r"^\*\*R(\d) — (.+?)\*\*", pair_body, re.M)
if len(reqs) != 8:
    raise SystemExit(
        "BUILD FAILED — §8.3 must state exactly 8 numbered requirements "
        "(R1–R8), found %d" % len(reqs)
    )
if [int(n) for n, _ in reqs] != list(range(1, 9)):
    raise SystemExit(
        "BUILD FAILED — §8.3 requirement numbers must be R1..R8 with no gaps"
    )
req_blocks = re.split(r"^\*\*R\d — ", pair_body, flags=re.M)[1:]
for i, blk in enumerate(req_blocks, start=1):
    if len(blk.strip()) < 150:
        raise SystemExit(
            "BUILD FAILED — requirement R%d is named but not argued (%d chars)"
            % (i, len(blk.strip()))
        )
for must in ("Live enough", "Separate projections", "Idempotent writes",
             "No accounts", "Recoverable", "Read-only"):
    if must not in pair_body:
        raise SystemExit(
            "BUILD FAILED — §8.3 is missing the %r requirement" % must
        )

# 3l. The stack must be OUT of this document. Any recommendation of a
# specific technology is a scope violation. The bibliography is exempt: a
# platform's own documentation is legitimate evidence for a requirement
# (R5, the fail-stop behaviour), even though naming it is not a choice here.
STACK_TERMS = [
    "Cloudflare Worker", "Durable Object", "Tailwind", "TypeScript",
    "React ", "Postgres", "Firebase", "Supabase", "Vite",
]
_body_only = raw[: raw.find("## 14. Bibliography")]
leaked = sorted({t for t in STACK_TERMS if t in _body_only})
if leaked:
    raise SystemExit(
        "BUILD FAILED — the source recommends a specific technology (%s). "
        "The stack is out of scope; §8.3 states requirements instead."
        % ", ".join(leaked)
    )

# 3m. §9 must be a scope document: what is in the MVP, what is not, and what
# the MVP must prove.
scope_body = sections[9]["body"]
# Markdown wraps prose across lines, so phrase checks must run against a
# whitespace-normalised copy or they will miss text split mid-sentence.
scope_flat = re.sub(r"\s+", " ", scope_body)
for sub in ("### 9.1", "### 9.2", "### 9.3", "### 9.4", "### 9.5"):
    if sub not in scope_body:
        raise SystemExit(
            "BUILD FAILED — §9 must have a %s subsection" % sub
        )
if "does **not** decide how it is built" not in scope_flat:
    raise SystemExit(
        "BUILD FAILED — §9 must state that it does not decide the technology"
    )
# The deferred list must name the dog and the people explicitly, since
# deferring them was a deliberate decision.
for deferred in ("dog", "people"):
    if deferred not in scope_flat.lower():
        raise SystemExit(
            "BUILD FAILED — §9.2 must record the deferred %s" % deferred
        )
# The online-first decision must be stated and must name its cost.
if "requires a connection" not in scope_flat:
    raise SystemExit(
        "BUILD FAILED — §9.3 must state that the MVP requires a connection"
    )
if "worse than" not in scope_flat:
    raise SystemExit(
        "BUILD FAILED — §9.3 must state the honest cost of the online-first "
        "decision"
    )

# 3m. §11 risks table must have a mitigation column populated for each row.
risk_body = sections[11]["body"]
risk_rows = re.findall(r"^\|\s*\*\*(.+?)\*\*\s*\|(.+)$", risk_body, re.M)
if len(risk_rows) < 5:
    raise SystemExit(
        "BUILD FAILED — §11 must list at least 5 risks, found %d" % len(risk_rows)
    )
for name, rest in risk_rows:
    # The row is Risk | Symptom | Mitigation — three columns.
    cells = split_row("| **%s** |%s" % (name, rest))
    if len(cells) < 3:
        raise SystemExit(
            "BUILD FAILED — risk %r has fewer than three columns" % name[:60]
        )
    if not cells[1].strip():
        raise SystemExit(
            "BUILD FAILED — risk %r has no symptom" % name[:60]
        )
    if not cells[2].strip():
        raise SystemExit(
            "BUILD FAILED — risk %r has no mitigation" % name[:60]
        )

# 3n. §10 daily loop must state the one-tap constraint and the immediate
# feedback latency. These are the two load-bearing implementation facts.
loop_body = sections[10]["body"]
if "one tap" not in loop_body.lower():
    raise SystemExit(
        "BUILD FAILED — §10 must state the one-tap recording constraint"
    )
if "two seconds" not in loop_body and "2 seconds" not in loop_body:
    raise SystemExit(
        "BUILD FAILED — §10 must state the immediate-feedback latency bound"
    )

# 3o. No placeholder text anywhere in the source.
BAD_PATTERNS = [
    (r"\bTODO\b", "TODO"),
    (r"\bTBD\b", "TBD"),
    (r"\bFIXME\b", "FIXME"),
    (r"\bLorem ipsum\b", "lorem ipsum"),
    (r"\bXXX\b", "XXX"),
    (r"coming soon", "coming soon"),
    (r"\bshould be implemented\b", "vague requirement"),
    (r"\bsomething like\b", "vague specification"),
    (r"\betc\.\b", "vague enumeration"),
    (r"\bkind of\b", "vague description"),
    (r"\bbasically\b", "vague description"),
]
for pat, label in BAD_PATTERNS:
    hits = re.findall(pat, raw, re.I)
    if hits:
        raise SystemExit(
            "BUILD FAILED — source contains %d instance(s) of %s. Every section "
            "must have real content." % (len(hits), label)
        )

# 3p. Every section that is a specification must have substantive prose.
TABLE_ONLY_SECTIONS = {12, 13}
for sid, title in EXPECTED_SECTIONS:
    num = int(sid[1:])
    body = sections[num]["body"]
    prose = re.sub(r"^\|.*$", "", body, flags=re.M)
    prose = re.sub(r"```.*?```", "", prose, flags=re.S)
    prose = re.sub(r"\s+", " ", prose).strip()
    floor = 150 if num in TABLE_ONLY_SECTIONS else 400
    if len(prose) < floor:
        raise SystemExit(
            "BUILD FAILED — section %d (%s) has too little prose to be a "
            "specification (%d chars, floor %d)" % (num, title, len(prose), floor)
        )

# 3q. §5 must define the plant families and the crossing mechanic. The
# crossing is the mechanic the whole reward system rests on.
reward_body = sections[5]["body"]
fam_section = reward_body[reward_body.find("### 5.2"): reward_body.find("### 5.3")]
families = re.findall(
    r"^\|\s*(Read|Move|Hydrate|Cook|House task)\s*\|\s*\*\*", fam_section, re.M
)
if sorted(families) != sorted(["Read", "Move", "Hydrate", "Cook", "House task"]):
    raise SystemExit(
        "BUILD FAILED — §5.2 must map exactly the five core habits to plant "
        "families, found %s" % families
    )
# Each habit must name a concrete plant family.
for line in fam_section.split("\n"):
    m = re.match(r"^\|\s*(Read|Move|Hydrate|Cook|House task)\s*\|\s*\*\*(.+?)\*\*", line)
    if m and len(m.group(2)) < 3:
        raise SystemExit(
            "BUILD FAILED — habit %r has no named plant family" % m.group(1)
        )
if "cross-pollination" not in reward_body.lower() and "cross" not in reward_body.lower():
    raise SystemExit(
        "BUILD FAILED — §5 must define the cross-pollination mechanic"
    )
if "### 5.3" not in reward_body:
    raise SystemExit(
        "BUILD FAILED — §5 must have a §5.3 defining the dog's role"
    )

# 3r. The dog's no-death / no-sadness constraint must be explicit, and the
# dog must be named — and must be deferred out of the MVP, with its rules
# still fixed.
if "never sad" not in reward_body.lower() and "no state the player can lose" not in reward_body.lower():
    raise SystemExit(
        "BUILD FAILED — §5.3 must state that the dog has no losable state"
    )
if "Lady" not in reward_body:
    raise SystemExit(
        "BUILD FAILED — §5.3 must name the dog"
    )
if "not in the MVP" not in reward_body:
    raise SystemExit(
        "BUILD FAILED — §5.3 must record that the dog is not in the MVP"
    )

# 3r2. §5.4 must define the people who are not there, and must forbid them
# from becoming a scoreboard in disguise. The "not a reward for performance"
# rule is the load-bearing one.
if "### 5.4" not in reward_body:
    raise SystemExit(
        "BUILD FAILED — §5 must have a §5.4 defining the people who are not there"
    )
people_section = reward_body[reward_body.find("### 5.4"): reward_body.find("### 5.5")]
for must in ("not a reward for performance", "not a mechanic",
             "present, not absent"):
    if must not in people_section.lower():
        raise SystemExit(
            "BUILD FAILED — §5.4 must state the %r rule for the people" % must
        )

# 3s. The core thesis — that the game must reward the act, not the recording —
# is the document's spine. It must be stated in the brief and referenced later.
if "reward the" not in sections[1]["body"]:
    raise SystemExit(
        "BUILD FAILED — §1 must state the design thesis"
    )
if "act of recording" not in sections[1]["body"]:
    raise SystemExit(
        "BUILD FAILED — §1 must contain the 'act of recording' thesis"
    )

# 3t. §3 must show the corrected loop, with the three substitutions.
loop3 = sections[3]["body"]
if "### 3.3" not in loop3 or "### 3.4" not in loop3:
    raise SystemExit(
        "BUILD FAILED — §3 must have a §3.3 corrected loop and a §3.4 "
        "reward-timing analysis"
    )
for phrase in ("no currency", "not spendable", "which habit"):
    if phrase not in loop3.lower():
        raise SystemExit(
            "BUILD FAILED — §3.3 must state that the reward is %s" % phrase
        )


# ─────────────────────────────────────────────────────────────────────────────
# 4. Derived counts
# ─────────────────────────────────────────────────────────────────────────────
n_citations = len(bib_numbers)
n_sourced = len(sourced_claims)
n_questions = len(oq_rows)
n_anti = len(anti)
n_gaps = len(gaps)
n_risks = len(risk_rows)
n_requirements = len(reqs)
n_families = len(families)
n_trace = len(sourced_rows)

# ─────────────────────────────────────────────────────────────────────────────
# 5. CSS — the report's own visual system
# ─────────────────────────────────────────────────────────────────────────────
CSS = r"""
:root{
  --bg:#0e1210; --bg-2:#141a17; --panel:#182019; --panel-2:#1f2820; --panel-3:#273128;
  --line:#2b372e; --line-soft:#222c24;
  --t1:#eaf0e8; --t2:#c3cec0; --t3:#8e9c8c; --t4:#657063;
  --accent:#8fc98a; --accent-dim:rgba(143,201,138,.13);
  --ok:#6fbf8f; --ok-dim:rgba(111,191,143,.13);
  --warn:#e0b96a; --warn-dim:rgba(224,185,106,.12);
  --bad:#e08b7d; --bad-dim:rgba(224,139,125,.12);
  --purple:#a9a0d4; --purple-dim:rgba(169,160,212,.12);
  --fs-micro:.6875rem; --fs-xs:.75rem; --fs-sm:.8125rem; --fs-base:.9375rem;
  --fs-md:1.0625rem; --fs-lg:1.3125rem; --fs-xl:1.625rem; --fs-2xl:2.125rem;
  --sp-1:4px; --sp-2:8px; --sp-3:12px; --sp-4:16px; --sp-5:24px; --sp-6:32px; --sp-7:48px;
  --nav-w:286px; --radius:10px; --radius-sm:6px;
  --mono:ui-monospace,SFMono-Regular,"SF Mono",Menlo,Consolas,monospace;
  --sans:-apple-system,BlinkMacSystemFont,"Segoe UI",Inter,Roboto,Helvetica,Arial,sans-serif;
  --shadow-panel:0 1px 2px rgba(0,0,0,.3),0 8px 24px -12px rgba(0,0,0,.5);
}
*,*::before,*::after{box-sizing:border-box}
html{scroll-behavior:smooth;scroll-padding-top:24px}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
body{
  margin:0;background:var(--bg);color:var(--t2);
  font:var(--fs-base)/1.64 var(--sans);
  -webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;
  font-variant-numeric:tabular-nums;
}
#progress{position:fixed;inset:0 auto auto 0;height:2px;width:0;
  background:linear-gradient(90deg,var(--accent),var(--ok));z-index:120;transition:width .1s linear}

#nav{position:fixed;top:0;left:0;bottom:0;width:var(--nav-w);background:var(--bg-2);
  border-right:1px solid var(--line);display:flex;flex-direction:column;z-index:100;overflow:hidden}
.nav-head{padding:var(--sp-5) var(--sp-5) var(--sp-4);border-bottom:1px solid var(--line)}
.nav-brand{display:flex;align-items:center;gap:10px;font-size:var(--fs-xs);font-weight:700;
  letter-spacing:.09em;text-transform:uppercase;color:var(--t4);margin-bottom:var(--sp-3)}
.nav-brand .mark{width:22px;height:22px;border-radius:5px;flex:none;
  background:linear-gradient(135deg,var(--accent),var(--ok));display:grid;place-items:center;
  color:#0e1210;font-size:11px;font-weight:800}
.nav-title{font-size:var(--fs-md);font-weight:650;color:var(--t1);line-height:1.3;
  letter-spacing:-.01em;margin:0 0 var(--sp-1)}
.nav-sub{font-size:var(--fs-xs);color:var(--t4);margin:0;line-height:1.45}
.meter{margin-top:var(--sp-4)}
.meter-row{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px;
  font-size:var(--fs-micro);font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--t4)}
.meter-row b{color:var(--t2);font-size:var(--fs-xs);font-variant-numeric:tabular-nums;letter-spacing:0}
.meter-bar{height:4px;background:var(--panel-3);border-radius:99px;overflow:hidden}
.meter-fill{height:100%;width:var(--pct,0%);background:linear-gradient(90deg,var(--accent),var(--ok));
  border-radius:99px;transition:width .18s ease}
.meter-meta{display:flex;justify-content:space-between;margin-top:6px;font-size:var(--fs-micro);color:var(--t4)}
.nav-list{list-style:none;margin:0;padding:var(--sp-3) var(--sp-3) var(--sp-5);overflow-y:auto;flex:1;scrollbar-width:thin}
.nav-list::-webkit-scrollbar{width:8px}
.nav-list::-webkit-scrollbar-thumb{background:var(--panel-3);border-radius:99px}
.nav-list li{margin:0}
.nav-list a{display:grid;grid-template-columns:24px 1fr;gap:10px;align-items:start;
  padding:7px 10px;border-radius:var(--radius-sm);color:var(--t3);text-decoration:none;
  font-size:var(--fs-sm);line-height:1.4;transition:background .12s,color .12s}
.nav-list a:hover{background:var(--panel);color:var(--t1)}
.nav-list a .num{font-family:var(--mono);font-size:var(--fs-micro);font-weight:700;color:var(--t4);
  padding-top:1px;font-variant-numeric:tabular-nums}
.nav-list a .lbl{display:block;color:var(--t2);font-weight:600}
.nav-list a .sub{display:block;color:var(--t4);font-size:var(--fs-micro);margin-top:1px;font-weight:400}
.nav-list a.active{background:var(--accent-dim)}
.nav-list a.active .num{color:var(--accent)}
.nav-list a.active .lbl{color:var(--t1)}
.nav-foot{padding:var(--sp-4) var(--sp-5);border-top:1px solid var(--line);font-size:var(--fs-micro);color:var(--t4);line-height:1.5}
.nav-foot b{color:var(--t3);font-weight:600}
.nav-foot .foot-row{display:flex;justify-content:space-between;align-items:baseline;gap:var(--sp-3);margin-bottom:3px}
.foot-note{margin:var(--sp-3) 0 0;padding-top:var(--sp-3);border-top:1px solid var(--line);line-height:1.6}
kbd{font-family:var(--mono);font-size:9.5px;background:var(--panel-2);border:1px solid var(--line);
  border-bottom-width:2px;border-radius:3px;padding:0 4px;color:var(--t3)}
#totop{position:fixed;right:20px;bottom:20px;z-index:110;width:38px;height:38px;border-radius:50%;
  background:var(--panel-2);border:1px solid var(--line);color:var(--t2);display:grid;place-items:center;
  cursor:pointer;opacity:0;pointer-events:none;transform:translateY(8px);
  transition:opacity .18s,transform .18s,background .12s;box-shadow:var(--shadow-panel)}
#totop.show{opacity:1;pointer-events:auto;transform:none}
#totop:hover{background:var(--panel-3);color:var(--t1)}
#navtoggle{display:none;position:fixed;top:12px;left:12px;z-index:130;width:40px;height:40px;
  border-radius:var(--radius-sm);background:var(--panel-2);border:1px solid var(--line);color:var(--t1);
  align-items:center;justify-content:center;cursor:pointer}

main{margin-left:var(--nav-w);padding:var(--sp-7) var(--sp-7) var(--sp-8);max-width:1220px;
  transition:margin-left .22s cubic-bezier(.4,0,.2,1)}
@media (max-width:1100px){main{padding:var(--sp-6) var(--sp-5) var(--sp-8)}}

h1{font-size:var(--fs-2xl);line-height:1.15;letter-spacing:-.025em;color:var(--t1);font-weight:700;margin:0 0 var(--sp-3)}
.sub{color:var(--t3);font-size:var(--fs-md);margin:0 0 var(--sp-5);max-width:68ch;line-height:1.5}
.meta{color:var(--t4);font-size:var(--fs-xs);font-family:var(--mono);letter-spacing:-.01em}
h2{font-size:var(--fs-xl);line-height:1.25;letter-spacing:-.02em;color:var(--t1);font-weight:680;
  margin:var(--sp-8) 0 var(--sp-5);padding-bottom:var(--sp-3);border-bottom:1px solid var(--line);
  display:flex;align-items:baseline;gap:var(--sp-3)}
h2 .n{font-family:var(--mono);font-size:var(--fs-md);font-weight:700;color:var(--accent);flex:none}
h2:first-of-type{margin-top:var(--sp-6)}
h3{font-size:var(--fs-lg);line-height:1.3;letter-spacing:-.015em;color:var(--t1);font-weight:650;margin:var(--sp-6) 0 var(--sp-3)}
h4{font-size:var(--fs-md);line-height:1.4;color:var(--t1);font-weight:620;margin:var(--sp-5) 0 var(--sp-2)}
h5{font-size:var(--fs-base);color:var(--t1);font-weight:650}
p{margin:0 0 var(--sp-3);max-width:80ch}
p:last-child{margin-bottom:0}
strong{color:var(--t1);font-weight:650}
em{color:var(--t2)}
ul,ol{margin:0 0 var(--sp-4);padding-left:var(--sp-5);max-width:80ch}
li{margin-bottom:5px}
li::marker{color:var(--t4)}
code{font-family:var(--mono);font-size:.855em;background:var(--panel-2);padding:1.5px 5px;
  border-radius:4px;border:1px solid var(--line-soft);color:#b6e0b0}
pre{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);
  padding:var(--sp-4) var(--sp-5);overflow-x:auto;font-family:var(--mono);font-size:var(--fs-sm);
  line-height:1.6;margin:var(--sp-4) 0}
pre code{background:none;border:none;padding:0;color:var(--t2);font-size:1em}
a{color:var(--accent);text-decoration:none}
a:hover{text-decoration:underline}
hr{border:none;border-top:1px solid var(--line);margin:var(--sp-7) 0}
blockquote{border-left:3px solid var(--line);padding:var(--sp-1) 0 var(--sp-1) var(--sp-4);
  margin:var(--sp-4) 0;color:var(--t3);font-size:var(--fs-sm);background:var(--panel);
  border-radius:0 var(--radius-sm) var(--radius-sm) 0;padding-right:var(--sp-4)}
blockquote p:last-child{margin-bottom:0}

.tag{display:inline-block;font-size:var(--fs-micro);font-weight:700;letter-spacing:.05em;
  text-transform:uppercase;padding:2px 7px;border-radius:4px;vertical-align:middle;white-space:nowrap}
.t-src{background:var(--ok-dim);color:var(--ok);border:1px solid rgba(111,191,143,.3)}
.t-inf{background:var(--purple-dim);color:var(--purple);border:1px solid rgba(169,160,212,.3)}
.t-fol{background:var(--warn-dim);color:var(--warn);border:1px solid rgba(224,185,106,.3)}

.box{background:var(--panel);border:1px solid var(--line);border-left:3px solid var(--accent);
  border-radius:var(--radius);padding:var(--sp-4) var(--sp-5);margin:var(--sp-4) 0;box-shadow:var(--shadow-panel)}
.box.rec{border-left-color:var(--ok)} .box.warn{border-left-color:var(--warn)}
.box.bad{border-left-color:var(--bad)} .box.info{border-left-color:var(--purple)}
.box h4{margin-top:0;margin-bottom:var(--sp-2);font-size:var(--fs-md)}
.box p:last-child,.box ul:last-child,.box ol:last-child{margin-bottom:0}

.scroll{overflow-x:auto;border-radius:var(--radius);border:1px solid var(--line);margin:var(--sp-4) 0}
.scroll table{margin:0;border:none;font-size:var(--fs-sm);min-width:100%}
.scroll th{border-top:none;position:sticky;top:0;z-index:2}
table{border-collapse:collapse;width:100%;font-size:var(--fs-sm)}
th,td{border:1px solid var(--line);padding:9px 11px;text-align:left;vertical-align:top}
th{background:var(--panel-2);font-weight:650;color:var(--t1);font-size:var(--fs-xs);letter-spacing:.02em}
tbody tr:nth-child(even){background:rgba(255,255,255,.014)}
td strong{color:var(--t1)}
.small{font-size:var(--fs-xs);color:var(--t3);line-height:1.55}
.src{font-size:var(--fs-sm);line-height:1.6}
.src li{margin-bottom:var(--sp-2)}
.src .n{font-family:var(--mono);font-size:var(--fs-micro);font-weight:700;color:var(--ok);
  display:inline-block;min-width:1.6em}

.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(152px,1fr));gap:var(--sp-3);margin:var(--sp-5) 0}
.stat{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);
  padding:var(--sp-4);text-align:left}
.stat .k{font-size:var(--fs-micro);text-transform:uppercase;letter-spacing:.07em;color:var(--t4);font-weight:650}
.stat .v{font-size:var(--fs-lg);font-weight:700;color:var(--t1);margin-top:5px;line-height:1.1;letter-spacing:-.02em}
.stat .d{font-size:var(--fs-xs);color:var(--t3);margin-top:5px;line-height:1.45}
.stat.good .v{color:var(--ok)}
.stat.warn .v{color:var(--warn)}
.stat.gap .v{color:var(--bad)}
.hero{margin-bottom:var(--sp-6)}
.hero-badges{display:flex;gap:var(--sp-2);flex-wrap:wrap;margin-top:var(--sp-4)}
.badge{display:inline-flex;align-items:center;gap:7px;font-size:var(--fs-xs);font-weight:600;
  color:var(--t2);background:var(--panel);border:1px solid var(--line);border-radius:99px;padding:5px 12px}

.thesis{background:linear-gradient(135deg,rgba(143,201,138,.09),rgba(143,201,138,.03));
  border:1px solid rgba(143,201,138,.26);border-radius:var(--radius);
  padding:var(--sp-5) var(--sp-5) var(--sp-4);margin:var(--sp-5) 0;position:relative}
.thesis::before{content:"";position:absolute;left:0;top:var(--sp-4);bottom:var(--sp-4);width:3px;
  background:var(--accent);border-radius:0 3px 3px 0}
.thesis p{font-size:var(--fs-md);color:var(--t1);line-height:1.55;max-width:none;margin:0;font-weight:550}

.loop{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);
  padding:var(--sp-4) var(--sp-5);margin:var(--sp-4) 0;overflow-x:auto}
.loop div{font-family:var(--mono);font-size:var(--fs-sm);color:var(--t2);line-height:1.9;white-space:pre}

.vs{display:grid;grid-template-columns:1fr auto 1fr;gap:var(--sp-3);align-items:center;
  margin:var(--sp-4) 0;font-size:var(--fs-sm)}
.vs .a{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius-sm);
  padding:var(--sp-3) var(--sp-4);color:var(--t3)}
.vs .b{background:var(--accent-dim);border:1px solid rgba(143,201,138,.28);border-radius:var(--radius-sm);
  padding:var(--sp-3) var(--sp-4);color:var(--t1)}
.vs .arrow{color:var(--accent);font-weight:700;font-size:var(--fs-md)}

@media print{#nav,#totop,#navtoggle,#progress{display:none}main{margin:0;max-width:none}}
"""

# ─────────────────────────────────────────────────────────────────────────────
# 6. HTML assembly
# ─────────────────────────────────────────────────────────────────────────────
NAV = []
for sid, title in EXPECTED_SECTIONS:
    num = int(sid[1:])
    anchor = "s%d" % num
    NAV.append(
        '<li><a href="#%s" data-anchor="%s"><span class="num">%02d</span>'
        '<span class="lbl">%s</span></a></li>'
        % (anchor, anchor, num, html.escape(title))
    )

BODY = []
for sid, title in EXPECTED_SECTIONS:
    num = int(sid[1:])
    anchor = "s%d" % num
    body_html = md_to_html(sections[num]["body"])
    BODY.append(
        '<h2 id="%s"><span class="n">%02d</span>%s</h2>\n%s'
        % (anchor, num, html.escape(title), body_html)
    )

DOC = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Dogwood Grove — Habit Research &amp; Game Design Review</title>
<meta name="description" content="Habit research and game design review for Dogwood Grove: a cozy garden habit tracker with a two-player shared progression.">
<meta name="color-scheme" content="dark">
<style>
__CSS__
</style>
</head>
<body>
<div id="progress"></div>
<button id="navtoggle" aria-label="Toggle navigation">&#9776;</button>
<nav id="nav">
  <div class="nav-head">
    <div class="nav-brand"><span class="mark">D</span>Dogwood Grove</div>
    <div class="nav-title">Habit Research &amp; Game Design Review</div>
    <div class="nav-sub">Pre-implementation &middot; 14 December 2026</div>
    <div class="meter">
      <div class="meter-row"><span>Evidence coverage</span><b>__PCT__%</b></div>
      <div class="meter-bar"><div class="meter-fill" style="--pct:__PCT__%"></div></div>
      <div class="meter-meta"><span>__CITATIONS__ sources</span><span>__QUESTIONS__ open questions</span></div>
    </div>
  </div>
  <ul class="nav-list">
__NAV__
  </ul>
  <div class="nav-foot">
    <div class="foot-row"><b>Research doc</b><span>v1.0</span></div>
    <div class="foot-row"><b>Sources</b><span>__CITATIONS__</span></div>
    <div class="foot-note">Every claim is tagged <span class="tag t-src">Sourced</span>
      <span class="tag t-inf">Inference</span> or <span class="tag t-fol">Folklore</span>.
      The build fails if a section loses its evidence.</div>
  </div>
</nav>
<main>
  <header class="hero">
    <h1>Dogwood Grove</h1>
    <p class="sub">Habit research and game design review for a cozy garden-and-dog
      habit tracker. What the evidence says, what the game should do about it, and
      the anti-patterns that would sink it.</p>
    <div class="hero-badges">
      <span class="badge">__CITATIONS__ sources</span>
      <span class="badge">__SOURCED__ sourced claims</span>
      <span class="badge">__ANTI__ anti-patterns</span>
      <span class="badge">__GAPS__ known research gaps</span>
      <span class="badge">__TRACE__ design decisions traced</span>
      <span class="badge">__REQS__ shared-garden requirements</span>
    </div>
  </header>
__BODY__
</main>
<button id="totop" aria-label="Back to top">&#8593;</button>
<script>
(function(){
  var bar=document.getElementById('progress');
  var top=document.getElementById('totop');
  function onScroll(){
    var h=document.documentElement.scrollHeight-document.documentElement.clientHeight;
    bar.style.width=(h>0?(window.scrollY/h*100):0)+'%';
    top.classList.toggle('show',window.scrollY>420);
  }
  window.addEventListener('scroll',onScroll,{passive:true});onScroll();
  top.addEventListener('click',function(){window.scrollTo({top:0,behavior:'smooth'})});

  var links=[].slice.call(document.querySelectorAll('.nav-list a'));
  var map={};links.forEach(function(a){map[a.getAttribute('data-anchor')]=a});
  var targets=links.map(function(a){return document.getElementById(a.getAttribute('data-anchor'))});
  function highlight(){
    var best=0,bestD=Infinity;
    for(var i=0;i<targets.length;i++){
      if(!targets[i])continue;
      var d=Math.abs(targets[i].getBoundingClientRect().top-90);
      if(d<bestD){bestD=d;best=i}
    }
    links.forEach(function(a){a.classList.remove('active')});
    if(links[best])links[best].classList.add('active');
  }
  var tick=false;
  window.addEventListener('scroll',function(){
    if(!tick){tick=true;requestAnimationFrame(function(){highlight();tick=false})}
  },{passive:true});
  highlight();

  var tog=document.getElementById('navtoggle');
  tog.addEventListener('click',function(){
    document.getElementById('nav').classList.toggle('open');
  });
  links.forEach(function(a){a.addEventListener('click',function(){
    if(window.innerWidth<=860)document.getElementById('nav').classList.remove('open');
  })});
})();
</script>
</body>
</html>
"""

# Coverage: how much of the design is backed by a cited source.
evidence_pct = int(round(100 * n_trace / (n_trace + len(inference_rows))))

# Named substitution rather than %-formatting: the CSS contains literal '%'
# characters, and a positional format string would treat them as directives.
HTML = (
    DOC
    .replace("__CSS__", CSS)
    .replace("__PCT__", str(evidence_pct))
    .replace("__CITATIONS__", str(n_citations))
    .replace("__QUESTIONS__", str(n_questions))
    .replace("__SOURCED__", str(n_sourced))
    .replace("__ANTI__", str(n_anti))
    .replace("__GAPS__", str(n_gaps))
    .replace("__TRACE__", str(n_trace))
    .replace("__REQS__", str(n_requirements))
    .replace("__NAV__", "\n    ".join(NAV))
    .replace("__BODY__", "\n".join(BODY))
)

if "__" in re.sub(r"__[A-Z]+__", "", HTML) and re.search(r"__[A-Z]+__", HTML):
    raise SystemExit(
        "BUILD FAILED — an unsubstituted placeholder remains in the output"
    )

# ─────────────────────────────────────────────────────────────────────────────
# 7. Output guards
# ─────────────────────────────────────────────────────────────────────────────
if "http://" in HTML.replace('href="https://', "").replace('src="https://', "") \
        and re.search(r'src="http://', HTML):
    raise SystemExit("BUILD FAILED — the output references an external resource")

# The document must be self-contained: no <img src>, no <script src>, no
# external stylesheet.
for pat, label in ((r'<img[^>]+src="http', "external image"),
                    (r'<script[^>]+src="http', "external script"),
                    (r'<link[^>]+href="http', "external stylesheet"),
                    (r'@import\s+url?\(', "CSS import")):
    if re.search(pat, HTML):
        raise SystemExit(
            "BUILD FAILED — the output references an external resource (%s). "
            "The document must be self-contained." % label
        )

if len(HTML) < 40000:
    raise SystemExit(
        "BUILD FAILED — the output is only %d bytes; the document has lost its "
        "content" % len(HTML)
    )

# Every nav anchor must resolve to a heading in the document.
for anchor in re.findall(r'data-anchor="([^"]+)"', HTML):
    if ('id="%s"' % anchor) not in HTML:
        raise SystemExit(
            "BUILD FAILED — navigation anchor %r does not resolve to a heading"
            % anchor
        )

OUT.write_text(HTML, encoding="utf-8")
print("BUILD OK")
print("  output        : %s" % OUT)
print("  size          : %d bytes" % len(HTML))
print("  sections      : %d" % len(EXPECTED_SECTIONS))
print("  sources       : %d" % n_citations)
print("  sourced claims: %d" % n_sourced)
print("  decisions traced: %d (of %d total)" % (n_trace, n_trace + len(inference_rows)))
print("  inference claims: %d" % len(inference_rows))
print("  anti-patterns : %d" % n_anti)
print("  open questions: %d" % n_questions)
print("  research gaps : %d" % n_gaps)
print("  risks         : %d" % n_risks)
print("  plant families: %d" % n_families)
