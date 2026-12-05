---
id: learning-2026-008-32aa
type: learning
title: "PaPlay performance: zero-copy Mach-O parse, no double signing of bundle executables, inspect reads only two IPA entries"
status: approved
tags: [paplay, performance]
keys: [install slow, high memory patching large binary, check ipa slow, codesign takes long]
files: ["src-tauri/src/macho.rs:253", "src-tauri/src/install.rs:638", "src-tauri/src/install.rs:327"]
verified: ["code:src-tauri/src/macho.rs:253", "code:src-tauri/src/install.rs:638", "code:src-tauri/src/install.rs:327", "test:cd src-tauri && cargo test (9/9)", "test:/usr/bin/time -l paplay patch DramaCore 1.18GB→593MB RSS", "test:PineDrama install 3.79s→2.79s + codesign --verify --deep --strict OK + app launches"]
verifiedAt: 2026-12-05
author: txnq
costTokens: 337131
costMinutes: 27
commit: eb2e0e356705
created: 2026-12-05
updated: 2026-12-05
---
## Decided
- Large binaries go through MachO::from_vec (src-tauri/src/macho.rs): it takes ownership of the Vec and thins a fat file in place, so peak memory stays near the file size (585 MB framework: 593 MB RSS; the copying slice-based parse peaked at 1.18 GB). MachO::parse(&[u8]) remains for small inputs and tests. install.rs convert_binaries / check_main_executable / inspect and cli patch use it; compare against the original length captured before the move.
- sign_app skips loose signing of each flat bundle's main executable (bundle_executable = Info.plist CFBundleExecutable), because codesign on the bundle signs it anyway: PineDrama signing went 2.3 s → 1.34 s (install 3.8 s → 2.8 s), codesign --verify --deep --strict still passes. Versioned frameworks (no top-level Info.plist) keep the old double signing.
- inspect reads only Info.plist + the main executable with `unzip -p` (read_main_from_zip): `check` on a 327 MB IPA went 1.48 s → 0.03 s. Any oddity (symlink entry in `unzip -Z`, not exactly one Payload/*.app, odd exe name, non-Mach-O) returns None and falls back to the full extract_ipa, so check_symlinks still decides.
## Watch out
- unzip patterns treat [ ] * ? \ as wildcards: always pass names through zip_literal.
- Measured with plutil at ~2.7 ms/call: list_apps costs ~14 ms per app on every window focus — fine below a few dozen apps.
