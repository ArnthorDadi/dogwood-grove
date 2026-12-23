import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { loadedBand, showBand } from "./light";
import { createOwnerStore, type OwnerStore } from "./owner-store";
import "./index.css";

// The light is chosen once, from the clock on this device (design §3.2).
showBand(document.documentElement, loadedBand(window.localStorage, new Date().getHours()));

// The first fetch starts here, outside React (D15).
const store = createOwnerStore({
  fetch: (input, init) => window.fetch(input, init),
  storage: window.localStorage,
  onReturn: (callback) =>
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") callback();
    }),
});
void store.boot();

const container = document.getElementById("root");
const root = container && createRoot(container);
const show = (shown: OwnerStore) =>
  root?.render(
    <StrictMode>
      <App store={shown} />
    </StrictMode>,
  );
show(store);

// D16: a literal at build time (.env.<mode>), so the production bundle has no
// menu chunk.
if (import.meta.env.VITE_IS_DEV === "true") {
  void import("./dev/mount").then((menu) =>
    menu.mountDevMenu((other) => show(menu.settled(other ?? store))),
  );
}
