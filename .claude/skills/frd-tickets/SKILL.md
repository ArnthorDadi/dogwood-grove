---
name: frd-tickets
description: Turn a milestone or an FRD section into GitHub issues in this repo's ticket format, every ticket citing its FR/NFR/R/G IDs. Args: M1 | "FRD §5.2" [--dry-run].
disable-model-invocation: true
---

# frd-tickets

Drafts vertical, tracer-bullet tickets from the FRD and publishes them as GitHub
issues on the MVP board. Every ticket is traceable: each acceptance criterion
points at a requirement ID and that requirement's verification method.

## Input

`$ARGUMENTS` is one of:

- a **milestone** id (`M1`…`M5`): scope comes from `docs/MILESTONES.md`;
- an **FRD section** (`FRD §5.2`, `SC-03`, `R-20`): scope is that section. Each
  ticket's milestone is the one `docs/MILESTONES.md` places that work in.

`--dry-run` means draft and print only. Nothing is created on GitHub.

## Sources

Read the Markdown sources, never the generated HTML:

- `research/frd/source/frd-source.md`: rules (§3, `R-##`), screens and states (§4,
  `SC-##/<state>`), requirements (§5 `FR-###`, §6 `NFR-###`). Each requirement row
  ends in its **Verification** column: unit test, integration test, deterministic
  test, or manual inspection.
- `research/stack-research/source/report-source.html`: decisions `D1`–`D15` and CI gates `G1`–`G10`.
- `docs/ENGINEERING.md`: §6.4 manual-inspection rows, §6.5 Definition of Done.
- `research/design/source/design-source.md`: §7.5 approved copy (surface + string).
- `AGENTS.md`: invariants. A ticket that would break one is not drafted; say so.
- Existing issues (`gh issue list --state all --limit 200 --json number,title,body`): avoid
  re-ticketing work that already has an issue, and use their numbers as blockers.

## Steps

1. **Scope.** List every requirement ID the scope covers, resolved from the FRD
   source. For a milestone, map its scope and exit criteria to IDs. Done when each
   ID in scope is in the list, and the list holds no ID you cannot find in the source.
2. **Slice.** Cut the scope into vertical slices: each one goes end to end
   (schema → Worker → client → test) and is demoable alone. Order them by blocking
   edges. Mark a slice `ready-for-human` when a person must do it (a device check,
   a provisioning step, a debrief). Done when every in-scope ID sits in exactly one
   slice, is marked **covered by #n** (an existing issue already owns it; name the
   gap when it is only partly covered), or is named as deferred with the reason. A
   slice may pull in an ID from outside the scope when it cannot be demoed without
   it; say so in the slice list.
3. **Draft.** Write each ticket in the format below. Every acceptance criterion
   cites at least one ID and is checkable by the method the FRD names for it.
4. **Show.** Print the slice list (title, labels, blockers, IDs) and the full
   ticket bodies. In `--dry-run`, stop here.
5. **Publish** only after the user approves the list in chat. Create any missing
   milestone label first (`gh label create M<n>`). Then:
   `gh issue create --title … --body-file … --label <milestone> --label ready-for-agent|ready-for-human`,
   then add the blocking links (`gh api` sub-issue / blocked-by) and add each issue
   to the MVP project (`gh project item-add 2 --owner "@me" --url <issue>`).
   Done when every approved ticket exists, is on the board in Todo, and carries
   its blockers.

## Ticket format

Title: a short imperative noun phrase ("One-tap Read, end to end").

```markdown
Milestone **M<n> — <milestone name>.** <one line: where this slice sits>

## What to build

<2–6 bullets: the slice end to end, each naming the requirement IDs it serves
(FR-###, NFR-###, R-##, SC-##/<state>, D#, G#). Point at the FRD by path and
section (`research/frd/source/frd-source.md` §5.2); do not paste FRD text.>

## Acceptance criteria

- [ ] <observable outcome> — <ID> (<verification method from the FRD>)
- [ ] ...
- [ ] Gates touched or created: <G#/NFR check> green.
- [ ] Manual rows owed from ENGINEERING §6.4: <row names, or "none">.

## Blocked by

- #<n> (<why>)    <!-- or: None — can start immediately. -->

## Definition of done

Per `docs/ENGINEERING.md` §6.5: cite the IDs in the PR; verify each one by the FRD's stated method; `typecheck`, `lint`, `test`, `build` and `gates` green (once they exist); user-facing copy from design §7.5 verbatim; colours from `design-tokens.css` only; manual evidence recorded in the PR; no new dependency without a stack-document update. Read `AGENTS.md` first — the invariants there win over convenience.
```

Keep the Definition of done paragraph word for word: it is the same on every ticket.

## Rules

- Every requirement in a ticket exists in the FRD source. When the scope needs
  something the FRD lacks, list it under **Open questions** in the printout instead
  of drafting it.
- User-facing copy is quoted verbatim from design §7.5 with its Surface name. A
  string §7.5 lacks goes under **Open questions**.
- Tickets name roles (the owner, the partner, the stand-in), never people.
