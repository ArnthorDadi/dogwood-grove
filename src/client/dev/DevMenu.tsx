/**
 * The view-only developer menu (D16, design §6.28): staging and local builds
 * only. It sets the light band and the season, and shows every family and
 * variety at every stage. It takes no store and no API client, so it has no way
 * to write to the garden. It names plants, never habits.
 */
import { useState } from "react";
import { FAMILIES, VARIETY_ORDER } from "../../shared/definitions/plots";
import { SEASONS, type Season, STAGES } from "../../shared/garden";
import { type Band, BANDS } from "../light";
import { frame } from "../sprite-frame";
import { applyBand, applySeason } from "./band";

/** A row of pills: "as loaded", then each choice. */
function Pills<T extends string>({
  name,
  title,
  choices,
  chosen,
  onChoose,
}: {
  name: string;
  title: string;
  choices: readonly T[];
  chosen: T | null;
  onChoose: (choice: T | null) => void;
}) {
  return (
    <div role="radiogroup" aria-labelledby={name}>
      <h3 id={name} className="dev-menu__heading">
        {title}
      </h3>
      <div className="dev-menu__pills">
        {[null, ...choices].map((choice) => (
          <label key={choice ?? "as loaded"} className="dev-menu__pill">
            <input
              type="radio"
              name={name}
              checked={choice === chosen}
              onChange={() => onChoose(choice)}
            />
            {choice ?? "as loaded"}
          </label>
        ))}
      </div>
    </div>
  );
}

function PlantStages() {
  return (
    <div>
      <h3 className="dev-menu__heading">Plant stages</h3>
      {FAMILIES.flatMap((family) =>
        VARIETY_ORDER[family].map((variety) => (
          <div key={`${family}-${variety}`} className="dev-menu__plant">
            <h4 className="dev-menu__plant-name">{`${family}, ${variety}`}</h4>
            <ul className="dev-menu__stages">
              {STAGES.map((stage, index) => (
                <li key={stage}>
                  <span aria-hidden="true" className="dev-menu__sprite">
                    <span
                      className="garden-sprite"
                      style={frame(`${family}-${variety}.png`, 32, STAGES.length, index)}
                    />
                  </span>
                  {stage}
                </li>
              ))}
            </ul>
          </div>
        )),
      )}
    </div>
  );
}

export function DevMenu() {
  const [open, setOpen] = useState(false);
  const [band, setBand] = useState<Band | null>(null);
  const [season, setSeason] = useState<Season | null>(null);
  return (
    <div className="dev-menu">
      {open ? (
        // Focusable, so the keyboard can scroll it.
        <section
          id="dev-menu-panel"
          aria-label="Developer menu"
          tabIndex={0}
          className="dev-menu__panel"
        >
          <Pills
            name="dev-menu-band"
            title="Light band"
            choices={BANDS}
            chosen={band}
            onChoose={(choice) => {
              applyBand(
                choice,
                document.documentElement,
                window.localStorage,
                new Date().getHours(),
              );
              setBand(choice);
            }}
          />
          <Pills
            name="dev-menu-season"
            title="Season"
            choices={SEASONS}
            chosen={season}
            onChoose={(choice) => {
              applySeason(choice, document.querySelector<HTMLElement>(".garden-canvas"));
              setSeason(choice);
            }}
          />
          <PlantStages />
        </section>
      ) : null}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? "dev-menu-panel" : undefined}
        className="dev-menu__toggle"
        onClick={() => setOpen(!open)}
      >
        Dev menu
      </button>
    </div>
  );
}
