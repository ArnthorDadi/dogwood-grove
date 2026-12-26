/** SC-10, how the game works in five lines (design §6.41). */
import type { GuideState } from "../guide";
import { Icon, type IconName } from "./parts";

const ROWS: readonly (readonly [IconName, string, string])[] = [
  ["favours", "Tell him about your day", "Each thing you did gives 1 liter and 5 coins."],
  ["water", "Water", "A plant takes 1 liter a day until it blooms."],
  ["coins", "Coins", "They buy seeds, new plots and paint, and pay for crafting."],
  ["hearts", "Hearts", "They come from blooms and goals, and buy favours from him."],
  [
    "craft",
    "Gather and craft",
    "Gather a flower in bloom to free its plot. Two kinds of flower make a new seed.",
  ],
];

export function HelpSheet({ guide, onSkip }: { guide: GuideState; onSkip: () => void }) {
  return (
    <>
      {guide.lesson === null ? null : (
        <section aria-labelledby="help-now">
          <h3 id="help-now" className="sheet__part">
            Right now
          </h3>
          <p className="bubble bubble--answer">{guide.lesson.say}</p>
        </section>
      )}
      <ul className="rows">
        {ROWS.map(([icon, title, text]) => (
          <li key={title} className="row">
            <Icon name={icon} scale={2} />
            <div className="row__words">
              <h3 className="row__name">{title}</h3>
              <p className="row__text">{text}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="sheet__note">Nothing is lost while you are away.</p>
      {guide.guiding ? (
        <button type="button" className="btn btn--ghost" onClick={onSkip}>
          Skip his tips
        </button>
      ) : null}
    </>
  );
}
