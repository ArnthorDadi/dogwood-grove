# Pillars and experience goals — Dogwood Grove

> **Amended 2026-12-24.** The owner replaced the garden-only loop with the economy
> loop (FRD §10 Q17): water, coins, hearts, a shop, crafting, goals and favours. This
> page was written for the earlier loop. Where it rules out a currency or a shop, or
> names the 7-day window, varieties and crosses, FRD R-31 and §9 CC-1 now decide: the
> economy is allowed, and what stays ruled out is anything that expires, decays, is
> random or timed, is bought with money, or keeps a score or streak.

**Status: draft.** Everything here is distilled from decisions already made in the
habit research and the FRD; nothing new is decided. Lock it once the owner agrees,
then change it only by a recorded decision. If a pillar and an FRD rule ever
disagree, one of them is wrong: raise it. The FRD stays the contract (`AGENTS.md`).

**What this page is for.** It is the short filter. Before a feature, a later layer
(the dog, the people, reminders) or a "small improvement" is specced, it must name
the pillar it serves and break none. Why a page like this matters more than page
count: [`PROJECT-DOCS-RESEARCH.md`](../research/project-docs-research/PROJECT-DOCS-RESEARCH.md) §2.3–§2.4.

---

## Who it is for

- **Her.** One adult, on her phone, often in the evening. The design question is a
  bad Tuesday: tired, no motivation, and the cost of opening the app must still be
  one tap, with a reason to come back tomorrow (habit research §1).
- **Him.** A witness, not a player. He sees a garden that is a consequence of her
  days, never a scorecard of them (habit research §1, §8).

## The one sentence

> A habit tracker rewards the act of recording. Dogwood Grove rewards the act itself,
> with a garden that only ever grows.

---

## The four pillars

### 1. The tap is the habit

One tap records the habit, and the garden answers at once. Growth follows the
behaviour, not the button, and there is nothing to spend, earn or optimise.

- **Rules out:** currency, points, scores, shops, variable-ratio rewards, confirm
  dialogs, a log tab, anything that turns the garden into a ledger.
- **Ask of any feature:** does this reward doing the habit, or reward using the app?
- **Grounded in:** habit research §1, §3, §6.1, §6.2, §10; FRD R-05, R-23; invariant 8.

### 2. Nothing is ever lost

A missed day costs nothing. Plants never shrink, die or disappear. Progress is
"N of the last 7", which shows recovery rather than failure.

- **Rules out:** decay, streaks, resets, lifetime totals, shame states, deficit
  wording, red, anything that summarises her absence.
- **Ask of any feature:** after a week away, does she come back to the same garden
  or to a reproach?
- **Grounded in:** habit research §6.3, §6.4; FRD R-04, R-06; design §8 (no
  "while you were away" reveal); invariants 8, 12.

### 3. Calm and known

The garden behaves the same way every day. No surprises, no timers, no alarms, no
fanfare. Soft colour, small motion, sound off until she wants it.

- **Rules out:** randomness, rarity tiers, drop rates, countdowns, daily quotas,
  confetti, shake or flash, urgency copy, reminders that say she is short of anything.
- **Ask of any feature:** would this make the evening visit any less restful?
- **Grounded in:** habit research §6.2, §6.5, §7.4 (cozy principles); FRD R-08
  (deterministic variety); design §3, §8; invariants 9, 11, 12.

### 4. A garden to witness, not a scorecard to read

He sees what grew, never what she did or didn't do. Sharing should feel like
warmth, not surveillance, and nothing is competitive.

- **Rules out:** any habit name, count or date on his side; leaderboards; comparing;
  him coaching or nagging; realtime watching.
- **Ask of any feature:** if he saw this, would she feel watched?
- **Grounded in:** habit research §1, §6.6, §8.2, §8.4; FRD R-19, R-22; invariants
  1, 2, 3, 13.

---

## Experience goals (MDA)

Aesthetics from Hunicke, LeBlanc & Zubek's MDA framework (2004). Designers build from
mechanics up; players feel the aesthetics first, so these are the targets the
mechanics answer to.

| Aesthetic | Target | Mechanics that produce it | Dynamic we expect |
|---|---|---|---|
| **Submission** (pastime, ritual) | **Primary** | One-tap record; fixed plots; 7-day window; four discrete stages | A short daily visit; the garden a little further along each morning |
| **Discovery** | Secondary | Varieties in a fixed order (R-08); crosses offered at maturity (R-09–R-12); seasons (R-13); bonus plots unlocked by first completion (R-16) | Something new to notice every few days, without chance |
| **Fellowship** | Secondary, for him | Garden projection (R-19); notification when a hybrid is made or an in-season plant blooms (R-12, R-22) | He opens the link, and they talk about the garden, not the habits |
| **Sensation** | Supporting | Pixel art at integer scale; cross-fades; optional planting sound | Pleasant to look at in any light, never loud |
| **Expression** | Watch, don't build | Nothing in the MVP (placement is FRD §11) | If she names, arranges or shows off plants anyway, the garden is being tended (habit research §9.5) |

**Not targeted:** *Challenge* (there is no fail state, by pillar 2). *Fantasy* and
*Narrative* wait for the dog and the people layers (FRD R-28), which only come once
the loop works on its own.

## The canvas, in one table

Morrison's Game Design Canvas (2011) boxes, filled in from existing decisions.

| Box | Dogwood Grove |
|---|---|
| Core experience | A short evening visit to a garden that reflects her week |
| Base mechanics | Tap a plot → seedling → sprout → bud → bloom over a plant's own seven completed days |
| Reward and punishment | Reward: growth, varieties, hybrids, new plots. Punishment: none |
| Long-term incentive | Carry her through the ~66 days in which habits become automatic, then stay a garden she likes. Not permanent engagement (habit research §11) |
| Aesthetic layout | A golden-hour farmyard lit by the clock; warm palette, no red; refined 32 px pixel art with soil plots set into the grass (design §1–§3, §11) |

## How we'll know

The measure that matters is the number of days in the first 66 on which she does at
least three of the six core habits (habit research §9.5, §11). The experience goals
are checked in the loop gate ([`LOOP-PROTOTYPE.md`](LOOP-PROTOTYPE.md)) and in the
66-day trial ([`MILESTONES.md`](MILESTONES.md) M5).
