import { useId, useState } from "react";

interface Props {
  value: string;
  onChange: (value: string) => void;
  busy: boolean;
  /** Always-visible guidance under the field (the strength rule at setup). */
  hint?: string | undefined;
  /** A message naming what to do next; announced when it appears. */
  message?: string | undefined;
  autoComplete: "new-password" | "current-password";
}

/**
 * Design §6.13: one password input with a visible label and a 44 × 44 reveal
 * toggle. The field is never cleared (FR-115); while busy it keeps its value
 * and is `aria-disabled`, not emptied.
 */
export function PassphraseField({ value, onChange, busy, hint, message, autoComplete }: Props) {
  const [revealed, setRevealed] = useState(false);
  const id = useId();
  const hintId = `${id}-hint`;
  const messageId = `${id}-message`;
  const describedBy = [hint ? hintId : null, message ? messageId : null].filter(Boolean).join(" ");

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-text-primary text-sm font-medium">
        Passphrase
      </label>
      <div className="bg-surface-sunken focus-within:outline-brand flex items-center rounded-md focus-within:outline-2 focus-within:outline-offset-2">
        <input
          id={id}
          type={revealed ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          readOnly={busy}
          aria-disabled={busy || undefined}
          aria-describedby={describedBy || undefined}
          autoComplete={autoComplete}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="text-text-primary min-h-9 min-w-0 flex-1 bg-transparent px-3 font-mono text-base outline-none"
        />
        <button
          type="button"
          onClick={() => setRevealed((r) => !r)}
          aria-label={revealed ? "Hide passphrase" : "Show passphrase"}
          aria-pressed={revealed}
          className="text-text-secondary focus-visible:outline-brand flex size-touch-min shrink-0 items-center justify-center rounded-md focus-visible:outline-2"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M1.5 10S4.5 4 10 4s8.5 6 8.5 6-3 6-8.5 6S1.5 10 1.5 10Z" />
            <circle cx="10" cy="10" r="2.5" />
            {revealed ? null : <path d="M3 17 17 3" />}
          </svg>
        </button>
      </div>
      {hint ? (
        <p id={hintId} className="text-text-secondary text-sm">
          {hint}
        </p>
      ) : null}
      {message ? (
        <p id={messageId} role="alert" className="text-text-primary text-sm">
          {message}
        </p>
      ) : null}
    </div>
  );
}
