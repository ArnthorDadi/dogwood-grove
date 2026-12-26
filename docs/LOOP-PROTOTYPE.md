# Loop prototype — Dogwood Grove

> **Amended 2026-12-24.** The gate is run again on the economy prototype
> ([`economy-prototype/`](economy-prototype/README.md)), which replaced the garden-only
> loop (FRD §10 Q17). The seven-day method, the log and the pass rule below still
> apply. The scope and the secondary questions below describe the earlier prototype;
> for the economy the extra question is FRD §9 CC-1: do the coins make the habits feel
> like paid work?

**Status: draft, not run.** A living document, like [`SPRITE-BRIEF.md`](SPRITE-BRIEF.md).
It is the gate in [`MILESTONES.md`](MILESTONES.md) M0. The sprite gate
(SPRITE-BRIEF §6) runs later, at the end of M4, once the real art exists.

The sprite gate asks whether the **art** works. This gate asks whether the
**loop** does. Habit research §9.5 says the MVP tests one question: *is the loop
pleasant enough that she comes back tomorrow?* Nothing in the repository has tried
that loop yet. This gate does, before ~150 requirements are built around it.

**Who tests it: the stand-in, not her.** Dogwood Grove is a surprise gift, so she
never sees a build before the reveal. The developer stands in as the owner,
installs the prototype, tracks their own habits with it for a week, and judges it
against the four pillars ([`PILLARS.md`](PILLARS.md)). This answers *does the loop
work for a person*, not *does it work for her*. Her verdict comes after the reveal,
in [`MILESTONES.md`](MILESTONES.md) M5. Nothing about the prototype may be shown to
her or left where she would see it.
Building a throwaway prototype before production is standard practice; see
[`research/project-docs-research/PROJECT-DOCS-RESEARCH.md`](../research/project-docs-research/PROJECT-DOCS-RESEARCH.md)
§2.6 and §7.2.

---

## 1. The question

> **Does open → look → tap → see feel like visiting a garden, rather than filling
> in a form, and does the stand-in open it unprompted on most days of one week?**

Three secondary questions, which the same week answers:

1. Does the **no-undo, idempotent second tap** (FRD R-03, R-23) feel fine, or is an undo
   missed?
2. Does **"N of the last 7"** read as recovery rather than a deficit (FRD R-06)?
3. Does the stage curve **1 / 3 / 5 / 7** (FRD R-01, R-05) give a visible change
   often enough over seven days?

Out of scope here: whether the art is charming (the sprite gate, then her), whether
the partner looks at the garden (M3), and whether *she* likes it (M5, after the reveal).

---

## 2. Timebox

| Phase | Budget |
|---|---|
| Build | **1 day.** If it takes longer, the scope is wrong: cut, don't extend. |
| Use | **7 calendar days.** A plant blooms on its seventh completed day, so `bloom` is reachable. |
| Self-debrief | 30 minutes on day 8, written down in `DECISION.md` (§7). |

---

## 3. Scope — what it is

- **One static HTML file**, `docs/loop-prototype/index.html`, with inline JS and
  CSS. It copies the values it needs from `research/design/design-tokens.css`,
  because GitHub Pages serves only `docs/` and cannot reach `research/`. The plant
  sprites use each family's variety colours from design §3.8, and darker shades of
  them for petal edges (SPRITE-BRIEF §2 rule 6). The only other colours are the two figures' skin, hair and clothes
  (SPRITE-BRIEF §2.1). No framework, no
  build, no dependency. Nothing is added to `package.json`.
- **SC-01 only, simplified:** the six core plots (`plot.01`, `plot.02`,
  `plot.03`, `plot.04`, `plot.05`, `plot.06`), in fixed positions, in the
  golden-hour farmyard of design §1, §6 and §11. The farmhouse, the porch and the
  dog house are at the top. A sand path runs down the middle, with three plots, their
  name planks and lantern posts on each side. The yard scrolls down, never sideways;
  at 390 × 844 all six beds are on the first screen, though on a phone with a tall
  status bar the last row's planks need a short scroll. Tapping a bed records the
  habit (R-23), and tapping its plank opens the habit sheet. A bed done today shows
  darker, watered soil. The six bonus plots are drawn as wild grass with a stake.
  They are scenery, with nothing to tap.
- **Light** follows the clock once, on page load: morning, day, golden hour or
  night (design §3.10). The sheet is light in the first two and dark in the last two.
- **Two figures, as scenery** (FRD R-28). She walks the path to the middle of the
  screen when scrolling stops, and waters the bed that was just tapped. The plant
  changes at once and never waits for her. He sits on the porch. Neither reacts to
  what has or hasn't been done. With reduced motion she is placed, not walked.
- **One tap records today** for that habit. `day` is computed at the moment of the
  tap, as the device's local date (FRD R-24). A second tap that day is a no-op with
  no second animation (R-03).
- **Window** = distinct days recorded in the 7 days ending today (R-06).
- **Stage** = `seedling` / `sprout` / `bud` / `bloom` on the plant's 1st / 3rd / 5th / 7th
  completed day (R-01, R-05), counted over all days, not the window. Stages never go
  down (R-04). A plant that has bloomed stays; the next tap does not start a new one.
- **Feedback** is watered soil and, on a stage change, a short plant animation, under 2 s, local and synchronous
  (R-23 step 3; design §8). No sound: audio is muted by default (FR-070).
- **The habit detail sheet, minimal:** tapping a bed's name plank opens a sheet
  showing the habit's name and `N of the last 7`, with `Close`.
- **Prototype pixel art** (owner decision, 2026-12-21; this replaces the flat
  placeholder blocks): each family has its own simple sprite for each of the four
  stages, drawn in the page as a 32 × 32 grid (inline SVG, `crispEdges`, integer
  scale), with the stage heights 8 / 14 / 20 / 26 px and the stem on a soil mound.
  The plants stand near the middle of the soil, where design §6.3 places them.
  The stages stay the FRD's four (R-01); there is no extra growth step. This is
  not the real art: the sprite gate (SPRITE-BRIEF §6) still judges the M4 sheets.
  Since 2026-12-23 the app's placeholder sheets are drawn from this art (owner
  decision, SPRITE-BRIEF §6.0). The debrief should note that the art may
  have coloured the verdict on the loop. The house, soil, path and figures are
  drawn by the page's script when it loads.
- **A local usage log** (§5) for the debrief.

## 4. Scope — what it is not

Not in the prototype: varieties (R-08), crosses (R-09–R-12), seasons (R-13–R-15),
bonus plots (R-16–R-18), the wind-down (R-25), reminders, sound, the partner view,
setup and passphrase, settings, export, error states other than a tap that can't be saved. The season sign, the collection
note and the Settings door are not in the yard; the door is only drawn.

**Deliberate deviations from the app's invariants.** These are allowed here
*only* because the prototype is thrown away. Each one is listed so that none of them
leaks into the app:

| App invariant (`AGENTS.md`) | Prototype does instead | Why that's acceptable here |
|---|---|---|
| 5. Online-first, no offline store | Check-ins live in `localStorage` on the stand-in's phone | No server exists. Nothing in the app is built from this. |
| 6. Passphrase, owner token | None; whoever holds the phone is the owner | No data leaves the device. |
| 2, 3. Partner projection | No partner view | Tested in M3. |

These still apply in full: **NFR-009** (no `#000000` / `#FFFFFF` / `#FF0000`; use the
tokens), **NFR-010** (only strings from design §7.5, plus the six habit names and the
`Copy log` debug control in §5),
**no `setInterval`**, no confetti or celebration, `prefers-reduced-motion` honoured,
44 × 44 px tap targets (NFR-007).

Copy used, all from design §7.5: the name plank (the habit's name),
`Tap a bed to plant something.`, `4 of the last 7` (with the real N), `Close`, and `The garden couldn't be updated
just now.` if a tap can't be saved. That tap is then not shown as done. The
accessible names are the ones in design §6 and §7.5.

---

## 5. What it records

The prototype stores, on the stand-in's device only:

- each **open**: a local timestamp (on `load` and on `visibilitychange` to visible);
- each **tap**: local timestamp, habit, and whether it recorded, was a no-op or could not be saved.

The habit sheet has a small `Copy log` action. It is a prototype-only debug control,
not product copy, so it is not added to design §7.5; it still passes the NFR-010
regex. The stand-in copies the log into `DECISION.md` on day 8.

For building and checking the prototype, a **developer menu** (a dashed `Dev`
button: move the clock by days, tap every bed, reset the clock, pick a light band,
clear all data)
renders only when the page is served from `localhost`, `127.0.0.1` or `file://`.
A static page cannot read `.env`, so the local origin is the dev switch. The
published HTTPS page never shows it. It is not product copy and is not added to
design §7.5; its strings still pass the NFR-010 regex. Moving the clock tags
every log entry with `debugDays`. Nothing is sent
anywhere automatically.

This doubles as a test of research finding 3 (PROJECT-DOCS-RESEARCH §7.2): whether
open counts are worth asking the FRD for, given that analytics are out of scope.

---

## 6. Exit criteria

The prototype **passes** when all of these are true:

- [ ] **Built within the timebox,** and it shows only approved copy and token colours.
- [ ] **The stand-in opened it on at least 5 of the 7 days,** with no calendar
      reminder after day 1 (log).
- [ ] **Every record took exactly one touch,** and there was never doubt whether a
      tap "saved" (debrief Q2).
- [ ] **A mis-tap didn't matter,** or the no-undo rule is reopened (debrief Q3).
- [ ] **"N of the last 7" felt neutral or kind,** never like a count of what's
      missing (debrief Q4).
- [ ] **At least one bed visibly changed stage** on at least 4 of the 7 days (log).
- [ ] **Each of the four pillars holds** (debrief Q6), and the stand-in would keep
      it on their phone after day 7. This is the real gate before the reveal: the
      other six are necessary, not sufficient. It is still a proxy. Her own verdict
      is collected in M5.

Signals to record, not gates: any **off-schedule opens** (an open with no tap that
day); the **median time from open to last tap**; the words that come to mind for it
(garden words vs. list words).

---

## 7. Debrief and decision record

On day 8 the stand-in answers these honestly, in writing, with the date and the log
summary, in `docs/loop-prototype/DECISION.md`:

1. The last time I opened it: what did I do, and why did I open it?
2. Did I ever wonder whether a tap had worked?
3. Did I ever tap the wrong bed? What happened, and how did that feel?
4. What did "N of the last 7" tell me?
5. If it disappeared from my phone tomorrow, would I notice?
6. Pillar by pillar: did *the tap is the habit*, *nothing is ever lost*, *calm and
   known* and *a garden to witness* each hold? Where did one wobble?

The same five open questions (1–5, reworded for her) are reused after the reveal in
M5; her answers go in the gitignored `private/` folder, never in this repository.

## 8. What happens with the verdict

- **Pass.** Record it in `DECISION.md`. M0 closes.
  The prototype file is **not** used as the start of the app; only its drawings
  were ported, into the placeholder generator (SPRITE-BRIEF §6.0). Delete it, or keep it
  under `docs/loop-prototype/` as evidence.
- **Iterate.** Change one thing (feedback timing, bed layout, window wording) and run
  one more week. Run two rounds at most before calling it a fail.
- **Fail.** Habit research §9.5: *the fix is not more game.* Try a smaller habit
  set, a lower target or a different plant. Each of these changes FRD rules, so it is
  an FRD change first, recorded as a superseding decision, then a new prototype round.
- **A secondary question fails** (no-undo, window wording, stage curve). Record it,
  and change the matching FRD rule (R-23, R-06, R-05) before M2 builds it.
