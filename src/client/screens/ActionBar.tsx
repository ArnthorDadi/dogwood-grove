/** The five sheets that are not in the scene, one tap away (design §6.9). */
import { useSyncExternalStore } from "react";
import type { Sound } from "../sound";
import { Icon, type IconName } from "./parts";

export type BarSheet = "shop" | "craft" | "bag" | "goals" | "favours";

const BUTTONS: readonly { readonly sheet: BarSheet; readonly label: string }[] = [
  { sheet: "shop", label: "Shop" },
  { sheet: "craft", label: "Craft" },
  { sheet: "bag", label: "Bag" },
  { sheet: "goals", label: "Goals" },
  { sheet: "favours", label: "Favours" },
];

export function ActionBar({
  current,
  bouquetReady,
  pointAt,
  onOpen,
}: {
  current: string | null;
  bouquetReady: boolean;
  /** The button his line is about, with the guide's arrow over it. */
  pointAt: string | null;
  onOpen: (sheet: BarSheet) => void;
}) {
  return (
    <nav className="action-bar" aria-label="Garden">
      {BUTTONS.map(({ sheet, label }) => (
        <button
          key={sheet}
          type="button"
          data-bar={sheet}
          className="action-bar__button"
          aria-current={current === sheet ? "true" : undefined}
          aria-label={sheet === "goals" && bouquetReady ? "Goals, his bouquet is ready" : undefined}
          onClick={() => onOpen(sheet)}
        >
          {pointAt === sheet && current === null ? (
            <span aria-hidden="true" className="guide-arrow guide-arrow--bar" />
          ) : null}
          <Icon name={sheet satisfies IconName} scale={2} />
          {label}
          {sheet === "goals" && bouquetReady ? (
            <span aria-hidden="true" className="action-bar__dot" />
          ) : null}
        </button>
      ))}
    </nav>
  );
}

/** "?" and the sounds, above the bar's right end. */
export function CornerButtons({ sound, onHelp }: { sound: Sound; onHelp: () => void }) {
  const on = useSyncExternalStore(sound.subscribe, sound.getSnapshot, sound.getSnapshot);
  return (
    <div className="corner">
      <button type="button" className="corner__button" aria-label="How it works" onClick={onHelp}>
        <Icon name="help" scale={2} />
      </button>
      <button
        type="button"
        className="corner__button"
        aria-label={on ? "Sound on" : "Sound off"}
        onClick={sound.toggle}
      >
        <Icon name={on ? "sound-on" : "sound-off"} scale={2} />
      </button>
    </div>
  );
}
