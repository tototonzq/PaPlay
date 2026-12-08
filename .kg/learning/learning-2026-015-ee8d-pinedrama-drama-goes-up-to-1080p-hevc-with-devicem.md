---
id: learning-2026-015-ee8d
type: learning
title: "PineDrama drama goes up to 1080p HEVC with deviceModel=ipad, but only after a full app relaunch; old preloaded episodes can stay 540p"
status: approved
tags: [video, helper, settings]
keys: [ภาพไม่ชัด, video blurry, 540p stream, iPad spoof relaunch, settings not applied until relaunch]
files: ["src-tauri/helpers/paplay_helper.m:250", "src-tauri/src/settings.rs:19"]
verified: ["code:src-tauri/helpers/paplay_helper.m:250", "code:src-tauri/src/settings.rs:19", "query:runningboardd log showed the pre-change process ended 10:07:04 and the next launch was 10:18:11 on 2026-12-08", "query:drama cache files after that relaunch were 4 bytevc1_1080p and 2 bytevc1_720p and 2 h264_540p"]
verifiedAt: 2026-12-08
supersedes: [learning-2026-014-c7cf]
author: txnq
costTokens: 36472
costMinutes: 2
commit: 7ba35e7b1274
created: 2026-12-08
updated: 2026-12-08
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
