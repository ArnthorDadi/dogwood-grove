import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { createOwnerStore } from "./owner-store";
import { applyStoredTheme } from "./theme";
import "./index.css";

applyStoredTheme(document.documentElement, window.localStorage);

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

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App store={store} />
    </StrictMode>,
  );
}

// D16: a literal at build time (.env.<mode>), so the production bundle has no
// menu chunk.
if (import.meta.env.VITE_IS_DEV === "true") {
  void import("./dev/mount").then((menu) => menu.mountDevMenu());
}
