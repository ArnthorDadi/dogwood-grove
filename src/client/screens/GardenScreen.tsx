/**
 * SC-01, the garden (design §6.1–§6.4, §7.1). This ticket draws one bed,
 * Read's, on the season's lawn: DOM sprites at an integer scale (§11.7), no
 * canvas, no filter. A tap records the habit in one tap, with no dialog
 * (FR-020); the store shows the result at once and rolls it back if the write
 * fails (FR-021, FR-025).
 */
import type { CSSProperties } from "react";
import { HABITS } from "../../shared/definitions/habits";
import { STAGES, isInFlower, seasonFor, stageFor } from "../../shared/garden";
import type { GardenHabit } from "../garden-model";
import type { Screen } from "../owner-store";
import { plotLabel, type PlotState } from "./plot-label";
import { StateBanner } from "./StateBanner";

type GardenScreenState = Extract<Screen, { name: "garden" }>;

interface Props {
  screen: GardenScreenState;
  online: boolean;
  onTap: (habitId: string) => void;
  onRetry: (habitId: string) => void;
}

/**
 * The beds this ticket draws: the yard's first, Read's (design §11.3). The ids
 * come from the one definitions module, never typed here (FR-013).
 */
const SHOWN: ReadonlySet<string> = new Set(HABITS.slice(0, 1).map((h) => h.id));

/** plot-soil.png's frames: tilled, watered, wild grass, the wildflower ring. */
const SOIL = { tilled: 0, watered: 1, wildflowers: 3 } as const;

const art = (n: number) => `calc(${n} * var(--px))`;

/** One frame of a horizontal sprite sheet, scaled by the art pixel. */
function frame(sheet: string, frameWidth: number, frames: number, index: number): CSSProperties {
  return {
    backgroundImage: `url(/sprites/${sheet})`,
    backgroundSize: `${art(frameWidth * frames)} 100%`,
    backgroundPosition: `${art(-index * frameWidth)} 0`,
  };
}

const MOTION_CLASS = {
  sprout: "garden-sprite--sprout plot__plant--sprout",
  unfurl: "plot__plant--unfurl",
  open: "plot__plant--open",
  bloom: "plot__plant--bloom",
  rollback: "plot__plant--rollback",
} as const;

function Bed({
  habit,
  screen,
  online,
  onTap,
}: {
  habit: GardenHabit;
  screen: GardenScreenState;
  online: boolean;
  onTap: (habitId: string) => void;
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

  return (
    <li className="plot-slot" style={{ top: art(48), left: art(8) }}>
      <button
        type="button"
        className={`plot${pending ? " plot--pending" : ""}`}
        aria-label={plotLabel(habit.label, state, doneToday)}
        aria-disabled={online ? undefined : true}
        onClick={() => {
          if (online) onTap(habit.habit_id);
        }}
      >
        <span
          aria-hidden="true"
          className="garden-sprite plot__soil"
          style={frame("plot-soil.png", 40, 4, doneToday ? SOIL.watered : SOIL.tilled)}
        />
        {inFlower ? (
          <span
            aria-hidden="true"
            className="garden-sprite plot__soil"
            style={frame("plot-soil.png", 40, 4, SOIL.wildflowers)}
          />
        ) : null}
        {motion?.leaving !== undefined ? (
          <span
            key={`leaving-${motion.seq}`}
            aria-hidden="true"
            className="garden-sprite plot__plant plot__plant--leaving"
            style={frame(
              `${motion.leaving.family}-${motion.leaving.variety}.png`,
              32,
              4,
              STAGES.indexOf(stageFor(motion.leaving, today)),
            )}
          />
        ) : null}
        {shown !== undefined && stage !== null ? (
          <span
            key={motion ? `${motion.kind}-${motion.seq}` : "still"}
            aria-hidden="true"
            className={`garden-sprite plot__plant ${motion ? MOTION_CLASS[motion.kind] : ""}`}
            style={frame(`${shown.family}-${shown.variety}.png`, 32, 4, STAGES.indexOf(stage))}
          />
        ) : null}
      </button>
      <div className="plot__info" aria-hidden="true">
        <span className="plot__plank">
          {habit.label}
          <span className="plot__pending" />
        </span>
      </div>
    </li>
  );
}

export function GardenScreen({ screen, online, onTap, onRetry }: Props) {
  const { garden, writeFailed } = screen;
  const beds = garden.habits.filter((h) => SHOWN.has(h.habit_id));
  const nothingPlanted = garden.habits.every((h) => h.plants.length === 0);

  return (
    <main className="garden-canvas min-h-dvh" data-season={seasonFor(garden.today)}>
      {/* The paper note is pinned over the yard, so it never moves a bed (§6.20). */}
      <div className="absolute inset-x-0 top-0 z-(--z-banner) p-3">
        {!online ? (
          <StateBanner
            variant="quiet"
            message="You're offline. The garden can't be updated right now."
          />
        ) : writeFailed !== null ? (
          <StateBanner
            variant="alert"
            message="The garden couldn't be updated just now."
            onRetry={() => onRetry(writeFailed)}
          />
        ) : nothingPlanted ? (
          <p className="bg-surface-raised text-text-primary rounded-md p-3 text-base">
            Tap a bed to plant something.
          </p>
        ) : null}
      </div>
      <div className="yard" role="group" aria-label="The grove" style={{ height: art(96) }}>
        <ol className="yard__plots">
          {beds.map((habit) => (
            <Bed key={habit.habit_id} habit={habit} screen={screen} online={online} onTap={onTap} />
          ))}
        </ol>
      </div>
    </main>
  );
}
