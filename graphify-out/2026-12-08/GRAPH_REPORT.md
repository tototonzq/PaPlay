# Graph Report - rustcover  (2026-12-08)

## Corpus Check
- 93 files · ~260,213 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 733 nodes · 1852 edges · 46 communities (27 shown, 17 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 14 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d8528b43`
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
- ui/index.tsx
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
- learning-2026-007-bf77-paplay-build-run-tauri-build-command-cli-vs-gui-by.md
- learning-2026-008-32aa-paplay-performance-zero-copy-mach-o-parse-no-doubl.md
- settings.rs
- i18n/index.tsx
- learning-2026-012-53bb-paplayhelper-runtime-facts-on-a-converted-app-wind.md
- AppDetailPage.tsx
- learning-2026-004-8508-rustcover-was-renamed-paplay-cli-paplay-id-com-pap.md
- icons/index.tsx
- learning-2026-009-11c9-paplay-app-icons-ios-icon-pngs-are-cgbi-so-app-ico.md
- InstallPage.tsx
- IpaCard.tsx
- learning-2026-010-a4e0-paplay-right-click-native-webview-menu-is-hidden-i.md
- MachError
- ls-cat-kglearning-grep.md
- learning-2026-011-50e4-re-signing-an-installed-paplay-app-must-use-preser.md
- AppearanceSettingsSection.tsx
- GeneralSettingsSection.tsx
- learning-2026-014-c7cf-blurry-pinedrama-video-with-devicemodel-default-th.md
- learning-2026-013-f0dc-ui-language-english-thai-lives-in-src-i18n-english.md
- learning-2026-015-ee8d-pinedrama-drama-goes-up-to-1080p-hevc-with-devicem.md

## God Nodes (most connected - your core abstractions)
1. `useI18n()` - 41 edges
2. `cn()` - 39 edges
3. `react` - 31 edges
4. `AppInfo` - 24 edges
5. `Args` - 17 edges
6. `real_main()` - 17 edges
7. `MachO` - 17 edges
8. `run()` - 16 edges
9. `install()` - 16 edges
10. `compilerOptions` - 16 edges

## Surprising Connections (you probably didn't know these)
- `macho_kind()` --calls--> `classify()`  [INFERRED]
  src-tauri/src/install.rs → src-tauri/src/macho.rs
- `read_main_from_zip()` --calls--> `classify()`  [INFERRED]
  src-tauri/src/install.rs → src-tauri/src/macho.rs
- `settings_file()` --calls--> `is_safe_bundle_id()`  [INFERRED]
  src-tauri/src/settings.rs → src-tauri/src/install.rs
- `fake_app()` --calls--> `fake_ios()`  [INFERRED]
  src-tauri/src/install.rs → src-tauri/src/macho.rs
- `confirm_delete_with_data()` --references--> `AppInfo`  [EXTRACTED]
  src-tauri/src/cli.rs → src-tauri/src/install.rs

## Import Cycles
- None detected.

## Communities (46 total, 17 thin omitted)

### Community 0 - "apps.ts"
Cohesion: 0.10
Nodes (16): @tauri-apps/plugin-opener, AppAvatar, AppAvatarProps, colorIndex(), sizes, useAppIcon(), AppSettingsDialog(), MAX_SIZE (+8 more)

### Community 1 - "macho.rs"
Cohesion: 0.13
Nodes (33): R, Range, arm64_range(), be32(), be64(), build_version_cmd(), classify(), Cmd (+25 more)

### Community 3 - "package.json"
Cohesion: 0.05
Nodes (44): dependencies, clsx, @radix-ui/react-alert-dialog, @radix-ui/react-tooltip, react, react-dom, sonner, tailwind-merge (+36 more)

### Community 4 - "lib.rs"
Cohesion: 0.13
Nodes (43): AppHandle, AtomicBool, From, Mutex, Send, app_icon(), app_in_dest(), AppConfig (+35 more)

### Community 5 - "PaPlay"
Cohesion: 0.17
Nodes (11): Build, Commands, Desktop app, How it works, PaPlay, PaPlay vs PlayCover, Per-app settings, Project layout (+3 more)

### Community 7 - "install.rs"
Cohesion: 0.10
Nodes (74): Drop, app_icon_png(), AppInfo, apply_settings(), apply_settings_restores_the_executable_when_resigning_fails(), ApplyPlan, BinaryReport, bundle_executable() (+66 more)

### Community 8 - "en/index.ts"
Cohesion: 0.13
Nodes (12): common, en, install, layout, library, settings, common, th (+4 more)

### Community 9 - "tauri.conf.json"
Cohesion: 0.10
Nodes (20): app, security, windows, build, beforeBuildCommand, beforeDevCommand, devUrl, frontendDist (+12 more)

### Community 10 - "ui/index.tsx"
Cohesion: 0.12
Nodes (35): react, sonner, DEVICE_OPTIONS, ORIENTATION_OPTIONS, SegmentedControl(), SegmentedControlProps, SIZE_PRESETS, AlertDialogAction (+27 more)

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

### Community 28 - "settings.rs"
Cohesion: 0.10
Nodes (31): AppSettings, config_base(), config_dir(), current(), current_prefers_saved_then_legacy_helper_then_defaults(), DeviceModel, fake_app(), hidden() (+23 more)

### Community 29 - "i18n/index.tsx"
Cohesion: 0.17
Nodes (14): TerminalIcon(), AboutSettingsSection(), COMMANDS, MessageKey, detectLocale(), format(), I18nContext, I18nContextValue (+6 more)

### Community 30 - "learning-2026-012-53bb-paplayhelper-runtime-facts-on-a-converted-app-wind.md"
Cohesion: 0.20
Nodes (9): Decided, Decided, Decided, Tried and ruled out, Update 2026-12-05 — PaPlayHelper orientation: portrait/landscape reshape the window size (explicit size or the app's opening window), Update 2026-12-08 — PaPlayHelper: explicit size or device iPhone/iPad now locks the window (min=max, fitted to screen); only orientation-only still relaxes limits, Watch out, Watch out (+1 more)

### Community 31 - "AppDetailPage.tsx"
Cohesion: 0.13
Nodes (20): ExternalLinkIcon(), FolderIcon(), PlayIcon(), SettingsIcon(), TrashIcon(), InstallPageProps, AppDetailPage(), AppDetailPageProps (+12 more)

### Community 33 - "icons/index.tsx"
Cohesion: 0.09
Nodes (30): ArrowLeftIcon(), CheckIcon(), ChevronDownIcon(), DownloadIcon(), FileIcon(), FoldersIcon(), IconProps, InfoIcon() (+22 more)

### Community 34 - "learning-2026-009-11c9-paplay-app-icons-ios-icon-pngs-are-cgbi-so-app-ico.md"
Cohesion: 0.33
Nodes (5): Decided, Decided, Update 2026-12-05 — PaPlay app icons: iOS icon PNGs are CgBI, so app_icon re-encodes them with sips and returns a data: URL, Watch out, Watch out

### Community 35 - "InstallPage.tsx"
Cohesion: 0.12
Nodes (32): App(), AppContent(), PackageIcon(), PlusIcon(), SpinnerIcon(), DropZone(), InstallPage(), Phase (+24 more)

### Community 36 - "IpaCard.tsx"
Cohesion: 0.27
Nodes (7): AlertTriangleIcon(), CircleCheckIcon(), XIcon(), FileRow(), IpaCard(), RemoveAppDialog(), shortenPath()

### Community 38 - "MachError"
Cohesion: 0.33
Nodes (5): Display, Error, Formatter, MachError, Result

### Community 41 - "AppearanceSettingsSection.tsx"
Cohesion: 0.18
Nodes (14): MonitorIcon(), MoonIcon(), SunIcon(), AppearanceSettingsSection(), options, Toaster(), loadTheme(), systemPrefersDark() (+6 more)

### Community 42 - "GeneralSettingsSection.tsx"
Cohesion: 0.26
Nodes (10): GeneralSettingsSection(), pickFolder(), getInstallDir(), setInstallDir(), AppSettings, DeviceModel, InstallDirInfo, InstallRequest (+2 more)

### Community 43 - "learning-2026-014-c7cf-blurry-pinedrama-video-with-devicemodel-default-th.md"
Cohesion: 0.29
Nodes (6): Decided, Decided, Tried and ruled out, Update 2026-12-08 — Setting deviceModel=ipad did not yet raise PineDrama drama above 540p; device size choice does not lock the window, Watch out, Watch out

### Community 45 - "learning-2026-015-ee8d-pinedrama-drama-goes-up-to-1080p-hevc-with-devicem.md"
Cohesion: 0.50
Nodes (3): Decided, Tried and ruled out, Watch out

## Knowledge Gaps
- **188 isolated node(s):** `name`, `private`, `version`, `type`, `dev` (+183 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 243 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `AppInfo` connect `install.rs` to `settings.rs`, `cli.rs`, `lib.rs`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Why does `react` connect `ui/index.tsx` to `apps.ts`, `icons/index.tsx`, `InstallPage.tsx`, `package.json`, `IpaCard.tsx`, `AppearanceSettingsSection.tsx`, `GeneralSettingsSection.tsx`, `i18n/index.tsx`, `AppDetailPage.tsx`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **Why does `TempDir` connect `install.rs` to `lib.rs`, `settings.rs`?**
  _High betweenness centrality (0.019) - this node is a cross-community bridge._
- **What connects `name`, `private`, `version` to the rest of the system?**
  _188 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `apps.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09846153846153846 - nodes in this community are weakly interconnected._
- **Should `macho.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.12784313725490196 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.04541062801932367 - nodes in this community are weakly interconnected._