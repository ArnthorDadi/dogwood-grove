# playtest loop

The M0 7-day loop gate with the stand-in (`docs/LOOP-PROTOTYPE.md` §6–§8,
issue "Run the 7-day loop gate"). Two sub-modes: `day1` and `day8`.

## day1: before the week starts

1. Check the prototype at `docs/loop-prototype/index.html`: every visible string
   is in design §7.5 or is one of the two prototype-only controls LOOP-PROTOTYPE §5
   names (`Copy log`, the localhost `Dev` menu); every colour comes from
   `research/design/design-tokens.css`. Report anything else.
2. Print these steps for the stand-in, as written:

   1. Open the published prototype page in Safari on the phone.
   2. Share → Add to Home Screen. From now on, open it from the Home Screen icon.
   3. Tap one bed, close the app fully, open it again: the tap is still there.
   4. Open a habit sheet and try `Copy log`; paste it into a note to see it works.
   5. Use it each day for 7 days. No calendar reminder after today.

3. Print the start date (today) and the day-8 date. Stop.

## day8: the debrief

1. **Log.** Ask the stand-in to paste the `Copy log` JSON. Save it verbatim to
   `private/loop-gate/log-<YYYY-MM-DD>.json`.
2. **Summary.** Compute from the log, ignoring entries that carry `debugDays`:
   - days with at least one open, out of 7;
   - days on which at least one bed changed stage (a `tap` that recorded), out of 7;
   - off-schedule opens: days with an open and no tap;
   - median minutes from a day's first open to its last tap;
   - taps that could not be saved, and second taps that were no-ops.
3. **Questions.** Print the six questions of LOOP-PROTOTYPE §7 word for word, one
   at a time or all together, as the stand-in prefers. Save the answers verbatim to
   `private/loop-gate/debrief-<YYYY-MM-DD>.md`.
4. **Decision record.** Write `docs/loop-prototype/DECISION.md`:

   ```markdown
   # Loop prototype — decision

   Date: <YYYY-MM-DD>   Days run: <first day> – <last day>

   ## Log summary
   <the numbers from step 2>

   ## Exit criteria (LOOP-PROTOTYPE §6)
   - [x|  ] <each criterion, checked only when the log alone proves it>
   - [ ] <criteria that rest on a debrief answer stay unchecked for the human>

   ## Debrief
   Raw answers: `private/loop-gate/` (not committed). Summary for the record, by
   question number, written by the stand-in: ___

   ## Verdict
   Verdict: ___ (human: pass / iterate / fail, with reasons)
   ```

5. Tell the stand-in what is left for them: the debrief summary line, the
   unchecked criteria, the verdict, and any FRD change LOOP-PROTOTYPE §8 calls for.
   Done when `DECISION.md` exists with the computed parts filled and the human
   parts blank, and `git status --short private/` prints nothing.
