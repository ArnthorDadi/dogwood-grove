# playtest dogfood / weekly

One dated line per check-in, in the person's own words. Ask for the line, write it,
confirm where it went.

## dogfood (M2 stand-in week)

The stand-in uses the app as their only habit tracker for 7 days (MILESTONES M2).

1. Find the open M2 milestone ticket: `gh issue list --label M2 --state open`.
   When several match, ask which one holds the dogfood log.
2. Ask the stand-in for today's line: what they did, any bug, any moment a pillar
   wobbled. A bug becomes its own issue only when they say so.
3. Show the comment text, then post it after they say yes:
   `gh issue comment <n> --body "Dogfood day <k> (<YYYY-MM-DD>): <their words>"`.

## weekly (M5 trial)

The weekly five-minute check-in during the 66-day trial (MILESTONES M5).

1. Ask for this week's line, in the words given.
2. Append it to `private/trial/LOG.md` as `- <YYYY-MM-DD> (week <k>): <their words>`,
   creating the folder and file when missing.
3. Run `git status --short private/` and confirm it prints nothing. This line is
   about a real person: it lives only in `private/`, never in an issue, a commit or
   a PR.
