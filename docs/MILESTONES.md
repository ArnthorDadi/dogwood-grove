# Milestones — Dogwood Grove

**Status: draft.** A hand-written, living document, like
[`ENGINEERING.md`](ENGINEERING.md). It sets the **order** of work. The FRD sets the
**contract**. Where this file and a canonical document disagree, the canonical
document wins.

Each milestone has a goal, its scope as FRD/design references, and **exit criteria**:
the milestone is done only when every box is ticked, with evidence on the ticket.
Tickets follow the Definition of Done in ENGINEERING §6.5. Priorities live here and in
the tickets, not in the FRD. Why this shape: see
[`research/project-docs-research/PROJECT-DOCS-RESEARCH.md`](../research/project-docs-research/PROJECT-DOCS-RESEARCH.md)
§2.13, §2.15 and §7.2.

The won't-have list for the whole MVP is FRD §1.2 and the README's "Deferred, and
recorded" table. It is not repeated here.

**Owner decisions that shape this plan (2026-12-20).**
- **It is a surprise.** She sees nothing before the reveal. Every pre-launch gate
  that needs a daily user is run by the developer as a **stand-in owner**, judged
  against [`PILLARS.md`](PILLARS.md). Her verdict is collected after the reveal, in M5.
- **Placeholder art until the end.** The app is built against generated placeholder
  sheets (SPRITE-BRIEF §6.0); the real art and its gate are the last step of M4.
  **Amended 2026-12-23:** the placeholders carry the loop prototype's art, and the
  yard is built to look like the prototype page now, in M2: the house and porch,
  six beds, lamps and light bands, and both figures. The final art and its gate do
  not move.
- **Staging from M1.** A second Worker environment with its own D1 database. After
  the reveal, every change reaches staging before her live garden.
- **Her habit set.** Six core habits (Read, Exercise, Hydrate, Cook, House task,
  Paint) and six bonus habits (Tidy up, Cook something new, Call a friend, Music
  practice, Stretch, Journal). The success measure is 3 of 6 core habits a day.
  **Amended 2026-12-24:** the twelve are equal; the measure is 3 habits a day.
- **Her data stays out of the repository.** Anything about her real use (feedback,
  the trial log, the review) lives in the gitignored `private/` folder.
- **Tickets live in GitHub Issues,** one per story, citing FR/NFR/R IDs, labelled by
  milestone. Claude opens a PR per ticket; the developer reviews and merges. No
  auto-merge.

**Owner decision (2026-12-24): the economy loop is the MVP** (FRD §10 Q17, Q18).
Water, coins and hearts, a seed shop, plots she buys, gathering, crafting, goals,
favours, bouquets, roof paint, his guided first day and the feedback are all in
scope. M1 was built for the garden-only loop: its skeleton stays, and M2 starts by
moving it to the economy's data model. The M0 gate is run again, on the economy
prototype.

```
M0 Prove ──► M1 Walking skeleton ──► M2 Her garden ──► M3 His garden ──► M4 MVP + reveal ──► M5 66-day trial
 (the loop)     (real stack, one habit)  (stand-in dogfood) (shared view)     (real art, reveal)    (her verdict)
```

---

## M0 — Prove the loop

**Goal.** Retire the loop risk (habit research §11) before any app code: is the daily
tap pleasant enough to come back to? The art risk moves to the end of M4, where the
real art is made.

**Scope.**
- Loop gate: the seven-day run of [`LOOP-PROTOTYPE.md`](LOOP-PROTOTYPE.md), by the
  stand-in owner, on the economy prototype
  ([`economy-prototype/`](economy-prototype/README.md)). The extra question for this
  loop is FRD §9 CC-1: do the coins make the habits feel like paid work?

**Exit criteria.**
- [ ] `docs/loop-prototype/DECISION.md` records a pass.
- [ ] Any FRD rule a gate overturned is changed in the FRD source, with the build
      green, before M1 starts.

---

## M1 — Walking skeleton

**Goal.** One habit goes end to end on the real stack, deployed, with the
architecture-protecting gates in place from the start.

**Scope.**
- Scaffold: `package.json`, strict TS, Vite + React, Tailwind v4, ESLint, Vitest,
  wrangler. Tree as in ENGINEERING §2. Stack per stack research §6 and §11.
- Shared definitions module: twelve plots, and the twelve habits in a file the
  partner's route never imports (FR-013).
- D1 initial migration: exactly six tables (NFR-027), `checkins` keyed
  `(habit_id, day)` (FR-023).
- Owner setup and token derivation, hash-only storage (FRD §5.5, R-21).
- `POST /api/checkin` for `core.read` and the owner's `GET`; Zod on every request
  (FR-100); error shape (FR-105).
- Client: SC-01 with one bed, the `recordHabit` store and optimistic rollback (FRD §5.2,
  FR-025).
- Placeholder sprite generator and the full placeholder manifest (SPRITE-BRIEF
  §6.0, Stage P).
- Deploy to `workers.dev` (ENGINEERING §7.1), in two environments: `staging` and
  `production`, each with its own D1 database.
- Agent workflow, in the scaffold ticket (decisions in
  [`CLAUDE-WORKFLOW-RESEARCH.md`](../research/claude-workflow-research/CLAUDE-WORKFLOW-RESEARCH.md) §0):
  - `pnpm gates` (`scripts/gates.mjs`): G1–G5, the NFR-009 hex scan, the NFR-010
    copy regex, the NFR-011 viewer scan and the effect-hook ban. One script for CI,
    husky and the Claude `Stop` hook.
  - `.claude/settings.json` hooks: a `PreToolUse` guard (generated HTML,
    `setInterval`/`EventSource`/`WebSocket`/`sendBeacon`, `DROP TABLE`, effect
    hooks), `PostToolUse` Prettier, and a `Stop` hook running typecheck, lint and
    gates, which also blocks new `.skip`/`.only`/`todo` tests.
  - ESLint bans `useEffect`, `useLayoutEffect` and `useInsertionEffect`
    (AGENTS.md invariant 14, D15).
  - `@playwright/test` + `@axe-core/playwright` as dev dependencies (D14).
  - Project agents and skills: `invariants-reviewer`, `ui-qa`, `frd-tickets`,
    `playtest`.

**Exit criteria.**
- [ ] CI runs G10, G1, G3, G4, G5, G7 and G8, and is green. (G6 lands with the
      projection route in M3; G9 with the service worker in M2.)
- [ ] G2 runs against the first migration.
- [ ] From the stand-in's iPhone, a tap on Read records a check-in in staging D1. A
      second tap records nothing new.
- [ ] Staging and production deploy separately; nothing in staging can reach the
      production database.
- [ ] The placeholder sheets pass the NFR-006 budget and NFR-009 palette checks.
- [ ] A forced write failure rolls the bed back and shows the §7.5 write-failed banner.
- [ ] A deploy and a rollback have each been done once (ENGINEERING §7.2).
- [ ] `pnpm gates` fails on a planted `useEffect`, `setInterval` and `#FFFFFF`,
      and the Claude hooks block the same edits.
- [ ] One Playwright + axe run passes against SC-01 at 320 and 390 px in both
      themes.

---

## M2 — Her garden (first playable)

**Goal.** The owner's daily loop is complete enough to be a real habit tracker,
proven by the stand-in.

**Scope.**
- Move the skeleton to the economy: the migration that adds `yard`, `purse`, `stock`,
  `found`, `favours` and `favour_menu` and the new `plants` columns (FRD §7; no table
  dropped), the shared rules module and tuning numbers (FR-013, R-31), and `act` in
  place of `recordHabit` (NFR-014).
- Telling him: SC-02, twelve equal habits, undo by the same tap (FRD §5.2, §5.3; R-03,
  R-06).
- Plots, planting, watering and "Water all", stages, blooms and hearts (FRD §5.1;
  R-01–R-07, R-16, R-18).
- The seed shop and what it sells (FRD §5.11; R-08).
- Gathering and the bag (FR-140, FR-141, FR-161; R-17).
- SC-01, SC-02, SC-05 and SC-07 in all their states.
- The farmyard scene, the four light bands and both figures.
- Offline and error states (FRD §5.7, §5.10; FR-123–FR-126). Service worker, with G9.
- Settings essentials: passphrase recovery on a second device (SC-03 setup and
  recovery states).

**Exit criteria.**
- [ ] G9 green.
- [ ] The stand-in uses it as their only habit tracker for 7 consecutive days with no
      blocking bug, and the four pillars hold (dogfood log on the milestone ticket).
- [ ] The ENGINEERING §6.4 rows for Viewports, Tap targets, Themes, Keyboard-only,
      Reduced motion, Error states and Offline pass for SC-01 and SC-02.
- [ ] NFR-005 (shell JS ≤ 300 KB gzipped) and NFR-013 (no task over 50 ms) are measured
      and within budget.

---

## M3 — His garden

**Goal.** The partner sees the garden, never the habits, and hears when something
blooms.

**Scope.**
- Viewer token, `/g/<token>`, rotate and revoke (FRD §5.4, §5.5; R-19, R-20).
- `GET /api/garden` projection from `plants` and `yard` alone, `no-store` (FR-076–FR-080).
- SC-04 in all its states (design §7.4).
- Partner push: subscribe in a gesture, send after the write, 404/410 cleanup
  (FRD §5.6; R-22). Events: a kind's first bloom. The bouquet and favour pushes land
  with those features in M4.

**Exit criteria.**
- [ ] G6 green. Every path but the three in FR-076 returns 403 for a viewer token.
- [ ] NFR-011: no string, accessible name, route bundle or payload a viewer token can
      reach names a habit (checked against the built bundle, not just source).
- [ ] The §6.4 Push (iOS) and Screen reader rows pass for SC-04.
- [ ] The partner has opened the viewer link on their own iPhone, added it to the
      Home Screen, and received one real notification.

---

## M4 — MVP complete, real art, and the reveal

**Goal.** Everything in the FRD's MVP scope, verified; the real art in place; the
garden handed to her.

**Scope.**
- Crafting (FRD §5.12; R-09–R-12), seasons (R-13–R-15), roof paint (R-35).
- Goals, favours and bouquets (FRD §5.13; R-32–R-34), with their two pushes. The
  favour list is loaded from the git-ignored private file (FR-153).
- His lines, the guided first day and the feedback (FRD §5.14; R-25, R-36, R-37).
  Design §7.5 and §8 are revised first.
- SC-06, SC-08, SC-09 and SC-10 in all their states.
- Settings and export: cron-only export, eight files, recovery drill (FRD §5.8; R-30;
  FR-062–FR-068; ENGINEERING §7.4).
- Audio toggle (FR-028, FR-070).
- **Last:** the real art. The real-art gate (SPRITE-BRIEF §6), then Stages 1–3
  (SPRITE-BRIEF §7), replacing the placeholders file for file.
- **The reveal checklist** (below).

**Exit criteria.**
- [ ] G1–G10 all green; no gate weakened.
- [ ] The full ENGINEERING §6.4 manual matrix passes, with evidence recorded.
- [ ] NFR-006 asset budget and the NFR-009 palette scan pass on the final sprite set.
- [ ] One export → restore drill done into a scratch D1, row counts matching.
- [ ] FRD §12 traceability: every MVP FR/NFR is linked to a ticket marked done.
- [ ] `docs/sprite-prototype/DECISION.md` records a real-art pass, and no placeholder
      sheet remains in `public/sprites/`.
- [ ] The design document, the stack document, `ENGINEERING.md` and `SPRITE-BRIEF.md`
      agree with the FRD's economy loop, with their builds green.
- [ ] The reveal checklist is complete.

**The reveal checklist.** Her passphrase is chosen by her, on her phone, and is never
stored, sent or recoverable (FRD R-21), so her garden cannot be set up in advance.
- [ ] The stand-in has run the whole first-run flow on **staging**, deployed from the
      same commit as production: open the link, create a garden, add to Home Screen,
      tap a habit, open the viewer link on a second phone, receive a notification.
      Production is never used for a rehearsal: plants are never deleted
      (invariant 8), so her garden is the first garden production ever holds.
- [ ] Production smoke check without creating a garden: the shell loads over HTTPS,
      the setup screen shows, and `/api/*` answers with the expected error shape.
- [ ] The latest export ran, and the recovery drill passed.
- [ ] The favour list is loaded into production from the private file, and
      `git grep` finds none of its lines in the repository.
- [ ] On the day: she opens the link on her iPhone, adds it to the Home Screen, opens
      it from the icon, then chooses her passphrase and creates her garden. (On iOS the
      installed app does not share storage with Safari, so installing comes first.) The viewer link is copied
      to the partner's phone together.
- [ ] Nothing about her first session is written into this repository; notes go in
      `private/`.

---

## M5 — The 66-day trial

**Goal.** Answer habit research §9.5's question with evidence. Don't add features.

**Scope.**
- The measure that matters: days in the first 66 with at least 3 habits told. Computed from the `checkins` export.
- The other §9.5 signals (opens, off-schedule opens, whether the partner looks,
  naming or showing plants) aren't recorded by the app (FRD §1.2 excludes analytics).
  Collect them through a **weekly five-minute check-in**, written as one dated line
  each in `private/trial/LOG.md`.
- **Her verdict**, the one every pre-launch gate stood in for: after the first week,
  the five open questions from LOOP-PROTOTYPE §7, reworded for her and asked as
  conversation, not a survey. Answers go in `private/trial/`.
- Bug fixes only. Feature requests go to a list, not the build.

**Exit criteria.**
- [ ] Day 66 reached, or the trial is stopped early with the reason written down.
- [ ] `private/trial/REVIEW.md` records the headline number, the weekly signals, her
      verdict, and a decision: keep as-is, adjust the habit set or targets (an FRD
      change), or start the next layer (Lady, R-28 — decided only after seeing how
      the garden lands with her). Any product decision that follows is written into
      the public docs without her personal data.

---

## Open questions

1. **Is a weekly check-in enough for M5?** An open counter would need an FRD change
   and must stay within the viewer-privacy invariants. The loop prototype's log
   (LOOP-PROTOTYPE §5) shows whether it's worth asking.
2. **Is M3 before M4 the right order?** It puts the partner in front of the riskiest
   privacy boundary early. The alternative is to finish her side first (M4 before M3)
   if her loop needs more weeks.
