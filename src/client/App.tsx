import { useSyncExternalStore } from "react";
import type { Guide } from "./guide";
import type { Juice } from "./juice";
import type { OwnerStore } from "./owner-store";
import { AccessScreen } from "./screens/AccessScreen";
import { GardenScreen } from "./screens/GardenScreen";
import { StateBanner } from "./screens/StateBanner";
import type { Sound } from "./sound";

export interface Shown {
  store: OwnerStore;
  guide: Guide;
  sound: Sound;
  juice: Juice;
}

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
export function App({ store, guide, sound, juice }: Shown) {
  const screen = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine);

  if (screen.name === "setup" || screen.name === "recovery") {
    return <AccessScreen store={store} screen={screen} />;
  }
  if (screen.name === "garden") {
    return (
      <GardenScreen
        screen={screen}
        online={online}
        store={store}
        guide={guide}
        sound={sound}
        juice={juice}
      />
    );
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
