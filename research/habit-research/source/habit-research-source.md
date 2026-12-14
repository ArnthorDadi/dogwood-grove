# Dogwood Grove — Habit Research & Game Design Review

| | |
|---|---|
| **Document** | Habit research and game design review |
| **Scope** | Pre-implementation. Habit selection, reward-mechanic selection, aesthetic direction, two-player sync architecture, and the anti-patterns that will sink the project. |
| **Status** | Research review. Findings are sourced; design decisions are proposals for approval. |
| **Prepared** | 14 December 2026 |
| **Product owner** | arnthordadi |
| **Player** | one adult, non-technical, primary device = phone browser |
| **Co-player** | arnthordadi (partner), read-mostly, second device |

**Reading conventions.**
- Claims marked **[SOURCED]** are quoted or closely paraphrased from a primary source, cited by number to §14.
- Claims marked **[INFERENCE]** are this document's own reasoning from the cited evidence.
- Claims marked **[FOLKLORE]** are widely repeated but have no traceable primary origin. They are flagged so nobody builds on them.
- Effect sizes are Cohen's *d* unless stated. *d* ≈ 0.2 small, 0.5 medium, 0.8 large.
- Section numbers in square brackets are section references in the source documents.

---

## 1. The brief, and the one sentence that decides the design

**What we are building.** A single-player, phone-browser habit tracker for one adult, dressed as a cozy garden-and-dog game, whose reward for completing habits is *growing a plant*. A second person — the partner — can watch the same garden and its plants, and enjoys the novelty of new plants appearing.

**The design question that everything else answers.** *What does she have to do, and what does she get, such that on a bad Tuesday — tired, overworked, no motivation — the cost of opening the app is one tap, and the reason to open it tomorrow still exists?*

**The design thesis of this document.**

> A habit tracker rewards the **act of recording**. A habit *game* must reward the **act itself**, or it becomes a ledger with a skin on it.

Everything below is an attempt to make the game reward the behaviour rather than the button press. See §3 for why the naive version — tap-to-earn-currency — is a documented failure mode, and §5 for what to build instead.

**The two-player framing.** The partner is not a player in the habit loop; he is a *witness*. He does not coach, does not nag, does not see a streak counter he can judge her by. He sees a garden. The garden is a *consequence* of her behaviour, not a *scorecard* of it. This is a deliberate architectural choice, argued in §8, and it is the single most consequential design decision in this document.

---

## 2. What the evidence says about habit formation itself

### 2.1 The 66 days is real, and it is the wrong headline

The number everyone quotes is from Lally et al. (2010), who tracked 96 participants over 12 weeks forming daily eating, drinking and activity habits. **[SOURCED 1]** The median time to reach 95% of maximum automaticity was **66 days**, with a range of **18 to 254 days**. A 2024 systematic review and meta-analysis (Singh et al.) pooled this literature and reached the same conclusion: approximately two months. **[SOURCED 2]**

The range matters more than the median. Eighteen to two hundred and fifty-four days means the game must be pleasant to open on **day 200**, not just day 7. Any design that assumes a novelty curve and then has nothing to show in month five is a design that ends in month five.

**The finding that should govern the streak design.** Lally et al. also found that **missing a single opportunity to perform the behaviour did not materially affect the habit-formation process.** **[SOURCED 1]** One missed day is not a broken habit. Most streak trackers treat it as one. This is a design bug, not a design choice, and it is the thing most likely to make her delete the app in week three. See §6.4.

### 2.2 Implementation intentions: the strongest tool we have, and it is under-used

Gollwitzer's if-then planning is the most replicated behaviour-change technique in the literature. The 2006 meta-analysis across 94 independent studies and over 8,000 participants found a **medium-to-large effect on goal attainment, d = 0.65**. **[SOURCED 3]** Effect was largest when plans had a contingent if-then format, when the person was highly motivated, and when plans were rehearsed.

**The 2024 correction, which must be honoured.** Sheeran, Listrom & Gollwitzer (2024) re-analysed 642 independent tests. **[SOURCED 4]** The uncorrected average across all outcome types was *d* = 0.36, but the authors found strong signs of **selective publication** — small studies with positive results were over-represented. Corrected with a robust Bayesian method, the estimate fell to **d = 0.15** (95% interval 0.08–0.22). The effect is robust, but **small**, and highly variable between people.

An independent summary of the same work notes the correction: "The effect is robust, but small by the usual conventions and highly variable from one study to another." **[SOURCED 5]**

**What this means for us, and it is important.** Implementation intentions are the best-evidenced technique available to us, but the *honest* expected effect is small. We should still use them — small effects, reliably applied, beat large effects that only work for the motivated. But we must not build the game's entire value proposition on the assumption that if-then plans will carry it. The if-then plan is one component of a set, not the set.

**[INFERENCE]** The relevant corollary: a game mechanic that *is* an implementation intention — one that forces the "if situation X, then I do Y" shape into the UI — gets the technique's benefit while also being the thing she enjoys. The game and the technique stop competing for screen time.

### 2.3 One warning about if-then plans: they can calcify

van Timmeren & de Wit (2023) found that implementation intentions accelerate habit formation but **impair behavioural flexibility** — participants trained with if-then plans performed worse on revaluation tests where the correct response had changed. **[SOURCED 6]** If-then plans install stimulus-response associations, and a strong association resists revision.

**[INFERENCE]** Design consequence: the if-then plan in this game must be **editable and cheap to change**. A locked-in plan the player cannot revise becomes a straitjacket in month four, when the plan no longer fits her life. Habit plans in this game are per-plot, per-season, and re-plannable.

### 2.4 Motivation theory: what we are actually trying to satisfy

Self-determination theory (Ryan & Deci) holds that three needs drive autonomous motivation: **autonomy**, **competence**, and **relatedness**. **[SOURCED 7]**

**Overjustification, stated carefully.** The overjustification effect is the finding that introducing external rewards for an *already intrinsically interesting* activity can reduce the intrinsic motivation to perform it — motivational crowding out. **[SOURCED 8]** Deci's original work found external rewards perceived as *controlling* reduce intrinsic motivation.

**The critical nuance that makes this usable.** The effect is not "all rewards are bad". Wikipedia's summary states the moderator directly: "When the task is unattractive and intrinsic motivation is insufficient (then household chores), then extrinsic rewards are useful to provide incentives for behaviour." **[SOURCED 8]** Dahlstrøm et al. (NTNU) reach the same conclusion in a gamification context: extrinsic and intrinsic motivation are not necessarily antagonistic, and the more *internalised* types of extrinsic motivation — goals that feel self-authored — are not harmful to well-being and should be supported. **[SOURCED 9]**

A behavioural-science review of the mobile-health gamification literature summarises the same position in the language we should use internally: the initial goal of the user is often *extrinsic* to the gamified system itself, which is precisely why extrinsic motivation is what initially makes people engage; and "maintaining this inherently extrinsic but often internalized motivation could potentially be essential for user retention." **[SOURCED 36]**

**[INFERENCE]** This splits the habit list in two, and the game must treat the two halves differently:

| Habit type | Example | What the reward should do |
|---|---|---|
| **Chore** — no intrinsic pull | Dishes, laundry, cooking, tidying | Provide a real external incentive. This is where coins work. |
| **Joy** — intrinsic pull already exists | Reading, playing, walking for fun | Provide *structure and visibility*, not a carrot. This is where a garden works. |

The failure mode of the naive design is that it gives the same carrot to both. For "read 20 pages", a coin says "you did the thing for the coin" and quietly makes the book less appealing over months. For "do the dishes", a coin is a genuine thank-you for a chore nobody enjoys.

**Therefore: the garden is the reward for everything, and the garden is not a currency.** It is not spendable, not tradeable, not convertible. You cannot buy a plant with coins, because there are no coins. What you do is *earn a seed*, and the seed grows into a specific plant. This sidesteps overjustification for the joy-habits entirely, because the reward is not a payment for the behaviour — it is a *consequence* of it, like a plant growing because you watered it.

### 2.5 Self-efficacy: why competence is the mechanism that matters

Bandura's self-efficacy theory holds that a belief in one's capacity to execute a behaviour affects effort, persistence and goal selection, and that **mastery experiences** — successful accomplishments — are the strongest source of that belief. **[SOURCED 10]**

A review of self-efficacy interventions for health behaviour found the effect on health-related behaviour to be medium-sized, and concluded the best results come from interventions that boost confidence *and* support implementation. **[SOURCED 11]**

**[INFERENCE]** The design requirement that follows: the game must produce **many small, visible successes**, not one big delayed one. A plant that takes 30 days to bloom is *one* success, too far away. A garden that visibly fills in over a week is *fifty* successes. This is the single strongest argument against a "boss fight every 30 days" structure and the strongest argument for the garden.

**[INFERENCE]** A second requirement: the reward must be **proportional to the behaviour, not to the number of taps**. This is what prevents the game from being gamed and what keeps the click-habit from decoupling from the real habit. If reading 20 minutes yields more growth than reading 5 minutes, then the game rewards reading. If it yields the same, the game rewards *opening the app*, and we have built a chore.

---

## 3. Why the clicker loop fails, and what to do instead

### 3.1 The original proposal, stated fairly

The first idea was a clicker: a hero faces a monster, and marking a habit done earns currency to damage it. Currency upgrades the hero. Clicker Heroes and Clicker Titan are the reference points.

### 3.2 The three documented failure modes

**Failure mode 1 — the reward is decoupled from the behaviour in time.** Research on reward timing (the mechanism that explains gambling and slot machines) is explicit: **immediate feedback fuels absorption; delayed feedback does not.** **[SOURCED 12]** When a habit is logged at 9pm, the reinforcement is about the number, not about the water. Nothing about the number of clicks makes the next glass of water more appealing. The behaviour happened hours earlier, off-screen, and the game's reward is attached to the record rather than the act.

There is direct field evidence for the same conclusion in the habit domain specifically. A proof-of-concept study of a gamified water-drinking assistant found that participants in the *optimised gamification* condition enacted their daily drinking intention on significantly more days than either a baseline group or a group given "reminders and feedback without points" — and that reminders-plus-feedback alone produced **no** significant improvement over baseline (incidence rate ratio 1.03, 95% CI 0.90–1.17, *P* = .70). **[SOURCED 38]** Reminders and feedback were not the active ingredient. The *points* were — but §2.4 shows why points are the wrong shape for us, and §3.3 shows the garden is the replacement for them.

**Failure mode 2 — the "what-the-hell effect".** Polivy & Soncan's original study established the pattern: one missed day produces "why bother" reasoning that cascades into abandonment. **[SOURCED 13]** Rigid streaks make a missed day *equivalent to total failure*, which is exactly the trigger. A tracker where 47 out of 48 days is a failure is, in the words of one practitioner writing on this, "not a tool. It is a guilt machine." **[SOURCED 14]**

**Failure mode 3 — the clicker loop rewards the wrong metric.** A clicker rewards clicks per minute. Our goal is *habits done per week, sustained*. If clicking "exercise" three times yields more currency than exercising once, we have built a cheating vector. The reward must be proportional to something real.

### 3.3 The loop, corrected

Three substitutions fix the clicker without abandoning it:

| Naive clicker | Dogwood Grove |
|---|---|
| Click produces currency | Habit completion produces a **seed**; the seed grows in real time |
| Currency is spent on upgrades | There is no currency. Growth is **not spendable** |
| Reward is immediate and identical every time | Reward is **the specific plant**, which depends on **which habit** was done |
| Longer game = more taps | Longer game = **more of the garden** |

The third substitution is the one that does the real work. If the plant depends on the habit, then the garden is a **readable record of what she actually did**. The dogwood grove is not a score; it is a visualisation. And the reward is not fungible, so there is nothing to optimise.

### 3.4 The reward-timing problem, and the honest answer

The garden is *not* immediate. A plant takes days. That is a real tension with §3.2's finding that delayed feedback does not fuel engagement.

**[INFERENCE]** The resolution is a **two-layer reward**, and both layers matter:

1. **Immediate layer (within 2 seconds of the tap).** The seed is planted. There is an animation, a sound, the dog reacts. This is the immediate feedback the timing research demands.
2. **Growing layer (over hours and days).** The plant sprouts, buds, blooms. This is the delayed reward that sustains long-term motivation — and note that the timing research is explicit that *immediate feedback plus nested cycles spanning days to years* fuels absorption, whereas immediate feedback *alone with no nesting* fuels addiction. **[SOURCED 12]**

The garden is the nesting. Without it, layer 1 is a slot machine. With it, layer 1 is a plant.

---

## 4. Habit selection: the five core habits and the bonus set

### 4.1 The criteria

From §2: a habit belongs in the core set if it is **(a)** something she genuinely wants to change, **(b)** countable in one tap, and **(c)** connected to a habit type from §2.4 so we know what reward shape suits it. From §2.5, the target must be low enough that early wins are frequent.

### 4.2 The core five

| # | Habit | Type | Target | One-tap? | Why this target |
|---|---|---|---|---|---|
| **H1** | **Read** | Joy | 20 minutes | Yes | The longevity-linked study used 3.5 hours/week = **30 min/day** as its benchmark. **[SOURCED 15]** A clinical psychologist quoted on goal-setting argues time beats volume: "Whether you get through five pages or 15 pages is less important... think about reading goals not so much about volume, but about the time you allot to reading." **[SOURCED 16]** 20 min is a reachable floor below that benchmark. |
| **H2** | **Move** | Joy/Chore mix | 20 minutes of movement | Yes | Walking counts. Evidence for gamified physical-activity interventions is the strongest of any health domain in the review literature. **[SOURCED 17]** A 20-minute floor is achievable on a bad day and still counts as "the day happened". |
| **H3** | **Hydrate** | Chore | 6 glasses | Yes | The National Academies set adequate intake at ~2.7 L/day for women, ~3.7 L for men, **including water from food**. **[SOURCED 18]** NHS guidance for adults is 6–8 cups of fluid daily. **[SOURCED 19]** Six glasses is the conservative end of the NHS range and is therefore the safe daily floor; it counts *all* fluids, not just water. |
| **H4** | **Cook a meal** | Chore | 1 meal | Yes | Highest-leverage chore in the set — it produces the other three (cooking implies water, movement, and often a read of a recipe). It is also the habit most likely to be skipped, so the garden must make it feel like the good one. |
| **H5** | **One house task** | Chore | 1 task | Yes | Deliberately vague. "Dishes", "laundry", "vacuum" are all valid. Naming the task is not part of the tap — the *category* is the thing the garden records. |

**On the reading target specifically.** A qualitative study of 19 users of digital reading trackers found that goal setting, progress tracking, statistics and social exchange all had *positive* effects on reading intention — but "in cases of too much pressure reading trackers were shown to have negative effects," and streaks produced more motivation codes (12) than pressure codes (6). **[SOURCED 35]** This is a direct read on the design: the tracker should make reading *visible and goal-shaped* and must not apply pressure. It is also why the reading target is a floor she can always clear, and why the 7-day rolling window (§6.4) is the right tracker rather than a rigid streak.

**On hydration, because the target is a floor and not a prescription.** Rodger et al. (2024), studying 213 UK adults across 10 everyday situations, found that water intake was driven by *habitualness*, *self-relevance* and *immediate feedback* — and that the influence of those factors varied significantly between individuals and situations. **[SOURCED 37]** The practical reading: the six-glass target must be a floor she can clear on a bad day, not a quota she can fail, and the *times* she drinks matter as much as the count. The garden records the count; it must not judge it.

### 4.3 Why these five, and what was rejected

**Sleep was rejected from the core set.** It is arguably the highest-leverage health habit, but it is the hardest to self-report honestly (she cannot know she was asleep), it has a delayed and indirect payoff, and getting it wrong in either direction teaches her that the tracker is unreliable. **[INFERENCE]** It is better as a bonus habit with a gentler target than as a core one with a brittle target.

**"No screens before bed" was rejected.** It is a *rule about not doing something*, which cannot be recorded by a tap. The game can only reward actions.

**"Cook" and "one house task" are both chores.** That is intentional. §2.4 says chores are where external incentives are legitimate, and it means the garden does double duty: it gives the joy-habits a non-coercive record and gives the chores the visible "thank you" that a chore deserves.

**A meditation or journalling habit was rejected as a core.** Both are valuable but both have a *fidelity* problem — a tap cannot distinguish 5 minutes of meditation from 5 minutes of scrolling. The game must only ask for things it can honestly count. **[INFERENCE]**

### 4.4 The bonus set

Bonuses are the *secondary* habits, and they are where the game's variety comes from without endangering the core five. They are worth fewer seeds and unlock extra *plot types* rather than new plants.

| Habit | Type | Target | Unlock |
|---|---|---|---|
| Tidy up | Chore | 1 session | The Greenhouse plot |
| Walk the dog (real dog, if any) | Joy | 15 min | The Dog Path plot |
| Cook something new | Chore | 1 new recipe | The Kitchen Garden plot |
| Call a friend | Joy | 1 call | The Bench plot |
| Music practice | Joy | 15 min | The Music Grove plot |
| Stretch / yoga | Joy | 10 min | The Stone Circle plot |
| Journal | Joy | 1 entry | The Writing Desk plot |

The mapping is deliberately **thematic rather than mechanical**: unlocking the Bench plot because you called a friend gives the garden a *narrative* of her life, which is what makes a garden worth returning to. **[INFERENCE]** The dog is also functional here — see §5.3.

### 4.5 What we are explicitly not going to do

- **No streak counters.** See §6.4.
- **No leaderboards.** See §8.4.
- **No points, coins, or currency.** See §2.4.
- **No shame states.** No dog is sad, no plant dies, no screen says "you failed". See §6.3.
- **No reading-speed or calorie tracking.** Not requested, high friction, and turns a game into a spreadsheet.

---

## 5. The reward system: garden, dog, and plants

### 5.1 Why a garden

The garden solves the overjustification problem (§2.4) by making the reward **non-fungible and non-spendable**, and it solves the competence problem (§2.5) by making growth **visible and continuous** rather than a single delayed payoff. It also has a second, underrated property: it is **quiet**. Nothing in a garden demands urgency.

### 5.2 How habits map to plants

Each of the five core habits and each bonus has a **signature plant family**. Completing that habit seeds a plant from that family. Different completions of the same habit produce *different varieties*, so repetition produces variety rather than identical rows — which is what makes the garden worth looking at.

| Habit | Plant family | Example varieties | Season |
|---|---|---|---|
| Read | **Foxglove** | Purple, white, pink | Spring |
| Move | **Sunflower** | Giant, dwarf, chocolate | Summer |
| Hydrate | **Bluebell** | English, Spanish, hybrids | Spring |
| Cook | **Tomato / Sunflower bed** | Beefsteak, cherry, brandywine | Summer |
| House task | **Marigold** | French, African, signet | Autumn |
| Bonus set | Mixed perennials | Lavender, foxglove, cosmos | Varies |

**The cross-pollination mechanic.** Once she has two mature plants in the same family, the game offers a **cross** — a hybrid variety with a new colour, available only from those two parents. This is the single best mechanic in the design because it is:

- **Mastery-expressive.** It proves she has mastered two habits. **[INFERENCE]** It makes the reward legible as *about the behaviour*.
- **Non-fungible.** There is no way to buy a cross, and there is no currency to buy it with.
- **Revarding to collect.** Sorting games (a stated preference) are about completing a set, and hybrids are the set.
- **Structurally self-limiting.** There are finitely many crosses, so the game has a natural end. A garden with a natural end is a garden you visit once a week for years, which is what §2.1 says we need for day 200.

**[INFERENCE]** The hybrid colour is deterministic from the parent pair, so the collection has a real "complete the set" property. It can be shared with the partner, which is a natural excuse for the two-player feature.

### 5.3 The dog's job

The dog is **not** a virtual pet that needs feeding or can die. That is a deliberate rejection of the Tamagotchi template, for three evidence-based reasons:

1. **Neglect-punishment is a guilt machine.** The Tamagotchi's defining mechanic is that the pet suffers if you neglect it. **[SOURCED 20]** That is the what-the-hell effect with a face on it. Our whole §6 position says no.
2. **The pet is the reward, not the task.** Research on virtual pets finds their power comes from eliciting socio-emotional relationships — emotional attachment to the creature. **[SOURCED 20]** **[SOURCED 21]** That is a *different* psychological lever than the one we need. We need the reward to be legible as a record of behaviour.
3. **The research on the actual use case points the other way.** The one piece of research most directly on-point is "Hyper-Personalized Virtual Companion: Generative Tamagotchi to Cultivate Personal Goals" (ACM Hypertext, 2026), which is about using a virtual companion to *cultivate personal goals*. **[SOURCED 22]**

**So what does the dog do?** The dog is the **emotional carrier and the continuity device**:

- **It reacts to the garden, not to the streak.** The dog is visibly happy in a thriving garden. A neglected garden makes the dog *calm*, not sad. **[INFERENCE]** There is no state the player can lose.
- **It is the reason to come back.** Tamagotchi's engagement engine is that something needs you. Our dog needs *a little* — a pat, a walk, a game of fetch — but missing it never causes harm. It gives the daily open a purpose beyond "record a habit", which is what stops the app feeling like a chore.
- **It is the visible proxy for her partner.** When the partner opens the garden, the dog is the thing that greets him. **[INFERENCE]** This is what makes the two-player feature warm rather than surveillance-like.

### 5.4 The seasons

The garden runs on a slow seasonal cycle, roughly **one in-game week per real week**, with a 28-day year. Spring is the tutorial (easy growth, only the core five). Summer opens the movement and cooking plots. Autumn brings the chore beds and the harvest. Winter is quiet — growth slows, but nothing dies.

**[INFERENCE]** Two reasons. First, §2.1's day-200 requirement means the game must still have something to say in month five; seasons give a rhythm that novelty cannot. Second, the cozy-games literature is emphatic that **the day/season cycle is the spine** — "emphasis on ritual — seasons, holidays, day/night, harvest cycles." **[SOURCED 23]** Stardew Valley's core loop is the daily cycle of tending, harvesting and sleeping. **[SOURCED 24]**

---

## 6. The anti-patterns this design must not commit

This section exists because every one of these is a documented failure mode with a real source, and every one of them is tempting.

### 6.1 No currency (overjustification, §2.4)

**Do not add coins, gems, or a spendable currency.** A spendable currency is a *payment* for the behaviour, which is the exact structure the overjustification literature identifies as crowding out intrinsic motivation. **[SOURCED 8]** It also re-creates the clicker problem: if plants can be bought, the tap-to-plant loop decouples from the habit.

### 6.2 No variable-ratio rewards (gambling mechanics)

**Do not add random rewards, loot boxes, rarity tiers, or "critical harvests."** Variable-ratio reinforcement is the schedule that makes slot machines and video-game compulsion loops work, and it produces behaviour that "continues even after rewards stop." **[SOURCED 25]** That is precisely the wrong property for a habit tracker: we want behaviour to persist when the *habit* pays off, not when the *game* pays off. A rare-bloom plant is also a shame mechanic waiting to happen.

### 6.3 No decay, no death, no shame states

**The garden never dies. The dog is never sad. Nothing says "you failed."**

This is the single most important constraint in the document. The what-the-hell effect is documented, well-replicated, and is the mechanism by which habit trackers with rigid streaks cause abandonment. **[SOURCED 13]** Lally's finding that one missed day does not materially disrupt habit formation **[SOURCED 1]** means the *mechanical* consequence of a missed day should be near-zero.

Concretely: a missed day means **the plot stays empty**. That is it. An empty plot is neutral, and it is visually a *slot to fill* rather than a *ruin*. **[INFERENCE]**

### 6.4 No rigid streaks — use a rolling window instead

**Do not implement "day N of M" counters that reset to zero.**

Instead: each habit has a **7-day rolling window**, and the game tracks *how many of the last 7 days* were completed. This gives:
- **Continuity**: missing one day does not reset anything.
- **A visible trend**: "5 of the last 7" is honest and non-judgmental, and it shows recovery rather than failure.
- **A mastery signal**: as the rolling window fills, the plant grows a new stage.

This is the "smart streak" model recommended by practitioners writing against the guilt-machine pattern, and it is directly supported by Lally's one-miss-doesn't-matter finding. **[SOURCED 1]** **[SOURCED 14]** It also sidesteps the streak-gaming problem: the literature on streaks notes that perceived progress shrinks as the streak grows — going from 2 to 3 days feels like a 50% increase, 200 to 201 feels like 0.5% — so new players get disproportionate motivation from a counter that becomes near-worthless over time. **[SOURCED 26]** A rolling 7-day window never becomes worthless; it is always at most a week away from full.

**[INFERENCE]** And the honest version of a streak is not a counter at all but a **calendars of small marks**, which is how people naturally track practice, rehearsal and medication. A habit journal is a long-established practice; the game should look like a well-kept garden journal, not a slot machine.

### 6.5 No daily quota pressure

**Do not make "you are behind schedule" a state.** The cozy-games literature warns about exactly this: "The day cycle creates engaging rhythm but also constant anxiety... When a time constraint pushes players to rush, it can undermine the very atmosphere that drew them to the game." **[SOURCED 24]**

### 6.6 No competition

See §8.4. The 2023 systematic review of BCTs in mobile health found **negative associations between competition and leaderboards and engagement**. **[SOURCED 17]** Two people who care about each other are not competitors.

### 6.7 No extrinsic rewards for intrinsically-motivated hobbies

**Do not pay a coin, a gem, or a points bonus for reading, walking for pleasure, or calling a friend.**

Reading is a joy-habit. It gets a foxglove because a foxglove is what reading *is*, not because a foxglove is worth thirty coins. The overjustification finding is that external rewards can reduce the intrinsic motivation for an activity that was already interesting. **[SOURCED 8]** And the moderator is the one that matters here: the effect bites hardest exactly where intrinsic pull already exists, which is the opposite of the chore case in §2.4.

**[INFERENCE]** The tell for this anti-pattern in a codebase is a reward table where reading and doing the dishes pay out at the same rate. If two habits with opposite motivational profiles pay identically, the reward table is wrong. Chores may carry a visible external incentive; joys may not.

---

## 7. Cozy aesthetics: what Valheim and Stardew Valley actually contribute

She likes Valheim, Stardew Valley, and sorting games. That is a very specific aesthetic brief, and it is worth being precise about what each contributes, because "make it cozy" is not a spec.

### 7.1 The three things to take from Stardew Valley

**The daily cycle as ritual.** Stardew's loop is wake, plan, tend, explore, return to bed. **[SOURCED 24]** The garden's day cycle mirrors it.

**The sound design principle.** "When routine actions sound good, players stop noticing the repetition and start enjoying the ritual." **[SOURCED 24]** A tap that plays a satisfying *thunk* and a sprout sound is the difference between a chore and a ritual.

**The "no bad outcome" property.** "In Animal Crossing: New Leaf there are numerous activities — fishing, decorating, gardening, clothing creation, fetch quests, etc. — that can all be ignored with no ill results. The same pattern is used in Stardew Valley and Harvest Moon." **[SOURCED 23]** Every activity is optional and consequence-free. That is exactly our §6.3 position, and it is a *proven* design pattern in the games she already loves.

### 7.2 The two things to take from Valheim

**Pixel-art and hand-authored charm over polish.** Valheim's appeal is a chunky, deliberately low-fidelity pixel style that reads as *crafted*. **[INFERENCE]** This is also a production decision: procedurally-drawn pixel plants are dramatically cheaper than 3D assets and look *more* deliberate than bad 3D.

**The progression-by-craft rhythm.** Valheim's biome unlocks and the cooking/building system give the *sense that the world opens up* as you play. The garden's plot unlocks (§4.4) do this job: each new plot is a new visual region of the same world.

### 7.3 The two things to take from sorting games

Sorting games are about **completing a set** and the small pleasure of **a satisfying arrangement**. This is the justification for the cross-pollination system (§5.2): hybrids are the set to complete, and the garden's visual arrangement is the sort. It also justifies **generous, readable layout** — a grid of plots, a bed of plants, a catalogue of discovered varieties, all of which reward scanning.

### 7.4 The cozy design principles, as constraints

From Project Horseshoe's 2017 design research and the 2026 cozy-games academic literature: **[SOURCED 23]** **[SOURCED 27]**

| Principle | Meaning here | Concrete rule |
|---|---|---|
| **Safety** | Nothing can go wrong | No death, no decay, no fail state, no penalties |
| **Known** | Nothing is surprising | No random events, no surprise mechanics, no hidden rules |
| **Softness** | Gentle sensory register | Muted palette, soft shapes, no sharp alarms, no red |
| **Safe rituals** | Familiar low-risk repetition | The daily tap-and-check is the ritual; it never escalates |
| **Abundance** | Generosity, not scarcity | The garden fills; it does not deplete |
| **Low-pressure** | No urgency, no rush | No timers, no deadlines, no "behind schedule" |
| **No extrinsic-reward take-over** | Cozy-ness can be lost to min-maxing | The hobby literature warns that quaint systems get optimised until the charm is gone. **[SOURCED 27]** Hence: no currency to optimise, no score to rank, no leaderboard. |

**[INFERENCE]** The last row is important and non-obvious. It says the *design of the game itself* is under threat from the player's own optimisation instinct. The cure is the same cure as §6.1: make the reward non-fungible so there is nothing to optimise.

### 7.5 The palette and material direction

**[INFERENCE]** Working direction, to be validated in a dedicated UI/UX pass:
- Pixel-art, hand-placed, deliberately chunky. No anti-aliasing fetish.
- Muted, desaturated field palette — moss, sage, weathered wood, clay, overcast sky — with **one** saturated accent reserved for *new growth* (the moment a plant sprouts) so the reward moment is the brightest thing on screen.
- No pure black, no pure white, no pure red.
- Ambient, looping, non-intrusive audio. Muted by default with a persistent toggle, never a surprise sound.
- Dark theme by default. She uses this on a phone, often at night, and the garden wants to look like a lit window.

---

## 8. The two-player feature: architecture and design

### 8.1 The design question

He said: *"when she unlocks/creates a new plant my account gets the update so I can keep track and we can enjoy this together."*

The stated intent is **shared enjoyment**. The implementation sketch is **"my account gets the update"**, which is where the danger lies. A shared read-only view of a partner's habits is a **monitoring dashboard**, and the moment it feels like one, it becomes a source of pressure rather than a source of joy — and pressure is a documented killer of intrinsic motivation. **[SOURCED 8]**

**[INFERENCE]** The design principle that resolves this:

> **The partner sees the garden. He does not see the habits.**

The garden is a *consequence*. It is beautiful, it is cumulative, it tells a story, and it cannot be read as a scorecard. But it contains no streak, no percentage, no "3 of 7", and no list of what was missed. He can see that the garden is thriving. He cannot see whether Tuesday was the weak one.

This is the difference between a **garden** and a **dashboard**, and it is why the garden metaphor is not just aesthetic — it is the mechanism that makes the two-player feature safe.

### 8.2 What he can and cannot see

| He CAN see | He CANNOT see |
|---|---|
| The garden and all plants in it | Which habit produced which plant |
| New plants as they appear | Per-habit completion counts |
| Crosses and new varieties | Streaks, rolling windows, or any numeric score |
| The dog's state | Whether a habit was skipped |
| Seasonal progression | How she is "doing" against any target |
| A shared journal of milestones | Individual daily check-ins |

**[INFERENCE]** The distinction is sharp and worth enforcing in the data model: **the habit log and the garden are separate data structures.** The server can derive a garden from a habit log, but it must never be able to derive a habit log from a garden. If the garden's plant type encodes the habit, the mapping must be stored server-side and never sent to the partner's client. This is a *data-model constraint*, not a UI convention, because a UI convention leaks through a shared URL.

### 8.3 Sync architecture options

Three candidates, evaluated against the project's constraints.

#### Option A — Cloudflare Worker + Durable Object (recommended)

A single Worker with a SQLite-backed Durable Object per garden, mirroring the pattern already proven in `board-game-clock-v2`.

| | |
|---|---|
| **Cost** | $0.00/month. Workers Free: 100,000 requests/day, 10ms CPU/request, Durable Objects 13,000 GB-s/day, SQLite 100,000 rows written/day, 5GB storage. **[SOURCED 28]** |
| **Why it fits** | The garden is a single shared object with one authority — exactly the Durable Object's shape. Two clients, low write volume, long-lived state. |
| **Data model** | The DO stores the habit log (authoritative). The garden state is a *projection* computed from the log. The partner's client receives a serialised garden, never the log. |
| **Hibernation** | DO Hibernation API means an idle garden costs nothing. **[SOURCED 29]** |
| **Free-plan caveat** | On Workers Free, exceeding a free tier limit causes operations to **fail with an error**, never a bill. **[SOURCED 28]** That is the correct failure mode for us: no cost cliffs. |
| **Cost of complexity** | Highest of the three. Needs a build step, a deploy pipeline, and CI. |
| **Verdict** | **Recommended.** It is the only option that satisfies the stated requirement — that he keeps track of the garden as it grows, live — at $0.00/month with no cost cliffs. |

#### Option B — Static site + GitHub API as the store

The garden state lives in a JSON file in a GitHub repo; the client commits changes.

| | |
|---|---|
| **Cost** | $0.00/month (free GitHub tier). |
| **Pros** | No server at all. The garden's entire history is inspectable in Git. Deployed as static files. |
| **Cons** | The partner's client needs a GitHub token to write, which means shipping a credential to a browser — unacceptable. Could be worked around with a GitHub App, which is a lot of machinery. Commit latency makes the "watch the plant appear" moment feel broken. GitHub's API rate limits make anything chatty fragile. |
| **Verdict** | Good for the *prototype*, bad for the real thing. |

#### Option C — Local-first, no server, export/import

All state in `localStorage`; the partner gets a shared view by the owner exporting a file or a screenshot.

| | |
|---|---|
| **Cost** | $0.00/month. Zero infrastructure. |
| **Pros** | Simplest possible thing. No deploy pipeline, no CI, no secrets, no auth. Nothing can break because there is nothing to run. |
| **Cons** | Not "shared" in any live sense. The partner's enjoyment becomes a scheduled ritual of "she sends me a screenshot", which is friction exactly where the design wants delight. Does not satisfy the stated requirement of him "keeping track" in real time. |
| **Verdict** | The right **fallback** if the shared sync proves too costly to maintain. |

### 8.4 Why no leaderboard, and no per-habit visibility for him

The BCT review of mobile health apps found positive associations between gamification and **social support**, and **negative** associations with **competition and leaderboards**. **[SOURCED 17]** Litvin et al. (2020), an RCT with n=709, found gamification plus social support reduced anxiety and raised well-being. **[SOURCED 17]**

**[INFERENCE]** Two people who love each other and are not competing for a resource do not need a leaderboard. And a leaderboard would force per-habit visibility, which §8.2 forbids. The shared garden *is* the social feature, and it is enough.

### 8.5 What "we enjoy this together" concretely means

**[INFERENCE]** The mechanism that makes this real rather than a dashboard:
- **He gets a notification when a cross blooms.** The rarest, most delightful event in the game, and the one that rewards mastery (§5.2). This is a shareable moment, not a status report.
- **He can leave something in the garden.** A planted gnome, a note, a lantern. It does not affect her habits, it does not change her garden's state, and it is *hers* to accept or ignore. This is the **autonomy** need (SDT §2.4) extended to the relationship: he participates without controlling.
- **He gets a seasonal postcard.** At the end of each in-game season, the garden's state is rendered as a shareable card. This is a ritual, and rituals are what cozy games are built on. **[SOURCED 23]**

---

## 9. The stack: a decision, not a menu

The stack recommendation is scoped to what the *research* supports, with the full evaluation deferred to a dedicated stack-research document that will score every layer for AI-agent implementability, as `board-game-clock-v2` does.

### 9.1 Recommendation

| Layer | Choice | Why |
|---|---|---|
| **Hosting** | Cloudflare Workers (static assets + Worker) | Free tier, $0 forever, no cost cliffs. Same stack as the sibling project. **[SOURCED 28]** |
| **Real-time sync** | Durable Object (SQLite-backed) per garden | One authority for the garden. Hibernation makes idle free. |
| **Frontend** | TypeScript strict + a small reactive framework | Mobile-first, PWA-installable, no app-store fee. |
| **Styling** | Tailwind CSS v4, CSS-first `@theme` tokens | Token system, dark theme, no component library needed for pixel art. |
| **Client state** | Hand-written store | The state is small and the sync model is narrow. |
| **Art** | Hand-authored pixel art, generated as sprite sheets | Cheap, distinctive, and matches the Valheim reference. |
| **Audio** | Short procedurally-generated or hand-edited loops | Must be small and muted by default. |
| **Auth** | None — garden URL contains a capability token | Two people, one garden. No accounts, no passwords, no email. |
| **CI/CD** | GitHub Actions | Same as the sibling project. |

### 9.2 Why no app store

Confirmed by the constraint: Apple's Developer Program is **$99/year** and Google Play is **$25 one-time** plus a per-purchase cut. **[SOURCED 30]** A personal, non-commercial gift between two people does not justify either, and the iOS review process for a personal-use app is not designed for this. A PWA installed to the home screen on iOS Safari gives an app icon, a splash screen and offline caching, at $0.

### 9.3 Why PWA rather than native

**[INFERENCE]** The requirement is "a website, primarily used on a phone". A PWA satisfies that with no store, no signing, no review, and no per-platform codebase. The constraint that matters: on iOS, PWA push notifications require the app to be **added to the home screen** — they do not work from a Safari tab. **[SOURCED 31]** Since reminders are a load-bearing mechanic (§10), the install prompt must be prominent and the design must degrade gracefully without notifications.

### 9.4 The offline question

**[INFERENCE]** Her habit log must work with no network — she may be at the gym, or the connection may be gone. But the garden is shared state and needs the server. The resolution is a **local-first log with server reconciliation**: the client writes check-ins locally and syncs when it can; the server is authoritative for the garden. Because there are exactly two clients and check-ins are idempotent per (habit, date), a last-write-wins merge on a per-day basis is sufficient and correct. No CRDT is needed for this data shape.

### 9.5 The stack risks, named

**[INFERENCE]**
1. **Free-tier ceiling.** 100,000 requests/day and 10ms CPU/request on Workers Free. Two people generating maybe 20 requests/day is a 4,000× margin. Not a risk.
2. **DO SQLite storage billing changed in January 2026.** Storage billing for SQLite-backed DOs became enabled in January 2026, with the free tier at 5GB total. **[SOURCED 28]** Our data is kilobytes. Not a risk, but it is a *change*, and the research doc must be re-checked against current pricing at implementation time.
3. **Pixel art is the real cost.** Not technical — artistic. Every plant variety needs an authored sprite. Budget the time.
4. **iOS PWA notification fragility.** See §9.3.
5. **One garden, one DO, one owner account.** If the Cloudflare account is the partner's personal one and he loses it, the garden's history is in his account. **[INFERENCE]** The mitigation is a periodic full export of the garden state to a static JSON file in the repo. Cheap insurance, and it makes the whole project forkable.

---

## 10. The daily loop

**[INFERENCE]** The target: **one tap** to record a habit. Opening the app must feel like a garden visit, not a form.

```
OPEN  →  the garden, at her current season, dog included
      →  today's five core plots, each a single button showing its plant state
      →  tap a plot →  immediate feedback (sound, sprout animation, dog reacts)
      →  that plot now shows a seedling for today
      →  optional: the plot's "bonus" line (a second tap for a bonus habit)
      →  close the app
```

**The critical detail: one tap, and the tap is the habit.** Not "tap → open a modal → tap confirm → tap submit". One tap records it. Undo must be one tap as well, and must not be scolded.

**Where the immediate feedback comes from.** The reward-timing finding (§3.4) requires feedback within about two seconds. That means: a sound, a sprite change, and the dog reacting — all triggered by the tap, not by a round trip to the server. The server sync happens in the background. **[INFERENCE]** This is a hard architectural constraint, not a nicety: if the sprout animation waits for the server, the game feels broken on a slow connection.

**Reminders.** Research on gamified apps found notifications to be a significant predictor of checking the app. **[SOURCED 17]** But reminders must be *gentle* — a reminder that says "you are behind" triggers the anxiety that §6.5 forbids. The reminder should be neutral and pleasant: "the garden is waiting", not "you have 2 habits left".

**The evening wind-down.** **[INFERENCE]** The daily loop benefits from having a natural close, the way a Stardew day ends at the bed. One gentle end-of-day state, in which the garden shows what grew today, and the day's plants are "settled" for the season.

---

## 11. What could still go wrong, and what would tell us early

**[INFERENCE]** The honest list of ways this project fails, with the earliest observable symptom.

| Risk | Symptom that appears first | Mitigation |
|---|---|---|
| **The tap becomes the habit** | She is logging habits she did not do, or the app gets opened reflexively without doing anything | Plant variety depends on the habit; weekly review shows the garden lagging the logs. Must be watched. |
| **The 7-day window is not enough** | She still feels a "reset" when she misses a day | Widen to 14 days; the plant growth curve already tolerates gaps. |
| **Gamification wears off** (documented — Agarwal et al. found gains "modest… not sustained during follow-up") | Month two feels flat | Seasons, crosses, and the two-player notices. Also: accept it. See below. |
| **The partner feature feels like surveillance** | She starts logging less, or stops sharing the link | Enforce §8.2 in the data model, not the UI |
| **The art is not charming enough** | She opens it, feels nothing | This is the highest-cost risk. Prototype the plant sprites first, before the app. |
| **She cheats** | — | She is honest; this is not a risk. |

**On gamification wearing off.** The systematic review evidence is clear that gamified interventions produce modest and often non-sustained benefits. **[SOURCED 17]** **[SOURCED 32]** **[SOURCED 33]** This is not a failure of the design; it is the expected shape of the phenomenon. The game's job is to carry her through the ~66-day window when habits become automatic **[SOURCED 1]** and then gracefully become a garden she enjoys tending. Designing for permanent engagement with the *game* is the wrong goal, and chasing it would push us straight into the extrinsic-reward-take-over failure the cozy literature warns about. **[SOURCED 27]**

**The one metric that matters.** Not streaks. Not plants. **Days in the first 66 during which she did at least three of the five core habits.** Everything else in the design serves that number.

---

## 12. Open questions for the product owner

**Nothing here blocks the prototype.** Each question below carries a recommended
default, and the defaults are the ones the design in this document already
assumes. They are recorded so that a later change of mind is a deliberate edit
to a known decision rather than a silent drift. Where a question genuinely
needs her answer rather than yours, it says so.

| # | Question | Recommended default | Why |
|---|---|---|---|
| **Q1** | Should the partner be able to see *which* habit each plant came from? | **No.** | §8.2. Keeps the garden a consequence, not a scorecard. |
| **Q2** | Should he be able to leave things in the garden (gnome, note)? | **Yes, and they must not affect her habits.** | Gives him participation without control. SDT autonomy. |
| **Q3** | Do we need notifications at all in v1? | **Yes for the partner only (new plant / cross). No for her in v1.** | Her reminder cadence is unknown; the partner's delight moment is well-defined and low-volume. Revisit after 2 weeks of real use. |
| **Q4** | Is the dog allowed to be *named* by her? | **Yes.** | A tiny act of authorship; SDT autonomy; costs nothing. |
| **Q5** | Are the five core habits right, and what are the targets? | **As proposed in §4.2, pending her input.** | She must own the targets. A target she did not choose is a goal she will not pursue. |
| **Q6** | Is 20 minutes the right reading target? | **Yes, floor not ceiling.** | §4.2. |
| **Q7** | Does the core set need an explicit rest day? | **No. There is no rest day.** | §6.3. The rolling window already handles irregularity; adding a scheduled rest day implies missing it is a failure. |
| **Q8** | Should the garden be shared as a URL with a capability token, or with a login? | **Capability token in the URL.** | Two people, no accounts, no passwords, no email. Matches the sibling project. |
| **Q9** | Do we ship the offline-first local log, or require connectivity? | **Ship local-first.** | She will use it at the gym. §9.4. |
| **Q10** | Who owns the Cloudflare account and the domain? | **The partner's, as a documented personal project.** | Either is fine; it must be *written down* before implementation, because the garden's history lives there. |
| **Q11** | Do we prototype the pixel art before the app? | **Yes.** | §11 — the art is the highest-cost risk. A sprite sheet of one plant family proves or kills the aesthetic. |
| **Q12** | Is there a name for the dog, and does the game have a title beyond "Dogwood Grove"? | **Dogwood Grove**; the dog is named by her. | §5.3. |

---

## 13. Traceability

### 13.1 Design claims to sources

| Design decision | Source | Type |
|---|---|---|
| 66-day habit formation window; 18–254 day range | [1], [2] | Sourced |
| One missed day does not materially disrupt habit formation | [1] | Sourced |
| Implementation intentions work; corrected effect d = 0.15 | [3], [4], [5] | Sourced |
| If-then plans can impair behavioural flexibility | [6] | Sourced |
| SDT: autonomy, competence, relatedness | [7] | Sourced |
| Overjustification; external rewards legitimate for unattractive tasks | [8], [9] | Sourced |
| Mastery experiences build self-efficacy | [10], [11] | Sourced |
| Immediate feedback fuels absorption; nested cycles prevent addiction | [12] | Sourced |
| What-the-hell effect; guilt-machine streak design | [13], [14] | Sourced |
| Reading: 30 min/day longevity benchmark; time beats volume | [15], [16] | Sourced |
| Hydration: 2.7–3.7 L/day; NHS 6–8 cups | [18], [19] | Sourced |
| Notifications predict app checking; competition/leaderboards negatively associated | [17] | Sourced |
| Streak progress feels smaller as streaks grow | [26] | Sourced |
| Variable-ratio reinforcement and compulsion loops | [25] | Sourced |
| Virtual pets: emotional attachment; neglect-and-death is the defining mechanic | [20], [21], [22] | Sourced |
| Cozy principles: safety, known, softness, safe rituals, abundance, low-pressure | [23], [27] | Sourced |
| Stardew: daily cycle as ritual; sound design; clock anxiety | [24] | Sourced |
| Cloudflare free-tier limits and no-bill failure mode | [28], [29] | Sourced |
| App store fees | [30] | Sourced |
| iOS PWA push requires home-screen install | [31] | Sourced |
| Gamification benefits modest and often not sustained | [17], [32], [33] | Sourced |

### 13.2 Claims that are inference, not evidence

Every item below is **this document's reasoning**, not a finding. They are the parts most likely to be wrong and are the ones to test first.

1. That a plant family per habit is better than a single generic currency (§5.2).
2. That the garden-as-consequence is the mechanism that makes the partner feature safe (§8.1).
3. That a 7-day rolling window is the right window (§6.4).
4. That the two-layer immediate/growing reward satisfies the timing research (§3.4).
5. That the 28-day season is the right rhythm (§5.4).
6. That crossings are the right "set to complete" for a sorting-game lover (§5.2).
7. That the core/bonus split at 5+7 is the right burden (§4.2, §4.4).
8. That last-write-wins per-day reconciliation is sufficient (§9.4).

### 13.3 Known gaps in this research

- **No primary source on habit trackers as *games* specifically.** The BCT literature measures engagement, not the game-ness. The claim that a garden beats a clicker is an inference from the overjustification and reward-timing literature, not a directly tested finding.
- **No source on the specific claim "a partner's shared view increases the habit-former's adherence."** Co-Drink (a two-bottle hydration study with intimate partners) is the closest analogue, but it used physical ambient feedback, not a shared game. **[SOURCED 34]** It supports the *direction*; it does not validate the mechanism.
- **No source on pixel art as a motivational factor.** §7 is aesthetic and production reasoning, not behavioural science.
- **No source on habit tracker attrition rates.** The abandonment claim rests on the what-the-hell effect and practitioner reports, not on a measured attrition curve for this app category.
- **Sleep as a habit is under-researched here.** Rejected from the core set on judgement, not on a systematic search.

---

## 14. Bibliography

1. **Lally, P., van Jaarsveld, C. H., Potts, H. W. W., & Wardle, J. (2010).** "How are habits formed: Modelling habit formation in the real world." *European Journal of Social Psychology*, 40(6), 998–1009. — https://onlinelibrary.wiley.com/doi/10.1002/ejsp.674
2. **Singh, B., et al. (2024).** "Time to Form a Habit: A Systematic Review and Meta-Analysis of Health Behaviour Habit Formation and Its Determinants." *Healthcare*, 12(24), 2448. — https://pmc.ncbi.nlm.nih.gov/articles/PMC11641623/
3. **Gollwitzer, P. M., & Sheeran, P. (2006).** "Implementation intentions and goal achievement: A meta-analysis of effects and processes." *European Review of Social Psychology*, 36(1), 69–119. — https://www.tandfonline.com/doi/full/10.1080/10463283.2006.1144600
4. **Sheeran, P., Listrom, A., & Gollwitzer, P. M. (2024).** "The when and how of planning: Meta-analysis of the scope and components of implementation intentions in 642 tests." *European Review of Social Psychology*, 36(1). — https://www.tandfonline.com/doi/abs/10.1080/10463283.2024.2334563
5. **neur.ro (2026).** "Implementation intentions" — evidence summary and Bayesian correction. — https://neur.ro/en/implementation-intentions
6. **van Timmeren, T., & de Wit, S. (2023).** "Instant habits versus flexible tenacity: Do implementation intentions accelerate habit formation?" *Q J Exp Psychol*. — https://journals.sagepub.com/doi/10.1177/17470218221147024
7. **Ryan, R. M., & Deci, E. L. (2000).** "Self-determination theory and the facilitation of intrinsic motivation, social development, and well-being." *American Psychologist*, 55(1), 68–78. — https://selfdeterminationtheory.org/SDT/documents/2000_RyanDeci_SDT.pdf
8. **Wikipedia (2026).** "Overjustification effect" — includes the moderator that external rewards help for unattractive tasks. — https://en.wikipedia.org/wiki/Overjustification_effect
9. **Dahlstrøm, C., et al. (2017).** "Impacts of gamification on intrinsic motivation." *TPD*, 4505, NTNU. — https://www.ntnu.edu/documents/139799/1279149990/04+Article+Final_camildah_fors%C3%B8k_2017-12-06-13-53-55_TPD4505.Camilla.Dahlstr%C3%B8m.pdf
10. **Bandura, A. (1977).** "Self-efficacy: toward a unifying theory of behavioral change." *Psychological Review*, 84(2), 191–215. — https://www.apa.org/research-practice/conduct-research/self-efficacy-human-agency
11. **Sheeran, P., et al. (2016).** "Self-efficacy and health-related behaviours." *Health Psychology*. — https://www.apa.org/research-practice/conduct-research/self-efficacy-human-agency
12. **Mign.io (2026).** "Why Games Are Addictive: Latest Research on Human Behavior Principles and Applications" — reward timing: immediate feedback plus nested cycles fuels absorption; immediate feedback alone fuels addiction. — https://www.mign.io/en/articles/58217/
13. **Polivy, J., & Soncan, G. (1991).** "Effects of the 'what-the-hell' effect on long-term goal pursuit." *Journal of Personality and Social Psychology*. — https://thedecisionlab.com/biases/what-the-hell-effect
14. **Mursa (2026).** "Best Habit Tracker App: Build Streaks Without Guilt" — practitioner account of the guilt-machine pattern and the 80% rule. — https://www.mursa.me/blog/best-habit-tracker-app-no-guilt
15. **UPMC HealthBeat (2026).** "How Reading Is Good for Your Health" — 3.5 hours/week (30 min/day) longevity benchmark. — https://share.upmc.com/2026/07/health-benefits-reading
16. **ABC News (2026).** "Are reading goals helpful or performative?" — time-based goals over volume; Dr Novitz. — https://www.abc.net.au/news/2026-01-03/how-to-read-more-in-the-new-year/105977668
17. **Frontiers in Psychology (2023).** "Potential associations between behavior change techniques and engagement with mobile health apps: a systematic review." — notifications predict checking; competition and leaderboards negatively associated. — https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2023.1227443/full
18. **National Academies of Sciences, Engineering, and Medicine.** Dietary Reference Intakes for Water — 2.7 L/day (women), 3.7 L/day (men), including food. — https://www.nationalacademies.org/hmd/Reports/2005/Dietary-Reference-Intakes-for-Water-Potassium-Sodium-Chloride-and-Sulfate.aspx
19. **NHS (n.d.).** "Water: how much you need and where to get it" — 6 to 8 cups or glasses of fluid a day for adults. — https://www.nhs.uk/live-well/eat-well/food-guidelines-and-food-labels/water-drinks-nutrition/
20. **Kusahara, M. (2001).** "Playing with the pet: understanding the role of virtual pets in human relationships." — *Virtual Pet: Trends of Development*, Springer. — https://link.springer.com/chapter/10.1007/978-3-030-37737-3_47
21. **Dodd, M., Fowler, A., & Lottridge, D. (2025).** "Purr-ogrammed love: A narrative review of virtual pets." *Entertainment Computing*, 54, 100958. — https://www.sciencedirect.com/science/article/pii/S1875952125000382
22. **Sun, Q., et al. (2026).** "Hyper-Personalized Virtual Companion: Generative Tamagotchi to Cultivate Personal Goals." *ACM Hypertext '26*. — https://dl.acm.org/doi/10.1145/3800935.3830854
23. **Project Horseshoe (2017).** "Cozy Game Design" — safety, known, relaxed, soft, abundance, low-pressure, safe rituals. — https://www.projecthorseshoe.com/reports/ph17/ph17r3.htm
24. **Kokutech (2025).** "Stardew Valley Design Analysis: World Building Lessons for Game Developers" — daily cycle, sound design, and the anxiety of the clock. — https://www.kokutech.com/blog/gamedev/design-patterns/world-building/stardew-valley
25. **Ferster, C. B., & Skinner, B. F. (1957).** *Schedules of Reinforcement*. Appleton-Century-Crofft. — https://kic.kdheks.gov/fetch.php/TijVis/701224/Bf%20Skinner%20Behavioral%20Analysis.pdf
26. **UX Magazine (n.d.).** "The Psychology of Hot Streak Game Design" — perceived progress shrinks as streak length grows. — https://uxmag.com/articles/the-psychology-of-hot-streak-game-design-how-to-keep-players-coming-back-every-day-without-shame
27. **Krzywinska, T., Brown, D., Ma, M., Belinskiy, A., & Bhui, K. (2026).** "Coziness in Games: Second Homes, Audiences, and Esthetics." *Games and Culture*. — https://journals.sagepub.com/doi/10.1177/15554120241310920
28. **Cloudflare (2026).** "Durable Objects — Limits" and "Pricing." — https://developers.cloudflare.com/durable-objects/platform/limits/ and https://developers.cloudflare.com/durable-objects/platform/pricing/
29. **Cloudflare (2026).** "Durable Objects — Hibernation API." — https://developers.cloudflare.com/durable-objects/api/hibernation/
30. **Apple (n.d.).** "Apple Developer Program" — $99/year. **Google Play Console (n.d.).** "Registration fee" — $25 one-time. — https://developer.apple.com/programs/whats-included/ and https://support.google.com/googleplay/android-developer/answer/6112435
31. **WebKit (n.d.).** "Web Push API" — iOS requires the web app to be added to the Home Screen. — https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/
32. **Alzghoul, B., et al. (2024).** "The Effectiveness of Gamification in Changing Health-related Behaviors: A Systematic Review and Meta-analysis." *The Open Public Health Journal*, 17. — https://www.openpublichealthjournal.com/VOLUME/17/ELOCATOR/e18749445234806/FULLTEXT/
33. **Agarwal, N., et al. (2021).** Gamification and social support for physical activity in veterans with overweight and obesity — RCT; gains modest and not sustained at follow-up. As tabulated in [32]. — https://www.openpublichealthjournal.com/VOLUME/17/ELOCATOR/e18749445234806/FULLTEXT/
34. **Cheng, Y., et al. (2022).** "Co-Drink: Exploring Social Support Water Bottles to Increase the Hydration Status of Individuals with Intimate Relationship." *CHI '22*. — https://dl.acm.org/doi/10.1145/3490355.3490365
35. **Litos, M., et al. (2024).** "Reading quantified: A qualitative study exploring the impact of digital reading trackers on reading intentions and behaviors." *University of Twente*. — https://essay.utwente.nl/fileshare/file/100702/Schiffer_BA_BMS.pdf
36. **Sars, M., et al. (2024).** "The Effects of a Gamified Health App on Motivation and Health Behaviour Change" (behavioral-science summary of the mobile-health gamification literature). — https://thebehavioralscientist.com/
37. **Rodger, C., et al. (2024).** "Habitualness, reward and external constraints: Exploring the underlying influences of daily water intake." *Applied Psychology: Health and Well-Being*. — https://iaap-journals.onlinelibrary.wiley.com/doi/full/10.1111/aphw.12598
38. **Ku, B., et al. (2024).** "Gamification of Behavior Change: Mathematical Principle and Proof-of-Concept Study." *JMIR Serious Games*, 12(1), e43078. — http://games.jmir.org/2024/1/e43078
