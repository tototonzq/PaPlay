# Graph Report - rustcover  (2026-12-05)

## Corpus Check
- 77 files · ~34,998 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 659 nodes · 1677 edges · 40 communities (22 shown, 16 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 13 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `8e26e32e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- InstallPage.tsx
- macho.rs
- learning-2026-005-e233-paplay-install-hardening-bundle-id-check-before-da.md
- package.json
- lib.rs
- PaPlay
- paplay
- install.rs
- AppearanceSettingsSection.tsx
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
- GeneralSettingsSection.tsx
- learning-2026-012-53bb-paplayhelper-runtime-facts-on-a-converted-app-wind.md
- AppSettingsDialog.tsx
- learning-2026-004-8508-rustcover-was-renamed-paplay-cli-paplay-id-com-pap.md
- icons/index.tsx
- learning-2026-009-11c9-paplay-app-icons-ios-icon-pngs-are-cgbi-so-app-ico.md
- IpaCard.tsx
- AppDetailPage.tsx
- learning-2026-010-a4e0-paplay-right-click-native-webview-menu-is-hidden-i.md
- ls-cat-kglearning-grep.md
- learning-2026-011-50e4-re-signing-an-installed-paplay-app-must-use-preser.md

## God Nodes (most connected - your core abstractions)
1. `cn()` - 37 edges
2. `react` - 29 edges
3. `AppInfo` - 24 edges
4. `Args` - 17 edges
5. `real_main()` - 17 edges
6. `MachO` - 17 edges
7. `run()` - 16 edges
8. `install()` - 16 edges
9. `compilerOptions` - 16 edges
10. `s()` - 15 edges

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

## Communities (40 total, 16 thin omitted)

### Community 0 - "InstallPage.tsx"
Cohesion: 0.14
Nodes (22): react, App(), AppContent(), PackageIcon(), DropZone(), InstallPage(), Phase, Page() (+14 more)

### Community 1 - "macho.rs"
Cohesion: 0.11
Nodes (38): Display, Error, Formatter, R, Range, arm64_range(), be32(), be64() (+30 more)

### Community 3 - "package.json"
Cohesion: 0.05
Nodes (44): dependencies, clsx, @radix-ui/react-alert-dialog, @radix-ui/react-tooltip, react, react-dom, sonner, tailwind-merge (+36 more)

### Community 4 - "lib.rs"
Cohesion: 0.13
Nodes (42): AppHandle, AtomicBool, From, Mutex, Send, app_icon(), app_in_dest(), AppConfig (+34 more)

### Community 5 - "PaPlay"
Cohesion: 0.17
Nodes (11): Build, Commands, Desktop app, How it works, PaPlay, PaPlay vs PlayCover, Per-app settings, Project layout (+3 more)

### Community 7 - "install.rs"
Cohesion: 0.10
Nodes (74): Drop, app_icon_png(), AppInfo, apply_settings(), apply_settings_restores_the_executable_when_resigning_fails(), ApplyPlan, BinaryReport, bundle_executable() (+66 more)

### Community 8 - "AppearanceSettingsSection.tsx"
Cohesion: 0.17
Nodes (14): sonner, MonitorIcon(), MoonIcon(), SunIcon(), AppearanceSettingsSection(), options, Toaster(), loadTheme() (+6 more)

### Community 9 - "tauri.conf.json"
Cohesion: 0.10
Nodes (20): app, security, windows, build, beforeBuildCommand, beforeDevCommand, devUrl, frontendDist (+12 more)

### Community 10 - "ui/index.tsx"
Cohesion: 0.13
Nodes (28): AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter(), AlertDialogHeader(), AlertDialogOverlay, AlertDialogTitle (+20 more)

### Community 11 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+10 more)

### Community 12 - "cli.rs"
Cohesion: 0.16
Nodes (30): DeviceModel, Args, cmd_info(), cmd_install(), cmd_list(), cmd_patch(), cmd_remove(), cmd_run() (+22 more)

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
Cohesion: 0.12
Nodes (30): AppSettings, config_base(), config_dir(), current(), current_prefers_saved_then_legacy_helper_then_defaults(), DeviceModel, fake_app(), hidden() (+22 more)

### Community 29 - "GeneralSettingsSection.tsx"
Cohesion: 0.26
Nodes (10): FoldersIcon(), TerminalIcon(), AboutSettingsSection(), COMMANDS, GeneralSettingsSection(), pickFolder(), getAppVersion(), getInstallDir() (+2 more)

### Community 30 - "learning-2026-012-53bb-paplayhelper-runtime-facts-on-a-converted-app-wind.md"
Cohesion: 0.50
Nodes (3): Decided, Tried and ruled out, Watch out

### Community 31 - "AppSettingsDialog.tsx"
Cohesion: 0.09
Nodes (26): @tauri-apps/plugin-opener, InstallPageProps, AppDetailPageProps, AppSettingsDialog(), AppSettingsDialogProps, DEVICE_OPTIONS, SIZE_PRESETS, RemoveAppDialogProps (+18 more)

### Community 33 - "icons/index.tsx"
Cohesion: 0.08
Nodes (36): AlertTriangleIcon(), ArrowLeftIcon(), CheckIcon(), ChevronDownIcon(), DownloadIcon(), FileIcon(), FolderIcon(), IconProps (+28 more)

### Community 34 - "learning-2026-009-11c9-paplay-app-icons-ios-icon-pngs-are-cgbi-so-app-ico.md"
Cohesion: 0.33
Nodes (5): Decided, Decided, Update 2026-12-05 — PaPlay app icons: iOS icon PNGs are CgBI, so app_icon re-encodes them with sips and returns a data: URL, Watch out, Watch out

### Community 35 - "IpaCard.tsx"
Cohesion: 0.25
Nodes (8): CircleCheckIcon(), IpaCard(), AppAvatar, AppAvatarProps, colorIndex(), sizes, useAppIcon(), getAppIcon()

### Community 36 - "AppDetailPage.tsx"
Cohesion: 0.19
Nodes (14): ExternalLinkIcon(), PlayIcon(), TrashIcon(), FileRow(), AppDetailPage(), DetailRowProps, AppCard, RemoveAppDialog() (+6 more)

## Knowledge Gaps
- **165 isolated node(s):** `name`, `private`, `version`, `type`, `dev` (+160 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 215 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `AppInfo` connect `install.rs` to `settings.rs`, `cli.rs`, `lib.rs`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **Why does `react` connect `InstallPage.tsx` to `icons/index.tsx`, `package.json`, `AppDetailPage.tsx`, `IpaCard.tsx`, `AppearanceSettingsSection.tsx`, `ui/index.tsx`, `GeneralSettingsSection.tsx`, `AppSettingsDialog.tsx`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Why does `installed_app_at()` connect `lib.rs` to `install.rs`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **What connects `name`, `private`, `version` to the rest of the system?**
  _165 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `InstallPage.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.14408602150537633 - nodes in this community are weakly interconnected._
- **Should `macho.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.10588972431077694 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.04541062801932367 - nodes in this community are weakly interconnected._