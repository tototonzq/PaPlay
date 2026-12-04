---
id: learning-2026-004-8508
type: learning
title: "RustCover was renamed PaPlay: CLI paplay, id com.paplay.app, apps auto-move from ~/Applications/RustCover"
status: approved
tags: [paplay, rename, install]
keys: [paplay rename, rustcover renamed, install folder moved, where are my apps, com.paplay.app]
files: [src-tauri/src/install.rs, "src-tauri/src/install.rs:45", "src-tauri/src/cli.rs:101", "src-tauri/src/lib.rs:301"]
verified: ["code:src-tauri/src/install.rs:45", "code:src-tauri/src/cli.rs:101", "code:src-tauri/src/lib.rs:301", "test:paplay list → 'Moved PineDrama.app from ~/Applications/RustCover to ~/Applications/PaPlay' + codesign -v OK", "test:npm run tauri build -- --bundles app → PaPlay.app (CFBundleIdentifier com.paplay.app)"]
verifiedAt: 2026-12-05
author: txnq
costTokens: 54444
costMinutes: 10
commit: 487f814aea87
created: 2026-12-05
updated: 2026-12-05
---
## Decided
- Product renamed RustCover → PaPlay on 2026-12-05: binary/CLI `paplay`, lib `paplay_lib`, bundle PaPlay.app, identifier com.paplay.app, default install folder ~/Applications/PaPlay, helper PaPlayHideTitlebar.dylib. Project folder on disk is still `rustcover/`.
- install::migrate_legacy_dest (install.rs:45) moves *.app from ~/Applications/RustCover into the default folder, skips names already present, removes the old folder only when empty.
- It runs from the CLI when no --dest is given (cli.rs:101) and from the GUI setup when config.install_dir is None (lib.rs:301).
## Watch out
- New identifier = new WebView storage and new config dir (~/Library/Application Support/com.paplay.app); theme/collapsed-section prefs reset once, old com.rustcover.app config is not migrated.
- Apps installed before the rename keep RustCoverHideTitlebar.dylib inside their bundle; that's fine (self-contained).
- A copied /usr/local/bin/rustcover is stale; copy `paplay` instead.
