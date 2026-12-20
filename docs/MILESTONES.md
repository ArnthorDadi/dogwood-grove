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

```
M0 Prove ──► M1 Walking skeleton ──► M2 Her garden ──► M3 His garden ──► M4 MVP complete ──► M5 66-day trial
 (art + loop)   (real stack, one habit)  (daily driver)    (shared view)      (everything else)     (measure)
```

---

## M0 — Prove it (Stage 0)

**Goal.** Retire the two highest-cost risks (habit research §11) before any app code:
the art isn't charming, and the loop isn't pleasant.

**Scope.**
- Sprite gate: [`SPRITE-BRIEF.md`](SPRITE-BRIEF.md) §6 (foxglove, bed, ground).
- Loop gate: [`LOOP-PROTOTYPE.md`](LOOP-PROTOTYPE.md).
- The two run in parallel. Neither needs the other.

**Exit criteria.**
- [ ] `docs/sprite-prototype/DECISION.md` records a pass.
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
- Shared definitions module: twelve habits, twelve plots (FR-013).
- D1 initial migration: exactly six tables (NFR-027), `checkins` keyed
  `(habit_id, day)` (FR-023).
- Owner setup and token derivation, hash-only storage (FRD §5.5, R-21).
- `POST /api/checkin` for `core.read` and the owner's `GET`; Zod on every request
  (FR-100); error shape (FR-105).
- Client: SC-01 with one bed, the `recordHabit` store and optimistic rollback (FRD §5.2,
  FR-025).
- Deploy to `workers.dev` (ENGINEERING §7.1).

**Exit criteria.**
- [ ] CI runs G10, G1, G3, G4, G5, G7 and G8, and is green. (G6 lands with the
      projection route in M3; G9 with the service worker in M2.)
- [ ] G2 runs against the first migration.
- [ ] From her phone, a tap on Read records a check-in in production D1. A second tap
      records nothing new.
- [ ] A forced write failure rolls the bed back and shows the §7.5 write-failed banner.
- [ ] A deploy and a rollback have each been done once (ENGINEERING §7.2).

---

## M2 — Her garden (first playable)

**Goal.** The owner's daily loop is complete enough to be her real habit tracker.

**Scope.**
- All five core plots and habits; window and stages (FRD §5.1, §5.3; R-01–R-07).
- Varieties (R-08).
- SC-01 and SC-02 in all their states (FRD §4.2; design §7.1–§7.2).
- Offline and error states (FRD §5.7, §5.10; FR-123–FR-126). Service worker, with G9.
- Art Stage 1: the twelve remaining core family-variety sheets (SPRITE-BRIEF §7).
- Settings essentials: passphrase recovery on a second device (SC-03 setup and
  recovery states).

**Exit criteria.**
- [ ] G9 green.
- [ ] She uses it as her only habit tracker for 7 consecutive days with no blocking
      bug (dogfood log on the milestone ticket).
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
- `GET /api/garden` projection from `plants` alone, `no-store` (FR-076–FR-080).
- SC-04 in all its states (design §7.4).
- Partner push: subscribe in a gesture, send after the write, 404/410 cleanup
  (FRD §5.6; R-22).

**Exit criteria.**
- [ ] G6 green. Every non-garden path returns 403 for a viewer token.
- [ ] NFR-011: no string, accessible name, route bundle or payload a viewer token can
      reach names a habit (checked against the built bundle, not just source).
- [ ] The §6.4 Push (iOS) and Screen reader rows pass for SC-04.
- [ ] He has opened his link on his own phone and received one real notification.

---

## M4 — MVP complete

**Goal.** Everything in the FRD's MVP scope, verified.

**Scope.**
- Cross-pollination (R-09–R-12), seasons (R-13–R-15), bonus plots (R-16–R-18),
  wind-down (R-25).
- Settings and export: cron-only export, four files, recovery drill (FRD §5.8; R-30;
  FR-062–FR-068; ENGINEERING §7.4).
- Art Stages 1–3 finished: hybrids, perennials, pixel font, cross ring, three sounds
  (SPRITE-BRIEF §7).
- Audio toggle (FR-028, FR-070).

**Exit criteria.**
- [ ] G1–G10 all green; no gate weakened.
- [ ] The full ENGINEERING §6.4 manual matrix passes, with evidence recorded.
- [ ] NFR-006 asset budget and the NFR-009 palette scan pass on the final sprite set.
- [ ] One export → restore drill done into a scratch D1, row counts matching.
- [ ] FRD §12 traceability: every MVP FR/NFR is linked to a ticket marked done.

---

## M5 — The 66-day trial

**Goal.** Answer habit research §9.5's question with evidence. Don't add features.

**Scope.**
- The measure that matters: days in the first 66 with at least 3 of 5 core habits
  done. Computed from the `checkins` export.
- The other §9.5 signals (opens, off-schedule opens, whether he looks, naming or
  showing plants) aren't recorded by the app (FRD §1.2 excludes analytics). Collect
  them through a **weekly five-minute check-in** with both of them, written as one
  dated line each in `docs/trial/LOG.md`.
- Bug fixes only. Feature requests go to a list, not the build.

**Exit criteria.**
- [ ] Day 66 reached, or the trial is stopped early with the reason written down.
- [ ] `docs/trial/REVIEW.md` records the headline number, the weekly signals, and a
      decision: keep as-is, adjust the habit set or targets (an FRD change), or start
      the next layer (the dog, R-28).

---

## Open questions

1. **Where do tickets live?** GitHub Issues fits the one-vendor rule for hosting, since
   it's already the code host. A `docs/BACKLOG.md` is the zero-tool alternative. To be
   decided before M1.
2. **Is a weekly check-in enough for M5?** An open counter would need an FRD change
   and must stay within the viewer-privacy invariants. The loop prototype's log
   (LOOP-PROTOTYPE §5) shows whether it's worth asking.
3. **Is M3 before M4 the right order?** It puts the partner in front of the riskiest
   privacy boundary early. The alternative is to finish her side first (M4 before M3)
   if her loop needs more weeks.
