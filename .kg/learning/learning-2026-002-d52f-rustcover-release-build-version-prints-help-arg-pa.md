---
id: learning-2026-002-d52f
type: learning
title: "RustCover release build: --version prints help (arg parser bug) and strip warning from broken rustup toolchain"
status: approved
tags: [rustcover, rust, build, tauri]
keys: [rustcover build release, rustcover --version shows help, rust-objcopy libLLVM.dylib, strip debug info failed, rustcover tauri build]
files: ["src-tauri/src/main.rs:1", "src-tauri/src/cli.rs:62"]
verified: ["code:src-tauri/src/main.rs:1", "code:src-tauri/src/cli.rs:62", "test:npm run tauri build -- --bundles app → RustCover.app 8.35 MiB", "test:./rustcover --version prints help"]
verifiedAt: 2026-12-05
author: txnq
costTokens: 7929
costMinutes: 1
created: 2026-12-05
updated: 2026-12-05
---
## Decided
- Build: `npm install` then `npm run tauri build -- --bundles app` → src-tauri/target/release/bundle/macos/RustCover.app. Dev: `npm run tauri dev`. Tests: `cd src-tauri && cargo test`.
- src-tauri/src/main.rs: args → cli::main (CLI), no args → GUI (rustcover_lib::run). Same `rustcover` binary.
- Cargo.lock was seeded from ../scratch; Tauri crates must stay on the same minor as npm @tauri-apps/* or `tauri build` errors "version mismatched" → fix with `cargo update -p tauri -p tauri-build -p tauri-plugin-opener -p tauri-plugin-dialog`.
- `rustcover --version`/`-V`/`-h`/`--help` never reach their match arms: parse() files every `-x` arg as a flag, pos is empty, cmd defaults to "help". `rustcover version` works.
## Watch out
- Release `strip = true`: rust-objcopy aborts on this machine (rustup stable missing libLLVM.dylib) → warning only, binary unstripped. Toolchain issue; fix with `rustup toolchain install stable --force`.
