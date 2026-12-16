#!/usr/bin/env python3
"""
Build the Dogwood Grove stack-recommendation artifact from its HTML source.

    source/report-source.html  ->  STACK-RECOMMENDATION.html

Paths are resolved relative to this script, so the research folder can live
anywhere in the repo and be moved without breaking the build.

The build is a guard, not a formatter. It refuses to emit the document if the
source is malformed:

  * a missing or mis-titled section (the twelve required sections, in order)
  * a section with no meaningful content
  * a per-layer analysis with fewer than three candidates, or with no
    recommendation, no "what would change the pick", or no AI-agent
    implementability score
  * a URL used in the text that is not defined in the §12 bibliography
  * a bibliography entry never cited, or with no URL
  * a link in the body that is not preceded by a [src]/[source] marker
  * a requirement row missing from §2, or one that no longer states its
    hard constraint
  * a free-tier figure in §4 that contradicts the figures quoted elsewhere
  * a placeholder left in the prose (TODO, TBD, FIXME, lorem ipsum, ...)
  * a wall in §9 that is not argued, or that does not state the minimum
    relaxation required
  * an attempt to change the product rather than the stack
  * an output that would reference an external resource
  * an output that is not self-contained (no network requests, no web fonts)

A build that produces a plausible-looking but wrong document is worse than a
build that fails.

No external dependencies: Python standard library only. No network at build time.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "source" / "report-source.html"
OUT = ROOT / "STACK-RECOMMENDATION.html"

# ─────────────────────────────────────────────────────────────────────────────
# 0. Preconditions
# ─────────────────────────────────────────────────────────────────────────────
if not SRC.exists():
    raise SystemExit("missing pristine source: " + str(SRC))

raw = SRC.read_text(encoding="utf-8")

# ─────────────────────────────────────────────────────────────────────────────
# 1. Section extraction — the twelve sections, in order, with exact titles
# ─────────────────────────────────────────────────────────────────────────────
EXPECTED_SECTIONS = [
    ("s1",  "1. v1 findings → the actual constraints"),
    ("s2",  "2. Requirements snapshot &amp; assumptions"),
    ("s3",  "3. Per-layer analysis"),
    ("s4",  "4. Zero-cost verification table"),
    ("s5",  "5. Decision matrix"),
    ("s6",  "6. Final recommended stack"),
    ("s7",  "7. Runner-up stack"),
    ("s8",  "8. Tradeoffs &amp; risks I'm accepting"),
    ("s9",  "9. Constraint conflicts &amp; walls"),
    ("s10", "10. Rejected options"),
    ("s11", "11. Decisions taken"),
    ("s12", "12. Sources"),
]

_h2 = list(re.finditer(r'<h2 id="(s\d+)">(.*?)</h2>', raw, re.S))
if len(_h2) != len(EXPECTED_SECTIONS):
    raise SystemExit(
        "BUILD FAILED — expected %d top-level sections, found %d"
        % (len(EXPECTED_SECTIONS), len(_h2))
    )

sections = {}
for i, m in enumerate(_h2):
    sid = m.group(1)
    title = re.sub(r"<[^>]+>", "", m.group(2)).strip()
    start = m.end()
    end = _h2[i + 1].start() if i + 1 < len(_h2) else len(raw)
    sections[sid] = {"title": title, "body": raw[start:end]}

for sid, expected_title in EXPECTED_SECTIONS:
    if sid not in sections:
        raise SystemExit("BUILD FAILED — missing section %s" % sid)
    got = sections[sid]["title"]
    if got != expected_title:
        raise SystemExit(
            "BUILD FAILED — section %s is titled %r, expected %r"
            % (sid, got, expected_title)
        )

# The section order must be exactly the order above.
_order = [m.group(1) for m in _h2]
if _order != [s for s, _ in EXPECTED_SECTIONS]:
    raise SystemExit(
        "BUILD FAILED — sections are out of order: %s" % ", ".join(_order)
    )

# Every section must have real content.
for sid, title in EXPECTED_SECTIONS:
    if len(sections[sid]["body"].strip()) < 1200:
        raise SystemExit(
            "BUILD FAILED — section %s (%s) has no meaningful content (%d chars)"
            % (sid, title, len(sections[sid]["body"].strip()))
        )

# ─────────────────────────────────────────────────────────────────────────────
# 2. Bibliography integrity
#    Every entry carries a URL; every URL used in the text is defined in the
#    bibliography; every bibliography entry is cited inline.
# ─────────────────────────────────────────────────────────────────────────────
bib_body = sections["s12"]["body"]
_bib_lis = [m for m in re.finditer(r"<li>(.*?)</li>", bib_body, re.S)
            if 'href="http' in m.group(1)]
bib_entries = []
for m in _bib_lis:
    title = re.sub(r"<[^>]+>", " ", m.group(1))
    title = re.sub(r"\s+", " ", title).strip()
    bib_entries.append((len(bib_entries) + 1, title, m.group(1)))

if len(bib_entries) < 20:
    raise SystemExit(
        "BUILD FAILED — expected at least 20 bibliography entries, found %d"
        % len(bib_entries)
    )

# Every bibliography entry must carry a URL.
for n, title, content in bib_entries:
    if "http" not in content:
        raise SystemExit(
            "BUILD FAILED — bibliography entry %d has no URL" % n
        )

body_urls = set(re.findall(r'href="(https?://[^"]+)"', raw))
bib_urls = set()
for _n, _t, content in bib_entries:
    bib_urls.update(re.findall(r'href="(https?://[^"]+)"', content))

undefined = sorted(body_urls - bib_urls)
if undefined:
    raise SystemExit(
        "BUILD FAILED — URL(s) used in the text but not defined in the "
        "bibliography: %s" % "; ".join(undefined[:6])
    )

# Every bibliography entry must be referenced by a citation marker in the body.
# A bibliography entry that is never cited is padding, and padding in a source
# list is how a document starts to look authoritative without being so.
body_without_bib = raw[: raw.index('<h2 id="s12">')]
uncited = []
for n, title, content in bib_entries:
    urls = re.findall(r'href="(https?://[^"]+)"', content)
    if not any(u in body_without_bib for u in urls):
        uncited.append("entry %d (%s)" % (n, title[:60]))

if uncited:
    raise SystemExit(
        "BUILD FAILED — bibliography entr(ies) never cited inline: %s"
        % "; ".join(uncited)
    )

used_sources = len(bib_entries)

# ─────────────────────────────────────────────────────────────────────────────
# 3. Citation-marker discipline
#    The house style puts the marker inside the link: <a href="…">[src]</a>.
#    A link in the body that has no marker is a claim without attribution.
#    "[src, secondary]" marks a claim whose source is not a primary document.
# ─────────────────────────────────────────────────────────────────────────────
_CITE_RE = re.compile(
    r'<a href="(https?://[^"]+)"[^>]*>\s*\[(?:src|source)(?:,\s*secondary)?\]\s*</a>')
_marker_count = len(_CITE_RE.findall(raw))
if _marker_count < 40:
    raise SystemExit(
        "BUILD FAILED — expected at least 40 inline [src]/[source] citation "
        "markers, found %d" % _marker_count
    )

_body_only = body_without_bib
_paragraphs = re.findall(r"<(p|li|td|blockquote|h4|h5)[^>]*>(.*?)</\1>",
                          _body_only, re.S)
_unmarked = []
for _tag, content in _paragraphs:
    for _m in re.finditer(r'<a href="(https?://[^"]+)"[^>]*>(.*?)</a>', content, re.S):
        if not re.fullmatch(r"\s*\[(?:src|source)(?:,\s*secondary)?\]\s*",
                            _m.group(2)):
            _unmarked.append(_m.group(1))
if _unmarked:
    raise SystemExit(
        "BUILD FAILED — %d link(s) in the body are not marked as citations "
        "(e.g. %s). Every factual claim about a provider, price or limit must "
        "carry a [src] marker." % (len(_unmarked), _unmarked[0])
    )

# ─────────────────────────────────────────────────────────────────────────────
# 4. Requirements snapshot — the hard constraints must all be present
# ─────────────────────────────────────────────────────────────────────────────
REQ_IDS = ["C%d" % i for i in range(1, 19)]
_req_rows = re.findall(r"<tr><td>(C\d+)</td><td>(.+?)</td>", sections["s2"]["body"])
_req_found = {c for c, _ in _req_rows}
_missing_req = [c for c in REQ_IDS if c not in _req_found]
if _missing_req:
    raise SystemExit(
        "BUILD FAILED — §2 is missing requirement rows: %s" % ", ".join(_missing_req)
    )
if len(_req_rows) != len(REQ_IDS):
    raise SystemExit(
        "BUILD FAILED — §2 must list exactly %d requirements, found %d"
        % (len(REQ_IDS), len(_req_rows))
    )

for c, desc in _req_rows:
    if len(desc) < 30:
        raise SystemExit(
            "BUILD FAILED — requirement %s has no meaningful description" % c
        )

# The specific hard constraints the brief names must be present verbatim.
MUST_STATE = [
    ("C1", "0.00"),
    ("C2", "hard stop"),
    ("C3", "app store"),
    ("C4", "No accounts"),
    ("C5", "Online-first"),
    ("C6", "fetch-on-load"),
    ("C7", "separate structures"),
    ("C8", "idempotent"),
    ("C9", "2s"),
    ("C10", "export"),
    ("C11", "Push"),
    ("C12", "One tap"),
    ("C13", "paid dependency"),
    ("C14", "AI-agent implementability"),
    ("C15", "One stack"),
    ("C16", "Scale"),
    ("C17", "writes nothing"),
    ("C18", "read-only"),
]
for cid, phrase in MUST_STATE:
    row = re.search(r"<tr><td>%s</td><td>(.+?)</td>" % cid, sections["s2"]["body"], re.S)
    if not row or phrase.lower() not in row.group(1).lower():
        raise SystemExit(
            "BUILD FAILED — requirement %s in §2 must state %r" % (cid, phrase)
        )

# And the phrases must be present in the raw §2 rows themselves — a guard
# against a well-meaning edit that softens "No accounts" to "Few accounts".
# Where the constraint IS the leading phrase, the check is on the first
# words, because that is where the softening happens. Where the phrase
# appears mid-sentence, the check is on presence.
for cid, lead, mode in [
    ("C4", "no accounts", "start"),
    ("C5", "online-first", "start"),
    ("C6", "fetch-on-load", "any"),
    ("C13", "no paid dependency", "start"),
    ("C17", "writes nothing", "any"),
    ("C18", "read-only", "any"),
]:
    row = re.search(r"<tr><td>%s</td><td>(.+?)</td>" % cid, sections["s2"]["body"], re.S)
    if not row:
        raise SystemExit("BUILD FAILED — requirement %s is missing from §2" % cid)
    text = re.sub(r"<[^>]+>", "", row.group(1)).strip().lower()
    _ok = (text.startswith(lead) if mode == "start" else (lead in text))
    if not _ok:
        raise SystemExit(
            "BUILD FAILED — requirement %s in §2 now reads %r. It must state "
            "%r. The hard constraints are fixed by the product research and "
            "the stack must not relax them." % (cid, text[:60], lead)
        )

# ─────────────────────────────────────────────────────────────────────────────
# 5. Per-layer analysis — twelve layers, three candidates each, a
#    recommendation and an implementability score for every one.
# ─────────────────────────────────────────────────────────────────────────────
EXPECTED_LAYERS = [
    "Layer 1 — Frontend framework &amp; rendering model",
    "Layer 2 — Language &amp; type safety",
    "Layer 3 — Styling, sprites &amp; UI components",
    "Layer 4 — Client state, the 2-second rule, and the write path",
    "Layer 5 — Transport: the partner's fetch-on-load view",
    "Layer 6 — Backend / runtime",
    "Layer 7 — Identity, access &amp; the capability token",
    "Layer 8 — Database, projections &amp; idempotency",
    "Layer 9 — The export path (C10): recoverable, human-readable history",
    "Layer 10 — Push notifications for the partner",
    "Layer 11 — PWA, installability &amp; the offline boundary",
    "Layer 12 — Tooling, testing &amp; the CI guard rails",
]
_layers = list(re.finditer(r"<h3>(Layer \d+ — .+?)</h3>", sections["s3"]["body"]))
if len(_layers) != len(EXPECTED_LAYERS):
    raise SystemExit(
        "BUILD FAILED — expected %d layers in §3, found %d"
        % (len(EXPECTED_LAYERS), len(_layers))
    )
for i, m in enumerate(_layers):
    got = re.sub(r"<[^>]+>", "", m.group(1)).strip()
    # A layer heading may carry a trailing badge (e.g. "Critical layer").
    got = re.sub(r"\s+Critical layer$", "", got).strip()
    if got != EXPECTED_LAYERS[i]:
        raise SystemExit(
            "BUILD FAILED — layer %d is titled %r, expected %r"
            % (i + 1, got, EXPECTED_LAYERS[i])
        )

_layer_blocks = []
for i, m in enumerate(_layers):
    start = m.end()
    end = _layers[i + 1].start() if i + 1 < len(_layers) else len(sections["s3"]["body"])
    _layer_blocks.append((m.group(1), sections["s3"]["body"][start:end]))

for title, block in _layer_blocks:
    # At least three candidates — the recommended one plus two alternatives.
    opts = re.findall(r'<div class="opt(?: win)?">', block)
    if len(opts) < 3:
        raise SystemExit(
            "BUILD FAILED — %r has %d candidate option(s); at least three are "
            "required (one recommended plus two steelmanned alternatives)"
            % (title, len(opts))
        )
    if '<span class="tag t-rec">Recommended</span>' not in block:
        raise SystemExit(
            "BUILD FAILED — %r does not mark a recommended option" % title
        )
    if "Recommendation &amp; reasoning" not in block:
        raise SystemExit(
            "BUILD FAILED — %r has no 'Recommendation &amp; reasoning' block"
            % title
        )
    if "What would have to change" not in block:
        raise SystemExit(
            "BUILD FAILED — %r does not say what would change the pick" % title
        )
    _scores = re.findall(r'<span class="score s\d">(\d)</span>/5', block)
    if len(_scores) != 1:
        raise SystemExit(
            "BUILD FAILED — %r must carry exactly one AI-agent implementability "
            "score, found %d" % (title, len(_scores))
        )
    if not 1 <= int(_scores[0]) <= 5:
        raise SystemExit(
            "BUILD FAILED — %r has an implementability score out of range" % title
        )
    # Each layer must carry a citation marker for its factual claims, OR be
    # explicitly marked as a reasoning-only layer.
    _has_cite = bool(re.search(
        r'<a href="https?://[^"]+"[^>]*>\s*\[(?:src|source)(?:,\s*secondary)?\]\s*</a>',
        block))
    _has_reasoning = bool(re.search(r"\(judgment\)", block))
    if not (_has_cite or _has_reasoning):
        raise SystemExit(
            "BUILD FAILED — %r carries neither a cited source nor an explicit "
            "judgment marker. Every layer must either cite its factual claims "
            "or mark itself as reasoning." % title
        )
    if not _has_cite and "reasoning" not in block.lower():
        raise SystemExit(
            "BUILD FAILED — %r makes no factual claims but does not say so. A "
            "sourced layer and a judgment-only layer must be distinguishable."
            % title
        )

# ─────────────────────────────────────────────────────────────────────────────
# 6. Zero-cost table (§4) — every service row must have a limit, an
#    at-limit behaviour, a card column and an idle column.
# ─────────────────────────────────────────────────────────────────────────────
_zc_rows = re.findall(r"<tr>\s*<td><strong>(.+?)</strong>(.*?)</tr>",
                      sections["s4"]["body"], re.S)
if len(_zc_rows) < 6:
    raise SystemExit(
        "BUILD FAILED — §4 must verify at least 6 services, found %d"
        % len(_zc_rows)
    )
for name, row in _zc_rows:
    if "<td>No</td>" not in row:
        raise SystemExit(
            "BUILD FAILED — §4 row %r does not state that no card is required"
            % name
        )
    if "src" not in row:
        raise SystemExit(
            "BUILD FAILED — §4 row %r carries no source citation" % name
        )
    _cells = row.count("<td>")
    if _cells < 6:
        raise SystemExit(
            "BUILD FAILED — §4 row %r has only %d cells; it must state limits, "
            "at-limit behaviour, card requirement and idle usage" % (name, _cells)
        )

# ─────────────────────────────────────────────────────────────────────────────
# 7. Stale-number guard
#    The free-tier numbers quoted in §4 must agree with the numbers quoted
#    in the prose of §3, §6 and the zero-cost table.
# ─────────────────────────────────────────────────────────────────────────────
_TABLE_NUMBERS = {
    "workers_requests_per_day": ("100,000",),
    "workers_cpu_ms": ("10 ms",),
    "d1_rows_read_per_day": ("5 million", "5M"),
    "d1_rows_written_per_day": ("100,000", "100K", "100k"),
    "d1_storage_gb": ("5 GB",),
    "kv_writes_per_day": ("1,000",),
}
for key, expecteds in _TABLE_NUMBERS.items():
    if not any(e in sections["s4"]["body"] for e in expecteds):
        raise SystemExit(
            "BUILD FAILED — §4 no longer states %s = %s. The free-tier figures "
            "have drifted; re-verify against the provider documentation."
            % (key, " / ".join(expecteds))
        )

# The same figures must not be contradicted anywhere in the document.
_contradictions = [
    (r"1,000,000 requests/day", "the Workers daily request cap"),
    (r"100,000 requests/month", "the Workers daily request cap"),
    (r"50,000 rows read/day", "the D1 rows-read cap"),
    (r"5 GB/month storage", "the D1 storage cap"),
]
for pattern, what in _contradictions:
    hits = re.findall(pattern, raw)
    if hits:
        raise SystemExit(
            "BUILD FAILED — the document quotes %r in %d place(s), which "
            "contradicts %s. The token/limit table and the prose must agree."
            % (pattern, len(hits), what)
        )

if "$0.00 / month" not in sections["s6"]["body"]:
    raise SystemExit(
        "BUILD FAILED — §6 must state the total cost as $0.00 / month"
    )
if "$0.00/month" not in raw:
    raise SystemExit(
        "BUILD FAILED — the document must state the $0.00/month guarantee"
    )

# ─────────────────────────────────────────────────────────────────────────────
# 8. Constraint-conflict section (§9) — every wall must be argued, and at
#    least one must be a product decision for the owner.
# ─────────────────────────────────────────────────────────────────────────────
_walls = re.findall(r'<h4>Wall (\d+) — (.+?)</h4>', sections["s9"]["body"])
if len(_walls) < 3:
    raise SystemExit(
        "BUILD FAILED — §9 must name at least 3 constraint conflicts, found %d"
        % len(_walls)
    )
if [w[0] for w in _walls] != [str(i + 1) for i in range(len(_walls))]:
    raise SystemExit(
        "BUILD FAILED — §9 wall numbers must be Wall 1..Wall N with no gaps"
    )
_owner_decisions = 0
for num, title in _walls:
    m = re.search(
        r'<h4>Wall %s — .+?</h4>(.*?)(?=<div class="box|\Z)' % num,
        sections["s9"]["body"], re.S)
    block = m.group(1) if m else ""
    if len(block.strip()) < 300:
        raise SystemExit(
            "BUILD FAILED — Wall %s in §9 is not argued (too short)" % num
        )
    if "conflict" not in block.lower():
        raise SystemExit(
            "BUILD FAILED — Wall %s in §9 does not state the conflict" % num
        )
    if "Product decision required" in title:
        _owner_decisions += 1
    elif "Resolved by the owner" in title:
        # A wall the owner settled must stay attributed, so a later reader can
        # tell a product decision from a technical resolution.
        _owner_decisions += 1
    # A wall may be resolved by the stack (a technical resolution) or by the
    # owner (a product decision). Either way it must say which, so a reader
    # can tell a default from a choice.
    if "Resolved by the owner" not in title and "Resolved" not in title:
        raise SystemExit(
            "BUILD FAILED — Wall %s in §9 does not say how it was resolved. "
            "A wall must be marked resolved by the stack or resolved by the "
            "owner, so a reader can tell a decision from a default." % num
        )

if _owner_decisions < 1:
    raise SystemExit(
        "BUILD FAILED — §9 must contain at least one wall that is explicitly a "
        "product decision for the owner. Where a stack choice forces a "
        "product change, it must be surfaced, not decided silently."
    )

# A wall resolved by the owner must record what the decision cost, so the
# trade is visible rather than implied.
for _num, _title in _walls:
    if "Resolved by the owner" not in _title:
        continue
    _wm = re.search(
        r'<h4>Wall %s — .+?</h4>(.*?)(?=<div class="box|\Z)' % _num,
        sections["s9"]["body"], re.S)
    _wb = _wm.group(1) if _wm else ""
    # The wall must carry an EXPLICIT cost statement, not merely the word
    # "cost" somewhere. A heading like "What this costs." is the marker.
    if not re.search(r"what this costs?\b", _wb, re.I):
        raise SystemExit(
            "BUILD FAILED — Wall %s in §9 was resolved by the owner but does "
            "not carry an explicit 'What this costs' statement. A choice with "
            "no recorded trade-off reads as a default." % _num
        )
    if not re.search(r"minimum relaxation required", _wb, re.I):
        raise SystemExit(
            "BUILD FAILED — Wall %s in §9 does not state the minimum "
            "relaxation its resolution required." % _num
        )

# Wall 1 concerns the live view, which the owner has CLOSED permanently. It
# must keep saying so. "Deferred" and "closed" are different claims, and
# silently turning one into the other is how a decision that was never
# revisited comes to look like one that was.
# (Wall 3 is about the decorations, which ARE genuinely deferred — D12 — so
# it is deliberately exempt.)
_w1 = re.search(
    r'<h4>Wall 1 — .+?</h4>(.*?)(?=<div class="box|\Z)',
    sections["s9"]["body"], re.S)
if _w1 and re.search(r"\bdeferred\b", _w1.group(1), re.I):
    raise SystemExit(
        "BUILD FAILED — Wall 1 in §9 says the live view was 'deferred'. The "
        "owner has closed it permanently, so the document must say so. If it "
        "is genuinely deferred, D13 must say that instead — the two must not "
        "drift apart."
    )

_relax = re.findall(r"[Mm]inimum relaxation required", sections["s9"]["body"])
if len(_relax) < len(_walls):
    raise SystemExit(
        "BUILD FAILED — every wall in §9 must state the minimum relaxation "
        "required (%d of %d do)" % (len(_relax), len(_walls))
    )

# ─────────────────────────────────────────────────────────────────────────────
# 9. Decisions taken (§11) — D1..Dn, each with a commitment and a note
# ─────────────────────────────────────────────────────────────────────────────
_dec_rows = re.findall(
    r"<tr>\s*<td>\s*<strong>(D\d+)</strong>\s*</td>\s*<td>(.+?)</td>",
    sections["s11"]["body"], re.S)
if len(_dec_rows) < 10:
    raise SystemExit(
        "BUILD FAILED — §11 must record at least 10 decisions, found %d"
        % len(_dec_rows)
    )
_dec_ids = [d for d, _ in _dec_rows]
if _dec_ids != ["D%d" % i for i in range(1, len(_dec_ids) + 1)]:
    raise SystemExit(
        "BUILD FAILED — §11 decision numbers must be D1..D%d with no gaps, got %s"
        % (len(_dec_ids), ", ".join(_dec_ids))
    )

for did, phrase in [
    ("D1", "no custom domain"),
    ("D2", "no realtime"),
    ("D3", "never leaves the server"),
    ("D5", "online-first"),
    ("D6", "export"),
    ("D7", "web push"),
    ("D10", "content gates"),
    ("D12", "writes nothing"),
    ("D13", "no live view, ever"),
]:
    row = re.search(
        r"<td>\s*<strong>%s</strong>\s*</td>\s*<td>(.+?)</td>" % did,
        sections["s11"]["body"], re.S)
    if not row or phrase.lower() not in row.group(1).lower():
        raise SystemExit(
            "BUILD FAILED — decision %s in §11 must state %r" % (did, phrase)
        )

# D13 is a closed decision, not a deferral. Its own row must keep saying so.
# (D12 — the decorations — IS genuinely deferred, so only D13 is checked.)
_d13_row = re.search(
    r"<tr>\s*<td>\s*<strong>D13</strong>\s*</td>(.*?)</tr>",
    sections["s11"]["body"], re.S)
if _d13_row:
    _d13_cells = re.findall(r"<td[^>]*>(.*?)</td>", _d13_row.group(1), re.S)
    _d13_text = " ".join(re.sub(r"<[^>]+>", " ", c) for c in _d13_cells)
    if re.search(r"\bdeferred\b", _d13_text, re.I):
        raise SystemExit(
            "BUILD FAILED — D13 says the live view is deferred. The owner has "
            "closed it permanently, so the decision table must not describe it "
            "as a deferral."
        )
    # The permanence must be stated in the NOTES column, not just the
    # headline — a decision cell reading "No live view, ever" is the summary;
    # the notes must record that it is foreclosed permanently, so nobody
    # later reads "for now" into it.
    _d13_notes = _d13_cells[-1] if _d13_cells else ""
    if not re.search(r"\bpermanently\b|\bforever\b|\bnever\b", _d13_notes, re.I):
        raise SystemExit(
            "BUILD FAILED — D13's notes must state that the live view is "
            "foreclosed permanently (not 'for now'), so a later reader "
            "cannot mistake it for something still on the table."
        )

# ─────────────────────────────────────────────────────────────────────────────
# 10. Rejected options (§10) — at least fifteen, each with a reason
# ─────────────────────────────────────────────────────────────────────────────
_rej = re.findall(r"<tr><td><strong>(.+?)</strong></td><td>(.+?)</td><td>(.+?)</td>",
                  sections["s10"]["body"], re.S)
if len(_rej) < 15:
    raise SystemExit(
        "BUILD FAILED — §10 must reject at least 15 options, found %d"
        % len(_rej)
    )
for name, _cat, reason in _rej:
    if len(reason.strip()) < 60:
        raise SystemExit(
            "BUILD FAILED — rejected option %r has no real reason given"
            % name
        )

for must in ["Durable Objects", "Firebase", "Vercel", "Supabase", "OneSignal",
             "React Native", "NextAuth", "Zustand", "Fly.io", "Prisma"]:
    if not any(must.lower() in name.lower() for name, _, _ in _rej):
        raise SystemExit(
            "BUILD FAILED — §10 does not reject %r" % must
        )

# ─────────────────────────────────────────────────────────────────────────────
# 11. Runner-up (§7) and final stack (§6)
# ─────────────────────────────────────────────────────────────────────────────
if not re.search(r"runner-up", sections["s7"]["body"], re.I):
    raise SystemExit("BUILD FAILED — §7 must name the runner-up stack")
if "Why I still don't recommend it" not in sections["s7"]["body"]:
    raise SystemExit(
        "BUILD FAILED — §7 must say why the runner-up is not the recommendation"
    )
if "Prefer the runner-up when" not in sections["s7"]["body"]:
    raise SystemExit(
        "BUILD FAILED — §7 must state the conditions under which the runner-up "
        "would be preferred"
    )
_stack_rows = re.findall(r"<tr><td><strong>(.+?)</strong></td><td>", sections["s6"]["body"])
if len(_stack_rows) < 12:
    raise SystemExit(
        "BUILD FAILED — §6 must specify at least 12 stack layers, found %d"
        % len(_stack_rows)
    )
for needed in ["Language", "Frontend framework", "Transport", "Backend",
               "Database", "Identity", "Push", "Hosting", "Testing"]:
    if not any(needed.lower() in r.lower() for r in _stack_rows):
        raise SystemExit(
            "BUILD FAILED — §6 does not specify the %s layer" % needed
        )

# ─────────────────────────────────────────────────────────────────────────────
# 12. Decision matrix (§5) — every layer must be scored
# ─────────────────────────────────────────────────────────────────────────────
_mat_rows = re.findall(r"<td><strong>(\d+\. [^<]+)</strong></td>", sections["s5"]["body"])
if len(_mat_rows) < 10:
    raise SystemExit(
        "BUILD FAILED — §5 must score at least 10 layers, found %d"
        % len(_mat_rows)
    )
for m in _mat_rows:
    if not re.match(r"^\d+\.\s", m):
        raise SystemExit(
            "BUILD FAILED — decision matrix row %r has no number" % m
        )
if len(re.findall(r'<span class="tag t-rec">WIN</span>', sections["s5"]["body"])) < 10:
    raise SystemExit(
        "BUILD FAILED — §5 must name a winning option for every scored layer"
    )

# ─────────────────────────────────────────────────────────────────────────────
# 13. Placeholder guard — the prose must not contain drafting artefacts
# ─────────────────────────────────────────────────────────────────────────────
# The edit-instruction comment at the top of the source names the drafting
# artefacts the guard rejects. Exclude it, or the guard would flag its own
# documentation.
_prose = re.sub(r"<!--.*?-->", "", raw, flags=re.S)

PLACEHOLDERS = [
    (r"\bTODO\b", "TODO"),
    (r"\bTBD\b", "TBD"),
    (r"\bFIXME\b", "FIXME"),
    (r"\bXXX\b", "XXX"),
    (r"\blorem ipsum\b", "lorem ipsum"),
    (r"(?<!not a )\bplaceholder\b", "the word 'placeholder' used as a drafting marker"),
    (r"\bcoming soon\b", "coming soon"),
    (r"\bto be determined\b", "to be determined"),
    (r"\[insert ", "[insert …]"),
    (r"\{\{.*?\}\}", "a template placeholder"),
]
for pattern, label in PLACEHOLDERS:
    hits = re.findall(pattern, _prose, re.I)
    if hits:
        raise SystemExit(
            "BUILD FAILED — the source contains %d instance(s) of %s. The "
            "document must be finished prose." % (len(hits), label)
        )

# ─────────────────────────────────────────────────────────────────────────────
# 14. Reasoning must be marked as reasoning
# ─────────────────────────────────────────────────────────────────────────────
_judgement = len(re.findall(r"\(judgment\)", raw))
if _judgement < 10:
    raise SystemExit(
        "BUILD FAILED — expected at least 10 explicitly marked reasoning "
        "claims, found %d. Facts and judgment must not be blended." % _judgement
    )

# ─────────────────────────────────────────────────────────────────────────────
# 15. The brief's non-negotiables must be visible in the prose
# ─────────────────────────────────────────────────────────────────────────────
MUST_APPEAR = [
    ("fail closed", "the fail-closed requirement"),
    ("$0.00", "the zero-cost claim"),
    ("workers.dev", "the free subdomain decision"),
    ("Home Screen", "the iOS Home Screen push requirement"),
    ("projection", "the projection separation"),
    ("idempotent", "the idempotency requirement"),
    ("rolling window", "the 7-day rolling window reference"),
    ("fetch-on-load", "the fetch-on-load transport"),
    ("no accounts", "the no-accounts constraint"),
    ("app store", "the no-app-store constraint"),
]
for phrase, what in MUST_APPEAR:
    if phrase.lower() not in raw.lower():
        raise SystemExit(
            "BUILD FAILED — the document never mentions %s (%r). It is a "
            "hard constraint of the brief and must be visible in the prose."
            % (what, phrase)
        )

if not re.search(r"no websocket|no polling|no long-polling", raw, re.I):
    raise SystemExit(
        "BUILD FAILED — the document must state that realtime is absent "
        "(no websocket, no polling, no long-polling)"
    )

# ─────────────────────────────────────────────────────────────────────────────
# 16. The document must not redesign the game. It may not introduce a
#     mechanic, change the habit set, or relax a hard constraint that the
#     product research fixed. Where a stack choice would force a product
#     change, that belongs in §9 as a named conflict.
# ─────────────────────────────────────────────────────────────────────────────
FORBIDDEN_PRODUCT_CHANGES = [
    (r"\b(?:we will|we should|let's|might)\s+add\s+(?:a |an |the )?"
     r"(?:leaderboard|streak|points?|coins?|currency|badges?|troph(?:y|ies)|"
     r"XP|levels?|ranks?|loot box|gacha)\b",
     "a new game mechanic"),
    (r"\badd (?:a |an )?(?:currency|coins?|score|points) (?:system|mechanic)\b",
     "a currency or score system"),
    (r"\bsixth core habit\b", "a sixth core habit"),
    (r"\b(?:change|changing|changed) the habit set\b", "a changed habit set"),
    (r"\b(?:restore|reintroduce|bring back) (?:the )?rigid streak\b",
     "a rigid streak"),
    (r"\bmake the (?:garden|partner's view) live\b", "a live garden"),
    (r"\bintroduce (?:a |an )?(?:leaderboard|ranking|scoreboard)\b",
     "a leaderboard"),
]
for pattern, what in FORBIDDEN_PRODUCT_CHANGES:
    if re.search(pattern, _prose, re.I):
        raise SystemExit(
            "BUILD FAILED — the document appears to change the product (%s). "
            "This document decides how the thing is built, not what it is. A "
            "product change belongs in §9 as a named conflict." % what
        )

# ─────────────────────────────────────────────────────────────────────────────
# 17. Assemble the output
# ─────────────────────────────────────────────────────────────────────────────
body_m = re.search(r'<div class="wrap">\s*(.*)\s*</div>\s*</body>', raw, re.S)
if not body_m:
    raise SystemExit(
        "BUILD FAILED — could not locate the .wrap container in the source"
    )
body = body_m.group(1)

# The old table-of-contents block is replaced by the sidebar navigation.
body = re.sub(r'<div class="toc">.*?</div>\s*(?=<h2)', "", body, flags=re.S)
# The .wrap container spans the whole body; strip exactly the opening tag and
# the matching final closing tag.
_wrap_open = re.search(r'^\s*<div class="wrap">\s*', body)
if _wrap_open:
    body = body[_wrap_open.end():]
    _tail = re.search(r"\s*</div>\s*$", body)
    if _tail:
        body = body[: _tail.start()] + "\n"

if body.count("<div") != body.count("</div>"):
    raise SystemExit(
        "BUILD FAILED — unbalanced div: %d open vs %d close"
        % (body.count("<div"), body.count("</div>"))
    )

# ─────────────────────────────────────────────────────────────────────────────
# 18. The sidebar navigation
# ─────────────────────────────────────────────────────────────────────────────
NAV_ITEMS = [
    ("s1",  "v1 findings → constraints", "What replaces the v1 section"),
    ("s2",  "Requirements &amp; assumptions", "C1–C16, and the assumptions"),
    ("s3",  "Per-layer analysis", "12 layers, candidates &amp; picks"),
    ("s4",  "Zero-cost table", "Limits, cliff behaviour, scale"),
    ("s5",  "Decision matrix", "Scored against the constraints"),
    ("s6",  "Final stack", "The one coherent answer"),
    ("s7",  "Runner-up", "Best alternative &amp; when"),
    ("s8",  "Tradeoffs &amp; risks", "What I am accepting"),
    ("s9",  "Conflicts &amp; walls", "What the owner must decide"),
    ("s10", "Rejected options", "Ruled out &amp; why"),
    ("s11", "Decisions taken", "What was settled, and why"),
    ("s12", "Sources", "Full bibliography"),
]

nav_items = []
for sid, label, sub in NAV_ITEMS:
    nav_items.append(
        '    <li><a href="#%s" data-anchor="%s">'
        '<span class="num">%s</span>'
        '<span class="txt"><span class="lbl">%s</span><span class="sub">%s</span></span>'
        "</a></li>" % (sid, sid, sid[1:], label, sub)
    )

NAV = """
<nav id="nav" aria-label="Document navigation">
  <div class="nav-head">
    <div class="nav-brand"><span class="mark">DG</span><span class="brandtext">Stack Review</span></div>
    <h1 class="nav-title">Dogwood Grove</h1>
    <p class="nav-sub">Constraint-first architecture for a $0.00-forever, no-app-store, no-accounts, fetch-on-load garden habit tracker.</p>
    <div class="meter">
      <div class="meter-row"><span>Reading progress</span><b id="pct">0%</b></div>
      <div class="meter-bar"><div class="meter-fill" id="fill"></div></div>
      <div class="meter-meta"><span id="cursec">Section 1 of 12</span><span id="remsec">11 left</span></div>
    </div>
  </div>
  <ul class="nav-list">
__NAV__
  </ul>
  <div class="nav-foot">
    <div class="foot-row"><span>Length</span><b id="wordcount">—</b></div>
    <div class="foot-row"><span>Sources</span><b>__SOURCES__</b></div>
    <div class="foot-row"><span>Requirements</span><b>18</b></div>
    <div class="foot-row"><span>Layers analysed</span><b>12</b></div>
    <div class="foot-row"><span>Conflicts</span><b>4 resolved</b></div>
    <div class="foot-row"><span>Total cost</span><b style="color:var(--ok)">$0.00 / mo</b></div>
    <div class="foot-row"><span>Prepared</span><b>15 Dec 2026</b></div>
    <p class="foot-note">Every provider claim carries a source URL; reasoning is marked
      <span class="cite">(judgment)</span>. The build fails if a section loses its evidence.
      <kbd>j</kbd>/<kbd>k</kbd> jump sections · <kbd>Home</kbd> top. This document is
      self-contained — no network, no web fonts, no external assets.</p>
  </div>
</nav>
"""

CSS = r"""
/* ═══════════ Design tokens ═══════════ */
:root{
  --bg:#0e1210; --bg-2:#141a17; --panel:#182019; --panel-2:#1f2820; --panel-3:#273128;
  --line:#2b372e; --line-soft:#222c24;
  --t1:#eaf0e8; --t2:#c3cec0; --t3:#8e9c8c; --t4:#657063;
  --accent:#8fc98a; --ok:#6fbf8f; --warn:#e0b96a; --bad:#e08b7d; --purple:#a9a0d4;
  --accent-dim:rgba(143,201,138,.13); --ok-dim:rgba(111,191,143,.13);
  --warn-dim:rgba(224,185,106,.12); --bad-dim:rgba(224,139,125,.12);
  --purple-dim:rgba(169,160,212,.12);
  --fs-micro:.6875rem; --fs-xs:.75rem; --fs-sm:.8125rem; --fs-base:.9375rem;
  --fs-md:1.0625rem; --fs-lg:1.3125rem; --fs-xl:1.625rem; --fs-2xl:2.125rem;
  --sp-1:4px; --sp-2:8px; --sp-3:12px; --sp-4:16px; --sp-5:24px; --sp-6:32px;
  --sp-7:48px; --sp-8:64px;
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
.nav-head{padding:var(--sp-5) var(--sp-5) var(--sp-4);border-bottom:1px solid var(--line);flex:none}
.nav-brand{display:flex;align-items:center;gap:10px;font-size:var(--fs-xs);font-weight:700;
  letter-spacing:.09em;text-transform:uppercase;color:var(--t4);margin-bottom:var(--sp-3)}
.nav-brand .mark{width:22px;height:22px;border-radius:5px;flex:none;
  background:linear-gradient(135deg,var(--accent),var(--ok));display:grid;place-items:center;
  color:#0e1210;font-size:9.5px;font-weight:800;letter-spacing:0}
.nav-brand .brandtext{color:var(--t3)}
.nav-title{font-size:var(--fs-md);font-weight:650;color:var(--t1);line-height:1.3;
  letter-spacing:-.01em;margin:0 0 var(--sp-1)}
.nav-sub{font-size:var(--fs-xs);color:var(--t4);margin:0;line-height:1.45}
.meter{margin-top:var(--sp-4)}
.meter-row{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px;
  font-size:var(--fs-micro);font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--t4)}
.meter-row b{color:var(--t2);font-size:var(--fs-xs);font-variant-numeric:tabular-nums;letter-spacing:0}
.meter-bar{height:4px;background:var(--panel-3);border-radius:99px;overflow:hidden}
.meter-fill{height:100%;width:0;background:linear-gradient(90deg,var(--accent),var(--ok));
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
.nav-list a .txt{min-width:0}
.nav-list a .lbl{display:block;color:var(--t2);font-weight:600}
.nav-list a .sub{display:block;color:var(--t4);font-size:var(--fs-micro);margin-top:1px;font-weight:400;
  line-height:1.35}
.nav-list a.active{background:var(--accent-dim)}
.nav-list a.active .num{color:var(--accent)}
.nav-list a.active .lbl{color:var(--t1)}
.nav-list a.active .sub{color:var(--t3)}
.nav-foot{padding:var(--sp-4) var(--sp-5);border-top:1px solid var(--line);font-size:var(--fs-micro);
  color:var(--t4);line-height:1.5;flex:none}
.nav-foot b{color:var(--t3);font-weight:600}
.nav-foot .foot-row{display:flex;justify-content:space-between;align-items:baseline;gap:var(--sp-3);
  margin-bottom:3px;font-size:var(--fs-micro)}
.nav-foot .foot-note{margin:var(--sp-3) 0 0;padding-top:var(--sp-3);border-top:1px solid var(--line);
  line-height:1.6}
kbd{font-family:var(--mono);font-size:9.5px;background:var(--panel-2);border:1px solid var(--line);
  border-bottom-width:2px;border-radius:3px;padding:1px 4px;color:var(--t3)}

#totop{position:fixed;right:20px;bottom:20px;z-index:110;width:38px;height:38px;border-radius:50%;
  background:var(--panel-2);border:1px solid var(--line);color:var(--t2);display:grid;place-items:center;
  cursor:pointer;opacity:0;pointer-events:none;transform:translateY(8px);
  transition:opacity .18s,transform .18s,background .12s;box-shadow:var(--shadow-panel)}
#totop.show{opacity:1;pointer-events:auto;transform:none}
#totop:hover{background:var(--panel-3);color:var(--t1)}
#navtoggle{display:none;position:fixed;top:12px;left:12px;z-index:130;width:40px;height:40px;
  border-radius:var(--radius-sm);background:var(--panel-3);border:1px solid var(--line);color:var(--t1);
  align-items:center;justify-content:center;cursor:pointer;font-size:1.1rem;line-height:1;
  box-shadow:var(--shadow-panel);transition:left .22s cubic-bezier(.4,0,.2,1),background .12s}
#navtoggle:hover{background:var(--bg-2);border-color:var(--accent);color:var(--accent)}
body.nav-open #navtoggle{left:calc(var(--nav-w) + 12px)}
#navscrim{position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:99;opacity:0;
  pointer-events:none;transition:opacity .22s ease}
body.nav-open #navscrim{opacity:1;pointer-events:auto}

main{margin-left:var(--nav-w);padding:var(--sp-7) var(--sp-7) var(--sp-8);max-width:1220px;
  transition:margin-left .22s cubic-bezier(.4,0,.2,1)}
@media (max-width:1100px){main{padding:var(--sp-6) var(--sp-5) var(--sp-8)}}

h1{font-size:var(--fs-2xl);line-height:1.15;letter-spacing:-.025em;color:var(--t1);
  font-weight:700;margin:0 0 var(--sp-3)}
.sub{color:var(--t3);font-size:var(--fs-md);margin:0 0 var(--sp-5);max-width:min(64ch,34em);line-height:1.5}
.meta{color:var(--t4);font-size:var(--fs-xs);font-family:var(--mono);letter-spacing:-.01em}
h2{font-size:var(--fs-xl);line-height:1.25;letter-spacing:-.02em;color:var(--t1);font-weight:680;
  margin:var(--sp-8) 0 var(--sp-5);padding-bottom:var(--sp-3);border-bottom:1px solid var(--line);
  display:flex;align-items:baseline;gap:var(--sp-3)}
h2 .n{font-family:var(--mono);font-size:var(--fs-md);font-weight:700;color:var(--accent);flex:none}
h2:first-of-type{margin-top:var(--sp-6)}
h3{font-size:var(--fs-lg);line-height:1.3;letter-spacing:-.015em;color:var(--t1);font-weight:650;
  margin:var(--sp-6) 0 var(--sp-3)}
h4{font-size:var(--fs-md);line-height:1.4;color:var(--t1);font-weight:620;margin:var(--sp-5) 0 var(--sp-2)}
h5{font-size:var(--fs-base);color:var(--t1);font-weight:650}
p{margin:0 0 var(--sp-3);max-width:min(72ch,38.5em)}
p:last-child{margin-bottom:0}
strong{color:var(--t1);font-weight:650}
em{color:var(--t2)}
ul,ol{margin:0 0 var(--sp-4);padding-left:var(--sp-5);max-width:80ch}
li{margin-bottom:5px}
li::marker{color:var(--t4)}
code{font-family:var(--mono);font-size:.855em;background:var(--panel-2);padding:1.5px 5px;
  border-radius:4px;border:1px solid var(--line-soft);color:#b6e0b0;
  overflow-wrap:break-word;word-break:break-word}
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
.t-rec{background:var(--ok-dim);color:var(--ok);border:1px solid rgba(111,191,143,.32)}
.t-run{background:var(--accent-dim);color:var(--accent);border:1px solid rgba(143,201,138,.32)}
.t-rej{background:var(--bad-dim);color:var(--bad);border:1px solid rgba(224,139,125,.3)}
.t-warn{background:var(--warn-dim);color:var(--warn);border:1px solid rgba(224,185,106,.3)}
.t-info{background:var(--purple-dim);color:var(--purple);border:1px solid rgba(169,160,212,.3)}

.box{background:var(--panel);border:1px solid var(--line);border-left:3px solid var(--accent);
  border-radius:var(--radius);padding:var(--sp-4) var(--sp-5);margin:var(--sp-4) 0;
  box-shadow:var(--shadow-panel)}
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
.cite{font-size:.8rem;color:var(--t4)}
.src{font-size:var(--fs-sm);line-height:1.6}
.src li{margin-bottom:var(--sp-2)}
.src a{word-break:break-word}
.quote{border-left:3px solid var(--line);padding:2px 0 2px var(--sp-4);margin:var(--sp-3) 0;
  color:var(--t3);font-style:italic;font-size:var(--fs-sm)}

.layer{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);
  padding:var(--sp-5);margin:var(--sp-5) 0;box-shadow:var(--shadow-panel)}
.layer>h3{margin-top:0;display:flex;align-items:center;gap:var(--sp-3);flex-wrap:wrap;
  padding-bottom:var(--sp-3);border-bottom:1px solid var(--line-soft)}
.layer h4{color:var(--t1)}
.opts{display:grid;gap:var(--sp-3);margin:var(--sp-4) 0}
.opt{background:var(--panel-2);border:1px solid var(--line);border-radius:var(--radius-sm);
  padding:var(--sp-4)}
.opt.win{border-color:rgba(111,191,143,.38);
  background:linear-gradient(180deg,rgba(111,191,143,.07),rgba(111,191,143,.015))}
.opt h5{margin:0 0 var(--sp-2);font-size:var(--fs-base);display:flex;align-items:center;
  gap:9px;flex-wrap:wrap;color:var(--t1)}
.opt ul{margin-bottom:0;font-size:var(--fs-sm);padding-left:var(--sp-4)}
.opt li{margin-bottom:5px}
.opt li::marker{color:var(--t4)}
.layer .box{background:var(--bg-2)}
.stack-box{background:linear-gradient(180deg,rgba(143,201,138,.08),rgba(143,201,138,.012));
  border:1px solid rgba(143,201,138,.28);border-radius:var(--radius);
  padding:var(--sp-5);margin:var(--sp-4) 0}
.stack-box h3{margin-top:0;color:var(--accent)}
.score{font-family:var(--mono);font-weight:700;text-align:center;font-size:.95em}
.s5{color:var(--ok)} .s4{color:#8fd48a} .s3{color:var(--warn)} .s2{color:#f0a070} .s1{color:var(--bad)}

.hero-badges{display:flex;gap:var(--sp-2);flex-wrap:wrap;margin:var(--sp-4) 0}
.badge{display:inline-flex;align-items:center;gap:7px;font-size:var(--fs-xs);font-weight:600;
  color:var(--t2);background:var(--panel);border:1px solid var(--line);border-radius:99px;padding:5px 12px}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(168px,1fr));gap:var(--sp-3);margin:var(--sp-5) 0}
.stat{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);padding:var(--sp-4);text-align:left}
.stat .k{font-size:var(--fs-micro);text-transform:uppercase;letter-spacing:.07em;color:var(--t4);font-weight:650}
.stat .v{font-size:var(--fs-lg);font-weight:700;color:var(--t1);margin-top:5px;line-height:1.1;letter-spacing:-.02em}
.stat .d{font-size:var(--fs-xs);color:var(--t3);margin-top:5px;line-height:1.45}
.stat.good .v{color:var(--ok)} .stat.warn .v{color:var(--warn)} .stat.gap .v{color:var(--bad)}

/* ═══════════ Responsive ═══════════ */
@media (max-width:980px){
  #nav{transform:translateX(-100%);transition:transform .22s ease;box-shadow:0 0 40px rgba(0,0,0,.6)}
  body.nav-open #nav{transform:none}
  main{margin-left:0;padding:var(--sp-7) var(--sp-4) var(--sp-8)}
  #navtoggle{display:flex}
  .hero{padding-top:68px}
  h1{font-size:1.75rem} h2{font-size:1.4rem}
  .stats{grid-template-columns:1fr 1fr}
}
@media (max-width:700px){
  html{font-size:18px}
  body{font-size:1rem;line-height:1.68}
  h1{font-size:1.9rem;line-height:1.18}
  h2{font-size:1.45rem;line-height:1.28;gap:var(--sp-2);margin:var(--sp-7) 0 var(--sp-4);
    padding-bottom:var(--sp-2)}
  h3{font-size:1.18rem;line-height:1.35;margin:var(--sp-6) 0 var(--sp-3)}
  h4{font-size:1.05rem}
  .sub{font-size:1rem;line-height:1.55}
  p{max-width:none}
  ul,ol{max-width:none}
  main{padding:var(--sp-6) var(--sp-4) var(--sp-8)}
  .scroll{-webkit-overflow-scrolling:touch;scrollbar-width:thin}
  .scroll table{min-width:34rem}
  th,td{padding:10px 12px}
  .scroll th{position:static}
  code{font-size:.85em}
  pre{padding:var(--sp-3);border-radius:var(--radius-sm)}
  blockquote{padding:var(--sp-1) 0 var(--sp-1) var(--sp-3);margin:var(--sp-3) 0}
  .hero-badges{gap:6px}
  .badge{font-size:.6875rem;padding:4px 10px}
  .stats{grid-template-columns:1fr}
  #navtoggle{width:44px;height:44px}
  #totop{width:44px;height:44px;right:16px;bottom:16px}
  .nav-list a{padding:10px}
}
@media (max-width:560px){
  .stats{grid-template-columns:1fr}
  main{padding:var(--sp-5) var(--sp-3) var(--sp-8)}
  h1{font-size:1.65rem}
  h2{font-size:1.3rem}
}
@media (max-height:760px){
  .nav-sub{display:none}
  .nav-head{padding:var(--sp-4) var(--sp-5) var(--sp-3)}
  .meter{margin-top:var(--sp-3)}
  .nav-foot{padding:var(--sp-3) var(--sp-5)}
  .foot-note{display:none}
}
@media print{
  #nav,#totop,#navtoggle,#navscrim,#progress{display:none !important}
  main{margin:0;max-width:none;padding:0}
  body{background:#fff;color:#111}
}
"""

SCRIPT = r"""
<script>
(function(){
  var nav=document.getElementById('nav');
  var bar=document.getElementById('progress');
  var fill=document.getElementById('fill');
  var pctEl=document.getElementById('pct');
  var curEl=document.getElementById('cursec');
  var remEl=document.getElementById('remsec');
  var wcEl=document.getElementById('wordcount');
  var tog=document.getElementById('navtoggle');
  var top=document.getElementById('totop');

  var links=[].slice.call(document.querySelectorAll('.nav-list a[data-anchor]'));
  var targets=links.map(function(a){return document.getElementById(a.getAttribute('data-anchor'));});
  var TOTAL=targets.length;
  var current=0;

  function highlight(){
    var best=0,bestD=Infinity;
    for(var i=0;i<targets.length;i++){
      if(!targets[i])continue;
      var d=Math.abs(targets[i].getBoundingClientRect().top-90);
      if(d<bestD){bestD=d;best=i}
    }
    if(best===current)return;
    current=best;
    links.forEach(function(a){a.classList.remove('active')});
    if(links[best])links[best].classList.add('active');
    if(curEl)curEl.textContent='Section '+(best+1)+' of '+TOTAL;
    if(remEl)remEl.textContent=(TOTAL-best-1)+' left';
  }

  function onScroll(){
    var h=document.documentElement.scrollHeight-document.documentElement.clientHeight;
    var p=h>0?Math.min(100,Math.max(0,(window.scrollY/h)*100)):0;
    bar.style.width=p+'%';
    if(pctEl)pctEl.textContent=Math.round(p)+'%';
    if(fill)fill.style.width=p+'%';
    top.classList.toggle('show',window.scrollY>420);
  }

  var tick=false;
  function schedule(){
    if(!tick){tick=true;requestAnimationFrame(function(){
      onScroll();highlight();tick=false;
    })}
  }
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule,{passive:true});
  schedule();
  top.addEventListener('click',function(){window.scrollTo({top:0,behavior:'smooth'})});

  var main=document.querySelector('main');
  if(wcEl){
    var words=(main.innerText||'').trim().split(/\s+/).length;
    wcEl.textContent=words.toLocaleString()+' words';
  }

  document.addEventListener('keydown',function(e){
    if(e.target.matches('input,textarea,select'))return;
    var best=0,bestD=Infinity;
    for(var i=0;i<targets.length;i++){
      if(!targets[i])continue;
      var d=Math.abs(targets[i].getBoundingClientRect().top-90);
      if(d<bestD){bestD=d;best=i}
    }
    if(e.key==='j'){e.preventDefault();targets[Math.min(TOTAL-1,best+1)].scrollIntoView({behavior:'smooth'})}
    if(e.key==='k'){e.preventDefault();targets[Math.max(0,best-1)].scrollIntoView({behavior:'smooth'})}
    if(e.key==='Home'){e.preventDefault();window.scrollTo({top:0,behavior:'smooth'})}
  });

  var DRAWER=980;
  function setNav(open){
    document.body.classList.toggle('nav-open',open);
    tog.setAttribute('aria-expanded',open?'true':'false');
  }
  tog.addEventListener('click',function(){setNav(!document.body.classList.contains('nav-open'))});
  document.getElementById('navscrim').addEventListener('click',function(){setNav(false)});
  links.forEach(function(a){a.addEventListener('click',function(){
    if(window.innerWidth<=DRAWER)setNav(false);
  })});
  document.addEventListener('click',function(e){
    if(window.innerWidth>DRAWER)return;
    if(!document.body.classList.contains('nav-open'))return;
    if(nav.contains(e.target)||tog.contains(e.target))return;
    setNav(false);
  });
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape')setNav(false);
  });
  window.addEventListener('resize',function(){
    if(window.innerWidth<=DRAWER)setNav(false);
  });
})();
</script>
"""

n_sources = len(bib_entries)

# Hero badges, inserted after the meta line.
HERO = """
<div class="hero-badges">
  <span class="badge">12 layers analysed</span>
  <span class="badge">18 requirements</span>
  <span class="badge">__SOURCES__ sources cited</span>
  <span class="badge">1 transport</span>
  <span class="badge">1 vendor</span>
  <span class="badge">4 conflicts resolved</span>
  <span class="badge" style="border-color:rgba(111,191,143,.4);color:var(--ok)">$0.00 / month</span>
</div>

<div class="stats">
  <div class="stat good"><div class="k">Monthly cost</div><div class="v">$0.00</div>
    <div class="d">Free tiers only, no card, no trial, no overage path. Idle costs nothing.</div></div>
  <div class="stat"><div class="k">Transport</div><div class="v">HTTP only</div>
    <div class="d">No websocket, no polling, no long-polling — R1 collapses the cost model.</div></div>
  <div class="stat"><div class="k">Vendors</div><div class="v">1</div>
    <div class="d">Cloudflare. Static assets, API, database, push and export all in one account.</div></div>
  <div class="stat good"><div class="k">Conflicts</div><div class="v">4 resolved</div>
    <div class="d">Three were settled by the owner. Each records what the decision cost.</div></div>
</div>
"""

_meta_m = re.search(r'<p class="meta">.*?</p>', body, re.S)
if not _meta_m:
    raise SystemExit(
        "BUILD FAILED — could not find the meta line in the source body; the "
        "hero badges are inserted after it."
    )
body = body[: _meta_m.end()] + HERO.replace("__SOURCES__", str(n_sources)) \
    + body[_meta_m.end():]

# The <h2> section numbers get the styling span. The section's id must be
# preserved exactly — the sidebar's scroll-spy resolves every anchor through
# it, so a mangled id silently breaks navigation.
def _h2_num(m):
    sid = m.group(1)
    num = m.group(2)
    return '<h2 id="%s"><span class="n">%s</span>' % (sid, num)

body, _n = re.subn(
    r'<h2 id="(s\d+)"><span class="n">\d+</span>', _h2_num, body)
body, _n2 = re.subn(
    r'<h2 id="(s\d+)">(\d+)\. ', _h2_num, body)
if _n + _n2 != len(EXPECTED_SECTIONS):
    raise SystemExit(
        "BUILD FAILED — numbered %d of %d section headings. Every <h2> must "
        "carry its section number so the sidebar numerals match the headings."
        % (_n + _n2, len(EXPECTED_SECTIONS))
    )

for _sid, _title in EXPECTED_SECTIONS:
    _m = re.search(r'<h2 id="%s"><span class="n">(\d+)</span>' % _sid, body)
    if not _m:
        raise SystemExit(
            "BUILD FAILED — section heading %s was not numbered correctly"
            % _sid
        )
    if _m.group(1) != _sid[1:]:
        raise SystemExit(
            "BUILD FAILED — section %s shows the numeral %r. The sidebar "
            "numerals and the heading numerals must agree."
            % (_sid, _m.group(1))
        )

# ─────────────────────────────────────────────────────────────────────────────
# 18. Tag balance and structural checks on the assembled body
# ─────────────────────────────────────────────────────────────────────────────
for tag in ("h2", "h3", "h4", "h5", "strong", "em", "code", "span", "p",
            "li", "td", "th", "tr", "a", "div", "pre", "ol", "ul", "table",
            "thead", "tbody", "blockquote", "button"):
    opens = len(re.findall(r"<%s[\s>]" % tag, body))
    closes = len(re.findall(r"</%s>" % tag, body))
    if opens != closes:
        depth = 0
        culprit = None
        for m in re.finditer(r"<%s[\s>]|</%s>" % (tag, tag), body):
            if m.group(0).startswith("</"):
                depth -= 1
            else:
                depth += 1
                if depth == 2:
                    culprit = body[max(0, m.start() - 90):m.start() + 90]
                    break
        raise SystemExit(
            "BUILD FAILED — unbalanced <%s>: %d open vs %d close\n"
            "  first nested occurrence near: %r" % (tag, opens, closes, culprit)
        )

# Every nav anchor must resolve to a heading, and it must resolve to the
# heading with the SAME number. A mangled id still "resolves" to something,
# so the check has to compare the numbers, not just the presence.
for _sid, _title in EXPECTED_SECTIONS:
    if ('id="%s"' % _sid) not in body:
        raise SystemExit(
            "BUILD FAILED — nav anchor %r does not resolve to a heading" % _sid
        )
for _anchor in re.findall(r'data-anchor="([^"]+)"', NAV):
    if ('id="%s"' % _anchor) not in body:
        raise SystemExit(
            "BUILD FAILED — nav anchor %r does not resolve to a heading"
            % _anchor
        )
    _hm = re.search(r'<h2 id="%s"><span class="n">(\d+)</span>' % _anchor, body)
    if not _hm or _hm.group(1) != _anchor[1:]:
        raise SystemExit(
            "BUILD FAILED — nav anchor %r resolves to a heading whose numeral "
            "is %r. The sidebar numerals and the heading numerals must agree."
            % (_anchor, _hm.group(1) if _hm else None)
        )
if len(re.findall(r'<h2 id="s\d+">', body)) != len(EXPECTED_SECTIONS):
    raise SystemExit(
        "BUILD FAILED — expected exactly %d section headings in the output, "
        "found %d" % (len(EXPECTED_SECTIONS),
                      len(re.findall(r'<h2 id="s\d+">', body)))
    )

# ─────────────────────────────────────────────────────────────────────────────
# 19. Assemble the document
# ─────────────────────────────────────────────────────────────────────────────
HTML = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Dogwood Grove — Tech Stack Recommendation</title>
<meta name="description" content="Constraint-first architecture review for a $0.00-forever, no-app-store, no-accounts, fetch-on-load cozy garden habit tracker.">
<meta name="color-scheme" content="dark">
<style>{CSS}</style>
</head>
<body>
<div id="progress"></div>
<div id="navscrim"></div>
<button id="navtoggle" aria-label="Toggle navigation" aria-expanded="false">&#9776;</button>
{NAV.replace("__NAV__", chr(10).join(nav_items)).replace("__SOURCES__", str(n_sources))}
<main>
{body}
</main>
<button id="totop" aria-label="Back to top">&#8593;</button>
{SCRIPT}
</body>
</html>
"""

# ─────────────────────────────────────────────────────────────────────────────
# 20. Output guards
# ─────────────────────────────────────────────────────────────────────────────
# Every custom property referenced in the CSS must be defined. An unresolved
# var() in a shorthand invalidates the WHOLE declaration, so the rule is
# silently dropped.
declared = set(re.findall(r"(--[a-z0-9-]+)\s*:", CSS))
referenced = set(re.findall(r"var\(\s*(--[a-z0-9-]+)", CSS))
undefined = sorted(referenced - declared)
if undefined:
    raise SystemExit(
        "BUILD FAILED — the CSS references undefined custom propert(ies): %s. "
        "An unresolved var() invalidates the entire declaration it appears in, "
        "so the rule is silently dropped." % ", ".join(undefined)
    )

# The responsive contract: a fixed-width sidebar with no breakpoint squeezes
# the prose into the remaining width.
if "@media (max-width:980px)" not in CSS:
    raise SystemExit(
        "BUILD FAILED — the CSS has no 980px breakpoint. The fixed sidebar must "
        "collapse into a drawer, or the content is squeezed into the remaining "
        "width."
    )
if not re.search(r"body\.nav-open\s+#nav\s*\{[^}]*transform:\s*none", CSS):
    raise SystemExit(
        "BUILD FAILED — the drawer has no open state. The nav toggle would do "
        "nothing on a narrow viewport."
    )
if "translateX(-100%)" not in CSS:
    raise SystemExit(
        "BUILD FAILED — the drawer is never hidden off-canvas, so it cannot be "
        "reopened on a narrow viewport."
    )
if "margin-left:var(--nav-w)" not in CSS:
    raise SystemExit(
        "BUILD FAILED — the main column's left margin must be var(--nav-w), the "
        "same token the sidebar's width uses, so the two cannot drift."
    )
if "width:var(--nav-w)" not in CSS:
    raise SystemExit("BUILD FAILED — the sidebar width must be var(--nav-w).")

# The nav toggle is a fixed overlay: its geometry and the hero's top inset
# must agree, or the toggle silently overlaps the title.
_toggle_m = re.search(r"#navtoggle\{[^}]*top:(\d+)px;[^}]*height:(\d+)px", CSS)
if not _toggle_m:
    raise SystemExit(
        "BUILD FAILED — cannot read the nav toggle's top offset and height from "
        "the CSS. The hero inset is checked against them."
    )
_toggle_bottom = int(_toggle_m.group(1)) + int(_toggle_m.group(2))
_hero_m = re.search(r"@media \(max-width:980px\)\{(.*?)\n\}", CSS, re.S)
if not _hero_m:
    raise SystemExit("BUILD FAILED — cannot find the 980px breakpoint block.")
_hero_pad = re.search(r"\.hero\{padding-top:(\d+)px\}", _hero_m.group(1))
if not _hero_pad:
    raise SystemExit(
        "BUILD FAILED — the hero must carry an explicit pixel padding-top in the "
        "980px block, so it can be checked against the nav toggle."
    )
_hero_top = int(_hero_pad.group(1))
if _hero_top <= _toggle_bottom:
    raise SystemExit(
        "BUILD FAILED — the hero's top inset is %dpx but the nav toggle occupies "
        "the first %dpx (top %spx + height %spx). The toggle would overlap the "
        "title." % (_hero_top, _toggle_bottom, _toggle_m.group(1),
                     _toggle_m.group(2))
    )

# The phone treatment: the desktop type scale produces a 77-character line at
# 15px on a 390px viewport, which is unreadable.
if "@media (max-width:700px)" not in CSS:
    raise SystemExit(
        "BUILD FAILED — there is no phone breakpoint. The desktop type scale is "
        "tuned for a 1440px column and is unreadable on a phone."
    )
if "html{font-size:18px}" not in CSS:
    raise SystemExit(
        "BUILD FAILED — the phone breakpoint must raise the root font size. The "
        "desktop scale renders body text at 15px on a phone."
    )
if not re.search(r"@media \(max-width:700px\)\{(?:(?!@media).)*p\{max-width:none\}", CSS, re.S):
    raise SystemExit(
        "BUILD FAILED — the phone breakpoint must relax the paragraph measure."
    )
if "word-break:break-word" not in CSS:
    raise SystemExit(
        "BUILD FAILED — inline code must wrap. A long URL in a code span "
        "overflows the viewport on a phone."
    )

# The measure: a line of prose longer than about 80 characters is hard to
# find the start of the next line in.
_p_m = re.search(r"(?<!-)p\{[^}]*max-width:min\(([\d.]+)ch,([\d.]+)em\)", CSS)
if not _p_m:
    raise SystemExit(
        "BUILD FAILED — the paragraph measure must be capped in both ch and em."
    )
if int(float(_p_m.group(1))) > 75:
    raise SystemExit(
        "BUILD FAILED — the paragraph measure is %sch, which is past the point "
        "where the eye can reliably find the next line." % _p_m.group(1)
    )
if float(_p_m.group(2)) > 40:
    raise SystemExit(
        "BUILD FAILED — the paragraph measure is %sem, which is roughly %d real "
        "characters. The em cap must be 40 or lower."
        % (_p_m.group(2), int(float(_p_m.group(2)) * 15 / 7.71))
    )

# Tap targets on a phone must be at least 44px in both dimensions.
_phone_m = re.search(r"@media \(max-width:700px\)\{(.*?)\n\}", CSS, re.S)
if _phone_m:
    for sel in ("#navtoggle", "#totop"):
        if sel not in _phone_m.group(1):
            raise SystemExit(
                "BUILD FAILED — %s must be resized in the phone breakpoint. A "
                "40px control is under the 44px comfortable minimum." % sel
            )
    for m2 in re.finditer(r"(#navtoggle|#totop)\{[^}]*?(\d+)px", _phone_m.group(1)):
        if int(m2.group(2)) < 44:
            raise SystemExit(
                "BUILD FAILED — %s is %spx in the phone breakpoint. Touch "
                "targets must be at least 44px." % (m2.group(1), m2.group(2))
            )

# The document must be self-contained: no external image, script, stylesheet,
# web font or CSS import. Links in the body are citations, not resources.
for pat, label in ((r'<img[^>]+src="http', "external image"),
                    (r'<script[^>]+src="http', "external script"),
                    (r'<link[^>]+href="http', "external stylesheet"),
                    (r'@import\s+url?\(', "CSS import"),
                    (r'<iframe', "iframe"),
                    (r'url\(\s*["\']?https?:', "external CSS url"),
                    (r'@font-face', "web font")):
    if re.search(pat, HTML):
        raise SystemExit(
            "BUILD FAILED — the output references an external resource (%s). The "
            "document must be self-contained." % label
        )

# The SOURCE's own <style> block is stripped from the output (the build
# supplies the stylesheet), so a web font or an @import hidden there would
# never reach the checks above. Check the source style block directly.
for _style in re.findall(r"<style[^>]*>(.*?)</style>", raw, re.S):
    for pat, label in ((r"@import\s+url?\(", "CSS import"),
                       (r"url\(\s*[\"']?https?:", "external CSS url"),
                       (r"@font-face", "web font"),
                       (r"<script", "inline script")):
        if re.search(pat, _style, re.I):
            raise SystemExit(
                "BUILD FAILED — the source's <style> block references an "
                "external resource (%s). The document must be self-contained."
                % label
            )

# Every remaining link in the output must be an http(s) citation.
for m in re.finditer(r'<a\s+href="([^"]*)"', HTML):
    href = m.group(1)
    if href.startswith("#"):
        continue
    if not href.startswith("http://") and not href.startswith("https://"):
        raise SystemExit(
            "BUILD FAILED — the output contains a non-citation link: %r" % href
        )

if len(HTML) < 60000:
    raise SystemExit(
        "BUILD FAILED — the output is only %d bytes; the document has lost its "
        "content" % len(HTML)
    )

if re.search(r"__[A-Z]+__", HTML):
    raise SystemExit(
        "BUILD FAILED — an unsubstituted placeholder remains in the output"
    )

OUT.write_text(HTML, encoding="utf-8")

print("BUILD OK")
print("  output          : %s" % OUT)
print("  size            : %d bytes" % len(HTML))
print("  sections        : %d" % len(EXPECTED_SECTIONS))
print("  layers analysed : %d" % len(EXPECTED_LAYERS))
print("  requirements    : %d" % len(REQ_IDS))
print("  bibliography    : %d entries (%d cited inline)" % (len(bib_entries), used_sources))
print("  citation markers: %d" % _marker_count)
print("  conflicts       : %d (%d product decisions)" % (len(_walls), _owner_decisions))
print("  decisions       : %d" % len(_dec_rows))
print("  rejected options: %d" % len(_rej))
print("  total cost      : $0.00 / month")
