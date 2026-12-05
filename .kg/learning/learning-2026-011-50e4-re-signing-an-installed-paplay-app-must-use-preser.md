---
id: learning-2026-011-50e4
type: learning
title: "Re-signing an installed PaPlay app must use --preserve-metadata=entitlements, or codesign drops the sandbox entitlements"
status: approved
tags: [paplay, codesign, settings]
keys: [resign app entitlements lost, codesign drops sandbox, paplay settings re-sign, apply_settings]
files: ["src-tauri/src/install.rs:847"]
verified: ["code:src-tauri/src/install.rs:847", "query:ran 'paplay settings PineDrama --reset --hide-titlebar' on the installed app; afterwards codesign --verify --strict passed and codesign -d --entitlements showed the sandbox key"]
verifiedAt: 2026-12-05
author: txnq
costTokens: 191654
costMinutes: 55
commit: 8e26e32e9a61
created: 2026-12-05
updated: 2026-12-05
---
## Decided
- install::resign_keeping_entitlements (src-tauri/src/install.rs:843) re-signs with `codesign -f -s - --timestamp=none --preserve-metadata=entitlements`, used by apply_settings when per-app settings change after install.
- Why: a plain `codesign -f -s -` drops the entitlements, and with them the app's sandbox. The backend agent saw 0 "sandbox" matches without the flag and a byte-identical entitlements XML with it (on a copy of an installed app).
- Checked again through the real path (CLI `paplay settings`): after the re-sign the sandbox entitlement was still present and `codesign --verify --strict` passed.
## Watch out
- Install-time signing (sign_app) passes the entitlements file explicitly; only re-signing an already installed app needs the preserve flag.
