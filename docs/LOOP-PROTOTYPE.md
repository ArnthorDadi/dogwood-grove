# Loop prototype — Dogwood Grove

**Status: draft, not run.** A living document, like [`SPRITE-BRIEF.md`](SPRITE-BRIEF.md).
It is the second Stage-0 gate in [`MILESTONES.md`](MILESTONES.md) M0, and it
runs alongside the sprite gate (SPRITE-BRIEF §6).

The sprite gate asks whether the **art** is charming. This gate asks whether the
**loop** is. Habit research §9.5 says the MVP tests one question: *is the loop
pleasant enough that she comes back tomorrow?* Nothing in the repository has tried
that loop with her yet. This gate does, before ~150 requirements are built around it.
Building a throwaway prototype before production is standard practice; see
[`research/project-docs-research/PROJECT-DOCS-RESEARCH.md`](../research/project-docs-research/PROJECT-DOCS-RESEARCH.md)
§2.6 and §7.2.

---

## 1. The question

> **Does open → look → tap → see feel like visiting a garden, rather than filling
> in a form, and does she open it on her own on most days of one week?**

Three secondary questions, which the same week answers:

1. Does the **no-undo, idempotent second tap** (FRD R-03, R-23) feel fine, or does she
   miss an undo?
2. Does **"N of the last 7"** read as recovery rather than a deficit (FRD R-06)?
3. Does the stage curve **1 / 3 / 5 / 7** (FRD R-01, R-05) give a visible change
   often enough over seven days?

Out of scope here: whether the art is charming (the sprite gate decides that), and
whether he looks at the garden (tested in M3, once the partner view exists).

---

## 2. Timebox

| Phase | Budget |
|---|---|
| Build | **1 day.** If it takes longer, the scope is wrong: cut, don't extend. |
| Use | **7 calendar days.** One full rolling window, so `bloom` is reachable. |
| Debrief | 30 minutes on day 8, recorded in `DECISION.md` (§7). |

---

## 3. Scope — what it is

- **One static HTML file**, `docs/loop-prototype/index.html`, with inline JS and
  CSS. It links `research/design/design-tokens.css` for colour. No framework, no
  build, no dependency. Nothing is added to `package.json`.
- **SC-01 only, simplified:** the five core plots (`plot.read`, `plot.move`,
  `plot.hydrate`, `plot.cook`, `plot.house`), in fixed positions, on one screen at
  390 px, dark theme.
- **One tap records today** for that habit. `day` is computed at the moment of the
  tap, as the device's local date (FRD R-24). A second tap that day is a no-op with
  no second animation (R-03).
- **Window** = distinct days recorded in the 7 days ending today (R-06).
- **Stage** = `seedling` / `sprout` / `bud` / `bloom` at window 1 / 3 / 5 / 7 (R-01,
  R-05). Stages never go down (R-04): the plot shows the highest stage reached.
- **Feedback** is a cross-fade on the tapped bed, under 2 s, local and synchronous
  (R-23 step 3; design §8). No sound: audio is muted by default (FR-070).
- **The habit detail sheet, minimal:** tapping a bed's info control opens a sheet
  showing the habit's name and `N of the last 7`, with `Close`.
- **Placeholder plants:** if the foxglove sheets from the sprite gate exist, use them
  on `plot.read`. Every other bed uses a flat block in its family's token colour, at
  the stage heights 8 / 14 / 20 / 26 px on a 32 px tile, `image-rendering:
  pixelated`. The art is judged separately; do not polish it here.
- **A local usage log** (§5) for the debrief.

## 4. Scope — what it is not

Not in the prototype: varieties (R-08), crosses (R-09–R-12), seasons (R-13–R-15),
bonus plots (R-16–R-18), the wind-down (R-25), reminders, sound, the partner view,
setup and passphrase, settings, export, error states, light theme.

**Deliberate deviations from the app's invariants.** These are allowed here
*only* because the prototype is thrown away. Each one is listed so that none of them
leaks into the app:

| App invariant (`AGENTS.md`) | Prototype does instead | Why that's acceptable here |
|---|---|---|
| 5. Online-first, no offline store | Check-ins live in `localStorage` on her phone | No server exists. Nothing in the app is built from this. |
| 6. Passphrase, owner token | None; whoever holds the phone is the owner | No data leaves the device. |
| 2, 3. Partner projection | No partner view | Tested in M3. |

These still apply in full: **NFR-009** (no `#000000` / `#FFFFFF` / `#FF0000`; use the
tokens), **NFR-010** (only strings from design §7.5, plus the five habit names and the
`Copy log` debug control in §5),
**no `setInterval`**, no confetti or celebration, `prefers-reduced-motion` honoured,
44 × 44 px tap targets (NFR-007).

Copy used, all from design §7.5: bed captions `today` / `not yet` / the family name,
`Tap a bed to plant something.`, `4 of the last 7` (with the real N), `Close`.

---

## 5. What it records

The prototype stores, on her device only:

- each **open**: a local timestamp (on `load` and on `visibilitychange` to visible);
- each **tap**: local timestamp, habit, and whether it recorded or was a no-op.

The info sheet has a small `Copy log` action. It is a prototype-only debug control,
not product copy, so it is not added to design §7.5; it still passes the NFR-010
regex. She copies the log and shares it on day 8 if she chooses. Nothing is sent
anywhere automatically.

This doubles as a test of research finding 3 (PROJECT-DOCS-RESEARCH §7.2): whether
open counts are worth asking the FRD for, given that analytics are out of scope.

---

## 6. Exit criteria

The prototype **passes** when all of these are true:

- [ ] **Built within the timebox,** and it shows only approved copy and token colours.
- [ ] **She opened it on at least 5 of the 7 days,** with no reminder from anyone
      after day 1 (log).
- [ ] **Every record took exactly one touch,** and she never asked whether a tap
      "saved" (debrief Q2).
- [ ] **A mis-tap didn't bother her,** or the no-undo rule is reopened (debrief Q3).
- [ ] **"N of the last 7" felt neutral or kind,** never like a count of what's
      missing (debrief Q4).
- [ ] **At least one bed visibly changed stage** on at least 4 of the 7 days (log).
- [ ] **She wants to keep it on her phone after day 7.** This is the real gate:
      the other six are necessary, not sufficient.

Signals to record, not gates: any **off-schedule opens** (an open with no tap that
day); the **median time from open to last tap**; the words she uses to describe it
(garden words vs. list words).

---

## 7. Debrief and decision record

On day 8, ask these and write the answers verbatim, with date and log summary, in
`docs/loop-prototype/DECISION.md`:

1. Tell me about the last time you opened it. What did you do?
2. Did you ever wonder whether a tap had worked?
3. Did you ever tap the wrong bed? What happened, and how did that feel?
4. What did "N of the last 7" tell you?
5. If it disappeared from your phone tomorrow, would you notice?

## 8. What happens with the verdict

- **Pass.** Record it in `DECISION.md`. M0 closes once the sprite gate also passes.
  The prototype file is **not** used as the start of the app. Delete it, or keep it
  under `docs/loop-prototype/` as evidence.
- **Iterate.** Change one thing (feedback timing, bed layout, window wording) and run
  one more week. Run two rounds at most before calling it a fail.
- **Fail.** Habit research §9.5: *the fix is not more game.* Try a smaller habit
  set, a lower target or a different plant. Each of these changes FRD rules, so it is
  an FRD change first, recorded as a superseding decision, then a new prototype round.
- **A secondary question fails** (no-undo, window wording, stage curve). Record it,
  and change the matching FRD rule (R-23, R-06, R-05) before M2 builds it.
