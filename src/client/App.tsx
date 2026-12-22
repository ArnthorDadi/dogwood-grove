import { useSyncExternalStore } from "react";
import type { OwnerStore } from "./owner-store";
import { AccessScreen } from "./screens/AccessScreen";
import { StateBanner } from "./screens/StateBanner";

/** The app shell: setup, recovery, or the garden (which arrives in later tickets). */
export function App({ store }: { store: OwnerStore }) {
  const screen = useSyncExternalStore(store.subscribe, store.getSnapshot);

  if (screen.name === "setup" || screen.name === "recovery") {
    return <AccessScreen store={store} screen={screen} />;
  }

  return (
    <main
      aria-busy={screen.name === "loading"}
      className="bg-surface-page text-text-primary flex min-h-dvh items-center justify-center p-6 font-sans"
    >
      {screen.name === "garden" ? <p className="text-base">Tap a bed to plant something.</p> : null}
      {screen.name === "unreachable" ? (
        <StateBanner
          message={
            navigator.onLine
              ? "Something went wrong loading the garden."
              : "You're offline. The garden can't be updated right now."
          }
          onRetry={() => void store.boot()}
        />
      ) : null}
    </main>
  );
}
