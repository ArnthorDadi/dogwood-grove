interface Props {
  message: string;
  onRetry?: () => void;
}

/** Design §6.21 `StateBanner`, variant `alert`: a calm line and "Try again". */
export function StateBanner({ message, onRetry }: Props) {
  return (
    <div
      role="alert"
      className="bg-alert-subtle text-text-primary flex flex-wrap items-center justify-between gap-3 rounded-md p-3"
    >
      <p className="text-sm">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="text-text-primary focus-visible:outline-brand min-h-touch-min rounded-md px-3 text-sm font-medium underline focus-visible:outline-2"
        >
          Try again
        </button>
      ) : null}
    </div>
  );
}
