type Variant = "quiet" | "alert";

interface Props {
  variant: Variant;
  message: string;
  onRetry?: () => void;
}

const LOOK: Record<Variant, string> = {
  quiet: "bg-surface-sunken text-text-secondary",
  alert: "bg-alert-subtle text-alert",
};

/** A small cloud (quiet) or a small open hand (alert), design §6.20. */
function Glyph({ variant }: { variant: Variant }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {variant === "quiet" ? (
        <path d="M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.2 9.1 4.5 4.5 0 0 0 7 18Z" />
      ) : (
        <path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11m0-6.5a1.5 1.5 0 0 1 3 0V11m0-5a1.5 1.5 0 0 1 3 0v6.5a7 7 0 0 1-7 7h-.5a6 6 0 0 1-5.2-3l-2-3.5a1.5 1.5 0 0 1 2.6-1.5L8 13" />
      )}
    </svg>
  );
}

/** Design §6.20 `StateBanner`: a glyph, a calm line and, for some, "Try again". */
export function StateBanner({ variant, message, onRetry }: Props) {
  return (
    <div
      role={variant === "alert" ? "alert" : "status"}
      className={`${LOOK[variant]} flex flex-wrap items-center gap-3 rounded-md p-3`}
    >
      <Glyph variant={variant} />
      <p className="flex-1 text-sm">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="focus-visible:outline-brand min-h-touch-min rounded-md px-3 text-sm font-medium underline focus-visible:outline-2"
        >
          Try again
        </button>
      ) : null}
    </div>
  );
}
