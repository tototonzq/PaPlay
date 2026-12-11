---
id: learning-2026-012-53bb
type: learning
title: "PaPlayHelper runtime facts on a converted app: window size, title bar and uname/sysctl spoof work; spoofing idiom=phone hangs the app; UIWindow-transform zoom clips content"
status: approved
tags: [paplay, helper, catalyst]
keys: [helper spoof iphone app hangs, window size points 0.77, ui zoom catalyst, paplay_helper runtime test, interpose works, orientation portrait landscape, window orientation setting, paplay orientation, window size lock device, window not resizable, ipad window shape, ipad mode lock, iphone mode lock, window size device, orientation resize]
files: ["src-tauri/helpers/paplay_helper.m:81", "src-tauri/helpers/paplay_helper.m:98", "src-tauri/helpers/paplay_helper.m:618", "src/components/library/AppSettingsDialog.tsx:387"]
verified: ["code:src-tauri/helpers/paplay_helper.m:81", "code:src-tauri/helpers/paplay_helper.m:98", "code:src-tauri/helpers/paplay_helper.m:618", "code:src/components/library/AppSettingsDialog.tsx:387", "test:cargo test --manifest-path src-tauri/Cargo.toml --locked --offline --lib"]
verifiedAt: 2026-12-11
anchors: ["src/components/library/AppSettingsDialog.tsx::AppSettingsDialog@9b8275b2aac2"]
author: txnq
costTokens: 100147
costMinutes: 11
commit: 212d4e59fe33
created: 2026-12-05
updated: 2026-12-11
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

## Update 2026-12-08 — PaPlayHelper: explicit size or device iPhone/iPad now locks the window (min=max, fitted to screen); only orientation-only still relaxes limits

## Decided
- PPSizeWindow (paplay_helper.m): an explicit size or deviceModel iPhone/iPad keeps sizeRestrictions min=max and sets allowsFullScreen=NO, because a relaxed limit made the size only a starting size. This replaces the earlier "relaxing keeps it resizable" for those cases; orientation-only still relaxes.
- PPFitToScreen (paplay_helper.m) shrinks the shape to NSScreen visibleFrame, which is reachable from Catalyst via NSClassFromString + valueForKey. Measured on a 1800x1049 visible area: iPad 787x1048, iPhone 332x717, iPad landscape 1051x788, explicit 1200x2400 -> 525x1048.
## Watch out
- At scene connect the fit logged k=0.7700 exactly, so the 0.77 fallback was in use, not effectiveGeometry.systemFrame.
- The app swallows NSLog from an injected probe dylib after startup; write probe output to a file in the container tmp instead.

## Update 2026-12-11 — PaPlay iPhone and iPad modes pin Catalyst window size and reapply the lock after activation

## Decided
- `src-tauri/helpers/paplay_helper.m::PPUsesFixedSize` treats an explicit width/height or the iPhone/iPad device modes as fixed-size. With no custom size, the presets are 430x932 points for iPhone and 1024x1366 for iPad; orientation swaps the axes.
- `PPSizeWindow` fits the chosen size to the usable display, pins `UISceneSizeRestrictions.minimumSize` and `maximumSize` to the same value, and disables full screen. It reapplies the constraints when the scene connects, activates, and after a window becomes key so app startup code cannot leave the window resizable.
- Orientation-only mode reshapes the opening window once and restores the app's original resize limits; App default therefore remains freely resizable.
- The settings dialog shows device-preset dimensions as placeholders and explains that iPhone/iPad modes lock the window. Changes still take effect on the next app launch.

## Tried and ruled out
- Accessing the backing NSWindow through the private `_UINSWindowProxy.attachedWindow` bridge was removed. Current macOS no longer exposes that property reliably, and the public `UISceneSizeRestrictions` API already supports disabling resizing.
- Spoofing the phone UI idiom remains ruled out because the tested converted app hung its main thread; only model/hardware strings are spoofed.

## Watch out
- Unit tests and the Catalyst compile validate the helper source, but the final interaction check still requires launching a disposable converted app and trying edge/corner resizing before and after deactivate/reactivate.
