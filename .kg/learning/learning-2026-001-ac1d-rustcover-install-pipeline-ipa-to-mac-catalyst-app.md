---
id: learning-2026-001-ac1d
type: learning
title: "RustCover install pipeline: IPA to Mac Catalyst app flow and gotchas"
status: approved
tags: [rustcover, rust, macho]
keys: [rustcover install flow, ipa to mac catalyst, macho patch, rustcover gotchas]
files: ["src-tauri/src/install.rs:301", "src-tauri/src/macho.rs:366", "src-tauri/src/install.rs:135"]
verified: ["code:src-tauri/src/install.rs:301", "code:src-tauri/src/macho.rs:366", "code:src-tauri/src/install.rs:135", "test:cd src-tauri && cargo test (6/6)", "test:e2e rustcover install of a test iOS IPA → Mac Catalyst + codesign -v OK"]
verifiedAt: 2026-12-05
author: txnq
costTokens: 72130
costMinutes: 1
created: 2026-12-05
updated: 2026-12-05
---
## Decided
- Core lives in src-tauri/src/ (moved 2026-12-05 when the Tauri GUI was added): install.rs, macho.rs (std only), cli.rs (old main.rs), lib.rs (Tauri commands).
- install::install(o, log: &mut dyn FnMut(&str)) streams progress lines; step headers start "==> ". CLI passes println; GUI emits "install-progress" events.
- install::inspect(ipa) -> IpaReport is the structured form of `check`.
- Steps: extract_ipa (ditto/unzip) → cryptid check → strip _CodeSignature/mobileprovision/SC_Info/PlugIns → copy --inject into Frameworks/ → patch every Mach-O → plutil Info.plist → xattr -cr + ad-hoc codesign innermost-first → move to install dir.
- MachO::patch: fat→arm64 (plain over arm64e), version cmds → LC_BUILD_VERSION MACCATALYST minos 11 sdk 14, @rpath/libswiftUIKit → /System/iOSSupport path, inject as LC_LOAD_WEAK_DYLIB; write_commands refuses if header padding too small.
## Watch out
- copy_recursive follows symlinks → versioned .framework via --inject may break codesign.
- PatchReport.stripped_fat never set; callers compare data.len().
- install removes the existing target before rename; if rename+ditto fail, old app is lost.
- NoHeaderSpace.available reports limit-HEADER_SIZE, not real free padding.
