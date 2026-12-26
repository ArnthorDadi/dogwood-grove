/**
 * SC-02, telling him what she did today (design §6.6, §7.2). All twelve are
 * equal, only today shows, and tapping one again takes it back. He answers the
 * habit she told; he has no line for one she did not (FR-122).
 */
import { useState } from "react";
import { type HabitId, HABITS } from "../../shared/definitions/habits";
import type { Guide } from "../guide";
import { frame } from "../sprite-frame";
import type { Game } from "./game";

export function TellSheet({ garden, online, run, guide }: Game & { guide: Guide }) {
  const [answer, setAnswer] = useState("Tell me everything.");
  const tap = (habit: HabitId, button: HTMLButtonElement) => {
    // Judged on the day of the tap, which can be later than the one on show (FR-037).
    const done = run(
      ({ day, today }) => ({
        name: today.includes(habit) ? "untell" : "tell",
        body: { habit_id: habit, day },
      }),
      button,
    );
    if (!done.ok) return;
    const told = done.before.today.includes(habit);
    setAnswer(told ? "No problem, forgotten." : guide.answer(habit, done.after.day));
  };
  return (
    <>
      <p className="sheet__lead">
        Tap what you did, and tap again to undo. Each one fills the can with 1 liter and earns 5
        coins.
      </p>
      <div className="answer">
        <span aria-hidden="true" className="answer__face">
          <span className="garden-sprite" style={frame("partner-avatar.png", 16, 5, 0)} />
        </span>
        <p role="status" className="bubble bubble--answer">
          <span key={answer} className="bubble__words">
            {answer}
          </span>
        </p>
      </div>
      <ul className="habits">
        {HABITS.map(({ id, name }) => (
          <li key={id}>
            <button
              type="button"
              className="habit"
              aria-pressed={garden.today.includes(id)}
              aria-disabled={online ? undefined : true}
              onClick={(e) => {
                if (online) tap(id, e.currentTarget);
              }}
            >
              <span aria-hidden="true" className="habit__tick">
                <svg viewBox="0 0 16 16">
                  <path d="M3.500 8.500l3 3 6-7" pathLength="1" />
                </svg>
              </span>
              <span className="habit__name">{name}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
