# The guided start: research and definition of done

He is the guide. He gives her coins for the first plot and seed, and says one
short thing at a time while she plays.

## What the research says

| Finding | What it means here |
|---|---|
| A study of 45,000 players: tutorials raised play time (29%) and progress (75%) only in the most complex of three games. In the two simpler games they changed little, and one saw 3.5% fewer return visits. [Andersen et al., CHI 2012](https://grail.cs.washington.edu/projects/game-abtesting/chi2012/chi2012.pdf) | Teach only what she cannot work out alone. Goals, the bag and new colours get no lesson. |
| In that complex game, hints in context beat a manual up front: 40% more levels, 16% longer play. (Same study) | Each line appears when it is needed. |
| Locking players to the tutorial step made no difference to play time. (Same study) | Lock nothing. |
| Help on demand helped one game and hurt another. (Same study) | A help page exists, but nothing depends on it. |
| Do, don't read. Spread the teaching out. About eight words on screen. Do not interrupt. Speak up only when needed. [George Fan, Plants vs. Zombies](https://gamedeveloper.com/design/gdc-2012-10-tutorial-tips-from-i-plants-vs-zombies-i-creator-george-fan) | At most eight words a line, and lessons spread over days. |
| Up-front tutorials interrupt and are soon forgotten. Help should be easy to dismiss and to find again. [Nielsen Norman Group](https://www.nngroup.com/articles/onboarding-tutorials/) | A "?" button that is always there, with a way to skip. |
| Tutorials should be interactive and available at any time, with the current goal easy to look up. [Xbox guideline 109](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/109) | The "?" page shows what he is asking for now. |

## Definition of done

1. **Play from the first second.** No welcome screen. The first tap does something.
2. **Short.** Each line is eight words or fewer, and asks for one thing.
3. **Quick.** A watered plant within 6 taps of opening the game.
4. **Learned by doing.** Doing the thing ends the lesson. There is no "Next" button.
5. **Nothing locked, nothing stuck.** Every tap still works. From any order of taps, following the arrow finishes the guide.
6. **Spread out.** Day 1 is plot, seed, water and telling him. A second plot comes when she can pay for it. Hearts come with the first bloom, crafting only when she can craft.
7. **It notices.** A lesson she has already done by herself is never given.
8. **Skippable without loss.** Skipping gives the same coins and seed.
9. **Safe to leave.** Closing the page at any step brings back the same step. A garden from before the guide does not get it.
10. **For everyone.** Works by keyboard, is announced to screen readers, holds still with reduced motion, and fits from 320 px and at double text size. The arrow is a shape, not only a color.
11. **Pace holds.** First bloom by day 2, first craft no later than two days after it was without the guide.
12. **A new player understands.** Someone who has never seen it plays two pretend days without help, then says what water, coins and hearts are for. Only a person can check this one.

## How it did (23 December 2026)

| | Result |
|---|---|
| 1 to 4 | Met. The longest line is 8 words. A watered plant takes 5 taps. |
| 5 | Met. 400 random starts, then following the arrow: all finished, none stuck. |
| 6 | Met. Day 1 has six short lines, day 2 has four. After that he only brings up more plots, when she can pay for one and a seed (from the third on, only when water is going spare), and crafting, when she can craft. He names two flowers from her bag that mix, and that lesson ends only when she has made something. A lesson she passes by comes back after three days. |
| 7 to 9 | Met. Checked at every step, by reload and by skipping. |
| 10 | Met in Chromium at 320 to 1280 px, sideways, at double text size, by keyboard and with reduced motion. axe finds nothing. Not tried with a real screen reader. |
| 11 | Met. First bloom still day 2. First craft within a day of before: day 6, 7, 5 and 5 at 1, 2, 4 and 7 habits a day (was 7, 6, 6 and 4). |
| 12 | **Open.** Needs a person who has not seen the game. |

Day 1 was also played by touch in the iPhone 17 simulator.

The arrow on the Test button after "All done today" exists only because this
prototype has no real days.
