---
id: learning-2026-009-11c9
type: learning
title: "PaPlay app icons: iOS icon PNGs are CgBI, so app_icon re-encodes them with sips and returns a data: URL"
status: approved
tags: [gui, icon]
keys: [app icon, show real icon, CgBI png, AppAvatar icon]
files: [src-tauri/src/install.rs, "src-tauri/src/install.rs:235", "src-tauri/src/lib.rs:253", "src/services/apps.ts:14"]
verified: ["code:src-tauri/src/install.rs:235", "code:src-tauri/src/lib.rs:253", "code:src/services/apps.ts:14", "test:cargo test --lib"]
verifiedAt: 2026-12-05
anchors: ["src/services/apps.ts::getAppIcon@a213928899d9"]
author: txnq
costTokens: 89114
costMinutes: 2
commit: c1b913088322
created: 2026-12-05
updated: 2026-12-05
---
## Decided
- Installed .app keeps icons as top-level PNGs (e.g. [REDACTED:EMAIL], AppIcon76x76@2x~ipad.png) named from Info.plist CFBundleIcons*.CFBundlePrimaryIcon (CFBundleIconFiles / CFBundleIconName). `icon_file` in src-tauri/src/install.rs picks the largest PNG whose name starts with one of those names.
- Those PNGs are Apple CgBI (bytes 12-15 = "CgBI"); WebKit can't render them. `sips -s format png -Z 128 src --out dst` decodes CgBI and writes a standard PNG (`app_icon_png`).
- `app_icon` command in src-tauri/src/lib.rs returns `data:image/png;base64,...` because tauri.conf.json CSP allows `img-src 'self' data:` only (no blob:). Path is checked with `app_in_dest` (a .app directly in the install folder, not a symlink) instead of `installed_app_at`, which reads every app's plist.
- Frontend: src/components/library/AppAvatar.tsx caches one promise per path+version and falls back to the letter avatar when there's no icon.
## Watch out
- Apps that ship the icon only in Assets.car get no icon (letter fallback).
- IpaCard (before install) still shows the letter avatar; it doesn't pass `path`.

## Update 2026-12-05 — PaPlay app icons: iOS icon PNGs are CgBI, so app_icon re-encodes them with sips and returns a data: URL

## Decided
- Installed .app keeps icons as top-level PNGs ([REDACTED:EMAIL], AppIcon76x76@2x~ipad.png) named from Info.plist CFBundleIcons*.CFBundlePrimaryIcon. `icon_file` in src-tauri/src/install.rs picks the largest file whose name is a plist icon name followed by a non-letter (size/scale suffix), so `icon` does not match `iconShare.png`; empty plist names are dropped.
- Those PNGs are Apple CgBI (bytes 12-15 = "CgBI"); WebKit can't render them. `sips -s format png -Z 128 src --out dst` writes a standard PNG (`app_icon_png`).
- `app_icon` command in src-tauri/src/lib.rs returns `data:image/png;base64,...` because the CSP in tauri.conf.json allows `img-src 'self' data:` only (no blob:). The path is checked by `app_in_dest` (a real .app directly inside the install folder), not `installed_app_at`, which reads every app's plist.
- Frontend: `getAppIcon` in src/services/apps.ts caches one promise per path, clears it on install/uninstall, and drops failed lookups; src/components/library/AppAvatar.tsx shows the <img> and falls back to the letter.
## Watch out
- Apps that ship the icon only in Assets.car get no icon (letter fallback).
- IpaCard (before install) still shows the letter avatar; it passes no `path`.
