# Dogwood Grove — Functional Requirements Document

| | |
|---|---|
| **Document** | Functional Requirements Document — MVP |
| **Scope** | MVP only |
| **Status** | Approved rules, pending implementation |
| **Prepared** | 16 December 2026 |
| **Stack basis** | `research/stack-research/STACK-RECOMMENDATION.html` §6 (final stack), §9 (walls), §11 (decisions D1–D13) [2] |
| **Product basis** | `research/habit-research/HABIT-RESEARCH.html` §4 (habits), §5 (reward system), §6 (anti-patterns), §8.3 (R1–R8), §9 (scope), §10 (daily loop) [1] |
| **Product owner** | arnthordadi |
| **Contract layer** | This document sits above implementation and below the research documents. Every claim about what the product *is* resolves to a rule (`R-##`), a requirement (`FR-###` / `NFR-###`), or a screen/state (`SC-##/<state>`). |

**Reading conventions.**

- `R-##` — a product rule from §3. The rules are the decisions; requirements implement them.
- `FR-###` — a functional requirement. SHALL / MUST / SHOULD / MAY per RFC 2119.
- `NFR-###` — a non-functional requirement, always with a measured bound.
- `SC-##` — a screen in the page & screen inventory (§4). Screen states are named
  `SC-##/<state>`.
- `C##` — a hard constraint from the stack research (STACK-RECOMMENDATION §2.1).
- `D##` — a settled stack decision (STACK-RECOMMENDATION §11). The FRD does not
  re-open any of them; it writes rules that are implementable inside them.
- `S##` — a source claim from the habit research (HABIT-RESEARCH §2), cited where
  the reasoning rests on evidence rather than on judgement.
- Verification methods are named in §5/§6 and are one of: `unit test`, `integration
  test`, `deterministic check`, `manual inspection`. A requirement with no automated
  verification says so explicitly and names the check that covers it.

---

## 1. Purpose & scope

### 1.1 What this MVP is

Dogwood Grove is a **phone-browser habit tracker for one adult**, dressed as a cozy
garden game. She installs it to her home screen. Six core habits and six bonus
habits are each recorded with **one tap**. A tap plants a seedling from
that habit's plant family, or grows the one already there; each plant grows with its own
taps through named stages and blooms on the seventh, and two mature plants of one family can be **cross-pollinated** into a deterministic hybrid
variety.

There is **no currency, no score, and no streak**. Progress is a **7-day rolling
window** per habit, shown as "5 of the last 7" — a number that recovers rather than
resets. Growth is not spendable, so there is nothing to optimise. The garden
**never dies**, nothing is ever lost, and **no screen says she failed**.

Her partner can open the same garden through a capability link and see how it looks.
He sees **the garden, never the habits**: the habit-to-family mapping never leaves
the server, and his page is fetch-on-load, so it never updates while it is open. The
moment a plant appears reaches him as a **Web Push notification** instead.

The MVP is **online-first** and has **no accounts**: access is by possession of a
link, plus one deliberate relaxation — she sets a passphrase, from which her owner
token is derived on her device, so she can recover her garden on a new phone. The
passphrase never leaves her device; the server holds only a hash of the derived
token.

Everything runs on one Cloudflare Worker (TypeScript, `workerd`) serving static
assets and a small JSON API (§8), with Cloudflare D1 for storage, and a daily
export of the whole garden to CSV plus `manifest.json` in a Git repository [4] [5]. Total
cost is **$0.00/month, permanently, including while idle**.

### 1.2 Non-goals — explicitly out of scope for the MVP

These are excluded by the product owner's scope rules and by the settled stack, and
are **not** requirements anywhere in this document. Where one of them seems
desirable, it appears in §11 (Proposed additions) and nowhere else.

| Excluded | Note |
|---|---|
| The dog (Lady) | Its rules are fixed by R-28; its character is deferred. |
| Grandma, grandpa and the other figures | Their rules are fixed by R-28; their characters are deferred. The two avatars — the owner's figure and the partner's figure — are in the MVP under R-28 and are not figures in this sense. |
| Decorations — anything the partner may leave in the garden | Stack D12 / C17. The partner writes nothing to the garden in the MVP. |
| A live-updating garden page for the partner | Stack D13 / C18. Closed permanently, not deferred. |
| Offline recording, an outbox, background sync, CRDTs | Stack C5 / D5. The MVP requires a connection. |
| Any realtime transport — websocket, SSE, long-polling, polling | Stack C6 / D2. One transport: HTTP request/response. |
| Notifications to her (reminders) | Habit research Q3. Deferred; the partner's push is the only notification in the MVP. |
| The seasonal postcard | Habit research §8.5. Named in §11. |
| Currency, coins, gems, points, score, streak counters, leaderboards | Habit research §6.1, §6.2, §6.4, §6.6. |
| Rarity tiers, loot boxes, random rewards, "critical harvests" | Habit research §6.2. |
| Any shame state — a dead plant, a sad dog, "you failed", "you are behind" | Habit research §6.3, §6.5. |
| Naming, arranging, or tending plants beyond recording a habit | Habit research §9.5 treats it as a signal to watch, not a feature to build. |
| Habit editing, habit targets, rest days, habit re-planning | Habit research Q5, Q7. The six core habits and their targets are fixed. |
| Per-habit statistics beyond the 7-day rolling window | Habit research §6.4. One progress measure, not two. |
| User accounts, profiles, login, registration, OAuth, sessions, email | Stack C4 / D4 (the passphrase relaxation is one word wide). |
| App-store presence, native shells | Stack C3. A PWA installed to the home screen. |
| Admin tooling, analytics, i18n, import | Out of scope. |
| Placeholders, "coming soon" affordances, stub features | Out of scope. |
| Server-side rendering, SEO, a second host, a second vendor, an ORM | Contradicts the settled stack (§6). |

---

## 2. Terms & definitions

These terms are used identically by the implementation, the UI/UX design and the
tests. Where a term could be read two ways, the disambiguating sentence is
normative.

| Term | Definition |
|---|---|
| **Garden** | The single shared world. Six core plots and up to six bonus plots, holding every plant she has grown. Backed by the `plants` table. The garden is a **consequence** of her behaviour, never a report of it. |
| **Plot** | A named position in the garden. A plot has an id, a kind (`core` or `bonus`) and a plant state. Plots are never destroyed; an unlocked bonus plot stays unlocked forever. |
| **Core plot** | One of the six plots, one per core habit, always present from day one. |
| **Bonus plot** | One of the six plots unlocked by the first completion of its bonus habit. Locked bonus plots render as an empty, neutral slot. |
| **Habit** | A tracked behaviour. Six core habits (Read, Exercise, Hydrate, Cook, House task, Paint) and six bonus habits (Tidy up, Cook something new, Call a friend, Music practice, Stretch, Journal). A habit is identified by a stable id such as `core.read`. |
| **Habit target** | The one-tap threshold for a habit (20 minutes, 6 glasses, 1 meal, …). Fixed by habit research §4.2 and §4.4. It is a floor she clears with one tap and is **never** compared against a count, a quota, or a missed day. |
| **Check-in** | One recorded completion of one habit on one day. The unit of truth. |
| **Day** | The calendar date a check-in belongs to, as `YYYY-MM-DD`, in the **owner's configured timezone** (R-24). The pair `(habit_id, day)` is the check-in's primary key and is the idempotency guarantee (C8 / R-03). |
| **Rolling window** | The count of completed days for a habit within the **7 days ending today**, inclusive. It is never reset by a miss; a miss simply ages out of the window (R-06). |
| **Plant family** | The visual category of a plant: `foxglove`, `sunflower`, `bluebell`, `tomato`, `marigold`, `iris`, or `perennial` for bonus plots. A family is the **only** thing the garden projection carries about a plant's origin (D3 / R-19). |
| **Variety** | A specific form within a family, e.g. `purple` foxglove, `giant` sunflower, `beefsteak` tomato. Varieties are chosen by rule, not by chance (R-08). |
| **Hybrid** | A cross-pollinated plant. Its variety is a deterministic function of its two parents, so it is a collectible with a real "complete the set" property (R-12). |
| **Growth stage** | One of the four named states a plant passes through: `seedling`, `sprout`, `bud`, `bloom`. A stage is a function of the plant's own **growth**, not of the rolling window or of elapsed time (R-01, R-05). |
| **Growth** | How many days a plant has been tended: 1 when it is planted, one more for each later day its habit is completed, and never more than 7. It belongs to one plant, never falls, and is never shown as a number (R-05). |
| **Mature** | A plant that has finished growing: its growth has reached 7. The day is recorded once in `plants.matured_on` (R-02). |
| **Season** | One of `spring`, `summer`, `autumn`, `winter`. The season is a **world clock** derived from the real date (R-15). Seasons change what is in flower, and hold back a bloom in winter (R-14) — never how fast a plant grows or which habits exist. |
| **In flower** | A plant is in flower when it has reached the `bloom` stage **and** its family is one of the families currently in flower in the current season (R-14). |
| **Cross-pollination** | The action that takes two mature plants grown on one plot, keeps both, and adds one hybrid plant of their family to that plot (R-09, R-11). |
| **Plot set** | The fixed set of twelve plots — six core, six bonus — and their ids, kinds and unlock sources. A constant, not user data (R-02, R-16). |
| **Owner** | The single adult who records habits. Holds the **owner token**, derived on her device from her passphrase. One garden, one owner (C4 / D4). |
| **Partner** | The second person. Holds the **viewer token** and reads the garden projection. He writes nothing to the garden in the MVP (D12 / C17). The one thing he may save is his own phone's notification sign-up (§10 Q14). |
| **Owner token** | A secret derived on the owner's device from her passphrase with a memory-hard KDF. Sent to the server; stored there only as a SHA-256 hash. Grants everything: write check-ins, read the garden, read the habit log, create crosses, manage access. |
| **Viewer token** | A random 128-bit value, Crockford Base32 encoded to 26 characters, generated with `crypto.getRandomValues()`. Held in the partner's `localStorage`, with a copy in the owner's (R-20). Grants `GET /api/garden`, and turning notifications on or off for the partner's own phone (§10 Q14). Nothing else. |
| **Access row** | One row in the `access` table: a token hash, a role (`owner` or `viewer`), the KDF and salt used to derive it (owner only), and a `revoked_at` (R-20, R-21). |
| **Garden projection** | The serialised view of the garden: plots, plants, season, and the varieties found. It contains **no habit ids, no counts, no completion dates, and no rolling windows**. The partner receives only this (R-19 / D3). |
| **Habit log** | The serialised view of her habits: the six core habits, their rolling windows, their history. Reachable with the owner token only (R-19). |
| **Projection separation** | The property that the garden cannot be used to reconstruct the habit log, enforced three times over: authorisation, schema, and type (R-19 / D3 / C7). |
| **Garden state** | The server's authoritative garden: the plot set, the plants table, the season derived from the date, and the variety catalogue. |
| **Habit state** | The server's authoritative habit log: the `checkins` table and the `habit_family` mapping. |
| **Variety catalogue** | The accumulated set of distinct varieties that have bloomed in the garden. It grows; it never resets. It is part of the projection because it reveals nothing about habits (R-08). |
| **Optimistic write** | The client's local application of a tap's effects — sound, animation, growth — performed **synchronously, without waiting for the server**, and rolled back visibly if the write fails (R-23 / C9). |
| **Pending write** | A check-in the client has applied optimistically but the server has not yet confirmed. |
| **Rollback** | The client's removal of an optimistic transition when its write fails. The failure is surfaced in a non-shaming way; the habit is recorded nowhere (R-27 / D5). |
| **Offline** | The client has no usable connection to the server. The shell still opens from the service-worker cache; recording a habit is not possible (R-27 / D5). |
| **Day boundary** | The instant at which the owner's configured timezone rolls over to the next date, and the check-in key changes (R-24). |
| **Evening wind-down** | The end-of-day state of the garden, entered at the configured evening hour, showing what grew today. The plots stay tappable (R-25). |
| **Reminder** | A gentle push notification to the owner. **Not in the MVP** (R-26). Named so the rule exists before the feature. |
| **Export** | The daily job that writes the whole garden to `garden/*.csv` plus `garden/manifest.json` in a Git repository (R-30 / D6). |
| **Manifest** | The `manifest.json` in the export: schema version, export timestamp, row counts, and the complete DDL. It is what makes the export restorable (R-30). |
| **Capability link** | The URL carrying the viewer token. Possession is access. It is never a login, never a session, and never a third-party identity (R-20). |

---

## 3. Product rules & decisions

> The rules below are the approved decision set. Each rule states its options, the
> approved decision, the reasoning, and the runtime/constraint implication. Every
> rule in this document is **decided**: none is left as an open question. The
> genuinely uncertain items are recorded in §10; the owner answered every one on
> 20 December 2026, so a later change of mind is a deliberate edit to a known
> decision rather than a silent drift.
>
> The stack research has settled the technology (D1–D13). **No rule in this section
> re-opens a stack decision.** Where a product rule has a runtime consequence, it is
> named the way the stack document names it: `C##` for a hard constraint, `D##` for a
> settled decision.

### 3.1 Decision-status summary

| Area | Rules | Decided | Recommended | Open |
|---|---|---|---|---|
| 1. Plant growth | R-01 – R-07 | 7 | 0 | 0 |
| 2. Variety selection | R-08 | 1 | 0 | 0 |
| 3. Cross-pollination | R-09 – R-12 | 4 | 0 | 0 |
| 4. Seasons | R-13 – R-15 | 3 | 0 | 0 |
| 5. Bonus plots | R-16 – R-18 | 3 | 0 | 0 |
| 6. The two-player boundary | R-19 – R-23 | 5 | 0 | 0 |
| 7. The daily loop | R-24 – R-27 | 4 | 0 | 0 |
| 8. Deferred features & extension points | R-28 – R-30 | 3 | 0 | 0 |
| **Total** | **30 rules** | **30** | **0** | **0** |

### 3.2 Approved sub-decisions

| ID | Question | Chosen | Effect |
|---|---|---|---|
| OQ-A | What are the four growth stages called? | **A1 — seedling, sprout, bud, bloom** | The names the sprite set must depict, in order. |
| OQ-B | Does a plant's stage come from the rolling window, from elapsed days, or from its own completed days? | **B3 — its own completed days** (§10 Q13) | A missed day changes nothing: the plant waits for the next tap. |
| OQ-C | What is the exact threshold at which each stage begins? | **C1 — the plant's 1st / 3rd / 5th / 7th completed day** | Four stages, four thresholds, one number each. Growth stops at 7. |
| OQ-D | Is the second tap on the same habit on the same day a no-op? | **D1 — yes, idempotent** | Enforced by the composite primary key (C8), not by application logic. |
| OQ-E | How is a variety chosen when a habit repeats? | **E1 — sequential, in a fixed per-family order, cycling** | Deterministic, non-random, and every variety eventually appears. No rarity, no gambling. |
| OQ-F | Can a variety repeat before the cycle completes? | **F1 — no, within one family cycle** | The cycle guarantees an unseen variety each time, which is the "collecting" pleasure without a random reward. |
| OQ-G | Is a cross automatic or offered? | **G1 — offered and accepted by the owner, one tap** | Automatic crosses would fire without her intent; a multi-step flow would break the one-tap feel. |
| OQ-H | Do the two parents survive a cross? | **H1 — yes, both survive** | Nothing in the garden is ever consumed or lost (habit research §6.3). |
| OQ-I | How many distinct crosses exist per family? | **I1 — the number of unordered distinct parent-variety pairs** | The research's "finitely many crosses" claim is true, but the number is larger than a season; see §9 CC-1. |
| OQ-J | Is the season derived from the real date or from play? | **J1 — the real date**, via the owner's timezone | A play-derived clock would need a "time passes" mechanic, which is a progression mechanic — exactly what this product refuses. |
| OQ-K | Does a bonus plot's plant differ from a core plant? | **K1 — same growth rules, different family, and it is not eligible to cross** | Bonus plants are mixed perennials; a cross between two bonus plants would produce an unbounded set. |
| OQ-L | Does a bonus habit affect a core habit's window or plant? | **L1 — no** | Two progress measures would recreate the scoreboard the design refuses. |
| OQ-M | Does the viewer token ever appear in the owner's own client? | **M2 — yes, as a copy of the link** (§10 Q16) | She needs it to send the link again. Her device already holds the owner token, which can do far more. |
| OQ-N | What does the partner's notification say? | **N1 — a plant name and a garden image, never a habit** | The notification must not reconstruct the habit log (D3 / D7). |
| OQ-O | Which timezone defines a `day`? | **O1 — the owner's configured timezone**, defaulting to the device timezone at setup | A `day` string must mean one and only one calendar date. |
| OQ-P | What does the owner see on a failed write? | **P1 — a visible, non-shaming message and the tap is rolled back** | The research is explicit that a tap which looks recorded but is not is worse than a visible failure. |
| OQ-Q | Is the dog allowed to have losable state? | **Q1 — no; it is not in the MVP and its extension point has no losable state** | Fixed by habit research §5.3. |
| OQ-R | Are the figures who are not there rewarded for performance? | **R1 — no; they arrive on a narrative schedule** | Fixed by habit research §5.4. |

### 3.3 Area 1 — Plant growth

#### R-01 — What are the growth stages, and what are they called?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Two stages — seedling and mature | Too coarse. Habit research §2.5 asks for *many small, visible successes*; two stages give one. |
| **B.** Three stages — seed, sprout, bloom | Loses the "bud" beat. The research names "sprouts, buds, blooms" as three distinct stages, so a three-stage model would have to merge two of them and lose the pre-bloom tension. |
| **C.** Four stages — seedling, sprout, bud, bloom | Four visible states, matching four thresholds in the seven days a plant takes to grow (OQ-C). The research's own words (sprout, bud, bloom) are covered, plus a pre-sprout state for a brand-new plant. |
| **D.** Five stages — seed, seedling, sprout, bud, bloom | Five states need five thresholds in seven days of growth, which leaves one day unaccounted for and makes the mapping arbitrary. |
| **E.** A continuous growth value with no named stages | No names for the sprites to depict and no testable state; the UI/UX pass would have nothing to draw and the tests would have nothing to assert. |

**Approved: C.** The stages are **`seedling`, `sprout`, `bud`, `bloom`**, and the
thresholds are fixed at OQ-C. (sub-decision OQ-A)

**Reasoning.** The stage count is not a free aesthetic choice; it follows from the
seven days a plant takes to grow. Seven days divide into four bands, and
habit research §2.5's self-efficacy argument ("a garden that visibly fills in over a
week is fifty successes") wants each band to be its own visible success. Option B
is the closest rival and is rejected because it must decide whether "sprout" and
"bud" are one state or two; making them one collapses the middle of the week into a
single visual, which is precisely the part of the cycle where a player is most
likely to feel the garden is not changing.

Option E is rejected because the stages are the contract between this document and
the UI/UX pass: the sprite set must depict exactly these four names, in this order,
and the tests must assert the transition between them. A continuous value gives the
designer nothing to draw and the build nothing to gate.

The stage names are the ones the design already used. `bud` is deliberately the
near-miss state, because the moment before a flower opens is when the player has earned
anticipation.

**Runtime/constraint implication.** Pure function of the plant's own growth, with
thresholds 1 / 3 / 5 / 7 and the winter rule of R-14. The client's optimistic transition
and the server's authoritative value MUST use the same function, so it lives in **one
shared module** imported by both (the stack's Layer-2 discipline: one shared
schema/domain module, no duplication). The stage itself is never stored; the growth it is
derived from is (R-04). Implementation cost: **easy** (a four-line lookup and its unit test).

---

#### R-02 — What exactly is "mature"?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** A total completion count for the habit (e.g. the 10th ever) | Not recoverable from the 7-day window without a separate counter, which would be a second progress measure. It also punishes returning after a long absence: a long-standing habit would need to start over. |
| **B.** A rolling-window value — mature at window = 7 | Simple, and directly ties maturity to "a perfect week", which is close to the anti-pattern of a rigid streak: a window of 7 is achievable but a window of 6 is visibly "not mature", which reads as a near-fail state. |
| **C.** A rolling-window value — mature at window ≥ 5 | Forgiving (two days of the last seven may be missed), but it reads the habit, not the plant: it does not say which of a plot's plants has matured. |
| **D.** Elapsed days since planting | A time-based maturity would punish a week in which she was ill. It would also make a plant mature while nothing happened, which is the anti-pattern of rewarding the calendar rather than the behaviour (habit research §3.2, failure mode 3). |
| **E.** Maturity is whatever the designer decides per family | Not implementable: the cross mechanic needs a single testable definition. |
| **F.** The plant's own growth: mature when it has finished growing, on its 7th completed day | One definition, no deadline. The seven days need not be in a row, so a missed day delays maturity and never undoes any of it. |

**Approved: F (owner decision, 2026-12-22, §10 Q13; it replaces C).** A plant is
**mature** when it has **finished growing**: when its growth (R-05) reaches **7**.

**Reasoning.** The cross mechanic depends on this rule, and both the anti-pattern list
and the no-shame rule bear on it.

Options B and C read the habit's rolling window. That worked only while it was unclear
what one plant's life looks like; once each plant grows with its own completed days
(R-05), the plant has a natural end to its growth, and that is the simplest definition of
mature. Option C's two forgiven days are not lost: under F **any** number of days may be
missed between two completions, because there is no window for the plant to fall out of.
The habit research is unambiguous that one missed day does not materially disrupt habit
formation (S1) and that rigid counters are a documented abandonment mechanism (S13, S14).

Option A is rejected because it is a lifetime counter for the habit — the very thing
§6.4 of the research forbids. Growth under F belongs to one plant, stops at 7 and starts
again with the next plant.

Option D is rejected as a direct instance of the research's third clicker failure
mode: the reward would be proportional to the calendar rather than to the behaviour.

**Mature and `bloom` are almost the same moment.** Outside winter a plant blooms on the
day it matures. In winter it matures at `bud` and opens in spring (R-14). It counts as
mature for a cross either way. `plants.matured_on` records the day, is **nullable** — null
means "still growing" — and is never cleared.

**Runtime/constraint implication.** `plants.matured_on` (TEXT, nullable, `YYYY-MM-DD`) is
set once, by the check-in that takes `growth` to 7, to the garden's current date (R-24).
That is not always the check-in's `day`: a tap sent just after midnight matures the plant on
the date it arrives, so a stage never depends on a date in the past. The cross
mechanic (R-12) queries for mature plants, so the `plants` table needs an index on
`(family, matured_on)`. Implementation cost: **easy**.

---

#### R-03 — What happens on the second tap on the same habit on the same day?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** The second tap is rejected by the client, and the server also rejects it | Two mechanisms for one rule, and the client one can be bypassed. It also makes the tap feel punitive. |
| **B.** The second tap is idempotent — no error, no second plant, no second check-in | Safe to retry, safe to double-tap, and it lets the client stay simple: the client applies the optimistic transition only if the local state says "not yet done today". |
| **C.** The second tap **undoes** the first (a toggle) | A toggle is a data model change — it needs a delete path and a "was it there before" state — and it breaks the habit research's "undo must be one tap as well, and must not be scolded" only superficially. More importantly it converts the idempotency guarantee into a mutation, which is exactly what R3 of the research wants to keep open for offline support later. |
| **D.** The second tap creates a second plant (the naive reading of "one tap = one plant") | Breaks C8/R3 outright and makes the garden count taps rather than days. |

**Approved: B.** The second tap on the same habit on the same day is **idempotent**:
no error, no second check-in, no second plant, no second day of growth, no change to the
rolling window. (sub-decision OQ-D)

**Reasoning.** The stack has already made this a hard constraint and has already
solved it in the schema: `PRIMARY KEY (habit_id, day)` means the duplicate write is
an `INSERT OR IGNORE` that affects zero rows (C8 / research R3). Option B is the
application-level expression of that constraint; option A would add a second,
weaker mechanism.

Option C is rejected on a specific, load-bearing ground: the research's R3 says
idempotency is "what keeps the door open for offline support later without a
data-model rewrite". A toggle makes the write path stateful and order-dependent,
and it is precisely what would have to be re-designed when the outbox arrives. The
MVP's write path is a pure insert-or-ignore.

The *client* must still avoid the second tap's optimistic animation — she must not
see a plant sprout twice — so the client checks its own local state for "done
today" before applying the optimistic transition. That check is a UI convenience;
the server's guarantee is the primary key, and it is the one that counts.

**Runtime/constraint implication.** Server: one `INSERT OR IGNORE INTO checkins
(habit_id, day, created_at)`, and whether it added a row determines whether anything
grows (R-05). The check-in and its growth are written in **one transaction**: both are
kept or neither is, and §7.2 gives the statements. **No application-level existence check** — that would
introduce a race an agent would eventually write (the stack names this explicitly).
Client: a local "completed" set, **each entry carrying its `day`**, consulted before
applying the optimistic transition. The tap's own `day` is looked up in it, so a page left
open since yesterday never takes yesterday's completion for today's (R-24). The idempotency test is stack CI gate G7. Implementation cost: **easy**.

---

#### R-04 — What happens to a plant when a day is missed?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Nothing — the plant keeps whatever stage it had reached | Exactly the required behaviour, and it is what makes the window the only progress measure. |
| **B.** The plant regresses a stage | A regression is a shame state by another name: the garden visibly loses something. Directly forbidden by habit research §6.3. |
| **C.** The plant dies | Forbidden outright (S13 — the what-the-hell effect). |
| **D.** The plant is "harvested" and removed, and its seed is stored for replanting | The research mentions harvesting in autumn, but harvesting removes the plant, and removal is loss. It would also require a seed inventory — a spendable resource, which is §6.1's forbidden currency. |

**Approved: A.** A missed day changes nothing about any existing plant. The plant
stays at the stage it had reached, and the garden's plant count never changes
because of a miss.

The rule has to separate two things that are easy to conflate, and the
separation is load-bearing:

- The **growth of a plant is a recorded fact**. It starts at 1 when the plant is planted
  and rises by one for each later day the habit is completed, up to 7. **It never falls**,
  so the stage derived from it never regresses.
- The **rolling window of a habit** is a live count that rises and falls with the
  window's contents. It is a measure of *now*, and it is allowed to fall. It has no effect
  on any plant.

This is the single most important sentence in this rule: **the garden is a record of what
she achieved, not a mirror of her current streak.** After a week away the plant stands
exactly where she left it, and the next tap grows it.

**Reasoning.** Habit research §6.3 is the strongest constraint in the product: "the
garden never dies… a missed day means the plot stays empty. That is it." The
research also requires the growth curve to *tolerate gaps* (§11's risk register
says "the plant growth curve already tolerates gaps"). A stage read from the current
window would not tolerate gaps; it would expose them.

**Runtime/constraint implication.** `plants.growth` is a persisted INTEGER from 1 to 7,
default 1. It is written only by the check-in path, only upwards. The stage is computed
from it on read. The "stage never regresses" property is a unit test on the pure stage
function. Implementation cost: **easy**.

---

#### R-05 — What makes a plant grow, and does it grow continuously or in discrete stages?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Continuously — the plant grows a fraction each day | Needs a fractional growth value, a continuous sprite scale, and a test that asserts a float. The research's stack risk register explicitly warns against floats in the state machine. It also makes "what stage is this plant in?" a question without an answer. |
| **B.** Discretely, by the habit's window — the plant advances a whole stage each time the window crosses a threshold | Four named states and no floats, but the window belongs to the habit, not to a plant. If every tap also seeds a plant, no plant ever has its own life; and at five days a week the window never reaches 7, so nothing would ever bloom. |
| **D.** Discretely, by the plant's own completed days — each completed day grows the plant on the plot, and a new one starts when it is finished | The same four states and thresholds, and one plant to follow from seedling to bloom. A missed day makes the plant wait. |
| **C.** One stage per day, whether or not the habit was done | Decouples growth from behaviour. A plant would mature after a fixed number of days whether or not the habit was done — the clicker's failure mode 3. |

**Approved: D (owner decision, 2026-12-22, §10 Q13; it replaces B).** A plant grows with
**its own completed days**, in discrete stages. (sub-decision OQ-B)

**What a completed day does.** The first completion of a habit on a day does exactly one
of two things on that habit's plot:

1. **The plot is empty, or the plant on it has finished growing** (growth 7; a hybrid
   always has): a new plant is planted, with growth 1. It takes the place of the one on
   show, which is kept (FR-009).
2. **The plant on the plot is still growing**: its growth rises by one.

**The stages.** `seedling` at growth 1–2, `sprout` at 3–4, `bud` at 5–6, `bloom` at 7, with
R-14's exception in winter. (sub-decision OQ-C) So a plant blooms on its seventh completed
day: after a week of daily taps, or about ten days at five a week. The next tap after that
starts the next plant. A plot never has more than one growing plant, and it is always the
one on show, because a cross is offered only when nothing on the plot is still growing (R-09).

**Reasoning.** The research's own anti-pattern list forbids a reward decoupled from
the behaviour (S12, S17); here every step of growth is one completed day and nothing else.
Discrete stages give the UI/UX pass a finite, nameable set of sprites and give the tests a
finite set of assertions — the stack names the growth state machine as one of the required
unit tests (Layer 12), and a continuous growth value makes that test awkward.

The thresholds are not evenly spaced and this is intentional: 1, 3, 5, 7 gives a
quick first visible result (day 1 is a seedling — the reward-timing research demands
feedback immediately), a middle, and a final step. On the 2nd, 4th and 6th days the stage
does not change; the tap still waters the plot at once, which is that day's visible result.

**Is growth a second progress measure?** It would be if it were shown. It is not: she sees
a plant, never a number out of seven, on any screen (FR-040). It also has no deadline, so
there is nothing to fall behind on.

**Runtime/constraint implication.** A pure function `stageFor(plant, today)` with a
four-entry lookup and the winter rule from R-14, and a pure function for the two cases
above, both shared by the client and the Worker. No floats anywhere in the growth path.
Implementation cost: **easy**.

---

#### R-06 — How is a habit's rolling window computed, and what does it show?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Count of completed days in the last 7 calendar days including today | Simple, standard, and what the research means by "how many of the last 7 days were completed". |
| **B.** Count of completed days in the trailing 7×24 hours | Time-window rather than calendar-window; it makes the number jump around unpredictably and the "day" key would not match it. |
| **C.** A decaying score | A score is a currency by another name. Forbidden (§6.1). |
| **D.** A lifetime total | Forbidden (§6.4 — one measure, not two). |

**Approved: A.** The rolling window for a habit on a given day is the **count of
distinct `day` values in `checkins` for that habit over the 7-day span ending on
today, inclusive**, where "today" is the owner's current date in her configured
timezone (R-24). The owner sees it as **"N of the last 7"**, with N between 0 and 7.

**Reasoning.** Option A is the literal reading of the research's §6.4 and is the only
option that treats the window as a *window* rather than a streak. Option B breaks the
correspondence between the `(habit_id, day)` key and the window's unit — the database
key is a calendar date, so the window must be counted in calendar dates. Option C
invents a decaying currency, and option D is the lifetime counter that §6.4 forbids
specifically because it is the second progress measure.

The wording "N of the last 7" is itself a requirement, not decoration. The research
is explicit that "5 of the last 7" is honest and non-judgmental and "shows recovery
rather than failure", and the number must never be rendered with a deficit framing
(no "2 missing", no progress bar that reads as a deficit). The window is also
**never** shown to the partner (R-19).

**Runtime/constraint implication.** One indexed query per habit over
`checkins(habit_id, day)` for the 7-day range; the result is an integer 0–7. The
server computes it for the owner's habit endpoint. The client computes it
optimistically from its own pending set for the immediate animation only, and the
server's value wins on reconciliation. Implementation cost: **easy**.

---

#### R-07 — What is the plot and layout model?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** A fixed grid of 12 plots with fixed ids | Simple, deterministic, and the research's "each new plot is a new visual region of the same world" (Valheim-style) is satisfied by fixed ids the design can lay out. |
| **B.** Free-form placement — she drags plants around | A placement model, a drag interaction, a persistence model for positions, and a second write path. It is also a "tending" mechanic the research names as a signal to watch rather than a feature to build (§9.5). |
| **C.** A single undifferentiated field where plants accumulate | Loses the plot unlock progression the research specifies (Greenhouse, Kitchen Garden, Bench, Music Grove, Stone Circle, Writing Desk) and gives no visual structure. |

**Approved: A.** The garden has a **fixed set of twelve plots**:

| Plot id | Kind | Unlocked by | Family |
|---|---|---|---|
| `plot.01` | core | always | `foxglove` |
| `plot.02` | core | always | `sunflower` |
| `plot.03` | core | always | `bluebell` |
| `plot.04` | core | always | `tomato` |
| `plot.05` | core | always | `marigold` |
| `plot.06` | core | always | `iris` |
| `plot.07` | bonus | Tidy up | `perennial` |
| `plot.08` | bonus | Cook something new | `perennial` |
| `plot.09` | bonus | Call a friend | `perennial` |
| `plot.10` | bonus | Music practice | `perennial` |
| `plot.11` | bonus | Stretch | `perennial` |
| `plot.12` | bonus | Journal | `perennial` |

**Owner decision, 2026-12-20:** Move renamed Exercise; Paint (iris) added as the sixth core habit; Walk the dog and the Dog Path plot removed. Paint's target (15 minutes) and its family are owner decisions, not habit-research findings.

**Plot ids are neutral numbers (owner decision, 2026-12-22, §10 Q11).** The ids are
in the partner's projection, so an id must never contain a habit's name or hint at
one. They are zero-padded, so sorting by id gives the yard's order. The bonus plots'
place names (Greenhouse, Kitchen Garden, Bench, Music Grove, Stone Circle, Writing
Desk) stay in these documents as descriptions only: they are never an id, a label
or a string in the partner's build. The table above, which ties a plot to its habit,
is known only to the server and the owner's build.

The **bonus plot ids and their unlock sources are a constant of the product**, not
user data. The mapping from bonus habit to bonus plot is fixed at
`habit_family` on the server (D3) and is never sent to the partner.

**Reasoning.** The research's bonus mapping is deliberately thematic and the plot
names are already fixed in §4.4, so A costs nothing and preserves the narrative the
research argues for ("unlocking the Bench plot because you called a friend gives the
garden a narrative of her life"). Option B is scope creep with a data model
attached — placement is the classic v2 feature, and §11 names it as a proposed
addition rather than an MVP requirement. Option C throws away the progression the
research built the bonus set around.

The family column matters for the cross mechanic: the six core plots map to six
distinct families, so a cross is possible within a family and impossible between
families (R-12). Bonus plots all share the `perennial` family (R-17), which is why
they are excluded from crossing (OQ-K).

**Runtime/constraint implication.** The plot set is a **constant in the shared
domain module**, not a table — it is the six core habits and six bonus
habits the research fixed (as amended by the owner decision above), and it is written into the shared schema so the client
and the server agree. The plot-to-habit half is a file the partner's route never imports
(FR-013). `plants.plot_id` references it. No layout persistence, no
positions column. The UI/UX pass decides the geometry; this rule fixes the *set*
and the ids. Implementation cost: **easy**.

---

### 3.4 Area 2 — Variety selection

#### R-08 — How is a variety chosen when a habit is repeated?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Random, seeded by the check-in | Unpredictable. It also reads as a variable-ratio reward even though it is only a colour, and it makes "complete the set" a matter of luck rather than of attention. |
| **B.** Sequential through a fixed per-family order, cycling | Deterministic, every variety eventually appears, no rarity, and the set is completed by repetition. A random *colour* is not a random *reward* — the anti-pattern in §6.2 is about the **payoff** being probabilistically variable, not about which of several equally-valued sprites appears. |
| **C.** Conditional on some property of the day (weekday, season, window value) | Deterministic, but it makes the variety a *signal* about performance — the variety would become a scoreboard in disguise, which is what §6.7 and §6.1 forbid. |
| **D.** Selected by the owner from a list | A second tap and a modal, breaking the one-tap rule (C12), and it makes the choice a decision rather than a reward. |
| **E.** Fixed — one variety per family, forever | Removes repetition as a source of variety, which is the research's stated purpose for varieties ("different completions of the same habit produce different varieties, so repetition produces variety rather than identical rows"). |

**Approved: B.** Variety is selected **sequentially from a fixed per-family order**, (sub-decision OQ-E)
**cycling**. The n-th plant of a family takes the n-th entry of that family's
variety list (1-indexed, wrapping). The list per family is:

| Family | Variety order |
|---|---|
| `foxglove` | purple, white, pink |
| `sunflower` | giant, dwarf, chocolate |
| `bluebell` | english, spanish, hybrid |
| `tomato` | beefsteak, cherry, brandywine |
| `marigold` | french, african, signet |
| `iris` | violet, yellow, white |
| `perennial` | lavender, foxglove, cosmos |

**The anti-pattern check, made explicit** (the research demands it). Habit research
§6.2 forbids "random rewards, loot boxes, rarity tiers, or critical harvests",
because variable-ratio reinforcement produces behaviour that "continues even after
rewards stop". The rule forbids a variable **payoff**. A random *colour* is not a
variable payoff: every foxglove is worth exactly the same — it is one plant, it
occupies one plot, it contributes one mature plant to a possible cross — and no
variety is more valuable, rarer, or locked behind repetition. Under this rule the
distribution of outcomes over the whole game is uniform and the *cost of the
behaviour* is the same regardless of which sprite appears. There is no ratio, no
tier, and no prize to chase.

The chosen rule is **stronger** than the rule the anti-pattern requires: it is not
merely "not random", it is **deterministic and cyclically complete**, so the set is
finished by repetition rather than by luck. Habit research §7.3's justification for
the mechanic is that "hybrids are the set to complete"; a variety order that
guarantees every variety appears supports that, where a random pick would not.

**Can a variety repeat?** Within one cycle of a family, **no** — the first foxglove
is always purple, the second always white, the third always pink, and the fourth
is purple again. This is the guaranteed-unseen rule (OQ-F): (sub-decision OQ-F) the n-th plant of a
family has never had that variety before within the current cycle, so repetition
always delivers something new until the cycle completes. **Hybrids are not counted**: a
cross does not shift which variety comes next.

**Reasoning.** Option A is rejected on the same reasoning in reverse: a random pick
would make the *appearance* of a new variety a lottery, and a player who had
already seen every variety would have no reason to repeat the habit for that
reason — which reintroduces exactly the extrinsic-take-over risk the cozy
principles warn about (§7.4, "no extrinsic-reward take-over"). Option C is rejected
because a conditional variety leaks a performance signal into the garden, and the
garden must not be a report. Option D breaks the one-tap rule.

One consequence worth naming: the variety a plant gets depends only on how many
plants **of its family** came before it, hybrids left out. For a core habit those are its
own plants; the six bonus habits share one family and so one cycle. It does not depend on
the day, the season or the window. That is what makes it reproducible on the server, in
the client's optimistic path, and in the export — three places that must agree.

**Runtime/constraint implication.** The variety order is a **constant in the shared
domain module**. The rule is `variety = order[n % order.length]`,
where `n` is the number of plants of that family with `is_cross = 0`. The client computes
it that way, optimistically, from its local projection. The server computes the same
value without counting: because every plant of a family was given the next variety in
turn, the next one is the successor of the family's newest variety (the first when the
family has none). That is one index seek per new plant (§7.2), so the write's reads do
not grow with the garden's history (NFR-019). It stores the result in `plants.variety`
(TEXT). No random number generator is involved, which also
means no `Math.random()` can be introduced here by accident. Implementation cost:
**easy**.

---

### 3.5 Area 3 — Cross-pollination

#### R-09 — Is a cross automatic once two mature plants of one family exist, or is it offered?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Automatic — the second plant of a pair matures and the hybrid appears unprompted | No agency, no moment of choice, and the owner might not notice it happened. It also creates a plant she did not ask for, which is the opposite of the SDT autonomy the research grounds the two-player feature in. |
| **B.** Offered as a visible, actionable invitation on the garden, accepted with one tap | The owner sees "these two could cross", decides, and gets a deliberate moment. One tap, consistent with C12. |
| **C.** A multi-step ritual — select two plants, confirm, name the hybrid | Breaks the one-tap discipline (C12) and adds a modal to the one screen that must never interrupt. |
| **D.** Offered only in a settings menu | Buried. The cross is the research's "single best mechanic" (§5.2) and would be nearly invisible. |

**Approved: B.** When **two mature plants of the same family** exist whose pair of
varieties has not been crossed yet (R-12), the garden shows a **cross invitation** on
**the plot they grew on**. The owner accepts with **one tap** on the invitation; the hybrid appears. (sub-decision OQ-G)

**Reasoning.** B is the only option that preserves both the one-tap discipline and
the owner's agency over what enters her garden. The research calls the cross
"mastery-expressive" — it "proves she has mastered two habits" — and a mastery
reward that arrives unbidden is not expressive; it is just a notification.
Autonomy (SDT, S7) is one of the three needs the design is trying to satisfy, and
the garden is her space.

Option A is rejected additionally because it would make crosses appear at times
she was not looking, which is the notification channel's job, not the garden's — and
the research reserves notifications for the *partner* (Q3, D7). Option C is rejected
on C12. Option D is rejected because it hides the mechanic.

**Both parents come from one plot (owner decision, 2026-12-22, §10 Q12).** Each core
family has exactly one plot (R-07), so two plants of one family are always two plants
that plot has grown, one after the other. A plot shows the plant most recently added to
it, and every earlier one stays in the `plants` table (FR-009, R-11), so a parent
need not be the plant on show. The research says a cross proves "two habits"; with one
plot per family it proves that one habit has been kept up, which is the same praise
for the same behaviour.

**Which pair is offered when three or more mature plants of one family exist?** The
rule is deterministic. Take that family's mature plants, hybrids left out, ordered
by `matured_on`, then by `id`. Offer the **first pair in that order whose two varieties
have not been crossed yet**: the oldest plant that has such a partner, with its oldest
such partner. There is at most one invitation per plot at a time.

**It waits for the plot to be finished.** The invitation is offered only while the plant on
show is itself mature or a hybrid. A hybrid takes the place of the plant on show, and a
plant that is still growing must never lose its place half-grown. If she taps the plot
instead of crossing, a new seedling starts and the invitation comes back when that one has
finished growing. This avoids a
choice UI and keeps the rule testable. The owner does not choose the parents — she
chooses whether to cross.

**Runtime/constraint implication.** The invitation is computed on the write path
after a plant matures and on read for the garden, using an indexed query on
`plants(family, matured_on)` and a check that no hybrid of that family already has the
variety name the pair would make. The accept action is `POST /api/cross` with `{ parent_a, parent_b }` — one
owner-only endpoint. The hybrid row is written with `is_cross = 1`, `parent_a`,
`parent_b` (R-11). Implementation cost: **easy**.

---

#### R-10 — What does a cross produce exactly?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** A new plant of the same family, with a hybrid variety whose name is derived from the two parents' varieties | The research's statement exactly: "a hybrid variety with a new colour, available only from those two parents" and "the hybrid colour is deterministic from the parent pair, so the collection has a real 'complete the set' property". |
| **B.** A plant of a *new* family | Would mean a family per unordered pair — for a six-family set that is a large, unbounded-ish catalogue, and it breaks the plot set (R-07). |
| **C.** A generic "hybrid" variety with no parent-derived name | Loses the collectible property entirely: every cross would be the same plant, and there would be no set to complete. |
| **D.** Two plants, one per parent | Produces no new thing to collect. |

**Approved: A.** A cross produces **one new plant** of the parents' family, with
`is_cross = 1`, `parent_a` and `parent_b` set, and a **hybrid variety name derived
deterministically from the unordered pair of parent varieties**.

The hybrid goes on **its parents' plot** and takes the place of the plant shown there, as
any new plant does; that plant is kept (R-11). It is created fully grown, with growth 7
and `planted_on` and `matured_on` set to the day of the cross, which the server takes from
the current date in the owner's timezone. It is at stage `bloom` in every season: winter
holds back a growing plant's last step (R-14), and a hybrid never grew. Her next
completion of the habit plants a new seedling there, and the hybrid stays in her collection.

The derivation rule is fixed and total:

```
hyphenate(sorted([parent_a.variety, parent_b.variety]))  →  e.g. "purple-white"
```

with the hybrid's **display colour** determined by a fixed, published mapping from
that name — for the MVP, the mapping is a constant table in the shared domain module
covering every unordered pair of each family's varieties. A pair that has no entry
falls back to a fixed neutral hybrid colour rather than a random one.

**Reasoning.** Option A is the research's own mechanism and the only one that
delivers "the collection has a real complete-the-set property" (S5.2). A
deterministic name from an unordered pair is the whole trick: it makes the
catalogue finite, knowable, and completable, and it means the hybrid is *about the
behaviour* rather than about a lucky draw.

Option B is rejected because it would need a family per pair — for `tomato` alone
that is 6 unordered pairs, and across six families with three varieties each
there are 3 distinct pairs per family plus the 3 same-variety pairs. The
cross-family catalogue is the more interesting set, and it is what makes the
collection a *set* worth completing rather than a list.

Option C is rejected because it destroys the mechanic. If every cross is called
"hybrid", there is nothing to collect and nothing to show the partner.

The fallback clause matters: **a hybrid colour is never random**. If the parent
pair is not in the published mapping (which cannot happen for the MVP's fixed
variety lists, but must be specified for future families), the hybrid gets a fixed
neutral colour. This keeps the §6.2 check in R-08 true for hybrids too: no payoff
is probabilistically distributed, ever.

**Runtime/constraint implication.** The derivation is a pure function in the shared
domain module: `hybridVariety(parentA, parentB)` and `hybridColour(name)`. The
server calls it at write time and stores the result in `plants.variety`; the colour
is derived at render time from the stored name, so a palette change needs no
migration. The mapping table is a constant, and its size is bounded by the number
of unordered variety pairs in the six core families. Implementation cost: **easy**.

---

#### R-11 — Does a cross consume the parent plants?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Both parents are consumed (removed) | The classic breeding mechanic. It removes plants from her garden, which is loss — forbidden by habit research §6.3 and by README constraint 6 ("nothing can be lost"). It also makes a cross destructive, and a destructive action is not cozy. |
| **B.** Both parents survive, unchanged and mature | The hybrid is added alongside them. The garden only ever grows. |
| **C.** The parents are consumed but reappear in the next season | A seasonal purge is still loss, and it reintroduces a punishment for a lapse (a plant that started in autumn is still there in spring — §5.5). |
| **D.** One parent is consumed | Arbitrary, and still loss. |

**Approved: B.** Both parents survive the cross, unchanged. The cross **adds** one
plant. The garden's plant count never decreases. (sub-decision OQ-H)

**Reasoning.** This is not a free choice; it is forced by the strongest constraint
in the product. Habit research §6.3: "The garden never dies. The dog is never sad.
Nothing says 'you failed.'" A consuming cross would mean that performing a mastery
action *removes* two plants from her garden — the plant she grew for two weeks would
vanish. Even if the removal feels like a transaction rather than a punishment, it
contradicts README constraint 6, and it would make the cross feel like a cost
rather than a reward.

The research's "structurally self-limiting… there are finitely many crosses, so the
game has a natural end" (§5.2) does **not** depend on consumption. Finiteness comes
from the number of distinct parent pairs (R-12), not from parents being spent. See
§9 CC-1 for the correction.

**Runtime/constraint implication.** `POST /api/cross` performs an **insert only**;
the parent rows are not touched. The only `UPDATE` on `plants` anywhere in the API is the
check-in's, which raises `growth` and sets `matured_on` once (R-05), and there is no
`DELETE`. The idempotency of the cross is enforced by the database, not by a check before
the insert: a unique index allows one hybrid per family and variety name (§7.2), so of two
quick taps on "Cross" one succeeds and the other gets `409` and creates nothing. The rule
that nothing on the plot is still growing is part of the insert statement itself (§7.2), so
a check-in that arrives at the same moment cannot have its new seedling covered. Implementation cost: **easy**.

---

#### R-12 — How many crosses are possible, and what triggers the partner's notification?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Unbounded — any two mature plants of a family can cross, repeatedly | "Finitely many crosses" in the research would be false. The catalogue would grow without limit and there would be no set to complete. |
| **B.** Bounded by unordered **variety** pairs — each distinct unordered pair of varieties within a family crosses exactly once | A finite, computable, collectible catalogue. With three varieties per family there are 6 unordered pairs including same-variety pairs. The "natural end" claim holds. |
| **C.** Bounded by unordered **plant** pairs — each pair of individual plants crosses once | Also finite, but the number is combinatorial in the number of plants and there is no "set" — the collection would be a list of specific individuals, not a set of varieties. |
| **D.** One cross per family | Far too few; the mechanic would be exhausted in a fortnight. |

**Approved: B.** Each **unordered pair of varieties within a family** crosses
**once**. For a family with three varieties there are 6 possible crosses
(`purple×white`, `purple×pink`, `white×pink`, `purple×purple`, `white×white`,
`pink×pink`). The six core families give **36 distinct hybrid varieties**, plus
whatever the bonus family adds (the bonus family is excluded from crossing — OQ-K),
so **36 hybrids is the complete set**. (sub-decision OQ-I) **A hybrid is never a
parent**: its variety is not one of the family's three, so letting it cross would make the
set endless.

The notification rule: **the partner is notified when a hybrid is created, and
when a check-in brings a plant of a family that is currently in flower to the `bloom`
stage.** Each event sends one notification: a hybrid is created in bloom and sends only its
own. Buds that open because winter has ended (R-14) send none, since nobody did anything
at that moment. No other event notifies him. The push send happens **after** the write has
succeeded, and a push failure **never fails the check-in write** (D7).

**Reasoning.** Option B is the only rule under which the research's claim is
literally true, and it makes the claim *useful*: "there are finitely many crosses,
so the game has a natural end" means there is a checklist of thirty-six hybrids, each
one a specific thing she has never had before, and each one requiring two specific
varieties to be grown. That is the sorting-game pleasure the research asks for
(§7.3).

Option A is rejected because it destroys the set property: the same pair would
produce the same hybrid name over and over, so the "new" thing would be a duplicate
with a different plant id. Option C is rejected because it produces a list of
individuals rather than a set of varieties, and because its size is not knowable in
advance — the player could not tell whether the collection was nearly complete.

**Correction to the research, recorded rather than hidden.** The research says the
game has "a natural end". Under this rule the end is real, and it is **months away, not
years**. Parents survive and the varieties come in a fixed cycle of three, so six grown
plants of one family (two of each variety) are enough for all six of its hybrids. Six
plants are 42 completed days: six weeks of daily taps, or about two months at five days a
week, for each habit. §9 CC-1 records this and its cost.

**The notification rule.** The research specifies two moments: "a plant appeared"
and "a cross bloomed" (§8.5, Q3). Restricting the plant notification to *bloom*
rather than *any* plant keeps the volume low (D7 notes the expected volume is "a
handful a week at most") and keeps the notification a **delight moment** rather
than a log. Sending on every seedling would make it a status feed, which is the
surveillance-adjacent outcome the two-player design exists to avoid.

**Runtime/constraint implication.** The cross uniqueness check is a query on
`plants(family, variety)`: the hybrid's name is derived from the sorted pair of parent
varieties (R-10), so if a row with that family and name and `is_cross = 1` exists, the
pair has been crossed. The lookup decides what is offered; the unique index on the same
columns is what stops a duplicate.
The notification is a Web Push send from the Worker using the `web-push` package
with a VAPID keypair in a Wrangler secret (D7). The send is wrapped so that a
throw is caught and logged, never propagated: the ordering rule is **write first,
notify second, never let the notification's failure reach the write**. A 404/410
from the push service deletes the dead subscription. The notification payload carries
the **plant's variety name, its family display name, and the garden URL** — never a
habit id, never a habit name, never a count (R-19). Implementation cost: **easy**
for the cross, **moderate** for the push path (the stack rates push 4/5 precisely
because the failure mode is invisible in local development).

---

### 3.6 Area 4 — Seasons

#### R-13 — What does each season actually change?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Seasons change which habits are available | Directly contradicts habit research §5.5, which corrected an earlier draft that implied the core set grows over the year. It would withhold the thing she came for. |
| **B.** Seasons change which plant families are in flower, and which bonus plots are open | The research's stated answer. But "which bonus plots are open" conflicts with §4.4's "a bonus plot can be unlocked in any season — the season does not gate it", so the second half must be corrected. |
| **C.** Seasons change nothing but the background art | Too little. The research wants "a slow seasonal cycle" that gives "a rhythm that novelty cannot" (§5.5), and a background-only change would not survive month five. |
| **D.** Seasons change growth speed only | Leaves the "which plants are in flower" idea unused, and with it the strongest seasonal payoff: a family she has never grown blooming in its season. |

**Approved: B, corrected.** A season changes **two** things and only two:

1. **Which plant families are in flower.** A family is in flower during its season:
   `foxglove`, `bluebell` and `iris` in spring; `sunflower` and `tomato` in summer;
   `marigold` in autumn; **none** in winter. This matches the research's table
   exactly.
2. **The seasonal backdrop** — the ground, the seasonal props and the visible
   season label. The visual treatment itself belongs to the UI/UX pass (D11); the
   FRD fixes only that there is a season label and that the backdrop is permitted
   to change. The light follows the time of day, not the season, and is a local
   presentation choice with no data behind it.

**The correction.** The research's §5.5 table also lists which bonus plots open per
season (spring: none; summer: Greenhouse, Kitchen Garden; autumn: Bench,
Music Grove, Stone Circle, Writing Desk; winter: all). That contradicts §4.4's
explicit rule that "a bonus plot can be unlocked in any season — the season does not
gate it", and it contradicts §4.4's own statement that "the season is a separate
thing… the plot is hers the moment she does the thing, and the season is the
world's clock, not a lock". §5.5 also says in winter "all plots remain open", which
contradicts its own per-season table for spring.

**This FRD resolves that inconsistency in favour of §4.4 and §5.5's dormant rule.**
**Bonus plots are NOT season-gated.** Once unlocked, a bonus plot stays unlocked
forever, and a bonus habit can be completed in any season. The seasonal bonus-plot
column of the research's table is recorded as superseded. This is the §9 CC-2
collision.

**"In flower", mechanically.** A plant **is in flower** when **both** hold:
(a) its family is in flower in the current season, and (b) the plant has reached the
`bloom` stage. A plant that has bloomed in a season when its family was not in
flower is **dormant** — it keeps its stage, it is not in flower, and it is not
punished. When its family's season arrives, it is in flower. This is the research's
dormant rule: "Winter slows growth and closes the flower's colour, but no plant
dies, no plot is lost."

The consequence for the garden screen: in winter, **no plant is in flower**, the
garden is quiet, and that is a *state*, not a failure. In spring, the foxgloves and
bluebells that have reached bloom are in flower and the rest are not.

**Runtime/constraint implication.** The season and the in-flower set are **computed
from the date**, not stored (see R-15). They are part of the projection the partner
receives, because "seasonal progression" is explicitly on the partner's *may see*
list in the research §8.2. One pure function `seasonFor(date)` (R-15) and one
`isInFlower(family, season, stage)`. The season's 28-day year is a constant.
Implementation cost: **easy**.

---

#### R-14 — What does winter's "growth slows" mean numerically?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Growth stops entirely in winter | Plants would not advance stage for one week in every four. That is a punishment for the season, and it makes a plant planted in autumn never mature — which the research's dormant rule forbids ("a plant that started growing in autumn is still there in spring"). |
| **B.** Growth advances at the normal rate; winter only closes the flowers | "Growth slows" would be untrue, and the season would have no mechanical effect on the habit loop. |
| **C.** The stage advances on the same thresholds, but a plant cannot enter `bloom` in winter — it holds at `bud` until spring | A delay of at most one season. Nothing is lost, nothing dies, and the season is felt. |
| **D.** Winter extends the maturity threshold | A change to the thresholds themselves, which would make maturity season-dependent and complicate R-02. |

**Approved: C.** Growth and its thresholds do not change in any season. The **only**
winter rule is: **a plant cannot enter `bloom` in winter.** A plant that reaches
growth 7 in winter is mature, stays a `bud`, and opens when that winter ends. The next
completion starts a new plant as usual, so a held bud may open while it is no longer the
plant on show; it then joins the collection. A plant already at `bloom`
stays at `bloom` — it does not regress, and it is simply not *in flower* (R-13).

**Reasoning.** Option C gives the season a real, felt, purely cosmetic-or-timing
effect without ever creating a loss, a deficit, or a missed opportunity. A plant
that was one step from blooming when winter arrived is not penalised — it is
*delayed*, and it blooms in spring. The delay is at most 7 days, one season, and it applies
only to the `bloom` transition, so the common case (a plant maturing during
autumn) is unaffected.

Option A is rejected outright: it would mean a plant started in autumn never
reaches bloom, which the research explicitly forbids. Option B makes the season
cosmetic. Option D spreads the season's effect into the growth arithmetic, which is
where the research wants it least.

**A note on the size of the effect.** Winter is 7 days of a 28-day year, so this
rule affects roughly one plant in four. It is a small rule. It is
specified because "growth slows" appears in the research and a specification that
silently dropped it would be quietly changing the research, not implementing it.

**Runtime/constraint implication.** `stageFor(plant, today)` returns `bud` instead of
`bloom` when the plant is not a hybrid, today is in winter, and `matured_on` falls in
**that same winter**. Otherwise a plant with growth 7 is in `bloom`. Because it compares
dates, no job has to run when spring arrives and nothing is written, and a plant that has
opened can never close again. The function lives in the shared domain module and is used by
the server and by the client's optimistic path. Implementation cost: **easy**.

---

#### R-15 — When does a season start and end, and how does it interact with the in-game date?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** The season is derived from the **real date** | The world's clock is the world's clock. A 28-day year means each season is 7 days. No play mechanic is required and nothing is spent. |
| **B.** The season advances with **play** — e.g. each completed day advances the world one step | A progression mechanic: the season would advance faster or slower depending on how often she uses the app, which makes the world clock a measure of engagement. That is a scoreboard in disguise, and it means the season is a thing to optimise. |
| **C.** The season is derived from the real date but advances only when she opens the app | A hybrid that has all of B's problems plus a confusion about what "today" means. |
| **D.** The season is fixed by the owner (she picks one) | Removes the rhythm the research wants and makes the season a setting rather than a cycle. |

**Approved: A.** The season is **derived from the real date** in the owner's
configured timezone. The year is **28 days**; each season is **7 days**:

| Season | Days of the year | Day index range |
|---|---|---|
| spring | 0–6 | 1–7 |
| summer | 7–13 | 8–14 |
| autumn | 14–20 | 15–21 |
| winter | 21–27 | 22–28 |

**The formula.** `dayOfYear = daysBetween(2026-01-05, today) mod 28`, and the season is
number `floor(dayOfYear / 7)` in the order of the table. Day 0 is **Monday 5 January 2026**,
the first day of a spring, so every season begins on a Monday and lasts one real week, and
the date of the next one is always known. (sub-decision OQ-J)

**Reasoning.** Option B is the dangerous one and it is worth naming why. If the
season advances with play, then the season becomes a function of how engaged she
has been — which means a season change is a reward for usage, and a *slow* user
would find their garden frozen in one season for months. The research's whole
position (§6.3, §6.5, §7.4) is that nothing in the garden measures her
performance. The world's clock is the one thing in the garden that is *not* about
her, and that is what makes it restful.

Option A also has a practical virtue: the partner's projection includes the season,
and a season derived from the real date means the partner's garden and hers agree
about the season without any synchronisation, because both are computed from the
same clock.

**Interaction with the in-game date.** There is exactly one date in the system: the
owner's current date in her configured timezone (R-24). The season is a function
of it. There is no separate "in-game date", no offset, and no way for the season to
be ahead of or behind the calendar.

**Runtime/constraint implication.** `seasonFor(date)` is a pure function in the shared
domain module; `date` is a calendar date, `YYYY-MM-DD`. The server always passes its own
current date in the garden's timezone, which it reads from the owner's `access` row (R-24).
It never passes the `day` of a check-in: `day` says which day a completion counts for, and
nothing else, so a tap sent just after midnight is judged by the season it arrives in. The
season is never stored in a column; it is always derived. Implementation cost: **easy**.

---

### 3.7 Area 5 — Bonus plots

#### R-16 — What exactly unlocks a bonus plot, and what does the plot contain?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** The bonus habit's **first ever completion** unlocks the plot, permanently | The research's explicit rule: "A bonus plot opens when its bonus habit has been completed at least once. That is the whole rule: no counter, no streak, no threshold to cross." |
| **B.** A counter — the plot unlocks at the Nth completion | Adds a second progress measure per bonus habit, which the research explicitly refuses ("adding a second progress counter would reintroduce exactly the scoreboard the design refuses"). |
| **C.** The plot unlocks when the habit reaches a rolling window of 5 | It means a plot is *withheld* until a week of effort — which reads as a locked door and reintroduces a threshold-to-cross. |
| **D.** All bonus plots unlock at once, at some point | No progression at all. The research wants each new plot to be "a new visual region of the same world" (Valheim's biome-unlock rhythm). |

**Approved: A.** A bonus plot unlocks on the **first completion of its bonus
habit**, ever, and stays unlocked **forever**. The plot contains **one plant of the
`perennial` family**, planted at the moment of the unlocking completion, and that
plant then follows the ordinary growth rules (R-04, R-05, R-14). The unlock
completion itself is a normal check-in and it **also** plants a seedling — so
completing "Tidy up" for the first time both opens the Greenhouse plot and seeds
its first perennial.

**Reasoning.** A is the research's own rule and the reason the research gives for
it is the right one: with the 7-day window as the only progress measure in the
game, "one tap, the plot is there, and it stays there" is the only unlock rule that
does not add a counter.

The "the unlock completion also plants a seedling" clause is a small addition the
research does not spell out, and it is included because the alternative — an unlock
that produces no plant — creates a habit completion that is *invisible* in the
garden, which breaks the design thesis that "the garden is a readable record of what
she actually did" (habit research §3.3). The first tidy-up of the day should be
visible in the garden.

The plot containing "one plant of the perennial family" rather than "a plant of the
bonus habit's own family" is a consequence of the research's §5.2 table, which maps
the whole bonus set to "Mixed perennials" with varieties "lavender, foxglove,
cosmos".

**Runtime/constraint implication.** The unlock is a **derived fact**, computed by
asking whether the bonus plot has any plant at all — one indexed existence query on
`plants`. The first check-in always plants one (FR-010), so this is the same fact, and the
projection can read it without touching `checkins` (FR-078). It is **not** stored in a
separate "unlocks" table, because it is derivable and a second source of truth
would be a divergence risk. The plant is a normal row in `plants` with
`plot_id = 'plot.07'` etc. and `family = 'perennial'`. Implementation cost:
**easy**.

---

#### R-17 — Do bonus plots ever affect core habits, and do bonus plants differ from core plants?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Bonus completions count toward core habits' windows, or core plants can appear in bonus plots | Two measures in one; a core habit's number would depend on a bonus habit. Forbidden by the design's one-measure rule. |
| **B.** Bonus completions are entirely inert — they unlock a plot and nothing else | Too inert: the completion produces no visible thing in the garden, which breaks the "readable record" thesis. |
| **C.** Bonus completions seed a `perennial` plant in their own bonus plot and touch nothing else | The plot is the reward; the core loop is untouched. |
| **D.** Bonus plants are identical to core plants in every respect, including cross eligibility | Then two bonus plants of the same family could cross, producing a second, unbounded family of hybrids — and the "36 hybrids" set would not be complete. |

**Approved: C and D-corrected.** A bonus completion grows a `perennial` plant in
its own bonus plot and touches **nothing else**. It does not affect any core habit's (sub-decision OQ-L)
rolling window, does not affect any core plant's stage, does not change the
season's behaviour, and does not count toward any score — **because there is no
score**. Bonus plots are **not** season-gated (R-13).

Bonus plants follow the same growth rules as core plants — the same four stages,
the same thresholds, the same monotone advance, the same winter rule — with two
exceptions: their family is always `perennial`, and **they are not eligible for
cross-pollination** (OQ-K). (sub-decision OQ-K)

**Reasoning.** The separation is what keeps the core loop pure: a busy week of
bonus habits cannot make a core plant bloom, and a quiet week of bonus habits cannot
affect a core habit's "N of the last 7". The research's §4.4 rationale is that the
bonus set "is where the game's variety comes from without endangering the core
five", and "without endangering" is exactly this separation.

The cross exclusion is a necessity, not a preference. The bonus family has three
varieties, so a variety-pair rule would allow six bonus hybrids — but the bonus
plots all share one family, so *every* bonus plant is in the same family as every
other, and the cross mechanic's "two mature plants of one family" would fire
constantly among the bonus plots. More importantly, the *research's* set of
collectible hybrids is the core ones; the bonus family exists for variety in the
garden, not for a second collection. Excluding it keeps the hybrid catalogue finite
and exactly as enumerated in R-12.

**Runtime/constraint implication.** The eligibility check for a cross is
`family != 'perennial'` on both parents — one predicate in the cross handler and one
in the invitation query. The bonus habit's check-in path is identical to a core
check-in's except that it writes to the bonus plot's id and uses the `perennial`
family and the perennial variety order. No special-casing of core anywhere.
Implementation cost: **easy**.

---

#### R-18 — Is the bonus plot's seed worth less than a core seed?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Yes — a bonus completion yields a lesser plant | "Lesser" needs a currency to be measured in, and the plant has no quantity. The only available axis would be size, which is a sprite property, and a smaller sprite is a smaller reward without being a different thing. |
| **B.** No — a bonus completion is worth one day of growth, same as a core completion | Symmetric, simple, and consistent with "there is no currency and nothing is spendable". |
| **C.** Yes — a bonus completion yields *half* a plant, accumulating | A fractional currency. Forbidden by §6.1, and it introduces the exact accumulation mechanic §6.4 refuses. |

**Approved: B.** A bonus completion is worth **exactly one day of growth**, the
same as a core completion (R-05). The research says bonus habits "are worth fewer seeds", and
this FRD interprets that sentence as **fewer seeds per unit of effort, not smaller
seeds**: a bonus habit's target is generally smaller (10 minutes of stretching versus
20 minutes of reading) and it unlocks a bonus plot rather than a core one, but
seven of them grow one whole plant, as anywhere else.

**Reasoning.** The research's phrase "worth fewer seeds" sits in a section whose
thesis is that there is no currency and nothing is spendable. Interpreted
quantitatively it would require a seed count, which is a counter. Interpreted as
"a smaller plant", it would make the bonus plants visually lesser, which is a
judgement encoded in the art — and the research forbids shame states, and a
smaller plant is a graded reward.

Option A is rejected for exactly that reason: grading the reward is the thing
§6.1 and §7.4's "no extrinsic-reward take-over" exist to prevent. If bonus habits
pay less than core habits, the correct optimisation is "do only the habits that pay
best", and the design has just built a scoreboard out of a garden.

What "fewer seeds" *does* mean, concretely: a bonus habit's **target is smaller**
and it opens a **different plot**, so the shape of the reward differs without its
magnitude differing. This is the same distinction the research makes in §2.4 between
"provide structure and visibility" and "provide a real external incentive" — both
are honoured by a plant.

**Runtime/constraint implication.** No code difference. The check-in path is
identical for a core and a bonus habit apart from the plot id and the family. This
rule's implementation cost is **zero**, and it is recorded in the FRD because
"worth fewer seeds" is a phrase an implementer would otherwise be obliged to
quantify. Implementation cost: **none**.

---

### 3.8 Area 6 — The two-player boundary

#### R-19 — Which fields does the partner's client receive?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** The full garden state including plot-to-habit associations | Leaks the habits. The research §8.2 is explicit: "the habit-to-plant mapping must be stored server-side and never sent to the partner's client… This is a data-model constraint, not a UI convention, because a UI convention leaks through a shared URL." |
| **B.** A projection: plots, plants (family, variety, stage, in flower, cross flag), season, and the variety catalogue — and nothing else | The grant is exactly as narrow as it appears: a link grants a garden, and the garden contains no habits because the garden is not made of habits. |
| **C.** The garden plus a count of plants per habit | Leaks habits. |
| **D.** A rendered image of the garden | Would satisfy the boundary but loses the "he can keep looking at it" property and requires a rendering pipeline on the server. |

**Approved: B.** The **garden projection** is exactly this, and nothing else:

| Field | Type | Notes |
|---|---|---|
| `season` | `"spring" \| "summer" \| "autumn" \| "winter"` | Derived from the date (R-15). |
| `day` | `YYYY-MM-DD` | The owner's current date. The only date in the projection is "today" — no completion dates, no planted dates of check-ins. |
| `plots` | array of plot objects | `id`, `kind` (`core`/`bonus`), `locked` (boolean), and the plant on it, if any. |
| `plants[].family` | enum | The **only** trace of origin. The mapping from habit to family never leaves the server. |
| `plants[].variety` | string | |
| `plants[].stage` | enum | |
| `plants[].in_flower` | boolean | Computed from family + season + stage (R-13). |
| `plants[].is_cross` | boolean | |
| `plants[].parent_varieties` | `[string, string]` \| null | The two parent **variety names**, for a hybrid. Enough to recognise it; contains no habit. |
| `varieties_found` | array of distinct `{ family, variety }` | The collection: every variety that has reached `bloom`. The family is needed because two families share a variety name (a white foxglove, a white iris). Reveals nothing about habits (R-08). |
| `crosses_available` | array of `{ family, parent_varieties }` | A cross invitation he can see but cannot act on — the garden's state, not a write path (D12). |

**Explicitly excluded from the projection:** every habit id, every habit name, every
target, every rolling-window count, every check-in, every completion date, every
per-family habit count, every "done today" flag, every plant id, every plant's `growth` number, and the owner's timezone. (sub-decision OQ-M)
A plant id is a running number, so it would tell the partner how many plants, and
therefore how many completions, there have been. His page keys each plant by its plot.

**Reasoning.** This rule is the single most consequential in the document; habit
research §8.1 says the whole design "turns into surveillance — which §8.1 argues is
the single most likely way this project fails", and the stack's D3 makes the
separation structural. The projection above is derived **entirely from the
`plants` table**, which has no habit column to join on. There is no path from the
projection to the habit log, because the projection is not computed from the habit
log.

The `crosses_available` entry is included because a garden the partner sees should
look complete — a cross invitation is part of "how the garden looks" — and it
contains only varieties. It creates **no write path**: no endpoint lets the partner
write to the garden (D12 / C17), so he cannot act on it.

**The enforcement is threefold**, as the stack requires: (1) **authorisation** —
`GET /api/habits` returns 403 for a viewer token on every path; (2) **schema** — the
projection query cannot join to `checkins` because the garden tables have no habit
column; (3) **type** — the Zod schema for the projection has no field for a habit id,
so adding one is a type error. The stack's CI gate G6 asserts the leak test.

**Runtime/constraint implication.** Two serialisers, two tables, two endpoints
(D3). The projection serialiser is a distinct Zod schema with no habit field. The
habit endpoint reads `checkins` and `habit_family` and is owner-only. The client's
partner build renders only the projection; the owner build renders both. The
projection is served `Cache-Control: no-store` — it is state, not an asset.
Implementation cost: **easy**.

---

#### R-20 — How is the viewer link generated, rotated, and revoked?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** A random 128-bit token, Crockford Base32 encoded (26 characters) | 128 bits of randomness is several orders of magnitude beyond what the threat model needs, at zero cost. Crockford's alphabet excludes I, L, O and U and is case-insensitive, so a copy-pasted link cannot be misread. |
| **B.** A shorter, human-typable code | The partner never types it — it arrives in a link. A short code is a short brute-force space, and the stack's threat model is a bearer capability carried in a URL. |
| **C.** The owner token itself in the URL | Leaks the one secret that can write. Catastrophic. |
| **D.** A token derived from the passphrase, so both roles share one secret | Then revoking the partner revokes the owner, and the partner's read access is as strong as her write access. |

**Approved: A.** The viewer token is **128 bits of randomness from
`crypto.getRandomValues()`**, encoded in **Crockford Base32 to exactly 26
characters** [8]. It is stored in the `access` table as a **SHA-256 hash**; the
plaintext exists only in the link and in the `localStorage` of two devices, the partner's
and the owner's. The capability link is `<base>/g/<token>`.

**The owner's copy (owner decision, 2026-12-22, §10 Q16).** The server cannot rebuild a
link from a hash, so the owner's device keeps the link when it is made, and "Copy link"
copies that. Her device already holds the owner token, so the copy adds no new risk. When
the settings sheet opens, the client checks the copy with one `GET /api/garden` using the
copied token; on a `401` it deletes the copy. A device with no copy, such as a new phone,
offers "Make a new link" instead. That is a rotation, so any earlier link stops working.

**The partner's address.** The notification and the partner's page need a way back to the
garden that does not carry the token. That address is `<base>/g/`: it reads the token from
the partner's `localStorage`, and with none stored it shows SC-04/invalid-token. A token in
the link replaces the stored one once the garden has loaded with it. The partner's pages
link a web app manifest of their own with `display: standalone` and **no `start_url`**, so the Home Screen icon opens
the link he added it from. This matters on iOS, where an installed app does not share
storage with Safari and must receive the token from its own first page.

**Rotation.** The owner can **rotate** the viewer token at any time. Rotation
revokes the current token, if there is one, and issues a new one, returning the new
capability link once. The first link is made the same way. The old link stops working
**immediately**, and the notification sign-up made with it is deleted. The partner opens the
new link, adds it to his Home Screen again and turns notifications on again.

**Revocation.** Revocation sets `access.revoked_at` on the viewer row. A revoked
token is rejected by the API **even though its hash is still in the table** — the
`revoked_at` column exists from day one precisely so that revocation is an update
and not a delete (the stack's Layer 7 requirement). The `access` row is never
deleted. The notification sign-up made with the token is, and so is the owner's copy of the
link.

**Reasoning.** 128 bits is not a marginal choice: at the full Workers free quota of
100,000 requests/day, a sustained brute-force sweep of the whole token space is on
the order of 10³⁴ years. The stack's Layer 7 also flags the two classic
implementation errors, and both are specified here: the token MUST come from
`crypto.getRandomValues()` and MUST NOT come from `Math.random()`; and the plaintext
token MUST NOT be sent to the server anywhere but in the `Authorization` header and the
link itself, or written to a log.

Rotation and revocation are both included because the stack requires the `revoked_at`
column to exist from day one so that a future change is additive. Including the
rotation flow in the FRD means the schema and the API are already right for it.

**Runtime/constraint implication.** `POST /api/access/viewer/rotate` (owner only)
sets `revoked_at` on the existing viewer row, deletes its notification sign-up, inserts a
new row with a fresh hash, all in one transaction, and returns the new link once. `POST /api/access/viewer/revoke`
(owner only) sets `revoked_at`, deletes the sign-up and returns nothing. The API looks the token up by
SHA-256 hash and compares `revoked_at`. Token comparison is a hash lookup, not a
string comparison, so there is no timing surface on the plaintext. Implementation
cost: **easy**.

---

#### R-21 — What does the owner passphrase do, and what must the app refuse?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** A passphrase-derived owner token: she sets a passphrase, it is stretched with a memory-hard KDF on her device, and the derived value is the owner token | The stack's settled D4, which is the one deliberate relaxation of C4. It buys recovery from a new phone with no email, no account, and no server-side reset. |
| **B.** A purely random owner token stored in `localStorage` | No password-shaped obligations, but losing the phone loses access. The owner has decided this must not happen (stack Wall 4). |
| **C.** A managed auth provider (Clerk, Supabase Auth, Auth.js) | Violates C4, adds a vendor, and reintroduces the email the whole design refuses. |
| **D.** A shared passphrase with the partner | Gives the partner write access to the habit log. Directly violates the two-player boundary. |

**Approved: A**, with the following obligations, all of which the stack names as
non-optional.

**What the passphrase does.** The owner sets a passphrase during setup. It is
**never stored** by the app and **never transmitted**. On her device it is stretched
with **Argon2id, or PBKDF2 with a high iteration count**, using a per-garden random
salt [7]. The derived value **is** the owner token. The server stores only a
**SHA-256 hash** of the owner token, together with the **KDF identifier and the
salt** in the `access` row, so that a future change of KDF parameters is a
**migration** and not a mystery.

**What the app MUST refuse.** The setup flow **MUST refuse** a passphrase that does
not meet the minimum strength, and **MUST NOT** accept a one-word passphrase. The
minimum is: **at least 12 characters** and at least **3 distinct character
classes** (lower case, upper case, digits, or a symbol), or a passphrase of **at
least 20 characters**. A passphrase that fails this check is refused at setup, with
the reason stated in plain words.

**What the app MUST say.** On first setup, and on the recovery screen, the app
**MUST** state plainly, in the owner's own view, that **the passphrase is the only
way back into the garden** — that there is no email, no reset link, and no
recovery code, and that the garden's data is safe but its *access* is not.

**What the app MUST NOT do.** It MUST NOT log the passphrase or the derived token;
MUST NOT include the passphrase in any export (D6); and MUST NOT place the owner
token in a URL that can be shared.

**Reasoning.** Option B is rejected on the owner's explicit requirement (the stack's
Wall 4): "she must be able to recover her garden". Option C violates a hard
constraint and adds a second bill. Option D destroys the two-player boundary.

The passphrase-strength obligation is the **price** of relaxing C4, and the stack
is explicit that it is not optional: "a weak passphrase is a lost garden". The
12-character minimum is chosen to be reachable by a human writing a sentence — a
four-word phrase passes — without being reachable by a short dictionary word. The
stack's own reasoning is that "the mitigation is the passphrase's own strength",
and it also requires the derivation to be "set for the slowest phone in the
household rather than the fastest".

**The KDF parameters themselves are not fixed here.** The stack lists them as
genuinely open ("The passphrase's specifics (D4)… What is not decided is the KDF
and its parameters, how strong the passphrase must be, and what happens if she
forgets it"). This FRD fixes the *contract* — that the KDF identifier and salt are
recorded in the access row so a parameter change is a migration — and left the
parameter values to §10 Q1, where the owner confirmed them on 20 December 2026.
The parameter choice has a security consequence and belongs to the owner.

**Runtime/constraint implication.** The KDF runs **on her device**, so it costs the
server nothing and a guess costs her phone time rather than the server's. The
`access` row carries `kdf` (`'argon2id'` or `'pbkdf2-sha256'`), `kdf_salt`, `kdf_iterations`
or `kdf_memory_cost`, `kdf_parallelism`, and `role = 'owner'`. The server compares
SHA-256 hashes of the presented token and never re-derives anything. The passphrase
never appears in a request. The derived token appears in the setup body once, and after
that only in an `Authorization: Bearer <token>` header. Implementation cost: **moderate** (the
strength check and the derivation are security-critical and need their own tests).

**Setting up and coming back (owner decision, 2026-12-22, §10 Q15).** The salt is made on
the owner's device at setup, from 16 bytes of `crypto.getRandomValues()`. Setup sends the
derived token with the KDF identifier, the salt and the cost parameters. A new phone has
none of these, and without them the right passphrase gives the wrong token. So
`GET /api/setup` returns them to anyone who asks, with no token. With no owner token
stored, the client asks it once when the app opens: an answer of `{ kdf: null }` means SC-03/setup,
anything else means SC-03/recovery with those exact parameters. A stored owner token that
gets a `401`, as after a restore, leads to the same question and the same two screens; the
old token is replaced only when the new one works. The settings sheet's check of the copied
link (R-20) is not part of this: its `401` only deletes the copy. If `GET /api/setup` itself
cannot be reached, the client shows SC-01/error or SC-01/offline, never a passphrase field.

**What that reveals.** Anyone who has the app's address can tell that a garden exists, and
can read a salt. A salt is not a secret: it opens nothing without the passphrase, and the
token's hash never leaves the server. Apart from the `409` below, no other
response says whether a garden exists.

**Setup works once.** `POST /api/setup` has no token to check, so it MUST refuse with `409`
when an owner row exists, in the same statement that inserts the row. Otherwise anyone with
the address could take the garden over. On a `409` the client shows SC-03/recovery. This
also covers a setup whose reply was lost: the same passphrase then opens the garden.

---

#### R-22 — What does the notification contain, and what may it reveal?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** "Your partner grew a foxglove" | Names the habit's family. §8.2's "which habit produced which plant" is on the **cannot see** list, and family is the direct proxy for habit. Leaks. |
| **B.** "A new plant bloomed in the garden" | Reveals nothing about habits, but it is also not interesting — it is a status line. The research wants a *moment* (§8.5: "the rarest, most delightful event in the game"). |
| **C.** A plant identity and a garden link — "a purple foxglove bloomed" | The plant's own variety and family, and a link to the garden. It reveals that *a* plant exists and what it looks like, which is exactly what the garden he can open already shows him. It reveals nothing about *which habit* produced it — the family is the garden's vocabulary, not a habit label. |
| **D.** A rendered image of the new plant | Dwarfs C and requires an image pipeline. |

**Approved: C.** The notification payload carries:

| Field | Value | Why it is allowed |
|---|---|---|
| `title` | `<Variety> <Family> bloomed` — e.g. "Purple foxglove bloomed" | Identifies the plant. The partner will see this exact plant in the garden. |
| `body` | A fixed, pleasant sentence per event type — e.g. "Something new is in flower." | Carries no habit, no count, no date. |
| `url` | `<base>/g/` | Tapping opens the garden, fetch-on-load. The page reads the token from his `localStorage` (R-20), because the server holds only its hash. |
| `icon` / `badge` | Static assets | No per-user content. |

For a cross: `title` is `"A new hybrid: <hybrid variety>"` and the body names the two
parent varieties.

**The notification MUST NOT contain**: a habit id, a habit name, a target, a
rolling-window count, a check-in date, a per-habit count, a streak of any kind, a
"you are behind" phrasing, or the owner's timezone.

**Reasoning.** Option A is the leak that the whole two-player design exists to
prevent, and it is a *subtle* one — "foxglove" is a nice word that happens to be
the reading family's plant, so it is exactly the kind of leak a UI convention
fails to prevent. The projection rule (R-19) and this rule must therefore be
consistent: **the notification says the same things the projection says, and no
more.** The partner can learn from the notification exactly what he could learn
from the garden page. That is the test, and it is a testable one. (sub-decision OQ-N)

Option B is rejected as uninteresting: the research wants the partner's delight
moment to be the *rarest* event in the game, and a generic status line is not that.

The wording rule "never 'you are behind'" applies to notifications as much as to
the app (habit research §6.5). A notification that said "2 habits left" would be
both a leak and a shame state.

**Runtime/constraint implication.** The push payload is constructed by a function
that takes **only** the plant row and the projection's display names — it has no
access to the habit log, so it *cannot* leak one. The `web-push` package sends a
JSON payload; the VAPID keypair lives in a Wrangler secret and the public key in
the app. The send happens after the write succeeds and its failure is caught
(D7). The partner's `PushManager.subscribe()` call must be inside a direct user
gesture, and on iOS it requires the Home Screen web app [3] — so the garden page must
show an install prompt *before* the subscribe button (D7 / C11). Implementation cost:
**easy**.

**Who saves the sign-up (owner decision, 2026-12-22, §10 Q14).** The subscription is made on
the partner's phone, which holds only the viewer token. So that token may save and delete
**one** thing: the sign-up made with it. There is one sign-up per link; a new one replaces
the one before. The owner token cannot save one, because she gets no notifications (R-26).
The sign-up holds a push address and two keys, and touches no garden or habit table. The
page offers "Notify me" until he turns notifications on, then "Turn off". What his phone
knows decides which: the browser's permission, its live subscription, and the link the
sign-up was saved with, which is kept in `localStorage`. The page does not ask the server.
A sign-up replaced from another device therefore still reads as on until he turns it off
and on again. When saving or turning off does not go through, the page keeps the state it
had and says so in one line.

---

### 3.9 Area 7 — The daily loop

#### R-23 — What is the exact sequence and state of a day's interaction?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** A form: open, pick a habit, press submit | Breaks C12 ("the tap is the habit") and makes the app feel like a ledger with a skin on it. |
| **B.** The garden screen, six core plots, each a single button; tap to record | The research's §10 loop exactly. One tap, no modal, no confirm. |
| **C.** A checklist list of habits with checkboxes | Reads as a to-do list, which is the ledger the design refuses. |
| **D.** The garden screen plus a separate "log" tab | Splits the ritual in two and makes the daily habit two habits. |

**Approved: B.** The daily sequence is:

1. **Open.** The garden loads at the current season with every plot in its fixed
   place; the yard scrolls vertically and never horizontally. No onboarding, no
   modal, no interstitial.
2. **Look.** The garden shows each core plot's plant and the habit's name. The
   habit's rolling window is not on the garden: it is in the habit detail sheet
   (SC-02) and, as the habit's seven day marks, on its card in the collection.
3. **Tap.** Tapping a core plot **records that habit for today in one tap**. The
   sound and the tap's animation start **immediately and locally** — they do not
   wait for the server (C9).
4. **See.** The plot is watered, and its plant has grown or a new seedling stands there
   (R-05). A second tap on the same plot that day is
   a no-op and produces no second animation (R-03).
5. **Bonus, optionally.** A bonus plot is reachable from the garden; tapping it
   records the bonus habit for today in one tap, and the first such tap also unlocks
   the plot's contents (R-16).
6. **Close.** No confirmation, no summary, no prompt.

**Undo.** Habit research §10 says "Undo must be one tap as well, and must not be
scolded." This FRD resolves that requirement against R-03: **the MVP has no undo
button, and the second tap is idempotent.** The reason is that undo is a *mutation*,
and R-03 rejects mutations on the write path so that the idempotency guarantee
survives into a future offline implementation. The research's actual intent — "a
mis-tap must be trivially correctable and must not produce a scolding" — is
satisfied differently: a mis-tap on a plot that was already done today is **a
no-op**, so there is nothing to correct and nothing to be scolded about. A
*mis-tap on the wrong plot* is corrected by tapping the right plot, and the wrong
plot simply reads as done today. §11 records a true undo as a proposed addition.

**Runtime/constraint implication.** The tap handler is a single function that (a)
applies the optimistic transition synchronously, (b) plays the sound and starts the
animation synchronously, (c) enqueues the pending write, (d) returns. The server
response then confirms (drop from pending) or fails (roll back visibly). No round
trip is on the critical path of the animation (C9). The audio context is unlocked by
the first user gesture — which the habit tap is. Implementation cost: **easy**.

---

#### R-24 — Which day does a tap belong to across midnight?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** The server's date, in UTC | The server is in UTC; a tap at 11pm local would often land on the wrong day, and "today" in the garden would disagree with "today" on her phone. |
| **B.** The client's local date, in the device's timezone | Correct per device, but the device's timezone can differ from the owner's chosen one (she travels, or she changes the phone's timezone while travelling). The check-in key would then be inconsistent between days. |
| **C.** The **owner's configured timezone**, which she sets once at setup | One definition, stable across devices, and recoverable: the garden has one owner with one timezone. |
| **D.** UTC with a configurable offset per check-in | The offset becomes part of the key's meaning and can be wrong. |

**Approved: C.** The **owner sets a timezone at setup** (defaulting to her device's
current timezone). The app computes `day = the current date in that timezone, as
YYYY-MM-DD`. The check-in's `day` is that string. (sub-decision OQ-O) The client sends the `day` value
it computed; the server stores it and trusts it, because the request carries the
owner token.

**The day boundary.** The day rolls over at the instant the owner's timezone moves
past midnight. A tap at 00:02 belongs to the new day; a tap at 23:58 belongs to the
old one. The **season** follows the same clock (R-15), so it turns at the
same midnight.

**What happens to a tap that races the boundary.** The client computes the `day`
**once**, at the moment of the tap, and sends that value. The write is not
recomputed server-side, so a request that crosses midnight still records the day
the tap happened on. This matters: recomputing server-side would make a tap at
23:59:59.9 record as the next day if the request arrived at 00:00:00.1.

**Reasoning.** Option A is wrong for a personal-use app whose whole day
granularity is "the day she did the thing". Option B is nearly right and is
rejected because the timezone is a property of the *garden*, not of the phone: if
she flies to another timezone, her phone changes and the key's meaning changes
under her, which would silently split a habit's history across two day sequences.

The client's `day` being trusted by the server is safe because only the owner token
can write, and the owner is the one whose day it is. It is also necessary: the
server has no way to know the owner's timezone beyond what is stored with the
access row.

**When the date changes while her page is open.** An installed app is often left open and
picked up again the next morning. The client works out the garden's date again at two
moments: when she comes back to the page (`visibilitychange`), and at each tap. If the date
has moved on, it brings the picture up to date **from what it already holds**: watered soil
goes back to plain soil, the seven day marks move along, and the season, stages and in-flower
states are computed for the new date. It sends no request and uses no timer (FR-128). The
tap that found the change is then an ordinary first tap of the new day. The theme is still
chosen once per page load, and the partner's page does none of this (FR-083).

**It is set once.** The MVP has no control and no endpoint that changes the timezone after
setup. So the garden's date never moves backwards, and nothing that has happened in the
garden can un-happen because a clock was changed.

**Runtime/constraint implication.** The owner row in `access` carries the **IANA timezone
name** in its `timezone` column (§7.3), written by `POST /api/setup`. The server needs it to
know the garden's current date: for the season, for a winter bud (R-14), for `matured_on`
and for a cross. The client gets it from `GET /api/habits`, resolves it with the platform's
`Intl.DateTimeFormat` and formats the date with `en-CA` (which yields `YYYY-MM-DD`
natively). The server stores `day` as the client-computed string. Implementation cost:
**easy**.

---

#### R-25 — What is the "evening wind-down" state, and what does it show?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** A modal that appears at a fixed hour | A modal interrupts. And "it is 21:00" is not an event worth interrupting anything for. |
| **B.** A section of the garden screen that becomes the focus after the configured evening hour, showing what grew today | A state within the screen, not an interruption. It gives the day a natural close without a nag. |
| **C.** No wind-down at all | The research §10 asks for one: "the daily loop benefits from having a natural close, the way a Stardew day ends at the bed." |
| **D.** A summary screen the owner must navigate to | Adds a screen and a navigation step to a ritual that should be one gesture. |

**Approved: B.** The garden screen has an **evening wind-down state**, entered
automatically when the local time in the owner's timezone reaches the configured
evening hour (default **21:00**, adjustable between 18:00 and 23:00 in settings).

In that state:

- The garden's collection entry becomes a **"today in the garden"** summary: it
  opens the plants that grew today, one card each. The yard itself does not
  change (amended by the owner on 21 December 2026, §10 Q9).
- The core plots remain **tappable**. A late completion at 21:30 must still work,
  and must still grow the plant.
- The summary shows **no counts, no totals, no "you did N of 6"**, and no progress
  bar. It shows what *grew*.
- The summary **MUST NOT** show anything about what was missed. There is no "you
  missed" row, because there is no such thing (R-04) and a summary that mentioned
  it would be a shame state.

**Reasoning.** Option A is rejected because a modal is the interruption the
wind-down exists to avoid. Option C drops a feature the research asked for. Option
D adds a screen to a one-gesture ritual.

The "shows what grew, not what was missed" clause is the load-bearing part. A
wind-down that showed "4 of 6 done" would be the daily quota pressure that §6.5
forbids; a wind-down that showed "1 missed" would be a shame state. The summary is
**a record of the good thing**, which is the same principle as the partner's view.

The default hour of 21:00 is a *default*, not a rule about her schedule; it is
adjustable precisely because the research is explicit that a target she did not
choose is a goal she will not pursue (Q5).

**Runtime/constraint implication.** The wind-down state is a **client-side render
state** of SC-01, computed from the local time in the owner's timezone against the
configured evening hour. It is a state, not a screen — it is not separately
navigable and it does not appear in the route table. The setting is stored in
`localStorage` on the owner's device (it is a personal preference, not garden
state). Implementation cost: **easy**.

---

#### R-26 — How are reminders scheduled, and what do they say?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Reminders to the owner in the MVP | Habit research Q3 says no: "Yes for the partner only (new plant / cross). No for her in v1. Her reminder cadence is unknown." A reminder cadence that has never been tested is a nagging mechanic invented from nothing. |
| **B.** No reminders in the MVP; the rule is fixed here so that the feature can be added without re-deciding its tone | The rule is specified and the feature is deferred. The stack's D7 already notes that a later reminder would use the same Web Push path and the same Home Screen install requirement. |
| **C.** Reminders that say "you have 2 habits left" | Directly forbidden by habit research §6.5 ("you are behind" is a state the design refuses) and §10 ("the garden is waiting", not "you have 2 habits left"). |

**Approved: B.** **Reminders to the owner are not in the MVP.** This rule fixes
them anyway, so that a later implementation cannot invent a shame state:

- A reminder **MUST** be **neutral and pleasant**. Approved wordings are of the form
  *"the garden is waiting"*, *"a quiet evening in the grove"*. A reminder **MUST
  NOT** state a remaining count, a completion count, a comparison with a target, a
  streak, a deficit, or anything of the form "you are behind" / "2 left" /
  "don't forget".
- A reminder is **local-time based**, not activity based. It fires at a configured
  hour in the owner's timezone on a configured cadence (default: one per day), and
  **MUST NOT** be sent more than once per day.
- A reminder is **never** sent if it would be the second notification of the day,
  and it is **suppressed entirely** if the owner has already recorded every core
  habit that day — a reminder to someone who has finished is a scold.
- Reminders to the owner are technically identical to the partner's push (D7): the
  same Web Push path, the same VAPID keypair, and the same iOS Home Screen
  requirement.

**Reasoning.** Option A is rejected because the research explicitly deferred it and
because the cadence is the unknown. Option C is the exact failure the research
names.

The "suppressed if everything is done" clause is a design decision rather than a
requirement from the research, and it is included because a reminder that arrives
after she has finished her day is the purest possible guilt machine: it tells her
that she did something, when she did everything, and that she should have done it
earlier.

**Runtime/constraint implication.** The rule has **no runtime cost in the MVP** —
there is no reminder code path, no schedule, and no notification to the owner. It
is recorded as a constraint on a future implementation, and it is implemented by the
*same* Web Push helper the partner uses, so that adding it later is a schedule and
a copy change rather than a new mechanism. Implementation cost in the MVP: **none**.

---

#### R-27 — What does the tap do with no connection?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** The tap is queued locally and sent when the connection returns | The offline-first model the stack's C5 excludes. It requires an outbox, a sync protocol, a retry policy, and a per-day merge rule — all of which must be correct before the first habit is ever recorded. |
| **B.** The tap fails visibly and records nothing; the optimistic write rolls back | The stack's D5 and A6: "the UI must fail loudly and safely when the network is absent… the MVP does not queue writes for later." The research's own words: "a habit that appears to be recorded but is not is far worse than a tap that says 'no connection, try again'." |
| **C.** The tap appears to succeed and the client keeps it in memory | The exact failure the research warns against. |
| **D.** The app refuses to open offline at all | The research requires the shell to open and say "you're offline — reconnecting" (the stack's Layer 11). Refusing to open would be a browser error page. |

**Approved: B, with D rejected and the shell kept.** The service worker caches the
**app shell only**; `/api/*` is never cached and the check-in POST is never
intercepted. The app therefore **opens offline** and shows a visible offline
banner.

On a tap with no connection:

1. The optimistic transition **is applied** and the sound and animation play — the
   immediate feedback the reward-timing research demands (C9), because the owner
   did the thing and deserves the feedback regardless of the network.
2. The write **fails**. The optimistic transition **rolls back** — the plot returns
   to its prior state, visibly.
3. A **visible, non-shaming message** appears, naming the cause and offering a
   single **"Try again"** action. The message does not apologise, does not say she
   failed, and does not scold.
4. **Nothing is recorded anywhere.** There is no outbox, no queue, no local cache
   of pending writes, and no retry loop.

The rollback is **mandatory**, not optional: (sub-decision OQ-P) a plant that appears to have grown but
was not recorded is the precise failure mode the research names, and it is the one
the stack's CI gate G8 exists to catch.

**Reasoning.** Option A is rejected because C5 is a hard constraint and because the
MVP's job is to test one question — whether the loop is pleasant enough to come
back to tomorrow — which does not require a sync engine. The schema is already
shaped for offline later: the composite primary key makes per-day last-write-wins
correct for exactly two clients, and the stack's Layer 11 says the store sketch
already has the seam (`#pending` becomes the outbox).

Option C is rejected for the reason above. Option D is rejected because the shell
must open.

**Runtime/constraint implication.** The service worker MUST NOT cache `/api/*` and
MUST NOT intercept the POST (stack CI gate G9). The store's `recordHabit` applies
the transition, enqueues the write, and awaits the response; on a rejected promise
it rolls the transition back and raises a visible error state. Implementation cost:
**easy**.

---

### 3.10 Area 8 — Deferred features & extension points

#### R-28 — What are the extension points for the dog (Lady) and for the people?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Build the dog and the figures now | Habit research §5.3 is explicit: "The dog must be added after the loop, never before. A dog in a garden where nothing grows correctly is a sad dog in an empty garden, and it would make the emptiness feel like her failure." |
| **B.** Build nothing and record nothing | The rules would be lost, and a future implementation would reinvent them — with a good chance of inventing a *losable* dog. |
| **C.** Specify the extension points and the rules now; build nothing | The research's own approach: "§5.3 specifies the dog's role and rules without the character being present. §9.2 defers it, and §9.2 argues why deferring is the correct order." |

**Approved: C.** The dog and the figures are **not in the MVP**. Their extension
points and their binding rules are specified here so that a future implementation
cannot violate them.

**Amended by the owner on 21 December 2026 (§10 Q8).** Two avatars are in the MVP:
the **owner's figure**, who walks the yard as the player, and the **partner's
figure**, who sits on the porch as scenery. They are not the figures of the rules
below and they are not the dog; the dog and every other figure stay deferred.

**The avatars' rules (binding in the MVP).**

1. They are **always present**. Neither avatar is ever absent, tired, sad,
   neglected or unavailable, on either page.
2. They **never react to performance**. Nothing about a habit, a check-in, a
   rolling window, a missed day or a season's outcome changes how they look or
   behave. The owner's figure walks to a plot she taps and waters it; that is the
   same animation for every tap and is not a reward.
3. They **carry no data**. Their position and pose are local presentation state
   only: never persisted, never sent to the server, never exported.
4. They are **not in the projection**. The projection has no `figure`, `avatar`
   or `dog` key (FR-090), and the partner's page draws both avatars from its own
   client code, not from anything the server sends.
5. They are **not per-habit**. Neither avatar belongs to a habit or a plot, so the
   critical constraint below (no per-habit figure) holds.

**The dog's rules (binding on any future implementation).**

1. The dog has **no losable state**. There is no hunger, no cleanliness, no mood
   that degrades. Nothing she can fail to do affects the dog's state.
2. The dog is **never sad**. It reacts to the *garden* — visibly content in a
   thriving garden, calm in a quiet one — never to a streak, a count, or a
   comparison.
3. The dog is **named Lady** and the name is **not hers to change**.
4. The dog is a **presence, not a mechanic**. It grants no bonus, unlocks no plot,
   and counts toward nothing.
5. The dog is an **extension point on the garden surface**, not a second app
   surface: a position in the garden, a set of poses, and nothing else. It has no
   independent write path, no persistence of its own state, and no endpoints. (sub-decision OQ-Q)

**The figures' rules (binding on any future implementation).**

1. They are **present, not absent**. No figure ever leaves, dies, is neglected, or
   becomes unavailable. The garden gains them over time and keeps them.
2. They are **not a reward for performance**. A figure MUST NOT appear because she
   had a good week and MUST NOT be withheld because she had a bad one. They arrive
   on a **narrative schedule** — a function of the garden's age, never of her
   behaviour.
3. They are **not a mechanic**. They grant no bonus, unlock no plot, and count
   toward nothing.
4. They **MUST NOT** become a scoreboard in disguise. The test is the same one the
   research uses: "a figure that appears in response to behaviour is a report; a
   figure that was always going to arrive, and that just has not arrived yet, is a
   resident." (sub-decision OQ-R)

**The extension points themselves.** These are the seams a future implementation
would use. They are named so the schema does not have to change when the features
land.

| Extension point | Where it lives | State in the MVP |
|---|---|---|
| The dog's presence and pose | A position in the garden surface + a sprite set | **Absent.** No rows, no columns, no endpoints. |
| The figures' presence | A position in the garden surface + a sprite set | **Absent.** The two avatars are present (see the amendment above); they are client-side scenery and add nothing to the projection. |
| A narrative schedule | A function of the garden's age (days since setup) | **Absent.** |
| The partner's decorations | The `decorations` table | **Specified, unwritten** (see R-29). |
| The season's own events | The season function (R-15) | Present. |
| The export's schema | `manifest.json` (R-30) | Present — and the manifest carries the DDL, so a restored garden has the tables a future feature needs. |

**The critical constraint on all of these.** Nothing deferred may introduce a
**state that can be lost**, a **shame state**, a **per-habit figure**, or a
**write path for the partner**. The garden's surface may gain more things; the
garden's *rules* may not gain any new way to lose.

**Reasoning.** Option A is rejected on the research's own ordering argument, which
is a design argument and not a scope argument: the emotional layer only works if
the underlying loop is already satisfying, and a sad dog in an empty garden would
make the emptiness feel like her failure — "precisely the what-the-hell effect the
whole §6 position exists to prevent".

Option B is rejected because a rule that is not written down is a rule that gets
invented by whoever writes the feature, and the Tamagotchi template is the default
that gets reinvented. The five rules above are the answer to that risk.

**Runtime/constraint implication.** **No runtime cost in the MVP.** The two
avatars are client-side sprites with no server state, so they cost nothing here
either. The `plants` table is the garden's surface; a future dog or figure would be rendered from the
same projection with an additional element type, and the projection's schema would
gain a field with no habit field — the separation (R-19) would be preserved by
construction. No table is added. The `decorations` table is the one place where a
schema row exists for a deferred feature, and it is specified in the stack
(R-29). Implementation cost in the MVP: **none**.

---

#### R-29 — Where do the partner's deferred writes live?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Build the decorations endpoint now | Forbidden by stack D12 / C17: "The partner writes nothing in the MVP." The stack's Wall 3 is explicit that this was an owner decision, and building it would also make the projection separation a discipline rather than a structural fact. |
| **B.** Omit the `decorations` table entirely | The stack's schema already includes it "so the schema is stable when it returns" — and a table added later is a migration against a live database. |
| **C.** Specify the table, write nothing, and describe the write path as a schema-level extension point | Exactly the stack's position, and the prompt's instruction: "describe the partner's deferred write path as a schema-level extension point, not a screen." |

**Approved: C.** The `decorations` table exists in the schema, is **empty and
unwritten** in the MVP, and **no endpoint lets a viewer token write to the garden or the
habit log**. A viewer token reaches exactly three endpoints: `GET /api/garden`, and
`POST` and `DELETE /api/push/subscribe` for his own phone's sign-up (§10 Q14).

The table is specified as:

```sql
CREATE TABLE decorations (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  kind         TEXT NOT NULL,      -- 'gnome' | 'note' | 'lantern'
  placed_at    TEXT NOT NULL,      -- 'YYYY-MM-DD'
  owner_token_hash TEXT NOT NULL   -- the placing party's token hash
);
```

The deferred write path, when it comes, is: a `POST /api/decorations` endpoint
authorised by role on the `access` row (a write capability added to a role, not a
new table), a `status` column for her accept/ignore (not in the MVP schema, because
it is not in the MVP), and a projection that composes decorations with plants —
"so that the read path can already compose plants with decorations without a second
migration", as the stack puts it.

**Reasoning.** Option A is rejected as a settled owner decision (D12), and because
of what it buys: with no viewer write path into the garden, "there is no write path for the habit
log to leak through", and the content-moderation question disappears entirely
because there is no free-form text in the system.

Option B is rejected because the stack's schema deliberately includes the table "so
the schema is stable when it returns". A schema change against a live D1 database
is a migration, and the stack's G2 gate exists because "an agent's 'cleanup' must
not delete a decade of history".

**The note column.** `kind = 'note'` implies free-form text, and the stack's
reasoning is that "there is no free-form text anywhere in the system" *in the MVP*.
That is true of the MVP and would cease to be true of the deferred feature; when
decorations return, free-form text brings a moderation surface with it, and that
cost should be paid knowingly. It is recorded in §11.

**Runtime/constraint implication.** The table is created by the initial migration and
is never written. A deterministic check asserts that no request handler contains an
`INSERT INTO decorations` and that no route other than the three above accepts a viewer
token. Implementation cost in the MVP: **none** (one DDL statement).

---

#### R-30 — What does the export contain, and how is it restored?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** A platform snapshot (D1 time-travel, provider backups) | Not portable, not human-readable, and it survives exactly one vendor failure. The research's requirement is "plain, durable, human-readable". |
| **B.** A daily CSV + `manifest.json` commit to a Git repository | The stack's D6 and R6. Plain, diffable, self-describing, and vendor-independent. |
| **C.** Email the export to herself | Requires a vendor, has attachment limits, and is not diffable — a silent partial export would go unnoticed. |
| **D.** Commit the export into the application repository | Couples the garden's history to the code repository's visibility and muddies the git history. |

**Approved: B.** A **Cloudflare Cron Trigger fires once a day** and writes four
files into a Git repository:

| File | Contents | Format |
|---|---|---|
| `garden/plants.csv` | Every plant: id, plot, family, variety, planted_on, growth, matured_on, is_cross, parents | CSV with a header row |
| `garden/checkins.csv` | Every check-in: habit_id, day, created_at | CSV with a header row |
| `garden/habit-family.csv` | The habit-to-family mapping | CSV with a header row |
| `garden/manifest.json` | Schema version, export timestamp, row counts per table, and the complete DDL | JSON |

**The export MUST NOT contain** the passphrase, the owner token, the owner token's
hash, the KDF salt, the viewer token, the viewer token's hash, or the push
subscription endpoint. §10 Q3 was answered on 20 December 2026: **the salt is
withheld** and FR-065 governs, so the export contains nothing that would let a
reader mount an offline passphrase attack. A restore therefore re-runs setup with
a fresh salt, which yields a new owner token.

**Restore.** Restoring is a documented manual act, not a button: create the tables
from the DDL in `manifest.json`, then load the CSVs. The manifest's DDL is what
makes this possible — "a CSV without its schema is a museum artifact; a CSV with its
schema is a backup."

**The export runs on a schedule, not on change** (stack D8): one request a day is
spent whether or not the garden changed, so the backup exists even for an untouched
garden. The export **MUST NOT** run inside a user-facing request handler.

**Reasoning.** Option B is the stack's settled decision and it satisfies the
research's R6 in the exact terms the research set: "a plain, durable,
human-readable format — ideally a file in a repository, so the history is
inspectable and forkable, and the project can outlive any single account".

The manifest's inclusion of the DDL is the detail that makes the difference, and it
is worth stating why: the export's purpose is not to be read but to be **restored
by someone who does not have the application**. A CSV file with seven columns and no
schema is ambiguous in a year. The manifest removes the ambiguity.

The export must be **cumulative**, not incremental, and the manifest carries the
schema version so that a future change of format is detectable rather than
silent.

**Runtime/constraint implication.** The Cron Trigger runs in the same Worker and
uses the same D1 binding. It reads all four tables and writes the four files through
the GitHub Contents API with a commit message carrying the export date and the row
counts. The CSV **MUST** be generated by a library, not by string concatenation — a
hand-rolled escape function that mishandles a comma inside a quoted field is the
stack's named hallucination risk, and the CSV format must be pinned in
`package.json`. The repository token lives in a Wrangler secret and **MUST NOT**
appear in a tracked file (stack CI gate G3). The export costs one request a day
against a 100,000/day allowance. Implementation cost: **easy**.

---

## 4. Page & screen inventory

Four screens. Each is a route in the client-rendered SPA. **Every screen state
listed below is a distinct, implementable render state** — an implementer can build
every screen from this section alone.

The MVP's screen count is deliberately small. The garden is the product; everything
else is a sheet over it. The partner has **one** screen of his own and no
navigation.

### 4.1 Screen index

| ID | Route | Screen | Purpose | Owns |
|---|---|---|---|---|
| **SC-01** | `/` | The garden | The one screen she uses. Six core plots, up to six bonus plots, the current season, and today's tap targets. | FR-001 – FR-034, FR-060 – FR-070, FR-120 – FR-124 |
| **SC-02** | *(sheet over SC-01)* | Habit detail sheet | The per-habit history and rolling window. Reached by tapping a plot's info affordance. | FR-035 – FR-042 |
| **SC-03** | *(sheet over SC-01)* | Settings & about | The passphrase, the viewer link, the export status, the audio toggle, and the evening hour. Also the first-run setup. | FR-043 – FR-059, FR-071 – FR-075 |
| **SC-04** | `/g/:token`, `/g/` (R-20) | The partner's garden | The read-only, fetch-on-load projection. A different client build from SC-01. | FR-076 – FR-088, FR-125 – FR-128 |

### 4.2 Screen states

#### SC-01 — The garden

| State | Rendered when | Required content |
|---|---|---|
| `SC-01/empty` | The garden has no plants yet and the owner has never recorded a habit. | The season label; the six core plots as empty slots; the six bonus plots as locked slots; the two avatars (R-28); a single line inviting the first tap. **No empty-state shame.** No "0 of 7", no tutorial gate. |
| `SC-01/loading` | The garden projection is in flight. | A skeleton of the plots with the season label. No partial plant data. The app shell is already painted. |
| `SC-01/populated` | The projection has loaded and the garden has at least one plant. | The season label; every core plot with its plant, its stage and the habit's name; every unlocked bonus plot with its plant; every locked bonus plot as a neutral slot; the two avatars (R-28). The tap targets. The yard scrolls vertically, never horizontally. **No window count on the garden** — the rolling window is in SC-02 and on the habit's collection card. The **collection entry**, shown once any plant has bloomed, which opens the collection: one card per variety found, in the fixed order of R-08, each showing the variety and the habit it stands for, with that habit's 7 day marks (FR-039). A variety is **found** once a plant of it has reached `bloom`. A `perennial` variety can come from several bonus habits; its card lists each habit that has grown it to bloom, with that habit's marks. No collected-of-total count, no silhouettes for varieties not yet found, no per-card count. |
| `SC-01/tapped` | A tap has been applied optimistically and the write is still pending. | The plot shows the result **immediately**: a new seedling, or the same plant one day further on (R-05). The plot's affordance shows a pending indicator. The animation is running. The rest of the garden is unchanged. |
| `SC-01/write-failed` | An optimistic write was rolled back. | The affected plot shows its **prior** state. A visible, non-shaming message naming the cause, with a single "Try again" action. No apology, no "you failed". |
| `SC-01/offline` | `navigator.onLine === false`, or the last projection fetch failed for a network reason. | The garden still renders from the cached shell with the last known projection; a banner reading "You're offline. The garden can't be updated right now." The tap targets are **disabled**, because a tap cannot be recorded (R-27). |
| `SC-01/error` | An unexpected server error (5xx, or a malformed response). | An inline message naming the cause + a "Try again" action that refetches the projection. The garden's last known content is retained. |
| `SC-01/wind-down` | The local time in the owner's timezone is at or after the configured evening hour (default 21:00). | The collection entry becomes **"Today in the garden"** and opens the plants that grew today, one card for each plot tended today or crossed today, showing the plant on it at whatever stage it is, with a last card leading to the full collection once anything has bloomed; if nothing grew today the entry stays as it is. The core plots remain tappable. **No counts, no totals, no "what was missed".** |

#### SC-02 — Habit detail sheet

| State | Rendered when | Required content |
|---|---|---|
| `SC-02/default` | The sheet is open for a habit. | The habit's name and target; its 7-day rolling window as "N of the last 7"; the last 7 days as a row of small marks — one per day, present or absent — which is a **calendar of marks**, not a counter; the plants this habit has produced, by variety. |
| `SC-02/loading` | The habit's history is in flight. | A skeleton of the mark row. |
| `SC-02/error` | The history request failed. | An inline message + a "Try again" action. The sheet stays open. |

#### SC-03 — Settings & about

| State | Rendered when | Required content |
|---|---|---|
| `SC-03/default` | The sheet is open, setup is complete. | Sections: **Passphrase** (the current passphrase's KDF identifier, and a "Change passphrase" action); **Sharing** (the viewer's capability link, masked, a "Copy link" action, a "Rotate link" action, and a "Revoke link" action; on a device with no copy of the link, one "Make a new link" action and a line saying it replaces any earlier link); **Export** (the export's last date and row counts); **Preferences** (the evening wind-down hour; the audio toggle; the lighting: follow the clock, always day or always night); **About** (the product name, the version, and the stack summary). |
| `SC-03/setup` | First run: `GET /api/setup` returned `{ kdf: null }`, so no garden exists yet. | The passphrase field; the strength requirement stated in plain words; the statement that **the passphrase is the only way back in**; the timezone selector, defaulting to the device's timezone. The "Create my garden" action is disabled until the passphrase meets the minimum. |
| `SC-03/passphrase-weak` | The entered passphrase does not meet the minimum. | A plain message naming the specific shortfall ("12 characters or more", "or use a 20-character phrase"). The "Create my garden" action remains disabled. |
| `SC-03/setup-error` | The setup request failed. | An inline message naming the cause + a "Try again" action. The passphrase field retains its value. |
| `SC-03/recovery` | The device holds no owner token, or one the server refuses, and `GET /api/setup` returned the KDF parameters (a new phone, or a newly installed Home Screen app, which does not share storage with Safari on iOS). | A passphrase field; the statement that this passphrase is the only way back in; the statement that the garden's data is safe and only the access is not. On success the owner enters SC-01. |
| `SC-03/recovery-failed` | The submitted passphrase did not match. | "That passphrase doesn't match." with no further detail. The field retains its value. |
| `SC-03/rotating` | A viewer-link rotation is in flight. | The Rotate action in a loading state; the link row dimmed. |
| `SC-03/link-rotated` | A rotation has just succeeded. | The new capability link, shown in full **once** and kept on this device for "Copy link", with a "Copy link" action and, when it replaced one, the warning that the old link no longer works. |
| `SC-03/export-info` | The export section is expanded. | The export's path, format, schedule, and what the export does **not** contain (the passphrase and the tokens). A statement of how to restore it. |

#### SC-04 — The partner's garden

| State | Rendered when | Required content |
|---|---|---|
| `SC-04/loading` | The projection request is in flight. | A skeleton of the garden with the season label. |
| `SC-04/populated` | The projection has loaded. | The season label; every plot with its plant, its stage, and whether it is in flower; the two avatars (R-28); the varieties found, through the same collection entry as SC-01 but with variety names only — no habit, no marks, no counts; any cross invitations, **as information only**. When notifications are on, one line says so, with a "Turn off" action. No counts, no windows, no habit names, no per-habit anything. |
| `SC-04/empty` | The projection has loaded and the garden has no plants. | The season label, the empty plots and the two avatars, rendered exactly as the owner would see them. A neutral line. |
| `SC-04/install-prompt` | Push is not on for this phone and has not been declined. | A plain, non-nagging line above the garden. In a browser tab that cannot receive push until it is installed (iOS): "Add this to your Home Screen to get notified when something blooms.", with an install action where the platform offers one. Where push already works, the installed app included: "Get notified when something blooms." and the "Notify me" action. |
| `SC-04/push-denied` | The partner declined the notification permission. | A single line: "Notifications are off." with no further prompting and no repeat request. The garden is unaffected. |
| `SC-04/invalid-token` | The token in the URL is unknown, revoked, or malformed, or `/g/` was opened with no token stored. | "This garden link doesn't work any more." + a plain line. **No** hint about whether the garden exists. |
| `SC-04/error` | The projection request failed for a reason other than an invalid token. | An inline message + a "Try again" action. |

### 4.3 Navigation flow

```
   SC-03/setup  (first run)
        └──(passphrase accepted, garden created)──► SC-01/empty

   SC-01 The garden
     ├── tap a core plot ──────────────────► SC-01/tapped
     │        └──(write confirmed)──────────► SC-01/populated
     │        └──(write failed)────────────► SC-01/write-failed ──► SC-01/populated
     ├── tap a bonus plot ─────────────────► SC-01/tapped  (and the plot unlocks)
     ├── tap a plot's info affordance ─────► SC-02/default
     ├── tap the settings affordance ───────► SC-03/default
     └── after the evening hour ────────────► SC-01/wind-down

   SC-02 Habit detail sheet
     ├── close ─────────────────────────────► SC-01 (previous state)
     └── history request fails ────────────► SC-02/error

   SC-03 Settings & about
     ├── close ─────────────────────────────► SC-01 (previous state)
     ├── rotate the viewer link ───────────► SC-03/rotating ──► SC-03/link-rotated
     └── on a new phone, no local token ────► SC-03/recovery ──► SC-01/populated

   SC-04 The partner's garden
     └── any state ─────────────────────────► SC-04/populated   (one fetch on load)

   SC-01, SC-03  ──(no connection)────────► SC-01/offline
   SC-01, SC-04  ──(unexpected error)─────► SC-01/error, SC-04/error
```

**Normal-flow edges** are drawn solid; **error/offline edges** are drawn dashed in
the rendered diagram in `FRD.html`. The distinction is: a normal edge is a
user-initiated navigation; an error edge is a server-reported condition that
replaces or overlays the current content.

**There is no route that shows the partner's garden live, and no route that shows
her habits to anyone but her.** SC-04 is a separate client build of the same SPA
with the owner's-only surfaces absent, and the projection schema has no field that
could render them (R-19).

---

## 5. Functional requirements

**Priority semantics.** MUST = required for the MVP; the product does not conform
without it. SHOULD = required unless it would violate a hard constraint (the
constraint is named where it applies). MAY = optional; the recommendation says
whether it is in the MVP.

**Verification.** Each requirement names one method:

| Method | Meaning |
|---|---|
| `unit test` | A Vitest unit test asserting the named behaviour. |
| `integration test` | A Vitest test in `@cloudflare/vitest-plugin` (formerly `@cloudflare/vitest-pool-workers`), exercising the real Worker with real D1 storage. |
| `deterministic check` | A scripted assertion over the built artefact — a grep gate, a bundle-size check, a schema parse, a static assertion. |
| `manual inspection` | A human check against a stated criterion. Used only where the requirement is inherently visual or subjective, and the criterion is stated precisely enough to fail. |

**Grouping.** Requirements are grouped by area: garden & growth, the tap loop,
habit log & window, the two-player boundary, access & tokens, notifications, daily
loop & offline, settings & export, deferred extension points, and error handling.
Every requirement carries its rule (`R-##`), its screen/state (`SC-##/<state>`),
and its verification method inline, in the same row — the traceability matrix is
the requirement table itself.

### 5.1 Garden & plant growth

| ID | Requirement | Priority | Rule | Screen / State | Verification |
|---|---|---|---|---|---|
| **FR-001** | The system SHALL maintain a fixed set of twelve plots — six core (`plot.01`, `plot.02`, `plot.03`, `plot.04`, `plot.05`, `plot.06`) and six bonus (`plot.07`, `plot.08`, `plot.09`, `plot.10`, `plot.11`, `plot.12`) — with the ids and unlock sources given in R-07. | MUST | R-07 | SC-01/populated, SC-04/populated | unit test (assert the plot set constant equals the twelve specified ids and kinds) |
| **FR-002** | The system SHALL render a plant's stage as one of exactly four values — `seedling`, `sprout`, `bud`, `bloom` — and SHALL advance a plant from `seedling` to `sprout` to `bud` to `bloom` only. | MUST | R-01, R-05 | SC-01/populated, SC-02/default | unit test (assert the stage enum has four members and that no transition leaves the ordering) |
| **FR-003** | The system SHALL derive a habit's rolling-window count as the number of distinct check-in days for that habit within the 7-day span ending on the current day, inclusive, and SHALL return a value between 0 and 7. | MUST | R-06 | SC-01/populated, SC-02/default | unit test (fixture a check-in set spanning 10 days; assert the window is the correct count) |
| **FR-004** | The system SHALL, on the first completion of a habit on a day, raise the growth of the plant on that habit's plot by exactly one if it is below 7, and otherwise plant a new plant with growth 1. It SHALL derive the stage from growth: `seedling` at 1–2, `sprout` at 3–4, `bud` at 5–6, `bloom` at 7. | MUST | R-01, R-05 | SC-01/populated | unit test (assert the stage for growth 1–7 is seedling×2, sprout×2, bud×2, bloom); integration test (complete a habit on eight days with gaps between them; assert one plant at growth 7 and a second at growth 1) |
| **FR-005** | The system SHALL NOT reduce a plant's growth or its stage, for any reason, and SHALL NOT change either because the rolling-window count changes. | MUST | R-04 | SC-01/populated | unit test (grow a plant to 7, then empty the window; assert growth 7 and stage `bloom`) |
| **FR-006** | The system SHALL NOT delete, withhold, or reset any plant as a consequence of a missed day, a low rolling-window count, or a change of season. | MUST | R-04 | SC-01/populated, SC-01/empty | integration test (record a habit on day 1, advance 30 days without recording, assert the plant row is byte-identical) |
| **FR-007** | The system SHALL mark a plant mature when its growth reaches 7, SHALL record the garden's current date in `plants.matured_on`, and SHALL leave `matured_on` NULL until then. A hybrid is created mature (FR-019c). | MUST | R-02 | SC-01/populated, SC-02/default | integration test (assert `matured_on` is NULL at growth 6 and set at growth 7; send the seventh with yesterday's `day` on the first day of spring and assert `matured_on` is today and the stage is `bloom`) |
| **FR-008** | The system SHALL NEVER reduce or clear `plants.matured_on` once set. | MUST | R-02 | — | integration test (mature a plant, drop the window to 0, assert `matured_on` is unchanged) |
| **FR-009** | The system SHALL show exactly one plant in a plot, the one most recently added to it. A new plant, a hybrid included, SHALL take the place of the plant shown only when that plant has finished growing, and the replaced plant SHALL be kept in the `plants` table. | MUST | R-11 | SC-01/populated | integration test (record the same habit on eight days; assert the second plant replaced the first in the plot and the first still exists) |
| **FR-010** | The system SHALL grow a core habit's plants on its core plot and a bonus habit's plants on its bonus plot, and SHALL plant the first one on the habit's first completion. | MUST | R-07, R-16 | SC-01/populated | integration test (record each of the twelve habits once; assert twelve plants, one per plot) |
| **FR-011** | The system SHALL assign a core plant's family from the fixed mapping — `read`→`foxglove`, `exercise`→`sunflower`, `hydrate`→`bluebell`, `cook`→`tomato`, `house task`→`marigold`, `paint`→`iris` — and SHALL assign every bonus plant the family `perennial`. | MUST | R-07, R-17 | SC-01/populated, SC-04/populated | unit test (assert the mapping constant equals the six specified pairs) |
| **FR-012** | The system SHALL store the habit-to-family mapping in the `habit_family` table and SHALL NOT embed a habit identifier in any row of the `plants` table. | MUST | R-19, D3 | — | deterministic check (parse the migration DDL; assert `plants` has no column matching a habit identifier and that `habit_family` exists) |
| **FR-013** | The system SHALL hold the twelve-habit and twelve-plot definitions in one shared module imported by both the client and the Worker, and SHALL NOT declare them separately in each. The habits and the plot-to-habit table SHALL sit in a file of their own inside that module, which the partner's route SHALL NOT import; the plot file names no habit. | MUST | R-07 | — | deterministic check (assert the definitions module is the only file declaring the plot set, and that both the client and the Worker import it; assert the partner's route bundle does not contain the habit file) |
| **FR-014** | The system SHALL NOT implement a lifetime completion counter, a points total, a score column, or a streak counter in any table or in any response payload. | MUST | R-06, R-04 | — | deterministic check (grep the schema and the serialisers for `streak`, `score`, `points`, `total_completions`) |
| **FR-015** | The system SHALL NOT implement any penalty, decay, or reset mechanism for a missed day. | MUST | R-04 | SC-01/populated | deterministic check (grep the source for `decay`, `penalty`, `wither`, `dead`, `revive`) |
| **FR-016** | The system SHALL compute a plant's in-flower state, on the garden's current date, as the conjunction of its family being in flower in the current season and its stage being `bloom`. | MUST | R-13 | SC-01/populated, SC-04/populated | unit test (assert in-flower for each family × season × stage combination against the specified table) |
| **FR-017** | The system SHALL report a plant that has reached `bloom` outside its family's season as dormant, retaining its stage, and SHALL NOT present dormancy as a loss or a warning. | MUST | R-13 | SC-01/populated | manual inspection (render a bloomed foxglove in summer; assert the plant is still present at stage `bloom` and that no warning styling is applied) |
| **FR-018** | The system SHALL show a plant that reached growth 7 in the current winter at `bud`, and SHALL show it at `bloom` once that winter has ended, with no action by the owner. A hybrid is at `bloom` in every season. | MUST | R-14, R-05 | SC-01/populated | unit test (assert a plant matured this winter is `bud` in winter and `bloom` on the first day of spring; that one matured in autumn, or in an earlier winter, is `bloom` in winter; and that a hybrid made in winter is `bloom`) |
| **FR-019** | The system SHALL assign a plant's variety from the fixed per-family order, cycling, with the index equal to the number of plants already recorded for that family, hybrids not counted. | MUST | R-08, R-10 | SC-01/populated, SC-02/default | integration test (grow four plants of a family with a cross after the second; assert their varieties are the first, second, third and first entries of that family's order) |
| **FR-019a** | The system SHALL NOT derive a plant's variety from a random number generator, and SHALL NOT implement any rarity tier, drop rate, or critical-harvest mechanic. | MUST | R-08 | SC-01/populated | deterministic check (grep the domain module for `Math.random` and for `rarity`, `drop`, `chance`, `weight`; assert zero hits) |
| **FR-019b** | The system SHALL offer a cross invitation on a core plot when two mature, non-hybrid plants grown on it have a pair of varieties that has not been crossed, choosing the pair by the order in R-09. It SHALL offer no cross control until such a pair exists, nor while the plant on the plot is still growing. | MUST | R-09 | SC-01/populated | integration test (mature two plants on one plot; assert one invitation naming both is offered on that plot although only the newer one is shown; assert none is offered with only one mature plant, or while a third plant is growing; cross them, mature a second purple and a second white, and assert purple with white is not offered again; assert the check-in that matures the second plant returns the invitation in `crosses`) |
| **FR-019c** | The system SHALL create one hybrid plant when the owner accepts a cross invitation, with the parents' family, `is_cross` set, both parent references set in sorted order, a variety name derived from the sorted pair of parent variety names, the parents' plot, and growth 7. | MUST | R-10, R-12 | SC-01/populated | integration test (cross a purple and a white foxglove; assert the hybrid is `foxglove`, `is_cross = 1`, its variety is the sorted hyphenation of the two parent varieties, its plot is theirs, its stage is `bloom`, and it is the plant now shown there) |
| **FR-019d** | The system SHALL reject a cross whose parents are not both mature, are of different families, are of the `perennial` family, include a hybrid, stand on a plot whose plant is still growing, or have a pair of varieties that has already been crossed, and SHALL NOT create a plant in any of those cases, including when two identical requests, or a cross and a check-in on the same plot, arrive together. | MUST | R-12, R-17 | SC-01/populated | integration test (attempt each of the six invalid crosses; assert 409 and no new plant row; send the same valid cross twice at once; assert one 200, one 409 and one hybrid; send a cross and a check-in on its plot at once; assert no plant below growth 7 is covered) |
| **FR-019e** | The system SHALL retain both parent plants after a cross, unaltered in growth, family, variety and `matured_on`. | MUST | R-11 | SC-01/populated, SC-02/default | integration test (cross two plants; assert both parent rows are byte-identical before and after) |
| **FR-019f** | The system SHALL grow a bonus plant by the same rule as a core plant, one day of growth per completed day, and SHALL NOT apply a size, count, or grade reduction to a bonus plant. | MUST | R-18 | SC-01/populated | unit test (assert the growth function gives the same result for a bonus plot as for a core plot at every growth value) |

### 5.2 The tap loop

| ID | Requirement | Priority | Rule | Screen / State | Verification |
|---|---|---|---|---|---|
| **FR-020** | The system SHALL record a habit's completion on a single tap, with no confirm modal, no intermediate step, and no submit action. | MUST | R-23, C12 | SC-01/populated | manual inspection (tap one core plot; assert exactly one request is issued and no dialog appears) |
| **FR-021** | The system SHALL apply the tap's plant transition, play the sound, and start the tap's animation synchronously on the client, without waiting for a server response. | MUST | R-23, C9 | SC-01/tapped | unit test (with the network stubbed to never resolve, assert the local snapshot shows a new seedling on an empty plot, and one more day of growth on a growing plant, immediately) |
| **FR-022** | The system SHALL NOT make the tap's animation or the sound conditional on the server response. | MUST | R-23, C9 | SC-01/tapped | deterministic check (grep the client source for the animation trigger; assert it is not in an awaited continuation of the write) |
| **FR-023** | The system SHALL treat a second tap on the same habit on the same day as idempotent: it SHALL create no second check-in, no second plant, no second day of growth and no change to the rolling-window count, and it SHALL NOT show a second animation. | MUST | R-03, C8 | SC-01/populated | integration test (POST the same `{habit_id, day}` twice; assert one check-in row, one plant at growth 1, and an unchanged window) |
| **FR-024** | The system SHALL enforce idempotency with a primary key on `(habit_id, day)` and SHALL NOT implement it with an application-level existence check followed by an insert. | MUST | R-03, C8 | — | deterministic check (parse the migration DDL; assert `PRIMARY KEY (habit_id, day)` on `checkins`, and grep the write path for a `SELECT` that precedes the insert) |
| **FR-025** | The system SHALL roll back the optimistic transition when the write fails, restoring the plot to its prior state. | MUST | R-27, C9 | SC-01/write-failed | integration test (stub a 500 on the check-in write; assert the client's snapshot equals the one before the tap, for a new seedling and for a plant that had grown) |
| **FR-026** | The system SHALL surface a write failure as a visible, non-shaming message that names the cause and offers a single "Try again" action, and SHALL NOT apologise, scold, or use failure framing. | MUST | R-27 | SC-01/write-failed | manual inspection (force a failed write; assert the copy contains no apology, no "you failed", and no "oops") |
| **FR-027** | The system SHALL NOT offer an undo control in the MVP, and a second tap on a plot already completed today SHALL be a no-op. | MUST | R-03, R-23 | SC-01/populated | manual inspection (tap a completed plot again; assert no dialog, no plant, and no error) |
| **FR-028** | The system SHALL unlock the first user gesture with the AudioContext, so that the first sound the owner hears is the sound of her first tap. | MUST | R-23 | SC-01/populated | unit test (assert the AudioContext is resumed inside the tap handler) |

### 5.3 Habit log & rolling window

| ID | Requirement | Priority | Rule | Screen / State | Verification |
|---|---|---|---|---|---|
| **FR-035** | The system SHALL record a check-in as `(habit_id, day, created_at)` with `day` as a `YYYY-MM-DD` string in the owner's configured timezone. | MUST | R-24 | — | integration test (record a check-in with a known day; assert the stored `day` string is exactly that value) |
| **FR-036** | The system SHALL store the owner's timezone, as an IANA zone name, in the owner's `access` row at setup, SHALL offer no way to change it in the MVP, and SHALL compute the day boundary from it, so that a tap at 00:02 local belongs to the new day and a tap at 23:58 belongs to the old. | MUST | R-24 | SC-03/setup | unit test (assert the day computed for a set of instants across a DST transition in `Europe/Berlin` matches the specified dates); integration test (set the garden up with a timezone; assert `GET /api/habits` returns it on a second device) |
| **FR-037** | The system SHALL compute the `day` value once, at the moment of the tap, and SHALL send that value with the write, so that a request crossing midnight still records the day the tap occurred on. Whether a habit is already done SHALL be judged against that same `day`. | MUST | R-24 | SC-01/tapped | integration test (send a write whose `day` is the previous date; assert the stored day is that date and not the server's current date); unit test (complete a habit, move the clock past midnight without reloading, tap again; assert a second check-in is sent with the new `day`) |
| **FR-038** | The system SHALL display a habit's rolling window as "N of the last 7", with N between 0 and 7, and SHALL NOT render it with deficit framing. | MUST | R-06 | SC-02/default | manual inspection (render a habit at window 2; assert the copy contains "2 of the last 7" and no "5 missing" or "behind") |
| **FR-039** | The system SHALL render the last 7 days as one mark per calendar day — present or absent — and SHALL NOT render a countdown to a target, a quota bar, or a "remaining" count. | MUST | R-06, R-23 | SC-01/populated, SC-02/default | manual inspection (open the habit detail and the habit's collection card; assert seven marks are shown in each and no progress bar toward a target) |
| **FR-040** | The system SHALL NOT display, in any owner-facing surface, a per-habit count that is not the 7-day rolling window, nor a plant's growth as a number, a fraction or a bar. | MUST | R-06 | SC-01/populated, SC-02/default | deterministic check (grep the owner-facing serialisers for a lifetime total field) |
| **FR-041** | The system SHALL show, in the habit detail sheet, the plants that habit has produced, listed by variety, and SHALL NOT show a completion-date timeline beyond the 7-day mark row. | MUST | R-06 | SC-02/default | manual inspection (open a habit with 20 completions; assert the mark row shows 7 days and the plant list shows the varieties) |
| **FR-042** | The system SHALL respond `403` to a request for the habit log made with a viewer token, on every path and for every method. | MUST | R-19, D3 | — | integration test (GET `/api/habits` with the viewer token; assert 403 and an empty body) |

### 5.4 The two-player boundary

| ID | Requirement | Priority | Rule | Screen / State | Verification |
|---|---|---|---|---|---|
| **FR-076** | The system SHALL serve the partner's view from exactly one endpoint, `GET /api/garden`. A viewer token SHALL reach that endpoint and `POST` and `DELETE /api/push/subscribe`, and no other. | MUST | R-19, R-22, C17 | SC-04/populated | deterministic check (enumerate the Worker's routes; assert the set that accepts a viewer token is exactly those three) |
| **FR-077** | The system SHALL serialise the garden projection with exactly the fields listed in R-19 and SHALL NOT include any habit id, habit name, target, rolling-window count, check-in, completion date, per-habit count, growth number, or plant id. | MUST | R-19, D3 | SC-04/populated | integration test (fetch `/api/garden` with the viewer token; assert no field name matches a habit identifier and no value matches a check-in day (the projection's own `day`, which is today, excepted), a habit id or a habit name, that no plant carries an `id` or a `growth`, and that every plot id is one of `plot.01` to `plot.12`) |
| **FR-078** | The system SHALL build the garden projection from the `plants` table alone, and the projection query SHALL NOT join to the `checkins` table or the `habit_family` table. | MUST | R-19, D3 | — | integration test (instrument the D1 binding; assert the projection query's SQL contains neither `checkins` nor `habit_family`) |
| **FR-079** | The system SHALL define the projection response with a Zod schema that has no field capable of holding a habit identifier, so that adding one is a type error. | MUST | R-19, D3 | — | deterministic check (parse the projection schema; assert no field name or type admits a habit id) |
| **FR-080** | The system SHALL serve the garden projection with `Cache-Control: no-store`. | MUST | R-19 | SC-04/populated | integration test (assert the response header on `/api/garden`) |
| **FR-081** | The system SHALL NOT implement any realtime transport: no websocket, no SSE, no long-polling, and no polling interval on the partner's page. | MUST | R-19, C6, D2 | SC-04/populated | deterministic check (grep the source for `setInterval`, `EventSource`, `new WebSocket`, `navigator.sendBeacon`; assert zero hits) |
| **FR-082** | The system SHALL load the partner's garden in a single request, with no second request for the variety catalogue or any other data the projection contains. | MUST | R-19, R-01 | SC-04/populated | integration test (count the requests made by a cold load of the partner's route; assert exactly one API request) |
| **FR-083** | The system SHALL NOT update the partner's garden while his page is open. No request that changes the rendered garden MAY be issued without a navigation or an explicit user action. | MUST | R-19, D13 | SC-04/populated | integration test (load the partner's page, wait 60 s, assert no further API request was issued) |
| **FR-084** | The system SHALL NOT expose a write path for the partner into the garden or the habit log. The only rows a viewer token may write are those of `push_subscriptions` made with that token. The `decorations` table SHALL be created by the initial migration and SHALL NOT be written by any request handler in the MVP. | MUST | R-29, D12, C17 | — | deterministic check (grep the Worker source for `INSERT INTO decorations` ; assert zero hits); integration test (sign up and turn off with a viewer token; assert only `push_subscriptions` changed) |
| **FR-085** | The system SHALL render the partner's garden with no count, no window, no target, and no habit reference of any kind, and SHALL show cross invitations as information only, with no action attached. | MUST | R-19, R-22 | SC-04/populated | manual inspection (render the partner's view; assert no numeric count and no clickable cross action) |
| **FR-086** | The system SHALL NOT expose the owner's per-family plant counts, the owner's timezone, or the owner's check-in dates in the projection. | MUST | R-19 | SC-04/populated | integration test (assert the projection JSON contains no `created_at`, no `planted_on` for check-ins, and no timezone field) |
| **FR-087** | The system SHALL include in the projection the distinct varieties that have reached `bloom`, each with its family, and the cross invitations currently available, so that the partner's view is a complete picture of the garden. | MUST | R-19, R-08 | SC-04/populated | integration test (assert `varieties_found` and `crosses_available` are present and non-empty for a seeded garden, and that a variety whose only plant is not yet in bloom is absent) |
| **FR-088** | The system SHALL show the partner's page the same garden the owner sees at the same moment, and the season shown to the partner SHALL be computed from the same date function as the owner's. | MUST | R-15, R-19 | SC-04/populated | integration test (fetch both projections in the same request batch; assert the seasons and plant counts match) |

### 5.5 Access, tokens & the passphrase

| ID | Requirement | Priority | Rule | Screen / State | Verification |
|---|---|---|---|---|---|
| **FR-043** | The system SHALL derive the owner token on the owner's device from her passphrase using Argon2id or high-iteration PBKDF2, and SHALL transmit only the derived value. | MUST | R-21, D4 | SC-03/setup | unit test (assert the derivation function is called with the passphrase and that the request body contains no passphrase field) |
| **FR-044** | The system SHALL NOT transmit, store, log, or export the passphrase, and SHALL NOT include it in any request payload. | MUST | R-21, D4 | SC-03/setup | deterministic check (grep the client and Worker source for any passphrase transmission; assert the passphrase appears only in the derivation call) |
| **FR-045** | The system SHALL store only a SHA-256 hash of the owner token on the server, and SHALL compare hashes rather than plaintexts. | MUST | R-21, D4 | — | integration test (assert the `access` row's `token_hash` is not the presented token and that a correct token authenticates) |
| **FR-046** | At setup the system SHALL send and store, in the owner access row, the KDF identifier, the KDF salt (16 bytes from `crypto.getRandomValues()`, made on the device) and the KDF cost parameters, so that the owner token can be derived again on a new device and a change of parameters is a migration. `POST /api/setup` SHALL respond `409` and change nothing when an owner row exists, checked in the same statement that inserts the row. | MUST | R-21, D4 | SC-03/setup | integration test (set up; assert the owner access row carries `kdf`, `kdf_salt`, and the cost columns; set up again, and twice at once on an empty database; assert one owner row and `409` for every other attempt) |
| **FR-047** | The system SHALL refuse at setup a passphrase shorter than 12 characters, or a passphrase of 12–19 characters containing fewer than 3 distinct character classes, and SHALL accept any passphrase of 20 characters or more. | MUST | R-21 | SC-03/passphrase-weak | unit test (assert acceptance and rejection over a fixed passphrase corpus) |
| **FR-048** | The system SHALL state in the setup and recovery screens, in plain words, that the passphrase is the only way back into the garden, and that there is no email, no reset link, and no recovery code. | MUST | R-21 | SC-03/setup, SC-03/recovery | manual inspection (read the setup and recovery copy; assert it names the passphrase as the sole recovery route) |
| **FR-049** | The system SHALL derive the owner token with parameters that take no less than 200 ms on the reference mid-range phone, so that guessing the stored hash is expensive. | MUST | R-21, D4 | SC-03/setup | deterministic check (measure the derivation in a headless browser on the reference device profile; assert ≥ 200 ms) |
| **FR-050** | The system SHALL generate the viewer token from 128 bits of `crypto.getRandomValues()` entropy, encoded in Crockford Base32 to exactly 26 characters, and SHALL NOT use `Math.random()`. | MUST | R-20, C4 | SC-03/default | unit test (generate 1000 tokens; assert 26 characters, Crockford alphabet membership, and full distinctness) |
| **FR-051** | The system SHALL store the viewer token only as a SHA-256 hash in the `access` table, and SHALL hold its plaintext only in the capability URL, in the partner's `localStorage` and, as a copy of the link, in the owner's. | MUST | R-20 | SC-03/default | integration test (assert the stored hash is not the token and that the plaintext appears nowhere in the database) |
| **FR-052** | The system SHALL reject a revoked viewer token with `401`, and SHALL continue to reject it after the owner's device is cleared. | MUST | R-20 | SC-04/invalid-token | integration test (revoke, then request with the token; assert 401 on `GET /api/garden` and on both push endpoints) |
| **FR-053** | The system SHALL support rotating the viewer token: rotation SHALL, in one transaction, set `revoked_at` on the existing viewer access row if there is one, delete the push subscription made with it, insert a new row with a new hash, and return the new capability link exactly once. | MUST | R-20 | SC-03/link-rotated | integration test (rotate; assert the old token is 401, the new token is 200, the old row is retained with `revoked_at` set, and its push subscription is gone; rotate with no link yet; assert a first link) |
| **FR-054** | The system SHALL revoke a viewer token by setting `revoked_at` on its access row, SHALL delete the push subscription made with it, and SHALL NOT delete the access row. | MUST | R-20 | SC-03/default | integration test (revoke; assert the row still exists and carries a non-null `revoked_at`, and that the next bloom sends no push) |
| **FR-055** | The system SHALL NOT place the owner token in any URL, and SHALL NOT offer the owner a share link that contains it. | MUST | R-21 | SC-03/default | deterministic check (grep the client source for the owner token being written into a URL or a query string) |
| **FR-056** | The system SHALL NOT send the owner token to any host other than the application's own origin. | MUST | R-21, D4 | — | deterministic check (assert the token appears only in an `Authorization` header sent to a same-origin path) |
| **FR-057** | The system SHALL NOT implement an account, a session, a login, a registration, or a third-party identity, and the dependency list SHALL NOT contain an auth library. | MUST | R-21, C4 | SC-03/setup | deterministic check (assert `package.json` contains none of `next-auth`, `auth.js`, `@clerk/*`, `@supabase/*`, `firebase`) |
| **FR-058** | The system SHALL enable the owner to recover access to an existing garden by entering the passphrase on a new device, fetching the garden's KDF identifier, salt and cost parameters from `GET /api/setup`, deriving the same owner token, and authenticating with it. | MUST | R-21, D4 | SC-03/recovery | integration test (in a fresh context, fetch the parameters, derive the token and authenticate; assert 200 on `/api/habits`) |
| **FR-059** | The system SHALL respond with a generic failure message when a submitted passphrase does not match. Only `GET /api/setup`, and the `409` to a second setup (FR-046), SHALL show whether a garden exists. `GET /api/setup` SHALL return nothing but the KDF identifier, salt and cost parameters, or `{ kdf: null }` before setup. | MUST | R-21 | SC-03/recovery-failed | integration test (submit a wrong passphrase; assert the error body is identical to the body's shape for any other rejection; assert the response of `GET /api/setup` holds no token, hash or timezone) |

### 5.6 Notifications

| ID | Requirement | Priority | Rule | Screen / State | Verification |
|---|---|---|---|---|---|
| **FR-071** | The system SHALL send the partner a Web Push notification when a check-in brings a plant of a family now in flower to the `bloom` stage, and when a hybrid is created, once for each event, and SHALL send no other notification. | MUST | R-12, R-22, D7 | SC-04/populated | integration test (bloom an in-season plant, then create a hybrid; assert exactly one push send for each with the correct event type; bloom an out-of-season plant and assert none) |
| **FR-072** | The system SHALL send the push only after the check-in write has succeeded, and a push failure SHALL NOT fail, roll back, or delay the write. | MUST | R-12, D7 | SC-01/tapped | integration test (stub the push send to throw; assert the check-in returns 200 and the plant exists) |
| **FR-073** | The system SHALL construct the notification payload from the plant row and the projection's display names only, with `<base>/g/` as its address, and the payload SHALL NOT contain the viewer token, a habit id, a habit name, a target, a count, a window, or a date of completion. | MUST | R-22, D3 | SC-04/populated | integration test (capture the push payload; assert no field or value matches a habit identifier or a completion date) |
| **FR-074** | The system SHALL delete a push subscription whose endpoint returns `404` or `410`, and SHALL NOT retry it. | MUST | R-22, D7 | — | integration test (stub the push service to return 410; assert the subscription row is deleted and the next send skips it) |
| **FR-075** | Where the browser can receive push only once the app is installed, the system SHALL show the partner the install prompt before the push-subscribe action. The partner's pages SHALL link a web app manifest with `display: standalone` and no `start_url`, so the installed app can receive push and opens his link. That manifest SHALL be a static file, because the PWA plugin adds a `start_url` by default. The system SHALL NOT request push permission from a page load without a direct user gesture. | MUST | R-20, R-22, D7, C11 | SC-04/install-prompt | manual inspection (on an iPhone, open the link, add it to the Home Screen and open it from there; assert the garden loads, "Notify me" is offered, and no permission dialog appears unprompted; tap a notification; assert the garden opens) |
| **FR-076a** | The system SHALL NOT send any notification to the owner in the MVP. | MUST | R-26, D7 | — | deterministic check (grep the Worker source for a notification path that selects the owner role; assert zero hits) |
| **FR-076b** | The system SHALL request the push subscription inside a direct user gesture, using `PushManager.subscribe()` with the application's VAPID public key, and SHALL save it with the viewer token. Each viewer token SHALL hold at most one subscription: a new one replaces it, and "Turn off" SHALL delete it. The insert SHALL itself require the token's access row to be live, so a sign-up racing a rotation saves nothing. An owner token SHALL get `403`. | MUST | R-22, D7 | SC-04/install-prompt, SC-04/populated | deterministic check (assert the `subscribe` call is inside an event handler for a click); integration test (subscribe twice; assert one row holding the second address; turn off; assert none; subscribe with the owner token; assert 403) |

### 5.7 The daily loop & offline

| ID | Requirement | Priority | Rule | Screen / State | Verification |
|---|---|---|---|---|---|
| **FR-120** | The system SHALL enter the evening wind-down state when the local time in the owner's timezone is at or after the configured evening hour, which SHALL default to 21:00 and SHALL be adjustable between 18:00 and 23:00. | MUST | R-25 | SC-01/wind-down | unit test (assert the wind-down predicate at 20:59, 21:00 and 22:30 against the configured hour) |
| **FR-121** | The system SHALL keep the core plots tappable during the evening wind-down. | MUST | R-25 | SC-01/wind-down | manual inspection (tap a core plot after 21:00; assert the plot is watered and its plant has grown, or a seedling appears) |
| **FR-122** | The system SHALL show in the evening wind-down only the plants that grew today — the plant on each plot tended or crossed today — and SHALL NOT show a completion count, a total, a progress bar, or any reference to what was not done. | MUST | R-25 | SC-01/wind-down | manual inspection (complete two of six habits; assert the wind-down shows two plants and no "2 of 6" and no "3 missed") |
| **FR-123** | The system SHALL open the application shell when the network is unavailable, served from the service worker's cache. | MUST | R-27, C5 | SC-01/offline | integration test (load the shell with the network disabled after a first visit; assert the shell renders) |
| **FR-124** | The system SHALL show a visible offline banner when the network is unavailable, and SHALL disable the tap targets, because a tap cannot be recorded. | MUST | R-27, D5 | SC-01/offline | manual inspection (go offline; assert the banner is shown and the plots are not tappable) |
| **FR-125** | The system SHALL NOT cache any `/api/*` response in the service worker and SHALL NOT intercept the check-in POST. | MUST | R-27, C5 | — | deterministic check (inspect the built service worker; assert no `respondWith` path matches `/api/` and that no POST is handled) |
| **FR-126** | The system SHALL NOT queue a failed write locally, and a failed write SHALL leave no pending record anywhere in the client. | MUST | R-27, D5 | SC-01/write-failed | integration test (fail a write; assert the client's pending-write set is empty and no outbox row exists) |
| **FR-127** | The system SHALL keep the app shell cache versioned and SHALL invalidate it on activation, so that a deploy is picked up rather than serving a stale bundle. | MUST | R-27, C3 | SC-01/populated | deterministic check (assert the service worker's cache name includes a build-version constant and that the activate handler deletes older caches) |
| **FR-128** | The system SHALL NOT implement a live-updating garden for the owner either; the owner's garden is refreshed from the server on load and on an explicit user action only. When she returns to the page, or taps, after the garden's date has changed, the client SHALL bring the soil, the day marks, the season and the stages to the new date from the data it holds, with no request and no timer (R-24). | MUST | R-19, D13 | SC-01/populated | deterministic check (grep the client source for `setInterval`, `EventSource`, `new WebSocket`; assert zero hits); integration test (complete a habit, move the clock past midnight, bring the page back to the front; assert plain soil, moved marks and no API request) |

### 5.8 Settings, export & recovery

| ID | Requirement | Priority | Rule | Screen / State | Verification |
|---|---|---|---|---|---|
| **FR-050a** | The system SHALL keep the viewer's capability link on the owner's device when it is made, and SHALL provide a control that copies it to the clipboard. When the settings sheet opens, the system SHALL check the copy with `GET /api/garden` and delete it on a `401`. On a device with no copy the control SHALL offer to make a new link instead. | MUST | R-20 | SC-03/default | manual inspection (press Copy; assert the clipboard holds a `/g/` URL containing the 26-character token); integration test (rotate from a second device; assert the first deletes its copy and offers a new link) |
| **FR-050b** | The system SHALL show the capability link in full only once, when it is made, and SHALL show it masked everywhere else. No response except the rotation's SHALL carry a viewer token. | MUST | R-20 | SC-03/link-rotated | integration test (call every endpoint after a rotation; assert the token appears in the rotation's response only) |
| **FR-061** | The system SHALL show the export's last run date and the row counts of the three exported tables in the settings sheet. | MUST | R-30 | SC-03/default | integration test (assert the export-status endpoint returns the date and the counts) |
| **FR-062** | The system SHALL write the export as four files — `garden/plants.csv`, `garden/checkins.csv`, `garden/habit-family.csv`, `garden/manifest.json` — committed to a Git repository on a daily schedule. | MUST | R-30, D6 | — | deterministic check (assert the scheduled handler writes exactly those four paths and that the manifest parses) |
| **FR-063** | The system SHALL generate every CSV with a CSV library rather than by string concatenation, and each CSV SHALL have a header row. | MUST | R-30 | — | deterministic check (assert the export imports a CSV writer from `package.json` and that no hand-rolled escape function is used) |
| **FR-064** | The system SHALL include in `manifest.json` the schema version, the export timestamp, the row count per table, and the complete DDL of every table. | MUST | R-30 | SC-03/export-info | integration test (assert the manifest carries all four fields and that the DDL in it parses to the same table set as the migrations) |
| **FR-065** | The system SHALL NOT write the passphrase, the owner token, the owner token's hash, the KDF salt, the viewer token, the viewer token's hash, or any push subscription endpoint into the export. | MUST | R-30, D6 | — | integration test (scan every exported file for those values; assert zero occurrences) |
| **FR-066** | The system SHALL run the export from the scheduled handler only, and SHALL NOT run it inside a user-facing request handler. | MUST | R-30, D8 | — | deterministic check (assert the export function is reachable only from the cron handler and not from any route handler) |
| **FR-067** | The system SHALL write the export cumulatively — every row, every run — rather than incrementally. | MUST | R-30 | — | integration test (run the export twice with a new check-in between; assert the second export contains both check-ins) |
| **FR-068** | The system SHALL document the restore procedure as "create the tables from the DDL in `manifest.json`, then load the CSVs", and SHALL NOT implement a restore button. | MUST | R-30, D6 | SC-03/export-info | manual inspection (read the export-info copy; assert it names the manifest DDL and the CSV files) |
| **FR-069** | The system SHALL store the owner's preferences — the evening wind-down hour, the audio toggle and the lighting choice — in the owner's device `localStorage` only, and SHALL NOT write them to the server. | MUST | R-25 | SC-03/default | deterministic check (assert no route writes a preference row and that the preferences are read from `localStorage`) |
| **FR-070** | The system SHALL mute all audio by default and SHALL provide a persistent toggle that is remembered across sessions. | MUST | R-23, R-25 | SC-03/default, SC-01/populated | manual inspection (on first load assert no sound plays; enable the toggle; reload; assert the toggle persisted) |

### 5.9 Deferred extension points

| ID | Requirement | Priority | Rule | Screen / State | Verification |
|---|---|---|---|---|---|
| **FR-090** | The system SHALL NOT render the dog, any figure other than the owner's and the partner's avatars, or any decoration in the MVP; the projection schema SHALL contain no field for any of them or for the avatars; the avatars SHALL NOT react to any habit, check-in, rolling window or missed day, and SHALL NOT persist or send any state. | MUST | R-28, R-29 | SC-01/populated, SC-04/populated | integration test (assert the projection contains no `dog`, `figure`, `avatar` or `decoration` key); manual inspection (render SC-01 and SC-04 for an empty garden and a full one; assert both avatars are present and drawn the same way) |
| **FR-091** | The system SHALL create the `decorations` table in the initial migration, with the columns specified in R-29, and SHALL leave it empty. | MUST | R-29 | — | integration test (assert the table exists after the migration and that its row count is 0) |
| **FR-092** | The system SHALL NOT implement any state that can be lost, any shame state, any per-habit figure, or any write path for the partner into the garden or the habit log in the MVP. | MUST | R-28, R-29 | — | deterministic check (grep the schema and the serialisers for `mood`, `happiness`, `hunger`, `neglect`, `decoration`) |
| **FR-093** | The system SHALL keep the garden surface extensible to a dog and to figures without a schema change, by reserving a single element-type discriminator on the projection's plot and plant entries. | MUST | R-28 | SC-04/populated | deterministic check (assert the projection schema has a discriminated element union with a `kind` field whose closed member set the implementation can extend) |

### 5.10 Error handling & edge states

| ID | Requirement | Priority | Rule | Screen / State | Verification |
|---|---|---|---|---|---|
| **FR-100** | The system SHALL validate every request body and query parameter with a shared Zod schema before any handler logic runs, and SHALL reject an invalid payload with `400` and no state change. | MUST | R-19 | — | integration test (POST a malformed check-in; assert 400 and no row written) |
| **FR-101** | The system SHALL use one shared schema module for the request and response shapes of every endpoint in §8, imported by both the client and the Worker. | MUST | R-19 | — | deterministic check (assert the shared schema module is the only file declaring the endpoint contracts, and that both sides import it) |
| **FR-102** | The system SHALL respond `401` to a request carrying no token or an unknown token, and `403` to a request carrying a valid viewer token for an owner-only endpoint, or a valid owner token for a viewer-only one. | MUST | R-19, R-21 | SC-04/invalid-token | integration test (assert 401 with no token, 401 with an unknown token, and 403 with a viewer token on `/api/habits`) |
| **FR-103** | The system SHALL respond `404` to a request for an unknown endpoint, and SHALL NOT disclose whether a garden exists in any error body, the `409` to a second setup excepted (FR-046). | MUST | R-20 | SC-04/invalid-token | integration test (request an unknown path and an unknown token; assert the two bodies are identical) |
| **FR-104** | The system SHALL respond `405` to a method that is not supported on an existing path, and SHALL NOT treat it as an authentication failure. | MUST | R-19 | — | integration test (POST to `/api/garden`; assert 405) |
| **FR-105** | The system SHALL include a machine-readable error code in every error response body, drawn from a fixed enum. | MUST | R-19 | — | integration test (assert every error response body carries a `code` in the declared enum) |
| **FR-106** | The system SHALL NOT include a stack trace, an SQL fragment, or an internal identifier in any error response body. | MUST | R-19 | — | deterministic check (grep the error-mapping code for the strings `trace`, `sqlite`, `SQLITE`, `at Object.` and assert the response builder does not include them) |
| **FR-107** | The system SHALL render an unexpected server error on the garden screen as an inline message with a "Try again" action, retaining the last known garden content. | MUST | R-27 | SC-01/error | manual inspection (stub a 500 on the projection fetch; assert the message, the action, and the retained content) |
| **FR-108** | The system SHALL render an invalid or revoked viewer token as a single neutral message that names no garden and no cause. | MUST | R-20 | SC-04/invalid-token | manual inspection (open a revoked link; assert the copy names no cause and no garden) |
| **FR-109** | The system SHALL NOT display a "not found" state for the owner's own garden under any failure of the projection fetch; it SHALL display the error state instead, so that a network failure is never mistaken for a lost garden. | MUST | R-27 | SC-01/error | manual inspection (stub the fetch to fail; assert the error state and not the empty state) |
| **FR-110** | The system SHALL render a loading state on every screen while its data is in flight, and SHALL NOT render partial or placeholder data in that state. | MUST | R-23, R-19 | SC-01/loading, SC-02/loading, SC-04/loading | manual inspection (throttle the network; assert each screen shows a skeleton and no half-populated garden) |
| **FR-111** | The system SHALL render the partner's garden with the same empty state the owner would see when the garden has no plants, and SHALL NOT suggest that the garden is missing, broken, or empty because of a failure. | MUST | R-19, R-27 | SC-04/empty | manual inspection (load the partner's view of a garden with no plants; assert the render matches the owner's empty state) |
| **FR-112** | The system SHALL render the partner's garden's error state as an inline message with a "Try again" action, and SHALL NOT discard the last successfully loaded projection on a transient failure. | MUST | R-27 | SC-04/error | manual inspection (stub a 500 on the projection fetch; assert the message, the action, and the retained content) |
| **FR-113** | The system SHALL show a single "Notifications are off" line when the partner has declined the push permission, SHALL NOT request the permission again, and SHALL NOT degrade the garden in any way. | MUST | R-22, R-26 | SC-04/push-denied | manual inspection (decline the permission; assert the single line, no repeat prompt, and a fully functional garden) |
| **FR-114** | The system SHALL render the habit detail sheet's error state as an inline message with a "Try again" action, and SHALL keep the sheet open. | MUST | R-27 | SC-02/error | manual inspection (stub a 500 on the history fetch; assert the message, the action, and that the sheet is still open) |
| **FR-115** | The system SHALL render the settings sheet's setup-error state as an inline message with a "Try again" action, and SHALL retain the entered passphrase in the field. | MUST | R-21, R-27 | SC-03/setup-error | manual inspection (stub a 500 on the setup request; assert the message, the action, and that the passphrase field still holds its value) |
| **FR-116** | The system SHALL render the settings sheet's rotating state while a viewer-link rotation is in flight, SHALL disable the Rotate action for the duration, and SHALL re-enable it if the rotation fails. | MUST | R-20 | SC-03/rotating | manual inspection (throttle the rotation request; assert the action is disabled while it is in flight and re-enabled on failure) |

---

## 6. Non-functional requirements

Every NFR names a target with units, a measurement method, and the target platform.

**Reference platforms.**

| Platform | Definition |
|---|---|
| **Reference phone** | A 2021-class handset (Samsung Galaxy A52 or iPhone 12), on a mid-range mobile browser. Measured with Lighthouse mobile emulation (Moto G Power preset) or Chrome DevTools remote debugging. |
| **Slow 4G** | The Lighthouse "Slow 4G" network profile: 1.6 Mbps down, 750 kbps up, 150 ms RTT. |
| **Reference garden** | One garden with 12 habits, 400 check-ins, 120 plants and 30 hybrids — a rendering fixture. It holds more plants than its 400 check-ins would grow (R-05), on purpose, so the bounds below are measured with room to spare. |
| **Build-time** | The CI environment in which the artefact is produced; not a device. |

| ID | Requirement | Priority | Bound | Verification method | Platform | Screen / State | Rules |
|---|---|---|---|---|---|---|---|
| **NFR-001** | The system SHALL show the tap's visible result and begin the tap sound within 2,000 ms of the tap, measured from the tap event to the first painted frame that shows it, without a server round trip. | MUST | ≤ 2,000 ms | unit test — stub the network to never resolve, fire the tap, measure `performance.now()` from the handler entry to the first `requestAnimationFrame` callback after the state change; assert ≤ 2,000 ms across 50 taps. | Reference phone | SC-01/tapped | R-23, C9 |
| **NFR-002** | The system SHALL render the garden's meaningful content — the season label, the core plots, and the current plants — within 2,500 ms of the start of page load, on Slow 4G, with the app shell already cached. | MUST | ≤ 2,500 ms | deterministic check — Lighthouse mobile emulation, Slow 4G profile, cold cache then warm cache; measure `LCP` for the `/` route. | Reference phone, Slow 4G | SC-01/populated | R-23, C3 |
| **NFR-003** | The partner's garden page SHALL complete its single projection request and render the garden within 2,500 ms of the start of page load, on Slow 4G, with the app shell already cached. | MUST | ≤ 2,500 ms | deterministic check — Lighthouse mobile emulation, Slow 4G profile, warm cache; measure `LCP` for the `/g/:token` route. | Reference phone, Slow 4G | SC-04/populated | R-19, C6 |
| **NFR-004** | The system SHALL complete a check-in write within 1,500 ms measured from the request being issued to the response being received, on Slow 4G, at the reference garden size. | MUST | ≤ 1,500 ms | integration test — issue the write against the real D1 binding at the reference garden size and measure the elapsed time; assert the 95th percentile over 50 requests is ≤ 1,500 ms. | Slow 4G | SC-01/tapped | R-03, R-24 |
| **NFR-005** | The total transferred JavaScript for the application shell SHALL NOT exceed 300 KB gzipped, excluding the lazily-loaded sprite sheets and audio assets. | MUST | ≤ 300 KB gzip | deterministic check — build the production bundle; sum the gzipped size of the entry chunks and all statically imported chunks. | Build-time | — | R-01, D11 |
| **NFR-006** | The total transferred size of all sprite sheets and audio assets SHALL NOT exceed 2 MB, and each individual asset SHALL NOT exceed 200 KB. | MUST | ≤ 2 MB total; ≤ 200 KB each | deterministic check — sum the gzipped sizes of the files under the sprite and audio asset directories; assert the total and per-file bounds. | Build-time | SC-01/populated | R-01, R-23 |
| **NFR-007** | Every interactive control on every screen and state SHALL present a tap target of at least 44 × 44 CSS pixels, measured on its rendered box. | MUST | ≥ 44 × 44 px | deterministic check — render each screen and state in a headless browser at a 390 px viewport and assert the bounding box of every `[role="button"]`, `<button>`, and `<a>` is at least 44 × 44. | Reference phone | SC-01/populated, SC-02/default, SC-03/default | R-23, R-25 |
| **NFR-008** | Text on the garden screen SHALL meet a contrast ratio of at least 4.5:1 against its background, and non-text indicators — the focus ring, the mark row, the in-flower treatment — SHALL meet at least 3:1. | MUST | ≥ 4.5:1 text; ≥ 3:1 non-text | deterministic check — compute the contrast ratio for every text token against every background token it is used on, and for every non-text token against the plot background; assert the bounds. | Build-time | SC-01/populated, SC-04/populated | R-01, R-13 |
| **NFR-009** | The system SHALL NOT use pure black (#000000), pure white (#FFFFFF), or pure red (#FF0000) anywhere in its rendered output, including the garden's sprites. | MUST | 0 occurrences | deterministic check — scan the CSS custom properties, the Tailwind theme, and the sprite PNGs' palette for those three exact values; assert zero occurrences. | Build-time | SC-01/populated | R-13, R-23 |
| **NFR-010** | The system SHALL contain no text that expresses a deficit, a failure, or a comparison — a regex over the shipped UI strings covering `behind`, `missed`, `failed`, `streak`, `owe`, `only \d of`, `sorry`, `oops`, `you failed`. | MUST | 0 occurrences | deterministic check — extract every user-visible string from the client source and the locale table; assert the regex has zero matches. | Build-time | SC-01/populated, SC-01/write-failed, SC-02/default | R-04, R-06, R-26, R-27 |
| **NFR-011** | The system SHALL contain no text that names a habit in any surface reachable with a viewer token — the regex covering all twelve habit display names and their ids. | MUST | 0 occurrences | deterministic check — extract the strings reachable from the partner's route bundle and assert the regex has zero matches; assert the projection schema admits no such field. | Build-time | SC-04/populated | R-19, D3 |
| **NFR-012** | The garden's canvas SHALL render at a device-pixel-ratio of at least 2 without smoothing, and the system SHALL NOT apply CSS filters, blurs, or sub-pixel transforms to the sprite layer. | MUST | ≥ 2× DPR; 0 filters | deterministic check — assert `image-rendering: pixelated` is set on the canvas layer and that no `filter` or `blur` declaration applies to it. | Reference phone | SC-01/populated | R-01, D11 |
| **NFR-013** | The main thread SHALL NOT perform a task longer than 50 ms while the garden is rendering its plant set at the reference garden size. | MUST | ≤ 50 ms per task | deterministic check — a `PerformanceObserver` on `longtask` entries during a full render of 120 plants and 30 hybrids; assert no entry exceeds 50 ms. | Reference phone | SC-01/populated | R-01, D11 |
| **NFR-014** | The client's snapshot type SHALL be deeply readonly, and the client SHALL expose exactly one mutation path — `recordHabit` — whose optimistic transition MUST roll back on failure. | MUST | 1 mutation path | deterministic check — assert the snapshot type is `readonly` at every level and that no exported function mutates the snapshot other than the one inside `recordHabit`. | Build-time | SC-01/tapped | R-23, R-27 |
| **NFR-015** | The system SHALL NOT contain a global client state library. Client state SHALL be a hand-written store module exposed through `useSyncExternalStore`. | MUST | 0 global store libs | deterministic check — assert the dependency list contains no `zustand`, `redux`, `@reduxjs/toolkit`, `@tanstack/react-query`, `jotai`, `mobx`, or `valtio`. | Build-time | — | R-23 |
| **NFR-016** | The type checker SHALL pass with zero errors under `strict`, `exactOptionalPropertyTypes`, and `noUncheckedIndexedAccess`, and the linter SHALL report zero errors. | MUST | 0 errors | deterministic check — `tsc --noEmit` and `eslint` in CI; both must exit 0. | Build-time | — | R-19, R-21 |
| **NFR-017** | The projection leak test SHALL be present in the repository and SHALL assert that a viewer-token response contains no `habit_id`, `created_at` or `day` value of any row in `checkins` — the projection's own top-level `day`, which is always today, excepted — and no field name matching a habit identifier. | MUST | test present and passing | integration test — fetch `/api/garden` with the viewer token, serialise the whole body, and assert the two conditions; the test SHALL be in the CI pipeline from the first commit. | Build-time | SC-04/populated | R-19, C7 |
| **NFR-018** | The idempotency test SHALL be present and SHALL assert that a duplicate `POST /api/checkin` for the same `(habit_id, day)` adds no second plant and no second day of growth, and creates no second check-in row. | MUST | test present and passing | integration test — assert the check-in count is 1, the plant count is 1 and its growth is 1 after two identical posts. | Build-time | SC-01/populated | R-03, C8 |
| **NFR-019** | The system SHALL NOT exceed $0.00 per month at the stated scale of 50 gardens each holding 12 habits, and SHALL NOT have any configuration path that enables a paid tier or an overage meter. | MUST | $0.00/month | deterministic check — compute the daily request count, D1 row reads and row writes, and cron invocations at that scale against the published free-tier limits; assert every figure is inside the limit and that no billing flag exists in the Wrangler configuration. | Build-time | — | R-30, C1 |
| **NFR-020** | The system SHALL remain at $0.00 per month while completely idle, and SHALL consume no billable resource between requests. | MUST | $0.00/month idle | deterministic check — assert the stack contains no Durable Object, no long-lived connection, no scheduled job other than the single daily export, and no billing-enabled configuration. | Build-time | — | R-19, D2 |
| **NFR-021** | The daily export SHALL consume no more than 1 Worker request, and SHALL complete within the Workers free-plan CPU budget of 10 ms per invocation at the reference garden size. | MUST | ≤ 1 request; ≤ 10 ms CPU | integration test — invoke the scheduled handler at the reference garden size and measure the CPU time consumed; assert ≤ 10 ms. | Build-time | — | R-30, D8 |
| **NFR-022** | The system SHALL NOT persist or transmit any personal data beyond the two capability tokens, the check-in timestamps, the plant records, the garden's timezone name, and the push subscription endpoints. The schema SHALL contain no email, name, phone, or profile field. | MUST | 0 PII columns | deterministic check — parse the migration DDL; assert no column name matches `email`, `name`, `phone`, `profile`, `address` or `birthday`. | Build-time | — | R-21, R-30 |
| **NFR-023** | The application SHALL conform to WCAG 2.1 Level AA for the screens in scope: 1.1.1, 1.3.1, 1.4.3, 1.4.4, 1.4.11, 2.1.1, 2.1.2, 2.4.1, 2.4.3, 2.4.7, 3.2.1, 3.3.1, 3.3.2, 4.1.2. | MUST | WCAG 2.1 AA | manual inspection — automated scan with axe-core (zero violations at AA), plus a manual keyboard-only traversal of every screen and state, plus a manual contrast check on the garden and the habit detail sheet. | Reference phone | SC-01/populated, SC-02/default, SC-03/default | R-23, R-25 |
| **NFR-024** | Every interactive control SHALL be reachable and operable by keyboard alone, with a visible focus indicator, and each plot's state SHALL be exposed to assistive technology as a button whose accessible name names the habit and whether today is done. | MUST | 100 % keyboard-operable | manual inspection — manual keyboard-only traversal of every screen and state; assert every control is reachable, the focus ring is visible, and each plot's accessible name is present and correct. | Any | SC-01/populated | R-23 |
| **NFR-025** | The system SHALL render its content correctly at a viewport width of 320 CSS pixels without horizontal scrolling, and SHALL remain operable at that width. | MUST | 0 horizontal scroll at 320 px | deterministic check — render each route at a 320 px viewport; assert `document.documentElement.scrollWidth <= 320` and that every tap target still satisfies NFR-007. | Reference phone | SC-01/populated, SC-03/default | R-23 |
| **NFR-026** | The system SHALL NOT issue more than 20 API requests per owner per day, excluding the daily export, at the reference usage pattern of one open per day with 12 check-ins. | MUST | ≤ 20 requests/day | deterministic check — count the requests the owner's client issues over a simulated day of 1 load plus 12 check-ins; assert ≤ 20. | Build-time | SC-01/populated | R-23, R-03 |
| **NFR-027** | The system's complete data model SHALL be expressible as the six specified tables plus no others, and the DDL in the export manifest SHALL parse to that same table set. | MUST | exactly 6 tables | deterministic check — parse the migrations and the manifest's DDL; assert the table sets are equal and each has 6 members. | Build-time | — | R-19, R-30 |
| **NFR-028** | The system SHALL NOT contain a dependency on a second vendor, and every service it uses SHALL have a permanent card-free free tier with a hard stop at its limit. | MUST | 1 vendor; 0 card paths | deterministic check — assert the dependency list contains no SDK for a paid or metered service, and that the Wrangler configuration sets no billing-enabled flag. | Build-time | — | R-30, R-19 |

---

## 7. Data model

All persistent state lives in one Cloudflare D1 database, on the same Cloudflare
account as the Worker. There is no second store, no KV, no Object Storage, and no
remote service in the data path.

The schema is the stack research's (§3.8), with the fields this FRD's rules require
added and named. It is **six tables**, and it is the whole model (NFR-027).

### 7.1 The habit log — owner token only

```sql
-- The habit log. Owner token only. Never serialised into a viewer response.
CREATE TABLE checkins (
  habit_id   TEXT NOT NULL,
  day        TEXT NOT NULL,   -- 'YYYY-MM-DD' in the owner's timezone (R-24)
  created_at INTEGER NOT NULL,-- epoch ms
  PRIMARY KEY (habit_id, day) -- C8 / R-03: the idempotency guarantee
);

-- The habit-to-family mapping. Server-side only. NEVER sent to a viewer.
CREATE TABLE habit_family (
  habit_id TEXT PRIMARY KEY,
  family   TEXT NOT NULL      -- 'foxglove'|'sunflower'|'bluebell'|'tomato'|'marigold'|'iris'|'perennial'
);
```

**`checkins` is the habit log and it is the only thing a habit's progress is
derived from.** There is no lifetime-total column, no streak column, no score. The
7-day rolling window is computed from a bounded indexed read over the last seven
`day` values (R-06).

**`habit_family` is the server-side mapping**, and its separation from `plants` is
the load-bearing part of the two-player boundary (R-19 / D3). The `plants` table
carries a `family`, never a `habit_id`; the mapping from habit to family lives here
and the viewer endpoint never joins it.

**Who can write these tables.** Only the owner token. There is no code path that
writes `checkins` or `habit_family` for a viewer token. The only write a viewer token can
make is its own row in `push_subscriptions` (R-22, R-29 / C17).

### 7.2 The garden projection — what the partner receives

```sql
-- The garden. The partner's client receives a projection of THIS, and only this.
CREATE TABLE plants (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  plot_id     TEXT NOT NULL,   -- one of the twelve plot ids (R-07)
  family      TEXT NOT NULL,   -- 'foxglove'|'sunflower'|'bluebell'|'tomato'|'marigold'|'iris'|'perennial'
  variety     TEXT NOT NULL,   -- 'purple'|'giant'|'beefsteak'|'purple-white' (hybrid) ...
  planted_on  TEXT NOT NULL,   -- 'YYYY-MM-DD' — the day this plant was seeded
  growth      INTEGER NOT NULL DEFAULT 1,  -- completed days of this plant, 1 to 7 (R-05)
  matured_on  TEXT,            -- 'YYYY-MM-DD'; NULL until growth reaches 7 (R-02)
  is_cross    INTEGER NOT NULL DEFAULT 0,  -- 1 for a hybrid
  parent_a    INTEGER,         -- plants.id of the first parent; NULL when not a cross
  parent_b    INTEGER          -- plants.id of the second parent; NULL when not a cross
);
```

**Two columns beyond the stack's schema, and why each is needed.**

- **`growth`** is added because a plant grows with its own completed days (R-05) and must
  never regress (R-04). It is one plant's age in completed days, it stops at 7, and it is
  not a total for the habit (FR-014). **The stage is not a column**: it is computed from
  `growth`, `matured_on`, `is_cross` and today's date (R-14), so there is no second copy
  to fall out of step. Every response carries the computed stage.
- **`parent_a` / `parent_b`** carry the parent identities for a hybrid. They are
  stored **in sorted order** (`parent_a < parent_b`), so the same two plants are always
  recorded the same way. Whether a pair has been crossed is decided by the hybrid's
  variety name, not by these ids (R-12). They are integers into `plants`, not habit
  references, and the projection converts them to the parents' **variety names**
  before it leaves the server.

**Why `parent_a`/`parent_b` are not in the projection as ids.** The projection
carries `parent_varieties: [string, string]`. It carries no plant ids at all,
because a plant id is an autoincrement: a partner could count the plants from it
and correlate them with the owner's own client. The variety names are the
whole of what the partner needs to recognise the hybrid.

**How the two writes stay correct when two arrive at once.** The check-in write is one
`batch()`, which D1 runs as a transaction: the check-in row, then one plant statement that
acts only when that insert added the row (`changes() = 1`). On every plot, the growth of its
plants, hybrids left out, therefore adds up to the number of check-ins of its habit: a
repeat adds no row and grows nothing, and two days racing are two transactions that each
add one day of growth to the plot. Nothing is checked beforehand, and nothing is counted over the
garden's history: every lookup is an index seek, so a tap reads a handful of rows in year
ten as on day one (NFR-019).

```sql
INSERT OR IGNORE INTO checkins (habit_id, day, created_at) VALUES (:habit, :day, :now);

-- The newest plant on the plot, while it is still growing, grows by one (the row
-- exists, so the insert becomes the update). Otherwise its id is NULL and a new
-- plant is planted, its variety the successor of the family's newest variety
-- (sequential and cyclic, FR-019). Nothing happens unless the insert above added a row.
INSERT INTO plants (id, plot_id, family, variety, planted_on)
SELECT
  (SELECT id FROM plants
    WHERE id = (SELECT MAX(id) FROM plants WHERE plot_id = :plot) AND growth < 7),
  :plot, :family,
  CASE (SELECT variety FROM plants WHERE family = :family AND is_cross = 0
        ORDER BY id DESC LIMIT 1)
    WHEN :variety_1 THEN :variety_2 WHEN :variety_2 THEN :variety_3 ELSE :variety_1 END,
  :day
WHERE changes() = 1
ON CONFLICT (id) DO UPDATE SET
  growth = growth + 1,
  matured_on = CASE WHEN growth = 6 THEN :today ELSE matured_on END;
```

`:today` is the garden's current date (R-24). A push for a bloom is due when the plant
statement took the plant to growth 7, and the plant is now in bloom and in flower. A
bud held by winter and a plant out of season send none (FR-071). The cross is one statement. No row added, or
a unique-index error, is the `409`:

```sql
INSERT INTO plants (plot_id, family, variety, planted_on, growth, matured_on,
                    is_cross, parent_a, parent_b)
SELECT :plot, :family, :hybrid, :today, 7, :today, 1, :parent_a, :parent_b
WHERE (SELECT growth FROM plants WHERE plot_id = :plot ORDER BY id DESC LIMIT 1) = 7;
```

**Who can write `plants`.** The owner token, through the check-in write path and
the cross endpoint. Nothing else writes it. No row is ever deleted from it (R-11).

**Indexes.** `plants` is read by `plot_id` (the garden render) and by
`(family, matured_on)` (the cross-invitation query), so add an index on each. The check-in write finds the family's newest
plant through an index on `(family, id)` limited to `is_cross = 0`. Add one
**unique** index on `(family, variety)` limited to `is_cross = 1`. It answers the cross
uniqueness check and makes a second identical hybrid impossible (FR-019d).

### 7.3 The remaining tables

```sql
-- The partner's decorations. DEFERRED out of the MVP (D12 / C17).
-- Specified so the schema is stable when it returns; written by nothing.
CREATE TABLE decorations (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  kind            TEXT NOT NULL,  -- 'gnome'|'note'|'lantern'
  placed_at       TEXT NOT NULL,  -- 'YYYY-MM-DD'
  owner_token_hash TEXT NOT NULL -- the placing party's token hash
);

-- Access. One row per token. `revoked_at` exists from day one (R-20).
CREATE TABLE access (
  token_hash      TEXT PRIMARY KEY, -- SHA-256 of the token, never the token
  role            TEXT NOT NULL,    -- 'owner' | 'viewer'
  kdf             TEXT,             -- NULL for random tokens; 'argon2id'|'pbkdf2-sha256'
  kdf_salt        TEXT,             -- salt for the derived owner token
  kdf_iterations  INTEGER,          -- cost parameters, recorded so a change is a migration
  kdf_memory_cost INTEGER,
  kdf_parallelism INTEGER,
  timezone        TEXT,             -- IANA zone name, on the owner row only (R-24)
  revoked_at      INTEGER           -- NULL while live; set on revocation
);

-- The partner's push subscription: at most one per viewer token (R-22).
CREATE TABLE push_subscriptions (
  viewer_token_hash TEXT PRIMARY KEY, -- the viewer `access` row it was made with
  endpoint    TEXT NOT NULL,       -- the push service's capability URL; a secret
  p256dh      TEXT NOT NULL,
  auth        TEXT NOT NULL,
  created_at  INTEGER NOT NULL
);
```

**`access` carries the KDF parameters** (R-21) so that a change of KDF or of cost
is a **migration** rather than a mystery. The server never re-derives anything: it
compares SHA-256 hashes. `revoked_at` exists from day one so that revocation is an
update and not a delete, and so that rotating the viewer token is an update plus
an insert.

**`push_subscriptions.endpoint` is a secret.** The push endpoint is a capability
URL: "knowledge of the endpoint is all that is necessary to send a message to your
application" [6] — so it is stored as a secret, it is never returned by any
endpoint, and it is never exported (R-30, FR-065).

### 7.4 Which table belongs to which side of the boundary

| Table | Belongs to | Reachable with a viewer token | Reachable with the owner token |
|---|---|---|---|
| `checkins` | **Habit log** | **Never** — 403 on every path | Yes |
| `habit_family` | **Habit log** | **Never** — not joined by the projection query | Yes |
| `plants` | **Garden projection** | Yes, as a projection | Yes |
| `decorations` | Garden projection (unwritten) | Not applicable — no viewer write path | Yes, when the deferred feature lands |
| `access` | Access control | Never | Yes — the owner's own rows only |
| `push_subscriptions` | Notification delivery | Its own row only: saved and deleted, never returned | Never returned |

**How the separation is kept.** Three times over, in this order:

1. **Authorisation.** `GET /api/habits` checks the role and returns 403 for a
   viewer token on every path and every method (FR-042).
2. **Schema.** The projection query reads `plants` and computes the season. It
   cannot join to `checkins`, because `plants` has no habit column to join on and
   the query is written against `plants` alone (FR-078).
3. **Type.** The projection's Zod schema has no field capable of holding a habit
   identifier, so adding one is a compile error (FR-079).

The asymmetry the research demands is preserved exactly: **the garden is derivable
from the habit log, but the habit log is not derivable from the garden.** The
garden is stored as a projection, not computed from the habit log at read time —
which is the stack's Wall 2 resolution and the reason the link's grant is exactly
as narrow as it appears.

### 7.5 Export format

The daily export writes four files to a Git repository (R-30):

| File | Rows | Columns |
|---|---|---|
| `garden/plants.csv` | every plant | `id, plot_id, family, variety, planted_on, growth, matured_on, is_cross, parent_a, parent_b` |
| `garden/checkins.csv` | every check-in | `habit_id, day, created_at` |
| `garden/habit-family.csv` | every mapping | `habit_id, family` |
| `garden/manifest.json` | one document | `schema_version`, `exported_at`, `row_counts` (per table), `ddl` (the complete DDL of all six tables) |

The export is **cumulative** (FR-067) and carries a **schema version**, so a change
of format is detectable rather than silent. The manifest's DDL is what makes the
export restorable: "create the tables from `manifest.json`, then load the CSVs".

**What the export deliberately omits** (FR-065): the passphrase, the owner token,
the owner token's hash, the KDF salt, the viewer token, the viewer token's hash, and
every push subscription endpoint. The export contains the garden's history and
nothing that could be used to *act* on it.

**The owner's preferences** — the evening wind-down hour, the audio toggle and the
lighting choice — are **not** in the database and **not** in the export. They live in the owner's device
`localStorage` (FR-069), because they are device preferences rather than garden
state, and because putting them on the server would add a settings table to a
six-table model for no benefit.

### 7.6 Client-side state

| Data | Where | Lifetime | Persisted to the server? |
|---|---|---|---|
| The owner token | `localStorage` | Until the user clears it | No — the server holds only its hash |
| The link the notification sign-up was saved with | `localStorage` on the partner's device | Until he turns notifications off | No |
| The viewer token | `localStorage` on the partner's device, and a copy of the link on the owner's | Until the user clears it; the owner's copy goes when the link is replaced or revoked | No — the server holds only its hash |
| The garden projection snapshot | Client memory | Until the next fetch | No |
| Pending writes | Client memory | Until the write is confirmed or rolled back | No — and **never queued** |
| The evening wind-down hour | `localStorage` | Until changed | No |
| The audio toggle | `localStorage` | Until changed | No |
| The owner's timezone | `localStorage`, a copy | Set once at setup | Yes — in the owner's `access` row, which is the authority (R-24) |
| The app shell | Service-worker cache | Until the cache version is invalidated | No |

**Deliberately not stored client-side:** the passphrase (never stored at all), any
pending-write queue, any offline outbox, and any cached `/api/*` response
(FR-125, FR-126). The shell cache is versioned and invalidated on activation
(FR-127).

---

## 8. Protocol / API

One Worker. One transport: **plain HTTP request/response**. No websocket, no SSE,
no long-polling, no polling (C6 / D2 / D13). One shared Zod schema module imported
by both the client and the Worker (FR-101).

**Endpoints.**

| Method | Path | Token | Purpose |
|---|---|---|---|
| `GET` | `/api/setup` | none | Whether a garden exists and, if so, the KDF identifier, salt and cost parameters a new device needs. |
| `POST` | `/api/setup` | none | Create the garden, once: set the passphrase-derived owner token, its KDF parameters and the owner's timezone. |
| `GET` | `/api/habits` | owner | The owner's habit log: the twelve habits, their targets, their rolling windows, and their history. |
| `POST` | `/api/checkin` | owner | Record one habit's completion for one day. |
| `POST` | `/api/cross` | owner | Create a hybrid on a plot from two mature plants that plot has grown. |
| `GET` | `/api/garden` | owner **or** viewer | The garden projection. **The only data a viewer token can read.** |
| `POST` | `/api/access/viewer/rotate` | owner | Revoke the current viewer token, if there is one, and issue a new one. Returns the new link once. |
| `POST` | `/api/access/viewer/revoke` | owner | Revoke the viewer token without issuing a new one. |
| `POST` | `/api/push/subscribe` | viewer | Save the partner's push subscription, replacing the one made with the same token. |
| `DELETE` | `/api/push/subscribe` | viewer | Delete the push subscription made with this token. |
| `GET` | `/api/export/status` | owner | The export's last run date and row counts. |
| `GET` | `/api/health` | none | Liveness. Returns `{"ok":true}`. |

There is **no endpoint that lets a viewer token write to the garden or the habit log**. The
viewer-reachable set is exactly these three: one GET for the garden, and the two that save
and delete his own notification sign-up (FR-076, §10 Q14).

### 8.1 Client → server

| Request | Body | Sent when |
|---|---|---|
| `POST /api/setup` | `{ token: string, timezone: string, kdf: string, kdf_salt: string, kdf_iterations: integer, kdf_memory_cost: integer \| null, kdf_parallelism: integer \| null }` | First run, after the passphrase has been derived on the device. `token` is the **derived** owner token; the passphrase is never sent. `timezone` is an IANA zone name. The `kdf` fields are the ones used to derive the token; the two that are Argon2id's own are `null` for PBKDF2. |
| `POST /api/checkin` | `{ habit_id: string, day: string }` | On a tap. `day` is computed on the client in the owner's timezone (R-24). `created_at` is set by the server. |
| `POST /api/cross` | `{ parent_a: integer, parent_b: integer }` | On accepting a cross invitation. The server validates that both parents are mature, of the same core family and not hybrids, that the plant on their plot is not still growing, and that their pair of varieties has not already been crossed. |
| `POST /api/access/viewer/rotate` | — | On "Rotate link". |
| `POST /api/access/viewer/revoke` | — | On "Revoke link". |
| `POST /api/push/subscribe` | `{ endpoint: string, p256dh: string, auth: string }` | On the partner pressing "Notify me", inside a direct user gesture. `endpoint` must be an `https:` URL. |
| `DELETE /api/push/subscribe` | — | On the partner pressing "Turn off". The token says which sign-up. |

### 8.2 Server → client

| Response | Body | When |
|---|---|---|
| `GET /api/setup` | `{ kdf: null }` before setup; after it `{ kdf: string, kdf_salt: string, kdf_iterations: integer, kdf_memory_cost: integer \| null, kdf_parallelism: integer \| null }` | When the owner's app opens on a device with no owner token. Sent `no-store`. |
| `POST /api/setup` | `{ ok: true }` | On a successful setup. |
| `GET /api/habits` | `{ owner: { timezone: string }, habits: [{ habit_id, label, target, kind, window, marks, plants: [{ family, variety, stage, growth, is_cross, planted_on, matured_on }] }], crosses: [{ family, parent_a: { id, variety }, parent_b: { id, variety } }] }` | On the owner's garden load. **`window` is an integer 0–7. `marks` is seven booleans, oldest day first, today last** (FR-039); `window` is how many are true. `plants` is in the order they were added, so the last one is the plant on show. `growth` and `is_cross` let the client work out at once what a tap will do (FR-004, FR-019, FR-021); `growth` is never displayed (FR-040). `matured_on` lets it work out a stage again when the date changes (R-24). A true last mark, or a `planted_on` of today, tells the wind-down which plots grew today (FR-122). `crosses` lists the invitations open to her (FR-019b), with the plant ids that `POST /api/cross` takes. Owner token only: none of this is in the projection. |
| `GET /api/garden` | The projection, exactly as specified in R-19. | On any garden load. Owner **or** viewer token. |
| `POST /api/checkin` | `{ ok: true, plant: { id, plot_id, family, variety, stage, growth, matured_on, in_flower }, window: integer, crosses }` | On a successful write. `plant` is the one on the plot after it: grown by a day, or newly planted. `window` is the habit's updated rolling-window count. `crosses` is the full list as `GET /api/habits` gives it, so an invitation earned by this tap appears at once, and one that must wait goes (R-09). |
| `POST /api/cross` | `{ ok: true, plant: { id, plot_id, family, variety, stage, growth, matured_on, in_flower }, crosses }` | On a successful cross. `plant` is the hybrid. `crosses` is the full, updated list. |
| `POST /api/access/viewer/rotate` | `{ link: string }` | On a successful rotation. **Returned exactly once** (FR-053). |
| `POST` / `DELETE /api/push/subscribe` | `{ ok: true }` | On success. Deleting a sign-up that is already gone succeeds too. |
| `GET /api/export/status` | `{ exported_at: string, row_counts: { plants: integer, checkins: integer, habit_family: integer } }` | On the settings sheet's export section. |
| `GET /api/health` | `{ ok: true }` | On a liveness probe. |

**The projection body, field by field** (R-19). This is the whole of what the
partner's client receives:

```jsonc
{
  "season": "spring",              // 'spring'|'summer'|'autumn'|'winter'
  "day": "2026-12-16",             // the owner's current date — the only date present
  "plots": [
    {
      "id": "plot.01",
      "kind": "core",              // 'core'|'bonus'
      "locked": false,
      "plant": {                   // null on an empty or locked plot
        "family": "foxglove",
        "variety": "purple",
        "stage": "bloom",
        "in_flower": true,
        "is_cross": false,
        "parent_varieties": null   // ["purple","white"] for a hybrid
      }
    }
  ],
  "varieties_found": [          // reached bloom at least once
    { "family": "foxglove", "variety": "purple" },
    { "family": "foxglove", "variety": "white" },
    { "family": "foxglove", "variety": "purple-white" }
  ],
  "crosses_available": [
    { "family": "foxglove", "parent_varieties": ["purple", "white"] }
  ]
}
```

**What is not in that body, and must never be:** a habit id, a habit label, a
target, a rolling-window count, a check-in, a completion date, a per-family plant
count, a plant id, a "done today" flag, the owner's timezone, or the owner's identity. The
projection is built from `plants` alone (FR-078).

### 8.3 Error responses

Every error response has the same shape:

```jsonc
{ "error": { "code": "unauthorized", "message": "That link doesn't work." } }
```

| HTTP | `code` | When | What the client shows |
|---|---|---|---|
| `400` | `invalid_request` | The body or query failed schema validation. | A neutral message; the client does not retry automatically. |
| `401` | `unauthorized` | No token, an unknown token, or a revoked token. | For the owner: ask `GET /api/setup`, then the recovery or the setup screen (R-21). For the partner: SC-04/invalid-token. |
| `403` | `forbidden` | A viewer token on an owner-only endpoint, or an owner token on a viewer-only one. | Nothing — neither build calls one. |
| `404` | `not_found` | An unknown path. | SC-04/invalid-token. The body is identical to the 401 body, code `unauthorized` included, so the two are indistinguishable (FR-103); `not_found` names the case and never appears in a body. |
| `405` | `method_not_allowed` | A method the path does not support. | A neutral message. |
| `409` | `conflict` | A cross whose parents are not both mature, are of different families, are a bonus-family pair, include a hybrid, stand on a plot whose plant is still growing, or have a pair of varieties already crossed. Also a setup when a garden already exists (FR-046). | For a setup, the recovery screen (SC-03/recovery). For a cross, a neutral message; the invitation is withdrawn, and the habits (which carry `crosses`) and the garden are refetched. |
| `429` | `rate_limited` | The Workers daily quota has been hit (Error 1027) or the client has exceeded a local retry budget. | "The garden is busy. Try again later." — **never** "you have used your quota". |
| `500` | `internal_error` | An unexpected server failure. | SC-01/error with a "Try again" action. |

**Error bodies never contain** a stack trace, a SQL fragment, an internal
identifier, a row count, or a hint about whether a garden exists (FR-106, FR-108). The one
exception is the `409` to a second setup, which says no more than `GET /api/setup` does.

### 8.4 Protocol invariants

1. **The client never sends a timestamp that matters.** `created_at` is the
   server's. The client sends only the `day` it computed, and it computes it once
   at the tap (R-24, FR-037).
2. **The client never sends a plant.** The client sends a habit id and a day; the
   server decides the family, the variety, the stage, and the plot (R-08, R-10).
   A client that chose its own variety would make the collection client-controlled
   and the export non-authoritative.
3. **The server never accepts a client-supplied window.** The window is computed
   from `checkins`, always (R-06).
4. **The server never accepts a client-supplied family or stage** on a check-in.
5. **Every request carries its token in an `Authorization: Bearer <token>` header**,
   never in a query string, so that the owner token cannot leak through a
   referrer, a proxy log, or a shared URL (FR-055, FR-056). The **viewer** token is
   the exception, because it is *designed* to be in a URL. Its holder can see the garden and
   can replace or delete the partner's notification sign-up, and nothing else.
6. **Every request body is validated with the shared Zod schema before any handler
   logic runs** (FR-100), and every query is parameterised — no interpolation.
7. **The projection is never cached** (`Cache-Control: no-store`), and the static
   app shell is cached normally (FR-080).
8. **The check-in write is never intercepted by the service worker** (FR-125).

---

## 9. Constraint collisions

Every rule was checked against the hard constraints: **$0.00/month permanently,
including while idle (C1, C2)**, **no app store (C3)**, **no accounts (C4)**, **the
habit-to-family mapping never leaves the server (C7)**, **check-ins idempotent per
(habit, date) (C8)**, **the tap does not wait for the server (C9)**, **history is
recoverable from a plain export (C10)**, **no realtime transport (C6)**, **the
partner writes nothing to the garden (C17, C18)** — plus the product's own hard constraints:
**no currency, no score, no streak, no variable-ratio reward, no decay, no death,
and no shame state** (habit research §6).

Four genuine collisions were found. None is fatal. Two required a product decision
from the owner; they are recorded in §10 and were answered on 20 December 2026.

### CC-1 — "Finitely many crosses, so the game has a natural end" vs. what a finite set of hybrids actually means

**The conflict.** Habit research §5.2 asserts that cross-pollination is
"structurally self-limiting. There are finitely many crosses, so the game has a
natural end. A garden with a natural end is a garden you visit once a week for
years, which is what §2.1 says we need for day 200."

The premise is correct but the inference is misleading, and R-12 makes it
concrete. Under the variety-pair rule (R-08, R-12), each of the six core families
has three varieties and therefore **six** possible unordered hybrid varieties —
thirty-six hybrids in total. A hybrid needs **two mature plants of one family**, a plant
matures on its seventh completed day (R-02), parents survive, and varieties come in a
fixed cycle of three. Six grown plants of a family therefore give all six of its hybrids.
That is 42 completed days per habit: six weeks of daily taps, or about two months at five
days a week.

**The nearest workable alternative (adopted).** The claim is **corrected rather
than adopted**: the number of crosses is finite (36), the collection can be completed, and
a steady player completes it in **months**, not years. The research's hope that a natural
end keeps the garden worth visiting for years cannot rest on the hybrids. Its §11 warning
that "gamification wears off… Month two feels flat" is answered by the seasons, the next
plant always growing, and the partner's notifications, **not** by the collection.

**Cost of the difference.** After the set is complete, crossing has nothing left to offer,
and that can happen before the research's day 200. Nothing is lost when it does: every
habit still grows plants, and every hybrid stays. If the garden turns out to need a longer
horizon, the levers are more varieties per family, which is an art cost, or more days per
plant. Neither is in the MVP.

**Alternative rejected.** Bounding crosses by **plant** pairs rather than variety
pairs (option C in R-12) would lengthen the horizon only by repeating hybrids
she already has. Bounding crosses to **one per family** (option
D) would give six hybrids — exhausted in a fortnight, and far too few for the
research's "best mechanic in the design".

### CC-2 — The research's seasonal bonus-plot table contradicts its own unlock rule

**The conflict.** Habit research §5.5's seasonal table lists which bonus plots
"open" in each season — spring: none; summer: Greenhouse, Kitchen Garden;
autumn: Bench, Music Grove, Stone Circle, Writing Desk; winter: all plots
remain open. But §4.4 states, explicitly: "A bonus plot can be unlocked in **any**
season — the season does not gate it… the plot is hers the moment she does the
thing, and the season is the world's clock, **not a lock**." §5.5's own table also
contradicts itself: it gates the Bench plot to autumn, and then says winter leaves
all plots open.

**The nearest workable alternative (adopted).** **Bonus plots are not
season-gated** (R-13). The seasonal table's bonus-plot column is superseded. A
bonus plot unlocks on the first completion of its habit, in any season, and stays
unlocked forever.

**Why this direction.** Three reasons, in order of weight. First, §4.4's rule is
the *design rule* — it is stated with an explicit rationale ("the season is a
separate thing… conflating them was an earlier error"), which is the signature of
a considered decision, whereas the seasonal table reads as an early sketch carried
forward. Second, §5.5's own **dormant rule** says "no bonus plot closes" and "a
season must not be able to punish a lapse" — and a season-gated plot *is* a plot
that is unavailable, which is a punishment for being in the wrong season. Third,
the stack's framing is decisive here: seasons change **which plant families are in
flower**, and that is where the season's meaning lives. Gating plots as well would
make the season a lock on top of a lock.

**Cost of the difference.** The seasonal table loses a column, and the season
becomes a smaller lever than the research's table suggested. The season still
changes the world's appearance, which families are in flower (so a family's
blooms are worth more **in their season** — a real, felt, non-punitive
difference), and winter's growth delay (R-14). That is enough for the season to
have a rhythm, and it is enough to answer §2.1's day-200 requirement.

**Alternative rejected.** Season-gating the bonus plots, which would make a
season a progression lock and would require a "your plot closed" message — a
shame state by another name.

### CC-3 — "The partner sees the garden" vs. the habit-to-family mapping being a projection

**The conflict.** R2 of the shared-garden requirements demands both that the
partner's view be a projection that never includes the habit-to-plant mapping, and
that the garden's plant type **encodes the habit**. If the plant's family encodes
the habit — and it does, by design: reading grows foxgloves and exercise grows
sunflowers — then a projection carrying the family carries a *proxy* for the habit
mapping. Six families, twelve habits, and the families are one-to-one with the
six core habits.

**The nearest workable alternative (adopted).** The projection carries the family
and therefore carries a **lossy encoding** of the core habit mapping. This is
accepted and is not treated as a leak, for three reasons:

1. The research's own §8.2 table places "which habit produced which plant" on the
   **cannot see** list and "the garden and all plants in it" on the **can see**
   list. The family is part of "all plants in it". A foxglove *is* the reading
   plant; showing it is not a leak of the log, it is the garden.
2. The research's own chosen privacy posture (Q1) is "No" to "should the partner
   be able to see which habit each plant came from?", with the rationale "Keeps
   the garden a consequence, not a scorecard." The failure mode the research is
   protecting against is **a scorecard** — per-habit counts, a window, a streak, a
   list of what was missed — not a plant's identity.
3. The encoding is **lossy in the direction that matters**: there is exactly one
   family per core habit, so the partner can *guess* which habit a foxglove came
   from. But the mapping contains no *volume*. The garden says "there is a
   foxglove"; it does not say "you read on nine of the last seven days", which is
   the surveillance-shaped information.

**Cost of the difference.** A partner who knows the six families can infer the
six core habits. This is a genuine, small, deliberate leak and it is documented
here rather than hidden. The mitigation is that the *shape* of the leak is
one-way: the garden tells him what exists, never how much, and never whether a
given day was done.

**Alternative rejected.** Omitting the family from the projection, which would
mean the partner sees plants with no identity — no foxglove, just a purple flower
— and the shared garden becomes a picture rather than a garden.

### CC-4 — "The bonus habits are worth fewer seeds" vs. "there is no currency and nothing is spendable"

**The conflict.** Habit research §4.4 opens the bonus section with "they are worth
fewer seeds and unlock extra plot types rather than new plants". A seed is a unit.
Fewer seeds means a smaller quantity. But §6.1 forbids a currency, §2.4 requires
the reward to be non-fungible, and §7.4 warns that the game itself is under threat
from the player's optimisation instinct.

**The nearest workable alternative (adopted).** "Worth fewer seeds" is read as
**fewer seeds per unit of effort, not smaller seeds**: a bonus completion yields
**exactly one day of growth**, the same as a core completion (R-18). What
differs is the *shape* of the reward — a bonus habit's target is generally smaller
(10 minutes of stretching against 20 minutes of reading) and it opens a different
plot — not its magnitude.

**Cost of the difference.** The six core habits and the six bonus habits pay
identically, which the research's §6.7 explicitly calls out as the tell for a
mistake: "if two habits with opposite motivational profiles pay identically, the
reward table is wrong." This FRD accepts that tell *and rejects its conclusion*
for the bonus set, on the grounds that the research's own rule it would trip is
about **paying a coin for intrinsic-motivated hobbies** ("Do not pay a coin, a
gem, or a points bonus for reading, walking for pleasure, or calling a friend"),
and the bonus set is deliberately mixed: four of the six are chores (Tidy up,
Cook something new, Stretch, Journal) and two are joys (Call a friend, Music
practice). A graded pay-out across that mixed set cannot be right for both halves
without becoming the scoreboard.

**Alternative rejected.** Paying bonus completions at half value. That creates a
fractional currency, requires an accumulation mechanic, and makes "which habits pay
best" the rational strategy — the exact extrinsic-take-over the cozy principles
warn against (§7.4).

---

## 10. Owner decisions

**Answered by the product owner on 20 December 2026.** Each question below carried
a recommended default; all are now settled. Where the answer departs from the
recommendation (Q3) that is stated explicitly. Everything else in §3 is decided.

| # | Question | Options | Decision (20 December 2026) | What it means |
|---|---|---|---|---|
| **Q1** | **The KDF and its cost parameters.** The stack settled the *mechanism* (a passphrase-derived owner token, derived on her device) but left the parameters open. | Argon2id (m=64 MiB, t=3, p=1) / Argon2id (m=19 MiB, t=2, p=1) / PBKDF2-SHA256 (600,000 iterations) | **Confirmed: Argon2id, m = 64 MiB, t = 3, p = 1**, with a fallback to **m = 19 MiB** on a device that cannot allocate 64 MiB within 1.5 s. | The reference is the slowest phone in the household, not the fastest. The parameters are recorded in the `access` row so a later change is a migration. |
| **Q2** | **The passphrase-strength rule.** This FRD fixes the minimum (12 characters, or 20 characters, plus three character classes). | 12 chars / 16 chars / 20 chars only | **Confirmed: 12 characters (or 20 characters), with three character classes.** | A four-word passphrase passes comfortably, which is the point — a rule she cannot satisfy produces a passphrase she will forget. |
| **Q3** | **Should the export contain the KDF salt?** The export must never contain the passphrase; the salt and KDF identifier are what let a restore re-derive the owner token. | Salt in the export / salt withheld, restore requires a re-setup | **Salt withheld — the export contains no KDF salt.** This departs from the earlier recommendation ("salt in the export") and follows FR-065. | A restore re-runs setup with a fresh salt, so the restored garden gets a new owner token; the data is intact. With no salt in the export, the repository's visibility (Q4) is purely a privacy question, not a passphrase-attack question. |
| **Q4** | **Is the export repository public or private?** The stack left this open as a privacy consideration. | Private / Public | **Confirmed: private.** | The export is still a habit journal — a record of her life — even with the salt withheld. The stack's "public repositories get unlimited Actions minutes" note applies to the code repository's CI, not to the export repository; private is free either way. |
| **Q5** | **The evening wind-down hour.** The default of 21:00 is this FRD's number, not the research's. | 20:00 / 21:00 / 22:00 / configurable only | **Confirmed: 21:00, adjustable between 18:00 and 23:00.** | The setting exists because the research is explicit that "a target she did not choose is a goal she will not pursue". |
| **Q6** | **The hybrid colour table.** R-10 requires a deterministic colour per unordered parent-variety pair; the rule is fixed, the specific colours are an aesthetic decision. | Design pass decides / fixed here | **Confirmed: decided by the design pass** — answered in the design document §3.8 and §11.5: OKLCH midpoint with a +0.045 chroma bump bounded by `C_MAX`, shortest-arc hue mean, and a single fixed neutral fallback. | The rule makes the collection a set; the design's published constants make the colours pretty and deterministic. |
| **Q7** | **Should the owner be able to rotate the *owner* token?** Rotating it means changing her passphrase: a re-derivation and an update to the `access` row. | Yes / no | **Confirmed: yes in principle, not in the MVP.** | The salt lives only in the `access` row, never in the export (Q3). The change is a small endpoint and is the first proposed addition (§11); nothing in the MVP depends on it. |

**Answered by the product owner on 21 December 2026 — the art-style redesign.**
The look changed from a garden at dusk through a lit window to a golden-hour
farmyard drawn as refined pixel art (design §3, §6–§8, §11). Three of the changes
reach this document.

| # | Question | Options | Decision (21 December 2026) | What it means |
|---|---|---|---|---|
| **Q8** | **Are any people drawn in the MVP?** R-28 kept the dog and the figures out. | No one / the owner's figure only / the owner's and the partner's figures | **The owner's and the partner's figures — two avatars.** The owner's figure walks the yard and waters the plot she taps; the partner's figure sits on the porch. The dog and every other figure stay deferred. | FR-090 is amended and R-28 gains the avatars' rules: always present, never reacting to performance, carrying no data, absent from the projection. FR-093's discriminator and FR-092 are unchanged. |
| **Q9** | **Where does "N of the last 7" live?** The garden showed it under every core plot. | On the garden / in the habit sheet only / in the habit sheet and a collection | **In the habit detail sheet (SC-02) and, as the 7 day marks, on the habit's card in a new collection.** The garden shows the plant and the habit's name only. | The collection is one card per variety found — one that has reached `bloom` — opened from a single entry on SC-01 and SC-04; a bonus flower's card lists every habit that has grown it; the partner's cards carry variety names only. `varieties_found` therefore carries each variety's family, and the evening summary opens from the same entry. FR-038 leaves SC-01; FR-039 joins it. FR-040 is unchanged: no other per-habit count appears anywhere. |
| **Q10** | **May the garden scroll?** The earlier design fitted every plot on one screen. | No scroll / vertical scroll / free scroll | **Vertical scroll; never horizontal.** | Plots keep fixed positions by plot id. NFR-025 (no horizontal scroll at 320 px) is unchanged. |
| **Q11** | **May a plot id name its habit?** Decided 22 December 2026. The ids were built from habit names, and the partner's projection carries them. | Keep the ids / neutral numbers | **Neutral numbers, `plot.01` to `plot.12`.** | R-07 and FR-001 list the new ids; FR-077's test checks the projection's values. The plot-to-habit table stays out of the partner's build. This closes a conflict with NFR-011. |
| **Q12** | **Where do two plants of one family come from, when each core family has one plot?** Decided 22 December 2026. The invitation was drawn between two plots that cannot both exist. | Two plants the same plot has grown / leave crossing out of the MVP | **The same plot.** | R-09, R-10, R-12, FR-009 and FR-019b to FR-019d say so. The hybrid opens on that plot. A pair of varieties crosses once, and a hybrid is never a parent, so 36 stays the full set. |
| **Q13** | **What does the next day's tap do to a plant?** Decided 22 December 2026. The rules said both that every tap seeds a plant and that plants grow over days, and tied growth to the habit's window, so at five days a week nothing could ever bloom. | A new plant each tap, sized by the window / each plant grows with its own completed days | **Each plant grows with its own completed days.** | It blooms on its seventh, a missed day only makes it wait, and the next tap starts a new plant. R-01, R-02, R-04, R-05, R-14 and FR-004 to FR-010 and FR-018 are rewritten. `plants.growth` replaces `plants.stage`. The rolling window stays the only measure shown and no longer affects growth. |
| **Q14** | **May the partner's phone save its own notification sign-up?** Decided 22 December 2026. The sign-up was an owner-only endpoint, but only his phone can make one, and it holds only the viewer token. | One narrow exception / no notifications in the MVP | **One exception.** | His link may save and delete the sign-up made with it, and nothing else. He still cannot change the garden or read a habit. R-22, R-29, FR-076, FR-076b and FR-084 say so. This narrows D12 / C17. |
| **Q15** | **How does a new phone get the salt?** Decided 22 December 2026. The passphrase gives the right token only with the salt from setup, which was never sent to the server or handed out. | Save it at setup and serve it without a token / no recovery | **Save it and serve it.** | `GET /api/setup` returns it, so anyone with the app's address can tell that a garden exists. R-21, FR-046, FR-058 and FR-059 say so. Setup works once. |
| **Q16** | **What does "Copy link" copy?** Decided 22 December 2026. The server keeps only the link's hash, so the link could not be shown or sent again. | A copy on the owner's device / a new link every time | **A copy on the owner's device.** | A device with no copy offers a new link. The notification opens `<base>/g/`, which uses the token on his phone. R-20, R-22, FR-050a, FR-050b, FR-051 and FR-073 say so. |


---

## 11. Proposed additions

**Out of scope for the MVP.** Listed so they are not lost, not as requirements. One
line each, with the rule that would have to be written for it.

- **A true undo** — a one-tap undo that removes today's check-in and its day of growth. It
  is what the research's §10 asked for literally, and R-03 declines it because undo
  is a mutation and mutations break the idempotency guarantee that keeps offline
  support possible later. If it is added, it needs a `DELETE` on `checkins`, a
  way to take back one day of growth, which FR-005 now forbids, and a new rollback story.
- **The partner's decorations** — a gnome, a note, a lantern, placed in her garden.
  The schema is ready (`decorations`, R-29); it needs a write capability on the
  viewer role, a `status` column for accept/ignore, and a moderation story for the
  free-text `note` kind. It is the first thing to bring back, because it is the
  warmth mechanism the research's §8.5 describes.
- **The seasonal postcard** — the garden rendered as a shareable card at the end of
  each in-game season. A rare, deliberate artefact, and the natural companion to
  the partner's push.
- **A reminder cadence for her** — using the same Web Push path and the same
  Home Screen requirement. The tone rule is already fixed in R-26, so only the
  schedule would be new.
- **The dog (Lady)** — with the five rules of R-28 already binding. She needs a
  position in the garden surface, a small set of poses, and no state.
- **The figures who are not there** — grandma, grandpa, and the others, with the
  four rules of R-28 already binding. The two avatars already in the MVP are not
  these figures. They need a narrative schedule that is a
  function of the garden's age.
- **Naming and arranging plants** — a name per plant, and free placement on the
  garden surface. The research's §9.5 treats naming and arranging as the
  *qualitative signal* that the garden is being tended rather than operated, so
  this is the feature that would move that metric. It needs a placement model and
  a second write path.
- **A wider rolling window** — habit research §11's mitigation for "the 7-day
  window is not enough" is "widen to 14 days; the plant growth curve already
  tolerates gaps". The growth thresholds count a plant's own days and would not change. The *shape* of
  the curve (four monotone stages) survives.
- **A catalogue screen** — the full set of hybrids, showing what has been found and
  what has not. The MVP's collection (SC-01, SC-04) already shows the varieties
  found, from `varieties_found`; the owner chose on 21 December 2026 to show
  nothing for the varieties not yet found, so this addition would need that
  decision reopened.
- **A passphrase change** — Q7's recommended first addition.
- **Offline recording** — the single most likely v2 change. The schema is already
  shaped for it (the composite primary key makes per-day last-write-wins correct
  for exactly two clients), and the stack's Layer 11 says the store's `#pending`
  set is the natural seam for the outbox.

---

## 12. Traceability

**The requirement tables in §5 and §6 are the traceability matrix.** Every
requirement row carries its rule (`R-##`), its screen and state (`SC-##/<state>`),
and its verification method, in the same row. There is deliberately no second,
duplicated table: a duplicated matrix is a second thing to keep in sync, and the
thing it duplicates is already unambiguous.

### 12.1 Coverage summary

| Area | Requirements | MUST | SHOULD | MAY |
|---|---|---|---|---|
| Garden & plant growth | 25 | 25 | 0 | 0 |
| The tap loop | 9 | 9 | 0 | 0 |
| Habit log & rolling window | 8 | 8 | 0 | 0 |
| The two-player boundary | 13 | 13 | 0 | 0 |
| Access, tokens & the passphrase | 17 | 17 | 0 | 0 |
| Notifications | 7 | 7 | 0 | 0 |
| The daily loop & offline | 9 | 9 | 0 | 0 |
| Settings, export & recovery | 12 | 12 | 0 | 0 |
| Deferred extension points | 4 | 4 | 0 | 0 |
| Error handling & edge states | 17 | 17 | 0 | 0 |
| **Functional total** | **121** | **121** | **0** | **0** |
| Non-functional | 28 | 28 | 0 | 0 |
| **Grand total** | **149** | **149** | **0** | **0** |

**Why there are no SHOULD or MAY requirements.** RFC 2119's SHOULD means "required
unless it violates a hard constraint". Every requirement in this document is either
(a) required for the garden to be correct, safe, or usable, or (b) required for the
product to be auditable against this document. Nothing here is a nice-to-have that a
hard constraint would excuse. The genuinely optional items — a true undo, the
partner's decorations, naming and arranging — are recorded in §11 as additions and
in §10 as answered owner decisions, not as MAY requirements, because a MAY
requirement with no owner and no verification is a placeholder.

### 12.2 Coverage by screen

| Screen | Requirements | Requirement IDs |
|---|---|---|
| SC-01 The garden | 62 | FR-001 – FR-007, FR-009 – FR-011, FR-015 – FR-019, FR-019a, FR-019b, FR-019c, FR-019d, FR-019e, FR-019f, FR-020 – FR-023, FR-025 – FR-028, FR-037, FR-039, FR-040, FR-070, FR-072, FR-090, FR-107, FR-109, FR-110, FR-120 – FR-124, FR-126 – FR-128, NFR-001, NFR-002, NFR-004, NFR-006 – NFR-010, NFR-012 – NFR-014, NFR-018, NFR-023 – NFR-026 |
| SC-02 Habit detail sheet | 14 | FR-002, FR-003, FR-007, FR-019, FR-019e, FR-038 – FR-041, FR-110, FR-114, NFR-007, NFR-010, NFR-023 |
| SC-03 Settings & about | 27 | FR-036, FR-043, FR-044, FR-046 – FR-050, FR-050a, FR-050b, FR-051, FR-053 – FR-055, FR-057 – FR-059, FR-061, FR-064, FR-068 – FR-070, FR-115, FR-116, NFR-007, NFR-023, NFR-025 |
| SC-04 The partner's garden | 31 | FR-001, FR-011, FR-016, FR-052, FR-071, FR-073, FR-075, FR-076, FR-076b, FR-077, FR-080 – FR-083, FR-085 – FR-088, FR-090, FR-093, FR-102, FR-103, FR-108, FR-110 – FR-113, NFR-003, NFR-008, NFR-011, NFR-017 |

The counts double-count deliberately: a requirement that touches two screens is
counted against both, and the authoritative mapping is the `Screen / State` column
in §5. The build script verifies every count in this table against the
requirement tables, so it cannot go stale.

### 12.3 Coverage by rule

Every one of the 30 rules is implemented by at least one requirement. The rules
with the **fewest** requirements are R-09, R-14, R-15, R-16 and R-18 — one or two
each — and that is correct rather than thin. R-09 (a cross is offered and
accepted) and R-14 (winter holds a plant at `bud`) are single behaviours with a
single rule each. R-15 (the season is derived from the real date) is implemented
by one requirement because the derivation is a pure function with no separate
state. R-16 (the bonus unlock rule) and R-18 (the bonus seed's worth) are rules
whose implementation cost is deliberately **zero**: R-16 is an *absence* — no
"unlocks" table exists, because the unlock is derivable — and R-18 is the
absence of a size reduction.

The rules with the **most** are R-19, R-21, R-23, R-27 and R-30 — the projection
boundary, the access model, the daily loop, the failure model, and the durability
path — which is where the specification deliberately spends its detail.

| Rule | Requirements |
|---|---|
| R-01 | FR-002, FR-004, FR-082, NFR-005, NFR-006, NFR-008, NFR-012, NFR-013 |
| R-02 | FR-007, FR-008 |
| R-03 | FR-023, FR-024, FR-027, NFR-004, NFR-018, NFR-026 |
| R-04 | FR-005, FR-006, FR-014, FR-015, NFR-010 |
| R-05 | FR-002, FR-004, FR-018 |
| R-06 | FR-003, FR-014, FR-038 – FR-041, NFR-010 |
| R-07 | FR-001, FR-010, FR-011, FR-013 |
| R-08 | FR-019, FR-019a, FR-087 |
| R-09 | FR-019b |
| R-10 | FR-019, FR-019c |
| R-11 | FR-009, FR-019e |
| R-12 | FR-019c, FR-019d, FR-071, FR-072 |
| R-13 | FR-016, FR-017, NFR-008, NFR-009 |
| R-14 | FR-018 |
| R-15 | FR-088 |
| R-16 | FR-010 |
| R-17 | FR-011, FR-019d |
| R-18 | FR-019f |
| R-19 | FR-012, FR-042, FR-076 – FR-083, FR-085 – FR-088, FR-100 – FR-102, FR-104 – FR-106, FR-110, FR-111, FR-128, NFR-003, NFR-011, NFR-016, NFR-017, NFR-020, NFR-027, NFR-028 |
| R-20 | FR-050, FR-050a, FR-050b, FR-051 – FR-054, FR-075, FR-103, FR-108, FR-116 |
| R-21 | FR-043 – FR-049, FR-055 – FR-059, FR-102, FR-115, NFR-016, NFR-022 |
| R-22 | FR-071, FR-073 – FR-075, FR-076, FR-076b, FR-085, FR-113 |
| R-23 | FR-020 – FR-022, FR-027, FR-028, FR-039, FR-070, FR-110, NFR-001, NFR-002, NFR-006, NFR-007, NFR-009, NFR-014, NFR-015, NFR-023 – NFR-026 |
| R-24 | FR-035 – FR-037, NFR-004 |
| R-25 | FR-069, FR-070, FR-120 – FR-122, NFR-007, NFR-023 |
| R-26 | FR-076a, FR-113, NFR-010 |
| R-27 | FR-025, FR-026, FR-107, FR-109, FR-111, FR-112, FR-114, FR-115, FR-123 – FR-127, NFR-010, NFR-014 |
| R-28 | FR-090, FR-092, FR-093 |
| R-29 | FR-084, FR-090 – FR-092 |
| R-30 | FR-061 – FR-068, NFR-019, NFR-021, NFR-022, NFR-027, NFR-028 |

### 12.4 Gap analysis

| Gap category | Count | Notes |
|---|---|---|
| Requirements with no owning screen | 0 | Every requirement names at least one screen and state, or is explicitly screen-independent and marked `—`. |
| Requirements with no verification method | 0 | Every requirement names one of the four methods. |
| Screens with no requirements | 0 | All four screens own requirements. |
| Rules with no requirements | 0 | All 30 rules are implemented. |
| Screen states with no owning requirement | 0 | Every state in §4.2 appears in a requirement's `Screen / State` cell. |
| Requirements with no rule | 0 | Every requirement cites a rule. |
| Requirements with no RFC 2119 keyword | 0 | Asserted by the build script. |
| Duplicate requirement IDs | 0 | Asserted by the build script. |
| Rules awaiting a decision | 0 | All 30 rules are decided in §3; the sixteen owner questions in §10 were answered between 20 and 22 December 2026. |

---

## Bibliography

All URLs accessed 16 December 2026. This document cites the two research documents
in the same repository rather than restating their sources; where a rule's
reasoning rests on a finding, the finding is referenced by the habit research's
bracketed source number (`S##` in §2) and the full citation is in that document's
§14.

1. **HABIT-RESEARCH.html — Habit research and game design review for a cozy
   garden-and-dog habit tracker.** `research/habit-research/HABIT-RESEARCH.html`.
   Sections cited: §2 (habit formation, self-determination theory, reward timing),
   §3 (why the clicker loop fails), §4 (the six core habits, the six bonus
   habits), §5 (the reward system, cross-pollination, the dog, the figures, the
   seasons), §6 (the seven anti-patterns), §7 (cozy design principles), §8 (the
   two-player feature and R1–R8), §9 (MVP scope and the online-first decision),
   §10 (the daily loop), §11 (the risk register), §12 (the open questions).
2. **STACK-RECOMMENDATION.html — Dogwood Grove tech stack recommendation.**
   `research/stack-research/STACK-RECOMMENDATION.html`. Sections cited: §2
   (requirements C1–C18 and assumptions A1–A10), §3 (the twelve per-layer
   analyses), §4 (the zero-cost verification table), §6 (the final stack), §9 (the
   four constraint walls), §11 (the decisions D1–D13).
3. **WebKit — Web Push for Web Apps on iOS and iPadOS.** Web push on iOS requires
   the web app to be added to the Home Screen, and it does not require the Apple
   Developer Program.
   <https://webkit.org/blog/13879/web-push-for-web-apps-on-ios-and-ipados/>
4. **Cloudflare — D1 limits and pricing.** 5 million rows read/day, 100,000 rows
   written/day, 5 GB storage, 10 databases; "When your account hits the daily read
   and/or write limits, you will not be able to run queries against D1."
   <https://developers.cloudflare.com/d1/platform/limits/>
5. **Cloudflare — Workers limits and pricing.** 100,000 requests/day with Error
   1027; 10 ms CPU per invocation; static assets "free and unlimited"; 5 Cron
   Triggers per account.
   <https://developers.cloudflare.com/workers/platform/limits/> and
   <https://developers.cloudflare.com/workers/platform/pricing/>
6. **MDN — Push API.** "The endpoint URL is a unique capability URL: knowledge of
   the endpoint is all that is necessary to send a message to your application."
   <https://developer.mozilla.org/en-US/docs/Web/API/Push_API>
7. **OWASP — Password Storage Cheat Sheet.** Argon2id as the recommended
   memory-hard option and the salt-per-password requirement.
   <https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html>
8. **RFC 4648 §10 / Crockford's Base32.** The Base32 alphabet, and Crockford's
   omission of I, L, O and U with case-insensitive normalisation.
   <https://www.rfc-editor.org/rfc/rfc4648#section-10>
