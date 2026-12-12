---
id: learning-2026-015-ee8d
type: learning
title: "PineDrama drama goes up to 1080p HEVC with deviceModel=ipad, but only after a full app relaunch; old preloaded episodes can stay 540p"
status: approved
tags: [video, helper, settings]
keys: [ภาพไม่ชัด, video blurry, 540p stream, iPad spoof relaunch, settings not applied until relaunch]
files: ["src-tauri/helpers/paplay_helper.m:250", "src-tauri/src/settings.rs:19", "src-tauri/helpers/paplay_helper.m:232", "src-tauri/src/settings.rs:68", "src-tauri/helpers/paplay_helper.m:239", "src-tauri/src/install.rs:624"]
verified: ["code:src-tauri/helpers/paplay_helper.m:239", "code:src-tauri/src/install.rs:624"]
verifiedAt: 2026-12-11
supersedes: [learning-2026-014-c7cf]
author: txnq
costTokens: 36472
costMinutes: 2
commit: 6c17a7367a9d
created: 2026-12-08
updated: 2026-12-11
---
## Decided
- The helper reads paplay-settings.json only in its constructor (src-tauri/helpers/paplay_helper.m:250), so a changed device model applies only after the app is fully quit and relaunched.
- DeviceModel defaults to Default (src-tauri/src/settings.rs:19), and in that state drama episodes mostly arrived as h264 540p. After relaunching with ipad, new files included bytevc1 1080p and 720p.
- PaPlay GUI icons are not the cause of the softness, because they are 128px for at most 64pt.

## Tried and ruled out
- "iPad spoof does not help": that check counted files written by the process started before the setting changed, because the app had not been relaunched.

## Watch out
- Some episodes can still be 540p after relaunch; an analysis of the app's preload cache indicates their video info was fetched before the spoof, because it was saved by the earlier session.
- No same-episode A/B test was run yet, so causation is strongly indicated but not proven. Do that before changing the default device model.

## Update 2026-12-11 — PineDrama video is 1080p with deviceModel=ipad and 540p with default; a 3x screen-scale spoof adds nothing

## Decided
- The helper reads paplay-settings.json only in its constructor (src-tauri/helpers/paplay_helper.m:250), so a changed device model applies only after the app is fully quit and relaunched.
- DeviceModel defaults to Default (src-tauri/src/settings.rs:19), and in that state drama episodes mostly arrived as h264 540p. After relaunching with ipad, new files included bytevc1 1080p and 720p.
- PaPlay GUI icons are not the cause of the softness, because they are 128px for at most 64pt.

## Tried and ruled out
- "iPad spoof does not help": that check counted files written by the process started before the setting changed, because the app had not been relaunched.

## Watch out
- Some episodes can still be 540p after relaunch; an analysis of the app's preload cache indicates their video info was fetched before the spoof, because it was saved by the earlier session.
- No same-episode A/B test was run yet, so causation is strongly indicated but not proven. Do that before changing the default device model.

## Update 2026-12-11 — Controlled test: iPad device mode gives 1080p; spoofing a 3x screen scale adds nothing over it

## Decided
- Measured the decoded stream (VideoToolbox hook in a probe dylib), first video per fresh launch of PineDrama: device default 540p (3/3 launches); device iPad 1080p HEVC (8/9, 6/6 consecutive; the one 540p was the first launch after a default-mode session).
- Decision: no high-resolution/scale setting in PaPlay; the fix for blurry video is Device mode = iPad (`PPSpoofDevice`, src-tauri/helpers/paplay_helper.m).

## Tried and ruled out
- Swizzling UIScreen scale/nativeScale/nativeBounds to 3x: with device default 1080p only 4/9, with iPad 7/8, so no gain over iPad alone. The UI is already rendered at 2x and downscaled by 0.77.

## Watch out
- Single runs mislead here: 5/5 early 1080p results with 3x did not reproduce. Compare several launches per setting, including the control.

## Update 2026-12-11 — PineDrama video needs an iPad model to reach 1080p; PaPlay's default device now reports iPad + 3x screen

## Decided
- The helper reads paplay-settings.json only in its constructor (src-tauri/helpers/paplay_helper.m:250), so a changed device model applies only after the app is fully quit and relaunched.
- DeviceModel defaults to Default (src-tauri/src/settings.rs:19), and in that state drama episodes mostly arrived as h264 540p. After relaunching with ipad, new files included bytevc1 1080p and 720p.
- PaPlay GUI icons are not the cause of the softness, because they are 128px for at most 64pt.

## Tried and ruled out
- "iPad spoof does not help": that check counted files written by the process started before the setting changed, because the app had not been relaunched.

## Watch out
- Some episodes can still be 540p after relaunch; an analysis of the app's preload cache indicates their video info was fetched before the spoof, because it was saved by the earlier session.
- No same-episode A/B test was run yet, so causation is strongly indicated but not proven. Do that before changing the default device model.

## Update 2026-12-11 — PineDrama video is 1080p with deviceModel=ipad and 540p with default; a 3x screen-scale spoof adds nothing

## Decided
- The helper reads paplay-settings.json only in its constructor (src-tauri/helpers/paplay_helper.m:250), so a changed device model applies only after the app is fully quit and relaunched.
- DeviceModel defaults to Default (src-tauri/src/settings.rs:19), and in that state drama episodes mostly arrived as h264 540p. After relaunching with ipad, new files included bytevc1 1080p and 720p.
- PaPlay GUI icons are not the cause of the softness, because they are 128px for at most 64pt.

## Tried and ruled out
- "iPad spoof does not help": that check counted files written by the process started before the setting changed, because the app had not been relaunched.

## Watch out
- Some episodes can still be 540p after relaunch; an analysis of the app's preload cache indicates their video info was fetched before the spoof, because it was saved by the earlier session.
- No same-episode A/B test was run yet, so causation is strongly indicated but not proven. Do that before changing the default device model.

## Update 2026-12-11 — Controlled test: iPad device mode gives 1080p; spoofing a 3x screen scale adds nothing over it

## Decided
- Measured the decoded stream (VideoToolbox hook in a probe dylib), first video per fresh launch of PineDrama: device default 540p (3/3 launches); device iPad 1080p HEVC (8/9, 6/6 consecutive; the one 540p was the first launch after a default-mode session).
- Decision: no high-resolution/scale setting in PaPlay; the fix for blurry video is Device mode = iPad (`PPSpoofDevice`, src-tauri/helpers/paplay_helper.m).

## Tried and ruled out
- Swizzling UIScreen scale/nativeScale/nativeBounds to 3x: with device default 1080p only 4/9, with iPad 7/8, so no gain over iPad alone. The UI is already rendered at 2x and downscaled by 0.77.

## Watch out
- Single runs mislead here: 5/5 early 1080p results with 3x did not reproduce. Compare several launches per setting, including the control.

## Update 2026-12-11 — The default device now reports iPad + 3x screen, and the helper is always embedded

## Decided
- Chosen by the user, replacing "no scale setting": device default and iPad report an iPad model and a 3x screen (`PPSpoofScale`, src-tauri/helpers/paplay_helper.m); iPhone keeps the real scale. A missing settings file means these defaults.
- `embed_libraries` (src-tauri/src/install.rs) embeds the helper in every install and `apply_settings` no longer skips all-default settings; apps installed earlier need one settings save.
- Measured on PineDrama: default (iPad + 3x) 1080p HEVC in 6/6 launches, and 1080p with no settings file; window shape and resizing are unchanged by the default.

## Watch out
- Every converted app now gets 3x rendering, which costs more memory and GPU, and there is no UI switch to turn it off (iPhone mode keeps the real scale). Only PineDrama has been tested.
