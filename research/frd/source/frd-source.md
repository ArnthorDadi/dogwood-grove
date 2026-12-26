# Dogwood Grove — Functional Requirements Document

| | |
|---|---|
| **Document** | Functional Requirements Document — MVP |
| **Scope** | MVP only |
| **Status** | Approved rules, pending implementation |
| **Prepared** | 16 December 2026; revised 24 December 2026, when the economy loop replaced the garden-only loop (§10 Q17) |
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
garden game. She installs it to her home screen. Her partner's figure sits on the
porch of the garden. She taps him and tells him what she did today: twelve habits,
**one tap each**. Every habit she tells him fills her watering can with **one liter**
and earns **five coins**.

Water grows plants, one liter per plant per day. Coins buy seeds, open plots, pay for
crafting and paint the roofs. A plant in bloom gives **hearts**, and she can gather it:
the flower goes in her bag, and **two flowers of different kinds craft a seed the shop
never sells**. Hearts buy **favours** from her partner, the real one: when she picks a
favour his phone gets one line about it. Goals mark what she has found, he asks for
bouquets, and the game has no last page.

There is **no score, no streak and no deadline**. Water, coins and hearts never expire,
a missed day costs nothing, and nothing she has grown is ever taken away. The garden
**never dies**, and **no screen says she failed**. Nothing is random, and nothing can be
bought with real money.

Her partner can open the same garden through a capability link and see how it looks.
He sees **the garden, never the habits**: the habit log, the coins, the water and the
hearts never leave her side, and his page is fetch-on-load, so it never updates while it
is open. A first bloom, a bouquet and a favour reach him as a **Web Push notification**
instead.

This loop replaced the garden-only loop on 24 December 2026 (§10 Q17). It was tried first
as a throwaway prototype, `docs/economy-prototype/`, whose rules module is the source of
every number in this document.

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
| Score, points, streak counters, leaderboards, real-money purchases, advertisements | Habit research §6.2, §6.4, §6.6. The game's own water, coins and hearts are in scope (R-31); nothing here is bought with money. |
| Rarity tiers, loot boxes, random rewards, "critical harvests" | Habit research §6.2. |
| Any shame state — a dead plant, a sad dog, "you failed", "you are behind" | Habit research §6.3, §6.5. |
| Naming plants, or placing anything freely in the yard | Plots have fixed positions (R-07). |
| Habit editing, habit targets, rest days, habit re-planning | Habit research Q5, Q7. The twelve habits are fixed. |
| Per-habit statistics of any kind | Habit research §6.4. Her app shows which habits she told him today and nothing older (R-06). |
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
| **Garden** | The single shared world: up to twelve plots, the plants in them, the two roofs and his table. Backed by the `plants` and `yard` tables. The garden is a **consequence** of her behaviour, never a report of it. |
| **Plot** | A numbered position in the garden, `plot.01` to `plot.12`. Plots open one at a time, in order, for coins (R-16). An open plot stays open forever. It is empty or holds one plant. |
| **Habit** | A tracked behaviour. Twelve of them, all equal: Read, Exercise, Hydrate, Cook, House task, Paint, Tidy up, Cook something new, Call a friend, Music practice, Stretch, Journal. A habit is identified by a stable id such as `core.read`; the prefix is part of the name and carries no meaning (R-06). |
| **Check-in** | One recorded completion of one habit on one day: she told him. The unit of truth of the habit log. |
| **Day** | The calendar date a check-in belongs to, as `YYYY-MM-DD`, in the **owner's configured timezone** (R-24). The pair `(habit_id, day)` is the check-in's primary key and is the idempotency guarantee (C8 / R-03). |
| **Water** | The first currency, counted in liters. One liter per check-in (R-06). A plant takes one liter a day (R-05). |
| **Coins** | The second currency. Five per check-in (R-06). Coins buy seeds, plots and paint, and pay for crafting (R-31). |
| **Hearts** | The third currency. Hearts come from blooms, goals and bouquets, never from a check-in (R-18). Hearts buy favours (R-33). |
| **Purse** | Her water, coins and hearts, and the rest of the owner-only game state. Backed by the `purse` table. Never sent to the partner. |
| **Plant kind** | One of the 33 plants in the game: 21 shop plants and 12 crafted plants. A kind has an id such as `foxglove-purple` or `lantern-bell`, a name, and the liters it needs (R-05). |
| **Plant family** | The group a shop plant belongs to: `marigold`, `bluebell`, `foxglove`, `perennial`, `tomato`, `iris` or `sunflower`, three kinds each (R-08). A crafted plant is a family of its own. |
| **Crafted plant** | One of the twelve kinds made by crafting. The shop never sells its seed (R-10). |
| **Seed** | What she plants. Bought in the shop, made by crafting, or given by him. Seeds wait in the bag. |
| **Flower** | A gathered plant, waiting in the bag for crafting or for his bouquet (R-17). |
| **Bag** | Her seeds, her flowers and her picked favours. Backed by the `stock` and `favours` tables. |
| **Growth stage** | One of the four named states a plant passes through: `seedling`, `sprout`, `bud`, `bloom`. A stage is a function of the liters the plant has had, not of elapsed time (R-01). |
| **In bloom** | A plant that has had every liter it needs. The day is recorded once in `plants.bloomed_on` and never cleared (R-02). |
| **Gather** | Taking a plant in bloom out of its plot. The plot is free again and the flower is in the bag. The plant's row is kept (R-17). |
| **Craft** | Turning two flowers of different families, and some coins, into one seed of a crafted plant (R-09 to R-12). |
| **Recipe** | The pair of families that makes one crafted plant. Twelve recipes, each found the first time it is crafted (R-10). |
| **Collection** | Every plant kind that has bloomed in the garden at least once. It grows; it never resets (R-02). |
| **Season** | One of `spring`, `summer`, `autumn`, `winter`, 28 days each, counted from the garden's first day (R-15). A season changes how the yard looks and nothing else (R-13). |
| **Goal** | One of sixteen discoveries, each paying hearts once. A goal has no deadline and cannot be lost (R-32). |
| **Favour** | Something her partner does for her, bought with hearts. The favours and their prices are private data, not part of this repository (R-33). |
| **Ticket** | One picked favour, waiting in her bag until it has happened. It never runs out (R-33). |
| **Bouquet** | Three flowers he asks for. Giving them pays hearts and puts them on his table; then he asks for three more (R-34). |
| **Guide** | His short lines during her first days, each read from the state of the garden. Nothing is locked while he guides (R-36). |
| **Tuning** | The one shared module that holds every price, reward and amount (R-31). |
| **Owner** | The single adult who records habits. Holds the **owner token**, derived on her device from her passphrase. One garden, one owner (C4 / D4). |
| **Partner** | The second person. Holds the **viewer token** and reads the garden projection. He writes nothing to the garden in the MVP (D12 / C17). The one thing he may save is his own phone's notification sign-up (§10 Q14). In the garden he is also a drawn figure she talks to; that figure is part of her app and is not him (R-28). |
| **Owner token** | A secret derived on the owner's device from her passphrase with a memory-hard KDF. Sent to the server; stored there only as a SHA-256 hash. Grants everything: record habits, play the game, read her state, manage access. |
| **Viewer token** | A random 128-bit value, Crockford Base32 encoded to 26 characters, generated with `crypto.getRandomValues()`. Held in the partner's `localStorage`, with a copy in the owner's (R-20). Grants `GET /api/garden`, and turning notifications on or off for the partner's own phone (§10 Q14). Nothing else. |
| **Access row** | One row in the `access` table: a token hash, a role (`owner` or `viewer`), the KDF and salt used to derive it (owner only), and a `revoked_at` (R-20, R-21). |
| **Garden projection** | The serialised view of the garden: the open plots, the plants in them, the season, the roof colours, the bouquet on his table and the collection. It contains **no habit, no check-in, no date of completion, no liters, no coins and no hearts**. The partner receives only this (R-19 / D3). |
| **Owner state** | Everything her own app needs: today's check-ins, the purse, the bag, the plots with their liters, the recipes and goals found, his wish. Reachable with the owner token only (R-19). |
| **Projection separation** | The property that the garden cannot be used to reconstruct the habit log, enforced three times over: authorisation, schema, and type (R-19 / D3 / C7). |
| **Optimistic write** | The client's local application of an action's effects — sound, animation, the new state — performed **synchronously, without waiting for the server**, and rolled back visibly if the write fails (R-23 / C9). |
| **Pending write** | An action the client has applied optimistically but the server has not yet confirmed. |
| **Rollback** | The client's removal of an optimistic transition when its write fails. The failure is surfaced in a non-shaming way; nothing is recorded (R-27 / D5). |
| **Offline** | The client has no usable connection to the server. The shell still opens from the service-worker cache; nothing can be recorded or bought (R-27 / D5). |
| **Day boundary** | The instant at which the owner's configured timezone rolls over to the next date, and the check-in key changes (R-24). |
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
| 1. Plants & watering | R-01 – R-07 | 7 | 0 | 0 |
| 2. Seeds & the shop | R-08 | 1 | 0 | 0 |
| 3. Crafting | R-09 – R-12 | 4 | 0 | 0 |
| 4. Seasons | R-13 – R-15 | 3 | 0 | 0 |
| 5. Plots, gathering & hearts | R-16 – R-18 | 3 | 0 | 0 |
| 6. The two-player boundary | R-19 – R-23 | 5 | 0 | 0 |
| 7. The daily loop | R-24 – R-27 | 4 | 0 | 0 |
| 8. Deferred features & extension points | R-28 – R-30 | 3 | 0 | 0 |
| 9. The economy | R-31 – R-37 | 7 | 0 | 0 |
| **Total** | **37 rules** | **37** | **0** | **0** |

Areas 1 to 5, R-23, R-25 and area 9 were rewritten on 24 December 2026, when the economy
loop replaced the garden-only loop (§10 Q17). The rule numbers were kept, so a rule cited
by an older ticket still names the same subject.

### 3.2 Approved sub-decisions

| ID | Question | Chosen | Effect |
|---|---|---|---|
| OQ-A | What are the four growth stages called? | **seedling, sprout, bud, bloom** | The names the sprite set must depict, in order. |
| OQ-B | What makes a plant grow? | **Water she pours, one liter a day at most** | A missed day changes nothing: the plant waits for the next liter. |
| OQ-C | Where does each stage begin? | **Planted / first liter / half its liters / all its liters** | Four stages, one rule for plants that need 2 liters and plants that need 10. |
| OQ-D | Is a repeated check-in request a no-op? | **Yes, idempotent** | Enforced by the composite primary key (C8), not by application logic. |
| OQ-E | In what order do seeds reach the shop? | **A fixed order per family; the next one opens when the one before has bloomed** | Deterministic, non-random, and every plant can be reached. No rarity, no gambling. |
| OQ-F | Can a mis-tap be taken back? | **Yes: tap the habit again, the same day, while its liter and coins are unspent** | One tap, no separate undo control, and nothing spent can be unspent. |
| OQ-G | Is a craft automatic or chosen? | **Chosen: she picks two flowers, or taps a recipe she knows** | Crafting uses up flowers, so it never happens without her. |
| OQ-H | Does a craft use up its flowers? | **Yes, both** | It is what gives a gathered flower a use and makes the game last. The kinds stay in the collection. |
| OQ-I | How many recipes are there? | **Twelve, one per pair of families that mix** | A set she can finish, with a price that rises as she finds them. |
| OQ-J | Is the season derived from the real date or from play? | **The real date**, via the owner's timezone | No "time passes" mechanic to speed up or fall behind on. |
| OQ-K | Which flowers do not mix? | **Border flowers and crafted flowers** | Crafting a crafted plant would make the set endless. |
| OQ-L | Do the twelve habits pay differently? | **No: every habit pays 1 liter and 5 coins** | No habit is the best-paying one, so there is nothing to optimise. |
| OQ-M | Does the viewer token ever appear in the owner's own client? | **M2 — yes, as a copy of the link** (§10 Q16) | She needs it to send the link again. Her device already holds the owner token, which can do far more. |
| OQ-N | What does the partner's notification say? | **N1 — a plant name, a bouquet, or a favour's own line; never a habit** | The notification must not reconstruct the habit log (D3 / D7). |
| OQ-O | Which timezone defines a `day`? | **O1 — the owner's configured timezone**, defaulting to the device timezone at setup | A `day` string must mean one and only one calendar date. |
| OQ-P | What does the owner see on a failed write? | **P1 — a visible, non-shaming message and the action is rolled back** | A tap which looks recorded but is not is worse than a visible failure. |
| OQ-Q | Is the dog allowed to have losable state? | **Q1 — no; it is not in the MVP and its extension point has no losable state** | Fixed by habit research §5.3. |
| OQ-R | Are the figures who are not there rewarded for performance? | **R1 — no; they arrive on a narrative schedule** | Fixed by habit research §5.4. |

### 3.3 Area 1 — Plants & watering

#### R-01 — What are the growth stages, and what are they called?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Two stages — planted and in bloom | Too coarse. A sunflower takes eight days of watering; six of them would look the same. |
| **B.** One stage per liter | Plants need between 2 and 9 liters, so each would need its own number of drawings. |
| **C.** Four stages — seedling, sprout, bud, bloom — placed by the share of its liters a plant has had | One sprite sheet shape for all 33 plants, and every plant shows a change on its first liter. |

**Approved: C.** The stages are **`seedling`, `sprout`, `bud`, `bloom`** (sub-decision OQ-A).
A plant is a `seedling` when planted, a `sprout` from its first liter, a `bud` from half
its liters, and in `bloom` when it has had them all (sub-decision OQ-C).

**Reasoning.** The stages are the contract with the sprite set: four frames per plant, in
this order. Placing them by share keeps the first liter visible on every plant, which is
the moment she learns that watering works, and keeps `bud` as the stage just before the
reward.

**Runtime/constraint implication.** A pure function of two integers, the plant's liters and
the liters its kind needs. It lives in **one shared module** imported by the client and
the Worker, so the optimistic picture and the server's answer cannot differ. The stage is
never stored. Implementation cost: **easy**.

---

#### R-02 — What exactly is "in bloom"?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** A plant is in bloom once it has had every liter it needs, and stays so | One fact, set once. The reward, the collection and the gather action all hang on it. |
| **B.** A bloom fades after some days unless gathered | A timer on the reward. She would have to come back in time, which is a deadline. |
| **C.** A bloom must be confirmed with a tap | A second step that adds nothing: the last liter is already her tap. |

**Approved: A.** A plant is **in bloom** when its liters reach the number its kind needs.
The garden's date is written once to `plants.bloomed_on` and is never cleared. The plant
then stays in bloom, in its plot, for as long as she leaves it there. Its kind joins the
**collection**, which only grows.

**Reasoning.** Option B is the decay this product refuses. A plant in bloom that waits
for her is the opposite of a chore: she can leave a full yard standing for a month.

**Runtime/constraint implication.** One nullable column, written by the same statement that
adds the last liter. The collection is `SELECT DISTINCT kind FROM plants WHERE bloomed_on
IS NOT NULL`, an index read. Implementation cost: **easy**.

---

#### R-03 — What happens on the second tap on the same habit on the same day?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Nothing: a habit told today stays told | A mis-tap pays a liter and five coins she did not earn, and she cannot put it right. |
| **B.** A separate undo button, shown for a few seconds | A timed control. It is gone by the time she notices the slip. |
| **C.** Tapping the habit again takes it back, the same day, while its liter and coins are unspent | One control, no timer. What is already spent stays spent, so undo can never make a balance negative. |

**Approved: C.** A habit can be told **once a day**. Tapping a told habit again, on the same
day, **takes it back**: the check-in is removed and one liter and five coins leave the
purse (sub-decision OQ-F). If the purse holds less than that, the habit stays told and a
plain line says why. Yesterday's habits cannot be changed. A repeated *request* for a
check-in that exists is still a no-op (sub-decision OQ-D).

**Reasoning.** The earlier rule refused undo because a tap planted something that could
not be taken back. Now a tap only fills the purse, so taking it back is one subtraction.
The limit matters: without it she could tell twelve habits, spend the water, and untell
them.

**Runtime/constraint implication.** `checkins` keeps `PRIMARY KEY (habit_id, day)` (C8).
Telling is `INSERT OR IGNORE` plus a purse update that acts only when a row was added.
Untelling is a `DELETE` that acts only when the purse can pay, in the same transaction.
Neither reads before it writes. Implementation cost: **easy**.

---

#### R-04 — What happens when a day is missed?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Plants dry out and lose liters | Decay. The garden becomes a debt she services. |
| **B.** Unused water or coins expire | A deadline on every reward. |
| **C.** Nothing at all | A week away costs a week of growth she did not start, and nothing she had. |

**Approved: C.** A missed day, or a missed month, changes **nothing**. No plant loses a
liter or a stage. No liter, coin, heart, seed, flower or ticket expires. No plant is
removed. No message mentions the days she was away.

**Reasoning.** This is the rule the product is built on, and the economy does not change
it. The prototype was checked for it: seven days with nothing done leave every number
where it was.

**Runtime/constraint implication.** There is no scheduled job that touches the garden, and
no code path that lowers `plants.water` or a purse balance except a purchase or an untell.
A grep gate looks for decay words. Implementation cost: **none** — it is an absence.

---

#### R-05 — What makes a plant grow?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Each habit grows its own plant | The earlier rule. It tied twelve habits to twelve plots and left her nothing to decide. |
| **B.** Water, as much as she likes at once | A full can finishes a plant in one sitting. Extra plots have no use, and a busy day buys nothing lasting. |
| **C.** Water, **one liter per plant per day** | A plant takes as many days as it needs liters. More plots let her use more water, and spare water carries over to a slow day. |

**Approved: C.** A plant grows by **one liter** when she waters it, and takes **at most one
liter a day** (sub-decision OQ-B). The liters a kind needs are fixed: marigolds 2;
bluebells, foxgloves and border flowers 4; tomatoes and irises 6; sunflowers 8; a crafted
plant the rounded mean of its two parents plus 2. Any water goes on any plant. "Water
all" pours one liter on every plant that can take one, nearest to blooming first when the
can is short.

**Reasoning.** The limit is what turns water into a week of small decisions instead of one
tap. It also makes a slow day painless: yesterday's spare liters do today's watering.

**Runtime/constraint implication.** `plants.water` and `plants.watered_on`. The write is one
statement that acts only when the purse has a liter, the plant is not in bloom and
`watered_on` is not today, so two taps racing pour once. Implementation cost: **easy**.

---

#### R-06 — What does a habit earn, and what does she see of her history?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Hearts per habit | Pays her directly for reading or calling a friend, which the habit research warns against (§6.7). |
| **B.** Different pay for different habits | Creates a best-paying habit, and with it a reason to do the wrong one. |
| **C.** Every habit pays **1 liter and 5 coins**; hearts only from what grows | One step between the habit and the reward she cares about. Nothing to optimise between habits. |

**Approved: C.** Each of the twelve habits, told once on a day, pays **one liter and five
coins** (sub-decision OQ-L). Hearts never come from a habit (R-18). The app shows **which
habits she has told today** and nothing older: no rolling window, no count per habit, no
calendar of marks, no total.

**Reasoning.** The earlier "5 of the last 7" was the product's one progress number. The
owner chose on 24 December 2026 to drop it (§10 Q20): the garden itself now shows how
things are going, and a per-habit number beside a currency would read as a score.

**Runtime/constraint implication.** The owner state carries today's check-ins only. The full
log stays in `checkins` for the export and the trial review. Implementation cost: **easy**.

---

#### R-07 — What is the plot and layout model?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Twelve plots, one per habit, all present | The earlier model. A plot named a habit, which the partner's page must never do. |
| **B.** Free placement on a grid | A placement model and a second kind of write, for a yard that is drawn by hand. |
| **C.** Twelve numbered plots at fixed positions, opened in order | The scene is drawn once. A plot id says nothing about a habit. |

**Approved: C.** The garden has **twelve plots**, `plot.01` to `plot.12`, each at a fixed
position in the yard. A new garden has **none open**. Plots open one at a time, in
number order, for coins (R-16). An open plot is empty or holds **one plant of any kind**;
she chooses what to plant where. A plot never closes.

**Reasoning.** Fixed positions keep the hand-drawn yard and the vertical scroll (§10 Q10).
Opening in order means "how many plots are open" is one integer.

**Runtime/constraint implication.** The plot set is a constant in the shared definitions
module. `yard.plots_open` is the integer. The plant in a plot is the `plants` row with
that `plot_id` and no `gathered_on`; a partial unique index allows one. Implementation
cost: **easy**.

---

### 3.4 Area 2 — Seeds & the shop

#### R-08 — Which seeds does the shop sell, and in what order?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Everything from day one | Twenty-one rows on her first visit, and nothing to look forward to. |
| **B.** A random selection each day | A variable reward, and a reason to check back that has nothing to do with her habits. |
| **C.** One seed per family at first; a family's next seed opens when the one before has bloomed | Seven rows to start. Every bloom of a new kind puts something new in the shop. |

**Approved: C.** The shop sells the **21 shop plants**: seven families, three kinds each, in
a fixed order (sub-decision OQ-E).

| Family | Liters | Price | Kinds, in order |
|---|---|---|---|
| Marigold | 2 | 6 | French, African, Signet |
| Bluebell | 4 | 15 | English, Spanish, Woodland |
| Foxglove | 4 | 15 | Purple, White, Pink |
| Border flower | 4 | 15 | Lavender, Wild foxglove, Cosmos |
| Tomato | 6 | 20 | Beefsteak, Cherry, Brandywine |
| Iris | 6 | 20 | Violet, Yellow, White |
| Sunflower | 8 | 25 | Giant, Dwarf, Chocolate |

A family's first kind is on sale from the start. Its second opens once the first has
bloomed, and its third once the second has. A seed on sale stays on sale and can be bought
any number of times. Crafted seeds are never sold. Nothing in the shop is random, timed or
limited.

**Reasoning.** The marigold costs less than the ten coins its two liters come with, so the
cheapest plant always leaves something over. The prototype's first price of ten left a
player who stuck to marigolds with nothing new for seven weeks.

**Runtime/constraint implication.** What is on sale is computed from the collection (R-02);
there is no shop table. A purchase is one statement that takes the coins only if the purse
holds them and the kind is on sale. Implementation cost: **easy**.

---

### 3.5 Area 3 — Crafting

#### R-09 — How is a craft started?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Automatically, when two flowers that mix are in the bag | It would use up flowers she was saving. |
| **B.** She picks two flowers in the craft sheet; a recipe she knows picks its own when tapped | Nothing is used without her. A known recipe is two taps. |
| **C.** She drags plants together in the yard | A gesture with no keyboard equivalent, on plants that are not gathered yet. |

**Approved: B.** In the craft sheet she picks **two gathered flowers** (sub-decision OQ-G).
The sheet says what they make, or "something new" for a recipe not yet found, and the
price, before she confirms with **Craft**. A flower that does not mix with the first is
shown as such. Tapping a recipe she has found picks its two flowers for her. A recipe
**never picks her only flower of a kind he has asked for** (R-34); picked by hand, the
sheet says the flower is from his bouquet.

**Reasoning.** Crafting is the one action that destroys something, so it is the one action
with a confirm step. The bouquet guard came out of testing: a tapped recipe had been using
up a finished bouquet without a word.

**Runtime/constraint implication.** Picking is client state only. One request carries the two
kinds; the server checks everything again (R-11). Implementation cost: **moderate** (the
sheet has the most states in the app).

---

#### R-10 — What does a craft produce?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** A random plant from a pool | A gamble. |
| **B.** One seed, fixed by the pair of families, whatever the colours | Twelve recipes she can learn and repeat. |
| **C.** One seed per pair of kinds | 189 pairs. Far more art than the game needs. |

**Approved: B.** Two flowers of **different families** make **one seed** of the crafted plant
for that pair. The colours do not matter.

| Crafted plant | Made from |
|---|---|
| Lantern bell | marigold + bluebell |
| Ember spire | marigold + foxglove |
| Honey pumpkin | marigold + tomato |
| Sunset fan | marigold + iris |
| Moonflower | sunflower + bluebell |
| Pinwheel | sunflower + foxglove |
| Berry tree | sunflower + tomato |
| Peacock bloom | sunflower + iris |
| Weeping wisteria | bluebell + foxglove |
| Bubble cactus | bluebell + tomato |
| Butterfly orchid | foxglove + iris |
| Heart vine | tomato + iris |

Two flowers of one family, and the three pairs not in the table, make nothing: she keeps
both flowers and the coins.

**Reasoning.** His first two gifts lead to the first recipe: the coins buy a marigold and
the seed he saves for her is a bluebell (R-36).

**Runtime/constraint implication.** The recipe table is a constant in the shared definitions
module. The result is a lookup on the sorted pair of families. Implementation cost:
**easy**.

---

#### R-11 — Does a craft use up the flowers?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** No: flowers are kept | Every recipe is found in an afternoon, and gathered flowers pile up with no use. |
| **B.** Yes: both flowers and the coins | Each crafted seed costs two grown plants. The loop of grow, gather and craft keeps turning. |

**Approved: B.** A craft **uses up both flowers and its coins** and adds one seed to the bag
(sub-decision OQ-H). Nothing else changes. The kinds she used stay in the collection, and
the plants' rows stay in `plants`.

**Reasoning.** This reverses the earlier rule that a cross kept both parents. The owner
asked for it while the prototype was built, to make the game last: in a simulated year at
three habits a day, everything is found in about three months.

**Runtime/constraint implication.** One transaction: take two flowers from `stock` only if
both are there, take the coins only if the purse holds them, add the seed, record the
recipe in `found`. Each statement is conditional, so a failed step changes nothing.
Implementation cost: **easy**.

---

#### R-12 — How many recipes are there, and what does crafting cost?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** A flat price | Either too dear on day five or free by day fifty. |
| **B.** A price that rises with each recipe found, and a low price for a recipe she knows | Finding something new stays a small event. Making more of a known plant stays cheap. |

**Approved: B.** There are **twelve recipes** (sub-decision OQ-I). A recipe she has not found
costs **10 coins plus 10 for each recipe already found, 60 at most**. A recipe she has
found costs **10**. A crafted plant needs the rounded mean of its parents' liters plus 2,
pays hearts like any plant (R-18), and pays **3 more hearts the first time its kind
blooms**. **Border flowers and crafted flowers do not mix** (sub-decision OQ-K), so the set
cannot grow without end.

**Reasoning.** The prices were tuned in simulation over a year at one to twelve habits a
day. At three habits a day everything is found in about twelve weeks.

**Runtime/constraint implication.** The price is a function of the number of rows in `found`
of kind `recipe`. Implementation cost: **easy**.

---

### 3.6 Area 4 — Seasons

#### R-13 — What does each season actually change?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Which plants can grow or bloom | A plant bought in the wrong month is stuck. A rule to look up before every purchase. |
| **B.** How the yard looks, and one goal | The year is felt, and nothing has to be planned around it. |

**Approved: B.** A season changes **how the yard is drawn** and its name on screen. It also
counts toward one goal, "All year round": a bloom in each of the four seasons (R-32). It
changes nothing about what can be bought, planted, watered or gathered.

**Reasoning.** The earlier rule gave each family a season in flower. With plants she buys
and waits days for, that would turn a late purchase into a wasted one.

**Runtime/constraint implication.** A season name in both read responses. Implementation
cost: **easy**.

---

#### R-14 — Does winter slow anything down?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Plants take more liters in winter, or cannot bloom | A quarter of the year where the same effort buys less. |
| **B.** No | One growth rule all year. |

**Approved: B.** Winter changes nothing about growth. A plant takes one liter a day and
blooms on its last liter in every season.

**Reasoning.** The earlier winter held a bud closed until spring. That was harmless when a
plant was free; it is not when she paid for the seed.

**Runtime/constraint implication.** None. The stage function takes no date.

---

#### R-15 — When does a season start and end?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** The real seasons | Three months before the yard changes, and the 66-day trial would see one change at most. |
| **B.** 28 days each, counted from the garden's first day, from the real date | Four looks in 112 days, starting in spring whenever she starts. |
| **C.** Counted in days she played | A clock that stops when she is away, which makes absence visible. |

**Approved: B.** The garden's first day is day 1 of **spring**. Each season lasts **28 days**
in the order spring, summer, autumn, winter, then spring again. The day is the real date
in the owner's timezone (sub-decision OQ-J), so the seasons move on while she is away.

**Reasoning.** Option C is the only one that could make a missed week show. A real-date
clock just carries on.

**Runtime/constraint implication.** `purse.started_on` holds the first day. The season is a
pure function of that and today, in the shared module, so the partner's page and hers
agree. Implementation cost: **easy**.

---

### 3.7 Area 5 — Plots, gathering & hearts

#### R-16 — What opens a plot, and what does it cost?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** All twelve open from the start | With one liter a plant a day, twelve plots would swallow any day's water. Nothing to work toward. |
| **B.** A plot opens on a number of days played | A reward for attendance. |
| **C.** A plot opens for coins, at a rising price | Her choice, paid for with what her habits earned. |

**Approved: C.** Plots open **in order, for coins**: 10, 15, 15, 20, 30, 45, 60, 80, 100, 130,
160 and 200. The first is paid for with his gift (R-36). Opening a plot is permanent.

**Reasoning.** The early prices are low so that a second and third plot arrive in the first
week; the late ones give coins a use for months.

**Runtime/constraint implication.** One statement raises `yard.plots_open` and takes the coins
only if the purse holds the price for the next plot. Implementation cost: **easy**.

---

#### R-17 — What is gathering, and is it ever forced?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** A bloom is gathered automatically | The yard would never be in flower. |
| **B.** She gathers when she likes; the plant leaves the plot and the flower goes in the bag | A full yard can stand. A plot is freed only when she wants it. |

**Approved: B.** A plant **in bloom** can be **gathered**. Its plot becomes empty and one
flower of its kind is added to the bag. She may instead leave it standing for as long as
she likes. "Gather and replant" gathers it and plants a seed of the same kind in one tap,
buying the seed if the bag has none. The plant's row is kept, with the day it was
gathered. Nothing ever gathers a plant for her.

**Reasoning.** Gathering is the one place where something visible leaves the yard, so it is
always her decision, and what she gets for it is in the bag at once.

**Runtime/constraint implication.** One transaction sets `plants.gathered_on` on a plant that
is in bloom and not yet gathered, and adds the flower to `stock` only if that update
changed a row. Implementation cost: **easy**.

---

#### R-18 — Where do hearts come from?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** From each habit told | A wage. It pays her directly for the habits, and a mis-tap would pay in the currency that buys real favours. |
| **B.** From blooms, goals and bouquets only | Hearts arrive days after the habits that led to them, for something she grew. |

**Approved: B.** Hearts come from three places and no other:

- **A bloom** pays half the liters its kind needs, rounded: a marigold 1, a sunflower 4. A
  crafted kind pays 3 more the first time it blooms (R-12).
- **A goal** pays its hearts once (R-32).
- **A bouquet** pays 4 (R-34).

A habit never pays a heart (R-06). Hearts are spent only on favours (R-33).

**Reasoning.** Favours are real, so the currency that buys them is the slow one. At three
habits a day she earns about twenty hearts a week.

**Runtime/constraint implication.** Hearts are added in the same transaction as the event that
earns them, by the server, from the tuning module (R-31). The client never sends a number
of hearts. Implementation cost: **easy**.

---

### 3.8 Area 6 — The two-player boundary

#### R-19 — Which fields does the partner's client receive?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** The owner's whole state, with the habit parts hidden by the client | The habit log would reach his phone. Hiding is not withholding. |
| **B.** A projection built only from what the yard looks like | He sees the garden she sees. Nothing on his phone can name a habit, a coin or a heart. |
| **C.** A picture rendered on the server | An image pipeline, and no accessible names. |

**Approved: B.** The **garden projection** is exactly this, and nothing else:

| Field | Content |
|---|---|
| `season` | `spring`, `summer`, `autumn` or `winter` (R-15). |
| `day` | The garden's current date. The only date present. |
| `plots` | The twelve plots in order. Each has its `id`, whether it is `open`, and its `plant`: `null`, or the plant's kind id and its `stage`. |
| `roofs` | The colour of the house roof and of the porch and shed roofs (R-35). |
| `vase` | The kinds in the last bouquet, or an empty list (R-34). |
| `collection` | The kind ids that have bloomed at least once (R-02). |

It carries **no habit id or name, no check-in, no date other than today, no liters, no
"watered today", no plant id, no purse balance, no seed or flower count, no recipe, no
goal, no favour, no ticket, and none of his wish**. A viewer token reads this from
`GET /api/garden` and can read nothing else.

**Reasoning.** The partner sees the garden, never the habits (habit research §8.2). With
the economy the garden says even less about habits than before: any water grows any
plant, so no plant stands for a habit. A stage still shows that watering happened, which
is what looking at the garden is for. The purse is withheld as well: a coin balance read
daily is a habit count in disguise.

**Runtime/constraint implication.** The projection query reads `plants` and `yard` and no
other table; `checkins`, `purse`, `stock`, `found` and `favours` are never joined
(FR-078). Its Zod schema has no field that could hold a habit identifier or a balance
(FR-079). The response is `no-store`. The three-fold separation of §7.4 is unchanged.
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
and the owner's. (sub-decision OQ-M) The capability link is `<base>/g/<token>`.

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
| **A.** "She read today, and a foxglove grew" | Names a habit. §8.2's "which habit produced which plant" is on the **cannot see** list. Leaks. |
| **B.** "A new plant bloomed in the garden" | Reveals nothing about habits, but it is also not interesting — it is a status line. The research wants a *moment* (§8.5: "the rarest, most delightful event in the game"). |
| **C.** A plant identity and a garden link — "a purple foxglove bloomed" | The plant's own name, and a link to the garden. It reveals that *a* plant exists and what it looks like, which is exactly what the garden he can open already shows him. It reveals nothing about *which habit* produced it — the family is the garden's vocabulary, not a habit label. |
| **D.** A rendered image of the new plant | Dwarfs C and requires an image pipeline. |

**Approved: C.** The notification payload carries:

| Field | Value | Why it is allowed |
|---|---|---|
| `title` | The event, in the garden's own words — "Purple foxglove bloomed", "A bouquet for you", or, for a favour, the app's name | A plant he can see in the garden, the bouquet he can see on the table, or nothing at all. |
| `body` | A fixed sentence for a bloom and for a bouquet — e.g. "Something new is in bloom." For a favour, the favour's own line from the private list (R-33). | Carries no habit, no count, no balance, no date. |
| `url` | `<base>/g/` | Tapping opens the garden, fetch-on-load. The page reads the token from his `localStorage` (R-20), because the server holds only its hash. |
| `icon` / `badge` | Static assets | No per-user content. |

**Three events send one**, and no other (§10 Q26): a plant kind blooming **for the first
time**, a bouquet given (R-34), and a favour picked (R-33). A later bloom of a kind he has
already been told about sends nothing, so a full yard does not fill his phone.

**The notification MUST NOT contain**: a habit id, a habit name, a check-in date, a
count of habits, a balance, a price, a streak of any kind, a "you are behind" phrasing,
or the owner's timezone.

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
| **A.** Tap a plot to record its habit | The earlier loop. It needs one plot per habit, which R-07 no longer has. |
| **B.** Tap him, tap what she did, then tend the garden as she likes | Recording is still one tap per habit. Everything after it is optional and unordered. |
| **C.** A daily checklist that must be completed | A quota. |

**Approved: B.** A day has no required order and no required step. The usual one is:

1. She opens the garden. He says one line (R-25).
2. She taps him. The sheet lists the twelve habits. **One tap tells one habit**: it is
   marked, the can gains a liter and the purse five coins, and he answers with a short
   fixed line. Tapping it again takes it back (R-03).
3. She waters: a tap on a plant pours one liter, or "Water all" does every plant that
   can take one (R-05).
4. She does whatever else she likes: plant, gather, buy, craft, look at goals, pick a
   favour.

Every action shows its result **at once**, before the server answers, and is rolled back
visibly if the write does not go through (R-27). There is no "end the day" step, no
confirm step except for a craft and a favour, and nothing that must be done before the
app is closed. Audio is muted until she turns it on.

**Reasoning.** The first build recorded a habit with one tap on a plot. Telling him is one
tap more to reach the list, and the owner accepted that on 24 December 2026 (§10 Q17) in
exchange for a figure to talk to and a garden she arranges herself.

**Runtime/constraint implication.** The game rules are **one pure module** shared by the
client and the Worker: `(state, action) → { state, events }`. The client applies an action
through it optimistically; the server applies the same action in SQL and its answer
replaces the optimistic state. The client has exactly one mutation path, `act`, and its
snapshot is deeply `readonly` (NFR-014). Implementation cost: **moderate**.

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
goes back to plain soil, the habits told yesterday are untold in his sheet, every plant can
take a liter again, and the season and his line are computed for the new date. It sends no request and uses no timer (FR-128). The
tap that found the change is then an ordinary first tap of the new day. The theme is still
chosen once per page load, and the partner's page does none of this (FR-083).

**It is set once.** The MVP has no control and no endpoint that changes the timezone after
setup. So the garden's date never moves backwards, and nothing that has happened in the
garden can un-happen because a clock was changed.

**Runtime/constraint implication.** The owner row in `access` carries the **IANA timezone
name** in its `timezone` column (§7.3), written by `POST /api/setup`. The server needs it to
know the garden's current date: for the season, for `bloomed_on`, and to refuse the
undoing of an earlier day's habit (R-03). The client gets it from `GET /api/habits`, resolves it with the platform's
`Intl.DateTimeFormat` and formats the date with `en-CA` (which yields `YYYY-MM-DD`
natively). The server stores `day` as the client-computed string. Implementation cost:
**easy**.

---

#### R-25 — What does he say, and when?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Nothing: he is scenery | The earlier rule. The habit list would open from a bare button. |
| **B.** Lines that comment on how she is doing | A report. "You only did two yesterday" is the shame state in a friendly voice. |
| **C.** One fixed line when the day's garden opens, and a short answer to each habit she tells him | He is company. Nothing he says depends on what she did not do. |

**Approved: C.** His figure speaks in **fixed lines of eight words or fewer**, all listed in
design §7.5. When she opens the garden on a new day he says one line, the first that
applies:

1. the next step of the guide, while it runs (R-36);
2. that he would love a bouquet, once, when he first asks for one (R-34);
3. that the flowers look ready, on the morning a bouquet is complete and every third
   morning after, until she gives it;
4. that there is room for a new plot, once per plot, when every plot is planted and she
   can pay for the next;
5. that the flowers look ready to pick, every third day, when every plot is in bloom;
6. that a roof could be painted, at most weekly, when all twelve plots are open and she
   has coins to spare;
7. otherwise one of eight plain morning greetings, chosen by the day number.

In the habit sheet he answers each habit she tells him with one of a fixed set of lines,
in rotation. **He never mentions a habit she did not tell him, a day she was away, a
number of habits, or a comparison with another day.** He has no mood and no state that
can be lost (R-28).

**Reasoning.** The lines replace the evening wind-down of the earlier loop, which showed
what grew today. He is where the warmth of the game sits, so what he may say is a rule
and not a copy detail.

**Runtime/constraint implication.** Which line is due is computed on her device when the page
loads, from the owner state and a few dates kept in `localStorage`. No timer re-reads the
clock, and nothing about his lines is sent to the server. Every line passes the NFR-010
gate. Implementation cost: **easy**.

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
   of pending writes, and no retry loop. Taps made while a write is on its way wait
   their turn in memory, because each can depend on the one before (coins earned, then
   spent). They are never stored, and when the write fails they are taken back with it.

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
MUST NOT intercept the POST (stack CI gate G9). The store's `act` applies
the transition, sends the write, and awaits the response; on a rejected promise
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
figure**, who sits on the porch. **Amended again on 24 December 2026 (§10 Q17):** his
figure is the one she tells her habits to, and it speaks the fixed lines of R-25 and R-36. They are not the figures of the rules
below and they are not the dog; the dog and every other figure stay deferred.

**The avatars' rules (binding in the MVP).**

1. They are **always present**. Neither avatar is ever absent, tired, sad,
   neglected or unavailable, on either page.
2. They **never judge**. Nothing she did not do, no missed day and no number of habits
   changes how they look or behave, and his figure has no mood. He answers a habit she
   tells him with a fixed line (R-25); the owner's figure walks to a plot she taps and
   waters it. Both are the same for every habit and every plot.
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

**Approved: B.** A **Cloudflare Cron Trigger fires once a day** and writes eight
files into a Git repository:

| File | Contents | Format |
|---|---|---|
| `garden/plants.csv` | Every plant: id, plot, kind, planted_on, water, watered_on, bloomed_on, gathered_on | CSV with a header row |
| `garden/checkins.csv` | Every check-in: habit_id, day, created_at | CSV with a header row |
| `garden/yard.csv`, `garden/purse.csv`, `garden/stock.csv`, `garden/found.csv`, `garden/favours.csv` | The yard, her balances, her bag, the recipes and goals found, and her tickets (§7.6) | CSV with a header row |
| `garden/manifest.json` | Schema version, export timestamp, row counts per table, and the complete DDL | JSON |

**The export MUST NOT contain** the passphrase, the owner token, the owner token's
hash, the KDF salt, the viewer token, the viewer token's hash, the push
subscription endpoint, or the private favour list (R-33). §10 Q3 was answered on 20 December 2026: **the salt is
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
uses the same D1 binding. It reads the seven exported tables and writes the eight files through
the GitHub Contents API with a commit message carrying the export date and the row
counts. The CSV **MUST** be generated by a library, not by string concatenation — a
hand-rolled escape function that mishandles a comma inside a quoted field is the
stack's named hallucination risk, and the CSV format must be pinned in
`package.json`. The repository token lives in a Wrangler secret and **MUST NOT**
appear in a tracked file (stack CI gate G3). The export costs one request a day
against a 100,000/day allowance. Implementation cost: **easy**.

---

### 3.11 Area 9 — The economy

#### R-31 — What are the currencies, and where do the numbers live?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** No currency | The earlier product. The owner replaced it on 24 December 2026 (§10 Q17). |
| **B.** One currency for everything | Seeds and favours would share a price list, so a favour could be bought by tapping more habits today. |
| **C.** Three: water to grow, coins for the garden, hearts for favours | Each has one job. The one that buys real favours is the slowest and cannot be bought with the others. |

**Approved: C.** There are **three currencies**: water, coins and hearts. A new garden
starts with **1 liter, no coins, no hearts and no open plot**. Every number is in one
shared **tuning module**:

| What | Amount |
|---|---|
| A habit told | 1 liter and 5 coins (R-06) |
| A plant, per day | 1 liter at most (R-05) |
| Seeds | 6, 15, 15, 15, 20, 20 and 25 coins by family (R-08) |
| Plots | 10, 15, 15, 20, 30, 45, 60, 80, 100, 130, 160, 200 coins (R-16) |
| A craft | 10 coins, plus 10 per recipe found, 60 at most; 10 for a known recipe (R-12) |
| Roof paint | 60 coins (R-35) |
| A bloom | Half its liters in hearts, rounded; 3 more for a crafted kind's first (R-18) |
| A bouquet | 4 hearts (R-34) |
| Goals | 2 to 60 hearts each, 164 in all (R-32) |
| His gifts | 16 coins, and one English bluebell seed (R-36) |

The rules that keep this from becoming the game the habit research warns against:

1. **Nothing expires and nothing decays.** A balance changes only when she earns or spends.
2. **No balance goes below zero**, and there is no debt, loan or advance.
3. **Nothing is random.** No drop, no chance, no rarity, no daily offer.
4. **Nothing is timed.** No sale, no limited stock, no reward for coming back on a day.
5. **Nothing is bought with real money**, and there are no advertisements.
6. **Currencies do not convert.** Coins never buy hearts or water.
7. **No streak, score, rank or total is shown or stored.** The purse shows what she
   has now.

**Reasoning.** The habit research (§6.1) rejects a currency because a currency invites
optimising and can be lost. The owner chose the economy anyway, for a game with more to
do; the seven rules keep what the research was protecting. §9 CC-1 records the collision.

**Runtime/constraint implication.** The **server is the authority** for every balance. The
client never sends an amount: it sends the action, and the server applies the tuning
module. A change to a number is a change to that module and to this table, and the build
fails when they disagree. Implementation cost: **moderate**.

---

#### R-32 — What are the goals?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Goals for days in a row or habits per week | Streaks under another name. |
| **B.** Goals for things found and grown, with no deadline | A list she finishes at her own pace and cannot lose. |

**Approved: B.** There are **sixteen goals**. Each pays its hearts **once**, the moment it
is met, and stays found for good.

| Goal | Met when | Hearts |
|---|---|---|
| First flower | any plant blooms | 3 |
| Room to grow | a second plot is open | 2 |
| Something new | a crafted plant blooms | 5 |
| A yard in flower | five plants are in bloom at once | 6 |
| One of each | every family has bloomed once | 8 |
| Every marigold, bluebell, foxglove, border flower, tomato, iris, sunflower (seven goals) | all three kinds of that family have bloomed | 5 each |
| All year round | a plant has bloomed in each season | 10 |
| The whole yard | all twelve plots are open | 10 |
| Seed collector | all 21 shop plants have bloomed | 25 |
| The whole grove | all 33 plants have bloomed | 60 |

The Goals sheet shows how far along a goal is ("2 of 3") and names what is still to
come. It never shows a date, a time taken, or anything that was not done.

**Reasoning.** The owner asked for achievements that are "not streaks but you have fully
grown all the plants, and such". Every goal here is a fact about the garden that, once
true, stays true.

**Runtime/constraint implication.** Goals are checked by the server after every action, from
the shared module. A goal met is one `INSERT OR IGNORE` into `found`, and its hearts are
added only when that insert added a row. Implementation cost: **easy**.

---

#### R-33 — What is a favour, and what reaches him?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Favours stay in her bag and she tells him herself | Nothing changes on his side, and nothing marks the moment. |
| **B.** His phone gets one line when she picks a favour | He learns what she picked. His page still shows only the garden. |
| **C.** His page also lists the favours | A second thing his link can read, and a list of what he has yet to do. |

**Approved: B.** A **favour** is something the partner does for her, with a price in
hearts. The **list of favours is private**: its names, prices and the line his phone shows
are data in the database, loaded from a file that is not in this repository. It has
between one and twelve favours, each priced from 1 to 99 hearts.

Picking one takes two taps: the favour, then a confirm sheet that states the price and
that he will get a message. It then spends the hearts, puts a **ticket** in her bag, and
sends his phone the favour's own line as a Web Push notification. A ticket never runs
out. She marks it "It happened" when it has, and can unmark it. Hearts spent are not
returned. His page shows nothing about favours.

**Reasoning.** The owner chose option B on 24 December 2026 (§10 Q19). The list is kept out
of the repository because the repository is public and the favours are theirs.

**Runtime/constraint implication.** Two tables, `favour_menu` and `favours`, both owner-only.
The pick is one transaction that takes the hearts only if the purse holds them. The push is
sent after it commits, and a push that does not go through never undoes the pick (D7). The
favour's line is the one place free text reaches his phone, so the seed file is checked
against the NFR-011 list of habit names before it is loaded. Implementation cost:
**moderate**.

---

#### R-34 — What is his bouquet?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** The game ends when everything is found | A steady player is done in three months, and coins and flowers lose their use. |
| **B.** He asks for three flowers, then three more, without end and without a deadline | Gathered flowers always have a use. Nothing is lost by ignoring him. |
| **C.** Daily orders with a timer | A quota. |

**Approved: B.** Once a crafted plant has bloomed and three shop kinds are in the
collection, he **asks for a bouquet of three flowers** she has grown before. The wish is
set at the start of a day and stays until she gives it; there is no deadline and no
penalty for never giving it. The three are picked by a fixed rule from the number of
bouquets given so far: **different families while she has families to spare**, a crafted
flower in every third bouquet, and never the same three twice running. Giving the
bouquet uses the three flowers, pays **4 hearts**, and puts them on his table, where
they show until the next one. His next wish comes the following day.

The app marks his flowers "for him" wherever she picks a seed or a flower, lists them
first, and never uses her only one in a tapped recipe (R-09). Goals shows the bouquet and
a dot when it is complete.

**Reasoning.** The owner decided while the prototype was tested that the game should not end (§10
Q22). Over a simulated year at three habits a day this gives 27 bouquets.

**Runtime/constraint implication.** The wish is three kind ids in `purse`, set by the first
write of a day when it is empty. The rule is a pure function in the shared module. The
bouquet on his table is in `yard`, because the partner's page shows it. Implementation
cost: **moderate**.

---

#### R-35 — What can be painted?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** Nothing: coins are only for seeds and plots | Once the twelfth plot is open, coins pile up. |
| **B.** The roofs, in six colours, as often as she likes | A lasting use for coins that changes how the garden looks to both of them. |
| **C.** Furniture and ornaments she places | A placement model (R-07, option B). |

**Approved: B.** Two things can be painted: **the house roof**, and **the porch and shed
roofs** together. There are six colours — brick, sea green, night blue, honey, moss and
cocoa — all from the token file. A new garden has brick and sea green. Painting one of the
two costs **60 coins**, every time. The shop offers paint once she has found her first
recipe. The partner's page shows the same roofs.

**Reasoning.** The owner's answer to "may the game end?" (§10 Q22). Paint is the simplest
thing that is visible, permanent and repeatable.

**Runtime/constraint implication.** Two columns in `yard`. A painted roof is the roof sprite
with its three roof tones exchanged for the colour's three tones; no CSS filter touches
the sprite layer (NFR-012). Implementation cost: **easy**.

---

#### R-36 — How does she learn the game?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** A tutorial up front | Read once, forgotten, and in the way. |
| **B.** No help | Three currencies and a crafting sheet are too much to find alone. |
| **C.** He shows her, one short line at a time, each when it is needed, with nothing locked | She learns by doing. A line she ignores comes back later or not at all. |

**Approved: C.** He is her **guide**. A line is read from the garden as it is, so doing a
thing in any order ends its lesson:

- He gives her **16 coins**: the first plot and a marigold seed, exactly.
- He points at the plot to open, the soil to plant in, the plant to water, and himself
  when the can is empty.
- After her first bloom he tells her what hearts are for, and gives her **an English
  bluebell seed**: with the marigold it makes her first recipe.
- When she has two flowers that mix and the coins, he names them. Her first craft ends
  the guide.

Every line is eight words or fewer. A gold arrow marks what he means. **Nothing is ever
locked or dimmed** to make her follow, a "?" button always shows his current line and how
the game works, and she can skip his tips there. A lesson she passes by comes back after
three days. The two gifts are given once per garden.

**Reasoning.** The definition of done and the research behind it are in
`docs/economy-prototype/TUTORIAL.md`. Four hundred random starts that then followed the
arrow all reached the first craft.

**Runtime/constraint implication.** The lesson is a pure function of the owner state plus a
short list of lessons seen, kept in `localStorage`. The gifts are real purse changes, so
they are server actions recorded in `purse`. Implementation cost: **moderate**.

---

#### R-37 — How does the game answer a tap?

**Options considered.**

| Option | Consequence |
|---|---|
| **A.** State changes with no feedback | Correct, and flat. A reward that arrives silently in a counter is easy not to see. |
| **B.** Feedback as loud as a mobile game's: bursts, shakes, stings, streak banners | The slot-machine register this product exists to avoid. |
| **C.** Quiet, immediate feedback that shows where a reward came from and went | She sees the liter land in the can and the heart rise from the bloom, and then it is over. |

**Approved: C.** Every action answers **at once** (R-23) and says what changed in one short
message. A reward is shown moving from where it was earned to its counter, and the
counter then counts up. A plant answers the liter that reaches it; a bloom and a new
recipe each have their own short moment. Every animation has a duration, an easing and a
**reduced-motion fallback** in design §8, and none flashes, shakes the screen, or repeats
until dismissed. Sound is off until she turns it on. No animation or sound waits for the
server, and none is withheld to make her come back.

**Reasoning.** The owner asked for more "juice" while the prototype was built, and the prototype
has it. Its motion goes beyond what design §8 allows today, so that section has to be
revised to this rule before the feedback is built; it is then the authority on each
animation.

**Runtime/constraint implication.** Feedback is client work only. Counters show what has
arrived, so a reward still in flight is held back from its counter. The sprite layer keeps
NFR-012: no filter and no sub-pixel transform. Implementation cost: **moderate**.

---

## 4. Page & screen inventory

Ten screens. The garden and the partner's garden are routes in the client-rendered SPA;
the other eight are sheets over the garden. **Every screen state listed below is a
distinct, implementable render state** — an implementer can build every screen from this
section alone.

The garden is the product; everything else is a sheet over it, opened from the garden or
from the bar under it. The partner has **one** screen of his own and no navigation.

### 4.1 Screen index

| ID | Route | Screen | Purpose | Owns |
|---|---|---|---|---|
| **SC-01** | `/` | The garden | The yard: the open plots and their plants, the two figures, the purse, the season, and the bar that opens the sheets. Watering, planting and gathering happen here. | FR-001 – FR-019a, FR-021 – FR-026, FR-120 – FR-128 |
| **SC-02** | *(sheet over SC-01)* | Tell him | The twelve habits. One tap tells one. Opened by tapping him. | FR-020, FR-027 – FR-042 |
| **SC-03** | *(sheet over SC-01)* | Settings & about | The passphrase, the viewer link, the export status, the audio toggle and the lighting choice. Also the first-run setup. | FR-043 – FR-070 |
| **SC-04** | `/g/:token`, `/g/` (R-20) | The partner's garden | The read-only, fetch-on-load projection. A different client build from SC-01. | FR-071 – FR-088 |
| **SC-05** | *(sheet over SC-01)* | Seed shop | Seeds, the next plot, and roof paint, for coins. | FR-130 – FR-137 |
| **SC-06** | *(sheet over SC-01)* | Craft | Two flowers and some coins into a new seed. | FR-142 – FR-147 |
| **SC-07** | *(sheet over SC-01)* | Bag | Her seeds, flowers, picked favours and the collection. | FR-156, FR-161 |
| **SC-08** | *(sheet over SC-01)* | Goals | The sixteen goals and his bouquet. | FR-151, FR-152, FR-158 – FR-160 |
| **SC-09** | *(sheet over SC-01)* | Favours | What hearts buy. | FR-153 – FR-155 |
| **SC-10** | *(sheet over SC-01)* | How it works | His current line, the game in five lines, and the way to skip his tips. | FR-173 |

### 4.2 Screen states

#### SC-01 — The garden

| State | Rendered when | Required content |
|---|---|---|
| `SC-01/empty` | The garden has no open plot yet. | The yard with no plots dug; the two avatars (R-28); the purse; the season; his first line and the arrow of the guide (R-36). **No empty-state shame**, and no control locked. |
| `SC-01/loading` | The owner state is in flight. | A skeleton of the yard with the season label. No partial plant data. The app shell is already painted. |
| `SC-01/populated` | The owner state has loaded and at least one plot is open. | The season label; the purse (water, coins, hearts); every open plot with its plant at its stage, its name on a sign and its liters as drops, or "Plant here"; the next plot as a sign with its price while one is left; the roofs in their colours; the bouquet on his table; the two avatars and his line (R-25); "Water all" when more than one plant can take a liter; the bar that opens the shop, craft, bag, goals and favours; the "?" and the sound buttons. The yard scrolls vertically, never horizontally. No habit is named on the garden. |
| `SC-01/tapped` | An action has been applied optimistically and its write is still pending. | The result **immediately**: the liter on the plant, the new seedling, the empty plot. Its animation is running. The rest of the garden is unchanged. |
| `SC-01/write-failed` | An optimistic action was rolled back. | The state before the action. A visible, non-shaming message naming the cause, with a single "Try again" action. No apology, no "you failed". |
| `SC-01/offline` | `navigator.onLine === false`, or the last fetch failed for a network reason. | The garden still renders from the cached shell with the last known state; a banner reading "You're offline. The garden can't be updated right now." Every control that writes is **disabled** (R-27). |
| `SC-01/error` | An unexpected server error (5xx, or a malformed response). | An inline message naming the cause + a "Try again" action that refetches. The garden's last known content is retained. |
| `SC-01/planting` | She tapped an empty open plot. | A sheet: the seeds in her bag, each with its liters and a "Plant" action; then the seeds on sale that are not in her bag, each bought and planted in one tap, disabled when she cannot pay. His bouquet flowers are marked and come first. When she has no seed and cannot buy one, a line saying how coins are earned and a "Tell him" action. |
| `SC-01/in-bloom` | She tapped a plant in bloom. | A sheet: the plant, that it may stand as long as she likes, and three actions: "Gather", "Gather and replant" (with its price when the bag has no seed), and "Leave it". When he has asked for this flower, one line says so. |

#### SC-02 — Tell him

| State | Rendered when | Required content |
|---|---|---|
| `SC-02/default` | She tapped him. | One line saying what a habit earns; his face and his answer to the last habit told; the twelve habits as buttons, each showing whether it is told today, each toggled by one tap. Nothing older than today, no count, no marks. |
| `SC-02/write-failed` | Telling or untelling was rolled back. | The habit in its state before the tap, and the message of `SC-01/write-failed`. The sheet stays open. |

#### SC-03 — Settings & about

| State | Rendered when | Required content |
|---|---|---|
| `SC-03/default` | The sheet is open, setup is complete. | Sections: **Passphrase** (the current passphrase's KDF identifier); **Sharing** (the viewer's capability link, masked, a "Copy link" action, a "Rotate link" action, and a "Revoke link" action; on a device with no copy of the link, one "Make a new link" action and a line saying it replaces any earlier link); **Export** (the export's last date and row counts); **Preferences** (the audio toggle; the lighting choice). |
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
| `SC-04/populated` | The projection has loaded. | The season label; every open plot with its plant and its stage; the roofs in their colours; the bouquet on the table; the two avatars (R-28); the collection, with plant names only. When notifications are on, one line says so, with a "Turn off" action. **No liters, no purse, no habit, no goal, no favour, and no control that changes the garden.** |
| `SC-04/empty` | The projection has loaded and no plot is open. | The season label, the yard and the two avatars, rendered exactly as the owner would see them. A neutral line. |
| `SC-04/install-prompt` | Push is not on for this phone and has not been declined. | A plain, non-nagging line above the garden. In a browser tab that cannot receive push until it is installed (iOS): "Add this to your Home Screen to get notified when something blooms.", with an install action where the platform offers one. Where push already works, the installed app included: "Get notified when something blooms." and the "Notify me" action. |
| `SC-04/push-denied` | The partner declined the notification permission. | A single line: "Notifications are off." with no further prompting and no repeat request. The garden is unaffected. |
| `SC-04/invalid-token` | The token in the URL is unknown, revoked, or malformed, or `/g/` was opened with no token stored. | "This garden link doesn't work any more." + a plain line. **No** hint about whether the garden exists. |
| `SC-04/error` | The projection request failed for a reason other than an invalid token. | An inline message + a "Try again" action. |

#### SC-05 — Seed shop

| State | Rendered when | Required content |
|---|---|---|
| `SC-05/default` | She opened the shop. | The next plot and its price, while one is left; "Paint for the roofs", once she has found a recipe; every seed on sale with its name, the liters it needs, the hearts its bloom pays, how many are in her bag, and its price as the buy action, disabled when she cannot pay. A kind she has not grown is marked "New"; his bouquet flowers are marked and come first. |
| `SC-05/paint` | She opened the paint. | The price and her coins; for each of the two parts, the six colours as buttons, the one in use marked and disabled; a way back to the shop. |

#### SC-06 — Craft

| State | Rendered when | Required content |
|---|---|---|
| `SC-06/empty` | She has no flower that mixes. | One line saying that a gathered flower turns up here. The recipes she knows, each saying what it still needs. |
| `SC-06/default` | She has flowers and none or one is picked. | Her flowers that mix, as buttons with their counts; after the first pick, those that do not mix with it are disabled and say so; a box saying what to do next; the recipes she knows. |
| `SC-06/picked` | Two flowers are picked. | What they make — its name and picture for a known recipe, "Something new" otherwise — the price, the liters it will need and the hearts it pays; that both flowers are used; a line when one is from his bouquet; the **Craft** action, disabled when she cannot pay; "Start again". For two that do not mix: that she keeps both. |
| `SC-06/made` | A craft has just succeeded. | The new plant's name and picture, and that its seed is in her bag. The sheet stays open. |

#### SC-07 — Bag

| State | Rendered when | Required content |
|---|---|---|
| `SC-07/default` | She opened the bag. | Her seeds and her flowers with counts, his bouquet flowers marked; her tickets, each with "It happened" or "Undo"; the collection, folded away until asked for. Each empty part says in one line how it fills. |

#### SC-08 — Goals

| State | Rendered when | Required content |
|---|---|---|
| `SC-08/default` | She opened Goals. | One line: no deadlines, nothing here can be lost. His bouquet when he has asked for one: the three flowers, each with where it stands (in the bag, in bloom, growing with its liters left, a seed in the bag, in the shop, or to be crafted), and the give action, disabled. The sixteen goals, those not yet found first, each with its hearts and how far along it is. |
| `SC-08/bouquet-ready` | All three of his flowers are in her bag. | As above, with the give action enabled and its hearts shown. The Goals button on the bar carries a dot. |

#### SC-09 — Favours

| State | Rendered when | Required content |
|---|---|---|
| `SC-09/default` | She opened Favours. | One line saying where hearts come from. Each favour with its price as the action, disabled when she has too few hearts. |
| `SC-09/confirm` | She tapped a favour she can pay for. | The favour; how many of her hearts it uses; that he gets a message and the favour waits in her bag; "Yes, spend" and "Not now". |
| `SC-09/sent` | A favour has just been picked. | That it is hers and in her bag; the line his phone shows; that nothing about her habits or flowers is in it. |

#### SC-10 — How it works

| State | Rendered when | Required content |
|---|---|---|
| `SC-10/default` | She tapped "?". | His current line, when the guide has one; five lines on habits, water, coins, hearts, and gathering and crafting; that nothing is lost while she is away; "Skip his tips" while the guide runs. |

### 4.3 Navigation flow

```
   SC-03/setup  (first run)
        └──(passphrase accepted, garden created)──► SC-01/empty

   SC-01 The garden
     ├── tap him ──────────────────────────► SC-02/default
     ├── tap a plant that can take water ──► SC-01/tapped ──► SC-01/populated
     │        └──(write failed)────────────► SC-01/write-failed ──► SC-01/populated
     ├── tap an empty plot ────────────────► SC-01/planting
     ├── tap a plant in bloom ─────────────► SC-01/in-bloom
     ├── tap the next plot's sign ─────────► SC-01/tapped  (the plot opens)
     ├── bar: Shop ────────────────────────► SC-05/default ──► SC-05/paint
     ├── bar: Craft ───────────────────────► SC-06/default ──► SC-06/picked ──► SC-06/made
     ├── bar: Bag ─────────────────────────► SC-07/default
     ├── bar: Goals ───────────────────────► SC-08/default
     ├── bar: Favours ─────────────────────► SC-09/default ──► SC-09/confirm ──► SC-09/sent
     ├── tap "?" ──────────────────────────► SC-10/default
     └── tap the settings affordance ──────► SC-03/default

   Any sheet
     └── close ────────────────────────────► SC-01 (previous state)

   SC-03 Settings & about
     ├── rotate the viewer link ───────────► SC-03/rotating ──► SC-03/link-rotated
     └── on a new phone, no local token ───► SC-03/recovery ──► SC-01/populated

   SC-04 The partner's garden
     └── any state ────────────────────────► SC-04/populated   (one fetch on load)

   SC-01, SC-03  ──(no connection)────────► SC-01/offline
   SC-01, SC-04  ──(unexpected error)─────► SC-01/error, SC-04/error
```

**Normal-flow edges** are drawn solid; **error/offline edges** are drawn dashed in
the rendered diagram in `FRD.html`. The distinction is: a normal edge is a
user-initiated navigation; an error edge is a server-reported condition that
replaces or overlays the current content.

**There is no route that shows the partner's garden live, and no route that shows
her habits, her purse or her favours to anyone but her.** SC-04 is a separate client
build of the same SPA with the owner's-only surfaces absent, and the projection schema
has no field that could render them (R-19).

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

**Grouping.** Requirements are grouped by area: the garden and watering, telling him,
the habit log, the two-player boundary, access & tokens, notifications, the daily
loop & offline, settings & export, deferred extension points, error handling, the shop,
gathering and crafting, hearts and what they buy, and the guide and feedback.
Every requirement carries its rule (`R-##`), its screen/state (`SC-##/<state>`),
and its verification method inline, in the same row — the traceability matrix is
the requirement table itself.

### 5.1 Garden, plants & watering

| ID | Requirement | Priority | Rule | Screen / State | Verification |
|---|---|---|---|---|---|
| **FR-001** | The system SHALL maintain a fixed set of twelve plots, `plot.01` to `plot.12`, at fixed positions, SHALL open them in number order only, and SHALL start a new garden with none open. | MUST | R-07 | SC-01/empty, SC-04/empty | unit test (assert the plot set constant equals the twelve ids; assert a new garden's state has no open plot) |
| **FR-002** | The system SHALL render a plant's stage as one of exactly four values, derived from the liters it has had and the liters its kind needs: `seedling` at none, `sprout` from the first liter, `bud` from half, `bloom` at all of them. | MUST | R-01 | SC-01/populated, SC-04/populated | unit test (for every kind and every number of liters from 0 to its need, assert the stage; assert no stage is skipped backwards) |
| **FR-003** | The system SHALL add one liter to a plant when the owner waters it, only when the purse holds a liter, the plant is not in bloom and it has not been watered on that day, and SHALL take that liter from the purse in the same transaction. In every other case it SHALL change nothing and say why in one line. | MUST | R-05 | SC-01/tapped | integration test (water a plant twice on one day, with an empty can, and when in bloom; assert one liter added in all, and the purse lower by one) |
| **FR-004** | The system SHALL, when a plant receives its last liter, record the garden's current date in `plants.bloomed_on` and add the hearts of R-18 to the purse, in the same transaction as the liter. | MUST | R-02, R-18 | SC-01/tapped | integration test (water a marigold on two days; assert `bloomed_on` is NULL after the first and set after the second, and one heart added once) |
| **FR-005** | The system SHALL NOT reduce a plant's liters or its stage, for any reason. | MUST | R-04 | SC-01/populated | unit test (assert no action in the rules module returns a plant with fewer liters than it had) |
| **FR-006** | The system SHALL NOT delete, withhold, reset or expire any plant, seed, flower, ticket, recipe, goal or balance as a consequence of a day without activity or of the passage of time. | MUST | R-04 | SC-01/populated, SC-01/empty | integration test (build a garden, advance 30 days without a request, assert every table is byte-identical) |
| **FR-007** | The system SHALL NEVER clear `plants.bloomed_on` once set, and the collection SHALL never lose a kind. | MUST | R-02 | — | integration test (bloom a plant, gather it and craft with its flower; assert the row keeps `bloomed_on` and the kind is still in the collection) |
| **FR-008** | The system SHALL provide a "Water all" action that pours one liter on every plant that can take one, in one request, and with too little water SHALL choose the plants nearest to blooming. | MUST | R-05 | SC-01/populated | integration test (five thirsty plants and three liters; assert the three with the fewest liters left were watered and one request was issued) |
| **FR-009** | The system SHALL hold at most one plant in a plot, and SHALL plant only in an open, empty plot, from a seed in the bag, taking that seed in the same transaction. | MUST | R-07 | SC-01/planting | integration test (plant into a full plot, a closed plot, and with no seed; assert no plant row and no seed taken in each case) |
| **FR-010** | The system SHALL allow any plant kind in any open plot, and SHALL NOT tie a plot or a plant kind to a habit. | MUST | R-07 | SC-01/planting | unit test (assert the plant action accepts every kind for every plot index) |
| **FR-011** | The system SHALL list, in the planting sheet, the seeds in the bag and then the seeds on sale that are not in the bag, and SHALL buy and plant one of the latter in a single action that changes nothing when she cannot pay. | MUST | R-07, R-08 | SC-01/planting | integration test (buy-and-plant with too few coins; assert no seed, no plant and unchanged coins) |
| **FR-012** | The system SHALL NOT embed a habit identifier in any row of the `plants` or `yard` tables, and no code SHALL read the retired `habit_family` table. | MUST | R-19, D3 | — | deterministic check (parse the migration DDL; assert neither table has a column matching a habit identifier; grep the Worker source for `habit_family` outside the migrations and assert zero hits) |
| **FR-013** | The system SHALL hold the twelve habits, the twelve plots, the 33 plant kinds, the twelve recipes, the sixteen goals and the tuning numbers in one shared module imported by both the client and the Worker, and SHALL NOT declare them separately in each. The habits SHALL sit in a file of their own inside that module, which the partner's route SHALL NOT import. | MUST | R-07, R-31 | — | deterministic check (assert the definitions module is the only file declaring these sets, that both sides import it, and that the partner's bundle does not contain the habits file) |
| **FR-014** | The system SHALL NOT implement a lifetime completion counter, a score, a rank, or a streak counter in any table or in any response payload. | MUST | R-06, R-31 | — | deterministic check (grep the schema and the serialisers for `streak`, `score`, `rank`, `total_completions`) |
| **FR-015** | The system SHALL NOT implement any penalty, decay, expiry or reset mechanism, and SHALL NOT run any scheduled job that changes the garden. | MUST | R-04 | SC-01/populated | deterministic check (grep the source for `decay`, `penalty`, `wither`, `dead`, `revive`, `expire`; assert the scheduled handler writes no garden table) |
| **FR-016** | The system SHALL compute the season as a pure function of the garden's first day and its current date: 28 days each, in the order spring, summer, autumn, winter, repeating. | MUST | R-15 | SC-01/populated, SC-04/populated | unit test (assert the season for days 1, 28, 29, 112 and 113) |
| **FR-017** | The system SHALL let the season change the yard's appearance and its label only, and SHALL give every action the same result in every season. | MUST | R-13, R-14 | SC-01/populated | unit test (run the same action sequence from the same state in each season; assert identical states apart from the bloom's season) |
| **FR-018** | The system SHALL show the owner, on each growing plant, how many liters it has had and how many it needs, as marks and not as a fraction or a bar, and SHALL NOT send either number to a viewer token. | MUST | R-05, R-19 | SC-01/populated | integration test (assert the projection of a half-watered plant carries its stage and no liter count) |
| **FR-019** | The system SHALL compute what the shop sells from the collection: the first kind of each of the seven families from the start, and each next kind once the kind before it in the family's fixed order has bloomed. | MUST | R-08 | SC-05/default | unit test (assert seven kinds on sale in a new garden; bloom a French marigold and assert the African marigold is added and nothing else) |
| **FR-019a** | The system SHALL NOT use a random number generator in any game rule, and SHALL NOT implement any rarity tier, drop rate, or critical-harvest mechanic. | MUST | R-08, R-31 | — | deterministic check (grep the shared rules module for `Math.random` and for `rarity`, `drop`, `chance`, `weight`; assert zero hits) |

### 5.2 Telling him

| ID | Requirement | Priority | Rule | Screen / State | Verification |
|---|---|---|---|---|---|
| **FR-020** | The system SHALL record a habit's completion on a single tap on that habit in his sheet, with no confirm modal, no intermediate step, and no submit action. | MUST | R-23, C12 | SC-02/default | manual inspection (tap one habit; assert exactly one request is issued and no dialog appears) |
| **FR-021** | The system SHALL apply an action's result, play its sound, and start its animation synchronously on the client, without waiting for a server response. | MUST | R-23, C9 | SC-01/tapped | unit test (with the network stubbed to never resolve, assert the local snapshot shows the result of a tell, a watering, a planting and a purchase immediately) |
| **FR-022** | The system SHALL NOT make an action's animation or sound conditional on the server response. | MUST | R-23, R-37 | SC-01/tapped | deterministic check (grep the client source for the animation trigger; assert it is not in an awaited continuation of the write) |
| **FR-023** | The system SHALL treat a repeated check-in request for the same habit and day as idempotent: it SHALL create no second check-in and SHALL pay no second liter and no second coins. | MUST | R-03, C8 | SC-02/default | integration test (POST the same `{habit_id, day}` twice; assert one check-in row and a purse higher by one liter and five coins) |
| **FR-024** | The system SHALL enforce idempotency with a primary key on `(habit_id, day)` and SHALL NOT implement it with an application-level existence check followed by an insert. | MUST | R-03, C8 | — | deterministic check (parse the migration DDL; assert `PRIMARY KEY (habit_id, day)` on `checkins`, and grep the write path for a `SELECT` that precedes the insert) |
| **FR-025** | The system SHALL roll back the optimistic transition of any action whose write fails, restoring the state before it. | MUST | R-27, C9 | SC-01/write-failed, SC-02/write-failed | integration test (stub a 500 on each write endpoint in turn; assert the client's snapshot equals the one before the action) |
| **FR-026** | The system SHALL surface a write failure as a visible, non-shaming message that names the cause and offers a single "Try again" action, and SHALL NOT apologise, scold, or use failure framing. | MUST | R-27 | SC-01/write-failed | manual inspection (force a failed write; assert the copy contains no apology, no "you failed", and no "oops") |
| **FR-027** | The system SHALL take a habit back when the owner taps a habit already told today: it SHALL remove the check-in and take one liter and five coins from the purse in one transaction, only when the purse holds both. When it does not, it SHALL change nothing and say so. It SHALL NOT offer a separate undo control, and SHALL NOT change a check-in of an earlier day. | MUST | R-03 | SC-02/default | integration test (tell and untell; assert no check-in row and the purse as before; tell, spend the liter, untell; assert the check-in remains and `409`; untell yesterday's; assert `409`) |
| **FR-028** | The system SHALL unlock the first user gesture with the AudioContext, so that the first sound the owner hears is the sound of her first tap after turning sound on. | MUST | R-23 | SC-01/populated | unit test (assert the AudioContext is resumed inside the tap handler) |
| **FR-029** | The system SHALL pay a told habit exactly the liters and coins of the tuning module, the same for all twelve habits, in the same transaction as the check-in row and only when that row was added. | MUST | R-06 | SC-02/default | integration test (tell each of the twelve habits once; assert twelve liters and sixty coins, and no hearts) |
| **FR-030** | The system SHALL have him answer each habit told with one line from the fixed set in design §7.5, chosen in rotation without a random number generator. | MUST | R-25 | SC-02/default | unit test (tell every habit over several days; assert every answer is in the set and the sequence is the same on a second run) |

### 5.3 The habit log

| ID | Requirement | Priority | Rule | Screen / State | Verification |
|---|---|---|---|---|---|
| **FR-035** | The system SHALL record a check-in as `(habit_id, day, created_at)` with `day` as a `YYYY-MM-DD` string in the owner's configured timezone. | MUST | R-24 | — | integration test (record a check-in with a known day; assert the stored `day` string is exactly that value) |
| **FR-036** | The system SHALL store the owner's timezone, as an IANA zone name, in the owner's `access` row at setup, SHALL offer no way to change it in the MVP, and SHALL compute the day boundary from it, so that a tap at 00:02 local belongs to the new day and a tap at 23:58 belongs to the old. | MUST | R-24 | SC-03/setup | unit test (assert the day computed for a set of instants across a DST transition in `Europe/Berlin` matches the specified dates); integration test (set the garden up with a timezone; assert `GET /api/habits` returns it on a second device) |
| **FR-037** | The system SHALL compute the `day` value once, at the moment of the tap, and SHALL send that value with the write, so that a request crossing midnight still records the day the tap occurred on. Whether a habit is already done SHALL be judged against that same `day`. | MUST | R-24 | SC-01/tapped | integration test (send a write whose `day` is the previous date; assert the stored day is that date and not the server's current date); unit test (complete a habit, move the clock past midnight without reloading, tap again; assert a second check-in is sent with the new `day`) |
| **FR-038** | The system SHALL show, in his sheet, which habits are told today, and SHALL NOT display a rolling window, a count per habit, a calendar of marks, or anything about an earlier day. | MUST | R-06 | SC-02/default | manual inspection (tell three habits on each of three days; assert the sheet shows today's three and no other number or mark) |
| **FR-039** | The system SHALL include in the owner state the habits told today only, and SHALL NOT serve the habit history from any endpoint. | MUST | R-06, R-19 | SC-02/default | integration test (record check-ins on five days; assert `GET /api/habits` returns today's ids and no other day or count) |
| **FR-040** | The system SHALL NOT display, in any owner-facing surface, a per-habit count or a lifetime total of habits. | MUST | R-06 | SC-02/default, SC-01/populated | deterministic check (grep the owner-facing serialisers for a count or total field per habit) |
| **FR-041** | The system SHALL keep every check-in that was not taken back in the `checkins` table, for the export. | MUST | R-06, R-30 | — | integration test (tell on ten days, untell one the same day; assert nine rows) |
| **FR-042** | The system SHALL respond `403` to a request for the habit log made with a viewer token, on every path and for every method. | MUST | R-19, D3 | — | integration test (GET `/api/habits` with the viewer token; assert 403 and an empty body) |

### 5.4 The two-player boundary

| ID | Requirement | Priority | Rule | Screen / State | Verification |
|---|---|---|---|---|---|
| **FR-076** | The system SHALL serve the partner's view from exactly one endpoint, `GET /api/garden`. A viewer token SHALL reach that endpoint and `POST` and `DELETE /api/push/subscribe`, and no other. | MUST | R-19, R-22, C17 | SC-04/populated | deterministic check (enumerate the Worker's routes; assert the set that accepts a viewer token is exactly those three) |
| **FR-077** | The system SHALL serialise the garden projection with exactly the fields listed in R-19 and SHALL NOT include any habit id, habit name, check-in, completion date, liter count, balance, seed or flower count, recipe, goal, favour, ticket, wish, or plant id. | MUST | R-19, D3 | SC-04/populated | integration test (fetch `/api/garden` with the viewer token for a seeded garden; assert the key set equals the specified one and no value matches a check-in day (the projection's own `day`, which is today, excepted), a habit id, a habit name or a favour title) |
| **FR-078** | The system SHALL build the garden projection from the `plants` and `yard` tables alone, and the projection query SHALL NOT read the `checkins`, `purse`, `stock`, `found`, `favours` or `favour_menu` table. | MUST | R-19, D3 | — | integration test (instrument the D1 binding; assert the projection's SQL names `plants` and `yard` and no other table) |
| **FR-079** | The system SHALL define the projection response with a Zod schema that has no field capable of holding a habit identifier, so that adding one is a type error. | MUST | R-19, D3 | — | deterministic check (parse the projection schema; assert no field name or type admits a habit id) |
| **FR-080** | The system SHALL serve the garden projection with `Cache-Control: no-store`. | MUST | R-19 | SC-04/populated | integration test (assert the response header on `/api/garden`) |
| **FR-081** | The system SHALL NOT implement any realtime transport: no websocket, no SSE, no long-polling, and no polling interval on the partner's page. | MUST | R-19, C6, D2 | SC-04/populated | deterministic check (grep the source for `setInterval`, `EventSource`, `new WebSocket`, `navigator.sendBeacon`; assert zero hits) |
| **FR-082** | The system SHALL load the partner's garden in a single request, with no second request for the collection or any other data the projection contains. | MUST | R-19, R-01 | SC-04/populated | integration test (count the requests made by a cold load of the partner's route; assert exactly one API request) |
| **FR-083** | The system SHALL NOT update the partner's garden while his page is open. No request that changes the rendered garden MAY be issued without a navigation or an explicit user action. | MUST | R-19, D13 | SC-04/populated | integration test (load the partner's page, wait 60 s, assert no further API request was issued) |
| **FR-084** | The system SHALL NOT expose a write path for the partner into the garden or the habit log. The only rows a viewer token may write are those of `push_subscriptions` made with that token. The `decorations` table SHALL be created by the initial migration and SHALL NOT be written by any request handler in the MVP. | MUST | R-29, D12, C17 | — | deterministic check (grep the Worker source for `INSERT INTO decorations` ; assert zero hits); integration test (sign up and turn off with a viewer token; assert only `push_subscriptions` changed) |
| **FR-085** | The system SHALL render the partner's garden with no count, no liters, no balance and no habit reference of any kind, and with no control that changes the garden. | MUST | R-19, R-22 | SC-04/populated | manual inspection (render the partner's view; assert no numeric count and no control other than the notification ones) |
| **FR-086** | The system SHALL NOT expose the owner's timezone, the owner's check-in dates, the dates a plant was planted, watered, bloomed or gathered, or any part of the purse in the projection. | MUST | R-19 | SC-04/populated | integration test (assert the projection JSON contains no `created_at`, no `planted_on`, no `watered_on`, no `bloomed_on`, no timezone field and no balance) |
| **FR-087** | The system SHALL include in the projection the collection, the two roof colours and the bouquet on his table, so that the partner's view is a complete picture of the garden. | MUST | R-19, R-02 | SC-04/populated | integration test (assert `collection`, `roofs` and `vase` are present for a seeded garden, and that a kind whose only plant has not bloomed is absent from `collection`) |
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
| **FR-071** | The system SHALL send the partner a Web Push notification when a plant kind blooms for the first time, when a bouquet is given, and when a favour is picked, once for each event, and SHALL send no other notification. | MUST | R-22, R-33, R-34, D7 | SC-04/populated | integration test (bloom a new kind, bloom it again, give a bouquet and pick a favour; assert exactly three push sends with the correct event types) |
| **FR-072** | The system SHALL send the push only after the write that caused it has succeeded, and a push failure SHALL NOT fail, roll back, or delay the write. | MUST | R-22, D7 | SC-01/tapped, SC-09/sent | integration test (stub the push send to throw; assert the watering returns 200 and the plant is in bloom, and the pick returns 200 and the ticket exists) |
| **FR-073** | The system SHALL construct the notification payload from the plant kind's display name, or the fixed bouquet sentence, or the favour's own line, with `<base>/g/` as its address, and the payload SHALL NOT contain the viewer token, a habit id, a habit name, a count, a balance, a price, or a date of completion. | MUST | R-22, R-33, D3 | SC-04/populated | integration test (capture the three payloads; assert no field or value matches a habit identifier, a balance or a date) |
| **FR-074** | The system SHALL delete a push subscription whose endpoint returns `404` or `410`, and SHALL NOT retry it. | MUST | R-22, D7 | — | integration test (stub the push service to return 410; assert the subscription row is deleted and the next send skips it) |
| **FR-075** | Where the browser can receive push only once the app is installed, the system SHALL show the partner the install prompt before the push-subscribe action. The partner's pages SHALL link a web app manifest with `display: standalone` and no `start_url`, so the installed app can receive push and opens his link. That manifest SHALL be a static file, because the PWA plugin adds a `start_url` by default. The system SHALL NOT request push permission from a page load without a direct user gesture. | MUST | R-20, R-22, D7, C11 | SC-04/install-prompt | manual inspection (on an iPhone, open the link, add it to the Home Screen and open it from there; assert the garden loads, "Notify me" is offered, and no permission dialog appears unprompted; tap a notification; assert the garden opens) |
| **FR-076a** | The system SHALL NOT send any notification to the owner in the MVP. | MUST | R-26, D7 | — | deterministic check (grep the Worker source for a notification path that selects the owner role; assert zero hits) |
| **FR-076b** | The system SHALL request the push subscription inside a direct user gesture, using `PushManager.subscribe()` with the application's VAPID public key, and SHALL save it with the viewer token. Each viewer token SHALL hold at most one subscription: a new one replaces it, and "Turn off" SHALL delete it. The insert SHALL itself require the token's access row to be live, so a sign-up racing a rotation saves nothing. An owner token SHALL get `403`. | MUST | R-22, D7 | SC-04/install-prompt, SC-04/populated | deterministic check (assert the `subscribe` call is inside an event handler for a click); integration test (subscribe twice; assert one row holding the second address; turn off; assert none; subscribe with the owner token; assert 403) |

### 5.7 The daily loop & offline

| ID | Requirement | Priority | Rule | Screen / State | Verification |
|---|---|---|---|---|---|
| **FR-120** | The system SHALL choose his line once, when the garden is loaded for a day, as the first that applies in the order of R-25, and SHALL NOT use a timer to change it. | MUST | R-25 | SC-01/populated | unit test (for a state matching each of the seven cases and each pair of adjacent cases, assert the line chosen; assert the bouquet line returns on the fourth morning and not the second) |
| **FR-121** | The system SHALL take every line his figure says from the fixed table in design §7.5, each of eight words or fewer and each passing the NFR-010 expression. | MUST | R-25 | SC-01/populated, SC-02/default | deterministic check (extract his lines from the client source; assert each is in the table, has eight words or fewer, and does not match the expression) |
| **FR-122** | The system SHALL NOT have him mention a habit she did not tell him, a day she was away, a number of habits, or a comparison with another day. | MUST | R-25 | SC-01/populated, SC-02/default | manual inspection (read every line in the table against these four cases; open the garden after a week away and assert a plain greeting) |
| **FR-123** | The system SHALL open the application shell when the network is unavailable, served from the service worker's cache. | MUST | R-27, C5 | SC-01/offline | integration test (load the shell with the network disabled after a first visit; assert the shell renders) |
| **FR-124** | The system SHALL show a visible offline banner when the network is unavailable, and SHALL disable the tap targets, because a tap cannot be recorded. | MUST | R-27, D5 | SC-01/offline | manual inspection (go offline; assert the banner is shown and the plots are not tappable) |
| **FR-125** | The system SHALL NOT cache any `/api/*` response in the service worker and SHALL NOT intercept the check-in POST. | MUST | R-27, C5 | — | deterministic check (inspect the built service worker; assert no `respondWith` path matches `/api/` and that no POST is handled) |
| **FR-126** | The system SHALL NOT queue a failed write locally, and a failed write SHALL leave no pending record anywhere in the client. | MUST | R-27, D5 | SC-01/write-failed | integration test (fail a write; assert the client's pending-write set is empty and no outbox row exists) |
| **FR-127** | The system SHALL keep the app shell cache versioned and SHALL invalidate it on activation, so that a deploy is picked up rather than serving a stale bundle. | MUST | R-27, C3 | SC-01/populated | deterministic check (assert the service worker's cache name includes a build-version constant and that the activate handler deletes older caches) |
| **FR-128** | The system SHALL NOT implement a live-updating garden for the owner either; the owner's garden is refreshed from the server on load and on an explicit user action only. When she returns to the page, or taps, after the garden's date has changed, the client SHALL bring the soil, the told habits, the season and his line to the new date from the data it holds, with no request and no timer (R-24). | MUST | R-19, D13 | SC-01/populated | deterministic check (grep the client source for `setInterval`, `EventSource`, `new WebSocket`; assert zero hits); integration test (complete a habit, move the clock past midnight, bring the page back to the front; assert plain soil, moved marks and no API request) |

### 5.8 Settings, export & recovery

| ID | Requirement | Priority | Rule | Screen / State | Verification |
|---|---|---|---|---|---|
| **FR-050a** | The system SHALL keep the viewer's capability link on the owner's device when it is made, and SHALL provide a control that copies it to the clipboard. When the settings sheet opens, the system SHALL check the copy with `GET /api/garden` and delete it on a `401`. On a device with no copy the control SHALL offer to make a new link instead. | MUST | R-20 | SC-03/default | manual inspection (press Copy; assert the clipboard holds a `/g/` URL containing the 26-character token); integration test (rotate from a second device; assert the first deletes its copy and offers a new link) |
| **FR-050b** | The system SHALL show the capability link in full only once, when it is made, and SHALL show it masked everywhere else. No response except the rotation's SHALL carry a viewer token. | MUST | R-20 | SC-03/link-rotated | integration test (call every endpoint after a rotation; assert the token appears in the rotation's response only) |
| **FR-061** | The system SHALL show the export's last run date and the row counts of the exported tables in the settings sheet. | MUST | R-30 | SC-03/default | integration test (assert the export-status endpoint returns the date and the counts) |
| **FR-062** | The system SHALL write the export as eight files — `garden/plants.csv`, `garden/checkins.csv`, `garden/yard.csv`, `garden/purse.csv`, `garden/stock.csv`, `garden/found.csv`, `garden/favours.csv`, `garden/manifest.json` — committed to a Git repository on a daily schedule. | MUST | R-30, D6 | — | deterministic check (assert the scheduled handler writes exactly those eight paths and that the manifest parses) |
| **FR-063** | The system SHALL generate every CSV with a CSV library rather than by string concatenation, and each CSV SHALL have a header row. | MUST | R-30 | — | deterministic check (assert the export imports a CSV writer from `package.json` and that no hand-rolled escape function is used) |
| **FR-064** | The system SHALL include in `manifest.json` the schema version, the export timestamp, the row count per table, and the complete DDL of every table. | MUST | R-30 | SC-03/export-info | integration test (assert the manifest carries all four fields and that the DDL in it parses to the same table set as the migrations) |
| **FR-065** | The system SHALL NOT write the passphrase, the owner token, the owner token's hash, the KDF salt, the viewer token, the viewer token's hash, any push subscription endpoint, or any row of `favour_menu` into the export. | MUST | R-30, R-33, D6 | — | integration test (scan every exported file for those values and for every favour title and line; assert zero occurrences) |
| **FR-066** | The system SHALL run the export from the scheduled handler only, and SHALL NOT run it inside a user-facing request handler. | MUST | R-30, D8 | — | deterministic check (assert the export function is reachable only from the cron handler and not from any route handler) |
| **FR-067** | The system SHALL write the export cumulatively — every row, every run — rather than incrementally. | MUST | R-30 | — | integration test (run the export twice with a new check-in between; assert the second export contains both check-ins) |
| **FR-068** | The system SHALL document the restore procedure as "create the tables from the DDL in `manifest.json`, then load the CSVs", and SHALL NOT implement a restore button. | MUST | R-30, D6 | SC-03/export-info | manual inspection (read the export-info copy; assert it names the manifest DDL and the CSV files) |
| **FR-069** | The system SHALL store the owner's preferences — the audio toggle and the lighting choice — in the owner's device `localStorage` only, and SHALL NOT write them to the server. | MUST | R-23 | SC-03/default | deterministic check (assert no route writes a preference row and that the preferences are read from `localStorage`) |
| **FR-070** | The system SHALL mute all audio by default and SHALL provide a persistent toggle that is remembered across sessions. | MUST | R-23, R-37 | SC-03/default, SC-01/populated | manual inspection (on first load assert no sound plays; enable the toggle; reload; assert the toggle persisted) |

### 5.9 Deferred extension points

| ID | Requirement | Priority | Rule | Screen / State | Verification |
|---|---|---|---|---|---|
| **FR-090** | The system SHALL NOT render the dog, any figure other than the owner's and the partner's avatars, or any decoration in the MVP; the projection schema SHALL contain no field for any of them or for the avatars. The avatars SHALL hold no state that can be lost, and SHALL NOT look or behave differently because of what she did or did not do; what his figure says is governed by R-25. | MUST | R-28, R-29 | SC-01/populated, SC-04/populated | integration test (assert the projection contains no `dog`, `figure`, `avatar` or `decoration` key); manual inspection (compare both avatars after a day with twelve habits and after a week away; assert the same poses and no line about the week) |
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
| **FR-110** | The system SHALL render a loading state on the garden and on the partner's garden while their data is in flight, and SHALL NOT render partial or placeholder data in that state. | MUST | R-23, R-19 | SC-01/loading, SC-04/loading | manual inspection (throttle the network; assert each screen shows a skeleton and no half-populated garden) |
| **FR-111** | The system SHALL render the partner's garden with the same empty state the owner would see when the garden has no plants, and SHALL NOT suggest that the garden is missing, broken, or empty because of a failure. | MUST | R-19, R-27 | SC-04/empty | manual inspection (load the partner's view of a garden with no plants; assert the render matches the owner's empty state) |
| **FR-112** | The system SHALL render the partner's garden's error state as an inline message with a "Try again" action, and SHALL NOT discard the last successfully loaded projection on a transient failure. | MUST | R-27 | SC-04/error | manual inspection (stub a 500 on the projection fetch; assert the message, the action, and the retained content) |
| **FR-113** | The system SHALL show a single "Notifications are off" line when the partner has declined the push permission, SHALL NOT request the permission again, and SHALL NOT degrade the garden in any way. | MUST | R-22, R-26 | SC-04/push-denied | manual inspection (decline the permission; assert the single line, no repeat prompt, and a fully functional garden) |
| **FR-114** | The system SHALL keep his sheet open when telling or untelling a habit fails, SHALL show the habit as it was before the tap, and SHALL show the message of FR-026. | MUST | R-27 | SC-02/write-failed | manual inspection (stub a 500 on the check-in write; assert the habit is unmarked again, the message is shown, and the sheet is still open) |
| **FR-115** | The system SHALL render the settings sheet's setup-error state as an inline message with a "Try again" action, and SHALL retain the entered passphrase in the field. | MUST | R-21, R-27 | SC-03/setup-error | manual inspection (stub a 500 on the setup request; assert the message, the action, and that the passphrase field still holds its value) |
| **FR-116** | The system SHALL render the settings sheet's rotating state while a viewer-link rotation is in flight, SHALL disable the Rotate action for the duration, and SHALL re-enable it if the rotation fails. | MUST | R-20 | SC-03/rotating | manual inspection (throttle the rotation request; assert the action is disabled while it is in flight and re-enabled on failure) |

### 5.11 Shop, plots & paint

| ID | Requirement | Priority | Rule | Screen / State | Verification |
|---|---|---|---|---|---|
| **FR-130** | The system SHALL sell a seed by taking its price from the purse and adding one seed to the bag in one transaction, only when the kind is on sale and the purse holds the price, and SHALL otherwise change nothing. | MUST | R-08, R-31 | SC-05/default | integration test (buy with enough coins, with one coin too few, and a kind not yet on sale; assert one seed and the exact price taken in the first case only) |
| **FR-131** | The system SHALL list in the shop the next plot with its price while one is left, the paint once a recipe is found, and every seed on sale with its liters, the hearts its bloom pays and the number in the bag. An item she cannot pay for SHALL be shown disabled and SHALL NOT be hidden. | MUST | R-08, R-16 | SC-05/default | manual inspection (open the shop with 0 coins; assert every row is present and its action disabled) |
| **FR-132** | The system SHALL open the next plot for the price of R-16, only when the purse holds it, and SHALL NEVER close a plot. | MUST | R-16 | SC-01/tapped, SC-05/default | integration test (open all twelve in turn; assert the twelve prices taken in order and a thirteenth request changes nothing) |
| **FR-133** | The system SHALL paint either roof part in any of the six colours of R-35 for the price in the tuning module, SHALL refuse the colour already on it, and SHALL store the two colours in `yard`. | MUST | R-35 | SC-05/paint | integration test (paint the house roof; assert the price taken and the colour stored; repeat the same colour; assert `409` and no coins taken) |
| **FR-134** | The system SHALL NOT sell anything for real money, SHALL NOT show an advertisement, and SHALL NOT implement a random, timed or limited offer. | MUST | R-31 | — | deterministic check (assert `package.json` contains no payment or advertising SDK; grep the source for `sale`, `discount`, `limited`, `daily offer`) |
| **FR-135** | The system SHALL NOT let any balance fall below zero: every statement that spends SHALL be conditional on the balance, so that two identical purchases arriving together cannot both succeed on coins for one. | MUST | R-31 | — | integration test (send two purchases at once with coins for one; assert one seed and a balance of zero or more) |
| **FR-136** | The system SHALL NOT accept from the client an amount, a price, a reward, a stage or the result of an action. The client SHALL send the action and its subject, and the server SHALL compute everything else from the tuning module. | MUST | R-31 | — | deterministic check (parse the request schemas; assert none has a field for an amount, a price, hearts, coins, liters or a stage) |
| **FR-137** | The system SHALL mark the seeds and flowers of his wish "for him" and list them first in the shop, the planting sheet, the bag and the craft sheet. | MUST | R-34 | SC-05/default, SC-01/planting, SC-07/default | manual inspection (with a wish of three kinds low in the shop's order; assert the three are the first seed rows and carry the mark) |

### 5.12 Gathering & crafting

| ID | Requirement | Priority | Rule | Screen / State | Verification |
|---|---|---|---|---|---|
| **FR-140** | The system SHALL gather a plant only when it is in bloom and only on the owner's action: it SHALL set `plants.gathered_on`, free the plot and add one flower of that kind to the bag in one transaction, and SHALL keep the plant's row. | MUST | R-17 | SC-01/in-bloom | integration test (gather a bud and a bloom; assert only the bloom is gathered, its row remains, and one flower is in the bag; send the gather twice; assert one flower) |
| **FR-141** | The system SHALL offer "Gather and replant" on a plant in bloom, which gathers it and plants a seed of the same kind, buying the seed when the bag has none. When she cannot pay for that seed the action SHALL be disabled. | MUST | R-17 | SC-01/in-bloom | integration test (replant with a seed in the bag, with coins and no seed, and with neither; assert the plot holds a new seedling in the first two cases and the bloom in the third) |
| **FR-142** | The system SHALL craft one seed from two flowers of different families that form a recipe: in one transaction it SHALL take both flowers and the price, add the seed, and record the recipe as found. | MUST | R-10, R-11, R-12 | SC-06/picked | integration test (craft a marigold with a bluebell; assert both flowers and the price are gone, one lantern bell seed is in the bag, and the recipe is in `found`) |
| **FR-143** | The system SHALL reject a craft of two flowers of one family, of a pair that is not a recipe, of a border flower or a crafted flower, of a flower she does not have, or with too few coins, with `409`, and SHALL change nothing in each case. | MUST | R-10, R-12 | SC-06/picked | integration test (attempt each of the five invalid crafts; assert `409` and an unchanged bag and purse each time) |
| **FR-144** | The system SHALL show, before a craft, what the two flowers make — by name for a recipe already found, as "Something new" otherwise — with its price, the liters it will need and the hearts it pays, and SHALL craft only when the owner confirms. | MUST | R-09 | SC-06/default, SC-06/picked, SC-06/empty | manual inspection (pick two flowers of an unfound recipe; assert the name is withheld, the price is shown, and nothing is used until Craft is pressed) |
| **FR-145** | The system SHALL pick a found recipe's two flowers when the owner taps it, SHALL NOT pick her only flower of a kind in his wish, and SHALL state on the confirm step when a flower picked by hand is one. | MUST | R-09, R-34 | SC-06/picked | unit test (with one of each wished flower, assert the recipe picks none of them; with a spare of another kind, assert the spare is picked); manual inspection (pick a wished flower by hand; assert the line) |
| **FR-146** | The system SHALL price a craft at 10 coins plus 10 for each recipe already found, 60 at most, for a recipe not yet found, and at 10 coins for a recipe already found. | MUST | R-12 | SC-06/picked | unit test (assert the price for 0 to 12 recipes found, new and known) |
| **FR-147** | The system SHALL keep the craft sheet open after a craft and show the plant made and that its seed is in the bag. | MUST | R-09 | SC-06/made | manual inspection (craft; assert the sheet is open and names the new plant) |

### 5.13 Hearts, goals, favours & bouquets

| ID | Requirement | Priority | Rule | Screen / State | Verification |
|---|---|---|---|---|---|
| **FR-150** | The system SHALL add hearts only for a bloom, a goal and a bouquet, in the amounts of the tuning module, and SHALL NOT add a heart for a check-in. | MUST | R-18 | SC-01/tapped | integration test (tell twelve habits; assert hearts unchanged; bloom a sunflower; assert four hearts) |
| **FR-151** | The system SHALL check the sixteen goals of R-32 after every action, SHALL pay a goal's hearts once, in the same transaction as the action that met it, and SHALL NEVER remove a goal found. | MUST | R-32 | SC-08/default | integration test (meet "First flower"; assert three hearts once; gather the plant; assert the goal is still found and no hearts were paid twice) |
| **FR-152** | The system SHALL show each goal with its hearts and either that it is found or how far along it is, and SHALL NOT show a date, a time taken, a deadline, or what was not done. | MUST | R-32 | SC-08/default | manual inspection (open Goals with two of three marigolds grown; assert "2 of 3" and the name of the third, and no date) |
| **FR-153** | The system SHALL read the favours from the `favour_menu` table, and SHALL NOT contain a favour's name, price or line in the repository or in any client bundle. | MUST | R-33 | SC-09/default | deterministic check (assert the seed file's path is git-ignored and absent from the tree; grep the built client for the menu's rows in a seeded test database and assert zero hits) |
| **FR-154** | The system SHALL pick a favour only after a confirm step that states its price and that the partner gets a message. In one transaction it SHALL take the hearts, only when the purse holds them, and add a ticket. | MUST | R-33 | SC-09/default, SC-09/confirm | integration test (pick with enough hearts and with one too few; assert a ticket and the exact price taken in the first case only) |
| **FR-155** | The system SHALL show the owner, after a pick, the line the partner's phone shows. | MUST | R-33 | SC-09/sent | manual inspection (pick a favour; assert the sheet quotes the favour's line) |
| **FR-156** | The system SHALL keep a ticket until the owner marks it "It happened", SHALL let her unmark it, SHALL NEVER expire it, and SHALL NOT return hearts spent. | MUST | R-33 | SC-07/default | integration test (pick, advance a year, assert the ticket is unchanged; mark and unmark; assert the hearts are as after the pick) |
| **FR-157** | The system SHALL refuse to load a favour list whose names or lines match a habit's display name or id, or the NFR-010 expression. | MUST | R-33 | — | unit test (run the loader's check over a list containing a habit name and one containing "missed"; assert both are refused) |
| **FR-158** | The system SHALL choose his wish with the rule of R-34, as a pure function of the collection, the bouquets given and the last bouquet, without a random number generator, and SHALL set it only when there is none and the day is later than the day of the last bouquet. | MUST | R-34 | SC-08/default | unit test (simulate a year; assert no wish repeats the bouquet before it, no wish is of one family while three families are in the collection, and every third wish has a crafted kind) |
| **FR-159** | The system SHALL give the bouquet only when the bag holds all three flowers: in one transaction it SHALL take them, add the hearts, store the three kinds in `yard` and clear the wish. It SHALL attach no deadline to a wish. | MUST | R-34 | SC-08/bouquet-ready | integration test (give with two of three; assert `409`; give with three; assert the flowers gone, four hearts, and the vase in the projection) |
| **FR-160** | The system SHALL show his wish in Goals with where each flower stands, and SHALL mark the Goals button when the bouquet is complete, with an accessible name that says so. | MUST | R-34 | SC-08/default, SC-08/bouquet-ready | manual inspection (complete a wish; assert the dot and the accessible name "Goals, his bouquet is ready") |
| **FR-161** | The system SHALL show in the bag her seeds and flowers with counts, her tickets, and the collection. | MUST | R-02, R-17 | SC-07/default | manual inspection (open the bag of a seeded garden; assert the four parts and their counts) |

### 5.14 The guide & feedback

| ID | Requirement | Priority | Rule | Screen / State | Verification |
|---|---|---|---|---|---|
| **FR-170** | The system SHALL give the owner his two gifts once per garden: the coins of the tuning module on request, and one English bluebell seed on request once a plant has bloomed. A second request for either SHALL change nothing. | MUST | R-36 | SC-01/empty, SC-01/populated | integration test (request each gift twice; assert 16 coins and one seed in all; request the seed before any bloom; assert `409`) |
| **FR-171** | The system SHALL compute his guide line from the owner state alone, so that doing a step in any order ends its lesson, and SHALL end the guide at her first craft. Every guide line SHALL be eight words or fewer. | MUST | R-36 | SC-01/empty, SC-01/populated | unit test (assert every line is eight words or fewer; from 400 seeded pseudo-random starts, follow the line's pointer and assert each reaches the first craft) |
| **FR-172** | The system SHALL NOT lock, hide or disable any control because the guide is running. | MUST | R-36 | SC-01/empty | manual inspection (in a new garden, open every sheet before following him; assert each opens and works) |
| **FR-173** | The system SHALL provide a help sheet, reachable at all times, that shows his current line and how the game works, and lets her skip his tips. | MUST | R-36 | SC-10/default | manual inspection (open "?" during the guide; assert the current line, the five lines and "Skip his tips"; skip; assert no further guide line) |
| **FR-174** | The system SHALL keep which lessons she has seen, and the dates his recurring lines were last said, in the owner's device `localStorage` only. | MUST | R-25, R-36 | — | deterministic check (assert no request schema has a field for a lesson or a line) |
| **FR-175** | The system SHALL show a reward moving from where it was earned to its counter, and a counter SHALL NOT show a reward before it has arrived. | MUST | R-37 | SC-01/tapped | manual inspection (bloom a plant with motion on; assert the hearts counter rises when the heart lands, not before) |
| **FR-176** | The system SHALL give every animation a reduced-motion fallback, and no animation SHALL flash more than three times a second, shake the viewport, or repeat until dismissed. | MUST | R-37 | SC-01/tapped | manual inspection (run every action with `prefers-reduced-motion: reduce`; assert the result is shown with no travelling or scaling motion) |
| **FR-177** | The system SHALL say what an action changed in one short message, and SHALL combine the results of "Water all" into one message. | MUST | R-37 | SC-01/tapped | manual inspection (water five plants at once with two blooming; assert one message naming the count, the blooms and their hearts) |

---

## 6. Non-functional requirements

Every NFR names a target with units, a measurement method, and the target platform.

**Reference platforms.**

| Platform | Definition |
|---|---|
| **Reference phone** | A 2021-class handset (Samsung Galaxy A52 or iPhone 12), on a mid-range mobile browser. Measured with Lighthouse mobile emulation (Moto G Power preset) or Chrome DevTools remote debugging. |
| **Slow 4G** | The Lighthouse "Slow 4G" network profile: 1.6 Mbps down, 750 kbps up, 150 ms RTT. |
| **Reference garden** | One garden with 12 habits, 4,000 check-ins, 1,500 plant rows, all twelve plots open and planted, every recipe and goal found, and 40 tickets — about a year at twelve habits a day. |
| **Build-time** | The CI environment in which the artefact is produced; not a device. |

| ID | Requirement | Priority | Bound | Verification method | Platform | Screen / State | Rules |
|---|---|---|---|---|---|---|---|
| **NFR-001** | The system SHALL show the tap's visible result and begin the tap sound within 2,000 ms of the tap, measured from the tap event to the first painted frame that shows it, without a server round trip. | MUST | ≤ 2,000 ms | unit test — stub the network to never resolve, fire the tap, measure `performance.now()` from the handler entry to the first `requestAnimationFrame` callback after the state change; assert ≤ 2,000 ms across 50 taps. | Reference phone | SC-01/tapped | R-23, C9 |
| **NFR-002** | The system SHALL render the garden's meaningful content — the season label, the open plots, and their plants — within 2,500 ms of the start of page load, on Slow 4G, with the app shell already cached. | MUST | ≤ 2,500 ms | deterministic check — Lighthouse mobile emulation, Slow 4G profile, cold cache then warm cache; measure `LCP` for the `/` route. | Reference phone, Slow 4G | SC-01/populated | R-23, C3 |
| **NFR-003** | The partner's garden page SHALL complete its single projection request and render the garden within 2,500 ms of the start of page load, on Slow 4G, with the app shell already cached. | MUST | ≤ 2,500 ms | deterministic check — Lighthouse mobile emulation, Slow 4G profile, warm cache; measure `LCP` for the `/g/:token` route. | Reference phone, Slow 4G | SC-04/populated | R-19, C6 |
| **NFR-004** | The system SHALL complete a check-in write within 1,500 ms measured from the request being issued to the response being received, on Slow 4G, at the reference garden size. | MUST | ≤ 1,500 ms | integration test — issue the write against the real D1 binding at the reference garden size and measure the elapsed time; assert the 95th percentile over 50 requests is ≤ 1,500 ms. | Slow 4G | SC-01/tapped | R-03, R-24 |
| **NFR-005** | The total transferred JavaScript for the application shell SHALL NOT exceed 300 KB gzipped, excluding the lazily-loaded sprite sheets and audio assets. | MUST | ≤ 300 KB gzip | deterministic check — build the production bundle; sum the gzipped size of the entry chunks and all statically imported chunks. | Build-time | — | R-01, D11 |
| **NFR-006** | The total transferred size of all sprite sheets and audio assets SHALL NOT exceed 2 MB, and each individual asset SHALL NOT exceed 200 KB. | MUST | ≤ 2 MB total; ≤ 200 KB each | deterministic check — sum the gzipped sizes of the files under the sprite and audio asset directories; assert the total and per-file bounds. | Build-time | SC-01/populated | R-01, R-23 |
| **NFR-007** | Every interactive control on every screen and state SHALL present a tap target of at least 44 × 44 CSS pixels, measured on its rendered box. | MUST | ≥ 44 × 44 px | deterministic check — render each screen and state in a headless browser at a 390 px viewport and assert the bounding box of every `[role="button"]`, `<button>`, and `<a>` is at least 44 × 44. | Reference phone | SC-01/populated, SC-02/default, SC-03/default | R-23, R-25 |
| **NFR-008** | Text on the garden screen SHALL meet a contrast ratio of at least 4.5:1 against its background, and non-text indicators — the focus ring, the water marks, the told-habit mark — SHALL meet at least 3:1. | MUST | ≥ 4.5:1 text; ≥ 3:1 non-text | deterministic check — compute the contrast ratio for every text token against every background token it is used on, and for every non-text token against the plot background; assert the bounds. | Build-time | SC-01/populated, SC-04/populated | R-01, R-13 |
| **NFR-009** | The system SHALL NOT use pure black (#000000), pure white (#FFFFFF), or pure red (#FF0000) anywhere in its rendered output, including the garden's sprites. | MUST | 0 occurrences | deterministic check — scan the CSS custom properties, the Tailwind theme, and the sprite PNGs' palette for those three exact values; assert zero occurrences. | Build-time | SC-01/populated | R-13, R-23 |
| **NFR-010** | The system SHALL contain no text that expresses a deficit, a failure, or a comparison — a regex over the shipped UI strings covering `behind`, `missed`, `failed`, `streak`, `owe`, `only \d of`, `sorry`, `oops`, `you failed`. | MUST | 0 occurrences | deterministic check — extract every user-visible string from the client source and the locale table; assert the regex has zero matches. | Build-time | SC-01/populated, SC-01/write-failed, SC-02/default | R-04, R-06, R-26, R-27 |
| **NFR-011** | The system SHALL contain no text that names a habit in any surface reachable with a viewer token — the regex covering all twelve habit display names and their ids. | MUST | 0 occurrences | deterministic check — extract the strings reachable from the partner's route bundle and assert the regex has zero matches; assert the projection schema admits no such field. | Build-time | SC-04/populated | R-19, D3 |
| **NFR-012** | The garden's canvas SHALL render at a device-pixel-ratio of at least 2 without smoothing, and the system SHALL NOT apply CSS filters, blurs, or sub-pixel transforms to the sprite layer. | MUST | ≥ 2× DPR; 0 filters | deterministic check — assert `image-rendering: pixelated` is set on the canvas layer and that no `filter` or `blur` declaration applies to it. | Reference phone | SC-01/populated | R-01, D11 |
| **NFR-013** | The main thread SHALL NOT perform a task longer than 50 ms while the garden is rendering its plant set at the reference garden size. | MUST | ≤ 50 ms per task | deterministic check — a `PerformanceObserver` on `longtask` entries during a full render of the garden at the reference garden size; assert no entry exceeds 50 ms. | Reference phone | SC-01/populated | R-01, D11 |
| **NFR-014** | The client's snapshot type SHALL be deeply readonly, and the client SHALL expose exactly one mutation path — `act` — whose optimistic transition MUST roll back on failure. | MUST | 1 mutation path | deterministic check — assert the snapshot type is `readonly` at every level and that no exported function mutates the snapshot other than the one inside `act`. | Build-time | SC-01/tapped | R-23, R-27 |
| **NFR-015** | The system SHALL NOT contain a global client state library. Client state SHALL be a hand-written store module exposed through `useSyncExternalStore`. | MUST | 0 global store libs | deterministic check — assert the dependency list contains no `zustand`, `redux`, `@reduxjs/toolkit`, `@tanstack/react-query`, `jotai`, `mobx`, or `valtio`. | Build-time | — | R-23 |
| **NFR-016** | The type checker SHALL pass with zero errors under `strict`, `exactOptionalPropertyTypes`, and `noUncheckedIndexedAccess`, and the linter SHALL report zero errors. | MUST | 0 errors | deterministic check — `tsc --noEmit` and `eslint` in CI; both must exit 0. | Build-time | — | R-19, R-21 |
| **NFR-017** | The projection leak test SHALL be present in the repository and SHALL assert that a viewer-token response contains no `habit_id`, `created_at` or `day` value of any row in `checkins` — the projection's own top-level `day`, which is always today, excepted — and no field name matching a habit identifier. | MUST | test present and passing | integration test — fetch `/api/garden` with the viewer token, serialise the whole body, and assert the two conditions; the test SHALL be in the CI pipeline from the first commit. | Build-time | SC-04/populated | R-19, C7 |
| **NFR-018** | The idempotency test SHALL be present and SHALL assert that a duplicate `POST /api/checkin` for the same `(habit_id, day)` pays no second liter and no second coins, and creates no second check-in row. | MUST | test present and passing | integration test — assert the check-in count is 1 and the purse is higher by one liter and five coins after two identical posts. | Build-time | SC-01/populated | R-03, C8 |
| **NFR-019** | The system SHALL NOT exceed $0.00 per month at the stated scale of 50 gardens each holding 12 habits, and SHALL NOT have any configuration path that enables a paid tier or an overage meter. | MUST | $0.00/month | deterministic check — compute the daily request count, D1 row reads and row writes, and cron invocations at that scale against the published free-tier limits; assert every figure is inside the limit and that no billing flag exists in the Wrangler configuration. | Build-time | — | R-30, C1 |
| **NFR-020** | The system SHALL remain at $0.00 per month while completely idle, and SHALL consume no billable resource between requests. | MUST | $0.00/month idle | deterministic check — assert the stack contains no Durable Object, no long-lived connection, no scheduled job other than the single daily export, and no billing-enabled configuration. | Build-time | — | R-19, D2 |
| **NFR-021** | The daily export SHALL consume no more than 1 Worker request, and SHALL complete within the Workers free-plan CPU budget of 10 ms per invocation at the reference garden size. | MUST | ≤ 1 request; ≤ 10 ms CPU | integration test — invoke the scheduled handler at the reference garden size and measure the CPU time consumed; assert ≤ 10 ms. | Build-time | — | R-30, D8 |
| **NFR-022** | The system SHALL NOT persist or transmit any personal data beyond the two capability tokens, the check-in timestamps, the plant records, the game state, the private favour list, the garden's timezone name, and the push subscription endpoints. The schema SHALL contain no email, name, phone, or profile field. | MUST | 0 PII columns | deterministic check — parse the migration DDL; assert no column name matches `email`, `name`, `phone`, `profile`, `address` or `birthday`. | Build-time | — | R-21, R-30 |
| **NFR-023** | The application SHALL conform to WCAG 2.1 Level AA for the screens in scope: 1.1.1, 1.3.1, 1.4.3, 1.4.4, 1.4.11, 2.1.1, 2.1.2, 2.4.1, 2.4.3, 2.4.7, 3.2.1, 3.3.1, 3.3.2, 4.1.2. | MUST | WCAG 2.1 AA | manual inspection — automated scan with axe-core (zero violations at AA), plus a manual keyboard-only traversal of every screen and state, plus a manual contrast check on the garden and the habit detail sheet. | Reference phone | SC-01/populated, SC-02/default, SC-03/default | R-23, R-25 |
| **NFR-024** | Every interactive control SHALL be reachable and operable by keyboard alone, with a visible focus indicator, and each plot SHALL be exposed to assistive technology as a button whose accessible name gives the plant and its stage, and each habit as a button whose state says whether it is told today. | MUST | 100 % keyboard-operable | manual inspection — manual keyboard-only traversal of every screen and state; assert every control is reachable, the focus ring is visible, and each plot's accessible name is present and correct. | Any | SC-01/populated | R-23 |
| **NFR-025** | The system SHALL render its content correctly at a viewport width of 320 CSS pixels without horizontal scrolling, and SHALL remain operable at that width. | MUST | 0 horizontal scroll at 320 px | deterministic check — render each route at a 320 px viewport; assert `document.documentElement.scrollWidth <= 320` and that every tap target still satisfies NFR-007. | Reference phone | SC-01/populated, SC-03/default | R-23 |
| **NFR-026** | The system SHALL NOT issue more than 60 API requests per owner per day, excluding the daily export, at the reference usage pattern of one open per day with 12 check-ins, one watering of every plot and 20 other actions. | MUST | ≤ 60 requests/day | deterministic check — count the requests the owner's client issues over a simulated day of 1 load plus 12 check-ins; assert ≤ 20. | Build-time | SC-01/populated | R-23, R-03 |
| **NFR-027** | The system's complete data model SHALL be expressible as the twelve specified tables plus no others, and the DDL in the export manifest SHALL parse to that same table set. | MUST | exactly 12 tables | deterministic check — parse the migrations and the manifest's DDL; assert the table sets are equal and each has 12 members. | Build-time | — | R-19, R-30 |
| **NFR-028** | The system SHALL NOT contain a dependency on a second vendor, and every service it uses SHALL have a permanent card-free free tier with a hard stop at its limit. | MUST | 1 vendor; 0 card paths | deterministic check — assert the dependency list contains no SDK for a paid or metered service, and that the Wrangler configuration sets no billing-enabled flag. | Build-time | — | R-30, R-19 |

---

## 7. Data model

All persistent state lives in one Cloudflare D1 database, on the same Cloudflare
account as the Worker. There is no second store, no KV, no Object Storage, and no
remote service in the data path.

The schema is **twelve tables**, and it is the whole model (NFR-027). Six come from the
first migration. Six were added for the economy on 24 December 2026, one of the first six
was retired, and none was dropped: a migration never drops a table (stack gate G2).

### 7.1 The habit log — owner token only

```sql
-- The habit log. Owner token only. Never serialised into a viewer response.
CREATE TABLE checkins (
  habit_id   TEXT NOT NULL,
  day        TEXT NOT NULL,   -- 'YYYY-MM-DD' in the owner's timezone (R-24)
  created_at INTEGER NOT NULL,-- epoch ms
  PRIMARY KEY (habit_id, day) -- C8 / R-03: the idempotency guarantee
);

-- RETIRED. The earlier habit-to-family mapping. Created by the first migration and
-- left as it is. No code reads or writes it, and it is not exported (FR-012).
CREATE TABLE habit_family (
  habit_id TEXT PRIMARY KEY,
  family   TEXT NOT NULL
);
```

**`checkins` is the habit log.** A row is added when she tells him a habit and removed
when she takes it back the same day (R-03). There is no lifetime-total column, no streak
column, no score. Her app reads today's rows only (R-06); the rest is kept for the export.

**Who can write it.** Only the owner token. There is no code path that writes `checkins`
for a viewer token. The only write a viewer token can make is its own row in
`push_subscriptions` (R-22, R-29 / C17).

### 7.2 The garden — what the partner's projection is built from

```sql
-- The plants. One row per plant ever planted. Never deleted (R-02, R-17).
CREATE TABLE plants (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  plot_id     TEXT NOT NULL,   -- 'plot.01' .. 'plot.12' (R-07)
  kind        TEXT NOT NULL,   -- a plant kind id: 'foxglove-purple', 'lantern-bell', ...
  planted_on  TEXT NOT NULL,   -- 'YYYY-MM-DD'
  water       INTEGER NOT NULL DEFAULT 0,  -- liters it has had; never lowered (R-04)
  watered_on  TEXT,            -- the last day it took a liter; one a day (R-05)
  bloomed_on  TEXT,            -- set with its last liter, never cleared (R-02)
  gathered_on TEXT             -- set when gathered; the plot is then free (R-17)
);
-- One plant standing in a plot at a time.
CREATE UNIQUE INDEX plants_standing ON plants (plot_id) WHERE gathered_on IS NULL;
-- The collection, and the seasons something bloomed in, by index seeks (NFR-019).
CREATE INDEX plants_bloomed_kind ON plants (kind) WHERE bloomed_on IS NOT NULL;
CREATE INDEX plants_bloomed_on ON plants (bloomed_on) WHERE bloomed_on IS NOT NULL;

-- How the yard looks beyond its plants. One row.
CREATE TABLE yard (
  id           INTEGER PRIMARY KEY CHECK (id = 1),
  plots_open   INTEGER NOT NULL DEFAULT 0,       -- 0 to 12, never lowered (R-16)
  roof_house   TEXT NOT NULL DEFAULT 'clay',     -- a colour id (R-35)
  roof_garden  TEXT NOT NULL DEFAULT 'teal',
  vase         TEXT NOT NULL DEFAULT ''          -- the last bouquet: three kind ids, comma-separated (R-34)
);
```

**The stage is not a column.** It is computed from `water` and the liters the kind needs
(R-01), so there is no second copy to fall out of step. Every response carries the
computed stage. The liters a kind needs, its name and its price are constants in the
shared module, not rows.

**No row of `plants` or `yard` can name a habit** (FR-012). Any water grows any plant, so
there is nothing to name.

**Who can write them.** The owner token, through the game's write endpoints. Nothing else.

### 7.3 The economy — owner token only

```sql
-- Her balances and the rest of the owner-only game state. One row.
CREATE TABLE purse (
  id          INTEGER PRIMARY KEY CHECK (id = 1),
  started_on  TEXT NOT NULL,                -- the garden's first day; seasons count from it (R-15)
  water       INTEGER NOT NULL DEFAULT 1 CHECK (water >= 0),
  coins       INTEGER NOT NULL DEFAULT 0 CHECK (coins >= 0),
  hearts      INTEGER NOT NULL DEFAULT 0 CHECK (hearts >= 0),
  gift_coins  INTEGER NOT NULL DEFAULT 0,   -- 1 once his coins are given (R-36)
  gift_seed   INTEGER NOT NULL DEFAULT 0,   -- 1 once his seed is given
  wish        TEXT,                         -- three kind ids, comma-separated, or NULL (R-34)
  bouquets    INTEGER NOT NULL DEFAULT 0,   -- given so far; decides only what he asks for next
  bouquet_on  TEXT                          -- the day of the last bouquet
);

-- The bag: seeds and gathered flowers.
CREATE TABLE stock (
  item   TEXT NOT NULL,     -- 'seed' | 'flower'
  kind   TEXT NOT NULL,     -- a plant kind id
  count  INTEGER NOT NULL CHECK (count >= 0),
  PRIMARY KEY (item, kind)
);

-- Things found once and kept: recipes and goals.
CREATE TABLE found (
  what      TEXT NOT NULL,  -- 'recipe' | 'goal'
  id        TEXT NOT NULL,  -- a crafted kind id, or a goal id
  found_on  TEXT NOT NULL,
  PRIMARY KEY (what, id)
);

-- The favours on offer. Private data: loaded from a file outside the repository (R-33).
CREATE TABLE favour_menu (
  id          TEXT PRIMARY KEY,
  title       TEXT NOT NULL,     -- what she reads
  price       INTEGER NOT NULL CHECK (price BETWEEN 1 AND 99),
  phone_line  TEXT NOT NULL,     -- what his phone shows
  position    INTEGER NOT NULL
);

-- Picked favours: her tickets.
CREATE TABLE favours (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  favour_id  TEXT NOT NULL,
  price      INTEGER NOT NULL,   -- what it cost when picked
  picked_on  TEXT NOT NULL,
  done       INTEGER NOT NULL DEFAULT 0
);
```

**The `CHECK (… >= 0)` constraints are the second lock on FR-135.** The first is that every
statement changes its row only if the row is still as it was read. A statement that would
overdraw fails the transaction either way.

**How a write stays correct when two arrive at once.** The handler reads the owner state,
and the shared rules module decides from it what the action changes. The changes are one
`batch()`, which D1 runs as a transaction. Every update names the values it was decided
from, and is followed by a check that fails the whole transaction when no row changed.
Buying a seed is the model:

```sql
UPDATE purse SET coins = :coins_after WHERE id = 1 AND coins = :coins_before;
UPDATE purse SET water = -1 WHERE changes() = 0;          -- breaks CHECK (water >= 0)
INSERT INTO stock (item, kind, count) VALUES ('seed', :kind, :count_after)
  ON CONFLICT (item, kind) DO UPDATE SET count = :count_after WHERE count = :count_before;
UPDATE purse SET water = -1 WHERE changes() = 0;
```

So of two racing requests one goes through, and the other leaves no trace. That one is
decided again from the new state, up to four times, and then answers `409`. An insert
needs no such values: the primary keys of `checkins` and `found`, and `plants_standing`,
refuse the second one (FR-023).

No check in application code guards a write on its own, and nothing is counted over the
garden's history: every lookup is an index seek, so an action reads a handful of rows in
year ten as on day one (NFR-019).

**Who can write these.** The owner token only. `favour_menu` is written by nothing in the
application: it is loaded by hand from the private file.

### 7.4 The remaining tables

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

### 7.5 Which table belongs to which side of the boundary

| Table | Belongs to | Reachable with a viewer token | Reachable with the owner token |
|---|---|---|---|
| `checkins` | **Habit log** | **Never** — 403 on every path | Today's rows |
| `habit_family` | Retired | Never | Never |
| `plants` | **Garden projection** | Yes, as a projection | Yes |
| `yard` | **Garden projection** | Yes, as a projection | Yes |
| `purse` | **Economy** | **Never** | Yes |
| `stock` | **Economy** | **Never** | Yes |
| `found` | **Economy** | **Never** — the collection is read from `plants` | Yes |
| `favour_menu` | **Economy**, private | **Never** | Yes |
| `favours` | **Economy**, private | **Never** — one favour's line reaches his phone as a push (R-33) | Yes |
| `decorations` | Garden projection (unwritten) | Not applicable — no viewer write path | Yes, when the deferred feature lands |
| `access` | Access control | Never | Yes — the owner's own rows only |
| `push_subscriptions` | Notification delivery | Its own row only: saved and deleted, never returned | Never returned |

**How the separation is kept.** Three times over, in this order:

1. **Authorisation.** Every endpoint but `GET /api/garden` and the two push endpoints
   returns 403 for a viewer token, on every method (FR-042, FR-076).
2. **Schema.** The projection query reads `plants` and `yard` and computes the season.
   Neither table has a habit column or a balance, and the query names no other table
   (FR-078).
3. **Type.** The projection's Zod schema has no field capable of holding a habit
   identifier or a balance, so adding one is a compile error (FR-079).

The asymmetry the research demands is preserved: **the garden follows from what she did,
but what she did cannot be read back from the garden.**

### 7.6 Export format

The daily export writes eight files to a Git repository (R-30):

| File | Rows | Columns |
|---|---|---|
| `garden/plants.csv` | every plant | `id, plot_id, kind, planted_on, water, watered_on, bloomed_on, gathered_on` |
| `garden/checkins.csv` | every check-in | `habit_id, day, created_at` |
| `garden/yard.csv` | one row | `plots_open, roof_house, roof_garden, vase` |
| `garden/purse.csv` | one row | `started_on, water, coins, hearts, gift_coins, gift_seed, wish, bouquets, bouquet_on` |
| `garden/stock.csv` | every seed and flower count | `item, kind, count` |
| `garden/found.csv` | every recipe and goal found | `what, id, found_on` |
| `garden/favours.csv` | every ticket | `id, favour_id, price, picked_on, done` |
| `garden/manifest.json` | one document | `schema_version`, `exported_at`, `row_counts` (per table), `ddl` (the complete DDL of all twelve tables) |

The export is **cumulative** (FR-067) and carries a **schema version**, so a change
of format is detectable rather than silent. The manifest's DDL is what makes the
export restorable: "create the tables from `manifest.json`, then load the CSVs".

**What the export deliberately omits** (FR-065): the passphrase, the owner token,
the owner token's hash, the KDF salt, the viewer token, the viewer token's hash,
every push subscription endpoint, and the **favour list** (`favour_menu`), which is
restored from its own private file. A ticket in the export carries a favour's id and not
its words.

**The owner's preferences** — the audio toggle, the lighting choice, the lessons seen and
the dates of his recurring lines — are **not** in the database and **not** in the export.
They live in the owner's device `localStorage` (FR-069, FR-174).

### 7.7 Client-side state

| Data | Where | Lifetime | Persisted to the server? |
|---|---|---|---|
| The owner token | `localStorage` | Until the user clears it | No — the server holds only its hash |
| The link the notification sign-up was saved with | `localStorage` on the partner's device | Until he turns notifications off | No |
| The viewer token | `localStorage` on the partner's device, and a copy of the link on the owner's | Until the user clears it; the owner's copy goes when the link is replaced or revoked | No — the server holds only its hash |
| The owner state and the projection snapshot | Client memory | Until the next fetch | No |
| Pending writes | Client memory | Until the write is confirmed or rolled back | No — and **never queued** |
| What is picked in the craft sheet | Client memory | Until the sheet closes | No |
| The audio toggle and the lighting choice | `localStorage` | Until changed | No |
| The lessons seen, and when his recurring lines were last said | `localStorage` | Until cleared | No |
| The owner's timezone | `localStorage`, a copy | Set once at setup | Yes — in the owner's `access` row, which is the authority (R-24) |
| The app shell | Service-worker cache | Until the cache version is invalidated | No |

**Deliberately not stored client-side:** the passphrase (never stored at all), any balance
as an authority, any pending-write queue, any offline outbox, and any cached `/api/*`
response (FR-125, FR-126). The shell cache is versioned and invalidated on activation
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
| `GET` | `/api/habits` | owner | The owner state: today's habits, the purse, the bag, the plots, the recipes and goals found, the favours, his wish. The path keeps its first name. |
| `POST` | `/api/checkin` | owner | Tell him one habit for one day. |
| `DELETE` | `/api/checkin` | owner | Take back a habit told today (R-03). |
| `POST` | `/api/water` | owner | Pour one liter on each of the named plots. |
| `POST` | `/api/plant` | owner | Plant a seed from the bag in an empty plot. |
| `POST` | `/api/gather` | owner | Gather a plant in bloom, and optionally replant its kind. |
| `POST` | `/api/shop/seed` | owner | Buy one seed. |
| `POST` | `/api/shop/plot` | owner | Open the next plot. |
| `POST` | `/api/shop/paint` | owner | Paint one of the two roof parts. |
| `POST` | `/api/craft` | owner | Craft a seed from two flowers. |
| `POST` | `/api/gift` | owner | Take one of his two gifts (R-36). |
| `POST` | `/api/bouquet` | owner | Give him the bouquet he asked for. |
| `POST` | `/api/favour` | owner | Pick a favour for hearts. |
| `POST` | `/api/favour/done` | owner | Mark a ticket as happened, or unmark it. |
| `GET` | `/api/garden` | owner **or** viewer | The garden projection. **The only data a viewer token can read.** |
| `POST` | `/api/access/viewer/rotate` | owner | Revoke the current viewer token, if there is one, and issue a new one. Returns the new link once. |
| `POST` | `/api/access/viewer/revoke` | owner | Revoke the viewer token without issuing a new one. |
| `POST` | `/api/push/subscribe` | viewer | Save the partner's push subscription, replacing the one made with the same token. |
| `DELETE` | `/api/push/subscribe` | viewer | Delete the push subscription made with this token. |
| `GET` | `/api/export/status` | owner | The export's last run date and row counts. |
| `GET` | `/api/health` | none | Liveness. Returns `{"ok":true}`. |

There is **no endpoint that lets a viewer token write to the garden, the habit log or the
economy**. The viewer-reachable set is exactly these three: one GET for the garden, and the
two that save and delete his own notification sign-up (FR-076, §10 Q14).

### 8.1 Client → server

Every write names **what** and never **how much** (FR-136). `day` is always the date the
client computed at the tap, in the owner's timezone (R-24).

| Request | Body | Sent when |
|---|---|---|
| `POST /api/setup` | `{ token: string, timezone: string, kdf: string, kdf_salt: string, kdf_iterations: integer, kdf_memory_cost: integer \| null, kdf_parallelism: integer \| null }` | First run, after the passphrase has been derived on the device. `token` is the **derived** owner token; the passphrase is never sent. `timezone` is an IANA zone name. The `kdf` fields are the ones used to derive the token; the two that are Argon2id's own are `null` for PBKDF2. |
| `POST /api/checkin` | `{ habit_id: string, day: string }` | On a tap on a habit not yet told today. `created_at` is set by the server. |
| `DELETE /api/checkin` | `{ habit_id: string, day: string }` | On a tap on a habit told today. `day` must be the garden's current date. |
| `POST /api/water` | `{ plots: string[], day: string }` | On a tap on one plant, or on "Water all". One to twelve plot ids. |
| `POST /api/plant` | `{ plot: string, kind: string, day: string, buy: boolean }` | On "Plant". With `buy: true` the seed is bought and planted in one transaction (FR-011). |
| `POST /api/gather` | `{ plot: string, day: string, replant: boolean }` | On "Gather" or "Gather and replant" (FR-141). |
| `POST /api/shop/seed` | `{ kind: string }` | On a seed's buy action. |
| `POST /api/shop/plot` | — | On the next plot's sign or its row in the shop. |
| `POST /api/shop/paint` | `{ part: 'house' \| 'garden', color: string }` | On a colour. |
| `POST /api/craft` | `{ a: string, b: string }` | On "Craft". Two kind ids. |
| `POST /api/gift` | `{ which: 'coins' \| 'seed' }` | On a tap on him while the guide offers a gift. |
| `POST /api/bouquet` | `{ day: string }` | On "Give it to him". |
| `POST /api/favour` | `{ favour_id: string, day: string }` | On "Yes, spend". |
| `POST /api/favour/done` | `{ id: integer, done: boolean }` | On "It happened" or "Undo". |
| `POST /api/access/viewer/rotate` | — | On "Rotate link". |
| `POST /api/access/viewer/revoke` | — | On "Revoke link". |
| `POST /api/push/subscribe` | `{ endpoint: string, p256dh: string, auth: string }` | On the partner pressing "Notify me", inside a direct user gesture. `endpoint` must be an `https:` URL. |
| `DELETE /api/push/subscribe` | — | On the partner pressing "Turn off". The token says which sign-up. |

### 8.2 Server → client

| Response | Body | When |
|---|---|---|
| `GET /api/setup` | `{ kdf: null }` before setup; after it `{ kdf: string, kdf_salt: string, kdf_iterations: integer, kdf_memory_cost: integer \| null, kdf_parallelism: integer \| null }` | When the owner's app opens on a device with no owner token. Sent `no-store`. |
| `POST /api/setup` | `{ ok: true }` | On a successful setup. |
| `GET /api/habits` | The owner state, as below. | On the owner's garden load. Sent `no-store`. |
| Every game write (`/api/checkin` to `/api/favour/done`) | `{ ok: true, state, events }` | On success. `state` is the whole owner state after the action, and replaces the client's optimistic one. `events` lists what happened, in order, so the client can confirm what it already showed: `told`, `untold`, `watered`, `bloomed` (with its hearts), `planted`, `gathered`, `bought`, `plot`, `painted`, `crafted`, `goal`, `gift`, `bouquet`, `picked` (with the line his phone shows). |
| `GET /api/garden` | The projection, exactly as specified in R-19. | On any garden load. Owner **or** viewer token. |
| `POST /api/access/viewer/rotate` | `{ link: string }` | On a successful rotation. **Returned exactly once** (FR-053). |
| `POST` / `DELETE /api/push/subscribe` | `{ ok: true }` | On success. Deleting a sign-up that is already gone succeeds too. |
| `GET /api/export/status` | `{ exported_at: string, row_counts: { plants: integer, checkins: integer, stock: integer, found: integer, favours: integer } }` | On the settings sheet's export section. |
| `GET /api/health` | `{ ok: true }` | On a liveness probe. |

**The owner state.** Owner token only:

```jsonc
{
  "owner": { "timezone": "Europe/Berlin" },
  "started_on": "2026-12-20",                   // the garden's first day; seasons count from it
  "day": "2026-12-24",
  "season": "spring",
  "today": ["core.read", "bonus.stretch"],     // habits told today; nothing older
  "purse": { "water": 3, "coins": 25, "hearts": 7 },
  "plots": [                                    // the open plots, in order
    { "id": "plot.01", "plant": { "kind": "marigold-french", "water": 1, "watered_today": true, "stage": "bud" } },
    { "id": "plot.02", "plant": null }
  ],
  "roofs": { "house": "clay", "garden": "teal" },
  "seeds": { "bluebell-english": 1 },
  "flowers": { "marigold-french": 2 },
  "collection": ["marigold-french"],            // kinds that have bloomed
  "seasons": ["spring"],                        // seasons something has bloomed in (R-32)
  "recipes": [],                                // crafted kinds found
  "goals": ["first-bloom"],
  "gifts": { "coins": true, "seed": false },
  "wish": null,                                 // three kind ids, or null
  "vase": [],
  "favours": [{ "id": "f1", "title": "…", "price": 8 }],
  "tickets": [{ "id": 1, "favour_id": "f1", "picked_on": "2026-12-20", "done": false }]
}
```

What the shop sells, what a craft costs, how far along each goal is and which plants can
take water are **not** in the body: the client computes them from this state with the
shared rules module, as the server does.

**The projection body, field by field** (R-19). This is the whole of what the
partner's client receives:

```jsonc
{
  "season": "spring",              // 'spring'|'summer'|'autumn'|'winter'
  "day": "2026-12-24",             // the owner's current date — the only date present
  "plots": [
    {
      "id": "plot.01",
      "open": true,
      "plant": {                   // null on an empty or unopened plot
        "kind": "plant",           // the element type; reserved for later elements (FR-093)
        "plant": "foxglove-purple",
        "stage": "bud"
      }
    }
  ],
  "roofs": { "house": "clay", "garden": "teal" },
  "vase": ["marigold-french", "bluebell-english", "lantern-bell"],
  "collection": ["marigold-french", "bluebell-english", "lantern-bell"]
}
```

**What is not in that body, and must never be:** a habit id, a habit label, a
check-in, a completion date, a "told today" flag, liters, a "watered today" flag, a plant
id, a balance, a seed or flower count, a recipe, a goal, a favour, a ticket, his wish, the
owner's timezone, or the owner's identity. The projection is built from `plants` and
`yard` alone (FR-078).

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
| `409` | `conflict` | A game action the rules do not allow in the garden's current state: too few coins, hearts or liters, a plant already watered today, a plot that is not empty, a pair that does not mix, a habit whose liter is spent, a gift already given. Also a setup when a garden already exists (FR-046). | For a setup, the recovery screen (SC-03/recovery). For a game action, the optimistic step is rolled back, the owner state is refetched, and one plain line says what was in the way. |
| `429` | `rate_limited` | The Workers daily quota has been hit (Error 1027) or the client has exceeded a local retry budget. | "The garden is busy. Try again later." — **never** "you have used your quota". |
| `500` | `internal_error` | An unexpected server failure. | SC-01/error with a "Try again" action. |

**Error bodies never contain** a stack trace, a SQL fragment, an internal
identifier, a row count, or a hint about whether a garden exists (FR-106, FR-108). The one
exception is the `409` to a second setup, which says no more than `GET /api/setup` does.

A `409` to a game action is rare by construction: the client applies the same rules
before it sends, so it does not offer what the server would refuse. It happens when two
devices are open, or a request is repeated.

### 8.4 Protocol invariants

1. **The client never sends a timestamp that matters.** `created_at` is the
   server's. The client sends only the `day` it computed, and it computes it once
   at the tap (R-24, FR-037).
2. **The client never sends an amount or a result.** It sends the action and its
   subject — a habit, a plot, a kind — and the server decides what is paid, what is
   taken, what grows and what is found (R-31, FR-136). A client that chose its own
   reward would make the purse client-controlled and the export non-authoritative.
3. **The server never accepts a client-supplied balance, stage, price or goal.**
4. **Every game write is one transaction of conditional statements** (§7.3), so a
   repeated or racing request cannot pay twice or spend below zero (FR-135).
5. **Every request carries its token in an `Authorization: Bearer <token>` header**,
   never in a query string, so that the owner token cannot leak through a
   referrer, a proxy log, or a shared URL (FR-055, FR-056). The **viewer** token is
   the exception, because it is *designed* to be in a URL. Its holder can see the garden and
   can replace or delete the partner's notification sign-up, and nothing else.
6. **Every request body is validated with the shared Zod schema before any handler
   logic runs** (FR-100), and every query is parameterised — no interpolation.
7. **The projection and the owner state are never cached** (`Cache-Control: no-store`),
   and the static app shell is cached normally (FR-080).
8. **No write is ever intercepted by the service worker** (FR-125).

---

## 9. Constraint collisions

Every rule was checked against the hard constraints: **$0.00/month permanently,
including while idle (C1, C2)**, **no app store (C3)**, **no accounts (C4)**, **the
habit log never leaves her side (C7)**, **check-ins idempotent per
(habit, date) (C8)**, **the tap does not wait for the server (C9)**, **history is
recoverable from a plain export (C10)**, **no realtime transport (C6)**, **the
partner writes nothing to the garden (C17, C18)** — plus the product's own hard
constraints: **no score, no streak, no variable-ratio reward, no decay, no death, and no
shame state** (habit research §6).

Four genuine collisions were found when the economy loop was adopted on 24 December
2026. None is fatal. Each was decided by the owner and is recorded in §10.

### CC-1 — "There is no currency" vs. an economy of water, coins and hearts

**The conflict.** Habit research §6.1 puts a currency first among its anti-patterns: a
spendable reward invites optimising, turns intrinsically rewarding habits into paid work
(§6.7), and creates something that can run out. The first version of this document
followed it to the letter: "no currency, no score, and no streak". The economy loop has
three currencies, a shop and a price list.

**The nearest workable alternative (adopted).** The currencies are kept, and what the
research was protecting is written into the rule that defines them (R-31): nothing
expires, nothing decays, nothing is random or timed, nothing is bought with money, no
balance goes below zero, and no score or streak exists. Every habit pays the same
(R-06), so there is no best habit. Hearts, the currency that buys something real, never
come from a habit directly (R-18).

**Cost of the difference.** The research's central warning stands unanswered by argument:
it is answered only by trying. She may come to tap habits for coins rather than record
what she did, and a mis-tap now pays. The M0 gate is therefore run again on the economy
prototype before anything is built, and the 66-day trial watches for it. If the economy
reads as wages, the fallback is the earlier loop, which this document's history keeps.

**Alternative rejected.** Keeping the garden-only loop and adding only decoration. The
owner judged it too thin to return to: one tap, one plant, nothing to decide.

### CC-2 — "One tap records a habit" (C12) vs. a sheet behind his figure

**The conflict.** The stack's C12 and the first R-23 required that a habit be recorded
with one tap from the garden, because each extra step loses recordings. In the economy
loop the habits are in a sheet she opens by tapping him. The first habit of a visit is
two taps.

**The nearest workable alternative (adopted).** One tap **per habit** inside the sheet, with
no confirm and no submit (FR-020), and the sheet stays open, so twelve habits are
thirteen taps. A mis-tap is undone by the same tap (R-03).

**Cost of the difference.** One more tap per visit, and the habits are no longer visible on
the garden itself. A day on which she opens the app and does not tap him records nothing.

**Alternative rejected.** Twelve habit buttons on the garden. They would crowd a yard that
now also carries twelve plots, a purse and a bar, and they would put habit names on the
one screen whose layout the partner shares.

### CC-3 — "The partner sees the garden, never the habits" vs. favours that reach his phone

**The conflict.** The two-player boundary (habit research §8.2, D3) lets the partner see
the garden and nothing that reports on her. A favour is bought with hearts, hearts come
from blooms, blooms come from water, and water comes from habits. A message to him each
time she picks one tells him, at a distance, that she has been doing her habits.

**The nearest workable alternative (adopted).** His phone gets the favour's own line and
nothing else (R-33): no balance, no price, no habit, no count. His page is unchanged and
shows no favour. The purse never leaves her side (R-19). The link between a favour and
her habits is three steps long and carries no number.

**Cost of the difference.** He learns roughly how often she picks a favour, which he did
not learn before. The favour's line is free text that reaches his phone, the only such
text in the system, so the list is checked against the habit names before it is loaded
(FR-157).

**Alternative rejected.** Showing her tickets on his page. It would be a second thing his
link can read and a standing list of what he has yet to do.

### CC-4 — "Nothing is ever lost" vs. flowers that are used up

**The conflict.** The first version promised that nothing in the garden is ever consumed:
a cross kept both parents and no plant ever left its plot. The economy has her gather a
plant out of its plot, and crafting and bouquets use flowers up.

**The nearest workable alternative (adopted).** The promise is narrowed to what it was
for: **nothing is taken from her**. Only her own action removes anything, the app says
what will be used before she confirms a craft (R-09), a recipe never takes a flower kept
for his bouquet, and what she has *found* — the collection, the recipes, the goals — never
shrinks (R-02, R-32). Every plant's row is kept (R-17).

**Cost of the difference.** She can spend flowers she later wants, and the bag can fill
with flowers she has no use for. Testing found both; the first is answered by the confirm
step and the "for him" marks, the second by bouquets.

**Alternative rejected.** Crafting that keeps its flowers. A flower would have one use,
its recipe's first find, and the game would be over when the twelfth was found.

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

**Answered by the product owner up to 24 December 2026 — the economy loop.** A
throwaway prototype (`docs/economy-prototype/`) replaced the garden-only loop with water,
coins, hearts, a shop, crafting, goals and favours. The owner then adopted it into this
document.

| # | Question | Options | Decision | What it means |
|---|---|---|---|---|
| **Q17** | **Does the economy loop replace the garden-only loop as the MVP?** Decided 24 December 2026. | Replace the MVP loop / make it the phase after the MVP | **Replace the MVP loop.** | Areas 1 to 5 and 9 of §3 are the economy's rules. The M0 gate is run again on the economy prototype. §9 CC-1 records what this costs. |
| **Q18** | **How much of the prototype is in the MVP?** Decided 24 December 2026. | Everything / the core now and bouquets, paint and the heavier feedback later | **Everything in the prototype.** | Bouquets (R-34), roof paint (R-35), the guide (R-36) and the feedback (R-37) are MVP requirements. |
| **Q19** | **What reaches the partner when she picks a favour?** Decided 24 December 2026. | A push message only / a push and a list on his page / nothing | **A push message only.** | R-33. His page still shows only the garden. |
| **Q20** | **Do habits keep their own plants and the "5 of the last 7" window?** Decided 24 December 2026. | As in the prototype / keep the window too | **As in the prototype:** twelve equal habits, no window, no habit-to-plant link. | R-06, R-07. `habit_family` is retired. |
| **Q21** | **Are coins and hearts one currency or two?** Decided while the prototype was specified. | One / two | **Two:** coins for the garden, hearts for favours. | R-31. Hearts come from blooms and goals, never from a habit (R-18). |
| **Q22** | **May the game end?** Decided while the prototype was tested, after a round showed coins losing their use once everything was found. | Yes / no | **No.** | He asks for bouquets without end (R-34) and roofs can be repainted (R-35). |
| **Q23** | **Do flowers and seeds get used up, and does crafting cost coins?** Decided while the prototype was built. | No / yes | **Yes.** | R-11, R-12. A new garden starts with one liter, no coins and no open plot (R-31). |
| **Q24** | **How long should a mid-priced favour take?** Decided while the prototype was tested. | Leave the prices / raise one | **About three days of steady play for the one the owner named.** | Its price was raised to match. The favour list itself stays out of this repository (R-33). |
| **Q25** | **Should he teach the game?** Decided while the prototype was built. | No tutorial / he guides her | **He guides her,** with gifts for her first plot and seed. | R-36. |
| **Q26** | **Which notifications does the partner get?** Set as a default when the loop was adopted, 24 December 2026; open to change. | Every bloom / a kind's first bloom, a bouquet and a favour | **A kind's first bloom, a bouquet, and a favour.** | R-22. With plants she buys by the handful, a push for every bloom would be several a day. |
| **Q27** | **Where does the favour list live?** Set as a default when the loop was adopted, 24 December 2026; open to change. | In the code / in the database, loaded from a private file | **In the database, from a file outside the repository.** | R-33, FR-153. The repository is public. |

Q5, Q6, Q9, Q12 and Q13 were answered for the garden-only loop. Q17 to Q23 supersede them:
the evening wind-down, the hybrid colours, the rolling window and the cross on one plot
are no longer part of the product.


---

## 11. Proposed additions

**Out of scope for the MVP.** Listed so they are not lost, not as requirements. One
line each, with the rule that would have to be written for it.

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
  garden surface (R-07 fixes the positions today). The research's §9.5 treats naming and arranging as the
  *qualitative signal* that the garden is being tended rather than operated, so
  this is the feature that would move that metric. It needs a placement model and
  a second write path.
- **A catalogue screen** — every plant in the game, showing what has been found and
  what has not. The MVP's collection shows the kinds found and nothing for the rest.
- **Gather all, and a look at yesterday** — two comforts the owner passed over when the
  prototype's small comforts were chosen on 24 December 2026.
- **A favour list she can edit in the app** — today it is loaded from a private file
  (R-33). It needs a write path and a rule for what a favour may say.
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
| Garden, plants & watering | 20 | 20 | 0 | 0 |
| Telling him | 11 | 11 | 0 | 0 |
| The habit log | 8 | 8 | 0 | 0 |
| The two-player boundary | 13 | 13 | 0 | 0 |
| Access, tokens & the passphrase | 17 | 17 | 0 | 0 |
| Notifications | 7 | 7 | 0 | 0 |
| The daily loop & offline | 9 | 9 | 0 | 0 |
| Settings, export & recovery | 12 | 12 | 0 | 0 |
| Deferred extension points | 4 | 4 | 0 | 0 |
| Error handling & edge states | 17 | 17 | 0 | 0 |
| Shop, plots & paint | 8 | 8 | 0 | 0 |
| Gathering & crafting | 8 | 8 | 0 | 0 |
| Hearts, goals, favours & bouquets | 12 | 12 | 0 | 0 |
| The guide & feedback | 8 | 8 | 0 | 0 |
| **Functional total** | **154** | **154** | **0** | **0** |
| Non-functional | 28 | 28 | 0 | 0 |
| **Grand total** | **182** | **182** | **0** | **0** |

**Why there are no SHOULD or MAY requirements.** RFC 2119's SHOULD means "required
unless it violates a hard constraint". Every requirement in this document is either
(a) required for the garden to be correct, safe, or usable, or (b) required for the
product to be auditable against this document. Nothing here is a nice-to-have that a
hard constraint would excuse. The genuinely optional items — the
partner's decorations, naming and arranging — are recorded in §11 as additions and
in §10 as answered owner decisions, not as MAY requirements, because a MAY
requirement with no owner and no verification is a placeholder.

### 12.2 Coverage by screen

| Screen | Requirements | Requirement IDs |
|---|---|---|
| SC-01 The garden | 62 | FR-001 – FR-006, FR-008 – FR-011, FR-015 – FR-018, FR-021, FR-022, FR-025, FR-026, FR-028, FR-037, FR-040, FR-070, FR-072, FR-090, FR-107, FR-109, FR-110, FR-120 – FR-124, FR-126 – FR-128, FR-132, FR-137, FR-140, FR-141, FR-150, FR-170 – FR-172, FR-175 – FR-177, NFR-001, NFR-002, NFR-004, NFR-006 – NFR-010, NFR-012 – NFR-014, NFR-018, NFR-023 – NFR-026 |
| SC-02 Tell him | 15 | FR-020, FR-023, FR-025, FR-027, FR-029, FR-030, FR-038 – FR-040, FR-114, FR-121, FR-122, NFR-007, NFR-010, NFR-023 |
| SC-03 Settings & about | 27 | FR-036, FR-043, FR-044, FR-046 – FR-050, FR-050a, FR-050b, FR-051, FR-053 – FR-055, FR-057 – FR-059, FR-061, FR-064, FR-068 – FR-070, FR-115, FR-116, NFR-007, NFR-023, NFR-025 |
| SC-04 The partner's garden | 31 | FR-001, FR-002, FR-016, FR-052, FR-071, FR-073, FR-075, FR-076, FR-076b, FR-077, FR-080 – FR-083, FR-085 – FR-088, FR-090, FR-093, FR-102, FR-103, FR-108, FR-110 – FR-113, NFR-003, NFR-008, NFR-011, NFR-017 |
| SC-05 Seed shop | 6 | FR-019, FR-130 – FR-133, FR-137 |
| SC-06 Craft | 6 | FR-142 – FR-147 |
| SC-07 Bag | 3 | FR-137, FR-156, FR-161 |
| SC-08 Goals | 5 | FR-151, FR-152, FR-158 – FR-160 |
| SC-09 Favours | 4 | FR-072, FR-153 – FR-155 |
| SC-10 How it works | 1 | FR-173 |

The counts double-count deliberately: a requirement that touches two screens is
counted against both, and the authoritative mapping is the `Screen / State` column
in §5. The build script verifies every count in this table against the
requirement tables, so it cannot go stale.

### 12.3 Coverage by rule

Every one of the 37 rules is implemented by at least one requirement. The rules with the
**fewest** are single behaviours with a single rule each, such as R-14 (winter changes
nothing) and R-15 (the season is a pure function of two dates). The rules with the
**most** are R-19, R-21, R-23, R-27 and R-30 — the projection boundary, the access model,
the daily loop, the failure model, and the durability path — which is where the
specification deliberately spends its detail.

| Rule | Requirements |
|---|---|
| R-01 | FR-002, FR-082, NFR-005, NFR-006, NFR-008, NFR-012, NFR-013 |
| R-02 | FR-004, FR-007, FR-087, FR-161 |
| R-03 | FR-023, FR-024, FR-027, NFR-004, NFR-018, NFR-026 |
| R-04 | FR-005, FR-006, FR-015, NFR-010 |
| R-05 | FR-003, FR-008, FR-018 |
| R-06 | FR-014, FR-029, FR-038 – FR-041, NFR-010 |
| R-07 | FR-001, FR-009 – FR-011, FR-013 |
| R-08 | FR-011, FR-019, FR-019a, FR-130, FR-131 |
| R-09 | FR-144, FR-145, FR-147 |
| R-10 | FR-142, FR-143 |
| R-11 | FR-142 |
| R-12 | FR-142, FR-143, FR-146 |
| R-13 | FR-017, NFR-008, NFR-009 |
| R-14 | FR-017 |
| R-15 | FR-016, FR-088 |
| R-16 | FR-131, FR-132 |
| R-17 | FR-140, FR-141, FR-161 |
| R-18 | FR-004, FR-150 |
| R-19 | FR-012, FR-018, FR-039, FR-042, FR-076 – FR-083, FR-085 – FR-088, FR-100 – FR-102, FR-104 – FR-106, FR-110, FR-111, FR-128, NFR-003, NFR-011, NFR-016, NFR-017, NFR-020, NFR-027, NFR-028 |
| R-20 | FR-050, FR-050a, FR-050b, FR-051 – FR-054, FR-075, FR-103, FR-108, FR-116 |
| R-21 | FR-043 – FR-049, FR-055 – FR-059, FR-102, FR-115, NFR-016, NFR-022 |
| R-22 | FR-071 – FR-076, FR-076b, FR-085, FR-113 |
| R-23 | FR-020 – FR-022, FR-028, FR-069, FR-070, FR-110, NFR-001, NFR-002, NFR-006, NFR-007, NFR-009, NFR-014, NFR-015, NFR-023 – NFR-026 |
| R-24 | FR-035 – FR-037, NFR-004 |
| R-25 | FR-030, FR-120 – FR-122, FR-174, NFR-007, NFR-023 |
| R-26 | FR-076a, FR-113, NFR-010 |
| R-27 | FR-025, FR-026, FR-107, FR-109, FR-111, FR-112, FR-114, FR-115, FR-123 – FR-127, NFR-010, NFR-014 |
| R-28 | FR-090, FR-092, FR-093 |
| R-29 | FR-084, FR-090 – FR-092 |
| R-30 | FR-041, FR-061 – FR-068, NFR-019, NFR-021, NFR-022, NFR-027, NFR-028 |
| R-31 | FR-013, FR-014, FR-019a, FR-130, FR-134 – FR-136 |
| R-32 | FR-151, FR-152 |
| R-33 | FR-065, FR-071, FR-073, FR-153 – FR-157 |
| R-34 | FR-071, FR-137, FR-145, FR-158 – FR-160 |
| R-35 | FR-133 |
| R-36 | FR-170 – FR-174 |
| R-37 | FR-022, FR-070, FR-175 – FR-177 |

### 12.4 Gap analysis

| Gap category | Count | Notes |
|---|---|---|
| Requirements with no owning screen | 0 | Every requirement names at least one screen and state, or is explicitly screen-independent and marked `—`. |
| Requirements with no verification method | 0 | Every requirement names one of the four methods. |
| Screens with no requirements | 0 | All ten screens own requirements. |
| Rules with no requirements | 0 | All 37 rules are implemented. |
| Screen states with no owning requirement | 0 | Every state in §4.2 appears in a requirement's `Screen / State` cell. |
| Requirements with no rule | 0 | Every requirement cites a rule. |
| Requirements with no RFC 2119 keyword | 0 | Asserted by the build script. |
| Duplicate requirement IDs | 0 | Asserted by the build script. |
| Rules awaiting a decision | 0 | All 37 rules are decided in §3; the 27 owner questions in §10 were answered between 20 and 24 December 2026. |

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
