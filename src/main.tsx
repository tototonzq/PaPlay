import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./App.css";

// Hide the webview's own right-click menu (Reload / Inspect Element), but keep it in text
// fields where Cut / Copy / Paste are useful. `tauri dev` still has the inspector.
document.addEventListener("contextmenu", (event) => {
  const target = event.target;
  const editable = target instanceof HTMLElement && target.closest("input, textarea, [contenteditable='true']");
  // if (!editable && !import.meta.env.DEV) event.preventDefault();
  if (!editable) event.preventDefault();
});

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
