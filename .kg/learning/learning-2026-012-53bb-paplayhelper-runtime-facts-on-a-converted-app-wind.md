---
id: learning-2026-012-53bb
type: learning
title: "PaPlayHelper runtime facts on a converted app: window size, title bar and uname/sysctl spoof work; spoofing idiom=phone hangs the app; UIWindow-transform zoom clips content"
status: approved
tags: [paplay, helper, catalyst]
keys: [helper spoof iphone app hangs, window size points 0.77, ui zoom catalyst, paplay_helper runtime test, interpose works, orientation portrait landscape, window orientation setting, paplay orientation]
files: ["src-tauri/helpers/paplay_helper.m:85", "src-tauri/helpers/paplay_helper.m:71"]
verified: ["code:src-tauri/helpers/paplay_helper.m:71", "query:launched a scratchpad copy of PineDrama with orientation settings and measured window bounds"]
verifiedAt: 2026-12-05
author: txnq
costTokens: 100147
costMinutes: 11
commit: 662ac906e2d2
created: 2026-12-05
updated: 2026-12-05
---
## Decided
- Tested by launching a copy of the converted PineDrama with its own bundle id and a probe dylib (scene bounds, titlebar, uname/sysctl/UIDevice read from app code).
- windowWidth/windowHeight are UIKit points: Catalyst iPad-scaled windows show them at ~0.77x (430x932 -> 332x717 on screen). sizeRestrictions min=max pins the size, then relaxing to 320x240..100000 keeps it resizable (paplay_helper.m PPSizeWindow).
- hideTitlebar sets titlebar.titleVisibility to hidden (probe titleVis 0 -> 1; screenshot shows only traffic lights).
- uname / sysctlbyname / sysctl and UIDevice.model spoof works for app code (iPhone16,2 / iPad13,8, hw.model D84AP / J522AP): the __DATA,__interpose section is honoured by dyld even with section flags 0. System images keep the real values via PPCallerIsSystem.
## Tried and ruled out
- Spoofing the UI idiom (UIDevice.userInterfaceIdiom / UITraitCollection) to phone made the app's main thread hang so no window appeared; with only the model/hardware strings spoofed the app launches fine. The idiom swizzles were removed.
- "UI zoom" by setting UIWindow.bounds = scene/z plus transform scale z (z=1.3) does enlarge text but the app's login sheet got clipped (buttons cut off) and it needs a 0.5s re-apply timer. Not shipped; the 0.77 scale itself is applied by macOS and is not changeable from the app.
## Watch out
- Test only on a copy with a different CFBundleIdentifier so the real app's container is untouched; re-sign with --preserve-metadata=entitlements (see learning-2026-011-50e4).

## Update 2026-12-05 — PaPlayHelper orientation: portrait/landscape reshape the window size (explicit size or the app's opening window)

## Decided
- A Catalyst window has no device rotation, so "orientation" = window shape: PPSizeWindow (paplay_helper.m) swaps the explicit width/height, or the scene bounds at launch when no size is set, so portrait is taller-than-wide and landscape wider-than-tall.
- Measured on the copy: portrait with no size -> 592x788 on screen (scene 768x1024 x0.77); landscape+430x932 -> 718x332 (932x430 pts); portrait+1024x768 -> 592x788.
## Watch out
- Without an explicit size the base is the window the app opens with (about 1024x768 in the tested app), not its later size; an empty scene at connect time is skipped until a later notification.
