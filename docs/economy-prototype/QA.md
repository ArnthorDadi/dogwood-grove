# How this prototype is tested

## What professionals do

| Practice | What it means here | Source |
|---|---|---|
| Session-based exploring | Short, uninterrupted sessions, each with one mission and a written report. Bugs are kept apart from open questions. | [Bach, 2000](https://www.ida.liu.se/~TDDD04/labs/2019/exploratory_testing/stqe-sbtm.pdf) |
| Review against known rules | Go through a list of what good games do (clear goals, status, varied pacing, a tutorial that is play). This finds general design problems before any player is involved. | [Desurvire, 2004](https://hci.rwth-aachen.de/materials/conferences/CHI2004/2p1509.pdf) |
| Simulated players | Run the bare rules with many kinds of player. Finds imbalance and rewards that do not matter. | [EA, The Sims Mobile](https://arxiv.org/pdf/1811.06962) |
| Real players | The benchmark. The 2004 study found boredom, challenge, pace and wording problems only by watching people play. | same as Desurvire |
| Neutral moderating | Do not help, do not confirm, ask what is happening and what came just before. | [Games User Research](https://gamesuserresearch.com/expert-playtest-moderation-ask-unbiased-questions/) |
| Severity 0 to 4 | From how often it happens, how hard it is to get past, and whether it keeps bothering. One rater alone is unreliable. | [NN/g](https://www.nngroup.com/articles/how-to-rate-the-severity-of-usability-problems/) |
| Accessibility limits | Text size, contrast, no colour-only signals, time to read messages. | [Xbox guidelines](https://learn.microsoft.com/en-us/gaming/accessibility/guidelines) |

A finding needs: what happens, who it hits, how to see it, evidence, severity, and a suggested change.

## Order for each round

1. Quick check: a new garden runs to the first bloom without errors.
2. Recheck what changed, and what it could have broken.
3. Two or three sessions with a mission each, chosen by risk, not the same ones every time.
4. Simulated players, if any price or rule changed.
5. Rank, then fix from the top. Keep machine use low: one browser, one page at a time.

## Round of 23 December 2026 (commit cde77fc)

| Session | Mission | Result |
|---|---|---|
| Money | Six play rhythms over a year, three spending styles over 60 days | Findings 1, 2 |
| Reviewer | Every main screen against the 2004 list | Findings 3, 4, 5 |
| Access | Text size, contrast, message time | Findings 6, 7. Lowest contrast 5.6:1 (needs 4.5:1). |
| Stamina | Idle use, 400 menus and days | Clean. Idle about 0% of one core, memory 1.1 to 1.3 MB. |
| Broken saves | Five damaged saves | Clean. The page always opened. |

Severity: 4 must fix, 3 important, 2 minor, 1 cosmetic.

| # | Severity | Finding | Evidence | Suggested change |
|---|---|---|---|---|
| 1 | 3 | Marigolds never earn anything, and they are what he teaches first. | A marigold costs 10 coins and 2 liters. The habits that give 2 liters give 10 coins. A player who sticks to the cheapest seed sees nothing new for 49 of 60 days, at 1, 2 or 3 habits a day. | Marigold at 6 coins. The same player then waits 14 to 19 days at most. |
| 2 | 3 | Coins lose their use once everything is found. | All 33 plants by day 59 at 6 habits a day, day 104 at 3. At 6 a day, 600 coins unused by day 180. | Decide if the game may end. If not, sell something lasting, such as things for the yard. |
| 3 | 2 | Goals do not show how far along she is. | "One of each" and "Every iris" show only the reward. | "2 of 3", and name what is missing. |
| 4 | 2 | He says the same thing every morning, and it is the wrong question. | "Morning. How was your day?" on 29 of 30 mornings. | Six or so lines that fit a morning. |
| 5 | 1 | Two misspellings in Goals. | "all three tomatos", "all three iriss". | "tomatoes", "irises". |
| 6 | 1 | Plant signs are small. | 11 px on phones; the rest of the page is 12.5 px or more. | 12 to 13 px, if long names still fit. |
| 7 | 1 | Messages vanish and cannot be read again. | 3.6 to 9 seconds. | Leave for now; watch for it in the playtest. |

Open question: at 3 habits a day she earns about 20 hearts a week, at 6 about 35. Is that the amount he wants to promise?

**Since fixed:** 1 (marigold at 6 coins, his gift now 16), 3, 4, 5 and 6.

**Decided:**

- The game should not end (2). He now asks for a new bouquet each time she brings one, and roofs can be repainted for 60 coins. Over a simulated year at 3 habits a day that is 27 bouquets, 26 of them different.
- The favour prices were settled. They are private, so they are not written here.

Not covered: a real person, a real phone, a real screen reader. Severity comes from one reviewer.

## Playtest script (one person, about 30 minutes)

Say first: "I am testing the game, not you. I will not help, even if you get stuck. **Test, then Next day** moves time." Then watch and write down the time of every pause, wrong tap and question.

- Asked "is this right?", answer "what do you think?"
- At a pause: "What is happening now?"
- At a complaint: "What happened just before that?"

Afterwards:

1. How would you explain this game to a friend?
2. What are water, coins and hearts for?
3. Was there a moment you did not know what to do?
4. What were you trying to do near the end?
5. What did you think of him?
6. Would you open it tomorrow? Why?

## Round of 24 December 2026 (commit db191c9)

One browser, one page, animations off. Not checked on iPhone.

| # | Severity | Finding | Change made |
|---|---|---|---|
| 1 | 3 | Tapping a recipe could use up a flower from his finished bouquet, with no word about it. | A recipe never takes her only flower of a kind he asked for, and says "kept for him". Picked by hand, the Craft box says it is from his bouquet. |
| 2 | 3 | Late in the game his flowers sat up to 2.7 screens down the shop and planting lists. | His flowers come first in both. |
| 3 | 3 | His first bouquet was three marigolds at every pace. | He asks for different kinds while she has kinds to spare. Over a simulated year, none of his bouquets is all one kind. |
| 4 | 2 | "Room for a new plot?" could replace "Are those flowers for me?", which then came every morning. | The bouquet line comes first, on the morning it is ready and then every third one. |
| 5 | 2 | A save with a damaged paint, bouquet or vase part stopped the page or started a new garden. | Each damaged part goes back to how a new garden has it. Fourteen damaged saves all open. |

Clean: a late player by real taps, landscape, text at 200%, idle load (5 ms of work in 8 seconds).
