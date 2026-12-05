---
id: learning-2026-007-bf77
type: learning
title: "PaPlay build/run: tauri build command, CLI vs GUI by args, --version fixed, strip warning from broken toolchain"
status: approved
tags: [paplay, build, cli]
keys: [paplay build release, paplay --version, rust-objcopy libLLVM.dylib, tauri version mismatched]
files: ["src-tauri/src/cli.rs:97"]
verified: ["code:src-tauri/src/cli.rs:97", "test:paplay --version → paplay 0.2.0", "test:npm run tauri build -- --bundles app → PaPlay.app 8.39 MiB"]
verifiedAt: 2026-12-05
supersedes: [learning-2026-002-d52f]
author: txnq
costTokens: 88957
costMinutes: 19
commit: eb2e0e356705
created: 2026-12-05
updated: 2026-12-05
---
## Decided
- Build: `npm install` then `npm run tauri build -- --bundles app` → src-tauri/target/release/bundle/macos/PaPlay.app. Dev: `npm run tauri dev`. Tests: `cd src-tauri && cargo test`.
- src-tauri/src/main.rs: args → cli::main (CLI), no args → GUI (paplay_lib::run). Same `paplay` binary.
- Cargo.lock was seeded from ../scratch; Tauri crates must stay on the same minor as npm @tauri-apps/* or `tauri build` errors "version mismatched" → `cargo update -p tauri -p tauri-build -p tauri-plugin-opener -p tauri-plugin-dialog`.
- `--version`/`-V` fixed (src-tauri/src/cli.rs:97): parse() files every `-x` arg as a flag, so the command is chosen from the flags when no positional is given. Every command now rejects unknown flags (check_flags) — a typo like `patch f --output x` used to patch f in place.
## Watch out
- Release `strip = true`: rust-objcopy aborts on this machine (rustup stable missing libLLVM.dylib) → warning only, binary unstripped. Fix with `rustup toolchain install stable --force`.
- Running the binary with no arguments opens the GUI window (careful in scripts: an empty "" arg vanishes in zsh).
