---
id: learning-2026-016-c7dc
type: learning
title: "PaPlay's Dock icon follows the app theme: ThemeProvider calls set_dock_icon, which sets NSApplication applicationIconImage on the main thread"
status: approved
tags: [dock, theme, macos]
keys: [dock icon theme, light dark dock icon, set_dock_icon, applicationIconImage]
files: ["src-tauri/src/lib.rs:379", "src/context/ThemeContext.tsx:46"]
verified: ["code:src-tauri/src/lib.rs:379", "code:src/context/ThemeContext.tsx:46"]
verifiedAt: 2026-12-08
anchors: ["src/context/ThemeContext.tsx::ThemeProvider@37c214f12451"]
author: txnq
costTokens: 29365
costMinutes: 5
commit: d8528b4312c4
created: 2026-12-08
updated: 2026-12-08
---
## Decided
- `ThemeProvider` (src/context/ThemeContext.tsx) calls `setDockIcon` (src/services/settings.ts) on every `resolvedTheme` change, because the resolved value already covers both "system" and a theme forced in the app.
- `set_dock_icon` (src-tauri/src/lib.rs) embeds src-tauri/icons/dock-light.png and dock-dark.png with `include_bytes!`, so no resource path has to be resolved in dev or in the bundle.
- App commands need no entry in src-tauri/capabilities/default.json, because build.rs declares no app manifest.

## Watch out
- The override lasts only while the process runs: the Dock and Finder show the bundle icon (icon.icns) after quitting and until the frontend has loaded.
- In `tauri dev`, tauri itself sets the bundle icon at Ready first; the command from the frontend replaces it.
