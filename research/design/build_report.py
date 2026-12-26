#!/usr/bin/env python3
"""
Build the Dogwood Grove UI/UX design review artifact from the Markdown source
and the token file.

    source/design-source.md  +  design-tokens.css  ->  UI-UX-DESIGN.html

Paths are resolved relative to this script, so the research folder can live
anywhere in the repo and be moved without breaking the build.

The build is a guard, not a formatter. It refuses to emit the document if the
source is malformed: a missing section, a component spec with no states, an
FRD screen state that maps to no specified rendering, an invented screen state,
a token declared in the prose but not present in the CSS file, a colour that
disagrees with the generator, a contrast pair that fails its threshold, a
motion rule without a reduced-motion fallback, an undefined citation, a
user-visible string matching FRD's NFR-010 regex, or a placeholder left in a
specification section. A build that produces a plausible-looking but wrong
document is worse than a build that fails.

No external dependencies: Python standard library only. No network at build time.
"""
import html
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent))
import plot_ids  # noqa: E402  (shared by both builds)

SRC = ROOT / "source" / "design-source.md"
TOKENS = ROOT / "design-tokens.css"
OUT = ROOT / "UI-UX-DESIGN.html"
GEN = ROOT / "source" / "palette_gen.py"

# ─────────────────────────────────────────────────────────────────────────────
# 0. Preconditions
# ─────────────────────────────────────────────────────────────────────────────
if not SRC.exists():
    raise SystemExit("missing pristine source: " + str(SRC))
if not TOKENS.exists():
    raise SystemExit("missing token file: " + str(TOKENS))
if not GEN.exists():
    raise SystemExit("missing palette generator: " + str(GEN))

raw = SRC.read_text(encoding="utf-8")
tok = TOKENS.read_text(encoding="utf-8")

plot_ids.check()

# ─────────────────────────────────────────────────────────────────────────────
# 1. Section extraction
# ─────────────────────────────────────────────────────────────────────────────
EXPECTED_SECTIONS = [
    ("s1", "Design direction"),
    ("s2", "Heritage"),
    ("s3", "The colour system"),
    ("s4", "Token system"),
    ("s5", "Type scale"),
    ("s6", "Component specifications"),
    ("s7", "Screen specifications"),
    ("s8", "Motion specification"),
    ("s9", "Accessibility"),
    ("s10", "Anti-patterns"),
    ("s11", "The sprite and canvas model"),
    ("s12", "FRD conflicts"),
    ("s13", "Open questions for you"),
    ("s14", "Bibliography"),
    ("s15", "Build verification"),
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
            "BUILD FAILED — section %d is titled %r, expected %r"
            % (num, got, title)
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
            cls = ' class="lang-%s"' % esc(lang) if lang else ""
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
            out.append('<div class="scroll"><table%s><thead><tr>' % cls)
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

# 3b. The FRD screen inventory this design must cover. This list is transcribed
# from FRD §4.2 and is the contract; the build fails if the prose drifts from it.
FRD_SCREENS = [
    "SC-01", "SC-02", "SC-03", "SC-04", "SC-05",
    "SC-06", "SC-07", "SC-08", "SC-09", "SC-10",
]
FRD_STATES = [
    "SC-01/empty", "SC-01/loading", "SC-01/populated", "SC-01/tapped",
    "SC-01/write-failed", "SC-01/offline", "SC-01/error", "SC-01/planting",
    "SC-01/in-bloom",
    "SC-02/default", "SC-02/write-failed",
    "SC-03/default", "SC-03/setup", "SC-03/passphrase-weak",
    "SC-03/setup-error", "SC-03/recovery", "SC-03/recovery-failed",
    "SC-03/rotating", "SC-03/link-rotated", "SC-03/export-info",
    "SC-04/loading", "SC-04/populated", "SC-04/empty", "SC-04/install-prompt",
    "SC-04/push-denied", "SC-04/invalid-token", "SC-04/error",
    "SC-05/default", "SC-05/paint",
    "SC-06/empty", "SC-06/default", "SC-06/picked", "SC-06/made",
    "SC-07/default",
    "SC-08/default", "SC-08/bouquet-ready",
    "SC-09/default", "SC-09/confirm", "SC-09/sent",
    "SC-10/default",
]
if len(FRD_STATES) != 40:
    raise SystemExit(
        "BUILD FAILED — the FRD state list must have 40 entries, found %d"
        % len(FRD_STATES)
    )

spec_body = sections[7]["body"]

# Each FRD state must be *specified*, not merely mentioned. A state is
# specified when it appears as a row of a state table — a line that begins
# with `| `SC-##/<state>` |` — inside §7. Mentioning a state in prose is not
# a specification of it, and the build must be able to tell the difference.
_spec_rows = set(re.findall(r"^\|\s*`(SC-\d{2}/[a-z-]+)`\s*\|", spec_body, re.M))
missing_states = [s for s in FRD_STATES if s not in _spec_rows]
if missing_states:
    raise SystemExit(
        "BUILD FAILED — FRD screen state(s) not specified in §7 as a state-table "
        "row: %s" % ", ".join(missing_states)
    )

# 3c. No invented screen states.
mentioned_states = set(re.findall(r"SC-\d{2}/[a-z-]+", raw))
invented = sorted(mentioned_states - set(FRD_STATES))
if invented:
    raise SystemExit(
        "BUILD FAILED — the source mentions screen state(s) the FRD does not "
        "define: %s" % ", ".join(invented)
    )

# 3d. Every FRD screen must appear in §7.
missing_screens = [s for s in FRD_SCREENS if s not in spec_body]
if missing_screens:
    raise SystemExit(
        "BUILD FAILED — FRD screen(s) not specified in §7: %s"
        % ", ".join(missing_screens)
    )

# 3e. Component inventory.
comp_body = sections[6]["body"]
comp_heads = re.findall(r"^###\s+\d+\.\d+\s+`([^`]+)`\s*$", comp_body, re.M)
if len(comp_heads) < 20:
    raise SystemExit(
        "BUILD FAILED — expected at least 20 component specs in §6, found %d"
        % len(comp_heads)
    )

comp_names = []
comp_blocks = re.split(r"^###\s+\d+\.\d+\s+", comp_body, flags=re.M)[1:]
for blk in comp_blocks:
    head = blk.split("\n", 1)[0]
    m = re.match(r"`([^`]+)`", head)
    if not m:
        raise SystemExit(
            "BUILD FAILED — a component heading in §6 has no backticked name: %r"
            % head[:70]
        )
    name = m.group(1)
    comp_names.append(name)
    if "**Purpose.**" not in blk:
        raise SystemExit(
            "BUILD FAILED — component %s has no '**Purpose.**' line" % name
        )
    if "**Used by.**" not in blk:
        raise SystemExit(
            "BUILD FAILED — component %s has no '**Used by.**' line" % name
        )
    if "**States" not in blk and "**Variants" not in blk:
        raise SystemExit(
            "BUILD FAILED — component %s declares neither Variants nor States"
            % name
        )
    if len(blk) < 600:
        raise SystemExit(
            "BUILD FAILED — component %s has a suspiciously short spec (%d chars)"
            % (name, len(blk))
        )

if len(comp_names) != len(set(comp_names)):
    raise SystemExit("BUILD FAILED — duplicate component names in §6")

# 3f. No orphan components.
for c in comp_names:
    outside = re.sub(
        r"^###\s+\d+\.\d+\s+`%s`\s*$" % re.escape(c), "", raw, flags=re.M
    )
    n_named = len(re.findall(r"`%s`" % re.escape(c), outside))
    n_xref = len(re.findall(r"%s\s*\(§6\.\d+\)" % re.escape(c), outside))
    if n_named + n_xref < 1:
        raise SystemExit(
            "BUILD FAILED — component %s is defined but never referenced "
            "outside its own section" % c
        )

# 3g. Token parity: every --color-* token named in the prose must exist in the
# CSS file, and the CSS file must not declare colour tokens the prose never
# mentions.
css_tokens = set(re.findall(r"(--[a-z0-9-]+)\s*:", tok))
prose_tokens = set(re.findall(r"(--[a-z0-9-]+)", raw))

css_colors = {t for t in css_tokens if t.startswith("--color-")}
prose_colors = {t for t in prose_tokens if t.startswith("--color-")}

# The prose uses wildcard forms when it names a *family* rather than a token:
# `--color-grass-*`, `--color-season-<season>-grass`, `--color-<family>-<step>`,
# `--color-band-<band>`.
# Those are not token names and must not be checked against the CSS file.
WILDCARD_FORMS = {
    "--color-", "--color-x", "--color-grass-", "--color-soil-", "--color-wood-",
    "--color-sand-", "--color-clay-", "--color-teal-", "--color-lantern-",
    "--color-dusk-", "--color-season-", "--color-band-",
}
prose_colors -= WILDCARD_FORMS

missing_in_css = sorted(prose_colors - css_colors)
if missing_in_css:
    raise SystemExit(
        "BUILD FAILED — colour token(s) named in the prose but absent from "
        "design-tokens.css: %s" % ", ".join(missing_in_css)
    )

# The semantic set must be exactly the 27 tokens the spec names.
SEMANTIC = [
    "surface-page", "surface-raised", "surface-sunken",
    "border-subtle", "border-default", "border-strong",
    "text-primary", "text-secondary", "text-tertiary", "text-inverse",
    "brand", "brand-hover", "brand-subtle", "brand-text", "brand-border",
    "field-grass", "field-soil", "field-wood", "field-sand", "field-clay",
    "mark-present", "mark-absent",
    "in-flower", "dormant",
    "alert", "alert-subtle", "quiet",
]
if len(SEMANTIC) != 27:
    raise SystemExit(
        "BUILD FAILED — the semantic token list must have 27 entries, found %d"
        % len(SEMANTIC)
    )
for s in SEMANTIC:
    if "--color-" + s not in css_colors:
        raise SystemExit(
            "BUILD FAILED — the semantic token --color-%s is missing from "
            "design-tokens.css" % s
        )
# The prose must state the same count as the file. A stale count is how a
# document starts lying about itself.
_stated_count = re.findall(
    r"\b(\d+)\s+semantic\s+tokens\b", sections[3]["body"]
) + re.findall(
    r"\*\*(\d+)\s+tokens\*\*", sections[3]["body"]
)
if not _stated_count:
    raise SystemExit(
        "BUILD FAILED — §3 does not state the number of semantic tokens."
    )
for c in _stated_count:
    if int(c) != len(SEMANTIC):
        raise SystemExit(
            "BUILD FAILED — §3 states %s semantic tokens, but the token file "
            "and the build both carry %d." % (c, len(SEMANTIC))
        )

# The eight primitive families and their step counts.
FAMILIES = {
    "grass": 11, "soil": 11, "wood": 11, "sand": 11,
    "clay": 11, "teal": 11, "lantern": 11, "dusk": 11,
}
for fam, count in FAMILIES.items():
    got = len([
        t for t in css_colors
        if re.match(r"--color-%s-\d+$" % fam, t)
    ])
    if got != count:
        raise SystemExit(
            "BUILD FAILED — the %s family has %d steps in the CSS file, "
            "expected %d" % (fam, got, count)
        )

# The twenty season tokens: four seasons, five field families each.
SEASON_FAMILIES = ["grass", "soil", "wood", "sand", "clay"]
season_tokens = {
    t for t in css_colors if re.match(r"--color-season-[a-z]+-[a-z]+$", t)
}
if len(season_tokens) != 20:
    raise SystemExit(
        "BUILD FAILED — expected 20 season tokens in the CSS file, found %d"
        % len(season_tokens)
    )
for season in ("spring", "summer", "autumn", "winter"):
    for fam in SEASON_FAMILIES:
        name = "--color-season-%s-%s" % (season, fam)
        if name not in season_tokens:
            raise SystemExit(
                "BUILD FAILED — the season token %s is missing from "
                "design-tokens.css" % name
            )

# 3h. The generator and the CSS file must agree on every colour.
gen = subprocess.run(
    ["python3", str(GEN), "--check"], capture_output=True, text=True
)
if gen.returncode != 0:
    raise SystemExit(
        "BUILD FAILED — design-tokens.css disagrees with the palette "
        "generator:\n" + (gen.stdout or "") + (gen.stderr or "")
    )

# 3i. NFR-009: no pure black, no pure white, no pure red, anywhere.
FORBIDDEN_COLOURS = {"#000000", "#ffffff", "#ff0000"}
for bad in FORBIDDEN_COLOURS:
    hits = re.findall(
        r"#[0-9a-fA-F]{6}\b", tok
    )
    for h in hits:
        if h.lower() == bad:
            raise SystemExit(
                "BUILD FAILED — design-tokens.css contains the forbidden "
                "colour %s (NFR-009)" % bad
            )
# Also catch the 3-digit and rgba forms.
for bad in ("#000", "#fff", "rgb(0, 0, 0)", "rgb(255, 255, 255)"):
    if bad in tok.lower():
        raise SystemExit(
            "BUILD FAILED — design-tokens.css contains %r, which NFR-009 "
            "forbids" % bad
        )

# 3j. Contrast verification. The spec's measured contrast table must be
# internally consistent: every pair the spec claims must actually pass,
# computed with the WCAG 2.x relative-luminance formula, in BOTH themes.
def _srgb_to_lin(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def luminance(hex_color):
    h = hex_color.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return (
        0.2126 * _srgb_to_lin(r)
        + 0.7152 * _srgb_to_lin(g)
        + 0.0722 * _srgb_to_lin(b)
    )


def contrast(a, b):
    la, lb = luminance(a), luminance(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


def _block(selector):
    """Return the body of the first CSS block whose selector matches."""
    m = re.search(re.escape(selector) + r"\s*\{", tok)
    if not m:
        return ""
    i = m.end()
    depth = 1
    while i < len(tok) and depth:
        if tok[i] == "{":
            depth += 1
        elif tok[i] == "}":
            depth -= 1
        i += 1
    return tok[m.end():i - 1]


def css_value(token, dark=False):
    """Resolve a semantic token's value from the CSS file.

    The token file bridges the semantic token to a plain custom property
    (--color-brand -> var(--c-brand)), and the per-theme plain properties live
    in @layer base under :root and [data-theme="dark"].
    """
    name = token[len("--color-"):]
    plain = "--c-" + name
    blk = _block('[data-theme="dark"]') if dark else ""
    if not blk:
        blk = _block('[data-theme="light"]')
    if not blk:
        blk = _block(":root")
    m = re.search(re.escape(plain) + r":\s*(#[0-9a-fA-F]{6})\s*;", blk)
    if m:
        return m.group(1)
    blk = _block('[data-theme="light"]') or _block(":root")
    m = re.search(re.escape(plain) + r":\s*(#[0-9a-fA-F]{6})\s*;", blk)
    if m:
        return m.group(1)
    m = re.search(re.escape(token) + r":\s*(#[0-9a-fA-F]{6})\s*;", tok)
    return m.group(1) if m else None


CONTRAST_ROWS = [
    ("--color-text-primary", "--color-surface-page", 4.5),
    ("--color-text-primary", "--color-surface-raised", 4.5),
    ("--color-text-primary", "--color-surface-sunken", 4.5),
    ("--color-text-secondary", "--color-surface-page", 4.5),
    ("--color-text-secondary", "--color-surface-raised", 4.5),
    ("--color-text-tertiary", "--color-surface-raised", 4.5),
    ("--color-text-inverse", "--color-brand", 4.5),
    ("--color-brand-text", "--color-surface-raised", 4.5),
    ("--color-brand-text", "--color-surface-page", 4.5),
    ("--color-alert", "--color-surface-page", 4.5),
    ("--color-alert", "--color-surface-raised", 4.5),
    ("--color-quiet", "--color-surface-page", 4.5),
    ("--color-quiet", "--color-surface-raised", 4.5),
    ("--color-brand", "--color-surface-page", 3.0),
    ("--color-brand", "--color-surface-raised", 3.0),
    ("--color-brand-border", "--color-surface-page", 3.0),
    ("--color-border-default", "--color-surface-sunken", 3.0),
    ("--color-border-strong", "--color-surface-raised", 3.0),
    ("--color-mark-present", "--color-surface-raised", 3.0),
    ("--color-mark-present", "--color-surface-page", 3.0),
    ("--color-mark-absent", "--color-surface-raised", 3.0),
    ("--color-mark-absent", "--color-surface-page", 3.0),
    ("--color-in-flower", "--color-surface-sunken", 3.0),
    ("--color-dormant", "--color-surface-sunken", 3.0),
    ("--color-field-grass", "--color-surface-sunken", 3.0),
    ("--color-field-clay", "--color-surface-sunken", 3.0),
    ("--color-field-soil", "--color-surface-page", 3.0),
    ("--color-field-sand", "--color-surface-page", 3.0),
    ("--color-field-wood", "--color-surface-page", 3.0),
]

for fg, bg, need in CONTRAST_ROWS:
    for dark in (False, True):
        f = css_value(fg, dark)
        b = css_value(bg, dark)
        if not f or not b:
            raise SystemExit(
                "BUILD FAILED — cannot resolve %s / %s in the %s theme"
                % (fg, bg, "dark" if dark else "light")
            )
        ratio = contrast(f, b)
        if ratio < need:
            raise SystemExit(
                "BUILD FAILED — %s on %s is %.2f:1 in the %s theme; "
                "NFR-008 requires %.1f:1"
                % (fg, bg, ratio, "dark" if dark else "light", need)
            )

# 3k. The contrast values stated in §3.6 must match the computed values.
_contrast_prose = sections[3]["body"]
_stated = re.findall(
    r"\|\s*`(--color-[a-z0-9-]+)`\s+on\s+`(--color-[a-z0-9-]+)`[^|]*\|"
    r"\s*([\d.]+)\s*:\s*1\s*\|\s*([\d.]+)\s*:\s*1\s*\|",
    _contrast_prose,
)
if len(_stated) < 20:
    raise SystemExit(
        "BUILD FAILED — could not parse the contrast table in §3.6 "
        "(%d rows found, 20 needed)" % len(_stated)
    )
for fg, bg, light_s, dark_s in _stated:
    for dark, stated in ((False, light_s), (True, dark_s)):
        actual = contrast(css_value(fg, dark), css_value(bg, dark))
        if abs(actual - float(stated)) > 0.05:
            raise SystemExit(
                "BUILD FAILED — §3.6 states %s on %s is %.2f:1 in the %s "
                "theme, but the token file computes %.2f:1. Update the table."
                % (fg, bg, float(stated), "dark" if dark else "light", actual)
            )

# 3l. Motion rules. Every interaction in §8 must name a duration, an easing
# and a reduced-motion fallback.
motion_body = sections[8]["body"]
# The motion table is §8.2's. It is scoped explicitly, because §8.6 carries a
# three-column audio table that is not a motion table and must not be read as
# one.
_motion_tbl = ""
for blk in re.split(r"^###\s+", motion_body, flags=re.M):
    if blk.startswith("8.2"):
        _motion_tbl = blk
        break
if not _motion_tbl:
    raise SystemExit(
        "BUILD FAILED — §8 has no §8.2 motion table. Every interaction needs "
        "a duration, an easing and a reduced-motion fallback."
    )

motion_rows = re.findall(r"^\|(.+)\|$", _motion_tbl, re.M)
motion_rules = 0
for row in motion_rows:
    cells = split_row(row)
    name = cells[0] if cells else ""
    if name in ("Interaction", "---") or set(name) <= set("-: "):
        continue
    if "reduced-motion" in name.lower() or "forbidden" in name.lower():
        continue
    # A motion rule is a row with the five columns: interaction, property,
    # duration, easing, reduced-motion fallback. A row with FEWER columns is
    # a malformed rule, not a rule to be skipped — a row that lost its
    # fallback cell must fail the build, not be silently ignored.
    if len(cells) < 5:
        raise SystemExit(
            "BUILD FAILED — motion rule %r has %d columns; a rule needs "
            "interaction, property, duration, easing and a reduced-motion "
            "fallback." % (name[:60], len(cells))
        )
    motion_rules += 1
    dur, ease, fallback = cells[1], cells[2], cells[4]
    if not dur.strip() or not ease.strip() or not fallback.strip():
        raise SystemExit(
            "BUILD FAILED — motion rule %r is missing a duration, an easing, "
            "or a reduced-motion fallback" % name[:60]
        )
if motion_rules < 12:
    raise SystemExit(
        "BUILD FAILED — expected at least 12 motion rules in §8, found %d"
        % motion_rules
    )

# 3m. The forbidden-animation list must name at least five forbidden
# animations, each with a reason.
forbidden = re.findall(r"^\d+\.\s+\*\*(.+?)\*\*", sections[8]["body"], re.M)
if len(forbidden) < 5:
    raise SystemExit(
        "BUILD FAILED — §8 must list at least 5 forbidden animations, found %d"
        % len(forbidden)
    )

# 3n. Bibliography. Every [SOURCED n] must have a bibliography entry, and
# every bibliography entry must be cited.
bib_body = sections[14]["body"]
bib_entries = [(int(n), t) for n, t in
               re.findall(r"^(\d+)\.\s+\*\*(.+?)\*\*", bib_body, re.M)]
bib_numbers = {int(n) for n, _ in bib_entries}
if len(bib_entries) < 10:
    raise SystemExit(
        "BUILD FAILED — expected at least 10 bibliography entries, found %d"
        % len(bib_entries)
    )
cited = {int(n) for n in re.findall(r"\[SOURCED (\d+)\]", raw)}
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

for n, title in bib_entries:
    m = re.search(r"^%d\.\s+\*\*.*?\*\*.*$" % n, bib_body, re.M)
    if not m:
        raise SystemExit(
            "BUILD FAILED — bibliography entry %d (%s) could not be located"
            % (n, title[:50])
        )
    line = m.group(0)
    # An internal sibling document is cited by its repository path; an
    # external source must carry a URL.
    if "http" not in line and "<research/" not in line:
        raise SystemExit(
            "BUILD FAILED — bibliography entry %d (%s) has neither a URL nor a "
            "repository path" % (n, title[:50])
        )

# 3o. No placeholder text in the specification sections.
BAD_PATTERNS = [
    (r"\bTODO\b", "TODO"),
    (r"\bTBD\b", "TBD"),
    (r"\bFIXME\b", "FIXME"),
    (r"\bLorem ipsum\b", "lorem ipsum"),
    (r"coming soon", "coming soon"),
    (r"use a modern aesthetic", "vague aesthetic"),
    (r"\bclean and minimal\b", "vague aesthetic"),
    (r"\bshould be implemented\b", "vague requirement"),
    (r"\bplaceholder text\b", "placeholder text"),
]
for pat, label in BAD_PATTERNS:
    hits = re.findall(pat, raw, re.I)
    if hits:
        raise SystemExit(
            "BUILD FAILED — source contains %d instance(s) of %s. Every "
            "section must have real content." % (len(hits), label)
        )

# 3p. Every section must have substantive prose, not only tables.
TABLE_ONLY_SECTIONS = {15}
for sid, title in EXPECTED_SECTIONS:
    num = int(sid[1:])
    body = sections[num]["body"]
    prose = re.sub(r"^\|.*$", "", body, flags=re.M)
    prose = re.sub(r"```.*?```", "", prose, flags=re.S)
    prose = re.sub(r"\s+", " ", prose).strip()
    floor = 120 if num in TABLE_ONLY_SECTIONS else 400
    if len(prose) < floor:
        raise SystemExit(
            "BUILD FAILED — section %d (%s) has too little prose to be a "
            "specification (%d chars, floor %d)" % (num, title, len(prose), floor)
        )

# 3q. The FRD conflicts section must name at least two conflicts and give a
# resolution and a cost for each.
conf_body = sections[12]["body"]
conflicts = re.findall(r"^###\s+(FRD-CONFLICT-\d+)", conf_body, re.M)
if len(conflicts) < 2:
    raise SystemExit(
        "BUILD FAILED — §12 must record at least 2 FRD conflicts, found %d"
        % len(conflicts)
    )
for c in conflicts:
    blk = conf_body[conf_body.find(c):]
    blk = blk[: blk.find("\n### ") if "\n### " in blk else len(blk)]
    if "**Cost of the difference.**" not in blk:
        raise SystemExit(
            "BUILD FAILED — %s does not state the cost of the difference" % c
        )
    if "**The resolution.**" not in blk:
        raise SystemExit(
            "BUILD FAILED — %s does not state a resolution" % c
        )

# 3r. The questions in §13 have been answered, and each answer must still be
# present. The table's fourth column is the decision. A row that loses its
# answer, or whose answer is not one of the options it offers, has lapsed back
# into an open question and must fail the build.
oq_body = sections[13]["body"]
oq_rows = re.findall(r"^\|\s*\*\*Q\d+\*\*\s*\|(.+)$", oq_body, re.M)
if len(oq_rows) < 4:
    raise SystemExit(
        "BUILD FAILED — §13 must list at least 4 questions, found %d"
        % len(oq_rows)
    )
if "**Answered**" not in oq_body:
    raise SystemExit(
        "BUILD FAILED — §13's table has no 'Answered' column; the questions "
        "are decisions and must be recorded as such."
    )
if "all eight defaults have been confirmed" not in oq_body.lower():
    raise SystemExit(
        "BUILD FAILED — §13 does not state that every default is confirmed."
    )
for row in oq_rows:
    # The Q-number cell is consumed by the regex, so the remaining cells are
    # question, options, answer, reasoning.
    cells = split_row(row)
    if len(cells) < 3:
        raise SystemExit(
            "BUILD FAILED — question %r has no answer column: %r"
            % (cells[0][:20] if cells else "?", row[:70])
        )
    answer = cells[2].strip()
    if not answer:
        raise SystemExit(
            "BUILD FAILED — question %r has an empty answer: %r"
            % (cells[0][:20], row[:70])
        )
    # The answer must name the option it chose — "(a)" or "(b)" — so that a
    # free-text answer cannot stand in for a decision between the options the
    # table itself offers.
    if not re.search(r"\([ab]\)", answer):
        raise SystemExit(
            "BUILD FAILED — question %r's answer does not name option (a) or "
            "(b): %r" % (cells[0][:20], answer[:70])
        )

# 3s. Anti-patterns: at least ten, each with a reason.
anti = re.findall(r"^\d+\.\s+\*\*(.+?)\*\*", sections[10]["body"], re.M)
if len(anti) < 10:
    raise SystemExit(
        "BUILD FAILED — §10 must list at least 10 anti-patterns, found %d"
        % len(anti)
    )

# 3t. The token file must declare a dark-mode variant and the reduced-motion
# block with its documented exceptions.
if "@custom-variant dark" not in tok:
    raise SystemExit(
        "BUILD FAILED — design-tokens.css does not declare a dark-mode variant"
    )
if "prefers-reduced-motion" not in tok:
    raise SystemExit(
        "BUILD FAILED — design-tokens.css has no prefers-reduced-motion block"
    )
for exc in ("EXCEPTION 1", "EXCEPTION 2", "EXCEPTION 3"):
    if exc not in tok:
        raise SystemExit(
            "BUILD FAILED — design-tokens.css is missing the %s to the "
            "reduced-motion block" % exc
        )
if '@import "tailwindcss";' not in tok:
    raise SystemExit(
        "BUILD FAILED — design-tokens.css must start with @import \"tailwindcss\";"
    )

# 3u. The token file's STRUCTURE must be the one Tailwind v4 accepts.
_inline_sem = 0
for m in re.finditer(r"@theme inline\s*\{", tok):
    i = m.end()
    depth = 1
    while i < len(tok) and depth:
        if tok[i] == "{":
            depth += 1
        elif tok[i] == "}":
            depth -= 1
        i += 1
    body = tok[m.end():i - 1]
    _inline_sem += len(re.findall(r"--color-[a-z0-9-]+\s*:", body))
if _inline_sem < 27:
    raise SystemExit(
        "BUILD FAILED — the @theme inline block declares only %d semantic "
        "colour tokens; all 27 must be there, or the utilities will be "
        "frozen at the light theme's values." % _inline_sem
    )

for m in re.finditer(r"--color-([a-z0-9-]+)\s*:\s*var\(--c-([a-z0-9-]+)\)", tok):
    if m.group(1) != m.group(2):
        raise SystemExit(
            "BUILD FAILED — the inline bridge for --color-%s points at --c-%s; "
            "the names must match." % (m.group(1), m.group(2))
        )

_light_block = ""
_dark_block = ""
for m in re.finditer(r":root,\s*\[data-theme=\"light\"\]\s*\{", tok):
    i = m.end()
    depth = 1
    while i < len(tok) and depth:
        if tok[i] == "{":
            depth += 1
        elif tok[i] == "}":
            depth -= 1
        i += 1
    _light_block = tok[m.end():i - 1]
for m in re.finditer(r"\[data-theme=\"dark\"\]\s*\{", tok):
    i = m.end()
    depth = 1
    while i < len(tok) and depth:
        if tok[i] == "{":
            depth += 1
        elif tok[i] == "}":
            depth -= 1
        i += 1
    _dark_block = tok[m.end():i - 1]

if not _light_block or not _dark_block:
    raise SystemExit(
        "BUILD FAILED — the token file must declare per-theme values in "
        "@layer base under ':root, [data-theme=\"light\"]' and "
        "'[data-theme=\"dark\"]'."
    )

for name in SEMANTIC:
    plain = "--c-" + name
    if plain not in _light_block:
        raise SystemExit(
            "BUILD FAILED -- %s is not declared in the light theme block"
            % plain
        )
    if plain not in _dark_block:
        raise SystemExit(
            "BUILD FAILED -- %s is not declared in the dark theme block"
            % plain
        )

_lp = set(re.findall(r"(--c-[a-z0-9-]+)\s*:", _light_block))
_dp = set(re.findall(r"(--c-[a-z0-9-]+)\s*:", _dark_block))
if _lp != _dp:
    raise SystemExit(
        "BUILD FAILED — the light and dark theme blocks declare different "
        "properties. Only in light: %s. Only in dark: %s."
        % (sorted(_lp - _dp), sorted(_dp - _lp))
    )

# 3v. NFR-012: no CSS filter, blur or sub-pixel transform on the sprite layer.
_sprite_rule = ""
for m in re.finditer(r"\.garden-sprite\s*\{", tok):
    i = m.end()
    depth = 1
    while i < len(tok) and depth:
        if tok[i] == "{":
            depth += 1
        elif tok[i] == "}":
            depth -= 1
        i += 1
    _sprite_rule = tok[m.end():i - 1]
if not _sprite_rule:
    raise SystemExit(
        "BUILD FAILED — design-tokens.css has no .garden-sprite rule. The "
        "sprite layer's contract must be stated in the token file."
    )
if "image-rendering: pixelated" not in _sprite_rule:
    raise SystemExit(
        "BUILD FAILED — the .garden-sprite rule does not set "
        "image-rendering: pixelated (NFR-012)."
    )
for bad in ("filter:", "blur(", "backdrop-filter"):
    if bad in _sprite_rule and "filter: none" not in _sprite_rule:
        raise SystemExit(
            "BUILD FAILED — the .garden-sprite rule contains %r, which "
            "NFR-012 forbids." % bad
        )

# 3w. The tap-target floor must be stated as a token, and the tile size must
# be an integer-friendly number.
if "--spacing-touch-min: 44px" not in tok:
    raise SystemExit(
        "BUILD FAILED — design-tokens.css must declare "
        "--spacing-touch-min: 44px (NFR-007)."
    )
if "--tile: 32px" not in tok:
    raise SystemExit(
        "BUILD FAILED — design-tokens.css must declare --tile: 32px, the "
        "authoritative tile size."
    )

# 3x. The lighting bands. Four clock bands, each a multiply tint at a fixed
# opacity; the sign text on its plank must clear 4.5:1 in every band. At night
# the planks sit above the tint (lit), so the night check is the plank as
# drawn — and the token file must actually stack them above it.
BANDS = ["morning", "day", "golden", "night"]
_sign_ink = re.search(r"--color-sign-ink:\s*(#[0-9a-fA-F]{6})\s*;", tok)
_sign_plank = re.search(r"--color-sign-plank:\s*(#[0-9a-fA-F]{6})\s*;", tok)
if not _sign_ink or not _sign_plank or "--color-glow:" not in tok:
    raise SystemExit(
        "BUILD FAILED — design-tokens.css must declare --color-sign-ink, "
        "--color-sign-plank and --color-glow (the scene tokens, §3.10)."
    )
BAND_CONTRAST = {}
for band in BANDS:
    mc = re.search(r"--color-band-%s:\s*(#[0-9a-fA-F]{6})\s*;" % band, tok)
    mo = re.search(r"--band-%s-opacity:\s*([0-9.]+)\s*;" % band, tok)
    if not mc or not mo:
        raise SystemExit(
            "BUILD FAILED — the %s band needs --color-band-%s and "
            "--band-%s-opacity in design-tokens.css" % (band, band, band)
        )
    if '[data-band="%s"]' % band not in tok:
        raise SystemExit(
            "BUILD FAILED — design-tokens.css has no [data-band=\"%s\"] rule; "
            "the band would never be applied." % band
        )
    plank = _sign_plank.group(1)
    if band == "night":
        shown = plank
    else:
        a = float(mo.group(1))
        t = [int(mc.group(1)[i:i + 2], 16) for i in (1, 3, 5)]
        pl = [int(plank[i:i + 2], 16) for i in (1, 3, 5)]
        shown = "#%02x%02x%02x" % tuple(
            int(round(pl[k] * ((1 - a) + a * t[k] / 255.0))) for k in range(3)
        )
    ratio = contrast(_sign_ink.group(1), shown)
    BAND_CONTRAST[band] = ratio
    if ratio < 4.5:
        raise SystemExit(
            "BUILD FAILED — sign text on its plank is %.2f:1 in the %s band; "
            "NFR-008 requires 4.5:1" % (ratio, band)
        )


def _rules():
    """Every innermost (selector list, declarations) pair, comments removed."""
    css = re.sub(r"/\*.*?\*/", "", tok, flags=re.S)
    for m in re.finditer(r"([^{};]+)\{([^{}]*)\}", css):
        decls = dict(
            (k.strip(), v.strip()) for k, v in
            (d.split(":", 1) for d in m.group(2).split(";") if ":" in d))
        yield [s.strip() for s in m.group(1).split(",")], decls


def _decls(selector):
    """The merged declarations of every rule with exactly this selector."""
    out = {}
    for sels, decls in _rules():
        if selector in sels:
            out.update(decls)
    return out


def _z(selector):
    v = _decls(selector).get("z-index", "auto")
    m = re.fullmatch(r"var\((--z-[a-z]+)\)", v)
    if m:
        m2 = re.search(re.escape(m.group(1)) + r":\s*(\d+)\s*;", tok)
        v = m2.group(1) if m2 else "auto"
    return None if v == "auto" else int(v)


def _touching(cls):
    """Every (selector, declarations) whose subject carries the class or one of
    its --modifiers, in any state, band or media query."""
    pat = re.compile(re.escape(cls) + r"(?:--[\w-]+)?(?![\w-])")
    for sels, decls in _rules():
        for sel in sels:
            subject = re.split(r"[\s>+~]+", sel.strip())[-1]
            if pat.search(subject):
                yield sel, decls


# The night row above takes the plank untinted. That is only true if the plank
# can rise above the tint: raised, positioned, and with no ancestor between it
# and the canvas that forms a stacking context and traps it. This reads the
# token file's own rules; the rendered page is checked by hand
# (docs/ENGINEERING.md §6.4).
_CONTEXT = {"isolation": "auto", "z-index": "auto", "opacity": "1",
            "transform": "none", "translate": "none", "scale": "none",
            "rotate": "none", "filter": "none", "backdrop-filter": "none",
            "perspective": "none", "mix-blend-mode": "normal",
            "will-change": "auto", "contain": "none", "clip-path": "none",
            "mask": "none", "mask-image": "none", "container": "none",
            "container-type": "normal", "animation": "none"}
for cls in (".yard", ".yard__plots", ".yard__house", ".yard__porch",
            ".plot-slot", ".plot__info"):
    for sel, decls in _touching(cls):
        if ":focus-visible" in sel:
            continue          # a focused control is meant to rise, whole
        bad = [p for p, ok in _CONTEXT.items() if decls.get(p, ok) != ok]
        if decls.get("position") in ("fixed", "sticky"):
            bad.append("position")
        if bad:
            raise SystemExit(
                "BUILD FAILED — %s declares %s, which makes a stacking context "
                "and traps the planks, sign or note under the night tint "
                "(NFR-008)" % (sel, bad[0])
            )
if _decls(".garden-canvas").get("isolation") != "isolate":
    raise SystemExit(
        "BUILD FAILED — .garden-canvas must isolate: it is the yard's one "
        "stacking context (§6.27)."
    )
_layers = [_z(sel) for cls in (".yard__tint", ".yard__glow")
           for sel, decls in _touching(cls) if "z-index" in decls]
for cls in (".plot__plank", ".season-sign", ".collection-note"):
    raised = _z('[data-band="night"] ' + cls)
    if raised is None or not _layers or None in _layers or raised <= max(_layers):
        raise SystemExit(
            "BUILD FAILED — at night %s must stack above the tint and glow "
            "layers, or the night contrast check lies." % cls
        )
    if _decls(cls).get("position") not in ("absolute", "relative"):
        raise SystemExit(
            "BUILD FAILED — %s has no position, so its z-index does nothing."
            % cls
        )

# The contrast above is computed from tokens, so the rules must use them.
for cls, ink, paper in (
        (".plot__plank", "sign-ink", "sign-plank"),
        (".season-sign", "sign-ink", "sign-plank"),
        (".collection-note", "sign-ink", "sand-50")):
    for prop, want in (("color", ink), ("background-color", paper)):
        got = [d[prop] for _s, d in _touching(cls) if prop in d]
        if not got or set(got) != {"var(--color-%s)" % want}:
            raise SystemExit(
                "BUILD FAILED — %s must set %s to --color-%s, the pair whose "
                "contrast is checked (§3.10)" % (cls, prop, want)
            )
for band in BANDS:
    d = _decls('[data-band="%s"]' % band)
    if (d.get("--yard-band-color") != "var(--color-band-%s)" % band
            or d.get("--yard-band-opacity") != "var(--band-%s-opacity)" % band):
        raise SystemExit(
            "BUILD FAILED — the %s band does not draw its own tint tokens" % band
        )

# The pending dot sits on the plank, which is the same wood in both themes.
_dot = re.fullmatch(r"var\((--color-[\w-]+)\)", _decls(
    ".plot--pending + .plot__info .plot__pending").get("background-color", ""))
_dot = _dot and re.search(re.escape(_dot.group(1)) + r":\s*(#[0-9a-fA-F]{6})\s*;", tok)
_breathe = re.search(r"@keyframes breathe\s*\{((?:[^{}]*\{[^{}]*\})*)", tok)
_faint = [float(v) for v in re.findall(
    r"opacity:\s*([\d.]+)", _breathe.group(1) if _breathe else "")]
if not _dot or not _faint:
    raise SystemExit("BUILD FAILED — the pending dot needs a fixed colour and the "
                     "breathe keyframes (§6.4).")
# At its faintest the plank shows through the dot.
_seen = "#" + "".join(
    "%02x" % round(min(_faint) * int(_dot.group(1)[i:i + 2], 16)
                   + (1 - min(_faint)) * int(_sign_plank.group(1)[i:i + 2], 16))
    for i in (1, 3, 5))
if contrast(_seen, _sign_plank.group(1)) < 3.0:
    raise SystemExit("BUILD FAILED — the pending dot falls to %.2f:1 on the plank "
                     "as it breathes; it needs 3:1 (§6.4, §9.1)."
                     % contrast(_seen, _sign_plank.group(1)))
if _decls(".figure").get("pointer-events") != "none":
    raise SystemExit("BUILD FAILED — .figure must let taps through, or her figure "
                     "blocks the end of a long plank (§6.9).")

# The yard's focus ring (§9.1). For any ground colour, the better of the two
# bands is at least the square root of the contrast between them. A control's
# own later or more specific rule must not replace either band.
_RINGED = (".plot", ".plot__info", ".yard__door", ".collection-note")
_order = [(sel, decls) for sels, decls in _rules() for sel in sels]
for cls in _RINGED:
    ring = cls + ":focus-visible"
    d = _decls(ring)
    if ("var(--color-sand-50)" not in d.get("outline", "")
            or "var(--color-wood-950)" not in d.get("box-shadow", "")
            or _z(ring) is None or _z(ring) <= max(_layers)
            or _decls(cls).get("position") not in ("absolute", "relative")):
        raise SystemExit("BUILD FAILED — %s needs the yard's focus ring: sand-50 "
                         "and wood-950, above the tint (§9.1)." % cls)
    at = max(i for i, (sel, _d) in enumerate(_order) if sel == ring)
    pat = re.compile(re.escape(cls) + r"(?:--[\w-]+)?(?![\w-])")
    for i, (sel, decls) in enumerate(_order):
        subject = re.split(r"[\s>+~]+", sel)[-1]
        if sel in [c + ":focus-visible" for c in _RINGED]:
            continue
        mine = pat.search(subject)
        # A bare `button:focus-visible` or `:focus` also lands on the control.
        generic = ":focus" in subject and "." not in subject
        bands = any(k.startswith("outline") or k == "box-shadow" for k in decls)
        sinks = mine and decls.get("z-index", "var(--z-raised)") != "var(--z-raised)"
        if sinks or (bands and ((mine and (i > at or sel != cls))
                                or (generic and i > at))):
            raise SystemExit("BUILD FAILED — %s replaces part of the focus ring "
                             "on %s (§9.1)." % (sel, cls))
if _z(".plot:focus-visible + .plot__info") != _z(".plot:focus-visible"):
    raise SystemExit("BUILD FAILED — a focused plot must raise its plank's button "
                     "too, or a tap on the plank records the habit (§6.9).")
_ring_worst = contrast(*(
    re.search(re.escape(t) + r":\s*(#[0-9a-fA-F]{6})\s*;", tok).group(1)
    for t in ("--color-sand-50", "--color-wood-950"))) ** 0.5
if _ring_worst < 4.0:
    raise SystemExit("BUILD FAILED — the focus ring's two bands guarantee only "
                     "%.2f:1; §9.1 states 4:1" % _ring_worst)

# The plank's button (§6.9). It wraps the plank, so it is as wide as the name;
# the 44 px floor is in the rule itself. What the scales can still break is the
# plot's own tap area above it.
_info = _decls(".plot__info")
_want = {"--hit": "max(var(--spacing-touch-min), calc(9 * var(--px)))",
         "width": "fit-content", "min-width": "var(--spacing-touch-min)",
         "min-height": "var(--hit)", "position": "absolute",
         "padding": "calc((var(--hit) - 9 * var(--px)) / 2) 0"}
_top = re.fullmatch(r"calc\(([\d.]+) \* var\(--px\) - var\(--hit\) / 2\)",
                    _info.get("top", ""))
if (not _top or any(_info.get(k) != v for k, v in _want.items())
        or any(k in d for _s, d in _touching(".plot__info")
               for k in ("pointer-events", "max-width", "max-height", "height"))
        or _decls(".plot__plank").get("position") != "relative"):
    raise SystemExit("BUILD FAILED — .plot__info must wrap the plank and state its "
                     "hit area with the 44 px floor (§6.9, NFR-007).")
_ART = re.compile(r"calc\((\d+) \* var\(--px\)\)")
_widths = [_ART.fullmatch(d[k]) for _s, d in _touching(".plot")
           for k in ("width", "max-width") if k in d]
_row = _ART.fullmatch(_decls(".garden-canvas").get("--row-step", ""))
if not _widths or not all(_widths) or not _row:
    raise SystemExit("BUILD FAILED — .plot must state its width, and .garden-canvas "
                     "its --row-step, in art pixels (§6.1, §6.2).")
_plot_w = min(int(m.group(1)) for m in _widths)
for scale in (2, 3, 4):
    hit = max(44.0, 9.0 * scale)
    left = float(_top.group(1)) * scale - hit / 2
    # Two lines of text and the board's borders, inside the button's padding.
    two_lines = 2 * max(11, 4 * scale) + 4 * scale
    end = left + max(hit, two_lines + hit - 9 * scale)
    if end > int(_row.group(1)) * scale:
        raise SystemExit(
            "BUILD FAILED — at %d× a two-line plank's button ends %.1f px down, "
            "past the next row at %d px (§6.1)"
            % (scale, end, int(_row.group(1)) * scale)
        )
    if left < 44 or _plot_w * scale < 44:
        raise SystemExit(
            "BUILD FAILED — at %d× the plot keeps %d × %.0f px to tap; "
            "NFR-007 needs 44 × 44" % (scale, _plot_w * scale, left)
        )
_band_prose = re.findall(
    r"\|\s*`(morning|day|golden|night)`[^\n]*?\|\s*([\d.]+)\s*:\s*1\s*\|\s*$",
    sections[3]["body"], re.M)
if len(_band_prose) != 4:
    raise SystemExit(
        "BUILD FAILED — §3.10 must state the sign contrast for all four bands "
        "(found %d rows)" % len(_band_prose)
    )
for band, stated in _band_prose:
    if abs(BAND_CONTRAST[band] - float(stated)) > 0.05:
        raise SystemExit(
            "BUILD FAILED — §3.10 states sign contrast %s:1 in the %s band, the "
            "token file computes %.2f:1" % (stated, band, BAND_CONTRAST[band])
        )

# 3y. The sprite manifest. §11.2's table counts must sum to the stated total,
# and §11.6 must state the projected budget the hero card quotes.
_s11 = sections[11]["body"]
_m112 = ""
_m116 = ""
for blk in re.split(r"^###\s+", _s11, flags=re.M):
    if blk.startswith("11.2"):
        _m112 = blk
    if blk.startswith("11.6"):
        _m116 = blk
_counts = []
for row in re.findall(r"^\|(.+)\|$", _m112, re.M):
    cells = split_row(row)
    if len(cells) >= 2 and re.fullmatch(r"\d+", cells[1].strip()):
        _counts.append(int(cells[1]))
_tot = re.search(r"\*\*Total: (\d+) sprite sheets\*\*", _m112)
if not _counts or not _tot:
    raise SystemExit(
        "BUILD FAILED — §11.2 needs a manifest table with a Count column and a "
        "'**Total: N sprite sheets**' line."
    )
N_SHEETS = int(_tot.group(1))
if sum(_counts) != N_SHEETS:
    raise SystemExit(
        "BUILD FAILED — §11.2's manifest rows sum to %d sheets but the text "
        "states %d." % (sum(_counts), N_SHEETS)
    )
_bud = re.search(r"\*\*Projected total: (\d+) KB\*\*", _m116)
if not _bud:
    raise SystemExit(
        "BUILD FAILED — §11.6 must state '**Projected total: N KB**'."
    )
BUDGET_KB = int(_bud.group(1))
if BUDGET_KB > 2048:
    raise SystemExit(
        "BUILD FAILED — §11.6 projects %d KB, over NFR-006's 2 MB ceiling."
        % BUDGET_KB
    )

# ─────────────────────────────────────────────────────────────────────────────
# 4. The NFR-010 copy gate, and the NFR-011 habit-name gate
#
# These are the two gates that are checkable against the DOCUMENT rather than
# against code that does not exist yet. §7.5's copy table is the artefact.
# ─────────────────────────────────────────────────────────────────────────────

# The FRD's NFR-010 regex, transcribed.
NFR_010_RE = re.compile(
    r"\b(behind|missed|failed|streak|owe|sorry|oops)\b"
    r"|only\s+\d+\s+of"
    r"|you\s+failed",
    re.I,
)

# The copy table lives in §7.5. It is a table whose rows are
# `| Surface | String | Screen |`.
_copy_tbl = None
for blk in re.split(r"^###\s+", sections[7]["body"], flags=re.M):
    if blk.startswith("7.5"):
        _copy_tbl = blk
        break
if _copy_tbl is None:
    raise SystemExit(
        "BUILD FAILED — §7 has no §7.5 copy table. The NFR-010 gate is "
        "checked against that table."
    )

copy_rows = []
for line in _copy_tbl.split("\n"):
    if not line.strip().startswith("|"):
        continue
    if re.match(r"^\s*\|[\s:|-]+\|", line):
        continue
    cells = split_row(line)
    if len(cells) < 3:
        continue
    if cells[0] in ("Surface", "---"):
        continue
    copy_rows.append(cells)

if len(copy_rows) < 30:
    raise SystemExit(
        "BUILD FAILED — the §7.5 copy table must list at least 30 "
        "user-visible strings, found %d" % len(copy_rows)
    )

nfr010_failures = []
for surface, string, screen in copy_rows:
    # The string cell may hold several strings separated by ' · '.
    for piece in re.split(r"\s*·\s*", string):
        piece = piece.strip()
        if not piece:
            continue
        m = NFR_010_RE.search(piece)
        if m:
            nfr010_failures.append((piece, m.group(0)))
if nfr010_failures:
    raise SystemExit(
        "BUILD FAILED — %d user-visible string(s) match FRD's NFR-010 "
        "regex: %s"
        % (
            len(nfr010_failures),
            "; ".join("%r (%s)" % (p, g) for p, g in nfr010_failures),
        )
    )

# NFR-011: the twelve habit display names and ids must not appear in any
# string that is marked as reachable with a viewer token. The copy table's
# Screen column names the screen; the SC-04 rows are the viewer-reachable
# ones.
HABIT_NAMES = [
    "read", "exercise", "hydrate", "cook", "house task", "house", "paint",
    "tidy up", "cook something new", "call a friend",
    "music practice", "stretch", "journal",
]
HABIT_IDS = [
    "core.read", "core.exercise", "core.hydrate", "core.cook", "core.house",
    "core.paint", "bonus.tidy", "bonus.cook", "bonus.friend", "bonus.music",
    "bonus.stretch", "bonus.journal",
]

sc04_strings = []
for surface, string, screen in copy_rows:
    if "SC-04" in screen:
        sc04_strings.append(string)

if len(sc04_strings) < 5:
    raise SystemExit(
        "BUILD FAILED — the §7.5 copy table must contain SC-04 rows to "
        "check against NFR-011, found %d" % len(sc04_strings)
    )

for piece in sc04_strings:
    low = piece.lower()
    for habit in HABIT_NAMES:
        if re.search(r"\b%s\b" % re.escape(habit), low):
            raise SystemExit(
                "BUILD FAILED — the SC-04 string %r names a habit (%r), which "
                "NFR-011 forbids." % (piece, habit)
            )
    for hid in HABIT_IDS:
        if hid in low:
            raise SystemExit(
                "BUILD FAILED — the SC-04 string %r contains the habit id "
                "%r, which NFR-011 forbids." % (piece, hid)
            )

# 3x. The partner's garden must carry no window, no count and no number at
# all. FRD FR-085 forbids "any numeric count".
for surface, string, screen in copy_rows:
    if "SC-04" not in screen:
        continue
    if re.search(r"\b\d+\b", string):
        raise SystemExit(
            "BUILD FAILED — the SC-04 string %r contains a number. FRD "
            "FR-085 forbids any numeric count on the partner's surface."
            % string
        )

# 3y. The forbidden copy words must not appear in the §7 copy table at all —
# not even as an example of what not to say.
_copy_all = " ".join(r[1] for r in copy_rows)
for word in ("behind", "missed", "failed", "streak", "owe", "sorry", "oops"):
    if re.search(r"\b%s\b" % word, _copy_all, re.I):
        raise SystemExit(
            "BUILD FAILED — the word %r appears in the §7.5 copy table. "
            "NFR-010's regex would match it if it shipped." % word
        )

# 3z. Every line he speaks has eight words or fewer (FRD R-25, FR-121). The
# copy table marks his lines by a Surface cell that starts "His line".
his_lines = 0
for surface, string, screen in copy_rows:
    if not surface.startswith("His line"):
        continue
    for piece in re.split(r"\s*·\s*", string):
        piece = piece.strip().strip("`")
        if not piece:
            continue
        his_lines += 1
        if len(piece.split()) > 8:
            raise SystemExit(
                "BUILD FAILED — his line %r has %d words. FRD R-25 allows "
                "eight." % (piece, len(piece.split()))
            )
if his_lines < 40:
    raise SystemExit(
        "BUILD FAILED — the §7.5 copy table must list his lines (rows whose "
        "Surface starts 'His line'), found %d" % his_lines
    )


# ─────────────────────────────────────────────────────────────────────────────
# 5. Derived counts

# ─────────────────────────────────────────────────────────────────────────────
n_components = len(comp_names)
n_screens = len(FRD_SCREENS)
n_states = len(FRD_STATES)
n_motion = motion_rules
n_conflicts = len(conflicts)
n_questions = len(oq_rows)
n_anti = len(anti)
n_citations = len(bib_numbers)
n_copy_strings = len(copy_rows)

NS = {
    "color": r"--color-[a-z0-9-]+",
    "font": r"--font-[a-z0-9-]+",
    "text": r"--text-[a-z0-9-]+",
    "weight": r"--font-weight-[a-z0-9-]+",
    "tracking": r"--tracking-[a-z0-9-]+",
    "leading": r"--leading-[a-z0-9-]+",
    "spacing": r"--spacing-[a-z0-9-]+",
    "radius": r"--radius-[a-z0-9-]+",
    "shadow": r"--shadow-[a-z0-9-]+",
    "ease": r"--ease-[a-z0-9-]+",
    "duration": r"--duration-[a-z0-9-]+",
    "animate": r"--animate-[a-z0-9-]+",
    "z": r"--z-[a-z0-9-]+",
    "breakpoint": r"--breakpoint-[a-z0-9-]+",
    "container": r"--container-[a-z0-9-]+",
}
token_counts = {}
for k, pat in NS.items():
    token_counts[k] = len(set(re.findall(r"(%s)\s*:" % pat, tok)))
total_tokens = sum(token_counts.values())

n_prim = len([t for t in css_colors if re.match(
    r"--color-(grass|soil|wood|sand|clay|teal|lantern|dusk)-\d+$", t)])
n_sem = len([t for t in css_colors if t.replace("--color-", "") in SEMANTIC])
n_season = len(season_tokens)

ACCENT_HEX = css_value("--color-brand", True).upper()


# ─────────────────────────────────────────────────────────────────────────────
# 6. CSS — the report's own visual system
# ─────────────────────────────────────────────────────────────────────────────
CSS = r"""
/* ═══════════ Design tokens ═══════════ */
:root{
  --bg:#141713; --bg-2:#1b1f1a; --panel:#232821; --panel-2:#2b3129; --panel-3:#343b31;
  --line:#3d463a; --line-soft:#2f372e;
  --t1:#e9ece3; --t2:#c3c8bb; --t3:#929a8b; --t4:#6d7566;
  --accent:#8fc793; --ok:#8fc793; --warn:#d68a80; --bad:#d68a80; --purple:#9fb2c4;
  --accent-dim:rgba(143,199,147,.14); --ok-dim:rgba(143,199,147,.14);
  --warn-dim:rgba(214,138,128,.13); --bad-dim:rgba(214,138,128,.13); --purple-dim:rgba(159,178,196,.13);
  --fs-micro:.6875rem; --fs-xs:.75rem; --fs-sm:.8125rem; --fs-base:.9375rem;
  --fs-md:1.0625rem; --fs-lg:1.3125rem; --fs-xl:1.625rem; --fs-2xl:2.125rem;
  --sp-1:4px; --sp-2:8px; --sp-3:12px; --sp-4:16px; --sp-5:24px; --sp-6:32px; --sp-7:48px; --sp-8:64px;
  --nav-w:292px; --radius:10px; --radius-sm:6px;
  --mono:ui-monospace,SFMono-Regular,"SF Mono",Menlo,Consolas,monospace;
  --sans:-apple-system,BlinkMacSystemFont,"Segoe UI",Inter,Roboto,Helvetica,Arial,sans-serif;
  --shadow-panel:0 1px 2px rgba(0,0,0,.3),0 8px 24px -12px rgba(0,0,0,.5);
}
*,*::before,*::after{box-sizing:border-box}
html{scroll-behavior:smooth;scroll-padding-top:24px}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
body{
  margin:0;background:var(--bg);color:var(--t2);
  font:var(--fs-base)/1.62 var(--sans);
  -webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;
  font-variant-numeric:tabular-nums;
}

/* ── Reading progress ── */
#progress{position:fixed;inset:0 auto auto 0;height:2px;width:0;
  background:linear-gradient(90deg,var(--accent),var(--ok));z-index:120;transition:width .1s linear}

/* ═══════════ Sidebar ═══════════ */
#nav{position:fixed;top:0;left:0;bottom:0;width:var(--nav-w);background:var(--bg-2);
  border-right:1px solid var(--line);display:flex;flex-direction:column;z-index:100;overflow:hidden}
.nav-head{padding:var(--sp-5) var(--sp-5) var(--sp-4);border-bottom:1px solid var(--line)}
.nav-brand{display:flex;align-items:center;gap:10px;font-size:var(--fs-xs);font-weight:700;
  letter-spacing:.09em;text-transform:uppercase;color:var(--t4);margin-bottom:var(--sp-3)}
.nav-brand .mark{width:22px;height:22px;border-radius:5px;flex:none;
  background:linear-gradient(135deg,var(--accent),var(--ok));display:grid;place-items:center;
  color:#141713;font-size:12px;font-weight:800}
.brandtext{font-family:var(--mono);font-size:var(--fs-xs);letter-spacing:.1em;color:var(--t3);text-transform:uppercase}
.nav-title{font-size:var(--fs-md);font-weight:650;color:var(--t1);margin:0 0 var(--sp-1);letter-spacing:-.01em}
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
  padding-top:.18em;font-variant-numeric:tabular-nums}
.nav-list a .lbl{display:block;font-weight:600}
.nav-list a .sub{display:block;font-size:var(--fs-micro);color:var(--t4);line-height:1.35}
.nav-list a.active{background:var(--accent-dim);color:var(--accent)}
.nav-list a.active .num{color:var(--accent)}
.nav-foot{border-top:1px solid var(--line);margin-top:var(--sp-3);padding-top:var(--sp-3);font-size:var(--fs-micro);color:var(--t3)}
.foot-row{display:flex;justify-content:space-between;align-items:baseline;gap:var(--sp-3);margin-bottom:3px}
.foot-row b{color:var(--t2);font-weight:600}
.foot-note{margin:var(--sp-3) 0 0;padding-top:var(--sp-3);border-top:1px solid var(--line);line-height:1.6}
kbd{font-family:var(--mono);font-size:9.5px;background:var(--panel-2);
  border:1px solid var(--line);border-bottom-width:2px;border-radius:3px;padding:1px 4px;color:var(--t3)}
#navtoggle{display:none;position:fixed;top:12px;right:12px;z-index:130;width:40px;height:40px;
  border-radius:var(--radius-sm);background:var(--panel-2);border:1px solid var(--line);color:var(--t1);
  align-items:center;justify-content:center;cursor:pointer}
#totop{position:fixed;right:20px;bottom:20px;z-index:110;width:38px;height:38px;border-radius:50%;
  background:var(--panel-2);border:1px solid var(--line);color:var(--t2);display:grid;place-items:center;
  cursor:pointer;opacity:0;pointer-events:none;transform:translateY(8px);
  transition:opacity .18s,transform .18s,background .12s;box-shadow:var(--shadow-panel)}
#totop.show{opacity:1;pointer-events:auto;transform:none}
#totop:hover{background:var(--panel-3);color:var(--t1)}

/* ═══════════ Main column ═══════════ */
main{margin-left:var(--nav-w);padding:var(--sp-7) var(--sp-7) var(--sp-8);max-width:1220px;
  transition:margin-left .22s cubic-bezier(.4,0,.2,1)}
@media (max-width:1100px){main{padding:var(--sp-6) var(--sp-5) var(--sp-8)}}

/* ── Typography ── */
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
p{margin:0 0 var(--sp-3);max-width:80ch}
p:last-child{margin-bottom:0}
strong{color:var(--t1);font-weight:650}
em{color:var(--t2)}
ul,ol{margin:0 0 var(--sp-4);padding-left:var(--sp-5);max-width:80ch}
li{margin-bottom:5px}
li::marker{color:var(--t4)}
code{font-family:var(--mono);font-size:.855em;background:var(--panel-2);padding:1.5px 5px;
  border-radius:4px;border:1px solid var(--line-soft);color:#a9dbaa}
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

/* ── Tables ── */
.scroll{overflow-x:auto;-webkit-overflow-scrolling:touch;margin:0 0 var(--sp-4)}
table{width:100%;border-collapse:collapse;font-size:var(--fs-sm)}
th{text-align:left;padding:var(--sp-2) var(--sp-3);background:var(--panel-2);
  border-bottom:1px solid var(--line);color:var(--t3);font-weight:600;font-size:var(--fs-micro);
  letter-spacing:.05em;text-transform:uppercase;white-space:nowrap}
td{padding:var(--sp-2) var(--sp-3);border-bottom:1px solid var(--line-soft);vertical-align:top}
tbody tr:hover td{background:var(--panel)}

/* ── Tags ── */
.tag{display:inline-block;font-size:var(--fs-micro);font-weight:700;letter-spacing:.05em;
  text-transform:uppercase;padding:2px 7px;border-radius:4px;vertical-align:middle;white-space:nowrap}
.t-must{background:var(--bad-dim);color:var(--bad);border:1px solid rgba(214,138,128,.3)}
.t-rec{background:var(--ok-dim);color:var(--ok);border:1px solid rgba(143,199,147,.32)}
.t-run{background:var(--accent-dim);color:var(--accent);border:1px solid rgba(143,199,147,.32)}
.t-bad{background:var(--bad-dim);color:var(--bad);border:1px solid rgba(214,138,128,.3)}
.t-info{background:var(--purple-dim);color:var(--purple);border:1px solid rgba(159,178,196,.3)}
.t-warn{background:var(--warn-dim);color:var(--warn);border:1px solid rgba(214,138,128,.3)}

/* ── Hero ── */
.hero{margin:0 0 var(--sp-4)}
.hero-badges{display:flex;flex-wrap:wrap;gap:var(--sp-2)}
.badge{font-family:var(--mono);font-size:var(--fs-micro);letter-spacing:.05em;
  padding:4px 9px;border-radius:999px;border:1px solid var(--line);background:var(--panel);color:var(--t2)}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(148px,1fr));gap:var(--sp-2);margin:var(--sp-4) 0}
.stat{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);padding:var(--sp-3)}
.stat .k{font-family:var(--mono);font-size:var(--fs-micro);letter-spacing:.1em;text-transform:uppercase;color:var(--t4)}
.stat .v{font-family:var(--serif,Georgia,serif);font-size:1.85rem;font-weight:600;color:var(--t1);line-height:1.15;margin:.12em 0}
.stat .d{font-size:var(--fs-xs);color:var(--t3);line-height:1.45}
.stat.gap .v{color:var(--bad)}
.stat.good .v{color:var(--ok)}
.box{border:1px solid var(--line);border-radius:var(--radius);padding:var(--sp-3) var(--sp-4);margin:0 0 var(--sp-4);background:var(--panel)}
.box h4{margin:0 0 var(--sp-2);font-size:var(--fs-sm)}
.box p:last-child{margin:0}
.box.info{border-left:3px solid var(--accent)}
.box.warn{border-left:3px solid var(--warn)}

/* ── Swatches ── */
.swatches{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:var(--sp-2);margin:0 0 var(--sp-4)}
.sw{display:flex;align-items:center;gap:var(--sp-2);background:var(--panel);
  border:1px solid var(--line);border-radius:var(--radius);padding:var(--sp-2);min-width:0}
.swatch{width:38px;height:38px;border-radius:var(--radius-sm);flex:none;border:1px solid var(--line-soft)}
.swmeta{display:flex;flex-direction:column;gap:1px;min-width:0}
.swname{font-family:var(--mono);font-size:var(--fs-micro);color:var(--t1);word-break:break-all}
.swhex{font-family:var(--mono);font-size:var(--fs-micro);color:var(--t4)}
.swrole{font-size:var(--fs-micro);color:var(--t3);line-height:1.35}

/* ── Ramp strip ── */
.ramp{display:flex;gap:2px;margin:0 0 var(--sp-3);flex-wrap:wrap}
.ramp i{flex:1 1 40px;height:38px;border-radius:3px;border:1px solid var(--line-soft);min-width:36px}

/* ── Type specimen ── */
.spec{border:1px solid var(--line);border-radius:var(--radius);overflow:hidden;margin:0 0 var(--sp-4)}
.spec-row{display:flex;align-items:center;gap:var(--sp-4);padding:var(--sp-3) var(--sp-4);
  border-bottom:1px solid var(--line-soft);background:var(--panel)}
.spec-row:last-child{border-bottom:0}
.spec-meta{font-family:var(--mono);font-size:var(--fs-micro);color:var(--t4);width:230px;flex:none}
.spec-meta b{color:var(--t1);display:block;font-size:var(--fs-xs)}
.spec-render{color:var(--t1);min-width:0}

/* ── Spacing ── */
.spscale{display:flex;flex-direction:column;gap:var(--sp-2);margin:0 0 var(--sp-4)}
.sprow{display:flex;align-items:center;gap:var(--sp-3);font-family:var(--mono);font-size:var(--fs-micro);color:var(--t3)}
.spname{width:190px;flex:none}
.spbar{height:14px;background:var(--accent);border-radius:3px}

/* ── Motion specimens ── */
.motsamples{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:var(--sp-3);margin:0 0 var(--sp-4)}
.motsamp{text-align:center}
.mtbox{height:74px;border:1px solid var(--line);border-radius:var(--radius);background:var(--panel-2);
  display:grid;place-items:center;margin-bottom:var(--sp-2);overflow:hidden}
.mtlabel{display:block;font-size:var(--fs-micro);color:var(--t1);font-weight:600}
.mtval{display:block;font-family:var(--mono);font-size:var(--fs-micro);color:var(--t4);margin-top:2px}
.demo-fade{animation:demoFade 150ms ease both}
.demo-slide{animation:demoSlide 200ms ease both}
.demo-sheet{animation:demoSheet 350ms cubic-bezier(.2,0,0,1) both}
.demo-sprout{animation:demoSprout 420ms cubic-bezier(.2,0,0,1) both}
.demo-bloom{animation:demoBloom 900ms cubic-bezier(.2,0,0,1) both}
.demo-spin{animation:demoSpin 1000ms linear infinite}
.demo-breathe{animation:demoBreathe 6000ms linear infinite}
@keyframes demoFade{from{opacity:0}to{opacity:1}}
@keyframes demoSlide{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:translateY(0)}}
@keyframes demoSheet{from{transform:translateY(60px)}to{transform:translateY(0)}}
@keyframes demoSprout{from{opacity:0;transform:translateY(10px) scaleY(.4)}60%{opacity:1}to{opacity:1;transform:translateY(0) scaleY(1)}}
@keyframes demoBloom{from{opacity:0;transform:scale(.72)}to{opacity:1;transform:scale(1)}}
@keyframes demoSpin{to{transform:rotate(360deg)}}
@keyframes demoBreathe{0%,100%{opacity:1}50%{opacity:.85}}

/* ── The garden, drawn ── */
.grove{display:grid;grid-template-columns:repeat(2,96px);gap:18px 64px;justify-content:center;
  background:#63842f;padding:18px 12px;border-radius:10px;position:relative;
  background-image:linear-gradient(to right,transparent calc(50% - 22px),#c0b088 calc(50% - 22px),#c0b088 calc(50% + 22px),transparent calc(50% + 22px))}
.grove .plot{width:96px;height:84px;position:relative;display:block}
.grove .soil{position:absolute;left:8px;right:8px;top:10px;height:56px;background:#804f2c;
  border-radius:9px 11px 8px 12px;box-shadow:inset 0 -3px 0 #613a1e}
.grove .plot.done .soil{background:#613a1e;box-shadow:inset 0 -3px 0 #452915}
.grove .plot.locked .soil{background:transparent;box-shadow:none}
.grove .plot.locked .stake{position:absolute;left:46px;top:28px;width:5px;height:26px;background:#80500c}
.grove .plot.empty .soil{background:#a06841}
.grove .plant{position:absolute;left:50%;bottom:31px;transform:translateX(-50%);
  width:48px;height:48px;display:block;z-index:1}
.grove .plant svg{display:block;width:100%;height:100%;image-rendering:pixelated}
.grove .cap{position:absolute;bottom:0;left:16px;right:16px;text-align:center;font-size:10px;
  font-weight:700;color:#190e03;background:#e9c39c;border-radius:2px;padding:2px 0;font-family:ui-rounded,var(--sans)}
.grove .ring{position:absolute;left:20px;right:20px;top:43px;height:8px;
  background:radial-gradient(circle,#f4ddb2 2px,transparent 3px) 0 0/10px 8px;z-index:2}
.marks{display:flex;gap:8px;align-items:flex-end;margin:0 0 var(--sp-3)}
.marks i{width:20px;height:20px;border-radius:3px;border:2px solid #bd894f;display:block}
.marks i.on{background:#37a8a8;border-color:#37a8a8}
.marks i.abs{border-color:#bd894f}
.marks-labels{display:flex;gap:8px;margin:0 0 var(--sp-3)}
.marks-labels span{width:20px;text-align:center;font-size:9px;color:#929a8b;font-family:var(--mono)}
.seasonbar{display:flex;align-items:center;gap:8px;font-size:11px;letter-spacing:.08em;
  text-transform:uppercase;color:#b6b8ab;margin:0 0 var(--sp-3)}
.seasonbar i{width:28px;height:10px;border-radius:99px;background:#569cd4;display:block;
  animation:demoBreathe 6000ms linear infinite}

/* ── Contrast table ── */
.ct-pass{color:var(--ok);font-weight:600}
.ct-fail{color:var(--bad);font-weight:700}
.ct-dev{color:var(--warn);font-weight:600}

/* ── Token table ── */
.tok{font-family:var(--mono);font-size:var(--fs-micro)}
.tok-sw{display:inline-block;width:12px;height:12px;border-radius:3px;border:1px solid var(--line-soft);
  vertical-align:-2px;margin-right:6px}

/* ── Screen map ── */
.sitemap{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);
  padding:var(--sp-3);margin:0 0 var(--sp-4);overflow-x:auto}
.sm-flow{display:flex;flex-direction:column;gap:var(--sp-3);min-width:760px}
.sm-row{display:flex;align-items:stretch;gap:var(--sp-2);flex-wrap:wrap}
.sm-node{background:var(--bg-2);border:1px solid var(--line);border-radius:var(--radius);
  padding:var(--sp-2) var(--sp-3);min-width:168px;flex:1}
.sm-node.alt{border-color:var(--accent);background:var(--accent-dim)}
.sm-node.err{border-color:var(--bad);background:var(--bad-dim)}
.sm-id{font-family:var(--mono);font-size:var(--fs-micro);color:var(--accent);letter-spacing:.06em}
.sm-node.err .sm-id{color:var(--bad)}
.sm-title{font-weight:650;font-size:var(--fs-sm);margin:.1em 0}
.sm-route{font-family:var(--mono);font-size:var(--fs-micro);color:var(--t4)}
.sm-states{display:flex;flex-wrap:wrap;gap:3px;margin-top:var(--sp-2)}
.sm-state{font-family:var(--mono);font-size:9px;background:var(--panel-2);border:1px solid var(--line-soft);
  border-radius:4px;padding:1px 5px;color:var(--t3)}
.sm-state.err{border-color:var(--bad);color:var(--bad)}
.sm-arrow{display:flex;flex-direction:column;align-items:center;justify-content:center;color:var(--t4);min-width:78px}
.sm-arrow .dash{font-family:var(--mono);font-size:9px;color:var(--t4);margin-bottom:4px}
.sm-arrow .lbl{font-size:9px;color:var(--t4);text-align:center;max-width:78px;line-height:1.25}

/* ── Verification ── */
.vtable td:first-child{width:62%}
.vtable .ok{color:var(--ok);font-weight:700;font-family:var(--mono);font-size:var(--fs-micro)}
"""

JS = r"""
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
  var totop=document.getElementById('totop');

  if(navToggle){navToggle.addEventListener('click',function(){body.classList.toggle('nav-open');});}
  document.addEventListener('click',function(e){
    if(body.classList.contains('nav-open') && e.target.closest && e.target.closest('#nav a')){
      body.classList.remove('nav-open');
    }
  });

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
    if(totop) totop.classList.toggle('show',window.scrollY>600);
  }
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',onScroll);
  onScroll();

  var text=document.querySelector('main').innerText||'';
  var words=text.split(/\s+/).filter(function(w){return w.length>0;}).length;
  if(wordcount) wordcount.textContent=words.toLocaleString()+' words';
  if(readtime) readtime.textContent=Math.max(1,Math.round(words/240))+' min';

  document.addEventListener('keydown',function(e){
    var tag=(e.target.tagName||'').toLowerCase();
    if(tag==='input'||tag==='textarea'||tag==='select') return;
    var h=window.innerHeight*0.32;
    if(e.key==='j'||e.key==='J'){
      var idx=0;
      for(var i=0;i<sections.length;i++){if(sections[i].getBoundingClientRect().top<=h) idx=i;}
      if(idx+1<sections.length){sections[idx+1].scrollIntoView({behavior:'smooth',block:'start'});}
      e.preventDefault();
    } else if(e.key==='k'||e.key==='K'){
      var idx2=0;
      for(var j=0;j<sections.length;j++){if(sections[j].getBoundingClientRect().top<=h) idx2=j;}
      if(idx2>0){sections[idx2-1].scrollIntoView({behavior:'smooth',block:'start'});}
      e.preventDefault();
    } else if(e.key==='Home'){
      window.scrollTo({top:0,behavior:'smooth'});e.preventDefault();
    }
  });

  if(totop){totop.addEventListener('click',function(){window.scrollTo({top:0,behavior:'smooth'});});}
})();
"""


# ─────────────────────────────────────────────────────────────────────────────
# 7. Derived visual blocks
# ─────────────────────────────────────────────────────────────────────────────
SEMANTIC_ROLES = [
    ("surface-page", "The page canvas"),
    ("surface-raised", "Cards, sheets"),
    ("surface-sunken", "Inset wells: the carousel card, the mark track"),
    ("border-subtle", "Hairline dividers"),
    ("border-default", "Control borders at rest"),
    ("border-strong", "Focused and high-emphasis borders"),
    ("text-primary", "Body text"),
    ("text-secondary", "Supporting text"),
    ("text-tertiary", "De-emphasised metadata"),
    ("text-inverse", "Text on the accent fill"),
    ("brand", "THE UI ACCENT. Deep teal: buttons, the focus ring"),
    ("brand-hover", "The accent fill, pressed"),
    ("brand-subtle", "The accent's tinted wash"),
    ("brand-text", "Accent-coloured text"),
    ("brand-border", "Accent-tinted border"),
    ("field-grass", "Grass: the lawn"),
    ("field-soil", "Soil: the tilled bed"),
    ("field-wood", "Wood: posts and planks"),
    ("field-sand", "Sand: the path"),
    ("field-clay", "Clay: the roofs"),
    ("mark-present", "A liter a plant has had"),
    ("mark-absent", "A liter still to come"),
    ("in-flower", "The wildflower ring on a plant in bloom"),
    ("dormant", "Reserved; unused since the economy revision"),
    ("alert", "The 'try again' tone. Terracotta, never red"),
    ("alert-subtle", "The alert's tinted wash"),
    ("quiet", "Quiet text: a price not yet in reach"),
]


def swatch_blocks():
    light, dark = [], []
    for key, role in SEMANTIC_ROLES:
        token = "--color-" + key
        lv = css_value(token, False)
        dv = css_value(token, True)
        light.append(
            '<div class="sw"><span class="swatch" style="background:%s"></span>'
            '<span class="swmeta"><span class="swname">%s</span>'
            '<span class="swhex">%s</span>'
            '<span class="swrole">%s</span></span></div>'
            % (lv, esc(token), esc(lv.upper()), esc(role))
        )
        dark.append(
            '<div class="sw"><span class="swatch" style="background:%s"></span>'
            '<span class="swmeta"><span class="swname">%s</span>'
            '<span class="swhex">%s</span>'
            '<span class="swrole">%s</span></span></div>'
            % (dv, esc(token), esc(dv.upper()), esc(role))
        )
    return (
        "<h4>Light theme</h4>"
        '<div class="swatches">%s</div>'
        "<h4>Dark theme &mdash; golden hour and night</h4>"
        '<div class="swatches">%s</div>'
        % ("".join(light), "".join(dark))
    )


def ramp_blocks():
    out = []
    for fam in ["grass", "soil", "wood", "sand", "clay", "teal", "lantern", "dusk"]:
        steps = sorted(
            [t for t in css_colors if re.match(
                r"--color-%s-\d+$" % fam, t)],
            key=lambda t: int(t.rsplit("-", 1)[1]),
        )
        chips = "".join(
            '<i style="background:%s" title="%s %s"></i>'
            % (css_value(t), fam, t.rsplit("--", 1)[1])
            for t in steps
        )
        out.append(
            "<h4><code>--color-%s-*</code> &mdash; %d steps</h4>"
            '<div class="ramp">%s</div>' % (fam, len(steps), chips)
        )
    return "".join(out)


def season_block():
    rows = []
    for season in ("spring", "summer", "autumn", "winter"):
        cells = []
        for fam in SEASON_FAMILIES:
            name = "--color-season-%s-%s" % (season, fam)
            cells.append(
                '<td><span class="tok-sw" style="background:%s"></span>'
                "%s</td>" % (css_value(name), esc(css_value(name).upper()))
            )
        rows.append(
            "<tr><td><strong>%s</strong></td>%s</tr>" % (season, "".join(cells))
        )
    return (
        '<div class="scroll"><table><thead><tr><th>Season</th>'
        "<th>Grass</th><th>Soil</th><th>Wood</th><th>Sand</th><th>Clay</th>"
        "</tr></thead><tbody>%s</tbody></table></div>" % "".join(rows)
    )


def contrast_block():
    rows = []
    for fg, bg, need in CONTRAST_ROWS:
        cells = []
        for dark in (False, True):
            r = contrast(css_value(fg, dark), css_value(bg, dark))
            cls = "ct-pass" if r >= need else "ct-fail"
            cells.append('<td><span class="%s">%.2f:1</span></td>' % (cls, r))
        rows.append(
            "<tr><td><code>%s</code> on <code>%s</code></td>%s"
            "<td>%.1f:1</td><td><span class=\"ct-pass\">PASS</span></td></tr>"
            % (fg, bg, "".join(cells), need)
        )
    return (
        '<div class="scroll"><table><thead><tr><th>Pair</th>'
        "<th>Light</th><th>Dark</th><th>Required</th><th>Verdict</th>"
        "</tr></thead><tbody>%s</tbody></table></div>" % "".join(rows)
    )


TYPE_SPECS = [
    ("--text-2xs", "11px", "400", "The shop's New, the for-him mark"),
    ("--text-xs", "12px", "400", "The season word, helper text"),
    ("--text-sm", "14px", "400", "The season sign, his line"),
    ("--text-base", "16px", "400", "Body"),
    ("--text-md", "17px", "500", "Button labels"),
    ("--text-lg", "20px", "600", "Sheet titles"),
    ("--text-xl", "24px", "700", "Screen titles"),
]

TYPE_SAMPLES = {
    "--text-2xs": "for him",
    "--text-xs": "SPRING",
    "--text-sm": "Morning. Coffee is on.",
    "--text-base": "Nothing is lost while you are away.",
    "--text-md": "Try again",
    "--text-lg": "Settings",
    "--text-xl": "Dogwood Grove",
}

TYPE_RENDER = {
    "--text-2xs": "font-size:.6875rem;letter-spacing:.08em;text-transform:uppercase",
    "--text-xs": "font-size:.75rem;letter-spacing:.08em;text-transform:uppercase",
    "--text-sm": "font-size:.875rem",
    "--text-base": "font-size:1rem",
    "--text-md": "font-size:1.0625rem;font-weight:500",
    "--text-lg": "font-size:1.25rem;font-weight:600;letter-spacing:-.01em",
    "--text-xl": "font-size:1.5rem;font-weight:700;letter-spacing:-.02em",
}


def type_blocks():
    rows = []
    for tok_name, size, weight, use in TYPE_SPECS:
        rows.append(
            '<div class="spec-row"><div class="spec-meta"><b>%s</b>%s / %s / sans</div>'
            '<div class="spec-render" style="%s">%s</div></div>'
            % (esc(tok_name), esc(size), esc(weight), TYPE_RENDER[tok_name],
               esc(TYPE_SAMPLES[tok_name]))
        )
    return '<div class="spec">%s</div>' % "".join(rows)


SPACING = [
    ("--spacing-1", 4), ("--spacing-2", 8), ("--spacing-3", 12),
    ("--spacing-4", 16), ("--spacing-5", 20), ("--spacing-6", 24),
    ("--spacing-7", 32), ("--spacing-8", 40), ("--spacing-9", 48),
    ("--spacing-10", 64), ("--spacing-11", 80), ("--spacing-12", 96),
    ("--spacing-13", 112), ("--spacing-touch-min", 44),
]


def spacing_blocks():
    rows = []
    for name, px in SPACING:
        rows.append(
            '<div class="sprow"><span class="spname">%s &middot; %dpx</span>'
            '<span class="spbar" style="width:%dpx"></span></div>'
            % (esc(name), px, px)
        )
    return '<div class="spscale">%s</div>' % "".join(rows)


MOTION_SAMPLES = [
    ("Sprout (the reward)", "demo-sprout", "--duration-sprout", "420ms",
     "--ease-emphasized"),
    ("Bloom (a stage change)", "demo-bloom", "900ms", "900ms",
     "--ease-emphasized"),
    ("Sheet up", "demo-sheet", "--duration-sheet", "350ms",
     "--ease-emphasized"),
    ("Banner enter", "demo-slide", "--duration-base", "200ms",
     "--ease-standard"),
    ("Toast", "demo-fade", "--duration-quick", "150ms", "--ease-standard"),
    ("Spinner (never reduced)", "demo-spin", "--duration-spinner", "1000ms",
     "linear"),
]


def motion_blocks():
    cards = []
    for name, cls, tok_name, dur, ease in MOTION_SAMPLES:
        cards.append(
            '<div class="motsamp"><div class="mtbox %s">%s</div>'
            '<span class="mtlabel">%s</span>'
            '<span class="mtval">%s &middot; %s</span></div>'
            % (cls, esc(name), esc(name), esc(tok_name), esc(dur + " · " + ease))
        )
    return '<div class="motsamples">%s</div>' % "".join(cards)


PLANT_SVG = {
    # The four growth stages, drawn on a 32 x 32 grid with the stem's base
    # on the bottom row. The stage's HEIGHT is the signal: 8, 14, 20, 26 px.
    # The specimen renders them at 34 px so the silhouette difference reads.
    "seedling": (
        '<svg viewBox="0 0 32 32" width="34" height="34">'
        '<rect x="15" y="28" width="2" height="4" fill="#3d7c42"/>'
        '<rect x="9" y="24" width="7" height="4" fill="#68a76a"/>'
        '<rect x="16" y="24" width="7" height="4" fill="#5c9a5e"/></svg>'
    ),
    "sprout": (
        '<svg viewBox="0 0 32 32" width="34" height="34">'
        '<rect x="15" y="18" width="2" height="14" fill="#3d7c42"/>'
        '<rect x="6" y="20" width="10" height="4" fill="#68a76a"/>'
        '<rect x="16" y="20" width="10" height="4" fill="#5c9a5e"/>'
        '<rect x="14" y="14" width="4" height="4" fill="#87c28f"/></svg>'
    ),
    "bud": (
        '<svg viewBox="0 0 32 32" width="34" height="34">'
        '<rect x="15" y="12" width="2" height="20" fill="#3d7c42"/>'
        '<rect x="6" y="22" width="10" height="4" fill="#68a76a"/>'
        '<rect x="16" y="22" width="10" height="4" fill="#5c9a5e"/>'
        '<rect x="12" y="5" width="8" height="8" fill="#c76a92"/>'
        '<rect x="14" y="3" width="4" height="3" fill="#a8557a"/></svg>'
    ),
    "bloom": (
        '<svg viewBox="0 0 32 32" width="34" height="34">'
        '<rect x="15" y="12" width="2" height="20" fill="#3d7c42"/>'
        '<rect x="6" y="22" width="10" height="4" fill="#68a76a"/>'
        '<rect x="16" y="22" width="10" height="4" fill="#5c9a5e"/>'
        '<rect x="10" y="3" width="12" height="10" fill="#c76a92"/>'
        '<rect x="4" y="6" width="6" height="4" fill="#d98bab"/>'
        '<rect x="22" y="6" width="6" height="4" fill="#d98bab"/>'
        '<rect x="12" y="5" width="8" height="6" fill="#e8e2d0"/>'
        '<rect x="14" y="7" width="4" height="3" fill="#d8a328"/></svg>'
    ),
}


def grove_block():
    """A drawn specimen of the yard: plots cut into the lawn either side of
    the path, the four stages, the plot states, and the mark row — in CSS and
    inline SVG, no external assets."""
    cells = []
    cells.append(
        '<div class="plot done"><span class="soil"></span><span class="ring"></span>'
        '<span class="plant">%s</span><span class="cap">Read</span></div>'
        % PLANT_SVG["bloom"]
    )
    cells.append(
        '<div class="plot"><span class="soil"></span><span class="plant">%s</span>'
        '<span class="cap">Exercise</span></div>' % PLANT_SVG["bud"]
    )
    cells.append(
        '<div class="plot"><span class="soil"></span><span class="plant">%s</span>'
        '<span class="cap">Hydrate</span></div>' % PLANT_SVG["sprout"]
    )
    cells.append(
        '<div class="plot"><span class="soil"></span><span class="plant">%s</span>'
        '<span class="cap">Cook</span></div>' % PLANT_SVG["seedling"]
    )
    cells.append('<div class="plot empty"><span class="soil"></span>'
                 '<span class="cap">Tidy up</span></div>')
    cells.append('<div class="plot locked"><span class="soil"></span>'
                 '<span class="stake"></span></div>')
    grove = '<div class="grove">%s</div>' % "".join(cells)

    marks = (
        '<div class="marks">'
        '<i class="on"></i><i class="on"></i><i class="abs"></i><i class="on"></i>'
        '<i class="on"></i><i class="abs"></i><i class="on"></i></div>'
        '<div class="marks-labels">'
        "<span>M</span><span>T</span><span>W</span><span>T</span>"
        "<span>F</span><span>S</span><span>S</span></div>"
    )
    return (
        "<p>A drawn specimen of the yard, in CSS and inline SVG: soil patches "
        "cut into the lawn either side of the path, each with its name plank. "
        "The first plot is watered (done today) and in flower; the empty plot "
        "is freshly tilled; the locked plot is wild lawn with a stake. The "
        "four growth stages differ in height and silhouette as well as in "
        "colour. The mark row below lives on the collection card and the "
        "habit detail sheet, not on the yard. No external assets.</p>"
        + grove + marks
    )


def token_table():
    rows = []
    for t in sorted(css_colors):
        v = css_value(t)
        if not v:
            continue
        rows.append(
            '<tr><td class="tok"><span class="tok-sw" style="background:%s"></span>'
            "%s</td><td class=\"tok\">%s</td></tr>"
            % (v, esc(t), esc(v.upper()))
        )
    return (
        '<div class="scroll"><table><thead><tr><th>Token</th>'
        "<th>Value</th></tr></thead><tbody>%s</tbody></table></div>"
        % "".join(rows)
    )


SITEMAP = [
    ("SC-01", "The garden", "/", [
        ("empty", ""), ("loading", ""), ("populated", ""), ("tapped", ""),
        ("write-failed", "err"), ("offline", "err"), ("error", "err"),
        ("planting", ""), ("in-bloom", "")]),
    ("SC-02", "Tell him", "sheet over SC-01", [
        ("default", ""), ("write-failed", "err")]),
    ("SC-03", "Settings & about", "sheet over SC-01", [
        ("default", ""), ("setup", ""), ("passphrase-weak", "warn"),
        ("setup-error", "err"), ("recovery", ""), ("recovery-failed", "err"),
        ("rotating", "warn"), ("link-rotated", ""), ("export-info", "")]),
    ("SC-04", "The partner's garden", "/g/:token", [
        ("loading", ""), ("populated", ""), ("empty", ""),
        ("install-prompt", ""), ("push-denied", ""),
        ("invalid-token", "err"), ("error", "err")]),
    ("SC-05", "Seed shop", "sheet over SC-01", [
        ("default", ""), ("paint", "")]),
    ("SC-06", "Craft", "sheet over SC-01", [
        ("empty", ""), ("default", ""), ("picked", ""), ("made", "")]),
    ("SC-07", "Bag", "sheet over SC-01", [("default", "")]),
    ("SC-08", "Goals", "sheet over SC-01", [
        ("default", ""), ("bouquet-ready", "")]),
    ("SC-09", "Favours", "sheet over SC-01", [
        ("default", ""), ("confirm", "warn"), ("sent", "")]),
    ("SC-10", "How it works", "sheet over SC-01", [("default", "")]),
]


def build_sitemap():
    out = ['<div class="sitemap"><div class="sm-flow">']
    out.append('<div class="sm-row">')
    out.append(node("SC-03", "Settings & about", "sheet over SC-01", [
        ("setup", "")]))
    out.append(arrow("passphrase accepted"))
    out.append(node("SC-01", "The garden", "/", [
        ("empty", ""), ("loading", ""), ("populated", "alt"),
        ("tapped", "alt"), ("write-failed", "err"), ("offline", "err"),
        ("error", "err")], True))
    out.append("</div>")

    out.append('<div class="sm-row">')
    out.append(node("SC-01", "The garden", "/", [("populated", "")]))
    out.append(arrow("tap a plot"))
    out.append(node("SC-01", "The garden", "/", [
        ("tapped", "alt"), ("planting", ""), ("in-bloom", "")]))
    out.append("</div>")

    out.append('<div class="sm-row">')
    out.append(node("SC-01", "The garden", "/", [("populated", "")]))
    out.append(arrow("tap him"))
    out.append(node("SC-02", "Tell him", "sheet", [
        ("default", ""), ("write-failed", "err")]))
    out.append("</div>")

    out.append('<div class="sm-row">')
    out.append(node("SC-01", "The garden", "/", [("populated", "")]))
    out.append(arrow("the bar"))
    out.append(node("SC-05", "Seed shop", "sheet", [
        ("default", ""), ("paint", "")]))
    out.append(node("SC-06", "Craft", "sheet", [
        ("empty", ""), ("default", ""), ("picked", ""), ("made", "")]))
    out.append("</div>")

    out.append('<div class="sm-row">')
    out.append(node("SC-07", "Bag", "sheet", [("default", "")]))
    out.append(node("SC-08", "Goals", "sheet", [
        ("default", ""), ("bouquet-ready", "")]))
    out.append(node("SC-09", "Favours", "sheet", [
        ("default", ""), ("confirm", "warn"), ("sent", "")]))
    out.append(node("SC-10", "How it works", "sheet", [("default", "")]))
    out.append("</div>")

    out.append('<div class="sm-row">')
    out.append(node("SC-01", "The garden", "/", [("populated", "")]))
    out.append(arrow("the house door"))
    out.append(node("SC-03", "Settings & about", "sheet", [
        ("default", ""), ("rotating", "warn"), ("link-rotated", ""),
        ("export-info", ""), ("recovery", "")]))
    out.append("</div>")

    out.append('<div class="sm-row">')
    out.append(node("SC-01", "The garden", "/", [("populated", "")]))
    out.append(arrow("share the link"))
    out.append(node("SC-04", "The partner's garden", "/g/:token", [
        ("loading", ""), ("populated", "alt"), ("empty", ""),
        ("install-prompt", ""), ("push-denied", ""),
        ("invalid-token", "err"), ("error", "err")], True))
    out.append("</div>")

    out.append("</div></div>")
    return "".join(out)


def node(sid, title, route, states, primary=False):
    chips = "".join(
        '<span class="sm-state %s">%s/%s</span>' % (cls, sid, st)
        for st, cls in states
    )
    return (
        '<div class="sm-node %s"><span class="sm-id">%s</span>'
        '<span class="sm-title">%s</span>'
        '<span class="sm-route">%s</span>'
        '<span class="sm-states">%s</span></div>'
        % ("primary" if primary else "", esc(sid), esc(title), esc(route), chips)
    )


def arrow(label, err=False):
    stroke = 'stroke-dasharray="3 3"' if err else ""
    return (
        '<div class="sm-arrow"><span class="dash">%s</span>'
        '<svg width="22" height="12" viewBox="0 0 22 12" fill="none" '
        'stroke="currentColor" stroke-width="1.6" %s>'
        '<path d="M1 6h19M15 1l5 5-5 5"/></svg>'
        '<span class="lbl">%s</span></div>' % ("---" if err else "───", stroke, esc(label))
    )


# ─────────────────────────────────────────────────────────────────────────────
# 8. Assemble
# ─────────────────────────────────────────────────────────────────────────────
NAV_ITEMS = [
    ("s1", "1 · Design direction", "A golden-hour farmyard"),
    ("s2", "2 · Heritage", "What carries over"),
    ("s3", "3 · The colour system", "Ramps, accent, seasons"),
    ("s4", "4 · Token system", "Namespaces, code-ready"),
    ("s5", "5 · Type scale", "System type, rounded first"),
    ("s6", "6 · Component specifications", "%d components" % n_components),
    ("s7", "7 · Screen specifications", "%d screens · %d states" % (n_screens, n_states)),
    ("s8", "8 · Motion specification", "%d rules" % n_motion),
    ("s9", "9 · Accessibility", "What it does not achieve"),
    ("s10", "10 · Anti-patterns", "%d forbidden" % n_anti),
    ("s11", "11 · The sprite and canvas model", "Yard, ladder, budget"),
    ("s12", "12 · FRD conflicts", "%d findings" % n_conflicts),
    ("s13", "13 · Open questions for you", "%d answered" % n_questions),
    ("s14", "14 · Bibliography", "%d sources" % n_citations),
    ("s15", "15 · Build verification", "What the build checked"),
]

nav_html = "".join(
    '<li><a href="#%s" data-target="%s" data-label="%s"><span class="num">%s</span>'
    '<span><span class="lbl">%s</span><span class="sub">%s</span></span></a></li>'
    % (sid, sid, esc(sub), sid.split("s")[1], esc(title), esc(sub))
    for sid, title, sub in NAV_ITEMS
)

body = []
body.append("""<h1>Dogwood Grove — UI/UX Design System</h1>
<p class="sub">The interface layer. A golden-hour farmyard in refined pixel art:
a farmhouse, a porch, a sand path and the plots cut into the lawn, lit by the
clock, with her own figure walking the path and watering what she grew. This
document is the layer between the FRD's contract and the implementation's
code.</p>
<p class="meta">Prepared 20 December 2026, art direction revised 21 December 2026 &middot; Scope: MVP only &middot; React 19.3 +
Vite 8 + TypeScript strict + Tailwind v4 (CSS-first <code>@theme</code>) + Cloudflare
Workers &amp; D1 + Web Push + PWA app shell &middot; The garden canvas is
hand-authored CSS over plain sprite images, outside Tailwind (D11) &middot; Every
colour is generated in OKLCH; every number is computed</p>

<div class="hero">
  <div class="hero-badges">
    <span class="badge">%d tokens</span>
    <span class="badge">%d components</span>
    <span class="badge">%d screens &middot; %d states</span>
    <span class="badge">%d motion rules</span>
    <span class="badge">%d anti-patterns</span>
    <span class="badge">%d citations</span>
    <span class="badge">32 px tile &middot; integer ladder</span>
    <span class="badge" style="border-color:rgba(143,199,147,.4);color:var(--ok)">0 contrast failures</span>
    <span class="badge" style="border-color:rgba(143,199,147,.4);color:var(--ok)">0 NFR-010 matches</span>
  </div>
</div>
""" % (total_tokens, n_components, n_screens, n_states, n_motion, n_anti,
       n_citations))

body.append("""<div class="stats">
  <div class="stat"><div class="k">Tokens</div><div class="v">%d</div>
    <div class="d">Across %d namespaces, in a Tailwind v4 <code>@theme</code> block.</div></div>
  <div class="stat"><div class="k">Colour tokens</div><div class="v">%d</div>
    <div class="d">%d primitive ramp steps + %d semantic roles + %d season values.</div></div>
  <div class="stat"><div class="k">Components</div><div class="v">%d</div>
    <div class="d">Every one used by at least one FRD screen state.</div></div>
  <div class="stat"><div class="k">Screens &middot; states</div><div class="v">%d &middot; %d</div>
    <div class="d">Every FRD state has a specified rendering. None invented.</div></div>
  <div class="stat good"><div class="k">Contrast failures</div><div class="v">0</div>
    <div class="d">Verified at build time, in both themes, from the token file.</div></div>
  <div class="stat good"><div class="k">Copy strings</div><div class="v">%d</div>
    <div class="d">Checked against FRD's NFR-010 regex. Zero matches.</div></div>
  <div class="stat"><div class="k">Sprite budget</div><div class="v">%d KB</div>
    <div class="d">%d sheets and 3 sounds against a 2 MB ceiling. %.1f %% used.</div></div>
  <div class="stat"><div class="k">The accent</div><div class="v" style="color:%s">%s</div>
    <div class="d">The UI accent: deep teal, the painted trim. The reward is the bloom itself.</div></div>
</div>
""" % (total_tokens, len(NS), len(css_colors), n_prim, n_sem, n_season,
       n_components, n_screens, n_states, n_copy_strings,
       BUDGET_KB, N_SHEETS, BUDGET_KB / 2048 * 100, ACCENT_HEX, ACCENT_HEX))

body.append("""<div class="box info"><h4>How to read this document</h4>
<p><strong>&sect;3</strong> is the colour system: the eight OKLCH ramps, the teal
accent, the four season palettes, the four lighting bands, and every contrast
ratio computed from the token file in both themes and all four bands. <strong>&sect;6</strong> is the component specification, and
<strong>&sect;6.5</strong> is the water marks, the one place a plant's
progress is drawn. <strong>&sect;7</strong> specifies all ten screens and all 40 states,
<strong>&sect;8</strong> is the motion that answers each action, and
<strong>&sect;7.5</strong> collects every user-visible string, which is what the
NFR-010 copy gate is checked against. <strong>&sect;9.8</strong> states plainly what
this design does <em>not</em> achieve for a screen-reader user or a low-vision user.
<strong>&sect;11</strong> is the sprite and canvas model, and it is where the
asset budget arithmetic lives.</p>
<p>This build is a guard, not a formatter. It fails loudly on a malformed source: a
missing FRD state, an invented screen state, a colour token named in the prose but
absent from the CSS, a colour that disagrees with the generator, a contrast pair
that fails its threshold, a motion rule without a reduced-motion fallback, an
undefined citation, a user-visible string matching the NFR-010 regex, or a
placeholder left in the specification.</p></div>""")

for num in range(1, 16):
    title = sections[num]["title"]
    body.append(
        '<h2 id="s%d"><span class="n">%d</span> %s</h2>'
        % (num, num, inline(title))
    )
    body.append(md_to_html(sections[num]["body"]))

    if num == 3:
        body.append("<h3>The palette, rendered</h3>")
        body.append(
            "<p>The 27 semantic tokens in both themes. Every value was "
            "generated in OKLCH from a fixed hue per family, with the chroma "
            "clamped into the sRGB gamut at every step.</p>"
        )
        body.append(swatch_blocks())
        body.append("<h3>The primitive ramps</h3>")
        body.append(
            "<p>Eight families at eleven steps each. Hover a swatch for its "
            "token name. The <code>lantern</code> family runs hottest: it is "
            "light, not material, and it is never used for text.</p>"
        )
        body.append(ramp_blocks())
        body.append("<h3>The four seasons</h3>")
        body.append(
            "<p>Each season re-steps the five field ramps; the autumn lawn borrows "
            "the sand ramp and the winter lawn the palest grass step. The plants "
            "and the accent are deliberately <em>not</em> among them: a bloom "
            "looks the same in every season.</p>"
        )
        body.append(season_block())
        body.append("<h3>The measured contrast table</h3>")
        body.append(
            "<p>Computed at build time from <code>design-tokens.css</code> using "
            "the WCAG 2.x relative-luminance formula, in both themes. The build "
            "fails if any pair drops below its requirement, and it fails if the "
            "numbers stated in &sect;3.6 disagree with the computed ones.</p>"
        )
        body.append(contrast_block())

    if num == 4:
        body.append("<h3>The spacing scale</h3>")
        body.append(spacing_blocks())
        body.append("<h3>The full colour token table</h3>")
        body.append(
            "<p>Read straight out of <code>design-tokens.css</code>. This is the "
            "copy-pasteable file &mdash; the table is a rendering of it, not a "
            "second source of truth.</p>"
        )
        body.append(token_table())

    if num == 5:
        body.append("<h3>Type specimen</h3>")
        body.append(
            "<p>Each step rendered at its real size. The system stack, rounded "
            "face first, is the only family in the product. Every word on the "
            "yard &mdash; the planks, the season sign, the collection note "
            "&mdash; is real text, never pixels (&sect;11.4).</p>"
        )
        body.append(type_blocks())

    if num == 6:
        body.append("<h3>The yard, drawn</h3>")
        body.append(grove_block())

    if num == 7:
        body.append("<h3>The screen map</h3>")
        body.append(
            "<p>All ten screens with their 40 states. The partner's garden is "
            "fetch-on-load and never updates; six of the owner's screens are "
            "sheets opened from the garden's bar.</p>"
        )
        body.append(build_sitemap())

    if num == 8:
        body.append("<h3>Motion specimens</h3>")
        body.append(
            "<p>Each animation at its real duration and easing curve. The "
            "spinner is the one that keeps running under "
            "<code>prefers-reduced-motion</code> &mdash; it is a progress "
            "indicator, not decoration.</p>"
        )
        body.append(motion_blocks())

body.append("""<h2 id="s15b"><span class="n">&check;</span> The build's own verification</h2>
<p>Every check below is a hard failure in <code>build_report.py</code>, not a
warning. If any of them fails, the document is not emitted.</p>
<div class="scroll"><table class="vtable"><thead><tr><th>Check</th><th>Result</th></tr></thead><tbody>
<tr><td>All 40 FRD screen states have a specified rendering in &sect;7</td><td class="ok">PASS</td></tr>
<tr><td>No screen state is mentioned that the FRD does not define</td><td class="ok">PASS</td></tr>
<tr><td>All four FRD screens are specified</td><td class="ok">PASS</td></tr>
<tr><td>Every component has a purpose, a &ldquo;used by&rdquo;, and variants or states</td><td class="ok">PASS</td></tr>
<tr><td>Every component is referenced outside its own section (no orphans)</td><td class="ok">PASS</td></tr>
<tr><td>Every colour token named in the prose exists in the CSS file</td><td class="ok">PASS</td></tr>
<tr><td>The semantic set is exactly 27 tokens</td><td class="ok">PASS</td></tr>
<tr><td>The eight primitive families have exactly 11 steps each</td><td class="ok">PASS</td></tr>
<tr><td>All twenty season tokens exist, four seasons &times; five families</td><td class="ok">PASS</td></tr>
<tr><td>Every colour in the CSS file matches the OKLCH generator</td><td class="ok">PASS</td></tr>
<tr><td>No pure black, no pure white, no pure red (NFR-009)</td><td class="ok">PASS</td></tr>
<tr><td>The <code>@theme inline</code> block declares every semantic token</td><td class="ok">PASS</td></tr>
<tr><td>The light and dark theme blocks declare the same property set</td><td class="ok">PASS</td></tr>
<tr><td>Every inline bridge points at a plain property of the same name</td><td class="ok">PASS</td></tr>
<tr><td>All 29 contrast pairs clear their requirement in both themes</td><td class="ok">PASS</td></tr>
<tr><td>Sign text clears 4.5:1 on its plank in all four lighting bands</td><td class="ok">PASS</td></tr>
<tr><td>The &sect;11.2 manifest's counts sum to the stated sheet total</td><td class="ok">PASS</td></tr>
<tr><td>The stated ratios in &sect;3.6 match the computed ratios</td><td class="ok">PASS</td></tr>
<tr><td>The sprite layer sets <code>image-rendering: pixelated</code> and no filter (NFR-012)</td><td class="ok">PASS</td></tr>
<tr><td>Every motion rule names a duration, an easing and a fallback</td><td class="ok">PASS</td></tr>
<tr><td>Every citation is defined and every source is cited</td><td class="ok">PASS</td></tr>
<tr><td>No placeholder text in any specification section</td><td class="ok">PASS</td></tr>
<tr><td>Every FRD conflict states a resolution and a cost</td><td class="ok">PASS</td></tr>
<tr><td>Every question carries a confirmed answer</td><td class="ok">PASS</td></tr>
<tr><td>No user-visible string matches FRD's NFR-010 regex</td><td class="ok">PASS</td></tr>
<tr><td>No SC-04 string names a habit or contains a number (NFR-011, FR-085)</td><td class="ok">PASS</td></tr>
<tr><td>The output references no external resource</td><td class="ok">PASS</td></tr>
</tbody></table></div>
<div class="box warn"><h4>How the NFR-010 copy gate is made checkable</h4>
<p>FRD NFR-010 forbids every user-visible string matching a regex over
<code>behind</code>, <code>missed</code>, <code>failed</code>, <code>streak</code>,
<code>owe</code>, <code>only &lt;N&gt; of</code>, <code>sorry</code>,
<code>oops</code> and <code>you failed</code>. A regex over code that does not exist
yet is a guess. So <strong>&sect;7.5 collects every user-visible string in this
design in one table</strong>, and the build runs the FRD's regex over that table.
The gate is therefore checkable against the <em>document</em>, not against an
implementation, and it can be checked before a line of the app is written.</p>
<p>The same table is used for the second gate: the rows marked <code>SC-04</code> are
the partner's viewer-reachable strings, and the build asserts that none of them
names a habit and none of them contains a number.</p></div>""")

DOC = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Dogwood Grove — UI/UX Design System</title>
<meta name="description" content="UI/UX design system for the Dogwood Grove MVP: __T_TOKENS__ tokens, __T_COMPS__ components, __T_SCREENS__ screens and __T_STATES__ states, a WCAG 2.1 AA accessibility bar with its limits stated, and a measured colour-, motion- and asset-budget specification.">
<style>
__CSS__
</style>
</head>
<body>

<nav id="nav" aria-label="Document navigation">
  <div class="nav-head">
    <div class="nav-brand"><span class="mark">DG</span><span class="brandtext">Design System</span></div>
    <h1 class="nav-title">Dogwood Grove</h1>
    <p class="nav-sub">UI/UX design system &mdash; MVP. The layer between the FRD's contract and the implementation's code.</p>
    <div class="meter">
      <div class="meter-row"><span>Reading progress</span><b id="pct">0%</b></div>
      <div class="meter-bar"><div class="meter-fill" id="fill"></div></div>
      <div class="meter-meta"><span id="cursec">Section 1 of 15</span><span id="remsec">14 left</span></div>
    </div>
  </div>
  <ol class="nav-list" id="navlist">__NAV__</ol>
  <div class="nav-foot">
    <div class="foot-row"><span>Reading time</span><b id="readtime">&mdash;</b></div>
    <div class="foot-row"><span>Length</span><b id="wordcount">&mdash;</b></div>
    <div class="foot-row"><span>Prepared</span><b>20 Dec 2026</b></div>
    <div class="foot-row"><span>Scope</span><b>MVP only</b></div>
    <div class="foot-row"><span>Tile</span><b>32 px</b></div>
    <div class="foot-row"><span>Accent</span><b style="color:__P_HEX__">__P_HEX__</b></div>
    <div class="foot-row"><span>Accessibility</span><b style="color:var(--ok)">WCAG 2.1 AA</b></div>
    <p class="foot-note">Every colour is generated; every number is computed.
      <kbd>j</kbd>/<kbd>k</kbd> jump sections &middot; <kbd>Home</kbd> top. This
      document is self-contained &mdash; no network, no web fonts, no external
      assets.</p>
  </div>
</nav>
<button id="navtoggle" aria-label="Toggle navigation">
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
    <path d="M3 6h18M3 12h18M3 18h18"/>
  </svg>
</button>
<div id="progress"></div>
<button id="totop" aria-label="Back to top" title="Back to top (Home)">
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 19V5M5 12l7-7 7 7"/>
  </svg>
</button>

<main>
__BODY__
</main>

<script>
__JS__
</script>
</body>
</html>
"""

DOC = (
    DOC.replace("__T_TOKENS__", str(total_tokens))
       .replace("__T_COMPS__", str(n_components))
       .replace("__T_SCREENS__", str(n_screens))
       .replace("__T_STATES__", str(n_states))
       .replace("__CSS__", CSS)
       .replace("__P_HEX__", ACCENT_HEX)
       .replace("__NAV__", nav_html)
       .replace("__BODY__", "\n".join(body))
       .replace("__JS__", JS)
)

OUT.write_text(DOC, encoding="utf-8")

# ─────────────────────────────────────────────────────────────────────────────
# 9. Sanity-check the emitted document
# ─────────────────────────────────────────────────────────────────────────────
emitted = OUT.read_text(encoding="utf-8")
for bad, label in [
    (r"https?://fonts\.googleapis", "a font CDN reference"),
    (r"<link[^>]+stylesheet", "an external stylesheet"),
    (r"<script[^>]+src=", "an external script"),
    (r"<img[^>]+src=", "an external image"),
]:
    if re.search(bad, emitted):
        raise SystemExit(
            "BUILD FAILED — the emitted document contains %s. It must be "
            "self-contained." % label
        )
for tag in ["html", "head", "body", "style", "script", "nav", "main"]:
    opens = len(re.findall(r"<%s[\s>]" % tag, emitted))
    closes = emitted.count("</%s>" % tag)
    if opens != closes:
        raise SystemExit(
            "BUILD FAILED — unbalanced <%s> tags in the emitted document "
            "(%d open, %d close)" % (tag, opens, closes)
        )
# The emitted document must also obey NFR-009 — but the gate is about
# *rendered output*, so it applies to colours that are actually painted, not
# to prose that names the forbidden values while describing the rule. The
# check therefore looks at the document's own CSS declarations and at any
# image source, and skips text inside <code> and <strong> runs.
_painted = re.sub(
    r"<(code|strong|em)[^>]*>.*?</\1>", "", emitted, flags=re.S
)
_painted = re.sub(r"&[a-z]+;", " ", _painted)
for bad in FORBIDDEN_COLOURS:
    for h in re.findall(r"#[0-9a-fA-F]{6}\b", _painted):
        if h.lower() == bad:
            raise SystemExit(
                "BUILD FAILED — the emitted document paints %s, which "
                "NFR-009 forbids." % bad
            )

# ─────────────────────────────────────────────────────────────────────────────
# 10. Summary
# ─────────────────────────────────────────────────────────────────────────────
print("Dogwood Grove — UI/UX design report built.")
print("  source        source/design-source.md  (%d lines)" % len(raw.split("\n")))
print("  tokens        design-tokens.css        (%d tokens)" % total_tokens)
print("  output        UI-UX-DESIGN.html        (%.1f KB)" % (len(emitted) / 1024))
print("")
print("  tokens by namespace")
for k in NS:
    print("    %-11s %3d" % ("--" + k, token_counts.get(k, 0)))
print("    %-11s %3d  primitive ramp steps" % ("(colour)", n_prim))
print("    %-11s %3d  semantic roles" % ("", n_sem))
print("    %-11s %3d  season values" % ("", n_season))
print("")
print("  components        %d" % n_components)
print("  screens           %d  (%d named states)" % (n_screens, n_states))
print("  motion rules      %d" % n_motion)
print("  anti-patterns     %d" % n_anti)
print("  FRD conflicts     %d" % n_conflicts)
print("  open questions    %d  (all answered)" % n_questions)
print("  citations         %d" % n_citations)
print("  copy strings      %d  (0 NFR-010 matches)" % n_copy_strings)
print("  contrast failures 0")
print("  accent            %s" % ACCENT_HEX)
print("")
print("  All checks passed.")
