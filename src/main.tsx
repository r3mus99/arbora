import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./ui/App";
import "@fontsource/spectral/600.css";
import "./ui/styles.css";
import { registerServiceWorker } from "./ui/pwa";
import { applyTheme, chosenTheme } from "./ui/theme";

// before the first render, so the page does not flash in the wrong theme
applyTheme(chosenTheme());
registerServiceWorker(import.meta.env.PROD, import.meta.env.BASE_URL);

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
