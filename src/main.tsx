import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/atkinson-hyperlegible-next";
import "./style.css";
import { App } from "./App";

navigator.storage?.persist?.().catch(() => {}); // ask the browser not to clear progress

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
