# Starting a game project: which documents, and what they should look like

Research date: 2026-12-20. Scope: what professional game developers write during pre-production, how each document is shaped, and which of them a 1–2 person team building a game-like app (Dogwood Grove, a cozy garden habit-tracker PWA) actually needs.

**Sourcing rules used here.** Every claim carries an inline link. Primary sources (the author's own article, talk page, paper or official tool page) were fetched and read for this report. Where only a secondary summary or a search-result excerpt could be reached, the claim says so. Claims that could not be checked against any source are marked **(unverified)**. Quotes are under 15 words, at most one per source.

---

## 1. Summary: the starter set for a small team, in order

1. **A one-page concept / pitch (one-sheet).** Title, one-sentence concept, player fantasy, key features, platform, audience. One to two pages at most. This is the oldest and most consistently recommended starting document ([Ryan 1999, Part 1](https://www.gamedeveloper.com/design/the-anatomy-of-a-design-document-part-1-documentation-guidelines-for-the-game-concept-and-proposal); [Rogers, *Level Up!*](https://www.oreilly.com/library/view/level-up-the/9780470688670/ch19.html); [Unity one-page plan](https://unity.com/blog/one-page-game-design-document)).
2. **A vision statement with 3–5 design pillars.** Teams that share a clear vision get better results. In the Game Outcomes Project survey, a shared vision correlated with outcomes far more strongly than having a design document did ([Tozour, Game Outcomes Project Part 3](https://gamedeveloper.com/business/the-game-outcomes-project-part-3-game-development-factors)).
3. **A core-loop diagram plus an MDA / experience-goal statement.** Write down the intended feeling (aesthetics) first, then the mechanics meant to produce it ([Hunicke, LeBlanc & Zubek 2004](https://cdn.aaai.org/Workshops/2004/WS-04-04/WS04-04-001.pdf); [Cook, "Loops and Arcs"](https://lostgarden.com/2012/04/30/loops-and-arcs/)).
4. **A prototype plan, then a playable.** Pre-production exists to find the game by building prototypes, not by writing long documents. It ends with a "first playable" and a short macro design of about five pages ([Cerny, "Method"](https://www.slideshare.net/holtt/cerny-method)).
5. **A short, living GDD / functional spec, kept as a hub.** Must-build features first, uncertain ideas in an appendix, links instead of copied text ([Schubert 2008](https://zenofdesign.com/writing-better-shorter-system-docs); [Kelling 2014](https://www.gamedeveloper.com/design/writing-a-gdd-your-team-can-actually-use)).
6. **A technical design doc (TDD) that mirrors the functional spec**, plus **architecture decision records (ADRs)** for the choices that are expensive to reverse ([Ryan 1999, Part 2](https://www.gamedeveloper.com/design/the-anatomy-of-a-design-document-part-2-documentation-guidelines-for-the-functional-and-technical-specifications); [Nygard 2011](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions)).
7. **An art/style guide** (for a small team: one page of visual pillars plus a palette and reference board). Add an audio one-pager only if audio is part of the experience ([Quarles via A Sound Effect](https://asoundeffect.com/game-audio-design-document/)).
8. **A prioritised backlog of user stories with acceptance criteria**, and a scope list that says what is in, what is out, and what "done" means ([Cohn, Mountain Goat Software](https://www.mountaingoatsoftware.com/agile/user-stories); [Unity one-page plan](https://unity.com/blog/one-page-game-design-document)).
9. **A lightweight milestone plan, risk list and playtest plan.** Who tests what and when, and the questions each test must answer ([Fullerton, *Game Design Workshop*, ch. 9 "Playtesting"](https://www.routledge.com/link/link/p/book/9781032607016), table of contents only).

For a gamified app rather than a full game: skip the narrative bible, the level design documents and the full art bible. Keep the concept, pillars, loop/MDA statement, prototype plan, spec, ADRs, style guide, backlog and playtest plan.

---

## 2. Per-document reference

### 2.1 Concept document / one-sheet / pitch

- **Purpose.** Express the core idea and get a go/no-go decision. Ryan describes the concept document as the piece that goes to the director of product development to decide whether to pursue the game ([Ryan, Part 1](https://www.gamedeveloper.com/design/the-anatomy-of-a-design-document-part-1-documentation-guidelines-for-the-game-concept-and-proposal)).
- **When.** First, before any other document.
- **Outline (Ryan 1999).** Introduction, Background (optional), Description, Key features, Genre, Platform(s), Concept art (optional) ([Ryan, Part 1](https://www.gamedeveloper.com/design/the-anatomy-of-a-design-document-part-1-documentation-guidelines-for-the-game-concept-and-proposal)).
- **Outline (Unity 2026 one-page plan).** Title, one-sentence concept, core loop, goal/win/lose, controls, must-haves, should/could-haves, won't-have-this-time, look and sound, inspiration, who it's for, done means, milestones ([Unity](https://unity.com/blog/one-page-game-design-document)).
- **Length.** Ryan: "a one- to two-page document" ([Part 1](https://www.gamedeveloper.com/design/the-anatomy-of-a-design-document-part-1-documentation-guidelines-for-the-game-concept-and-proposal)). Rogers' one-sheet is one page. His follow-on "ten-pager" gives each topic roughly a page and is a guideline rather than a fixed format ([*Level Up!* ch. 19, O'Reilly](https://www.oreilly.com/library/view/level-up-the/9780470688670/ch19.html); verified through the O'Reilly excerpt shown in search results, not the full text). An agile variant is a 30-second, roughly three-sentence pitch plus a vision document of about five pages ([Moore 2015](https://www.gamedeveloper.com/design/transitioning-to-agile-part-2-agile-design-documentation)).
- **Owner.** Lead designer / creative lead.
- **Living or frozen.** Mostly frozen. Ryan says to start a new concept document and proposal when the core vision changes ([Part 2](https://www.gamedeveloper.com/design/the-anatomy-of-a-design-document-part-2-documentation-guidelines-for-the-functional-and-technical-specifications)). Unity treats its one-page plan as a working tool to revise whenever the project changes ([Unity](https://unity.com/blog/one-page-game-design-document)).
- **Tools.** Any doc tool. One page.

### 2.2 Game proposal

- **Purpose.** A formal pitch for funding and resources, written only for concepts worth the cost ([Ryan, Part 1](https://www.gamedeveloper.com/design/the-anatomy-of-a-design-document-part-1-documentation-guidelines-for-the-game-concept-and-proposal)).
- **Small-team relevance.** Not needed for a self-funded 1–2 person project. Its useful parts, such as the market/audience reasoning and the risk analysis, can live in the vision document.

### 2.3 Vision statement and design pillars

- **Purpose.** Give the team one shared picture of the game, plus filters for deciding what belongs in it.
- **Evidence.** Game Outcomes Project Part 3: "Team Focus", which includes a strong shared vision, correlated with outcomes at about 0.50. A design document clearly specifying the game correlated below 0.2 and was linked mainly to timeliness ([Tozour 2015](https://gamedeveloper.com/business/the-game-outcomes-project-part-3-game-development-factors)). The data is correlational survey data. The talk itself covers what can and cannot be proven ([GDC Vault listing](https://gdcvault.com/play/1023258/The-Game-Outcomes-Project-How)).
- **Shape.** Pillars as 3–5 short, evocative filters. Audio director Zachary Quarles uses this format for audio, and it carries over to the game as a whole ([A Sound Effect](https://asoundeffect.com/game-audio-design-document/)). Plus the target player and what makes the game different ([Moore 2015](https://www.gamedeveloper.com/design/transitioning-to-agile-part-2-agile-design-documentation)).
- **Living or frozen.** Frozen once agreed. Quarles locks pillars down after iterating with the other disciplines and then uses them as a "north star" ([A Sound Effect](https://asoundeffect.com/game-audio-design-document/)).

### 2.4 Experience goals: MDA statement and Game Design Canvas

- **MDA.** Mechanics are "the particular components of the game, at the level of data representation and algorithms". Dynamics are the run-time behaviour of the mechanics acting on player input and on each other. Aesthetics are "the desirable emotional responses evoked in the player". Designers work from mechanics toward aesthetics, while players experience aesthetics first ([Hunicke, LeBlanc & Zubek 2004, AAAI workshop PDF](https://cdn.aaai.org/Workshops/2004/WS-04-04/WS04-04-001.pdf); [AAAI listing](https://aaai.org/papers/ws04-04-001-mda-a-formal-approach-to-game-design-and-game-research/)). The paper's eight aesthetics are Sensation, Fantasy, Narrative, Challenge, Fellowship, Discovery, Expression and Submission ("game as pastime") (same PDF). For a cozy habit app, the relevant targets are probably Submission and Expression, plus Fellowship for the partner view.
- **Game Design Canvas (Brice Morrison, 2011).** Five boxes: Core Experience, Base Mechanics, Punishment & Reward systems, Long-Term Incentive, Aesthetic Layout ([Morrison, Game Developer](https://gamedeveloper.com/design/introduction-to-the-game-design-canvas)). Miro hosts a "Game Design Canvas" template ([Miro](https://miro.com/templates/game-design-canvas/)). Whether that template derives from Morrison's canvas is **(unverified)**.
- **Lenses.** Schell's *The Art of Game Design: A Book of Lenses* gives 100+ question sets ("lenses") for examining a design. A companion card deck exists ([Routledge, 3rd ed.](https://www.routledge.com/The-Art-of-Game-Design-A-Book-of-Lenses/Schell/p/book/9781138632059); the lens count comes from publisher listing excerpts).
- **Length.** One page or one canvas.

### 2.5 Core-loop diagram

- **Purpose.** Show what the player repeats: model → action → system → feedback → updated model. Cook contrasts loops, which are built for repetition and mastery, with arcs, "a broken loop you exit immediately" that deliver one-time content ([Cook 2012](https://lostgarden.com/2012/04/30/loops-and-arcs/)).
- **How pros use it.** Break the game into loops and arcs and ask "what repeats and what does not?". Strip the arcs out to test whether the loops stand on their own ([Cook 2012](https://lostgarden.com/2012/04/30/loops-and-arcs/)). Unity's one-page plan has a dedicated "Core loop" field ([Unity](https://unity.com/blog/one-page-game-design-document)).
- **Shape.** A single diagram with notes. Librande's one-page style applies: a strong central image, white space and annotations ([Game Developer summary of Librande](https://gamedeveloper.com/design/video-one-page-designs)).
- **Living or frozen.** Living until the prototype validates it.

### 2.6 Prototype plan / first playable / vertical slice

- **Purpose.** Find the game. Cerny's "Method" splits development into pre-production ("capturing lightning") and production. Pre-production builds successive prototypes and ends with a "publishable" first playable, roughly two levels at shippable quality, plus a macro design of about five pages. Micro design is deferred to production. Discarded work is expected ([Cerny, "Method" slides](https://www.slideshare.net/holtt/cerny-method); this is a hosted copy of the deck, not the original 2002 talk recording). Sources disagree on whether the Method was first presented at D.I.C.E. 2002 or GDC Europe 2002 **(venue unverified)**.
- **Vertical slice.** There is no single agreed definition. It is generally a cross-section of final-quality art, gameplay and systems, used to estimate scope ([Game Developer blog, "What you should take out of pre-production"](https://www.gamedeveloper.com/game-platforms/what-you-should-take-out-of-pre-production); a blog post, so treat it as secondary).
- **Outline for a small team.** Question the prototype answers, build scope, success criteria, timebox, what gets thrown away.
- **Living or frozen.** One plan per prototype, closed with a short result note.

### 2.7 Game design document (GDD) / functional specification

- **Purpose.** Describe what the game does from the user's perspective. Ryan's core sections are Game Mechanics, User Interface, Art and Video, Sound and Music, Story (if any) and Level Requirements. The lead designer writes it with the producer's agreement. Length should not be a goal ([Ryan, Part 2](https://www.gamedeveloper.com/design/the-anatomy-of-a-design-document-part-2-documentation-guidelines-for-the-functional-and-technical-specifications)).
- **Modern shape.**
  - Keep it short. Put must-build features first in full detail and uncertain ideas in a marked appendix. Use diagrams and mockups. Link to other documents rather than copying them. Specify end-user requirements and leave the technical solutions to engineers ([Schubert 2008](https://zenofdesign.com/writing-better-shorter-system-docs)).
  - Use a wiki or hub with one owner and one fixed vocabulary. Keep all in-game text in one place. Track priorities in a backlog, not inside the GDD ([Kelling 2014](https://www.gamedeveloper.com/design/writing-a-gdd-your-team-can-actually-use)).
- **Rogers' ladder.** One-sheet → ten-pager → beat chart → GDD. The GDD should be "just long enough" to describe the game accurately ([*Level Up!*, O'Reilly excerpt](https://www.oreilly.com/library/view/level-up-the/9780470688670/ch19.html); excerpt-level verification).
- **Owner.** Lead designer.
- **Living or frozen.** Living. Ryan routes every change through the spec as an update or addendum ([Part 2](https://www.gamedeveloper.com/design/the-anatomy-of-a-design-document-part-2-documentation-guidelines-for-the-functional-and-technical-specifications)).
- **Indie templates.** Benjamin "HeadClot" Stanley's GDD template (with Alec Markarian; reformatted by Brandon Fedie) has five sections: Overview, What sets this project apart?, Story and Gameplay, Assets Needed, Schedule ([Google Doc](https://docs.google.com/document/d/1axeeBWp683LPU8gCBQQqmquHMYHuG3uhNTN0LjSJBKk/mobilebasic)). Its license requires crediting the authors.

### 2.8 Technical design document (TDD) / technical specification

- **Purpose.** Describe how the game is built, from the system's perspective. It is the programmers' working blueprint ([Ryan, Part 2](https://www.gamedeveloper.com/design/the-anatomy-of-a-design-document-part-2-documentation-guidelines-for-the-functional-and-technical-specifications)).
- **Shape.** Mirrors the functional spec so every feature is covered. It defines program areas and tasks that feed the schedule. Programmers review each other's sections (same source).
- **Owner.** Lead programmer / technical director. Area owners write their own sections (same source).
- **Living or frozen.** Living. A change to the functional spec can invalidate the TDD and the schedule (same source).

### 2.9 Architecture decision records (ADRs)

- **Purpose.** Keep a record of significant decisions and why they were made.
- **Shape (Nygard 2011).** Title (numbered, a short noun phrase), Context (the forces involved, stated neutrally), Decision ("We will…"), Status (proposed / accepted / deprecated / superseded), Consequences (positive, negative and neutral). One to two pages. Stored in the repo as `doc/arch/adr-NNN.md`, numbered sequentially, numbers never reused. A reversed decision is kept and marked superseded with a pointer to its replacement ([Nygard](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions)).
- **Living or frozen.** Each record is append-only. The set of records grows over time.
- **Game relevance.** Sweatman (Jagex) suggests limiting larger documents to research summaries and records of design decisions ([MCV 2014](https://www.mcvuk.com/development-news/death-of-the-game-design-document/)). The ADR form fits design decisions as well as technical ones.

### 2.10 Art bible / style guide

- **Purpose.** Fix the visual identity before asset production. GDC's Art Direction Summit talks cover building a visual identity, for example ([GDC Vault, "Building a Visual Identity"](https://gdcvault.com/play/1028731/Art-Direction-Summit-Building-a)), and finding an art style cheaply ([GDC Vault, Devora](https://www.gdcvault.com/play/1028955/Art-Direction-Summit-Finding-Your)). Only the session listings were checked, not the talk content.
- **Typical contents.** Visual pillars, palette, shape language, character and environment references, UI style and do/don't examples **(unverified: no primary source fetched that lists sections)**.
- **Small-team form.** A moodboard plus a token file. Milanote's GDD guide puts the moodboard at the centre of a lightweight GDD ([Milanote guide](https://milanote.com/guide/game-design-document)).
- **Owner.** Art director, or the person making the art.

### 2.11 Audio design document

- **Shape (Quarles).** Audio pillars (3–5), an audio target (a reference video or a "beautiful corner" slice), and one short document per audio feature or system: name, vision, technical design and event design (create, play, stop, destroy). Small files rather than one master document. Pillars are locked once agreed. Feature documents stay editable ([A Sound Effect, 2016](https://asoundeffect.com/game-audio-design-document/)).
- **Small-team relevance.** Optional. One paragraph of audio pillars is enough when audio is secondary or muted by default.

### 2.12 Narrative / lore bible

- **Purpose.** Keep the world, the lexicon and the naming consistent across games and localisations. King's narrative lead maintains one with the localisation team ([Game Developer on Tracey John, GDC 2019](https://www.gamedeveloper.com/design/crash-meetings-keep-a-lore-bible-and-other-narrative-design-tips-learned-at-king)).
- **Small-team relevance.** Skip a full bible. A glossary plus an approved-copy table covers what a gamified app needs. Kelling's "centralise all text" advice also applies ([Kelling](https://www.gamedeveloper.com/design/writing-a-gdd-your-team-can-actually-use)).

### 2.13 Production plan, milestones, scope and risk register

- **Evidence.** Ryan: the technical spec feeds the schedule, and schedules must be reassessed when the spec changes ([Part 2](https://www.gamedeveloper.com/design/the-anatomy-of-a-design-document-part-2-documentation-guidelines-for-the-functional-and-technical-specifications)). Cerny: a team that cannot reach a publishable first playable should be cancelled. This makes the first-playable milestone the greenlight gate ([Cerny slides](https://www.slideshare.net/holtt/cerny-method); greenlight claim seen in search excerpts of the deck). Unity's plan includes "Done means", "Milestones" and an explicit won't-have list ([Unity](https://unity.com/blog/one-page-game-design-document)).
- **Small-team form.** A milestone table (milestone, exit criteria, date) and a risk table (risk, likelihood, impact, mitigation, owner). A formal risk-register template from a games-specific primary source was **not found (unverified)**.

### 2.14 Playtest plan

- **Evidence.** Fullerton's *Game Design Workshop* (5th ed.) devotes chapter 9 to playtesting within a "playcentric", iterative process. It treats playtesting as continuous and as covering recruiting, preparation and analysis as well as play ([Routledge listing](https://www.routledge.com/link/link/p/book/9781032607016); [Taylor & Francis chapter page](https://www.taylorfrancis.com/chapters/mono/10.1201/b16671-15/playtesting-tracy-fullerton)). This rests on search excerpts, not the chapter text.
- **Small-team form.** For each test: the question, the players, the build, the script, what to observe, the decision it informs. For a two-person app, "players" may simply be the two users. Write down the experience goal you are testing (from the MDA statement).

### 2.15 Backlog and user stories

- **Shape.** "As a [type of user], I [want] to [do something], so that [benefit]". Acceptance criteria are "details that help the team understand whether a story has been completed correctly". Epics are large stories, split before they are built. Items near the top of the backlog are detailed, lower ones stay vague ([Cohn](https://www.mountaingoatsoftware.com/agile/user-stories)). Game-specific guidance: break features into stories about two sprints ahead, and split any story estimated over 16 hours ([Moore 2015](https://www.gamedeveloper.com/design/transitioning-to-agile-part-2-agile-design-documentation)).
- **Game context.** Clinton Keith's *Agile Game Development* (2nd ed., 2020) has a chapter "Why Design Documents Fail" and replaces up-front detail with an iterative backlog ([Mountain Goat book page](https://www.mountaingoatsoftware.com/books/agile-game-development-build-play-repeat); [O'Reilly TOC](https://www.oreilly.com/library/view/agile-game-development/9780136204831/)). The chapter title and themes were checked through search excerpts. The chapter text could not be fetched (HTTP 403).

---

## 3. Methods and tools professionals use

- **Prototype before you document.** Cerny argues against a 100-page up-front design document because it sets direction before the fundamentals are verified. He has pre-production build prototypes instead ([Cerny slides](https://www.slideshare.net/holtt/cerny-method)). Sweatman (Jagex) recommends quick paper or digital prototypes, "fail often" ([MCV](https://www.mcvuk.com/development-news/death-of-the-game-design-document/)).
- **One-page designs.** Librande (GDC 2010) asks: "why create a document with more than one page if most people only read the first page anyway?" ([GDC Vault](https://www.gdcvault.com/play/1012356/One-Page)). His pages are annotated diagrams, matrices or flowcharts with a strong central image, dated when printed ([Game Developer summary](https://gamedeveloper.com/design/video-one-page-designs)).
- **Living, hub-style documents.** A wiki or hub GDD with linked detail pages and one owner ([Kelling](https://www.gamedeveloper.com/design/writing-a-gdd-your-team-can-actually-use)). Live online tools rather than Word ([Sweatman](https://www.mcvuk.com/development-news/death-of-the-game-design-document/)). Librande's counterpoint: wikis often break the relationships between design elements ([Game Developer summary](https://gamedeveloper.com/design/video-one-page-designs)).
- **Canvases and visual boards.** Game Design Canvas ([Morrison](https://gamedeveloper.com/design/introduction-to-the-game-design-canvas)). Miro canvas template ([Miro](https://miro.com/templates/game-design-canvas/)). Milanote's visual GDD board covering ideas, moodboard, worldbuilding, level design, characters and mechanics ([Milanote template](https://milanote.com/templates/game-design/game-design-document); [Milanote guide](https://milanote.com/guide/game-design-document)). Usage patterns in Notion and Confluence are **(unverified)**: no official Notion or Confluence game-design page was fetched.
- **Core-loop and MDA framing.** See §2.4–2.5.
- **Decision records.** Nygard ADRs (§2.9).
- **Backlogs and user stories.** See §2.15. Kelling keeps priorities in the backlog, not the GDD.
- **Staged documents.** Ryan's ladder: concept → proposal → functional spec → technical spec → level designs ([Part 1](https://www.gamedeveloper.com/design/the-anatomy-of-a-design-document-part-1-documentation-guidelines-for-the-game-concept-and-proposal)). Rogers' ladder: one-sheet → ten-pager → beat chart → GDD ([O'Reilly excerpt](https://www.oreilly.com/library/view/level-up-the/9780470688670/ch19.html)).
- **Lenses.** Schell's question sets used as review checklists ([Routledge](https://www.routledge.com/The-Art-of-Game-Design-A-Book-of-Lenses/Schell/p/book/9781138632059)).

**Indie vs AAA.** AAA uses the full ladder: proposal for funding, separate functional and technical specs, art, audio and narrative bibles, milestone-gated first playable and vertical slice (Ryan; Cerny; King's lore bible "huge and takes forever to load"). Indie and small teams compress this into a one-page plan, a visual board, a backlog and early playtests. Kelling notes small games may need only a pitch document, storyboards or user stories ([Kelling](https://www.gamedeveloper.com/design/writing-a-gdd-your-team-can-actually-use); [Unity](https://unity.com/blog/one-page-game-design-document); [Milanote](https://milanote.com/guide/game-design-document)). Sweatman notes that outsourced or multi-studio projects may still need central design documentation ([MCV](https://www.mcvuk.com/development-news/death-of-the-game-design-document/)).

---

## 4. Anti-patterns and criticisms of game documents

| Anti-pattern | Who says so |
|---|---|
| Nobody reads long documents; readers stop after page one | Librande, GDC 2010 ([Vault](https://www.gdcvault.com/play/1012356/One-Page); [summary](https://gamedeveloper.com/design/video-one-page-designs)) |
| Oversized documents go unread, drift from the build, lose credibility, and make features look bigger than they are | Schubert, *Game Developer* Dec 2008 ([zenofdesign.com](https://zenofdesign.com/writing-better-shorter-system-docs)). His GDC 2007 talk "Writing Great Design Documents" exists ([Vault](https://www.gdcvault.com/play/581/Writing-Great-Design)), but the Vault page has no description, so the talk's content is **(unverified)** |
| A 100-page up-front design document is wasteful and misleading because it sets direction before fundamentals are proven | Cerny, "Method" ([slides](https://www.slideshare.net/holtt/cerny-method)) |
| Detailed up-front documents only defer uncertainty; over-specification (e.g. clip counts) does not help | Keith, *Agile Game Development* (search excerpts of [O'Reilly ch. 7/14](https://www.oreilly.com/library/view/agile-game-development/9780136204831/); full text not fetched) |
| A design document's link to outcomes is weak (<0.2), mainly with timeliness; shared vision matters more | Tozour et al., Game Outcomes Project ([Part 3](https://gamedeveloper.com/business/the-game-outcomes-project-part-3-game-development-factors)) |
| GDDs embody untested assumptions, go stale, are rarely read, too rigid, and make failure expensive | Sweatman, Jagex ([MCV 2014](https://www.mcvuk.com/development-news/death-of-the-game-design-document/)) |
| Using the GDD to introduce designs, printing it, and tracking priorities inside it | Kelling ([Game Developer 2014](https://www.gamedeveloper.com/design/writing-a-gdd-your-team-can-actually-use)) |
| Changing the game without updating the spec; letting the TDD and schedule silently diverge | Ryan ([Part 2](https://www.gamedeveloper.com/design/the-anatomy-of-a-design-document-part-2-documentation-guidelines-for-the-functional-and-technical-specifications)) |
| Wikis that fragment the design's relationships | Librande ([summary](https://gamedeveloper.com/design/video-one-page-designs)) |
| Copying content between documents instead of linking (copies go stale) | Schubert 2008; Kelling 2014 |
| Deleting reversed decisions instead of superseding them | Nygard ([2011](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions)) |

Counter-view: Ryan (1999) wants every change to go through the documentation. The modern consensus keeps that discipline but with smaller, linked and visual documents.

---

## 5. Review checklist for a 1–2 person cozy, game-like app

Must = should exist before production code. Should = worth having early. Optional = only if the product needs it.

| # | Document | Must / Should / Optional | What "good" looks like |
|---|---|---|---|
| 1 | One-page concept / pitch | **Must** | One to two pages. Title, one-sentence concept, audience, key features, platform, won't-haves (Ryan; Unity; Rogers). Readable in under two minutes. |
| 2 | Vision and design pillars | **Must** | 3–5 short filters the team uses to cut features. Locked once agreed. Cited when scope is decided (Quarles; Game Outcomes). |
| 3 | Experience goals (MDA / canvas) | **Must** | Target aesthetics named (e.g. Submission, Expression, Fellowship), with the mechanics meant to produce them. Punishment/reward and long-term incentive stated (Hunicke et al.; Morrison). |
| 4 | Core-loop diagram | **Must** | One diagram: action → system → feedback → updated model. Loops separated from arcs. Annotated, one page (Cook; Librande). |
| 5 | Prototype plan and first-playable criteria | **Must** | Each prototype has a question, a timebox, success criteria and a recorded result. The first playable has explicit exit criteria. Throwaway work is expected (Cerny). |
| 6 | Functional spec / GDD (living hub) | **Must** | Must-builds first, uncertain ideas in an appendix. Linked, not copied. One owner, fixed vocabulary, all user-facing text in one place. Updated with every change (Schubert; Kelling; Ryan). Size scales with the product. Not judged on page count. |
| 7 | Technical design doc | **Must** (for an app with a backend) | Mirrors the spec feature by feature. Data model, API, constraints. Feeds the task list. Updated when the spec changes (Ryan Part 2). |
| 8 | Decision records (ADRs) | **Should** | Numbered. Context / Decision / Status / Consequences. 1–2 pages. In the repo. Superseded, never deleted (Nygard). Covers design decisions as well as technical ones (Sweatman). |
| 9 | Art / style guide | **Should** | Visual pillars, palette/tokens, references, do/don't examples. For a small team, a moodboard plus a token file is enough (Milanote; GDC art-direction talks). |
| 10 | Audio one-pager | **Optional** | 3–5 audio pillars plus a reference. Only if sound is part of the experience (Quarles). |
| 11 | Narrative / lore bible | **Optional** (usually skip) | Replace with a glossary plus an approved-copy table. Consistent naming (King / Tracey John; Kelling). |
| 12 | Backlog of user stories | **Must** | "As a … I want … so that …". Acceptance criteria on top items. Epics split before building. Priorities live here, not in the spec (Cohn; Moore; Kelling). |
| 13 | Milestone plan with scope and "done" | **Should** | Milestones with exit criteria. Explicit won't-have list. A definition of done (Unity; Cerny). |
| 14 | Risk list | **Should** | Short table: risk, impact, mitigation, owner, linked to prototypes that retire each risk. No games-specific primary source found for the format. |
| 15 | Playtest plan | **Should** | Per test: question, players, build, script, observations, decision informed. Continuous, not one-off (Fullerton). |
| 16 | Agent/contributor rules (e.g. AGENTS.md) | **Optional** (repo-specific) | Not a game-industry document. Included because the repo uses one. Should point to the canonical documents rather than duplicate them (Schubert's link-don't-copy rule). |

Smells to check during the review: a spec far larger than the playable work done so far (Cerny; Game Outcomes); no prototype evidence behind core-loop claims; content duplicated across documents; priorities written into the spec; decisions edited in place instead of superseded; no explicit won't-have list.

---

## 6. Bibliography

| Source | What it is | URL |
|---|---|---|
| Ryan, T. (1999) "The Anatomy of a Design Document, Part 1" | Author's article (Gamasutra, now Game Developer): concept and proposal | https://www.gamedeveloper.com/design/the-anatomy-of-a-design-document-part-1-documentation-guidelines-for-the-game-concept-and-proposal |
| Ryan, T. (1999) "…Part 2" | Author's article: functional and technical specs, change control | https://www.gamedeveloper.com/design/the-anatomy-of-a-design-document-part-2-documentation-guidelines-for-the-functional-and-technical-specifications |
| Librande, S. (2010) "One-Page Designs", GDC 2010 | GDC Vault talk page | https://www.gdcvault.com/play/1012356/One-Page |
| Game Developer, "Video: One-Page Designs" | Editorial summary of Librande's talk (secondary) | https://gamedeveloper.com/design/video-one-page-designs |
| Schubert, D. (2007) "Writing Great Design Documents", GDC 2007 | GDC Vault listing (no description available) | https://www.gdcvault.com/play/581/Writing-Great-Design |
| Schubert, D. (2008) "Writing Better, Shorter System Docs" | Author's blog repost of his Dec 2008 *Game Developer* column | https://zenofdesign.com/writing-better-shorter-system-docs |
| Hunicke, LeBlanc & Zubek (2004) "MDA: A Formal Approach to Game Design and Game Research" | Original paper PDF, AAAI Workshop on Challenges in Game AI | https://cdn.aaai.org/Workshops/2004/WS-04-04/WS04-04-001.pdf |
| AAAI listing for MDA paper | Publisher listing | https://aaai.org/papers/ws04-04-001-mda-a-formal-approach-to-game-design-and-game-research/ |
| Cerny, M. "Method" | Slide deck (hosted copy on SlideShare) | https://www.slideshare.net/holtt/cerny-method |
| Tozour, P. et al. (2015) "The Game Outcomes Project, Part 3" | Authors' article: survey results | https://gamedeveloper.com/business/the-game-outcomes-project-part-3-game-development-factors |
| Game Outcomes Project GDC talk | GDC Vault listing | https://gdcvault.com/play/1023258/The-Game-Outcomes-Project-How |
| Cook, D. (2012) "Loops and Arcs" | Author's blog (Lostgarden) | https://lostgarden.com/2012/04/30/loops-and-arcs/ |
| Morrison, B. (2011) "Introduction to the Game Design Canvas" | Author's article | https://gamedeveloper.com/design/introduction-to-the-game-design-canvas |
| Miro "Game Design Canvas" template | Tool template page | https://miro.com/templates/game-design-canvas/ |
| Milanote GDD template and guide | Official tool pages | https://milanote.com/templates/game-design/game-design-document ; https://milanote.com/guide/game-design-document |
| Unity (2026) "Start simple: a one-page design document for your first game" | Official engine-vendor blog | https://unity.com/blog/one-page-game-design-document |
| Rogers, S. *Level Up! The Guide to Great Video Game Design* | Book (O'Reilly listing / chapter excerpt) | https://www.oreilly.com/library/view/level-up-the/9780470688670/ch19.html |
| Schell, J. *The Art of Game Design: A Book of Lenses* (3rd ed.) | Publisher page | https://www.routledge.com/The-Art-of-Game-Design-A-Book-of-Lenses/Schell/p/book/9781138632059 |
| Keith, C. *Agile Game Development: Build, Play, Repeat* (2nd ed.) | Book page and O'Reilly TOC | https://www.mountaingoatsoftware.com/books/agile-game-development-build-play-repeat ; https://www.oreilly.com/library/view/agile-game-development/9780136204831/ |
| Fullerton, T. *Game Design Workshop* (5th ed.) | Publisher page; playtesting chapter listing | https://www.routledge.com/link/link/p/book/9781032607016 ; https://www.taylorfrancis.com/chapters/mono/10.1201/b16671-15/playtesting-tracy-fullerton |
| Nygard, M. (2011) "Documenting Architecture Decisions" | Author's original post (Cognitect) | https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions |
| Cohn, M. "User Stories" | Author's site (Mountain Goat Software) | https://www.mountaingoatsoftware.com/agile/user-stories |
| Moore, A. (2015) "Transitioning to Agile Part 2 – Agile Design Documentation" | Practitioner blog (Game Developer) | https://www.gamedeveloper.com/design/transitioning-to-agile-part-2-agile-design-documentation |
| Kelling, A. (2014) "Writing a GDD Your Team Can Actually Use" | Practitioner blog (Game Developer) | https://www.gamedeveloper.com/design/writing-a-gdd-your-team-can-actually-use |
| Sweatman, J. (2014) "Death of the Game Design Document" | Jagex lead designer's article (MCV) | https://www.mcvuk.com/development-news/death-of-the-game-design-document/ |
| Stanley, B. "HeadClot" et al. GDD template | Indie template (Google Doc) | https://docs.google.com/document/d/1axeeBWp683LPU8gCBQQqmquHMYHuG3uhNTN0LjSJBKk/mobilebasic |
| Andersen, A. / Quarles, Z. (2016) "How to write a game audio design document" | Audio-director interview article (A Sound Effect) | https://asoundeffect.com/game-audio-design-document/ |
| McAloon, A. (2019) on Tracey John, King, GDC 2019 | Talk coverage (secondary) | https://www.gamedeveloper.com/design/crash-meetings-keep-a-lore-bible-and-other-narrative-design-tips-learned-at-king |
| GDC Art Direction Summit sessions | GDC Vault listings | https://gdcvault.com/play/1028731/Art-Direction-Summit-Building-a ; https://www.gdcvault.com/play/1028955/Art-Direction-Summit-Finding-Your |
| "What you should take out of pre-production" | Practitioner blog (Game Developer), vertical slice | https://www.gamedeveloper.com/game-platforms/what-you-should-take-out-of-pre-production |

**Dropped or unverified.** Valve's *Handbook for New Employees*: no official copy could be fetched (the PDF exceeded the fetch limit and search returned only mirror sites), so it is not cited. Notion and Confluence game-design usage: not verified. Art-bible section list: not verified against a primary source. Content of Schubert's GDC 2007 talk: no description on the Vault page. Venue of Cerny's first "Method" presentation (D.I.C.E. vs GDC Europe 2002): sources disagree. Apple and Google Play official documentation: not consulted, judged not relevant to pre-production documents.

---

## 7. Review: the Dogwood Grove repository against §5 (2026-12-20)

State reviewed: commit `24591c9`, pre-implementation, no application code. About 8,800 lines of documentation across `research/`, `docs/`, `README.md` and `AGENTS.md`. Sources for each judgement are the §5 rows above; repo locations are given so each finding can be checked.

### 7.1 Scorecard

| # | Document | Status | Where it lives | Note |
|---|---|---|---|---|
| 1 | One-page concept | ✅ Partial | `README.md` "The design in one paragraph" + "The MVP" | Content is right, and the in/not-in table is a clear won't-have list. It sits inside a 459-line README rather than standing alone. |
| 2 | Vision and pillars | ⚠️ Implicit | Habit research §1, §6; `AGENTS.md` invariants | The pillars exist ("reward the act, not the record", "nothing is lost", "warmth, not surveillance", "cozy, never anxious") but are never named as 3–5 pillars. Instead there are 13 invariants, 30 product rules and 149 requirements. Nothing short to cut scope with. |
| 3 | Experience goals (MDA) | ⚠️ Implicit | Habit research §3, §5, §7 | No target aesthetics named. Candidates from the MDA list: Submission (pastime), Expression (the garden), Fellowship (partner). |
| 4 | Core-loop diagram | ✅ | Habit research §10 (ASCII loop) | Good, one screen. Daily loop only. The arc (66-day window, seasons, crosses) is spread through §5 and the FRD, not drawn. |
| 5 | Prototype plan | ⚠️ Art only | `docs/SPRITE-BRIEF.md` §6 | The sprite gate is textbook: question, scope, exit criteria, recorded verdict. There is **no loop prototype**. The MVP's own question ("does she come back tomorrow?", habit research §9.5) is about the loop, and nothing tests it before the full build. |
| 6 | Functional spec | ✅ Strong | `research/frd/` | IDs, glossary (§2), traceability (§12), uncertain ideas parked in §11. Approved copy in one table (design §7.5). Exceeds the bar. Size (2,830 lines) is the concern, see 7.2. |
| 7 | Technical design | ✅ Strong | `research/stack-research/`, FRD §7–§8, `docs/ENGINEERING.md` | Data model, API, gates, runbook. |
| 8 | Decision records | ⚠️ Scattered | Stack D1–D13, FRD R-## and §10, design §12–§13, sprite `DECISION.md` (planned) | Decisions are well-reasoned but live in four places with four numbering schemes, no Status field and no supersession marking. |
| 9 | Style guide | ✅ Strong | `research/design/`, `design-tokens.css`, `docs/SPRITE-BRIEF.md` | Far beyond a small-team minimum. No moodboard/reference images in the repo. |
| 10 | Audio one-pager | ✅ Enough | Sprite brief §1.3 | Three sounds, muted by default. Proportionate. |
| 11 | Narrative bible | ✅ Correctly skipped | FRD §2 glossary + design §7.5 copy | Exactly the substitute §5 recommends. |
| 12 | Backlog | ❌ Missing | — | README: "build order and task breakdown to follow". `docs/ENGINEERING.md` refers to a "scaffold ticket" that does not exist yet. |
| 13 | Milestones | ⚠️ Art only | Sprite brief §7 (Stage 0–3) | Art has stages with gates. The app has none: no first playable, no MVP-done milestone with exit criteria beyond the manual matrix in `ENGINEERING.md` §6.4. |
| 14 | Risk list | ✅ Partial | Habit research §11 | Risk / first symptom / mitigation, which is better than most. Missing owner and status, and only the art risk is tied to a prototype. |
| 15 | Playtest plan | ❌ Missing | — | See 7.2, finding 3. |
| 16 | AGENTS.md | ✅ | `AGENTS.md` | Points to canonical docs and says they win. Restates them heavily, but declares the precedence rule, which limits drift. |

### 7.2 Findings, most important first

1. **Spec far ahead of play.** ~8,800 lines of documentation and no playable build. This is the first smell in §5 (Cerny; Game Outcomes). The documents are high quality and internally guarded, so the risk is not sloppiness; it is that the core loop's feel has never been tried by the one person it is for. Recommendation: a timeboxed, throwaway loop prototype (one screen, five plots, tap → sprout, fake data, no backend) shown to her alongside the sprite gate, with a question, criteria and a recorded verdict in the same shape as `SPRITE-BRIEF.md` §6.
2. **No backlog or app milestones.** The FRD's 149 requirements are a contract, not an order of work. Recommendation: a milestone plan (M0 prototypes → M1 first playable on real stack → M2 MVP done) with exit criteria per milestone, and a backlog of stories that cite FR/NFR IDs. Keep priorities there, not in the FRD.
3. **The MVP's success measures cannot be collected.** Habit research §9.5 names five measures. Only the first (days in 66 with 3 of 5 habits) is derivable from `checkins`. "Days between opens", "off-schedule opens" and "whether he opens it" need data the FRD rules out ("Admin tooling, analytics … Out of scope", FRD §1). Recommendation: a playtest/observation plan, e.g. a weekly five-minute check-in with both players plus the `checkins` export, decided before launch, so the verdict at day 66 is not guesswork. If an open counter is wanted, it is an FRD change and must respect the viewer-privacy invariants.
4. **Superseded guidance not marked at the source.** Habit research §10 still says "Undo must be one tap as well". FRD §5 (line ~1341) overrides it: no undo in the MVP. The FRD records the reason, but a reader of the habit research gets the old rule. Recommendation: annotate superseded passages in the research source (link to the overriding rule) instead of leaving the old text unmarked, per Nygard's supersede-don't-edit rule.
5. **No single decision index.** D1–D13, R-01…, FRD §10 Q1–Q7, design §13 Q1–Q8. Recommendation: one `docs/DECISIONS.md` index (id, one line, status, link, superseded-by), not a rewrite into ADR files.
6. **Pillars not named.** Write 3–5 pillars on one page (with MDA target aesthetics) and put them at the top of the README. They become the short filter for later layers (the dog, grandma, notifications) instead of re-reading 30 rules.
7. **README duplicates the canonical documents.** It summarises each document at length (459 lines). Drift risk grows as docs change. Recommendation: trim to the one-pager, pillars, status table and links.
8. **Minor.** Risk table lacks owner/status columns. `research/FRD-PROMPT.md` and `DESIGN-PROMPT.md` are process artefacts sitting beside canonical docs; consider labelling them as such.

**Follow-up (2026-12-20).** Findings 1 and 2 are addressed in drafts:
[`docs/LOOP-PROTOTYPE.md`](../../docs/LOOP-PROTOTYPE.md) (loop gate) and
[`docs/MILESTONES.md`](../../docs/MILESTONES.md) (M0–M5 with exit criteria). M5 also
sets out a weekly check-in for finding 3. Finding 6 is addressed by
[`docs/PILLARS.md`](../../docs/PILLARS.md) (pillars, MDA targets, canvas). Findings 4, 5, 7 and 8 are still open.

### 7.3 What the repo does better than the sources ask

- Build guards that fail when a document contradicts itself. None of the cited sources propose this; it answers Schubert's and Keith's "docs go stale" criticism directly.
- Requirement IDs with traceability and a Definition of Done that requires a ticket to cite them (`ENGINEERING.md` §6.5).
- Explicit "deferred, and recorded" table with what each deferral costs (README).
- Sourced-vs-inference labelling throughout the habit research.
