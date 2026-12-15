# dogwood-grove

A cozy garden-and-dog habit tracker for two people. The player taps a habit; a
plant grows. A second person watches the same garden and enjoys the plants
appearing in it.

> **Status: research complete, pre-implementation.** The evidence base, the
> habit selection, the reward mechanics and the architecture are decided and
> documented. No application code has been written yet.

---

## Current state

| | |
|---|---|
| **Habit & game research** | ✅ Decided — see [`research/habit-research/`](research/habit-research/) |
| **Technology research** | ✅ Decided — see [`research/stack-research/`](research/stack-research/) |
| **UI/UX design** | ⬜ Not started — separate research document to come |
| **Implementation** | ⬜ Not started |

The research document answers: which five habits to track and why, what the
reward should be, what the clicker loop gets wrong and how to fix it, what the
cozy-games literature contributes, what the shared garden must be able to do,
and what the MVP is and is not. It cites 38 primary sources and separates what
is **sourced** from what is **inference**.

**The stack is decided separately**, in [`research/stack-research/`](research/stack-research/).
It is measured against the eight shared-garden requirements (R1–R8) that §8.3
of the habit research states, with the zero-cost and fail-closed constraints as
hard gates. The short version: one vendor (Cloudflare), one transport (plain
HTTP — no websocket, no polling), one database (D1), no accounts, no app store,
and **$0.00/month permanently, including while idle**.

---

## The design in one paragraph

A habit tracker rewards the *act of recording*. A habit game must reward the
*act itself*, or it becomes a ledger with a skin on it. So there is no
currency, no points, no spendable reward. Each habit completion seeds a plant
from that habit's family; the plant grows over days; two mature plants of the
same family can be cross-pollinated into a hybrid variety that is unique and
collectible. Growth is **not spendable**, so there is nothing to optimise —
which is what keeps the game from calcifying into a spreadsheet. The garden
never dies, nothing is ever lost, and there are no rigid streaks: each habit
tracks a **7-day rolling window**, because the research is unambiguous that
missing one day does not meaningfully disrupt habit formation. The partner
sees the garden and never the habits, which is what makes sharing it feel
like warmth rather than surveillance.

---

## The MVP

The first version is **a garden**. A dog named **Lady** and the people who are
not there — grandma, grandpa — are later layers whose *rules* are already fixed
in the research even though the characters are not in the MVP.

| In | Not in |
|---|---|
| The garden, five core plots, bonus plots | The dog |
| Five core habits, one tap each | Grandma, grandpa and the other figures |
| Plant families, varieties, cross-pollination | Offline recording (the MVP needs a connection) |
| 7-day rolling window per habit | Any app-store presence |
| The shared garden: he sees the garden, not the habits | Notifications to the player |
| Online recording | |

The MVP is not a smaller product. It is a test of one question: **is the loop
pleasant enough that she comes back tomorrow, and is the garden beautiful
enough that he keeps looking at it?** The measurements that would answer that
are in §9.5 of the research document.

The dog and the people are deferred on purpose, and the reason is recorded:
they are the *emotional* layer, and the emotional layer only works if the
underlying loop is already satisfying. A dog in a garden where nothing grows
correctly is a sad dog in an empty garden.

---

## Repository layout

```
research/
  habit-research/
    HABIT-RESEARCH.html     ← the research document (open in a browser)
    build_report.py          ← generates the HTML from the source below
    source/
      habit-research-source.md   ← the document's content, in Markdown
  stack-research/
    STACK-RECOMMENDATION.html  ← the technology review (open in a browser)
    build_report.py            ← generates the HTML from the source below
    source/
      report-source.html        ← the document's content, in HTML
```

### The research document

[`research/habit-research/HABIT-RESEARCH.html`](research/habit-research/HABIT-RESEARCH.html)
is a self-contained HTML document — no network requests, no build step needed
to view it. Open it directly in a browser.

It covers fourteen sections: the design thesis, what the evidence says about
habit formation itself, why the clicker loop fails, the five core habits and
the bonus set, the reward system, seven anti-patterns the design must not
commit, the cozy-aesthetic direction, the two-player feature and what the
shared garden must be able to do, the MVP scope, the daily loop, the risk
register, twelve open questions, a traceability matrix, and the bibliography.

Every claim is tagged **Sourced**, **Inference** or **Folklore**, and the
traceability matrix in §13.1 maps 21 design decisions to their sources. §13.2
lists the ten claims that are *this document's reasoning* and are therefore
most likely to be wrong. §13.3 names eight known gaps in the research.

**To edit the document**, edit `source/habit-research-source.md` and rebuild:

```bash
cd research/habit-research
python3 build_report.py
```

The build is a guard, not a formatter. It refuses to emit the document if it
finds a missing or mis-titled section, a section with no real content, a
citation used but never defined, a bibliography entry never cited, a
bibliography entry with no URL, an anti-pattern named but not argued, a
plant-family mapping that has drifted from the five core habits, the
corrected implementation-intention effect size missing from §2.2, the
two-player "he does not see the habits" principle missing from §8, a shared
garden requirement that is missing or under-argued, **a specific technology
recommended anywhere in the document**, the one-tap or immediate-feedback
constraint missing from §10, a risk with no mitigation, an open question with
no default, a placeholder left in the prose, or an output that would reference
an external resource.

It also guards the **layout contract**, because a document that renders badly
is a document that is not finished:

- Every `var(--token)` in the CSS must resolve to a defined custom property.
  An unresolved `var()` in a shorthand invalidates the *entire* declaration,
  so the rule is silently dropped — which is how the content ended up
  edge-to-edge with no gutter and no error message.
- There must be a breakpoint at 980px below which the fixed sidebar collapses
  into an off-canvas drawer. Without it the rail eats the viewport and the
  prose is squeezed into the remainder.
- The drawer must have an open state, and the main column's left margin must
  come from the same `--nav-w` token the sidebar's width uses, so the two
  cannot drift apart.
- Every sidebar entry must carry both a label and a descriptor, in the
  two-line structure that keeps a long title from collapsing the grid cell.
- There must be a phone breakpoint at 700px that raises the root font size,
  because the desktop type scale renders body text at 15px on a 390px
  screen.
- The paragraph measure must be capped in both `ch` and `em`, and the `em`
  cap must be 40 or lower. `ch` is the width of the "0" glyph and is wider
  than this font's average character, so a `ch`-only cap still measures as
  ~88 real characters.
- The nav toggle and the back-to-top button must be at least 44px in the
  phone breakpoint, and the hero's top inset must clear the toggle's
  footprint so the two cannot overlap.
- Inline code must wrap. A long URL in a code span pushes the page sideways
  on a phone.

A build that produces a plausible-looking but wrong document is worse than a
build that fails.

### How it renders

| | Phone (390) | Tablet (834) | Desktop (1440) |
|---|---|---|---|
| Body text | 18px | 15px | 15px |
| Measure | ~40 characters | ~75 characters | ~75 characters |
| Sidebar | off-canvas drawer | off-canvas drawer | fixed 286px rail |
| Tables | horizontal scroller | horizontal scroller | full width |
| Sideways page scroll | none | none | none |

---

## Constraints this project is built under

1. **Zero cost, forever** — no paid tier, no trial, no overage path. The
   shared-garden requirement R5 is explicit that exceeding a free limit must
   **fail closed**, never start a meter.
2. **No app store** — a web app installed to the home screen. Apple's
   Developer Program is $99/year and Google Play is $25 one-time; neither is
   justified for a personal gift between two people.
3. **One tap to record a habit** — the tap is the habit. No confirm modal.
4. **Self-reported** — she is honest, so there is no verification step, no
   photo uploads, no friction.
5. **The partner sees the garden, not the habits** — enforced in the data
   model, not the UI. This is R2 in §8.3.
6. **Nothing can be lost** — no death, no decay, no reset, no shame state.
   The dog has no losable state, and the figures who are not yet in the
   garden are never absent because of her behaviour.
7. **Phone-first** — she uses it on her phone, often at night.

---

## The technology review

[`research/stack-research/STACK-RECOMMENDATION.html`](research/stack-research/STACK-RECOMMENDATION.html)
is a self-contained HTML document — no network requests, no build step needed
to view it. Open it directly in a browser.

It covers twelve sections, in the same order as the sibling project at
`~/Documents/projects/board-game-clock-v2/research/stack-research/`: the
constraints that replace the v1 section, a requirements snapshot (C1–C16) with
the assumptions, a per-layer analysis of twelve layers with three or more
candidates each, a zero-cost verification table, a decision matrix, the final
stack, the runner-up, the tradeoffs being accepted, the constraint conflicts
that need the owner's decision, the rejected options, the decisions taken, and
the bibliography.

**Every provider claim carries a source URL** — 27 primary sources, accessed
15 December 2026 — and architectural reasoning is marked `(judgment)` rather
than presented as fact. The three most consequential findings:

- **No realtime transport at all.** R1 (fetch-on-load) removes the websocket
  entirely, which collapses the transport to one request/response model, one
  vendor, and one quota. It is also why "$0.00/month *including while idle*"
  is trivially true rather than approximately true.
- **The projection separation is structural, not conventional.** The garden
  table carries a plant *family*, never a habit id; the mapping lives in a
  table the viewer endpoint never joins; and the Zod projection schema has no
  field for a habit. A viewer token cannot leak the habit log because there is
  nothing to leak.
- **The iOS push requirement is satisfiable without the $99/year Apple
  Developer Program.** WebKit's own documentation says so. The cost is a
  product one — the partner must add the app to his Home Screen — and it is
  named as such, not buried.

**To edit the document**, edit `source/report-source.html` and rebuild:

```bash
cd research/stack-research
python3 build_report.py
```

The build is a guard, not a formatter. It fails on a missing or mis-titled
section, a section with no content, a layer with fewer than three candidates
or with no recommendation or implementability score, a URL used but not in the
bibliography, a bibliography entry never cited, an uncited link, a
requirement row missing from §2, a **hard constraint softened** (for example
"No accounts" → "Few accounts"), a free-tier figure that contradicts the
token/limit table, a placeholder in the prose, a wall in §9 that is not
argued, **an attempt to change the product rather than the stack**, and an
output that would reference an external resource.

It also guards the **layout contract** — the same one the habit research
guards: every `var(--token)` must resolve, the sidebar must collapse into a
drawer below 980px, the drawer must have an open state, the main column's
margin and the sidebar's width must come from the same token, there must be a
700px phone breakpoint that raises the root font size, the paragraph measure
must be capped in both `ch` and `em`, and tap targets must be at least 44px.

A build that produces a plausible-looking but wrong document is worse than a
build that fails.

---

## Open work

- **Three product decisions the stack cannot make** — all in §9 of the
  technology review, and all small:
  1. **The owner token's recovery story.** A stored random token has no
     recovery path; a passphrase-derived one is a password, which the
     no-accounts constraint excludes. The schema supports both.
  2. **Whether she can remove his decorations.** "Hers to accept or ignore"
     and "she can ignore but not remove" are different products.
  3. **How to read R1's "he does not need to refresh to see a new plant."**
     As a notification promise (satisfied) or as a liveness promise (not
     satisfied, and would change the cost model entirely).
- **UI/UX design** — a separate research pass, covering the pixel-art asset
  pipeline, the garden layout, the plant-growth state machine, the audio
  design, and the accessibility of a game that is mostly visual.
- **Sprite prototype** — the highest-cost risk is the art, not the software.
  A single plant family's sprite sheet should be authored and shown to her
  before the app is built.
- **Implementation** — build order and task breakdown to follow once the
  interface is settled.
