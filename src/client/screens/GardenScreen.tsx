/**
 * SC-01, the garden (design §6.1–§6.4, §7.1): the farmyard, drawn as DOM sprites
 * at an integer scale (§11.7), no canvas, no filter. A tap on a bed records the
 * habit in one tap, with no dialog (FR-020); the store shows the result at once
 * and rolls it back if the write fails (FR-021, FR-025). A tap on a name plank
 * opens the habit's sheet.
 */
import { useRef, useState } from "react";
import { STAGES, isInFlower, seasonFor, stageFor } from "../../shared/garden";
import type { GardenHabit } from "../garden-model";
import { createOwnerFigure } from "../owner-figure";
import type { Screen } from "../owner-store";
import { art, box, frame } from "../sprite-frame";
import { lampAt, plotAt, YARD_HEIGHT } from "../yard-layout";
import { HabitSheet } from "./HabitSheet";
import { plotLabel, type PlotState } from "./plot-label";
import { StateBanner } from "./StateBanner";
import { YardLight } from "./YardLight";

type GardenScreenState = Extract<Screen, { name: "garden" }>;

interface Props {
  screen: GardenScreenState;
  online: boolean;
  /**
   * Records the habit. Null when there was nothing to record (today is done);
   * otherwise whether the write went through.
   */
  onTap: (habitId: string) => Promise<boolean> | null;
}

/** plot-soil.png's columns; each of its six rows is one bed's own ragged edge. */
const SOIL = { tilled: 0, watered: 1, wild: 2, wildflowers: 3 } as const;
const soil = (plot: number, column: number) =>
  frame("plot-soil.png", 40, 4, column, (plot % 6) * 32);

const MOTION_CLASS = {
  sprout: "garden-sprite--sprout plot__plant--sprout",
  unfurl: "plot__plant--unfurl",
  open: "plot__plant--open",
  bloom: "plot__plant--bloom",
  rollback: "plot__plant--rollback",
} as const;

function Bed({
  habit,
  plot,
  screen,
  online,
  onTap,
  onDetails,
}: {
  habit: GardenHabit;
  /** Its place in the yard, 0 to 11. */
  plot: number;
  screen: GardenScreenState;
  online: boolean;
  onTap: () => void;
  onDetails: (plank: HTMLButtonElement) => void;
}) {
  const { today } = screen.garden;
  const shown = habit.plants.at(-1);
  const doneToday = habit.marks.at(-1) === true;
  const pending = screen.pending.includes(habit.habit_id);
  const stage = shown === undefined ? null : stageFor(shown, today);
  const inFlower =
    shown !== undefined && stage !== null && isInFlower(shown.family, seasonFor(today), stage);
  const state: PlotState =
    shown === undefined || stage === null
      ? { kind: "tilled" }
      : { kind: "plant", family: shown.family, stage, inFlower };
  const motion = screen.motion?.habitId === habit.habit_id ? screen.motion : null;

  const { x, y } = plotAt(plot);

  return (
    <li className="plot-slot" style={{ left: art(x), top: art(y) }}>
      <button
        type="button"
        className={`plot${pending ? " plot--pending" : ""}`}
        aria-label={plotLabel(habit.label, state, doneToday)}
        aria-disabled={online ? undefined : true}
        onClick={() => {
          if (online) onTap();
        }}
      >
        <span
          aria-hidden="true"
          className="garden-sprite plot__soil"
          style={soil(plot, doneToday ? SOIL.watered : SOIL.tilled)}
        />
        {inFlower ? (
          <span
            aria-hidden="true"
            className="garden-sprite plot__soil"
            style={soil(plot, SOIL.wildflowers)}
          />
        ) : null}
        {/* Her figure sways this, so it never restarts the plant's own motion. */}
        <span aria-hidden="true" className="plot__stand" data-plot={plot}>
          {motion?.leaving !== undefined ? (
            <span
              key={`leaving-${motion.seq}`}
              aria-hidden="true"
              className={`garden-sprite plot__plant plot__plant--leaving ${motion.kind === "rollback" ? "plot__plant--undone" : ""}`}
              style={frame(
                `${motion.leaving.family}-${motion.leaving.variety}.png`,
                32,
                STAGES.length,
                STAGES.indexOf(stageFor(motion.leaving, today)),
              )}
            />
          ) : null}
          {shown !== undefined && stage !== null ? (
            <span
              key={motion ? `${motion.kind}-${motion.seq}` : "still"}
              aria-hidden="true"
              className={`garden-sprite plot__plant ${motion ? MOTION_CLASS[motion.kind] : ""}`}
              style={frame(
                `${shown.family}-${shown.variety}.png`,
                32,
                STAGES.length,
                STAGES.indexOf(stage),
              )}
            />
          ) : null}
        </span>
      </button>
      <button
        type="button"
        className="plot__info"
        aria-label={`${habit.label}. Details.`}
        aria-haspopup="dialog"
        onClick={(e) => onDetails(e.currentTarget)}
      >
        <span className="plot__plank" aria-hidden="true">
          {habit.label}
          <span className="plot__pending" />
        </span>
      </button>
    </li>
  );
}

/** The house, the porch with the partner's figure, and the dog house (§6.1). */
function Farmhouse() {
  return (
    <>
      <div aria-hidden="true" className="garden-sprite yard__house" style={box(-4, 0, 128, 80)} />
      <div aria-hidden="true" className="garden-sprite yard__porch" style={box(-5, 66, 52, 52)} />
      <div
        aria-hidden="true"
        className="garden-sprite"
        style={{ ...box(80, 76, 44, 42), ...frame("doghouse.png", 44, 1, 0) }}
      />
      <div
        aria-hidden="true"
        className="garden-sprite figure figure--partner"
        style={{ left: art(13), top: art(68) }}
      />
    </>
  );
}

export function GardenScreen({ screen, online, onTap }: Props) {
  const { garden, writeFailed } = screen;
  const [figure] = useState(createOwnerFigure);
  const [detailsOf, setDetailsOf] = useState<string | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const nothingPlanted = garden.habits.every((h) => h.plants.length === 0);
  const details = garden.habits.find((h) => h.habit_id === detailsOf);
  // The core beds are open; a bonus plot is lawn until it is unlocked (R-16).
  const plots = garden.habits.map((habit, plot) => ({ habit, plot }));
  const beds = plots.filter(({ habit }) => habit.kind === "core");
  const wild = plots.filter(({ habit }) => habit.kind === "bonus");

  const tap = (habitId: string) => {
    const bed = beds.find(({ habit }) => habit.habit_id === habitId);
    if (bed === undefined) return;
    // The plant answers at once; she walks over in her own time (§6.23).
    const write = onTap(habitId);
    if (write === null) return;
    figure.water(bed.plot);
    void write.then((recorded) => {
      if (!recorded) figure.stop(bed.plot);
    });
  };

  return (
    <main ref={figure.attach} className="garden-canvas" data-season={seasonFor(garden.today)}>
      <div aria-hidden="true" className="yard__path" />
      <div
        className="yard"
        role="group"
        aria-label="The grove"
        style={{ height: art(YARD_HEIGHT) }}
      >
        <Farmhouse />
        {wild.map(({ plot }) => {
          const { x, y } = plotAt(plot);
          return (
            <div
              key={plot}
              aria-hidden="true"
              className="garden-sprite"
              style={{ ...box(x, y, 40, 32), ...soil(plot, SOIL.wild) }}
            />
          );
        })}
        {beds.map(({ plot }) => {
          const { x, y } = lampAt(plot);
          return (
            <div
              key={plot}
              aria-hidden="true"
              className="garden-sprite yard__lamp"
              style={box(x, y, 16, 48)}
            />
          );
        })}
        <ol className="yard__plots">
          {beds.map(({ habit, plot }) => (
            <Bed
              key={habit.habit_id}
              habit={habit}
              plot={plot}
              screen={screen}
              online={online}
              onTap={() => tap(habit.habit_id)}
              onDetails={(plank) => {
                opener.current = plank;
                setDetailsOf(habit.habit_id);
              }}
            />
          ))}
        </ol>
        <div aria-hidden="true" className="garden-sprite figure figure--owner" />
      </div>
      <YardLight lamps={beds.length} />
      <div aria-hidden="true" className="figure__coming" hidden />
      {/* Notes lie over the yard, so they never move a bed (§6.20). A banner
          stays on screen however far down the path she is. */}
      {!online || writeFailed !== null ? (
        <div className="yard__banner">
          {!online ? (
            <StateBanner
              variant="quiet"
              message="You're offline. The garden can't be updated right now."
            />
          ) : writeFailed !== null ? (
            <StateBanner
              variant="alert"
              message="The garden couldn't be updated just now."
              onRetry={() => {
                // The banner goes at once, so focus moves to the bed it was about.
                const plot = garden.habits.findIndex((h) => h.habit_id === writeFailed);
                document
                  .querySelector(`[data-plot="${plot}"]`)
                  ?.closest("button")
                  ?.focus({ preventScroll: true });
                tap(writeFailed);
              }}
            />
          ) : null}
        </div>
      ) : nothingPlanted ? (
        <p className="yard__note">Tap a bed to plant something.</p>
      ) : null}
      {details ? (
        <HabitSheet
          habit={details}
          today={garden.today}
          onClose={() => {
            setDetailsOf(null);
            opener.current?.focus();
          }}
        />
      ) : null}
    </main>
  );
}
