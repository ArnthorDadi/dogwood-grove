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
| **Functional requirements** | ✅ Decided — see [`research/frd/`](research/frd/) |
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

**The mechanics are decided in the FRD**, in [`research/frd/`](research/frd/).
Thirty product rules close everything the research left open — the growth state
machine, the variety rule, the cross rule, the season effects, the bonus
unlocks, the two-player boundary, the daily loop — and 149 requirements carry
them into a form an implementation agent can build against.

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
  frd/
    FRD.html                   ← the functional requirements document (open in a browser)
    build_report.py            ← generates the HTML from the source below
    source/
      frd-source.md              ← the document's content, in Markdown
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
than presented as fact. The four most consequential findings:

- **No realtime transport at all.** R1 (fetch-on-load) removes the websocket
  entirely, which collapses the transport to one request/response model, one
  vendor, and one quota. It is also why "$0.00/month *including while idle*"
  is trivially true rather than approximately true.
- **The projection separation is structural, not conventional.** The garden
  table carries a plant *family*, never a habit id; the mapping lives in a
  table the viewer endpoint never joins; and the Zod projection schema has no
  field for a habit. And because the partner writes nothing in the MVP, there
  is no viewer write path for the habit log to leak through at all.
- **She can recover her garden.** The owner token is derived from a passphrase
  on her device, so she can set the app up on a new phone from memory alone.
  The passphrase is never stored and never transmitted; the server holds only
  a hash. This relaxes "no password" by one word, deliberately, and it is the
  only hard constraint the stack bends.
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
argued or that does not record what its resolution cost, **an attempt to
change the product rather than the stack**, and an output that would reference
an external resource.

It also guards the **layout contract** — the same one the habit research
guards: every `var(--token)` must resolve, the sidebar must collapse into a
drawer below 980px, the drawer must have an open state, the main column's
margin and the sidebar's width must come from the same token, there must be a
700px phone breakpoint that raises the root font size, the paragraph measure
must be capped in both `ch` and `em`, and tap targets must be at least 44px.

A build that produces a plausible-looking but wrong document is worse than a
build that fails.

---

## The functional requirements document

[`research/frd/FRD.html`](research/frd/FRD.html) is the contract layer. It is a
self-contained HTML document — no network requests, no build step needed to view
it. Open it directly in a browser.

It has twelve sections: purpose & scope, terms & definitions, **product rules &
decisions**, page & screen inventory, functional requirements, non-functional
requirements, data model, protocol/API, constraint collisions, open questions for
the owner, proposed additions, and traceability.

The substance is §3: **30 product rules**, each with the options considered, the
approved decision, the reasoning, what was rejected and why, and the
runtime/constraint implication. The rules close every mechanic the research
document deliberately left open — the growth state machine, the variety rule, the
cross rule, the season effects, the bonus unlocks, the two-player boundary, the
daily loop, and the extension points for the dog and the figures.

The most consequential decisions:

- **Four growth stages — seedling, sprout, bud, bloom — at rolling-window
  thresholds of 1 / 3 / 5 / 7.** Maturity is a *separate*, more forgiving
  concept: a plant is mature at window ≥ 5, so the cross mechanic does not
  require a perfect week.
- **A plant's stage is recorded and never regresses.** A missed day changes
  the window, not the plant. A stage derived purely from the current window
  would visibly regress, which is a shame state by another name.
- **Variety is sequential and cyclic, never random.** A random *colour* is not
  a random *reward* — every plant is worth exactly one — but a random pick
  would still make the appearance of something new a lottery, so the rule is
  stronger than the anti-pattern requires: deterministic, and every variety
  appears.
- **The cross is offered and accepted with one tap; both parents survive.**
  A consuming cross would remove a plant she grew for two weeks, which is
  loss. There are 30 possible hybrids, one per unordered pair of varieties
  within a family.
- **The season is derived from the real date**, and bonus plots are **not**
  season-gated — which resolves a contradiction in the research document
  (§9 CC-2).
- **The partner's projection carries the plant family and therefore a lossy
  encoding of the core habit mapping.** That leak is accepted and documented
  rather than hidden (§9 CC-3): the garden says *what exists*, never *how
  much*.
- **No undo in the MVP.** The second tap is idempotent, so a mis-tap has
  nothing to correct and nothing to be scolded about.

**To edit the document**, edit `source/frd-source.md` and rebuild:

```bash
cd research/frd
python3 build_report.py
```

The build is a guard, not a formatter. It refuses to emit the document if it
finds a missing or mis-titled section, a section with no real content, a
duplicate requirement id, a requirement with no priority, screen, verification
method or cited rule, a requirement citing a rule that does not exist, a rule
with no implementing requirement, a screen or screen state that no requirement
owns, a rule missing its options table or its approval, a rule marked OPEN, a
sub-decision no rule body references, a coverage table whose counts disagree
with the requirement tables, a citation used but never defined, a bibliography
entry never cited, a placeholder in the prose, a requirement that violates the
MVP's scope rules, a §7 that declares a table other than the six the schema
specifies, a §8 that declares more than one viewer-reachable endpoint or any
viewer-reachable write, an output that references an external resource, or an
output missing its script block.

---

## Open work

- **The passphrase's specifics.** The mechanism is decided — the owner token
  is derived from a passphrase on her device (D4), so she can recover her
  garden from a new phone. What is not decided is the KDF and its parameters,
  how strong the passphrase must be, and what happens if she forgets it. The
  honest answer to the last one: the garden's *data* is safe in Git; the
  *access* is not. Settle this before writing the first line of auth code.
- **The UI/UX design** — a separate research pass, covering the pixel-art
  asset pipeline, the garden layout, the plant-growth state machine, the audio
  design, and the accessibility of a game that is mostly visual. D11 (the
  canvas is hand-authored CSS rather than Tailwind) is explicitly provisional
  and may be overturned there.
- **Sprite prototype** — the highest-cost risk is the art, not the software.
  A single plant family's sprite sheet should be authored and shown to her
  before the app is built.
- **The CI content gates** — G1, G6, G7 and G8 in particular should be
  written as soon as the first handler and the first check-in write exist.
  They are the four that protect the architecture (D10).
- **Implementation** — build order and task breakdown to follow once the
  interface is settled.

### Deferred, and recorded

Three things were deliberately left out of the MVP, each with the cost
recorded in §9 of the technology review rather than quietly dropped:

| Deferred | What it costs | What it buys |
|---|---|---|
| The partner's **live view** (D13) — closed permanently, not on the roadmap | Nothing that was wanted: the notification is how he finds out the garden changed | The $0.00/month guarantee becomes trivial rather than tight |
| The partner's **writes** — decorations (D12) | §8.5's "he can leave a gnome" warmth mechanism is gone | The projection separation becomes a structural fact, and content moderation disappears |
| **Notifications to her** (Q3) | No reminder cadence yet | Nothing — it was always a later layer |

The first two are additive in the sense that matters: the schema, the
transport and the cost model are already shaped for them, so returning to
either is a bounded change rather than a redesign.
