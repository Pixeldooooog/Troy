import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { TrayPanel } from "./panel/TrayPanel";
import "./styles/index.css";

// The menu bar panel window is marked by the host; `?panel` previews it in a browser.
const view =
  (window as { __TROY_VIEW__?: string }).__TROY_VIEW__ ??
  (new URLSearchParams(location.search).has("panel") ? "panel" : "app");
document.documentElement.dataset.view = view;

createRoot(document.getElementById("root")!).render(
  <StrictMode>{view === "panel" ? <TrayPanel /> : <App />}</StrictMode>,
);
