---
id: learning-2026-006-d685
type: learning
title: "PaPlay GUI: InstallPage kept mounted + backend single-install guard so installs survive navigation"
status: approved
tags: [paplay, frontend, tauri]
keys: [install progress disappears, navigate during install, concurrent install, view in library bounces]
files: ["src/App.tsx:105", "src-tauri/src/lib.rs:249", "src/App.tsx:123", "src-tauri/src/lib.rs:311"]
verified: ["code:src/App.tsx:123", "code:src-tauri/src/lib.rs:311", "test:npm run build"]
verifiedAt: 2026-12-08
anchors: ["src/App.tsx::AppContent@d26daa9240a1"]
author: txnq
costTokens: 88957
costMinutes: 19
commit: 91f7fcafb96e
created: 2026-12-05
updated: 2026-12-08
---
## Decided
- InstallPage stays mounted (hidden) while other views show, and the sidebar+main layout stays mounted under Settings (src/App.tsx:105) — install state is local to InstallPage, so unmounting it lost progress and failures and let a second install start.
- Backend guard: AppState.installing AtomicBool; install_ipa returns "Another install is still running" when already set (src-tauri/src/lib.rs:249) and resets after blocking().await. All installs share one "install-progress" event, so concurrency would mix logs.
- install(): await refresh() before phase "done" so "View in library" finds the new app (App.tsx redirects an unknown app view to Library).
- set_install_dir saves a clone first, then commits it to the mutex.
## Watch out
- Drops/⌘O during an install show a toast; they are not queued.
