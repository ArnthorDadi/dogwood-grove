#!/usr/bin/env python3
"""
Build the Dogwood Grove FRD review artifact from the Markdown source.

    source/frd-source.md  ->  FRD.html

Paths are resolved relative to this script, so the research folder can live
anywhere in the repo and be moved without breaking the build.

The build is a guard, not a formatter. It refuses to emit the document if the
source is malformed: duplicate requirement IDs, a requirement missing its
priority, screen or verification method, a screen in the inventory that no
requirement owns, a rule cited by a requirement that does not exist, a missing
section, an uncovered screen state, a coverage table whose counts disagree with
the requirement tables, a gap in the coverage scoreboard that is not zero, a
citation used but never defined, a bibliography entry never cited, a
placeholder in the prose, a requirement that violates the MVP's scope rules,
or an output that would reference an external resource.

A build that produces a plausible-looking but wrong document is worse than a
build that fails.

No external dependencies: Python standard library only.
"""
import html
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "source" / "frd-source.md"
OUT = ROOT / "FRD.html"

# ─────────────────────────────────────────────────────────────────────────────
# 0. Preconditions
# ─────────────────────────────────────────────────────────────────────────────
if not SRC.exists():
    raise SystemExit("missing pristine source: " + str(SRC))

raw = SRC.read_text(encoding="utf-8")

# ── Plot ids reach the partner (R-19), so none may name a habit (§10 Q11).
_named = sorted(set(re.findall(r"(?<![\w.-])plot\.(?!\d\d(?!\w))\w+", raw)))
if _named:
    raise SystemExit(
        "BUILD FAILED — plot ids must be neutral numbers, plot.01 to plot.12 "
        "(FRD §10 Q11, NFR-011); found %s" % ", ".join(_named)
    )

# ─────────────────────────────────────────────────────────────────────────────
# 1. Section extraction
# ─────────────────────────────────────────────────────────────────────────────
EXPECTED_SECTIONS = [
    ("s1", "Purpose & scope"),
    ("s2", "Terms & definitions"),
    ("s3", "Product rules & decisions"),
    ("s4", "Page & screen inventory"),
    ("s5", "Functional requirements"),
    ("s6", "Non-functional requirements"),
    ("s7", "Data model"),
    ("s8", "Protocol / API"),
    ("s9", "Constraint collisions"),
    ("s10", "Owner decisions"),
    ("s11", "Proposed additions"),
    ("s12", "Traceability"),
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
        raise SystemExit("BUILD FAILED — missing section %d (%s)" % (num, title))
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
    """Convert inline markdown to HTML.

    Deliberately small: bold, italic, code, links, and a few named entities.
    Everything the source uses must be renderable without a markdown library,
    because the build must not depend on anything outside the standard library.
    """
    out = []
    i = 0
    n = len(text)
    while i < n:
        ch = text[i]
        if ch == "`":
            j = text.find("`", i + 1)
            if j == -1:
                out.append(esc(text[i:]))
                break
            out.append("<code>%s</code>" % esc(text[i + 1 : j]))
            i = j + 1
            continue
        if ch == "[":
            j = text.find("](", i)
            if j != -1:
                k = text.find(")", j + 2)
                if k != -1:
                    label = text[i + 1 : j]
                    url = text[j + 2 : k]
                    out.append(
                        '<a href="%s" rel="noreferrer">%s</a>' % (esc(url), inline(label))
                    )
                    i = k + 1
                    continue
        if ch == "*":
            if text.startswith("**", i):
                j = text.find("**", i + 2)
                if j != -1:
                    out.append("<strong>%s</strong>" % inline(text[i + 2 : j]))
                    i = j + 2
                    continue
            j = text.find("*", i + 1)
            if j != -1:
                out.append("<em>%s</em>" % inline(text[i + 1 : j]))
                i = j + 1
                continue
        if ch == "&":
            m = re.match(r"&(amp|lt|gt|quot|#\d+|#x[0-9a-fA-F]+);", text[i:])
            if m:
                out.append(m.group(0))
                i += len(m.group(0))
                continue
        if ch == "<":
            j = text.find(">", i)
            if j != -1 and re.match(r"^</?[a-zA-Z][a-zA-Z0-9-]*(\s[^<>]*)?>$", text[i : j + 1]):
                out.append(text[i : j + 1])
                i = j + 1
                continue
        out.append(esc(ch))
        i += 1
    return "".join(out)


def split_row(line):
    """Split a markdown table row into cells, honouring escaped pipes."""
    line = line.strip()
    if line.startswith("|"):
        line = line[1:]
    if line.endswith("|"):
        line = line[:-1]
    cells = []
    buf = []
    i = 0
    while i < len(line):
        if line[i] == "\\" and i + 1 < len(line) and line[i + 1] == "|":
            buf.append("|")
            i += 2
            continue
        if line[i] == "|":
            cells.append("".join(buf).strip())
            buf = []
            i += 1
            continue
        buf.append(line[i])
        i += 1
    cells.append("".join(buf).strip())
    return cells


def is_table_row(line):
    s = line.strip()
    if not s.startswith("|"):
        return False
    cells = split_row(s)
    return len(cells) > 0 and all(re.fullmatch(r":?-{2,}:?", c or "-") for c in cells)


def parse_table(block):
    """Parse a markdown table block into a list of row-cell-lists.

    The first non-separator row is the header.
    """
    rows = []
    header = None
    for line in block.split("\n"):
        if not line.strip().startswith("|"):
            continue
        cells = split_row(line)
        if all(re.fullmatch(r":?-{2,}:?", c or "-") for c in cells):
            continue
        if header is None:
            header = cells
            continue
        rows.append(cells)
    return header or [], rows


def md_to_html(md):
    """Render a markdown fragment to HTML."""
    out = []
    lines = md.split("\n")
    i = 0
    n = len(lines)

    while i < n:
        line = lines[i]
        stripped = line.strip()

        if not stripped:
            i += 1
            continue

        # Fenced code block.
        if stripped.startswith("```"):
            lang = stripped[3:].strip()
            i += 1
            buf = []
            while i < n and not lines[i].strip().startswith("```"):
                buf.append(lines[i])
                i += 1
            i += 1
            out.append(
                '<pre><code class="lang-%s">%s</code></pre>'
                % (esc(lang or "text"), esc("\n".join(buf)))
            )
            continue

        # Table.
        if stripped.startswith("|"):
            block = []
            while i < n and lines[i].strip().startswith("|"):
                block.append(lines[i])
                i += 1
            header, rows = parse_table("\n".join(block))
            out.append('<div class="scroll"><table class="md">')
            if header:
                out.append("<thead><tr>")
                for h in header:
                    out.append("<th>%s</th>" % inline(h))
                out.append("</tr></thead>")
            out.append("<tbody>")
            for r in rows:
                out.append("<tr>")
                for c in r:
                    out.append("<td>%s</td>" % inline(c))
                out.append("</tr>")
            out.append("</tbody></table></div>")
            continue

        # Heading.
        m = re.match(r"^(#{2,6})\s+(.*)$", stripped)
        if m:
            level = len(m.group(1))
            out.append("<h%d>%s</h%d>" % (level, inline(m.group(2)), level))
            i += 1
            continue

        # Blockquote.
        if stripped.startswith(">"):
            buf = []
            while i < n and lines[i].strip().startswith(">"):
                buf.append(lines[i].strip()[1:].strip())
                i += 1
            out.append('<blockquote>%s</blockquote>' % inline(" ".join(buf)))
            continue

        # Horizontal rule.
        if re.fullmatch(r"-{3,}", stripped):
            out.append("<hr>")
            i += 1
            continue

        # Bullet list.
        if re.match(r"^[-*]\s+", stripped):
            out.append("<ul>")
            while i < n and re.match(r"^[-*]\s+", lines[i].strip()):
                item = re.sub(r"^[-*]\s+", "", lines[i].strip())
                i += 1
                # Gather continuation lines (indented).
                while i < n and lines[i].startswith("  ") and lines[i].strip():
                    item += " " + lines[i].strip()
                    i += 1
                out.append("<li>%s</li>" % inline(item))
            out.append("</ul>")
            continue

        # Ordered list.
        if re.match(r"^\d+\.\s+", stripped):
            out.append("<ol>")
            while i < n and re.match(r"^\d+\.\s+", lines[i].strip()):
                item = re.sub(r"^\d+\.\s+", "", lines[i].strip())
                i += 1
                while i < n and lines[i].startswith("  ") and lines[i].strip():
                    item += " " + lines[i].strip()
                    i += 1
                out.append("<li>%s</li>" % inline(item))
            out.append("</ol>")
            continue

        # Paragraph.
        buf = []
        while i < n and lines[i].strip():
            s = lines[i].strip()
            if (
                s.startswith("|")
                or s.startswith("#")
                or s.startswith("```")
                or s.startswith(">")
                or re.match(r"^[-*]\s+", s)
                or re.match(r"^\d+\.\s+", s)
            ):
                break
            buf.append(s)
            i += 1
        out.append("<p>%s</p>" % inline(" ".join(buf)))

    return "\n".join(out)


# ─────────────────────────────────────────────────────────────────────────────
# 3. Requirement parsing and validation
# ─────────────────────────────────────────────────────────────────────────────
REQ_RE = re.compile(r"^\|\s*\*\*(FR-\d{3}[a-z]?|NFR-\d{3})\*\*\s*\|(.*)$")


def parse_requirements(body, kind):
    """Parse the requirement tables out of a section body."""
    reqs = []
    current_area = None
    for line in body.split("\n"):
        m = REQ_RE.match(line.strip())
        if not m:
            h = re.match(r"^###\s+(.*)$", line.strip())
            if h:
                current_area = re.sub(r"^\d+(\.\d+)*\s+", "", h.group(1).strip())
            continue
        rid = m.group(1)
        rest = m.group(2)
        parts = split_row(rest)
        if parts and parts[0] == "":
            parts = parts[1:]
        if kind == "Functional":
            # parts[0]=statement [1]=priority [2]=rule [3]=screen [4]=verification
            while len(parts) < 5:
                parts.append("")
            statement, priority = parts[0], parts[1]
            rule, screen, verification = parts[2], parts[3], parts[4]
            target = measurement = platform = ""
        else:
            # parts[0]=statement [1]=priority [2]=bound [3]=verification
            # [4]=platform [5]=screen [6]=rules
            while len(parts) < 7:
                parts.append("")
            statement, priority = parts[0], parts[1]
            target, measurement, platform = parts[2], parts[3], parts[4]
            screen, rule = parts[5], parts[6]
            verification = measurement
        reqs.append(
            {
                "id": rid,
                "statement": statement,
                "priority": priority.replace("**", "").strip(),
                "rule": rule.replace("**", "").strip(),
                "screen": screen.replace("**", "").strip(),
                "verification": verification.replace("**", "").strip(),
                "target": target.replace("**", "").strip() if kind != "Functional" else "",
                "measurement": measurement.replace("**", "").strip()
                if kind != "Functional"
                else "",
                "platform": platform.replace("**", "").strip() if kind != "Functional" else "",
                "area": current_area or kind,
                "kind": kind,
            }
        )
    return reqs


fr_reqs = parse_requirements(sections[5]["body"], "Functional")
nfr_reqs = parse_requirements(sections[6]["body"], "Non-functional")
all_reqs = fr_reqs + nfr_reqs

if not fr_reqs:
    raise SystemExit("BUILD FAILED — no functional requirements parsed from section 5")
if not nfr_reqs:
    raise SystemExit("BUILD FAILED — no non-functional requirements parsed from section 6")

# 3a. Unique IDs.
ids = [r["id"] for r in all_reqs]
dupes = sorted({i for i in ids if ids.count(i) > 1})
if dupes:
    raise SystemExit("BUILD FAILED — duplicate requirement IDs: %s" % ", ".join(dupes))

# 3b. Every requirement has a non-empty priority, screen and verification method.
VALID_PRIORITIES = {"MUST", "SHOULD", "MAY"}
for r in all_reqs:
    if not r["priority"]:
        raise SystemExit("BUILD FAILED — %s has no priority" % r["id"])
    if r["priority"] not in VALID_PRIORITIES:
        raise SystemExit(
            "BUILD FAILED — %s has an invalid priority %r (expected one of %s)"
            % (r["id"], r["priority"], ", ".join(sorted(VALID_PRIORITIES)))
        )
    if not r["screen"]:
        raise SystemExit("BUILD FAILED — %s has no owning screen" % r["id"])
    if not r["verification"]:
        raise SystemExit("BUILD FAILED — %s has no verification method" % r["id"])
    if not r["rule"]:
        raise SystemExit("BUILD FAILED — %s cites no rule" % r["id"])
    if not r["statement"]:
        raise SystemExit("BUILD FAILED — %s has an empty statement" % r["id"])

# 3c. Statements use RFC 2119 keywords.
for r in all_reqs:
    if not re.search(
        r"\b(SHALL|SHOULD|MAY|MUST NOT|SHALL NOT|SHOULD NOT)\b", r["statement"]
    ):
        raise SystemExit(
            "BUILD FAILED — %s does not use an RFC 2119 keyword: %r"
            % (r["id"], r["statement"][:70])
        )

# 3d. Rules referenced by requirements must exist in the rules section.
rules_body = sections[3]["body"]
defined_rules = set(re.findall(r"^####\s+(R-\d{2})\s+—", rules_body, re.M))
if len(defined_rules) < 30:
    raise SystemExit(
        "BUILD FAILED — expected at least 30 rules in section 3, found %d: %s"
        % (len(defined_rules), sorted(defined_rules))
    )
for r in all_reqs:
    cited = set(re.findall(r"R-\d{2}", r["rule"]))
    if not cited:
        raise SystemExit("BUILD FAILED — %s cites no rule id" % r["id"])
    unknown = cited - defined_rules
    if unknown:
        raise SystemExit(
            "BUILD FAILED — %s cites unknown rule(s): %s"
            % (r["id"], ", ".join(sorted(unknown)))
        )

# 3d-bis. The same check for rule ids cited in *prose* anywhere in the document.
# A requirement row is checked above; this catches a rule id in a paragraph, a
# glossary entry, or a table cell.
_prose_cited = set(re.findall(r"\bR-\d{2}\b", raw))
_unknown_prose = _prose_cited - defined_rules
if _unknown_prose:
    raise SystemExit(
        "BUILD FAILED — the document cites rule(s) that do not exist: %s"
        % ", ".join(sorted(_unknown_prose))
    )

# 3e. Screens referenced by requirements must exist in the inventory.
inv_body = sections[4]["body"]
defined_screens = set(re.findall(r"\*\*(SC-\d{2})\*\*", inv_body))
if len(defined_screens) < 4:
    raise SystemExit(
        "BUILD FAILED — expected at least 4 screens in section 4, found %d"
        % len(defined_screens)
    )
for r in all_reqs:
    cited = set(re.findall(r"SC-\d{2}", r["screen"]))
    if not cited:
        if "—" not in r["screen"]:
            raise SystemExit(
                "BUILD FAILED — %s cites no screen in its Screen/State cell "
                "(use '—' if it is genuinely screen-independent)" % r["id"]
            )
    unknown = cited - defined_screens
    if unknown:
        raise SystemExit(
            "BUILD FAILED — %s cites unknown screen(s): %s"
            % (r["id"], ", ".join(sorted(unknown)))
        )

# 3f. Every screen in the inventory is referenced by at least one requirement.
screen_refs = {}
for r in all_reqs:
    for s in re.findall(r"SC-\d{2}", r["screen"]):
        screen_refs[s] = screen_refs.get(s, 0) + 1
orphan_screens = sorted(defined_screens - set(screen_refs))
if orphan_screens:
    raise SystemExit(
        "BUILD FAILED — screen(s) with no owning requirement: %s"
        % ", ".join(orphan_screens)
    )

# 3g. Every screen state named in the inventory appears in some requirement.
defined_states = set(re.findall(r"`(SC-\d{2}/[a-z0-9-]+)`", inv_body))
if len(defined_states) < 20:
    raise SystemExit(
        "BUILD FAILED — expected at least 20 screen states, found %d" % len(defined_states)
    )
all_screen_text = " ".join(r["screen"] for r in all_reqs)
uncovered_states = sorted(s for s in defined_states if s not in all_screen_text)
if uncovered_states:
    raise SystemExit(
        "BUILD FAILED — screen state(s) with no owning requirement: %s"
        % ", ".join(uncovered_states)
    )

# 3h. Rule coverage: every defined rule is cited by at least one requirement.
rule_refs = set()
for r in all_reqs:
    rule_refs |= set(re.findall(r"R-\d{2}", r["rule"]))
orphan_rules = sorted(defined_rules - rule_refs)
if orphan_rules:
    raise SystemExit(
        "BUILD FAILED — rule(s) with no implementing requirement: %s"
        % ", ".join(orphan_rules)
    )

# 3i. Verification method must be one of the four declared methods.
VALID_VERIF = {"unit test", "integration test", "deterministic check", "manual inspection"}
for r in all_reqs:
    if not any(v in r["verification"].lower() for v in VALID_VERIF):
        raise SystemExit(
            "BUILD FAILED — %s has an unrecognised verification method: %r"
            % (r["id"], r["verification"])
        )

# 3j. Requirement statements must not contain the banned vague words.
BANNED_IN_STATEMENTS = [
    r"\bintuitively\b",
    r"\bclearly\b",
    r"\beasily\b",
    r"\buser[- ]friendly\b",
    r"\bappropriately\b",
    r"\bsimple\b",
    r"\bobvious\b",
]
for r in all_reqs:
    for pat in BANNED_IN_STATEMENTS:
        if re.search(pat, r["statement"], re.I):
            raise SystemExit(
                "BUILD FAILED — %s uses the banned vague word %r in its statement"
                % (r["id"], pat)
            )

# 3k. No placeholder text anywhere. §1 and §12 legitimately *name* the excluded
# concepts — §1's non-goals table and §12's discussion of what makes a
# requirement a placeholder — so they are excluded from the phrase checks.
EXCLUDED_FROM_PHRASE_CHECKS = {1, 12}
_body_without_non_goals = "".join(
    sections[n]["body"] for n in sections if n not in EXCLUDED_FROM_PHRASE_CHECKS
)

BAD_PATTERNS = [
    (r"\bTODO\b", "TODO"),
    (r"\bTBD\b", "TBD"),
    (r"\bFIXME\b", "FIXME"),
    (r"coming soon", "coming soon"),
    (r"shall be implemented appropriately", "vague requirement"),
    (r"\bLorem ipsum\b", "lorem ipsum"),
    (r"\bXXX\b", "XXX"),
]
for pat, label in BAD_PATTERNS:
    hits = re.findall(pat, _body_without_non_goals, re.I)
    if hits:
        raise SystemExit(
            "BUILD FAILED — source contains %d instance(s) of %s. "
            "Every section must have real content." % (len(hits), label)
        )

# 3l. No forbidden scope creep. The check is on the *requirement statements*,
# not on the whole document: a requirement that asks for a leaderboard is a scope
# violation, whereas a sentence saying "there is no leaderboard" is the document
# doing its job.
FORBIDDEN = [
    (r"\bleaderboard\b", "leaderboards"),
    (r"\bOAuth\b", "OAuth"),
    (r"\bNextAuth\b", "NextAuth"),
    (r"\bDiscord\b", "Discord OAuth"),
    (r"\bi18n\b", "i18n"),
    (r"\banalytics\b", "analytics"),
    (r"\bstreak counter\b", "streak counters"),
    (r"\bpoints system\b", "points systems"),
    (r"\bhabit streak\b", "habit streaks"),
    (r"\bdecorations endpoint\b", "a partner decoration endpoint"),
    (r"\bwebsocket\b", "a websocket"),
    (r"\bserver-sent events\b", "server-sent events"),
    (r"\blong-polling\b", "long-polling"),
    (r"\boffline queue\b", "an offline queue"),
    (r"\bthe dog\b", "the dog in the MVP"),
]
# A requirement that *forbids* a forbidden thing is the document doing its job.
# Only a requirement that *asks for* one is a scope violation. The check is
# per-clause: a statement may forbid one thing and ask for another, and the
# asking half must still be caught.
PROHIBITION = re.compile(
    r"\b(MUST NOT|SHALL NOT|SHALL NEVER|MUST NEVER|SHOULD NOT|NOT implement|NOT contain|"
    r"NOT expose|NOT include|NOT use|NOT place|NOT send|NOT request|NOT write|"
    r"NOT read|NOT serve|NOT expose|NOT persist|NOT transmit|NOT display|NOT show|"
    r"NOT issue|NOT generate|NOT store|NOT create|NOT render|NOT offer|NOT perform|"
    r"forbid|prohibit)\b"
)


def asks_for(text, pattern):
    """True if any clause of `text` asks for something matching `pattern`.

    A clause is a sentence, or a sentence fragment separated by a semicolon,
    a comma-joined conjunction, or an 'AND'. A clause that carries a
    prohibition is exempt; a clause that does not is checked on its own.
    """
    clauses = re.split(r"(?<=[.;])\s+|,\s+and\s+|\s+AND\s+", text)
    for clause in clauses:
        if not clause.strip():
            continue
        if PROHIBITION.search(clause):
            continue
        if re.search(pattern, clause, re.I):
            return True
    return False


for pat, label in FORBIDDEN:
    for r in all_reqs:
        if asks_for(r["statement"], pat):
            raise SystemExit(
                "BUILD FAILED — %s asks for %s. These are excluded by the MVP "
                "scope rules." % (r["id"], label)
            )

# 3m. Required sections must have real content.
for sid, title in EXPECTED_SECTIONS:
    num = int(sid[1:])
    body = sections[num]["body"]
    if len(body.strip()) < 400:
        raise SystemExit(
            "BUILD FAILED — section %d (%s) has no meaningful content" % (num, title)
        )

# 3n. The coverage table in §12.1 must state the real counts. A stale number
# in prose is the classic way a document starts lying about itself.
_cov = sections[12]["body"]
_m = re.search(r"\*\*Grand total\*\*\s*\|\s*\*\*(\d+)\*\*", _cov)
if not _m:
    raise SystemExit(
        "BUILD FAILED — §12.1 has no 'Grand total' row to verify the counts against"
    )
_claimed_total = int(_m.group(1))
if _claimed_total != len(all_reqs):
    raise SystemExit(
        "BUILD FAILED — §12.1 claims %d requirements but the tables contain %d. "
        "Update the coverage table." % (_claimed_total, len(all_reqs))
    )
_m = re.search(r"\*\*Functional total\*\*\s*\|\s*\*\*(\d+)\*\*", _cov)
if _m and int(_m.group(1)) != len(fr_reqs):
    raise SystemExit(
        "BUILD FAILED — §12.1 claims %d functional requirements but the table "
        "contains %d. Update the coverage table." % (int(_m.group(1)), len(fr_reqs))
    )
_m = re.search(r"^\| Non-functional\s*\|\s*(\d+)\s*\|", _cov, re.M)
if _m and int(_m.group(1)) != len(nfr_reqs):
    raise SystemExit(
        "BUILD FAILED — §12.1 claims %d non-functional requirements but the table "
        "contains %d. Update the coverage table." % (int(_m.group(1)), len(nfr_reqs))
    )
_m = re.search(r"\*\*Total\*\*\s*\|\s*\*\*(\d+) rules\*\*", _cov)
if _m and int(_m.group(1)) != len(defined_rules):
    raise SystemExit(
        "BUILD FAILED — §3.1 claims %d rules but %d are defined. Update the "
        "decision-status summary." % (int(_m.group(1)), len(defined_rules))
    )

# 3o. The per-area counts in §12.1 must match the requirement tables, grouped
# by the area heading the requirement sits under. A scoreboard that lies about
# its own breakdown is worse than no breakdown.
_area_of = {}
for r in all_reqs:
    _area_of.setdefault(r["area"], 0)
    _area_of[r["area"]] += 1
_cov_area_rows = re.findall(
    r"^\| ([^|]+?) \| (\d+) \| (\d+) \| (\d+) \| (\d+) \|$", _cov, re.M
)
_checked_areas = 0
for name, total, must, should, may in _cov_area_rows:
    name = name.strip()
    if name in ("Functional total", "Non-functional", "Grand total"):
        continue
    key = re.sub(r"\*\*", "", name).strip()
    if key not in _area_of:
        raise SystemExit(
            "BUILD FAILED — §12.1 lists an area %r that no requirement table "
            "declares. Known areas: %s" % (key, ", ".join(sorted(_area_of)))
        )
    if int(total) != _area_of[key]:
        raise SystemExit(
            "BUILD FAILED — §12.1 claims %s requirements for %r but the table "
            "contains %d." % (total, key, _area_of[key])
        )
    _checked_areas += 1
if _checked_areas < 8:
    raise SystemExit(
        "BUILD FAILED — §12.1 lists only %d area rows; expected at least 8" % _checked_areas
    )

# 3o-bis. The per-screen counts in §12.2 must match the requirement tables.
_cov_screens = re.search(r"### 12\.2 Coverage by screen(.*?)### 12\.3", _cov, re.S)
if not _cov_screens:
    raise SystemExit("BUILD FAILED — §12.2 'Coverage by screen' table not found")
_screen_rows = re.findall(
    r"^\| (SC-\d{2}) [^|]*\| (\d+) \|", _cov_screens.group(1), re.M
)
if len(_screen_rows) != len(defined_screens):
    raise SystemExit(
        "BUILD FAILED — §12.2 lists %d screens but the inventory has %d"
        % (len(_screen_rows), len(defined_screens))
    )
for sc, claimed in _screen_rows:
    actual = len({r["id"] for r in all_reqs if sc in re.findall(r"SC-\d{2}", r["screen"])})
    if int(claimed) != actual:
        raise SystemExit(
            "BUILD FAILED — §12.2 claims %s requirements for %s but %d distinct "
            "requirements reference it."
            % (claimed, sc, actual)
        )

# 3o-ter. The per-rule coverage in §12.3 must list exactly the requirements
# that cite each rule. A rule-coverage table that has drifted is worse than no
# table, because an auditor reads it as evidence.
_cov_rules = re.search(r"### 12\.3 Coverage by rule(.*?)### 12\.4", _cov, re.S)
if not _cov_rules:
    raise SystemExit("BUILD FAILED — §12.3 'Coverage by rule' table not found")
_rule_rows = re.findall(r"^\| (R-\d{2}) \| ([^|]*) \|$", _cov_rules.group(1), re.M)
if len(_rule_rows) != len(defined_rules):
    raise SystemExit(
        "BUILD FAILED — §12.3 lists %d rules but %d are defined"
        % (len(_rule_rows), len(defined_rules))
    )
def expand_req_list(cell):
    """Expand a §12.3 cell like 'FR-020 – FR-025, NFR-001' into a set of ids.

    The table uses ranges for consecutive ids, so the check has to expand them
    before it can compare against the requirement tables.
    """
    out = set()
    for chunk in cell.split(","):
        chunk = chunk.strip()
        if not chunk:
            continue
        m = re.fullmatch(r"((?:FR|NFR)-)(\d{3}[a-z]?)\s*[–-]\s*((?:FR|NFR)-)(\d{3}[a-z]?)", chunk)
        if m:
            pre, lo, _, hi = m.groups()
            lo_n = int(lo[:3])
            hi_n = int(hi[:3])
            for n in range(lo_n, hi_n + 1):
                out.add("%s%03d" % (pre, n))
            continue
        m = re.fullmatch(r"((?:FR|NFR)-)(\d{3})([a-z]?)", chunk)
        if m:
            out.add(m.group(1) + m.group(2) + m.group(3))
            continue
    return out


for rid, cell in _rule_rows:
    listed = expand_req_list(cell)
    actual = {
        r["id"]
        for r in all_reqs
        if rid in re.findall(r"R-\d{2}", r["rule"])
    }
    if listed != actual:
        raise SystemExit(
            "BUILD FAILED — §12.3 lists the wrong requirements for %s. "
            "Listed but not citing it: %s. Citing it but not listed: %s."
            % (
                rid,
                ", ".join(sorted(listed - actual)) or "none",
                ", ".join(sorted(actual - listed)) or "none",
            )
        )

# 3p. Every rule in §3 must carry the full rule shape: an options table, an
# approval line, and a runtime implication. A rule missing one of the three is
# a rule that has not been decided.
_rule_blocks = re.split(r"^####\s+", rules_body, flags=re.M)[1:]
for blk in _rule_blocks:
    rid = re.match(r"(R-\d{2})", blk)
    if not rid:
        continue
    rid = rid.group(1)
    if not re.search(r"\*\*Options considered\.\*\*", blk):
        raise SystemExit(
            "BUILD FAILED — rule %s has no 'Options considered' block" % rid
        )
    if not re.search(r"\*\*Approved:\s*[A-Z]", blk):
        raise SystemExit("BUILD FAILED — rule %s has no 'Approved: X' line" % rid)
    if not re.search(r"\*\*Runtime/constraint implication\.\*\*", blk):
        raise SystemExit(
            "BUILD FAILED — rule %s has no 'Runtime/constraint implication' block" % rid
        )
    if not re.search(r"\| Option \| Consequence \|", blk):
        raise SystemExit(
            "BUILD FAILED — rule %s has no options table with the expected columns" % rid
        )

# 3q. Every rule must appear in the §3.1 decision-status summary, and every
# rule id in §3 must be accounted for by exactly one area band.
_rule_ids = sorted(defined_rules)
_band_re = re.compile(
    r"^\| (\d+)\. [^|]+ \| (R-\d{2})(?: [–-] (R-\d{2}))? \| (\d+) \|", re.M
)
_bands = _band_re.findall(sections[3]["body"])
if len(_bands) < 8:
    raise SystemExit(
        "BUILD FAILED — §3.1 lists only %d area bands; expected at least 8" % len(_bands)
    )
_covered = set()
for idx, lo, hi, count in _bands:
    lo_n = int(lo[2:])
    hi_n = int(hi[2:]) if hi else lo_n
    span = list(range(lo_n, hi_n + 1))
    if len(span) != int(count):
        raise SystemExit(
            "BUILD FAILED — §3.1 band %s–%s claims %s rules but spans %d"
            % (lo, hi or lo, count, len(span))
        )
    for n in span:
        _covered.add("R-%02d" % n)
missing_from_summary = sorted(set(_rule_ids) - _covered)
if missing_from_summary:
    raise SystemExit(
        "BUILD FAILED — rule(s) not covered by any §3.1 band: %s"
        % ", ".join(missing_from_summary)
    )
extra_in_summary = sorted(_covered - set(_rule_ids))
if extra_in_summary:
    raise SystemExit(
        "BUILD FAILED — §3.1 band(s) name rules that do not exist: %s"
        % ", ".join(extra_in_summary)
    )

# 3r. Every rule must be DECIDED. A rule whose status is OPEN would mean a
# mechanism is unspecified, which the scope discipline forbids.
for m in re.finditer(r"^####\s+(R-\d{2})\s+—.*?$", rules_body, re.M | re.S):
    rid = m.group(1)
    start = m.end()
    nxt = re.search(r"^####\s+R-\d{2}\s+—", rules_body[start:], re.M)
    chunk = rules_body[start : start + (nxt.start() if nxt else len(rules_body))]
    if re.search(r"\*\*Status:\s*OPEN", chunk):
        raise SystemExit(
            "BUILD FAILED — rule %s is marked OPEN. Every rule in §3 must be decided."
            % rid
        )

# 3s. Every sub-decision in §3.2 must be referenced by at least one rule body.
_sub_body = re.search(r"### 3\.2 Approved sub-decisions(.*?)^### 3\.3", rules_body, re.M | re.S)
if not _sub_body:
    raise SystemExit("BUILD FAILED — §3.2 'Approved sub-decisions' table not found")
_sub_ids = re.findall(r"^\| (OQ-[A-Z]) \|", _sub_body.group(1), re.M)
if len(_sub_ids) < 5:
    raise SystemExit(
        "BUILD FAILED — §3.2 lists only %d sub-decisions; expected at least 5" % len(_sub_ids)
    )
_rule_text = "\n".join(_rule_blocks)
for sid in _sub_ids:
    if sid not in _rule_text:
        raise SystemExit(
            "BUILD FAILED — sub-decision %s is listed in §3.2 but no rule body "
            "references it" % sid
        )

# 3t. Citations used but never defined, and bibliography entries never cited.
def sections_bib(text):
    """Return the bibliography portion of the source."""
    m = re.search(r"^## Bibliography\s*$", text, re.M)
    if not m:
        return ""
    return text[m.end() :]


_all_text = raw
_cited = set(re.findall(r"\[(\d+)\]", _all_text))
_defined = set(re.findall(r"^(\d+)\. \*\*", sections_bib(raw), re.M))
if not _defined:
    raise SystemExit("BUILD FAILED — no bibliography entries found")
_unknown = sorted(_cited - _defined, key=int)
if _unknown:
    raise SystemExit(
        "BUILD FAILED — citation(s) used but not in the bibliography: %s"
        % ", ".join(_unknown)
    )
_uncited = sorted(_defined - _cited, key=int)
if _uncited:
    raise SystemExit(
        "BUILD FAILED — bibliography entr(y/ies) never cited: %s" % ", ".join(_uncited)
    )

# 3u. Every constraint collision must argue the conflict, name a resolution, and
# record what the resolution cost.
_coll_blocks = re.split(r"^###\s+", sections[9]["body"], flags=re.M)[1:]
if len(_coll_blocks) < 3:
    raise SystemExit(
        "BUILD FAILED — §9 has only %d constraint collisions; expected at least 3"
        % len(_coll_blocks)
    )
for blk in _coll_blocks:
    cid = re.match(r"(CC-\d+)", blk)
    if not cid:
        continue
    cid = cid.group(1)
    if not re.search(r"\*\*The conflict\.\*\*", blk):
        raise SystemExit("BUILD FAILED — %s does not state the conflict" % cid)
    if not re.search(r"\*\*Cost of the difference\.\*\*", blk):
        raise SystemExit("BUILD FAILED — %s does not record the cost" % cid)
    if not re.search(r"\*\*Alternative rejected", blk):
        raise SystemExit("BUILD FAILED — %s does not record a rejected alternative" % cid)

# 3v. Every owner decision is answered and carries an explanation.
_q_rows = re.findall(r"^\| \*\*Q(\d+)\*\* \|", sections[10]["body"], re.M)
if len(_q_rows) < 3:
    raise SystemExit(
        "BUILD FAILED — §10 has only %d owner decisions; expected at least 3" % len(_q_rows)
    )
if "Answered by the product owner" not in sections[10]["body"]:
    raise SystemExit(
        "BUILD FAILED — §10 does not record that the owner answered the questions"
    )
for line in sections[10]["body"].split("\n"):
    m = re.match(r"^\| \*\*Q\d+\*\* \|(.+)$", line)
    if not m:
        continue
    cells = split_row(m.group(1))
    if len(cells) < 4:
        raise SystemExit(
            "BUILD FAILED — an owner decision row has fewer than 4 cells "
            "(question, options, decision, what it means)"
        )
    if not cells[2].strip() or not cells[3].strip():
        raise SystemExit(
            "BUILD FAILED — an owner decision has no answer or no explanation"
        )

# 3w. The data model must declare exactly the six specified tables.
_ddl_tables = set(
    re.findall(r"CREATE TABLE (\w+)", sections[7]["body"])
)
EXPECTED_TABLES = {
    "checkins",
    "plants",
    "habit_family",
    "decorations",
    "access",
    "push_subscriptions",
}
if _ddl_tables != EXPECTED_TABLES:
    raise SystemExit(
        "BUILD FAILED — §7 declares tables %s, expected exactly %s"
        % (sorted(_ddl_tables), sorted(EXPECTED_TABLES))
    )

# 3x. The habit log and the garden projection must be named as separate
# concerns in §7, and the tables must be assigned to one side or the other.
if "Habit log" not in sections[7]["body"] or "Garden projection" not in sections[7]["body"]:
    raise SystemExit(
        "BUILD FAILED — §7 must explicitly separate the habit log from the garden "
        "projection (D3 / R-19)"
    )

# 3y. §8 must enumerate the endpoint set, and the viewer-reachable set must be
# exactly one GET.
_epi = re.search(r"\| Method \| Path \| Token \| Purpose \|", sections[8]["body"])
if not _epi:
    raise SystemExit("BUILD FAILED — §8 has no endpoint table with the expected columns")
_endpoint_rows = re.findall(r"^\| `?(GET|POST|DELETE|PUT|PATCH)`? \| `([^`]+)` \| ([^|]+) \|", sections[8]["body"], re.M)
if len(_endpoint_rows) < 5:
    raise SystemExit(
        "BUILD FAILED — §8 declares only %d endpoints; expected at least 5"
        % len(_endpoint_rows)
    )
# The rule is: exactly one endpoint is reachable with a viewer token, and it is
# a GET. An endpoint whose Token column names both owner and viewer is
# viewer-reachable; one naming only owner is not.
_viewer_reachable = [
    (meth, p) for (meth, p, tok) in _endpoint_rows
    if "viewer" in tok.lower()
]
_viewer_gets = [p for (meth, p) in _viewer_reachable if meth.upper() == "GET"]
if len(_viewer_gets) != 1:
    raise SystemExit(
        "BUILD FAILED — §8 declares %d viewer-reachable GET endpoints (%s); "
        "the MVP has exactly one (D12 / C17)"
        % (len(_viewer_gets), ", ".join(_viewer_gets) or "none")
    )
_viewer_writes = [
    p for (meth, p) in _viewer_reachable if meth.upper() in ("POST", "PUT", "PATCH", "DELETE")
]
if _viewer_writes:
    raise SystemExit(
        "BUILD FAILED — §8 declares a viewer-reachable write endpoint: %s. "
        "The partner writes nothing in the MVP (D12 / C17)."
        % ", ".join(_viewer_writes)
    )

# 3z. The output must not reference an external resource — checked again on the
# rendered HTML at the end of this script.


# ─────────────────────────────────────────────────────────────────────────────
# 4. Derived counts
# ─────────────────────────────────────────────────────────────────────────────
pri_counts = {"MUST": 0, "SHOULD": 0, "MAY": 0}
for r in all_reqs:
    pri_counts[r["priority"]] += 1

n_screens = len(defined_screens)
n_states = len(defined_states)
n_collisions = len(re.findall(r"^###\s+CC-\d+", sections[9]["body"], re.M))
n_orphan_reqs = 0  # asserted zero above; computed for the scoreboard
n_screens_no_reqs = len(orphan_screens)
n_reqs_no_verif = sum(1 for r in all_reqs if not r["verification"])
n_reqs_no_screen = sum(1 for r in all_reqs if not r["screen"])
n_rules_no_reqs = len(orphan_rules)
n_states_no_reqs = len(uncovered_states)
n_questions = len(_q_rows)

total_reqs = len(all_reqs)

# ─────────────────────────────────────────────────────────────────────────────
# 5. CSS
# ─────────────────────────────────────────────────────────────────────────────
CSS = r"""
/* ═══════════ Design tokens ═══════════ */
:root{
  --bg:#0e1113; --bg-2:#141a19; --panel:#1a211f; --panel-2:#212a27; --panel-3:#2a3430;
  --line:#33403a; --line-soft:#26302c;
  --t1:#eaf0ec; --t2:#c0ccc5; --t3:#8d9b93; --t4:#657169;
  --accent:#7fb98f; --ok:#6fc09a; --warn:#d6b36a; --bad:#d98a86; --purple:#b49ac0;
  --accent-dim:rgba(127,185,143,.13); --ok-dim:rgba(111,192,154,.13);
  --warn-dim:rgba(214,179,106,.12); --bad-dim:rgba(217,138,134,.12); --purple-dim:rgba(180,154,192,.12);
  --sp-1:4px; --sp-2:8px; --sp-3:14px; --sp-4:22px; --sp-5:34px; --sp-6:52px;
  --r1:6px; --r2:10px; --r3:16px;
  --mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
  --sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  --serif:ui-serif,Georgia,"Times New Roman",serif;
  --nav-w:296px;
  --measure:74ch;
  --measure-em:40em;
  --tap:44px;
}
@media (prefers-color-scheme:light){
  :root{
    --bg:#f6f4ee; --bg-2:#f0eee6; --panel:#fbfaf5; --panel-2:#f3f1e9; --panel-3:#e9e6db;
    --line:#d8d4c6; --line-soft:#e6e2d6;
    --t1:#1d2620; --t2:#3c4841; --t3:#5f6c63; --t4:#7d8a81;
    --accent:#3f7d52; --ok:#2f7f57; --warn:#8a6a1f; --bad:#9b4d47; --purple:#6f5580;
    --accent-dim:rgba(63,125,82,.10); --ok-dim:rgba(47,127,87,.10);
    --warn-dim:rgba(138,106,31,.10); --bad-dim:rgba(155,77,71,.10); --purple-dim:rgba(111,85,128,.10);
  }
}
*{box-sizing:border-box}
html{scroll-behavior:smooth;scroll-padding-top:24px}
body{
  margin:0;background:var(--bg);color:var(--t1);
  font-family:var(--sans);font-size:16px;line-height:1.62;
  -webkit-font-smoothing:antialiased;
}
main{
  margin-left:var(--nav-w);padding:var(--sp-5) var(--sp-5) var(--sp-6);
  max-width:1180px;
}
h1{
  font-family:var(--serif);font-size:2.05rem;line-height:1.2;
  margin:0 0 var(--sp-2);letter-spacing:-.012em;font-weight:600;
}
h1+p.sub{font-size:1.02rem;color:var(--t2);margin:0 0 var(--sp-2);max-width:var(--measure)}
p.meta{font-size:.82rem;color:var(--t3);margin:0 0 var(--sp-5);letter-spacing:.01em}
h2{
  font-family:var(--serif);font-size:1.5rem;margin:var(--sp-6) 0 var(--sp-3);
  padding-bottom:var(--sp-2);border-bottom:1px solid var(--line);
  scroll-margin-top:20px;font-weight:600;
}
h2 .n{
  display:inline-block;min-width:1.9em;color:var(--accent);
  font-family:var(--mono);font-size:.78em;font-weight:600;
  vertical-align:.12em;
}
h3{font-size:1.14rem;margin:var(--sp-5) 0 var(--sp-2);color:var(--t1);font-weight:650;scroll-margin-top:20px}
h4{font-size:1rem;margin:var(--sp-4) 0 var(--sp-2);color:var(--t1);font-weight:650}
h4 code{font-size:.9em}
p{margin:0 0 var(--sp-3);max-width:var(--measure)}
li{margin:0 0 var(--sp-1);max-width:var(--measure-em)}
ul,ol{padding-left:1.4em;margin:0 0 var(--sp-3)}
code{
  font-family:var(--mono);font-size:.86em;background:var(--panel-2);
  padding:.1em .35em;border-radius:var(--r1);color:var(--t1);
  border:1px solid var(--line-soft);word-break:break-word;
}
pre{
  background:var(--panel);border:1px solid var(--line);border-radius:var(--r2);
  padding:var(--sp-3);overflow-x:auto;margin:0 0 var(--sp-3);
}
pre code{background:none;border:0;padding:0;font-size:.84rem;line-height:1.55;color:var(--t2)}
blockquote{
  margin:0 0 var(--sp-3);padding:var(--sp-3) var(--sp-4);
  background:var(--panel);border-left:3px solid var(--accent);
  border-radius:0 var(--r2) var(--r2) 0;color:var(--t2);font-size:.95rem;
}
blockquote p{margin:0 0 var(--sp-2)}
blockquote p:last-child{margin:0}
hr{border:0;border-top:1px solid var(--line);margin:var(--sp-5) 0}
a{color:var(--accent);text-decoration:none;border-bottom:1px solid var(--accent-dim)}
a:hover{border-bottom-color:var(--accent)}
strong{color:var(--t1);font-weight:680}
em{color:var(--t2)}
table.md{width:100%;border-collapse:collapse;margin:0 0 var(--sp-4);font-size:.87rem}
table.md th{
  text-align:left;padding:var(--sp-2) var(--sp-3);
  background:var(--panel-2);border-bottom:1px solid var(--line);
  color:var(--t3);font-weight:600;font-size:.78rem;letter-spacing:.045em;
  text-transform:uppercase;white-space:nowrap;
}
table.md td{padding:var(--sp-2) var(--sp-3);border-bottom:1px solid var(--line-soft);vertical-align:top}
table.md tr:hover td{background:var(--panel)}
.scroll{overflow-x:auto;-webkit-overflow-scrolling:touch;margin:0 0 var(--sp-4)}
/* ═══════════ Nav ═══════════ */
#nav{
  position:fixed;top:0;left:0;bottom:0;width:var(--nav-w);
  background:var(--bg-2);border-right:1px solid var(--line);
  padding:var(--sp-4) var(--sp-3);overflow-y:auto;z-index:50;
  display:flex;flex-direction:column;
}
.nav-head{margin-bottom:var(--sp-4)}
.nav-brand{display:flex;align-items:center;gap:var(--sp-2);margin-bottom:var(--sp-2)}
.mark{
  width:30px;height:30px;border-radius:8px;display:grid;place-items:center;
  background:var(--accent-dim);color:var(--accent);font-family:var(--serif);
  font-weight:700;font-size:1rem;border:1px solid var(--line);
}
.brandtext{font-family:var(--mono);font-size:.78rem;letter-spacing:.13em;color:var(--t3);text-transform:uppercase}
.nav-title{font-family:var(--serif);font-size:1.12rem;margin:0 0 var(--sp-1);font-weight:600}
.nav-sub{font-size:.78rem;color:var(--t3);margin:0 0 var(--sp-3);line-height:1.5}
.meter{background:var(--panel);border:1px solid var(--line);border-radius:var(--r2);padding:var(--sp-2) var(--sp-3)}
.meter-row{display:flex;justify-content:space-between;font-size:.7rem;color:var(--t3);text-transform:uppercase;letter-spacing:.07em}
.meter-row b{color:var(--accent);font-family:var(--mono)}
.meter-bar{height:3px;background:var(--line-soft);border-radius:2px;margin:var(--sp-2) 0;overflow:hidden}
.meter-fill{height:100%;width:0;background:var(--accent);transition:width .18s ease}
.meter-meta{display:flex;justify-content:space-between;font-size:.68rem;color:var(--t4)}
.nav-list{list-style:none;margin:0;padding:0;flex:1}
.nav-list li{margin:0}
.nav-list a{
  display:flex;gap:var(--sp-2);padding:7px var(--sp-2);border-radius:var(--r2);
  color:var(--t2);text-decoration:none;border:0;font-size:.84rem;
  transition:background .12s ease,color .12s ease;
}
.nav-list a:hover{background:var(--panel);color:var(--t1);border:0}
.nav-list a.active{background:var(--accent-dim);color:var(--accent)}
.nav-list .num{font-family:var(--mono);font-size:.7rem;color:var(--t4);min-width:1.3em;padding-top:.18em}
.nav-list a.active .num{color:var(--accent)}
.nav-list .lbl{display:block;font-weight:600}
.nav-list .sub{display:block;font-size:.68rem;color:var(--t4);line-height:1.35}
.nav-foot{border-top:1px solid var(--line);margin-top:var(--sp-3);padding-top:var(--sp-3);font-size:.7rem;color:var(--t3)}
.foot-row{display:flex;justify-content:space-between;padding:2px 0}
.foot-row b{color:var(--t2);font-family:var(--mono);font-weight:500}
.foot-note{margin:var(--sp-3) 0 0;font-size:.66rem;color:var(--t4);line-height:1.5}
kbd{
  font-family:var(--mono);font-size:.9em;background:var(--panel-2);
  border:1px solid var(--line);border-radius:4px;padding:0 4px;color:var(--t2);
}
#navtoggle{
  display:none;position:fixed;top:12px;right:12px;z-index:60;
  width:var(--tap);height:var(--tap);border-radius:var(--r2);
  background:var(--panel);border:1px solid var(--line);color:var(--t2);
  align-items:center;justify-content:center;cursor:pointer;
}
#totop{
  position:fixed;right:18px;bottom:18px;z-index:40;width:var(--tap);height:var(--tap);
  border-radius:50%;background:var(--panel);border:1px solid var(--line);
  color:var(--t2);display:grid;place-items:center;cursor:pointer;
}
#progress{position:fixed;top:0;left:var(--nav-w);right:0;height:2px;background:transparent;z-index:55}
#progress i{display:block;height:100%;width:0;background:var(--accent)}
/* ═══════════ Components ═══════════ */
.hero{margin:0 0 var(--sp-4)}
.hero-badges{display:flex;flex-wrap:wrap;gap:var(--sp-2)}
.badge{
  font-family:var(--mono);font-size:.68rem;letter-spacing:.05em;
  padding:4px 9px;border-radius:999px;border:1px solid var(--line);
  background:var(--panel);color:var(--t2);
}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(148px,1fr));gap:var(--sp-2);margin:var(--sp-4) 0}
.stat{background:var(--panel);border:1px solid var(--line);border-radius:var(--r2);padding:var(--sp-3)}
.stat .k{font-family:var(--mono);font-size:.62rem;letter-spacing:.1em;text-transform:uppercase;color:var(--t4)}
.stat .v{font-family:var(--serif);font-size:1.85rem;font-weight:600;color:var(--t1);line-height:1.15;margin:.12em 0}
.stat .d{font-size:.7rem;color:var(--t3);line-height:1.45}
.stat.gap .v{color:var(--bad)}
.stat.good .v{color:var(--ok)}
.box{
  border:1px solid var(--line);border-radius:var(--r2);
  padding:var(--sp-3) var(--sp-4);margin:0 0 var(--sp-4);background:var(--panel);
}
.box h4{margin:0 0 var(--sp-2);font-size:.9rem}
.box p:last-child{margin:0}
.box.info{border-left:3px solid var(--accent)}
.box.warn{border-left:3px solid var(--warn)}
/* ═══════════ Requirement tables ═══════════ */
.req-toolbar{
  display:flex;flex-wrap:wrap;align-items:center;gap:var(--sp-2);
  background:var(--panel);border:1px solid var(--line);border-radius:var(--r2);
  padding:var(--sp-2) var(--sp-3);margin:0 0 var(--sp-3);
}
.req-toolbar label{font-size:.7rem;color:var(--t3);text-transform:uppercase;letter-spacing:.07em}
.req-toolbar select,.req-toolbar input{
  background:var(--bg-2);color:var(--t1);border:1px solid var(--line);
  border-radius:var(--r1);padding:5px 8px;font-size:.78rem;font-family:inherit;
  min-height:32px;
}
.req-toolbar .chip{
  font-size:.7rem;padding:5px 10px;border-radius:999px;border:1px solid var(--line);
  background:var(--bg-2);color:var(--t3);cursor:pointer;user-select:none;
}
.req-toolbar .chip[aria-pressed="true"]{background:var(--warn-dim);color:var(--warn);border-color:var(--warn)}
.req-count{margin-left:auto;font-family:var(--mono);font-size:.72rem;color:var(--t4)}
table.req{width:100%;border-collapse:collapse;font-size:.8rem}
table.req th{
  text-align:left;padding:var(--sp-2);background:var(--panel-2);
  border-bottom:1px solid var(--line);color:var(--t3);
  font-weight:600;font-size:.7rem;letter-spacing:.06em;text-transform:uppercase;
  position:sticky;top:0;z-index:2;cursor:pointer;white-space:nowrap;
}
table.req th:hover{color:var(--t1)}
table.req td{padding:var(--sp-2);border-bottom:1px solid var(--line-soft);vertical-align:top}
table.req tr:hover td{background:var(--panel)}
table.req .rid{font-family:var(--mono);font-size:.72rem;color:var(--accent);white-space:nowrap;font-weight:600}
table.req .statement{color:var(--t1);line-height:1.5;max-width:44em}
table.req .rulecell{font-family:var(--mono);font-size:.7rem;color:var(--purple);white-space:nowrap}
table.req .screencell{white-space:nowrap}
table.req .verif{color:var(--t3);font-size:.72rem;line-height:1.45;min-width:15em}
table.req .targetcell{font-family:var(--mono);font-size:.7rem;color:var(--t2);white-space:nowrap}
table.req .platformcell{font-size:.7rem;color:var(--t3);white-space:nowrap}
.sc{
  display:inline-block;font-family:var(--mono);font-size:.65rem;
  background:var(--panel-2);border:1px solid var(--line-soft);
  border-radius:var(--r1);padding:1px 5px;margin:0 3px 3px 0;color:var(--t2);
}
.tag{
  display:inline-block;font-family:var(--mono);font-size:.62rem;font-weight:600;
  padding:2px 7px;border-radius:999px;letter-spacing:.05em;white-space:nowrap;
}
.t-must{background:var(--bad-dim);color:var(--bad);border:1px solid rgba(217,138,134,.3)}
.t-should{background:var(--warn-dim);color:var(--warn);border:1px solid rgba(214,179,106,.3)}
.t-may{background:var(--purple-dim);color:var(--purple);border:1px solid rgba(180,154,192,.3)}
/* ═══════════ Sitemap ═══════════ */
.sitemap{margin:0 0 var(--sp-5);padding:var(--sp-3);background:var(--panel);border:1px solid var(--line);border-radius:var(--r2);overflow-x:auto}
.sm-flow{display:flex;flex-direction:column;gap:var(--sp-3);min-width:760px}
.sm-row{display:flex;align-items:stretch;gap:var(--sp-2);flex-wrap:wrap}
.sm-node{
  background:var(--bg-2);border:1px solid var(--line);border-radius:var(--r2);
  padding:var(--sp-2) var(--sp-3);min-width:168px;flex:1;
}
.sm-node.alt{border-color:var(--accent);background:var(--accent-dim)}
.sm-node.err{border-color:var(--bad);background:var(--bad-dim)}
.sm-id{font-family:var(--mono);font-size:.64rem;color:var(--accent);letter-spacing:.06em}
.sm-node.err .sm-id{color:var(--bad)}
.sm-title{font-weight:650;font-size:.86rem;margin:.1em 0}
.sm-route{font-family:var(--mono);font-size:.66rem;color:var(--t4)}
.sm-states{margin-top:var(--sp-2);display:flex;flex-wrap:wrap;gap:3px}
.sm-state{
  font-family:var(--mono);font-size:.58rem;background:var(--panel-2);
  border:1px solid var(--line-soft);border-radius:4px;padding:1px 5px;color:var(--t3);
}
.sm-state.err{border-color:var(--bad);color:var(--bad)}
.sm-arrow{display:flex;flex-direction:column;align-items:center;justify-content:center;color:var(--t4);min-width:78px}
.sm-arrow .dash{font-family:var(--mono);font-size:.6rem;color:var(--t4);margin-bottom:2px}
.sm-arrow.err .dash{color:var(--bad)}
.sm-arrow .lbl{font-size:.58rem;color:var(--t4);text-align:center;margin-top:2px;max-width:78px;line-height:1.25}
/* ═══════════ Scoreboard ═══════════ */
.scoreboard{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:var(--sp-3);margin:var(--sp-4) 0}
.sb-card{background:var(--panel);border:1px solid var(--line);border-radius:var(--r2);padding:var(--sp-3)}
.sb-card h4{margin:0 0 var(--sp-3);font-size:.82rem;text-transform:uppercase;letter-spacing:.08em;color:var(--t3)}
.sb-row{display:flex;justify-content:space-between;font-size:.76rem;margin-bottom:3px}
.sb-row .lab{color:var(--t2);font-family:var(--mono);font-size:.7rem}
.sb-row .val{font-family:var(--mono);font-size:.72rem;color:var(--t1)}
.sb-row .val.ok{color:var(--ok)}
.sb-row .val.bad{color:var(--bad);font-weight:700}
.sb-bar{height:3px;background:var(--line-soft);border-radius:2px;margin-bottom:9px;overflow:hidden}
.sb-bar i{display:block;height:100%;background:var(--accent)}
.small{font-size:.74rem;color:var(--t3)}
.small strong{color:var(--ok)}
@media(max-width:980px){
  #nav{
    transform:translateX(-100%);transition:transform .22s ease;
    width:min(88vw,320px);box-shadow:var(--sp-5) 0 var(--sp-5) rgba(0,0,0,.4);
  }
  body.nav-open #nav{transform:translateX(0)}
  #navtoggle{display:flex}
  main{margin-left:0;padding:var(--sp-4) var(--sp-3) var(--sp-6)}
  #progress{left:0}
}
@media(max-width:700px){
  html{font-size:17px}
  main{padding:var(--sp-3) var(--sp-2) var(--sp-5)}
  h1{font-size:1.6rem}
  h2{font-size:1.28rem}
  table.req .verif,table.req .targetcell{min-width:0}
}
@media print{
  #nav,#navtoggle,#totop,#progress{display:none}
  main{margin:0;max-width:none}
  body{background:#fff;color:#111}
}
"""

# ─────────────────────────────────────────────────────────────────────────────
# 6. Script
# ─────────────────────────────────────────────────────────────────────────────
SCRIPT = r"""<script>
(function(){
  'use strict';
  var nav=document.getElementById('nav');
  var navToggle=document.getElementById('navtoggle');
  var body=document.body;
  var fill=document.getElementById('fill');
  var pct=document.getElementById('pct');
  var cursec=document.getElementById('cursec');
  var remsec=document.getElementById('remsec');
  var readtime=document.getElementById('readtime');
  var wordcount=document.getElementById('wordcount');

  if(navToggle){
    navToggle.addEventListener('click',function(){
      body.classList.toggle('nav-open');
    });
  }
  document.addEventListener('click',function(e){
    if(body.classList.contains('nav-open') && e.target.closest && e.target.closest('#nav a')){
      body.classList.remove('nav-open');
    }
  });

  /* Reading progress + active section */
  var sections=[].slice.call(document.querySelectorAll('h2[id]'));
  function onScroll(){
    var h=window.innerHeight*0.32;
    var idx=0;
    for(var i=0;i<sections.length;i++){
      if(sections[i].getBoundingClientRect().top<=h) idx=i;
    }
    var total=document.body.scrollHeight-window.innerHeight;
    var p=total>0?(window.scrollY/total)*100:0;
    if(fill) fill.style.width=Math.min(100,Math.max(0,p))+'%';
    if(pct) pct.textContent=Math.round(Math.min(100,Math.max(0,p)))+'%';
    if(cursec) cursec.textContent='Section '+(idx+1)+' of '+sections.length;
    if(remsec) remsec.textContent=(sections.length-idx-1)+' left';
    var links=document.querySelectorAll('#nav a');
    for(var j=0;j<links.length;j++){
      links[j].classList.toggle('active',links[j].getAttribute('data-target')===sections[idx].id);
    }
  }
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',onScroll);
  onScroll();

  /* Word count + reading time */
  var text=document.querySelector('main').innerText||'';
  var words=text.split(/\s+/).filter(function(w){return w.length>0;}).length;
  if(wordcount) wordcount.textContent=words.toLocaleString()+' words';
  if(readtime) readtime.textContent=Math.max(1,Math.round(words/220))+' min';

  /* Keyboard navigation: j / k / Home */
  function go(i){
    if(i<0||i>=sections.length) return;
    sections[i].scrollIntoView({behavior:'smooth',block:'start'});
  }
  document.addEventListener('keydown',function(e){
    var tag=(e.target.tagName||'').toLowerCase();
    if(tag==='input'||tag==='textarea'||tag==='select') return;
    if(e.key==='j'||e.key==='J'){
      var h=window.innerHeight*0.32,idx=0;
      for(var i=0;i<sections.length;i++){if(sections[i].getBoundingClientRect().top<=h) idx=i;}
      go(idx+1);e.preventDefault();
    } else if(e.key==='k'||e.key==='K'){
      var h2=window.innerHeight*0.32,idx2=0;
      for(var j=0;j<sections.length;j++){if(sections[j].getBoundingClientRect().top<=h2) idx2=j;}
      go(idx2-1);e.preventDefault();
    } else if(e.key==='Home'){
      window.scrollTo({top:0,behavior:'smooth'});e.preventDefault();
    }
  });

  var totop=document.getElementById('totop');
  if(totop) totop.addEventListener('click',function(){window.scrollTo({top:0,behavior:'smooth'});});

  /* Requirement table: filter, sort, search */
  function setupTable(tableId){
    var table=document.getElementById(tableId);
    if(!table) return;
    // The toolbar is a sibling of the .scroll wrapper that holds the table,
    // not a child of it. Find it by id so a table can never pick up the
    // other table's toolbar.
    var toolbar=document.getElementById('toolbar-'+tableId.replace(/^tbl-/,''));
    if(!toolbar) return;
    var rows=[].slice.call(table.tBodies[0].rows);
    var priSel=toolbar.querySelector('[data-filter="priority"]');
    var areaSel=toolbar.querySelector('[data-filter="area"]');
    var scrSel=toolbar.querySelector('[data-filter="screen"]');
    var orphanChip=toolbar.querySelector('[data-filter="orphan"]');
    var search=toolbar.querySelector('[data-filter="search"]');
    var count=toolbar.querySelector('.req-count');

    var areas={},screens={};
    rows.forEach(function(r){
      var a=r.getAttribute('data-area');if(a)areas[a]=1;
      (r.getAttribute('data-screens')||'').split(/\s+/).forEach(function(s){if(s)screens[s]=1;});
    });
    Object.keys(areas).sort().forEach(function(a){
      var o=document.createElement('option');o.value=a;o.textContent=a;areaSel.appendChild(o);
    });
    Object.keys(screens).sort().forEach(function(s){
      var o=document.createElement('option');o.value=s;o.textContent=s;scrSel.appendChild(o);
    });

    function apply(){
      var p=priSel.value,ar=areaSel.value,sc=scrSel.value,orph=orphanChip.getAttribute('aria-pressed')==='true';
      var q=(search.value||'').toLowerCase();
      var n=0;
      rows.forEach(function(r){
        var ok=true;
        if(p!=='ALL'&&r.getAttribute('data-priority')!==p) ok=false;
        if(ar!=='ALL'&&r.getAttribute('data-area')!==ar) ok=false;
        if(sc!=='ALL'&&(r.getAttribute('data-screens')||'').indexOf(sc)===-1) ok=false;
        if(orph&&r.getAttribute('data-orphan')!=='1') ok=false;
        if(q&&r.innerText.toLowerCase().indexOf(q)===-1) ok=false;
        r.style.display=ok?'':'none';
        if(ok)n++;
      });
      if(count) count.textContent=n+' / '+rows.length+' shown';
    }
    [priSel,areaSel,scrSel].forEach(function(el){if(el)el.addEventListener('change',apply);});
    if(search) search.addEventListener('input',apply);
    if(orphanChip) orphanChip.addEventListener('click',function(){
      var v=orphanChip.getAttribute('aria-pressed')==='true';
      orphanChip.setAttribute('aria-pressed',v?'false':'true');apply();
    });
    apply();

    var ths=[].slice.call(table.tHead.rows[0].cells);
    ths.forEach(function(th,ci){
      th.addEventListener('click',function(){
        var asc=th.getAttribute('data-dir')!=='asc';
        ths.forEach(function(x){x.removeAttribute('data-dir');});
        th.setAttribute('data-dir',asc?'asc':'desc');
        var tbody=table.tBodies[0];
        var list=[].slice.call(tbody.rows);
        list.sort(function(a,b){
          var av=(a.cells[ci]?a.cells[ci].innerText:'').trim();
          var bv=(b.cells[ci]?b.cells[ci].innerText:'').trim();
          var an=parseFloat(av.replace(/[^0-9.\-]/g,''));
          var bn=parseFloat(bv.replace(/[^0-9.\-]/g,''));
          var r;
          if(!isNaN(an)&&!isNaN(bn)&&av!==''&&bv!=='') r=an-bn;
          else r=av.localeCompare(bv);
          return asc?r:-r;
        });
        list.forEach(function(r){tbody.appendChild(r);});
      });
    });
  }
  setupTable('tbl-fr');
  setupTable('tbl-nfr');
})();
</script>"""

# ─────────────────────────────────────────────────────────────────────────────
# 7. Nav
# ─────────────────────────────────────────────────────────────────────────────
SECTION_SUBS = {
    1: "What this MVP is · non-goals",
    2: "Glossary for impl and design",
    3: "%d rules, options, approvals" % len(defined_rules),
    4: "%d screens · %d states" % (n_screens, n_states),
    5: "%d functional requirements" % len(fr_reqs),
    6: "%d measurable NFRs" % len(nfr_reqs),
    7: "D1 schema · export format",
    8: "11 endpoints · 2 projections",
    9: "Where the constraints bite",
    10: "%d decisions, answered" % n_questions,
    11: "Out of scope, for later",
    12: "Coverage · bibliography",
}

nav_items = []
for sid, title in EXPECTED_SECTIONS:
    num = sid[1:]
    nav_items.append(
        '    <li><a href="#%s" data-target="%s" data-label="%s · %s">'
        '<span class="num">%s</span>'
        '<span><span class="lbl">%s</span><span class="sub">%s</span></span>'
        "</a></li>" % (sid, sid, num, esc(title), num, esc(title), esc(SECTION_SUBS.get(int(num), "")))
    )

NAV = """
<nav id="nav" aria-label="Document navigation">
  <div class="nav-head">
    <div class="nav-brand"><span class="mark">D</span><span class="brandtext">FRD</span></div>
    <h1 class="nav-title">Dogwood Grove</h1>
    <p class="nav-sub">Functional Requirements Document — MVP. The contract layer between the research and the implementation.</p>
    <div class="meter">
      <div class="meter-row"><span>Reading progress</span><b id="pct">0%</b></div>
      <div class="meter-bar"><div class="meter-fill" id="fill"></div></div>
      <div class="meter-meta"><span id="cursec">Section 1 of 12</span><span id="remsec">12 left</span></div>
    </div>
  </div>
  <ol class="nav-list" id="navlist">
{NAVITEMS}
  </ol>
  <div class="nav-foot">
    <div class="foot-row"><span>Reading time</span><b id="readtime">—</b></div>
    <div class="foot-row"><span>Length</span><b id="wordcount">—</b></div>
    <div class="foot-row"><span>Prepared</span><b>16 Dec 2026</b></div>
    <div class="foot-row"><span>Scope</span><b>MVP only</b></div>
    <div class="foot-row"><span>Cost</span><b style="color:var(--ok)">$0.00 / mo</b></div>
    <p class="foot-note">Every claim carries a citation. <kbd>j</kbd>/<kbd>k</kbd> jump sections · <kbd>Home</kbd> top. Filter and sort the requirement tables; press <kbd>Home</kbd> to return.</p>
  </div>
</nav>
<button id="navtoggle" aria-label="Toggle navigation">
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
    <path d="M3 6h18M3 12h18M3 18h18"/>
  </svg>
</button>
<div id="progress"><i></i></div>
<button id="totop" aria-label="Back to top" title="Back to top (Home)">
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 19V5M5 12l7-7 7 7"/>
  </svg>
</button>
""".replace("{NAVITEMS}", "\n".join(nav_items))


# ─────────────────────────────────────────────────────────────────────────────
# 8. Requirement table rendering
# ─────────────────────────────────────────────────────────────────────────────
def render_req_table(reqs, table_id, kind):
    if kind == "Functional":
        headers = ["ID", "Requirement", "Priority", "Rule", "Screen / State", "Verification"]
    else:
        headers = [
            "ID",
            "Requirement",
            "Priority",
            "Bound",
            "Verification method",
            "Platform",
            "Screen / State",
            "Rules",
        ]

    out = []
    out.append('<div class="req-toolbar" id="toolbar-%s">' % table_id)
    out.append('<label for="f-prio-%s">Priority</label>' % table_id)
    out.append(
        '<select id="f-prio-%s" data-filter="priority" aria-label="Filter by priority">'
        '<option value="ALL">All</option>'
        '<option value="MUST">MUST</option>'
        '<option value="SHOULD">SHOULD</option>'
        '<option value="MAY">MAY</option>'
        "</select>" % table_id
    )
    out.append('<label for="f-area-%s">Area</label>' % table_id)
    out.append('<select id="f-area-%s" data-filter="area" aria-label="Filter by area">' % table_id)
    out.append('<option value="ALL">All areas</option>')
    out.append("</select>")
    out.append('<label for="f-scr-%s">Screen</label>' % table_id)
    out.append('<select id="f-scr-%s" data-filter="screen" aria-label="Filter by owning screen">' % table_id)
    out.append('<option value="ALL">All screens</option>')
    out.append("</select>")
    out.append(
        '<label class="chip" aria-pressed="false" data-filter="orphan" '
        'title="Show only requirements with no owning screen">orphans only</label>'
    )
    out.append(
        '<input type="search" data-filter="search" placeholder="Search text…" '
        'aria-label="Search requirement text" style="min-width:150px">'
    )
    out.append('<span class="req-count"></span>')
    out.append("</div>")

    out.append('<div class="scroll"><table class="req" id="tbl-%s">' % table_id)
    out.append("<thead><tr>")
    for h in headers:
        out.append("<th>%s</th>" % esc(h))
    out.append("</tr></thead><tbody>")

    for r in reqs:
        screens = sorted(set(re.findall(r"SC-\d{2}", r["screen"])))
        scr_html = "".join('<span class="sc">%s</span>' % esc(s) for s in screens)
        rules = sorted(set(re.findall(r"R-\d{2}", r["rule"])))
        rule_html = ", ".join(rules)
        orphan = "1" if (not screens and "—" not in r["screen"]) else "0"

        cells = [
            '<td class="rid">%s</td>' % esc(r["id"]),
            '<td class="statement">%s</td>' % inline(r["statement"]),
            '<td><span class="tag t-%s">%s</span></td>'
            % (r["priority"].lower(), esc(r["priority"])),
        ]
        if kind == "Non-functional":
            cells.append('<td class="targetcell">%s</td>' % inline(r["target"]))
            cells.append('<td class="verif">%s</td>' % inline(r["measurement"]))
            cells.append('<td class="platformcell">%s</td>' % inline(r["platform"]))
        cells.append('<td class="rulecell">%s</td>' % esc(rule_html))
        cells.append('<td class="screencell">%s</td>' % scr_html)
        if kind == "Functional":
            cells.append('<td class="verif">%s</td>' % inline(r["verification"]))

        out.append(
            '<tr data-priority="%s" data-area="%s" data-screens="%s" data-orphan="%s">%s</tr>'
            % (
                esc(r["priority"]),
                esc(r["area"]),
                esc(" ".join(screens)),
                orphan,
                "".join(cells),
            )
        )
    out.append("</tbody></table></div>")
    return "\n".join(out)


# ─────────────────────────────────────────────────────────────────────────────
# 9. Sitemap diagram
# ─────────────────────────────────────────────────────────────────────────────
ARROW = (
    '<svg width="34" height="12" viewBox="0 0 34 12" fill="none" '
    'stroke="currentColor" stroke-width="1.6" stroke-linecap="round">'
    '<path d="M0 6h30M25 1.5L30.5 6 25 10.5"/></svg>'
)


def node(sid, title, route, states, cls="", err_states=()):
    chips = []
    for s in states:
        c = "sm-state err" if s in err_states else "sm-state"
        chips.append('<span class="%s">%s</span>' % (c, esc(s)))
    return (
        '<div class="sm-node %s">'
        '<div class="sm-id">%s</div>'
        '<div class="sm-title">%s</div>'
        '<div class="sm-route">%s</div>'
        '<div class="sm-states">%s</div>'
        "</div>" % (cls, esc(sid), esc(title), esc(route), "".join(chips))
    )


def arrow(label, err=False):
    return (
        '<div class="sm-arrow%s"><span class="dash">%s</span>%s<span class="lbl">%s</span></div>'
        % (" err" if err else "", "───" if err else "───", ARROW, esc(label))
    )


def build_sitemap():
    s = []
    s.append('<div class="sitemap">')
    s.append('<div class="sm-flow">')

    s.append('<div class="sm-row">')
    s.append(
        node(
            "SC-03",
            "Settings & about",
            "sheet over SC-01",
            ["setup", "default", "recovery"],
        )
    )
    s.append(arrow("create the garden"))
    s.append(
        node(
            "SC-01",
            "The garden",
            "/",
            ["empty", "loading", "populated", "tapped", "write-failed", "offline", "error", "wind-down"],
            cls="alt",
            err_states=("write-failed", "offline", "error"),
        )
    )
    s.append("</div>")

    s.append('<div class="sm-row">')
    s.append(node("SC-01", "The garden", "/", ["populated"]))
    s.append(arrow("tap a plot"))
    s.append(
        node(
            "SC-01",
            "Tap → optimistic",
            "(local)",
            ["tapped"],
            err_states=(),
        )
    )
    s.append(arrow("confirmed"))
    s.append(node("SC-01", "The garden", "/", ["populated"], cls="alt"))
    s.append(arrow("write failed", err=True))
    s.append(node("SC-01", "Rolled back", "/", ["write-failed"], cls="err", err_states=("write-failed",)))
    s.append("</div>")

    s.append('<div class="sm-row">')
    s.append(node("SC-01", "The garden", "/", ["populated"]))
    s.append(arrow("info affordance"))
    s.append(node("SC-02", "Habit detail sheet", "sheet", ["default", "loading", "error"]))
    s.append(arrow("settings"))
    s.append(node("SC-03", "Settings & about", "sheet", ["default", "rotating", "link-rotated", "export-info"]))
    s.append("</div>")

    s.append('<div class="sm-row">')
    s.append(node("SC-01", "The garden", "/", ["offline"], cls="err", err_states=("offline",)))
    s.append(arrow("no connection", err=True))
    s.append(node("SC-01", "Error state", "/", ["error"], cls="err", err_states=("error",)))
    s.append(arrow("—"))
    s.append(
        node(
            "SC-04",
            "The partner's garden",
            "/g/:token",
            ["loading", "populated", "empty", "install-prompt", "push-denied", "invalid-token", "error"],
            err_states=("invalid-token", "error"),
        )
    )
    s.append("</div>")

    s.append("</div>")
    s.append(
        '<p class="small" style="margin-top:var(--sp-3)">Solid arrows are user-initiated '
        "navigation; dashed arrows are error or offline conditions. SC-04 is a separate "
        "client build with the owner's-only surfaces absent — the projection schema has no "
        "field that could render them.</p>"
    )
    s.append("</div>")
    return "\n".join(s)


# ─────────────────────────────────────────────────────────────────────────────
# 10. Scoreboard
# ─────────────────────────────────────────────────────────────────────────────
def build_scoreboard():
    screens_sorted = sorted(defined_screens)
    # Count DISTINCT requirements per screen, so the scoreboard agrees with
    # the §12.2 table. Counting every mention would double-count a
    # requirement that touches two screens and would make the two tables
    # disagree for no good reason.
    distinct_by_screen = {
        sc: len(
            {
                r["id"]
                for r in all_reqs
                if sc in re.findall(r"SC-\d{2}", r["screen"])
            }
        )
        for sc in screens_sorted
    }
    max_count = max(distinct_by_screen.values()) if distinct_by_screen else 1
    sb = []
    sb.append('<div class="scoreboard">')

    sb.append('<div class="sb-card"><h4>Requirements by screen</h4>')
    for sc in screens_sorted:
        c = distinct_by_screen[sc]
        pct = int(round(100.0 * c / max_count)) if max_count else 0
        sb.append(
            '<div class="sb-row"><span class="lab">%s</span><span class="val">%d</span></div>'
            '<div class="sb-bar"><i style="width:%d%%"></i></div>' % (esc(sc), c, pct)
        )
    sb.append("</div>")

    sb.append('<div class="sb-card"><h4>Requirements by rule</h4>')
    rule_counts = {}
    for r in all_reqs:
        for rid in set(re.findall(r"R-\d{2}", r["rule"])):
            rule_counts[rid] = rule_counts.get(rid, 0) + 1
    rmax = max(rule_counts.values()) if rule_counts else 1
    for rid in sorted(defined_rules):
        c = rule_counts.get(rid, 0)
        pct = int(round(100.0 * c / rmax)) if rmax else 0
        sb.append(
            '<div class="sb-row"><span class="lab">%s</span><span class="val">%d</span></div>'
            '<div class="sb-bar"><i style="width:%d%%"></i></div>' % (esc(rid), c, pct)
        )
    sb.append("</div>")

    sb.append('<div class="sb-card"><h4>Coverage gaps</h4>')
    gaps = [
        ("Requirements with no owning screen", n_reqs_no_screen),
        ("Requirements with no verification method", n_reqs_no_verif),
        ("Screens with no requirements", n_screens_no_reqs),
        ("Rules with no requirements", n_rules_no_reqs),
        ("Screen states with no requirement", n_states_no_reqs),
        ("Orphan requirements", n_orphan_reqs),
        ("Rules awaiting a decision", 0),
    ]
    for label, count in gaps:
        cls = "ok" if count == 0 else "bad"
        sb.append(
            '<div class="sb-row"><span class="lab">%s</span><span class="val %s">%d</span></div>'
            % (esc(label), cls, count)
        )
    sb.append(
        '<p class="small" style="margin-top:var(--sp-3)">Every gap must read <strong>0</strong>. '
        "A non-zero value means a requirement or a screen has escaped the contract.</p>"
    )
    sb.append("</div>")

    sb.append('<div class="sb-card"><h4>Priority mix</h4>')
    for p in ("MUST", "SHOULD", "MAY"):
        c = pri_counts[p]
        sb.append(
            '<div class="sb-row"><span class="lab"><span class="tag t-%s">%s</span></span>'
            '<span class="val">%d</span></div>' % (p.lower(), p, c)
        )
    sb.append(
        '<div class="sb-row"><span class="lab">Total requirements</span>'
        '<span class="val">%d</span></div>' % total_reqs
    )
    sb.append(
        '<div class="sb-row"><span class="lab">Rules defined</span>'
        '<span class="val">%d</span></div>' % len(defined_rules)
    )
    sb.append(
        '<div class="sb-row"><span class="lab">Screens / states</span>'
        '<span class="val">%d / %d</span></div>' % (n_screens, n_states)
    )
    sb.append(
        '<div class="sb-row"><span class="lab">Constraint collisions</span>'
        '<span class="val">%d</span></div>' % n_collisions
    )
    sb.append(
        '<div class="sb-row"><span class="lab">Owner decisions</span>'
        '<span class="val">%d</span></div>' % n_questions
    )
    sb.append("</div>")

    sb.append("</div>")
    return "\n".join(sb)


# ─────────────────────────────────────────────────────────────────────────────
# 11. Assemble the document
# ─────────────────────────────────────────────────────────────────────────────
def section_html(num):
    body = sections[num]["body"]
    if num == 4:
        idx = body.find("### 4.1")
        head = body[:idx] if idx > 0 else body
        tail = body[idx:] if idx > 0 else ""
        return md_to_html(head) + build_sitemap() + md_to_html(tail)
    return md_to_html(body)


def render_requirements_section(num, reqs, table_id):
    body = sections[num]["body"]
    first_sub = body.find("### ")
    intro = body[:first_sub] if first_sub > 0 else body
    out = [md_to_html(intro)]
    out.append(
        '<div class="box info"><h4>How to read this table</h4>'
        "<p>Every row carries its rule, its screen and state, and its verification method "
        "in the same row — the traceability matrix <em>is</em> this table, not a second "
        "duplicated one. Use the toolbar to filter by priority, area or owning screen, to "
        "show orphans only, to search, and to sort by clicking any column header.</p></div>"
    )
    out.append(
        render_req_table(reqs, table_id, "Functional" if num == 5 else "Non-functional")
    )
    tail_marker = reqs[-1]["id"]
    tail_pos = body.find(tail_marker)
    if tail_pos > 0:
        end_of_row = body.find("\n", tail_pos)
        rest = body[end_of_row:]
        out.append(md_to_html(rest))
    return "\n".join(out)


stats_html = """
<div class="hero">
  <div class="hero-badges">
    <span class="badge">%d requirements</span>
    <span class="badge">%d rules</span>
    <span class="badge">%d screens · %d states</span>
    <span class="badge">React 19.3 + Vite 8</span>
    <span class="badge">TypeScript strict + Zod 4</span>
    <span class="badge">Tailwind v4</span>
    <span class="badge">Cloudflare Workers + D1</span>
    <span class="badge">Web Push · PWA</span>
    <span class="badge" style="border-color:rgba(111,192,154,.4);color:var(--ok)">$0.00 / month</span>
  </div>
</div>

<div class="stats">
  <div class="stat"><div class="k">MUST</div><div class="v">%d</div><div class="d">Required for the MVP. No SHOULD and no MAY requirements — see §5.</div></div>
  <div class="stat"><div class="k">SHOULD / MAY</div><div class="v">%d / %d</div><div class="d">Every optional item is a recorded decision in §10 or an addition in §11.</div></div>
  <div class="stat"><div class="k">Rules</div><div class="v">%d</div><div class="d">All %d implemented by at least one requirement.</div></div>
  <div class="stat"><div class="k">Rules awaiting decision</div><div class="v">0</div><div class="d">All %d decided; the %d owner questions were answered on 20 and 21 December 2026.</div></div>
  <div class="stat"><div class="k">Screens</div><div class="v">%d</div><div class="d">%d distinct states, each a buildable render state.</div></div>
  <div class="stat %s"><div class="k">Constraint collisions</div><div class="v">%d</div><div class="d">Each resolved, with the cost of the difference stated.</div></div>
  <div class="stat %s"><div class="k">Orphan requirements</div><div class="v">%d</div><div class="d">%s</div></div>
</div>
""" % (
    total_reqs,
    len(defined_rules),
    n_screens,
    n_states,
    pri_counts["MUST"],
    pri_counts["SHOULD"],
    pri_counts["MAY"],
    len(defined_rules),
    len(defined_rules),
    len(defined_rules),
    n_questions,
    n_screens,
    n_states,
    "gap" if n_collisions else "good",
    n_collisions,
    "gap" if n_orphan_reqs else "good",
    n_orphan_reqs,
    "Every requirement has a rule, a screen and a verification method."
    if n_orphan_reqs == 0
    else "Requirements with no owning screen.",
)


def h2(num, title):
    return '<h2 id="s%d"><span class="n">%d</span> %s</h2>' % (num, num, esc(title))


body_parts = []
body_parts.append("<h1>Dogwood Grove — Functional Requirements Document</h1>")
body_parts.append(
    '<p class="sub">The contract layer. Every statement about what this product <em>is</em> '
    "resolves to a rule, a requirement, or a screen state — so an implementation agent can "
    "build it, a designer can draw it, and an auditor can check it.</p>"
)
body_parts.append(
    '<p class="meta">Prepared 16 December 2026 · Scope: MVP only · '
    "React 19.3 + Vite 8 + TypeScript strict + Zod 4 + Cloudflare Workers &amp; D1 + Web Push + PWA · "
    "$0.00/month · Every rule cites its research</p>"
)
body_parts.append(stats_html)

body_parts.append(
    '<div class="box info"><h4>How to read this document</h4>'
    "<p>The <strong>Product rules &amp; decisions</strong> section (§3) is the substance: "
    "%d numbered rules, each with the options considered, the approved decision, the "
    "reasoning, and the runtime and constraint implication. The "
    "<strong>requirements</strong> (§5, §6) implement those rules and carry their own "
    "traceability. The <strong>page &amp; screen inventory</strong> (§4) is what a designer "
    "builds from. The <strong>coverage scoreboard</strong> at the end of §12 is the "
    "auditor's view — every gap in it must read zero.</p></div>" % len(defined_rules)
)

for sid, title in EXPECTED_SECTIONS:
    num = int(sid[1:])
    body_parts.append(h2(num, title))
    if num == 5:
        body_parts.append(render_requirements_section(5, fr_reqs, "fr"))
    elif num == 6:
        body_parts.append(render_requirements_section(6, nfr_reqs, "nfr"))
    elif num == 12:
        body_parts.append(md_to_html(sections[num]["body"]))
        body_parts.append(build_scoreboard())
    else:
        body_parts.append(section_html(num))

body = "\n".join(body_parts)

# ─────────────────────────────────────────────────────────────────────────────
# 12. Content integrity checks on the generated HTML
# ─────────────────────────────────────────────────────────────────────────────
# Void elements have no closing tag; everything else must balance.
VOID_TAGS = {"input", "br", "hr", "img", "meta", "link"}
for tag in (
    "h1", "h2", "h3", "h4", "h5", "strong", "em", "code", "span", "p", "li", "td", "th",
    "tr", "a", "div", "pre", "ol", "ul", "table", "thead", "tbody", "button",
    "svg", "blockquote", "label", "select", "option", "i", "b",
):
    opens = len(re.findall(r"<%s[\s>]" % tag, body))
    closes = len(re.findall(r"</%s>" % tag, body))
    if opens != closes:
        raise SystemExit(
            "BUILD FAILED — unbalanced <%s>: %d open vs %d close"
            % (tag, opens, closes)
        )

# Every requirement ID must appear in the rendered HTML exactly once as a table row.
for r in all_reqs:
    n = len(re.findall(r'<td class="rid">%s</td>' % re.escape(r["id"]), body))
    if n != 1:
        raise SystemExit(
            "BUILD FAILED — %s appears %d times as a requirement row (expected 1)"
            % (r["id"], n)
        )

# Every nav target must have a matching heading.
for t in set(re.findall(r'data-target="([^"]+)"', NAV)):
    if ('id="%s"' % t) not in body:
        raise SystemExit("BUILD FAILED — nav target with no heading: %s" % t)

# No external resources.
for pat, label in (
    (r'src\s*=\s*"https?://', "external script/image source"),
    (r'<link[^>]+href\s*=\s*"https?://', "external stylesheet"),
    (r'@import\s+url\(', "external CSS import"),
    (r'https?://fonts\.', "web font"),
):
    if re.search(pat, body):
        raise SystemExit(
            "BUILD FAILED — the output references an external resource (%s). "
            "The document must open from file:// with no network." % label
        )

# The rendered document must not contain an unbalanced or dangling anchor.
for href in re.findall(r'<a href="#([^"]+)"', body):
    if ('id="%s"' % href) not in body:
        raise SystemExit("BUILD FAILED — internal link to a missing anchor: #%s" % href)

HTML = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Dogwood Grove — Functional Requirements Document (MVP)</title>
<meta name="description" content="Functional Requirements Document for the Dogwood Grove MVP: %(nrules)d product rules, %(ntotal)d requirements, %(nsc)d screens, and the HTTP protocol for a cozy garden habit tracker with a shared, read-only partner view.">
<style>%(css)s</style>
</head>
<body>
%(nav)s
<main>
%(body)s
</main>
%(script)s</body>
</html>
""" % {
    "css": CSS,
    "nav": NAV,
    "body": body,
    "script": SCRIPT,
    "nrules": len(defined_rules),
    "ntotal": total_reqs,
    "nsc": n_screens,
}

OUT.write_text(HTML, encoding="utf-8")

# ─────────────────────────────────────────────────────────────────────────────
# 13. Summary
# ─────────────────────────────────────────────────────────────────────────────
# The rendered document must contain exactly one script block and one style
# block, and no dangling internal anchor.
if len(re.findall(r"<script[\s>]", HTML)) != 1:
    raise SystemExit(
        "BUILD FAILED — the output must contain exactly one <script> block, found %d"
        % len(re.findall(r"<script[\s>]", HTML))
    )
if len(re.findall(r"<style[\s>]", HTML)) != 1:
    raise SystemExit(
        "BUILD FAILED — the output must contain exactly one <style> block, found %d"
        % len(re.findall(r"<style[\s>]", HTML))
    )
if "setupTable('tbl-fr')" not in HTML:
    raise SystemExit(
        "BUILD FAILED — the output is missing the requirement-table script. "
        "The interactive tables would not work."
    )
for href in re.findall(r'<a href="#([^"]+)"', HTML):
    if ('id="%s"' % href) not in HTML:
        raise SystemExit("BUILD FAILED — internal link to a missing anchor: #%s" % href)

print("Wrote %s (%s bytes)" % (OUT, format(len(HTML), ",")))
print("")
print("  Requirements      %d  (MUST %d · SHOULD %d · MAY %d)"
      % (total_reqs, pri_counts["MUST"], pri_counts["SHOULD"], pri_counts["MAY"]))
print("  Rules             %d  (0 awaiting decision)" % len(defined_rules))
print("  Screens           %d  (%d states)" % (n_screens, n_states))
print("  Constraint coll.  %d" % n_collisions)
print("  Owner decisions   %d" % n_questions)
print("")
print("  Coverage gaps:")
print("    requirements with no screen      %d" % n_reqs_no_screen)
print("    requirements with no verification %d" % n_reqs_no_verif)
print("    screens with no requirements      %d" % n_screens_no_reqs)
print("    rules with no requirements        %d" % n_rules_no_reqs)
print("    screen states with no requirement %d" % n_states_no_reqs)
print("    orphan requirements               %d" % n_orphan_reqs)
print("")
print("  BUILD OK")
