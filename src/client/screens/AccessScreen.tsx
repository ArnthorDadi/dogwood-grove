import { useId, useState } from "react";
import { passphraseShortfall } from "../auth/strength";
import type { OwnerStore, Screen } from "../owner-store";
import { PassphraseField } from "./PassphraseField";
import { StateBanner } from "./StateBanner";

const ONLY_WAY_BACK =
  "Your passphrase is the only way back into this garden. There is no email, no reset link, and no recovery code. The garden's data stays safe; access to it does not.";
const LENGTH_RULE = "Use at least 12 characters, or a phrase of 20.";
const CLASSES_RULE = "Use three of: lowercase, capitals, digits, a symbol.";

function deviceTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return "UTC";
  }
}

function timezones(current: string): string[] {
  const zones = Intl.supportedValuesOf("timeZone");
  return zones.includes(current) ? zones : [current, ...zones];
}

interface Props {
  store: OwnerStore;
  screen: Extract<Screen, { name: "setup" | "recovery" }>;
}

/**
 * SC-03/setup and SC-03/recovery (design §7.3). One component for both, so the
 * passphrase survives the move from a refused setup to recovery (FR-115).
 */
export function AccessScreen({ store, screen }: Props) {
  const [passphrase, setPassphrase] = useState("");
  const [timezone, setTimezone] = useState(deviceTimezone);
  const zoneId = useId();
  const busy = screen.status === "busy";
  const setup = screen.name === "setup";
  const shortfall = passphraseShortfall(passphrase);

  const submit = () => {
    if (setup) void store.createGarden(passphrase, timezone);
    else void store.recover(passphrase);
  };

  let message: string | undefined;
  if (setup && passphrase !== "" && shortfall === "classes") message = CLASSES_RULE;
  if (!setup && screen.status === "mismatch") message = "That passphrase doesn't match.";

  return (
    <main className="bg-surface-page text-text-primary flex min-h-dvh justify-center p-6 font-sans">
      <form
        className="flex w-full max-w-md flex-col gap-6"
        aria-busy={busy}
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <h1 className="text-xl font-bold">Dogwood Grove</h1>
        <p className="text-base">{ONLY_WAY_BACK}</p>

        {screen.status === "error" ? (
          <StateBanner
            variant="alert"
            message={
              setup
                ? "The garden couldn't be created just now."
                : "Something went wrong loading the garden."
            }
            onRetry={submit}
          />
        ) : null}

        <PassphraseField
          value={passphrase}
          onChange={setPassphrase}
          busy={busy}
          hint={setup ? LENGTH_RULE : undefined}
          message={message}
          autoComplete={setup ? "new-password" : "current-password"}
        />

        {setup ? (
          <div className="flex flex-col gap-2">
            <label htmlFor={zoneId} className="text-sm font-medium">
              Time zone
            </label>
            <select
              id={zoneId}
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              disabled={busy}
              className="bg-surface-sunken focus-visible:outline-brand min-h-9 rounded-md px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              {timezones(timezone).map((zone) => (
                <option key={zone} value={zone}>
                  {zone}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={busy || (setup && shortfall !== null) || (!setup && passphrase === "")}
          aria-busy={busy}
          className="bg-brand text-text-inverse focus-visible:outline-brand min-h-9 rounded-md px-4 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60"
        >
          <span className="inline-flex items-center justify-center gap-2">
            {busy ? (
              <span
                aria-hidden="true"
                className="spinner animate-spin size-4 rounded-full border-2 border-current border-t-brand"
              />
            ) : null}
            {setup ? "Create my garden" : "Open my garden"}
          </span>
        </button>
      </form>
    </main>
  );
}
