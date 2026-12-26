/**
 * SC-01, the garden (design §7.1): the farmyard between the purse and the bar,
 * drawn as DOM sprites at an integer scale (§11.7), no canvas, no filter. A tap
 * goes through the store's `act`, which answers at once (FR-021); the yard then
 * catches up with it (§8.3): the plant answers when the water lands, and a
 * reward is counted when it arrives. A write that does not go through puts
 * everything back (FR-025).
 */
import { useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { type KindId, kindOf } from "../../shared/definitions/kinds";
import type { PlotId } from "../../shared/definitions/plots";
import { nextPlot, thirstyPlots, wishReady } from "../../shared/economy";
import type { Stage } from "../../shared/garden";
import type { Action, OwnerState } from "../../shared/schema";
import { saying, whyNot } from "../copy";
import type { Guide } from "../guide";
import {
  answer,
  carryToBag,
  fillDrop,
  gatherItself,
  HELD_MS,
  isStill,
  type Juice,
  openBloom,
  pour,
  pressIn,
  setRight,
  showShort,
  stepIn,
} from "../juice";
import { createOwnerFigure } from "../owner-figure";
import type { Act, OwnerStore, Screen } from "../owner-store";
import type { Sound } from "../sound";
import { art, box, frame } from "../sprite-frame";
import { isRight, lampAt, plotAt, YARD_HEIGHT } from "../yard-layout";
import { ActionBar, CornerButtons } from "./ActionBar";
import { BagSheet } from "./BagSheet";
import { CraftSheet } from "./CraftSheet";
import { Farmyard, SeasonSign } from "./Farmyard";
import { FavoursSheet } from "./FavoursSheet";
import type { Game, SheetName } from "./game";
import { GoalsSheet } from "./GoalsSheet";
import { HelpSheet } from "./HelpSheet";
import { PlotSign, PlotSlot } from "./PlotSlot";
import { PurseBar } from "./PurseBar";
import { closeSheet, Sheet } from "./Sheet";
import { BloomSheet, canWaterAll, PaintSheet, PlantingSheet, ShopSheet } from "./ShopSheet";
import { StateBanner } from "./StateBanner";
import { TellSheet } from "./TellSheet";
import { YardLight } from "./YardLight";

interface Props {
  screen: Extract<Screen, { name: "garden" }>;
  online: boolean;
  store: OwnerStore;
  guide: Guide;
  sound: Sound;
  juice: Juice;
}

const TITLES: Record<Exclude<SheetName["name"], "in-bloom">, string> = {
  tell: "What did you do today?",
  shop: "Seed shop",
  paint: "Paint the roofs",
  craft: "Craft a new plant",
  bag: "Bag",
  goals: "Goals",
  favours: "Favours",
  help: "How it works",
  planting: "Plant a seed",
};

/** The last water sprite lands this long after she tips the can (§8.2). */
const POUR_MS = 300;

const stand = (index: number) => document.querySelector(`[data-plot="${index}"]`);

export function GardenScreen({ screen, online, store, guide, sound, juice }: Props) {
  const { garden, writeFailed } = screen;
  const { lesson, line, ...guideState } = useSyncExternalStore(
    guide.subscribe,
    guide.getSnapshot,
    guide.getSnapshot,
  );
  const [figure] = useState(createOwnerFigure);
  const [sheet, setSheet] = useState<SheetName | null>(null);
  const [toast, setToast] = useState("");
  const toastTimer = useRef(0);
  /** Plants still shown as they were, until their water has landed. */
  const [held, setHeld] = useState<ReadonlyMap<number, Stage>>(new Map());
  const [himInView, setHimInView] = useState(true);
  const [watchHim] = useState(() => (him: HTMLElement | null) => {
    if (him === null) return undefined;
    const seen = new IntersectionObserver(
      (entries) => setHimInView(entries.at(-1)?.isIntersecting !== false),
      { rootMargin: "-56px 0px 0px 0px" },
    );
    seen.observe(him);
    return () => seen.disconnect();
  });

  const says = lesson?.say ?? line;
  const next = nextPlot(garden);
  const bouquetReady = wishReady(garden);

  const say = (text: string) => {
    window.clearTimeout(toastTimer.current);
    setToast(text);
    if (text !== "")
      toastTimer.current = window.setTimeout(() => setToast(""), text.length > 40 ? 3200 : 2000);
  };

  /** The tap that did not go through: every part of its answer is taken back. */
  const undo = (plots: readonly number[]) => {
    juice.reset();
    guide.release(true);
    setHeld(new Map());
    say("");
    for (const plot of plots) {
      figure.stop(plot);
      setRight(plot);
    }
  };

  /** Does an action and shows it in one step, or says why it cannot be done. */
  const perform = (make: (garden: OwnerState) => Action): Act => {
    const done = flushSync(() => {
      const act = store.act(make);
      if (!act.ok) return act;
      const { before, after, events } = act;
      juice.expect("water", Math.max(0, after.purse.water - before.purse.water));
      juice.expect("coins", Math.max(0, after.purse.coins - before.purse.coins));
      juice.expect("hearts", Math.max(0, after.purse.hearts - before.purse.hearts));
      const waiting = events.flatMap((e) => {
        if (e.type !== "watered" || isStill()) return [];
        const index = after.plots.findIndex(({ id }) => id === e.plot);
        const [was, is] = [before.plots[index]?.plant, after.plots[index]?.plant];
        return was && was.stage !== is?.stage ? [[index, was.stage] as const] : [];
      });
      if (waiting.length > 0) setHeld((now) => new Map([...now, ...waiting]));
      return act;
    });
    if (!done.ok) {
      if (done.refusal === null) return done;
      say(whyNot(done.refusal));
      if (done.refusal.why === "coins" || done.refusal.why === "hearts")
        showShort(done.refusal.why);
      if (done.refusal.why === "dry") showShort("water");
      return done;
    }
    const plots = done.events.flatMap((e) =>
      "plot" in e ? [done.after.plots.findIndex(({ id }) => id === e.plot)] : [],
    );
    void done.written.then((events) => {
      if (events !== null) return;
      undo(plots.filter((plot) => plot >= 0));
      const now = store.getSnapshot();
      if (now.name === "garden" && now.inTheWay !== null) say(whyNot(now.inTheWay));
    });
    return done;
  };

  /** Sends what an action earned from where it was earned to its counter. */
  const reward = ({ before, after }: Extract<Act, { ok: true }>, from: DOMRect | undefined) => {
    for (const kind of ["water", "coins", "hearts"] as const) {
      const change = after.purse[kind] - before.purse[kind];
      if (change > 0) juice.fly(kind, change, from);
      if (change < 0 && kind !== "water") juice.spend(kind, -change, from);
    }
  };

  const run: Game["run"] = (make, from) => {
    const rect = from?.getBoundingClientRect();
    const done = perform(make);
    if (!done.ok) return done;
    const { events, after } = done;
    reward(done, rect);
    say(saying(events, after));
    for (const event of events) {
      if (event.type === "told") sound.play("telling");
      if (event.type === "crafted") sound.play("crafting");
      if (event.type === "crafted" || event.type === "bought") carryToBag(rect, null);
      if (event.type === "gift" && event.which === "seed") carryToBag(rect, null);
      if (event.type === "plot")
        stepIn(
          stand(after.plots.length - 1)
            ?.closest(".plot-slot")
            ?.querySelector(".plot__soil"),
        );
      if (event.type === "painted")
        for (const roof of Array.from(document.querySelectorAll(`[data-roof="${event.part}"]`)))
          stepIn(roof);
    }
    return done;
  };

  const water = (pick: (garden: OwnerState) => readonly PlotId[], all: boolean) => {
    // He keeps his line until the water lands, so he never gives a bloom away.
    guide.hold();
    const done = perform((now) => ({
      name: "water",
      body: { plots: [...pick(now)], day: now.day },
    }));
    if (!done.ok) return guide.release();
    const { events, after, before } = done;
    const at = (id: PlotId) => after.plots.findIndex((plot) => plot.id === id);
    const wet = events.flatMap((e) => (e.type === "watered" ? [at(e.plot)] : []));
    const blooms = events.flatMap((e) =>
      e.type === "bloomed" ? [{ index: at(e.plot), kind: e.kind }] : [],
    );
    sound.play(blooms.length > 0 ? "blooming" : "watering");
    wet.forEach(fillDrop);

    const finish = () => {
      const [first] = blooms;
      reward(done, first && stand(first.index)?.getBoundingClientRect());
      say(saying(events, after));
      guide.release();
    };
    const letGo = (plots: readonly number[]) =>
      flushSync(() => setHeld((now) => new Map([...now].filter(([i]) => !plots.includes(i)))));
    const [only] = wet;
    const walk = all || only === undefined ? 0 : figure.water(only);
    if (all) figure.pour();
    if (isStill()) return finish();

    juice.later(walk, () => {
      for (const plot of wet) pour(plot, isRight(plot));
    });
    juice.later(walk + POUR_MS, () => {
      const opening = blooms.map(({ index }) => index);
      const growing = wet.filter((plot) => !opening.includes(plot));
      letGo(growing);
      for (const plot of growing)
        answer(plot, before.plots[plot]?.plant?.stage !== after.plots[plot]?.plant?.stage);
      if (blooms.length === 0) return finish();
      opening.forEach(gatherItself);
      juice.later(HELD_MS, () => {
        letGo(opening);
        for (const { index, kind } of blooms) openBloom(index, `${kind}.png`);
        finish();
      });
    });
  };

  const openSheet = (name: SheetName) => {
    if (name.name === "favours") guide.learned("favours");
    const paper = document.querySelector<HTMLElement>("dialog[open] .sheet");
    const was = paper?.offsetHeight;
    flushSync(() => setSheet(name));
    // One sheet becomes another: the paper stays and changes its height (§8.2).
    if (paper && was !== undefined && !isStill())
      paper.animate([{ height: `${was}px` }, { height: `${paper.offsetHeight}px` }], {
        duration: 200,
        easing: "cubic-bezier(0.2, 0, 0, 1)",
      });
  };

  const tapPlot = (index: number) => {
    const plant = garden.plots[index]?.plant;
    const id = garden.plots[index]?.id;
    if (plant === undefined || id === undefined) return;
    if (plant === null) return openSheet({ name: "planting", index });
    if (plant.stage === "bloom" && !held.has(index))
      return openSheet({ name: "in-bloom", index, kind: plant.kind });
    water(() => [id], false);
  };

  const plant = (index: number, kind: KindId, buy: boolean) => {
    const id = garden.plots[index]?.id;
    if (id === undefined) return;
    const done = run(({ day }) => ({ name: "plant", body: { plot: id, kind, day, buy } }));
    if (!done.ok) return;
    sound.play("planting");
    void closeSheet().then(() => pressIn(index));
  };

  const gather = (index: number, kind: KindId, replant: boolean) => {
    const id = garden.plots[index]?.id;
    if (id === undefined) return;
    const from = stand(index)?.getBoundingClientRect();
    const done = run(({ day }) => ({ name: "gather", body: { plot: id, day, replant } }));
    if (!done.ok) return;
    if (replant) sound.play("planting");
    void closeSheet().then(() => {
      carryToBag(from, `${kind}.png`);
      if (replant) pressIn(index);
    });
  };

  // His two gifts wait on the guide's moment; without the guide, on the next tap.
  const { gifts, collection } = garden;
  const gift =
    lesson?.at === "him" && lesson.gift !== undefined
      ? lesson.gift
      : guideState.guiding
        ? undefined
        : !gifts.coins
          ? "coins"
          : !gifts.seed && collection.length > 0
            ? "seed"
            : undefined;

  const game: Game = { garden, online, run, open: openSheet, close: closeSheet };
  const purse = <PurseBar purse={garden.purse} juice={juice} />;
  const current = sheet?.name === "paint" ? "shop" : (sheet?.name ?? null);
  const bar = (
    <ActionBar
      current={current}
      bouquetReady={bouquetReady}
      pointAt={lesson?.at ?? null}
      onOpen={(name) => (name === sheet?.name ? void closeSheet() : openSheet({ name }))}
    />
  );
  const notices = (
    <>
      {/* A banner stays on screen however far down the path she is. */}
      {!online || writeFailed ? (
        <div className="yard__banner">
          {!online ? (
            <StateBanner
              variant="quiet"
              message="You're offline. The garden can't be updated right now."
            />
          ) : (
            <StateBanner
              variant="alert"
              message="The garden couldn't be updated just now."
              onRetry={() => {
                // The banner goes when the taps are done again, so focus moves on.
                document
                  .querySelector<HTMLElement>("dialog[open] h2, main:not(:has(dialog)) .plot")
                  ?.focus({ preventScroll: true });
                void store.retry().then((acts) => {
                  const last = acts.at(-1);
                  if (last?.ok) say(saying(last.events, last.after));
                  else if (last?.refusal) say(whyNot(last.refusal));
                });
              }}
            />
          )}
        </div>
      ) : null}
      <p role="status" className="toast" data-empty={toast === "" ? "" : undefined}>
        {toast}
      </p>
    </>
  );

  return (
    <main ref={figure.attach} className="garden-canvas" data-season={garden.season}>
      {purse}
      <div aria-hidden="true" className="yard__path" />
      <div
        className="yard"
        role="group"
        aria-label="The grove"
        style={{ height: art(YARD_HEIGHT) }}
      >
        <Farmyard roofs={garden.roofs} vase={garden.vase} />
        <SeasonSign season={garden.season} />
        <button
          ref={watchHim}
          type="button"
          className="him"
          aria-label={`Him: ${says} Tell him about your day.`}
          aria-disabled={gift !== undefined && !online ? true : undefined}
          onClick={(e) => {
            if (gift === undefined) return openSheet({ name: "tell" });
            if (online) run(() => ({ name: "gift", body: { which: gift } }), e.currentTarget);
          }}
        >
          <span aria-hidden="true" className="garden-sprite figure figure--partner" />
          <span key={says} aria-hidden="true" className="bubble bubble--yard">
            {says}
          </span>
          {lesson?.at === "him" ? (
            <span
              key={`arrow ${says}`}
              aria-hidden="true"
              className="guide-arrow guide-arrow--him"
              style={frame("guide-arrow.png", 12, 2, 1)}
            />
          ) : null}
        </button>
        {garden.plots.map(({ id }, index) => {
          const { x, y } = lampAt(index);
          return (
            <div
              key={id}
              aria-hidden="true"
              className="garden-sprite yard__lamp"
              style={box(x, y, 16, 48)}
            />
          );
        })}
        <ol className="yard__plots">
          {garden.plots.map((plot, index) => (
            <PlotSlot
              key={plot.id}
              plot={plot}
              index={index}
              stage={held.get(index) ?? plot.plant?.stage ?? null}
              pending={screen.pending.includes(plot.id)}
              online={online}
              onTap={() => tapPlot(index)}
            />
          ))}
          {next === null ? null : (
            <PlotSign
              index={garden.plots.length}
              price={next.price}
              canPay={garden.purse.coins >= next.price}
              online={online}
              onTap={() =>
                run(() => ({ name: "plot", body: {} }), document.querySelector("[data-sign]"))
              }
            />
          )}
        </ol>
        {lesson?.at === "plot" ? (
          <span
            key={says}
            aria-hidden="true"
            className="guide-arrow guide-arrow--plot"
            style={{
              ...box(plotAt(lesson.index).x + 14, plotAt(lesson.index).y - 13, 12, 12),
              ...frame("guide-arrow.png", 12, 2, 0),
            }}
          />
        ) : null}
        <div aria-hidden="true" className="garden-sprite figure figure--owner" />
      </div>
      <YardLight lamps={garden.plots.length} />
      <div aria-hidden="true" className="figure__coming" hidden />
      {!himInView && says !== "" ? (
        <p aria-hidden="true" className="bubble bubble--tip">
          {says}
        </p>
      ) : null}
      <div className="shelf">
        {canWaterAll(garden) ? (
          <button
            type="button"
            className="btn btn--primary shelf__water"
            aria-disabled={online ? undefined : true}
            onClick={() => {
              if (online) water(thirstyPlots, true);
            }}
          >
            Water all
          </button>
        ) : null}
        <CornerButtons sound={sound} onHelp={() => openSheet({ name: "help" })} />
        {bar}
      </div>
      {sheet === null ? (
        notices
      ) : (
        <Sheet
          title={sheet.name === "in-bloom" ? kindOf(sheet.kind).name : TITLES[sheet.name]}
          purse={purse}
          bar={bar}
          notices={notices}
          onClosed={() => setSheet(null)}
        >
          {sheet.name === "tell" ? <TellSheet {...game} guide={guide} /> : null}
          {sheet.name === "shop" ? <ShopSheet {...game} /> : null}
          {sheet.name === "paint" ? <PaintSheet {...game} /> : null}
          {sheet.name === "craft" ? <CraftSheet {...game} /> : null}
          {sheet.name === "bag" ? <BagSheet {...game} /> : null}
          {sheet.name === "goals" ? <GoalsSheet {...game} /> : null}
          {sheet.name === "favours" ? <FavoursSheet {...game} /> : null}
          {sheet.name === "help" ? (
            <HelpSheet guide={{ lesson, line, ...guideState }} onSkip={guide.skip} />
          ) : null}
          {sheet.name === "planting" ? (
            <PlantingSheet {...game} onPlant={(kind, buy) => plant(sheet.index, kind, buy)} />
          ) : null}
          {sheet.name === "in-bloom" ? (
            <BloomSheet
              {...game}
              kind={sheet.kind}
              onGather={(replant) => gather(sheet.index, sheet.kind, replant)}
            />
          ) : null}
        </Sheet>
      )}
    </main>
  );
}
