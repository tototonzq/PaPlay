# Graph Report - rustcover  (2026-12-08)

## Corpus Check
- 100 files · ~267,336 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 852 nodes · 2168 edges · 47 communities (28 shown, 18 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 16 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `91f7fcaf`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- apps.ts
- macho.rs
- learning-2026-005-e233-paplay-install-hardening-bundle-id-check-before-da.md
- package.json
- lib.rs
- PaPlay
- paplay
- install.rs
- en/index.ts
- tauri.conf.json
- AppSettingsDialog.tsx
- compilerOptions
- cli.rs
- learning-2026-006-d685-paplay-gui-installpage-kept-mounted-backend-single.md
- knowledge-graph (`kg`)
- compilerOptions
- default.json
- learning-2026-001-ac1d-rustcover-install-pipeline-ipa-to-mac-catalyst-app.md
- learning-2026-002-d52f-rustcover-release-build-version-prints-help-arg-pa.md
- learning-2026-003-b8bd-catalyst-title-bar-opaque-28pt-covers-the-top-of-c.md
- build.rs
- main.rs
- AGENTS.md
- CLAUDE.md
- <PPPrivateTouch>
- learning-2026-007-bf77-paplay-build-run-tauri-build-command-cli-vs-gui-by.md
- learning-2026-008-32aa-paplay-performance-zero-copy-mach-o-parse-no-doubl.md
- settings.rs
- icons/index.tsx
- learning-2026-012-53bb-paplayhelper-runtime-facts-on-a-converted-app-wind.md
- sources.rs
- learning-2026-004-8508-rustcover-was-renamed-paplay-cli-paplay-id-com-pap.md
- useI18n
- learning-2026-009-11c9-paplay-app-icons-ios-icon-pngs-are-cgbi-so-app-ico.md
- SourcesPage.tsx
- learning-2026-010-a4e0-paplay-right-click-native-webview-menu-is-hidden-i.md
- IpaCard.tsx
- ls-cat-kglearning-grep.md
- learning-2026-011-50e4-re-signing-an-installed-paplay-app-must-use-preser.md
- ThemeContext.tsx
- AppDetailPage.tsx
- learning-2026-014-c7cf-blurry-pinedrama-video-with-devicemodel-default-th.md
- learning-2026-013-f0dc-ui-language-english-thai-lives-in-src-i18n-english.md
- learning-2026-015-ee8d-pinedrama-drama-goes-up-to-1080p-hevc-with-devicem.md
- InstallPage.tsx
- learning-2026-016-c7dc-paplay-s-dock-icon-follows-the-app-theme-themeprov.md

## God Nodes (most connected - your core abstractions)
1. `useI18n()` - 44 edges
2. `cn()` - 42 edges
3. `react` - 32 edges
4. `AppInfo` - 26 edges
5. `AppState` - 25 edges
6. `Args` - 17 edges
7. `real_main()` - 17 edges
8. `MachO` - 17 edges
9. `run()` - 16 edges
10. `install()` - 16 edges

## Surprising Connections (you probably didn't know these)
- `validate_window_size()` --calls--> `size()`  [INFERRED]
  src-tauri/src/settings.rs → src-tauri/src/sources.rs
- `macho_kind()` --calls--> `classify()`  [INFERRED]
  src-tauri/src/install.rs → src-tauri/src/macho.rs
- `read_main_from_zip()` --calls--> `classify()`  [INFERRED]
  src-tauri/src/install.rs → src-tauri/src/macho.rs
- `settings_file()` --calls--> `is_safe_bundle_id()`  [INFERRED]
  src-tauri/src/settings.rs → src-tauri/src/install.rs
- `fake_app()` --calls--> `fake_ios()`  [INFERRED]
  src-tauri/src/install.rs → src-tauri/src/macho.rs

## Import Cycles
- None detected.

## Communities (47 total, 18 thin omitted)

### Community 0 - "apps.ts"
Cohesion: 0.08
Nodes (24): @tauri-apps/plugin-opener, AppSettingsDialog(), KeymapEditor(), KeymapEditorProps, KEY_BY_CODE, KEY_LABELS, keyFromCode(), keyLabel() (+16 more)

### Community 1 - "macho.rs"
Cohesion: 0.11
Nodes (38): Display, Error, Formatter, R, Range, arm64_range(), be32(), be64() (+30 more)

### Community 3 - "package.json"
Cohesion: 0.05
Nodes (42): dependencies, clsx, @radix-ui/react-alert-dialog, @radix-ui/react-tooltip, react, react-dom, sonner, tailwind-merge (+34 more)

### Community 4 - "lib.rs"
Cohesion: 0.11
Nodes (57): AppHandle, Arc, Catalog, From, HashMap, Mutex, MutexGuard, SourceApp (+49 more)

### Community 5 - "PaPlay"
Cohesion: 0.17
Nodes (11): Build, Commands, Desktop app, How it works, PaPlay, PaPlay vs PlayCover, Per-app settings, Project layout (+3 more)

### Community 7 - "install.rs"
Cohesion: 0.10
Nodes (76): Drop, app_icon_png(), AppInfo, apply_settings(), apply_settings_restores_the_executable_when_resigning_fails(), ApplyPlan, BinaryReport, bundle_executable() (+68 more)

### Community 8 - "en/index.ts"
Cohesion: 0.11
Nodes (14): common, en, install, layout, library, settings, sources, common (+6 more)

### Community 9 - "tauri.conf.json"
Cohesion: 0.10
Nodes (20): app, security, windows, build, beforeBuildCommand, beforeDevCommand, devUrl, frontendDist (+12 more)

### Community 10 - "AppSettingsDialog.tsx"
Cohesion: 0.11
Nodes (37): react, react-dom, PlusIcon(), DEVICE_OPTIONS, KEYMAP_ERRORS, ORIENTATION_OPTIONS, SegmentedControl(), SegmentedControlProps (+29 more)

### Community 11 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+10 more)

### Community 12 - "cli.rs"
Cohesion: 0.15
Nodes (31): DeviceModel, Orientation, Args, cmd_info(), cmd_install(), cmd_list(), cmd_patch(), cmd_remove() (+23 more)

### Community 14 - "knowledge-graph (`kg`)"
Cohesion: 0.22
Nodes (8): After changing code, Before answering — check what is already known, Code map (`kg code`, when tree-sitter is installed), During the conversation — save what proved correct, knowledge-graph (`kg`), Quality — you verify, approve and rate notes yourself, Rules, Skills — the steps that worked for a job, kept only on the user's yes

### Community 15 - "compilerOptions"
Cohesion: 0.25
Nodes (7): compilerOptions, allowSyntheticDefaultImports, composite, module, moduleResolution, skipLibCheck, include

### Community 16 - "default.json"
Cohesion: 0.33
Nodes (5): description, identifier, permissions, $schema, windows

### Community 24 - "<PPPrivateTouch>"
Cohesion: 0.08
Nodes (23): <PPPrivateApplication>, -_touchesEvent, <PPPrivateEvent>, -_addTouchforDelayedDelivery, -_clearTouches, -_setHIDEvent, <PPPrivateHitTest>, -_hitTestWithContext (+15 more)

### Community 28 - "settings.rs"
Cohesion: 0.10
Nodes (32): AppSettings, config_base(), config_dir(), current(), current_prefers_saved_then_legacy_helper_then_defaults(), DeviceModel, fake_app(), hidden() (+24 more)

### Community 29 - "icons/index.tsx"
Cohesion: 0.09
Nodes (29): ArrowLeftIcon(), DownloadIcon(), IconProps, InfoIcon(), LayoutGridIcon(), MonitorIcon(), MoonIcon(), SearchIcon() (+21 more)

### Community 30 - "learning-2026-012-53bb-paplayhelper-runtime-facts-on-a-converted-app-wind.md"
Cohesion: 0.20
Nodes (9): Decided, Decided, Decided, Tried and ruled out, Update 2026-12-05 — PaPlayHelper orientation: portrait/landscape reshape the window size (explicit size or the app's opening window), Update 2026-12-08 — PaPlayHelper: explicit size or device iPhone/iPad now locks the window (min=max, fitted to screen); only orientation-only still relaxes limits, Watch out, Watch out (+1 more)

### Community 31 - "sources.rs"
Cohesion: 0.15
Nodes (37): add(), altstore_app(), Catalog, clean_downloads(), curl_args(), curl_is_https_only_and_the_url_cannot_be_an_option(), download(), fetch() (+29 more)

### Community 33 - "useI18n"
Cohesion: 0.13
Nodes (28): App(), AppContent(), ChevronDownIcon(), Footer, FooterProps, Sidebar, SidebarProps, AppDetailPage() (+20 more)

### Community 34 - "learning-2026-009-11c9-paplay-app-icons-ios-icon-pngs-are-cgbi-so-app-ico.md"
Cohesion: 0.33
Nodes (5): Decided, Decided, Update 2026-12-05 — PaPlay app icons: iOS icon PNGs are CgBI, so app_icon re-encodes them with sips and returns a data: URL, Watch out, Watch out

### Community 36 - "SourcesPage.tsx"
Cohesion: 0.13
Nodes (11): GlobeIcon(), Listing, megabytes(), SourcesPage(), SourcesPageProps, AppsProvider(), errorText(), useErrorText() (+3 more)

### Community 38 - "IpaCard.tsx"
Cohesion: 0.18
Nodes (12): CircleCheckIcon(), XIcon(), FileRow(), IpaCard(), AppAvatar, AppAvatarProps, colorIndex(), sizes (+4 more)

### Community 41 - "ThemeContext.tsx"
Cohesion: 0.22
Nodes (11): sonner, AppearanceSettingsSection(), Toaster(), loadTheme(), systemPrefersDark(), ThemeContext, ThemeContextValue, ThemeMode (+3 more)

### Community 42 - "AppDetailPage.tsx"
Cohesion: 0.09
Nodes (31): ExternalLinkIcon(), FolderIcon(), FoldersIcon(), PlayIcon(), SettingsIcon(), TrashIcon(), InstallPageProps, AppDetailPageProps (+23 more)

### Community 43 - "learning-2026-014-c7cf-blurry-pinedrama-video-with-devicemodel-default-th.md"
Cohesion: 0.29
Nodes (6): Decided, Decided, Tried and ruled out, Update 2026-12-08 — Setting deviceModel=ipad did not yet raise PineDrama drama above 540p; device size choice does not lock the window, Watch out, Watch out

### Community 45 - "learning-2026-015-ee8d-pinedrama-drama-goes-up-to-1080p-hevc-with-devicem.md"
Cohesion: 0.50
Nodes (3): Decided, Tried and ruled out, Watch out

### Community 47 - "InstallPage.tsx"
Cohesion: 0.14
Nodes (20): @tauri-apps/plugin-dialog, AlertTriangleIcon(), CheckIcon(), FileIcon(), PackageIcon(), SpinnerIcon(), DropZone(), InstallPage() (+12 more)

## Knowledge Gaps
- **211 isolated node(s):** `name`, `private`, `version`, `type`, `dev` (+206 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 277 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **18 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `AppInfo` connect `install.rs` to `settings.rs`, `cli.rs`, `lib.rs`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Why does `react` connect `AppSettingsDialog.tsx` to `useI18n`, `package.json`, `SourcesPage.tsx`, `IpaCard.tsx`, `ThemeContext.tsx`, `AppDetailPage.tsx`, `InstallPage.tsx`, `icons/index.tsx`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Why does `TempDir` connect `install.rs` to `settings.rs`, `sources.rs`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **What connects `name`, `private`, `version` to the rest of the system?**
  _211 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `apps.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0766488413547237 - nodes in this community are weakly interconnected._
- **Should `macho.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.10588972431077694 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.04756871035940803 - nodes in this community are weakly interconnected._