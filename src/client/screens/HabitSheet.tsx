/**
 * SC-02, the habit sheet (design §6.5, §6.12, §7.2): the habit, its target as a
 * floor, and its last seven days as seven equal marks. Everything here is
 * already in the garden the page holds, so opening it asks the server nothing.
 */
import type { SyntheticEvent } from "react";
import { addDays } from "../../shared/garden";
import type { GardenHabit } from "../garden-model";

const weekday = new Intl.DateTimeFormat("en", { weekday: "narrow", timeZone: "UTC" });

/** A ref callback: the native dialog brings the focus trap, Escape and the scrim. */
function open(dialog: HTMLDialogElement | null) {
  if (dialog === null || dialog.open) return;
  dialog.showModal();
  dialog.querySelector("h2")?.focus();
}

/** A click on the scrim lands on the dialog itself, outside its box. */
function closeOnScrim(e: SyntheticEvent<HTMLDialogElement, MouseEvent>) {
  const dialog = e.currentTarget;
  if (e.target !== dialog) return;
  const { left, right, top } = dialog.getBoundingClientRect();
  const { clientX, clientY } = e.nativeEvent;
  if (clientY < top || clientX < left || clientX > right) dialog.close();
}

export function HabitSheet({
  habit,
  today,
  onClose,
}: {
  habit: GardenHabit;
  today: string;
  onClose: () => void;
}) {
  return (
    <dialog
      ref={open}
      aria-labelledby="habit-sheet-title"
      className="sheet"
      onClick={closeOnScrim}
      onClose={onClose}
    >
      <div aria-hidden="true" className="sheet__twine" />
      <h2 id="habit-sheet-title" tabIndex={-1} className="text-lg font-semibold outline-none">
        {habit.label}
      </h2>
      <p className="text-text-secondary mt-1 text-sm">{habit.target}</p>
      <div className="mark-row mt-4" role="img" aria-label={`${habit.window} of the last 7 days`}>
        {habit.marks.map((present, i) => {
          const day = addDays(today, i - 6);
          return (
            <span key={day} aria-hidden="true">
              <span className={`mark block ${present ? "mark--present" : ""}`} />
              <span className="mark-letter mt-1 block">{weekday.format(new Date(day))}</span>
            </span>
          );
        })}
      </div>
      <p className="text-text-secondary mt-3 text-sm">{`${habit.window} of the last 7`}</p>
      <button
        type="button"
        className="border-border-default min-h-touch-min mt-6 rounded-md border px-4 font-medium"
        onClick={(e) => e.currentTarget.closest("dialog")?.close()}
      >
        Close
      </button>
    </dialog>
  );
}
