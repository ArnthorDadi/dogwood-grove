/**
 * The paper every sheet is on (design §6.12). The native dialog brings the focus
 * trap and Escape. It covers the page, so the purse stays readable above the
 * paper and the bar below it can swap one sheet for another.
 */
import type { ReactNode, SyntheticEvent } from "react";
import { isStill } from "../juice";

/** A ref callback: opened once, focus on the title. */
function open(dialog: HTMLDialogElement | null) {
  if (dialog === null || dialog.open) return;
  dialog.showModal();
  dialog.querySelector("h2")?.focus();
}

/** Each sheet starts at its title: focus there, and the paper at the top. */
function start(heading: HTMLHeadingElement | null) {
  heading?.closest(".sheet")?.scrollTo(0, 0);
  heading?.focus({ preventScroll: true });
}

/** Slides the paper away, then closes; the browser hands focus back. */
export async function closeSheet(): Promise<void> {
  const dialog = document.querySelector<HTMLDialogElement>("dialog.sheet-stage[open]");
  if (dialog === null || dialog.dataset.closing !== undefined) return;
  dialog.dataset.closing = "";
  const paper = dialog.querySelector(".sheet");
  const away = isStill()
    ? paper?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 100, fill: "forwards" })
    : paper?.animate([{ transform: "none" }, { transform: "translateY(100%)" }], {
        duration: 200,
        easing: "cubic-bezier(0.3, 0, 1, 1)",
        fill: "forwards",
      });
  // A hidden page can hold an animation back; the sheet closes all the same.
  await Promise.race([away?.finished, new Promise((done) => window.setTimeout(done, 300))]);
  dialog.close();
}

export function Sheet({
  title,
  purse,
  bar,
  notices,
  onClosed,
  children,
}: {
  title: string;
  purse: ReactNode;
  bar: ReactNode;
  /** The banner and the toast, which have to be inside the dialog to be seen. */
  notices: ReactNode;
  onClosed: () => void;
  children: ReactNode;
}) {
  const onScrim = (e: SyntheticEvent) => {
    if (e.target instanceof Element && e.target.matches(".sheet-stage, .sheet-stage__room"))
      void closeSheet();
  };
  return (
    <dialog
      ref={open}
      aria-labelledby="sheet-title"
      className="sheet-stage"
      onClick={onScrim}
      onCancel={(e) => {
        e.preventDefault();
        void closeSheet();
      }}
      onClose={onClosed}
    >
      {purse}
      <div className="sheet-stage__room">
        <div className="sheet">
          <div aria-hidden="true" className="sheet__twine" />
          <div className="sheet__head">
            <h2 key={title} ref={start} id="sheet-title" tabIndex={-1}>
              {title}
            </h2>
            <button
              type="button"
              className="sheet__close"
              aria-label="Close"
              onClick={() => void closeSheet()}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          {children}
        </div>
      </div>
      {bar}
      {notices}
    </dialog>
  );
}
