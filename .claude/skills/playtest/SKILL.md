---
name: playtest
description: Walk the app as the owner and the partner against the FRD screens, or run a human gate (loop debrief, dogfood log, weekly check-in). Args: walk [url] | loop day1|day8 | dogfood | weekly.
disable-model-invocation: true
---

# playtest

Playtests put the build in front of a person, or walk it the way a person would.
`$ARGUMENTS` picks the mode; read that mode's file and follow it.

| Mode | When | File |
|---|---|---|
| `walk [url]` | after a UI ticket, or before a gate: Claude walks the app as the owner, then as the partner, and reports what each sees against FRD §4.2 | [walk.md](walk.md) |
| `loop day1` / `loop day8` | the M0 7-day loop gate (LOOP-PROTOTYPE §6–§7) | [loop.md](loop.md) |
| `dogfood` | the M2 stand-in week: one dated line on the milestone ticket | [log.md](log.md) |
| `weekly` | the M5 trial: one dated line in `private/trial/LOG.md` | [log.md](log.md) |

With no argument, print this table and stop.

## Rules for every mode

- **The person's words are theirs.** Record answers verbatim, in the place the mode
  names. Claude never paraphrases them, never scores charm or pleasantness, and
  never marks a gate passed: the verdict line stays for the human to fill.
- **Private material stays private.** Raw logs, answers and trial notes go under
  `private/` (gitignored). Before any commit, run `git status --short private/` and
  confirm it prints nothing. Committed files carry summaries and roles (the owner,
  the partner, the stand-in), never names or personal details.
- **The viewer never sees a habit.** In any partner-side view, a habit name, id,
  target, mark or per-habit count is a finding of the highest severity
  (AGENTS.md invariants 2 and 13).
- **Copy and colour.** Every user-visible string is checked against design §7.5 and
  the NFR-010 regex in AGENTS.md invariant 12; any string outside §7.5 is a finding.
