---
id: learning-2026-001-ac1d
type: learning
title: "RustCover install pipeline: IPA to Mac Catalyst app flow and gotchas"
status: approved
tags: [rustcover, rust, macho]
keys: [rustcover install flow, ipa to mac catalyst, macho patch, rustcover gotchas, install pipeline, how install works]
files: ["src-tauri/src/install.rs:383", "src-tauri/src/macho.rs:387"]
verified: ["code:src-tauri/src/install.rs:383", "code:src-tauri/src/macho.rs:387", "test:cd src-tauri && cargo test (8/8)"]
verifiedAt: 2026-12-05
author: txnq
costTokens: 72130
costMinutes: 1
commit: eb2e0e356705
created: 2026-12-05
updated: 2026-12-05
---
## Decided
- Core lives in src-tauri/src/ (moved 2026-12-05 when the Tauri GUI was added): install.rs, macho.rs (std only), cli.rs (old main.rs), lib.rs (Tauri commands).
- install::install(o, log: &mut dyn FnMut(&str)) streams progress lines; step headers start "==> ". CLI passes println; GUI emits "install-progress" events.
- install::install is an orchestrator (clean-code pass 2026-12-05): extract_ipa (+check_symlinks) → check_main_executable (cryptid) → clean_bundle (STORE_ONLY_FILES, PlugIns unless keep_extensions) → embed_libraries (--inject + hide-titlebar helper into Frameworks/) → convert_binaries (patch every Mach-O) → update_info_plist → sign_app (xattr -cr + ad-hoc codesign innermost-first) → move_into_place.
- install::inspect(ipa) -> IpaReport is the structured form of `check`.
- MachO::patch(inject): fat→arm64 (plain over arm64e), version cmds → LC_BUILD_VERSION MACCATALYST minos 11 sdk 14, @rpath/libswiftUIKit → /System/iOSSupport path, inject always as LC_LOAD_WEAK_DYLIB (the `weak` flag was removed); write_commands refuses if header padding too small. Callers use PatchReport::changed() plus a data.len() compare (fat thinning) to decide whether to write.
## Watch out
- Safety guards (bundle-id check, symlink check, staged swap, symlink-preserving copy) are in learning-2026-005-e233 — keep them when changing the pipeline.
- NoHeaderSpace reports needed = growth and available = header_padding() (saturating; a segment fileoff < 32 used to panic).
