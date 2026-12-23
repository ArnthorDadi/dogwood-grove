import { useSyncExternalStore } from "react";
import type { OwnerStore } from "./owner-store";
import { AccessScreen } from "./screens/AccessScreen";
import { GardenScreen } from "./screens/GardenScreen";
import { StateBanner } from "./screens/StateBanner";

/** The browser's own online and offline events: no polling (invariant 1). */
function subscribeOnline(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

/** The app shell: setup, recovery, or the garden. */
export function App({ store }: { store: OwnerStore }) {
  const screen = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine);

  if (screen.name === "setup" || screen.name === "recovery") {
    return <AccessScreen store={store} screen={screen} />;
  }
  if (screen.name === "garden") {
    const writing = (habitId: string) => {
      const now = store.getSnapshot();
      return now.name === "garden" && now.pending.includes(habitId);
    };
    const record = (habitId: string) => {
      const already = writing(habitId);
      const write = store.recordHabit(habitId);
      if (already || !writing(habitId)) return null;
      return write.then(() => {
        const after = store.getSnapshot();
        return after.name === "garden" && after.writeFailed !== habitId;
      });
    };
    return <GardenScreen screen={screen} online={online} onTap={record} />;
  }

  return (
    <main
      aria-busy={screen.name === "loading"}
      className="bg-surface-page text-text-primary flex min-h-dvh items-center justify-center p-6 font-sans"
    >
      {screen.name === "unreachable" && !online ? (
        <StateBanner
          variant="quiet"
          message="You're offline. The garden can't be updated right now."
        />
      ) : null}
      {screen.name === "unreachable" && online ? (
        <StateBanner
          variant="alert"
          message="Something went wrong loading the garden."
          onRetry={() => void store.boot()}
        />
      ) : null}
    </main>
  );
}
