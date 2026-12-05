---
id: learning-2026-005-e233
type: learning
title: "PaPlay install hardening: bundle-id check before data delete, symlink check after unzip, staged swap on reinstall"
status: approved
tags: [paplay, security, install]
keys: [remove --data deletes wrong folder, unsafe bundle id, ipa symlink escape, reinstall lost old app, inject framework codesign fails]
files: ["src-tauri/src/install.rs:682", "src-tauri/src/install.rs:251", "src-tauri/src/install.rs:598", "src-tauri/src/install.rs:167"]
verified: ["code:src-tauri/src/install.rs:682", "code:src-tauri/src/install.rs:251", "code:src-tauri/src/install.rs:598", "code:src-tauri/src/install.rs:167", "test:cd src-tauri && cargo test (8/8)", "test:paplay remove --data on IPA with id ../../victimdir → refused and victim dir kept"]
verifiedAt: 2026-12-05
author: txnq
costTokens: 88957
costMinutes: 19
commit: eb2e0e356705
created: 2026-12-05
updated: 2026-12-05
---
## Decided
- uninstall(with_data) refuses unless install::is_safe_bundle_id (src-tauri/src/install.rs:682, checked at :689) — CFBundleIdentifier comes from the IPA, and data_dir joins it onto ~/Library/Containers, so "../.." or an absolute id used to make `remove --data` delete $HOME or any folder (reproduced with a crafted IPA). lib.rs also reports has_data=false for unsafe ids.
- extract_ipa runs check_symlinks (install.rs:251): rejects absolute symlinks and ones that lexically leave the extraction root, because plutil/codesign later follow them and write outside the temp dir. sign_app uses `xattr -crs` so xattr stays on the links themselves and quarantine on outside files is kept.
- move_into_place (install.rs:598) stages to `.<name>.app.paplay-new`, renames the old app to `.paplay-old`, swaps, rolls back on failure — ditto exits 0 on ENOSPC and merges into leftovers, so the old delete-then-rename lost apps or produced broken signatures while reporting success.
- copy_recursive (install.rs:167) recreates child symlinks so versioned .framework injection keeps its layout and signs.
## Watch out
- A malicious IPA can still claim a real id (e.g. com.apple.mail); only the confirmation prompt protects that — `-y` and the GUI skip it.
- installed() lists only *.app, so the .paplay-new/.paplay-old staging names stay hidden.
