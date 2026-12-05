---
name: ls-cat-kglearning-grep
description: UI เล็กมากเกิดจากอะไร
keys: []
files: []
author: txnq
version: 1
job: f29901dd5d6b
created: 2026-12-05
updated: 2026-12-05
---
## When
UI เล็กมากเกิดจากอะไร

## Steps
These commands ran in this order and worked; start from them and adapt when the code has changed.

```bash
ls && cat src-tauri/tauri.conf.json && ls src src/* | head -80 && grep -rniE "zoom|font-size|rem|scale|devicePixel|viewport" index.html src --include=*.css --include=*.html --include=*.tsx --include=*.ts -l
cd .kg/learning && cat learning-2026-001*.md learning-2026-003*.md; cd ../..; grep -rniE "catalyst|scale|UIDeviceFamily|LSMinimumSystemVersion|optimize|ipad|iphone" src-tauri/src README.md
grep -rniE "0\.77|scale|window|size|UIRequiresFullScreen|UILaunch" src-tauri/src/install.rs | head -30; ls src-tauri src-tauri/helper* 2>/dev/null
cat src-tauri/helpers/hide_titlebar.m | head -60; grep -n "UIDeviceFamily\|Info.plist\|plist_set" src-tauri/src/install.rs
```
