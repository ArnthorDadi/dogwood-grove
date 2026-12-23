/**
 * The view-only developer menu (D16, design §6.28): staging and local builds
 * only. It sets the light band and shows every family and variety at every stage. It
 * takes no store and no API client, so it has no way to write to the garden.
 * It names plants, never habits.
 */
import { useState } from "react";
import { FAMILIES, VARIETY_ORDER } from "../../shared/definitions/plots";
import { STAGES } from "../../shared/garden";
import { frame } from "../sprite-frame";
import { applyBand, type Band, BANDS } from "./band";

const CHOICES: readonly (Band | null)[] = [null, ...BANDS];

function LightBand({
  band,
  onChoose,
}: {
  band: Band | null;
  onChoose: (band: Band | null) => void;
}) {
  return (
    <div role="radiogroup" aria-labelledby="dev-menu-band">
      <h3 id="dev-menu-band" className="dev-menu__heading">
        Light band
      </h3>
      <div className="dev-menu__pills">
        {CHOICES.map((choice) => (
          <label key={choice ?? "as loaded"} className="dev-menu__pill">
            <input
              type="radio"
              name="dev-menu-band"
              checked={choice === band}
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
          <LightBand
            band={band}
            onChoose={(choice) => {
              applyBand(choice, document.documentElement, window.localStorage);
              setBand(choice);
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
