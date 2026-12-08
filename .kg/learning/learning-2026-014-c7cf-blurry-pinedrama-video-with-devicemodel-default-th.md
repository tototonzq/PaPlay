---
id: learning-2026-014-c7cf
type: learning
title: "Blurry PineDrama video: with deviceModel=default the drama streams arrive as 540p H.264; PaPlay's own icons are not the cause"
status: approved
tags: [video, helper, settings]
keys: [ภาพไม่ชัด, video blurry, 540p stream, device model spoof, icon sharpness retina]
files: ["src-tauri/src/settings.rs:19", "src-tauri/helpers/paplay_helper.m:160", "src-tauri/src/lib.rs:259"]
verified: ["code:src-tauri/src/settings.rs:19", "code:src-tauri/helpers/paplay_helper.m:160", "code:src-tauri/src/lib.rs:259", "query:ls TTPlayerCache of PineDrama filtered to drama entries showed 56 files all h264_540p with deviceModel default on 2026-12-08"]
verifiedAt: 2026-12-08
author: txnq
costTokens: 65322
costMinutes: 11
commit: 694207a600b7
created: 2026-12-08
updated: 2026-12-08
---
## Decided
- DeviceModel defaults to Default (src-tauri/src/settings.rs:19) and PPSpoofDevice returns early unless iphone/ipad (src-tauri/helpers/paplay_helper.m:160), so the app sees the real Mac machine string.
- In that state PineDrama's cached drama episodes were all h264 540p, which is the visible softness when stretched over a large window.
- PaPlay GUI avatars are 128px (src-tauri/src/lib.rs:259) for at most 64pt, so they are sharp on Retina.

## Tried and ruled out
- GUI icon pipeline and PaPlay's own icns: no defect, because source pixels cover 2x display size.

## Watch out
- That deviceModel=ipad restores 1080p is NOT confirmed: only an earlier tracker sample suggests it, because the app's selection logic was not read. Test by setting Device model to iPad in AppSettingsDialog.tsx, relaunch, and check the cache again before changing the default.
- UIDeviceFamily [1,2] (src-tauri/src/install.rs:689) means iPad idiom drawn at 0.77, a smaller secondary softness.
