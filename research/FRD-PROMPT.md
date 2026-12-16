You are writing the FRD (functional requirements document) for **Dogwood Grove**, a
cozy garden habit tracker. This is the *contract layer* — the document that the
implementation, the UI/UX design and a later audit are all checked against. It is
not a design essay and not a research summary.

---

## 0. Read these first, in this order

1. `~/Documents/projects/dogwood-grove/research/habit-research/HABIT-RESEARCH.html`
   — open it in a browser; it is self-contained HTML. This is the *why*: the
   evidence, the seven anti-patterns the design must not commit, the habit
   set, the reward system, the MVP scope, and the shared-garden requirements.
   Sections you must read closely:
   - **§4** — the five core habits and the seven bonus habits, with targets
   - **§5** — plant families, varieties, cross-pollination, seasons, the dog
     (Lady) and the people who are not there (both deferred out of the MVP,
     with their rules already fixed)
   - **§6** — seven anti-patterns. Several are hard constraints on the FRD.
   - **§7** — cozy design constraints, the palette direction, the audio rules
   - **§8** — the two-player feature, and **§8.3's R1–R8** shared-garden
     requirements. R2 is an architectural constraint.
   - **§9** — MVP scope, the online-first decision and its honest cost, and
     the five measurements that decide whether the MVP worked
   - **§10** — the daily loop
   - **§11** — the risk register
2. `~/Documents/projects/dogwood-grove/research/stack-research/STACK-RECOMMENDATION.html`
   — **the technology is already settled. The FRD is written against it.**
   Read its §2 (requirements snapshot C1–C18 and assumptions A1–A4), §6 (the
   stack), §9 (four constraint conflicts and how each was resolved) and §11
   (decisions D1–D13). Every rule and requirement you write must be
   implementable with that stack, and where a rule has a runtime consequence,
   name it the way the stack document does. **Do not re-open any stack
   decision.** If a rule genuinely cannot be satisfied by the settled stack,
   that is a §9 constraint collision, not a licence to change the stack.
3. `~/Documents/projects/board-game-clock-v2/research/frd/FRD.html` — the house
   style for an FRD. Match its structure, rule format, requirement-table shape
   and traceability approach closely. Also read
   `~/Documents/projects/board-game-clock-v2/research/frd/source/frd-source.md`
   and `build_report.py` to see how the source is authored and guarded.

---

## 1. What the product is

**Dogwood Grove** is a phone-browser habit tracker for one adult, dressed as a
cozy garden. Her partner can open the same garden and see how it looks.

- Completing a habit **seeds a plant** from that habit's plant family. Plants
  grow over days. Two mature plants of the same family can be
  **cross-pollinated** into a collectible hybrid variety.
- There is **no currency, no score, and no streak**. Each habit has a **7-day
  rolling window** instead. Growth is not spendable, so there is nothing to
  optimise — that is the point, not an oversight.
- The garden **never dies**, nothing is ever lost, and there are **no shame
  states**.
- Her partner sees the **garden, never the habits**. The habit-to-family
  mapping never leaves the server (stack D3).
- The partner's view is **fetch-on-load**. His page never updates while it is
  open; the "a plant appeared" moment reaches him as a **push notification**.
  Stack D2 and D13: no realtime transport, ever — not in the MVP, not later.
- The MVP is **online-first** and has **no accounts** — access by possession
  of a link, plus one deliberate relaxation (below).
- The **dog (Lady)** and the **people who are not there** (grandma, grandpa)
  are **not in the MVP**. Their rules are fixed in §5.3 and §5.4 of the
  research doc; the FRD must specify their extension points without building
  them.
- **The partner writes nothing in the MVP** (stack D12, constraint C17).
  There is no decoration endpoint and no viewer write path of any kind. The
  garden contains only what she grows. This is settled — do not write a rule
  granting him a write path, and do not write a screen for one.

### The settled stack, in brief

Cloudflare Workers + D1 + Web Push + PWA, one transport (HTTP request/response,
never a socket), TypeScript strict + React 19 SPA + Vite + Tailwind v4 for
chrome with hand-authored CSS for the sprite canvas, no accounts, a
passphrase-derived owner token and a random viewer token, and a daily export
to CSV + manifest.json in a Git repository.

---

## 2. The output you must produce

```
~/Documents/projects/dogwood-grove/research/frd/FRD.html
```
built from
```
~/Documents/projects/dogwood-grove/research/frd/source/frd-source.md
```
via
```
~/Documents/projects/dogwood-grove/research/frd/build_report.py
```

Follow the sibling project's FRD conventions: Markdown source, a Python build
script that emits a self-contained HTML document, no external assets, no network
requests at build or view time.

### Section structure (match the sibling FRD)

| § | Section | Contents |
|---|---|---|
| 1 | Purpose & scope | What the MVP is; explicit non-goals |
| 2 | Terms & definitions | Every domain term used later, defined once |
| 3 | Product rules & decisions | **The heart of the document.** See §3 below |
| 4 | Page & screen inventory | Every screen, every render state |
| 5 | Functional requirements | `FR-###` rows |
| 6 | Non-functional requirements | `NFR-###` rows |
| 7 | Data model | Entities, fields, types, relationships |
| 8 | Protocol / API | Request and response shapes, error codes |
| 9 | Constraint collisions | Where two constraints fight, and what it costs |
| 10 | Open questions for the product owner | Each with a recommended default |
| 11 | Proposed additions | Out-of-MVP features worth naming |
| 12 | Traceability | Coverage scoreboard; every gap must read zero |

---

## 3. §3 Product rules — the format

This is where the missing mechanics get specified. Group them into areas
(§3.3 Area 1 — Plant growth, §3.4 Area 2 — Seasons, and so on). Each rule
follows the sibling project's format exactly:

```
#### R-01 — <the question, phrased as a question>

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** … | … |
| **B.** … | … |

**Approved: <letter>.**

<The reasoning. Why this option and not the others. What was rejected and
why.>

**Runtime/constraint implication.** <What this requires of the stack: how many
requests, what state, which tables. Reference the stack document's decisions
where they apply — D-numbers for settled decisions, C-numbers for the hard
constraints.>
```

Then a **§3.1 decision-status summary** table (Area | Rules | Decided |
Recommended | Open) and a **§3.2 approved sub-decisions** table (ID | Question |
Chosen | Effect).

### The rules you must write

These are the mechanics the research doc left open. Write each as a rule with
its options considered and an approved answer. Do **not** leave them as open
questions in §3 — decide them, justify them, and put only genuinely-uncertain
items in §10.

**Area: Plant growth**
- What are the growth stages, and what are they called? (The research says
  "sprouts, buds, blooms" and that "as the rolling window fills, the plant
  grows a new stage" — so the stages map to the 7-day rolling window. Define
  the stage names, how many there are, and precisely what advances a plant.)
- What exactly is "mature"? (The cross mechanic requires two mature plants of
  one family. Define maturity as a completion count, a rolling-window value,
  or something else.)
- What happens on the second tap on the same day? (Must be idempotent — R3,
  stack C8: primary key on `(habit_id, day)`.)
- What happens to a plant when a day is missed? (Must not die — §6.3.)
- Does the rolling window advance growth continuously, or in discrete stages?

**Area: Variety selection**
- How is a variety chosen when a habit is repeated? (The research lists
  "Purple, white, pink" for foxglove but never says how the pick is made.)
- Is it random, sequential, or conditional?
- If random, does that break the anti-patterns in §6? (Check §6.2 — no
  variable-ratio rewards, no rarity tiers. A random *colour* is not a random
  *reward*, but you must reason about the difference explicitly and say so.)
- Can a variety repeat? Is there a guaranteed-unseen rule?

**Area: Cross-pollination**
- Is a cross automatic once two mature plants of one family exist, or offered
  and accepted? Who initiates it?
- What does a cross produce exactly? (The research says "a hybrid variety with
  a new colour", deterministic from the parent pair. Define the rule.)
- Does it consume the parent plants?
- How many crosses are possible? (The research claims "finitely many crosses,
  so the game has a natural end" — check that claim against whatever rule you
  write, and correct it in §9 if it does not hold.)
- What triggers the partner's notification? (Stack D7: Web Push, partner only,
  and a push failure must never fail a check-in write.)

**Area: Seasons**
- What does each season actually change? (Research §5.5: all five core habits
  are available from day one; seasons change which plant families are in
  flower and which bonus plots are open. Define "in flower" mechanically.)
- What does winter's "growth slows" mean numerically?
- When does a season start and end, and how does that interact with the
  in-game date?
- Is the season derived from the real date, or from play? (The research does
  not say, and it matters.)

**Area: Bonus plots**
- The unlock condition is "completed at least once" (research §4.4). Confirm
  it and specify what the plot contains.
- Do bonus plots ever affect core habits? (They must not.)
- Is the bonus plot's seed worth fewer than a core seed, and if so, how much?

**Area: The two-player boundary**
- Exactly which fields does the partner's client receive? (R2 / stack D3: a
  projection of the garden, never the habit log; two serialisers, two tables,
  two endpoints.)
- How is the viewer link generated, rotated, and revoked? (Stack C4: a random
  128-bit value, Crockford Base32 encoded, 26 characters — he receives it in a
  link and never types it.)
- What does the owner passphrase do, and what must the app refuse? (Stack D4:
  Argon2id or high-iteration PBKDF2, derived on her device; the passphrase
  never leaves the device and the server holds only a hash; the access row
  records the KDF and salt so a parameter change is a migration. The app must
  refuse a weak passphrase — a weak passphrase is a lost garden — and must
  say plainly that the passphrase is the only way back in.)
- What does the notification contain, and what may it reveal? (It must not
  reveal habits. Stack D7.)

**Area: The daily loop**
- What is the exact sequence and state of a day's interaction?
- What is the "evening wind-down" state, and what does it show?
- Which day does a tap belong to across midnight? (The check-in key is
  `(habit_id, day)` — define `day` and its timezone.)
- How are reminders scheduled, and what do they say? (Research §10: gentle,
  never "you are behind". Stack D7 — and note the iOS Home Screen constraint.)
- What does the tap do with no connection? (Stack D5: it fails visibly and
  records nothing; the optimistic write rolls back. The research calls this
  the honest cost.)

**Area: Deferred features**
- What are the extension points for the dog (Lady) and for the people? State
  their rules as constraints on a future implementation without building them.
  (Research §5.3 and §5.4: the dog has no losable state; the people are
  present-not-absent, not a reward for performance, not a mechanic.)
- Note that the `decorations` table is specified in the stack schema but
  unwritten (stack D12 / C17) — so the FRD should describe the partner's
  deferred write path as a schema-level extension point, not a screen.

Also consider whether you need rules for: the garden's plot and layout model,
the plant state model, export and recovery (R6 / stack D6), the access and
token lifecycle, and error handling.

---

## 4. §5–§6 Requirements

**Functional requirements** — `FR-###`, one row each:

| ID | Statement (SHALL/MUST/SHOULD/MAY) | Priority | Rule | Screen & state | Verification method |
|---|---|---|---|---|---|

The statement must be testable and must not contain the word "intuitively",
"clearly", "easily", "user-friendly", or "appropriately". Every row needs a
rule it implements, a screen and state it belongs to, and a verification
method.

**Non-functional requirements** — `NFR-###`, same shape, plus a measured
bound:

| ID | Statement | Priority | Bound | Verification method | Environment | Screen & state | Rules |
|---|---|---|---|---|---|---|---|

The sibling's NFRs are specific and measurable — "the difference between the
remaining time displayed on any two connected clients to within 500 ms,
measured simultaneously". Write yours the same way. Candidates worth
specifying: the tap-to-animation latency (research §10 requires ~2 seconds,
and stack C9 requires the animation not to wait for the server), the garden
page load time, the habit log's write latency, the built asset bundle size,
the tap-target size floor, the contrast floor for text on the garden, and
the maximum page weight.

**Verification methods** — use the sibling's four, and only these:

| Method | Meaning |
|---|---|
| `unit test` | A Vitest unit test asserting the named behaviour. |
| `integration test` | A Vitest test exercising the real Durable Object / D1 with real storage. |
| `deterministic check` | A scripted assertion over the built artefact — a grep gate, a bundle-size check, a schema parse, a static assertion. |
| `manual inspection` | A human check against a stated criterion. Only where the requirement is inherently visual or subjective, and the criterion is precise enough to fail. |

---

## 5. §4 Screens and states

Every screen gets a `SC-##` id, a route or trigger, a purpose, and the
requirements it owns. Every screen gets its **render states** listed
individually — the sibling FRD lists 41 states across 7 screens, and the build
fails if a state is not owned by a requirement.

Keep the MVP's screen count honest and small. Likely candidates: **the
garden** (the main screen — with its states: empty, loading, populated,
error, no-connection), a **habit detail sheet**, a **settings / about sheet**
(which is also where the passphrase and export live), and the **partner's
garden view** (read-only, fetch-on-load). Ask whether each is really needed
for the MVP and exclude anything that is not. The partner has no screens of
his own beyond his garden.

---

## 6. §7–§8 Data model and protocol

**§7 Data model** — every entity, every field, its type, whether it is
nullable, and which side can write it. The stack has already specified the
schema in §3.8; use it as the starting point rather than inventing your own.
It is six tables:

- `checkins` — `habit_id` TEXT, `day` TEXT (`'YYYY-MM-DD'`), `created_at`
  INTEGER, **PRIMARY KEY (`habit_id`, `day`)** — this primary key *is* the
  idempotency guarantee (C8 / R3). Note that `day` is a plain date string:
  you must decide its timezone in the rules (§3, daily-loop area).
- `plants` — `id` INTEGER PK autoincrement, `plot_id`, `family`
  (`'foxglove' | 'sunflower' | …`), `variety` (`'purple' | 'giant' | …`),
  `planted_on`, `matured_on` (nullable — this is where maturity lives),
  `is_cross`, and more you will need.
- `habit_family` — the server-side habit-to-family mapping. **It never leaves
  the server** (D3).
- `decorations` — specified but **unwritten** in the MVP (D12). Present for
  the schema's sake; no write path exists.
- `access` — the owner and viewer tokens, both stored hashed, with the KDF
  and salt recorded so a parameter change is a migration (D4).
- `push_subscriptions` — the partner's push endpoints (D7).

State explicitly which tables belong to the habit log and which belong to the
garden projection, and how they are kept separate (R2 / D3 — enforced by
authorisation, schema and type). Include the export format (R6 / D6: CSV +
`manifest.json` in a Git repository, daily, on a schedule).

**§8 Protocol** — every request and response shape, every status code, every
error the client can receive and what it should show. The stack settled the
transport: one Worker serving static assets plus `/api/*`, plain HTTP, no
websocket, no polling, no SSE. Use its decisions.

---

## 7. The build script is a guard, not a formatter

The sibling's `build_report.py` fails loudly on malformed source. **Copy that
discipline.** At minimum, the build must fail on:

- a missing or mis-titled section
- a duplicate requirement id
- a requirement with no priority, no screen/state, no verification method, or
  no cited rule
- a requirement citing a rule that does not exist
- a rule with no implementing requirement
- a screen or screen state that no requirement owns
- a coverage table whose counts disagree with the requirement tables
- any gap in the coverage scoreboard that is not zero
- a citation used but never defined, or a bibliography entry never cited
- a placeholder left in the source (TODO, TBD, "implement appropriately")
- the output referencing an external resource

**A build that produces a plausible-looking but wrong document is worse than a
build that fails.**

---

## 8. Scope discipline — this matters

- **Decide the mechanics.** The research doc deliberately left the growth
  state machine, the variety rule, the cross rule, the season effects and the
  bonus unlocks open. Closing them is the point of this document. Do not
  write them as open questions in §3 — write them as decided rules with their
  options and consequences. Put only genuinely-uncertain items in §10, each
  with a recommended default.
- **Do not redesign the product.** The habit set, the targets, the rolling
  window, the no-shame constraint, the "he sees the garden, not the habits"
  rule, the partner-writes-nothing decision and the whole stack are settled.
  If a rule genuinely forces a change to one of them, put it in
  **§9 Constraint collisions** and name the cost. Do not decide it silently.
- **Do not specify visuals.** Colour values, sprite dimensions, easing curves
  and layout belong to the UI/UX design document that comes next. The FRD
  specifies *behaviour* and the *constraints* the design must satisfy (the tap
  target floor, the contrast floor, the stage names the sprites must depict,
  the plot set). The stack's D11 records that the canvas implementation is
  provisional and belongs to that pass.
- **The MVP is the scope.** The dog, the people, decorations, offline
  support and live updating are out. Specify their extension points and their
  rules; do not build them.

---

## 9. When you finish

Run the build until it passes. Then report back with:

1. A one-screen summary of the rules you wrote, grouped by area.
2. The **three rules you are least sure about**, and what would settle them.
3. Any **constraint collision** (§9) that needs a product decision from the
   owner — do not decide these yourself.
4. The screen inventory and its total state count.
5. The requirement counts by area, and confirmation that the coverage
   scoreboard has no gaps.

Commit the source, the build script and the built HTML together, with a
commit message that states what was decided and why.
