/**
 * The developer menu (D16, design §6.28): staging and local builds only. It
 * sets the light band and the season, shows every family and variety at every
 * stage, and can swap the garden for a pretend one whose days move. It is never
 * given the real store or an API client, so it has no way to write to the real
 * garden. It names plants, never habits.
 */
import { useState, useSyncExternalStore } from "react";
import { FAMILIES, VARIETY_ORDER } from "../../shared/definitions/plots";
import { SEASONS, type Season, STAGES } from "../../shared/garden";
import { type Band, BANDS, loadedBand } from "../light";
import type { OwnerStore } from "../owner-store";
import { frame } from "../sprite-frame";
import { applyBand, applySeason } from "./band";
import { createPretendGarden, type PretendGarden } from "./pretend-garden";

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

/** The switch, and what the pretend garden can do while it is on. */
function PretendControls({
  on,
  onSwitch,
  onMoved,
  pretend,
}: {
  on: boolean;
  onSwitch: (on: boolean) => void;
  onMoved: () => void;
  pretend: PretendGarden;
}) {
  // The date the garden is drawn for and its distance from the real one, as one
  // string: either can change without the other when midnight passes.
  const day = useSyncExternalStore(pretend.store.subscribe, () => {
    const screen = pretend.store.getSnapshot();
    const moved = pretend.moved();
    const away = moved === 0 ? "today" : `${moved > 0 ? "+" : "\u2212"}${Math.abs(moved)} d`;
    return screen.name === "garden" ? `${screen.garden.today} (${away})` : "";
  });
  const moving = (move: () => Promise<void>) => () => {
    onMoved();
    void move();
  };
  const actions: readonly [label: string, act: () => void][] = [
    ["\u2212 1 day", moving(() => pretend.moveDays(-1))],
    ["+ 1 day", moving(() => pretend.moveDays(1))],
    ["+ 7 days", moving(() => pretend.moveDays(7))],
    ["Tap every bed", () => void pretend.tapEveryBed()],
    ["Back to today", moving(pretend.backToToday)],
    ["Clear", moving(pretend.clear)],
  ];
  return (
    <div role="group" aria-labelledby="dev-menu-pretend">
      <h3 id="dev-menu-pretend" className="dev-menu__heading">
        Pretend garden
      </h3>
      <p>Lives in this page only. Nothing is saved.</p>
      <div className="dev-menu__pills">
        <label className="dev-menu__pill">
          <input type="checkbox" checked={on} onChange={() => onSwitch(!on)} />
          Use pretend garden
        </label>
        {on
          ? actions.map(([label, act]) => (
              <button key={label} type="button" className="dev-menu__pill" onClick={act}>
                {label}
              </button>
            ))
          : null}
      </div>
      {on ? (
        <p role="status" className="dev-menu__day">
          {day}
        </p>
      ) : null}
    </div>
  );
}

export function DevMenu({ show }: { show: (store: OwnerStore | null) => void }) {
  const [pretend] = useState(() => createPretendGarden());
  const [pretending, setPretending] = useState(false);
  const [open, setOpen] = useState(false);
  const [loaded] = useState(() => loadedBand(window.localStorage, new Date().getHours()));
  const [band, setBand] = useState<Band | null>(null);
  const [season, setSeason] = useState<Season | null>(null);
  const garden = () => document.querySelector<HTMLElement>(".garden-canvas");
  // Another garden or another date has a season of its own.
  const ownSeason = () => {
    applySeason(null, garden());
    setSeason(null);
  };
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
          <PretendControls
            on={pretending}
            pretend={pretend}
            onMoved={ownSeason}
            onSwitch={(on) => {
              ownSeason();
              setPretending(on);
              show(on ? pretend.store : null);
              // The real date may have moved on since it was last shown.
              if (on) void pretend.moveDays(0);
            }}
          />
          <Pills
            name="dev-menu-band"
            title="Light band"
            choices={BANDS}
            chosen={band}
            onChoose={(choice) => {
              applyBand(choice, document.documentElement, loaded);
              setBand(choice);
            }}
          />
          <Pills
            name="dev-menu-season"
            title="Season"
            choices={SEASONS}
            chosen={season}
            onChoose={(choice) => {
              applySeason(choice, garden());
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
        {pretending ? "Dev menu: pretend garden" : "Dev menu"}
      </button>
    </div>
  );
}
