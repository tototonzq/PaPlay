---
id: learning-2026-010-a4e0
type: learning
title: "PaPlay right-click: native webview menu is hidden in main.tsx; app rows open one shared custom menu from AppMenuProvider"
status: approved
tags: [gui, contextmenu]
keys: [right click menu, context menu, hide inspect element, app context menu]
files: ["src/context/AppMenuContext.tsx:20", "src/main.tsx:8"]
verified: ["code:src/context/AppMenuContext.tsx:20", "code:src/main.tsx:8", "test:npx tsc --noEmit -p ."]
verifiedAt: 2026-12-05
anchors: ["src/context/AppMenuContext.tsx::AppMenuProvider@85679ba210fb"]
author: txnq
costTokens: 39041
costMinutes: 4
commit: 4153f94d100e
created: 2026-12-05
updated: 2026-12-05
---
## Decided
- src/main.tsx cancels the document `contextmenu` event (hides Reload / Inspect Element) except in inputs/textareas and in `import.meta.env.DEV`, so `tauri dev` keeps the inspector.
- Custom menu UI is src/components/ui/ContextMenu.tsx (portal, clamps to the viewport, closes on outside pointerdown/Esc/blur/resize/wheel, arrow-key nav). One instance plus the RemoveAppDialog lives in `AppMenuProvider` (src/context/AppMenuContext.tsx), wrapped around AppContent in src/App.tsx; rows/cards call `useAppMenu()(event, app)` from their `onContextMenu`.
- Removing the app that is open needs no navigation code: the effect in src/App.tsx sends the view to Library once the app leaves the list.
## Watch out
- Any new place that lists apps must pass `onContextMenu`; SidebarRow takes it as a prop.
- The provider must sit inside AppsProvider because it uses `useAppsActions`.
