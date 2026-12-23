import type { OwnerStore, Screen } from "../owner-store";

/**
 * A store as it is handed over to the app: the last tap's movement is over, so
 * swapping gardens does not play it again (D16). Later taps move as usual.
 */
export function settled(store: OwnerStore): OwnerStore {
  const motionOf = (screen: Screen) => (screen.name === "garden" ? screen.motion : null);
  const over = motionOf(store.getSnapshot());
  const settle = (screen: Screen): Screen =>
    screen.name === "garden" && over !== null && screen.motion === over
      ? { ...screen, motion: null }
      : screen;
  // React needs the same snapshot back until the store itself changes.
  let from = store.getSnapshot();
  let shown = settle(from);
  return {
    ...store,
    getSnapshot: () => {
      const latest = store.getSnapshot();
      if (latest !== from) {
        from = latest;
        shown = settle(latest);
      }
      return shown;
    },
  };
}
