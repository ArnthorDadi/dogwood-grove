/** SC-08, his wish and the sixteen goals: words, never a bar or a date (§6.35, §6.37). */
import { GOAL_IDS, GOALS, goalFamily, type GoalId } from "../../shared/definitions/goals";
import { KINDS, type KindId, kindOf } from "../../shared/definitions/kinds";
import { TUNING } from "../../shared/definitions/tuning";
import { countOf, goalProgress, parentNames, wishReady } from "../../shared/economy";
import type { OwnerState } from "../../shared/schema";
import { many } from "../copy";
import type { Game } from "./game";
import { Icon, kindName, Well } from "./parts";

/** Where one of his three flowers is, and so what to do about it. */
export function whereIs(garden: OwnerState, kind: KindId): string {
  if (countOf(garden.flowers, kind) > 0) return "In your bag.";
  const plants = garden.plots.flatMap(({ plant }) => (plant?.kind === kind ? [plant] : []));
  if (plants.some(({ stage }) => stage === "bloom")) return "In bloom. Gather it.";
  const most = Math.max(-1, ...plants.map(({ water }) => water));
  if (most >= 0) return `Growing. ${many(kindOf(kind).liters - most, "liter")} to go.`;
  if (countOf(garden.seeds, kind) > 0) return "A seed in your bag.";
  const recipe = KINDS.find((k) => k.id === kind);
  if (recipe?.crafted !== true) return "In the shop.";
  const [one, two] = parentNames(recipe);
  return `Craft it: ${one.toLowerCase()} + ${two.toLowerCase()}.`;
}

function BouquetCard({ garden, online, run, wish }: Game & { wish: readonly KindId[] }) {
  const ready = wishReady(garden);
  const hearts = TUNING.bouquetHearts;
  return (
    <div role="group" aria-label="A bouquet for him" className="bouquet">
      <h3 className="row__name">A bouquet for him</h3>
      <ul className="bouquet__wells">
        {wish.map((kind) => (
          <li key={kind}>
            <Well kind={kind} />
            <span className="bouquet__name">{kindName(kind)}</span>
            <span className="row__facts">{whereIs(garden, kind)}</span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="btn btn--primary"
        aria-label={`Give it to him, ${hearts} hearts`}
        disabled={!ready || !online}
        onClick={(e) => run(({ day }) => ({ name: "bouquet", body: { day } }), e.currentTarget)}
      >
        Give it to him
        <Icon name="hearts" />
        {hearts}
      </button>
    </div>
  );
}

/** How far along, in words; empty for a goal that is one thing done or not. */
function progressLine(garden: OwnerState, goal: GoalId): string {
  const { have, of, left } = goalProgress(garden, goal);
  if (of === 1) return "";
  const blooms = goalFamily(goal) !== null || goal === "one-each";
  const names = blooms && left.length <= 3 ? ` Still to bloom: ${left.join(", ")}.` : "";
  return `${have} of ${of}.${names}`;
}

export function GoalsSheet(game: Game) {
  const { garden } = game;
  const found = (goal: GoalId) => garden.goals.includes(goal);
  const goals = [...GOAL_IDS].sort((a, b) => Number(found(a)) - Number(found(b)));
  return (
    <>
      <p className="sheet__lead">No deadlines. Nothing here can be lost.</p>
      {garden.wish === null ? null : <BouquetCard {...game} wish={garden.wish} />}
      <ul className="rows">
        {goals.map((goal) => {
          const { name, text, hearts } = GOALS[goal];
          const line = found(goal) ? "" : progressLine(garden, goal);
          return (
            <li key={goal} className="row">
              <span className="sr-only">
                {`${name}. ${text} ${many(hearts, "heart")}. ${found(goal) ? "Found." : line}`}
              </span>
              <div aria-hidden="true" className="row__words">
                <p className="row__name">{name}</p>
                <p className="row__text">{text}</p>
                {line === "" ? null : <p className="row__facts">{line}</p>}
              </div>
              <span
                aria-hidden="true"
                className={found(goal) ? "goal__hearts goal__hearts--paid" : "goal__hearts"}
              >
                {found(goal) ? <Icon name="tick" /> : null}
                <Icon name="hearts" />
                {hearts}
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}
