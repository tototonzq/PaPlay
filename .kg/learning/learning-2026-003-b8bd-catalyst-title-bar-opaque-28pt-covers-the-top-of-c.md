---
id: learning-2026-003-b8bd
type: learning
title: "Catalyst title bar (opaque, 28pt) covers the top of converted iOS apps; apps that reserve only the iPad status bar get top buttons clipped"
status: approved
tags: [rustcover, catalyst, rca]
keys: [top buttons cut off, title bar covers content, icons clipped catalyst, pinedrama clipped icons, hide titlebar]
files: ["src-tauri/src/install.rs:418"]
verified: ["code:src-tauri/src/install.rs:418", "query:AX frames of PineDrama Profile (content root at window y=0, buttons y=15..48pt)", "query:pixel scan of window screenshot (opaque bar 0-27.5pt, separator 27.5pt)"]
verifiedAt: 2026-12-05
author: txnq
costTokens: 47974
costMinutes: 13
created: 2026-12-05
updated: 2026-12-05
---
## Decided
- On macOS 27.3 a RustCover-converted app (LC_BUILD_VERSION catalyst minos 11 / sdk 14, iPad idiom scale 0.77) lays content over the full window; the opaque 28pt title bar draws over its top 28pt.
- Apps that compute their own top inset (status-bar height / iPhone-X checks, e.g. PineDrama's DramaCore btd_statusBarHeight) reserve only the iPad status bar: 20pt UIKit ≈ 15pt on screen → nav bar at y 15–48pt, so 15–28pt is hidden. Seen on Profile, video player and Accessibility pages.
- Not caused by the sdk/minos or Info.plist values RustCover writes (install.rs:418-420); no Info.plist key can hide a Catalyst title bar.
## Watch out
- Fix is runtime only: hide the title bar per UIWindowScene (titlebar.titleVisibility = hidden, toolbar = nil) via an injected helper dylib — opt-in, since traffic lights then float over the app's top-left (may overlap a back button).
- Don't change CATALYST_SDK/MINOS or swizzle status-bar height for this.
- To tell "covered by title bar" from "placed above content": compare AX frames of the top buttons with the content root and the title bar's bottom (pixel scan of `screencapture -l`).
