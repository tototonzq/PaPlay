# Graph Report - rustcover  (2026-12-05)

## Corpus Check
- 76 files · ~34,672 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 655 nodes · 1674 edges · 41 communities (23 shown, 16 thin omitted)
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
- MachError
- apps.ts
- learning-2026-004-8508-rustcover-was-renamed-paplay-cli-paplay-id-com-pap.md
- icons/index.tsx
- learning-2026-009-11c9-paplay-app-icons-ios-icon-pngs-are-cgbi-so-app-ico.md
- AppDetailPage.tsx
- App.tsx
- learning-2026-010-a4e0-paplay-right-click-native-webview-menu-is-hidden-i.md
- SidebarSection.tsx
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
- `AppDetailPageProps` --references--> `InstalledApp`  [EXTRACTED]
  src/components/library/AppDetailPage.tsx → src/types/app.ts

## Import Cycles
- None detected.

## Communities (41 total, 16 thin omitted)

### Community 0 - "InstallPage.tsx"
Cohesion: 0.12
Nodes (23): AlertTriangleIcon(), CheckIcon(), CircleCheckIcon(), PackageIcon(), SpinnerIcon(), XIcon(), DropZone(), FileRow() (+15 more)

### Community 1 - "macho.rs"
Cohesion: 0.13
Nodes (33): R, Range, arm64_range(), be32(), be64(), build_version_cmd(), classify(), Cmd (+25 more)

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
Cohesion: 0.18
Nodes (13): MonitorIcon(), MoonIcon(), SunIcon(), AppearanceSettingsSection(), options, Toaster(), loadTheme(), systemPrefersDark() (+5 more)

### Community 9 - "tauri.conf.json"
Cohesion: 0.10
Nodes (20): app, security, windows, build, beforeBuildCommand, beforeDevCommand, devUrl, frontendDist (+12 more)

### Community 10 - "ui/index.tsx"
Cohesion: 0.13
Nodes (31): react, DEVICE_OPTIONS, SIZE_PRESETS, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter() (+23 more)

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
Cohesion: 0.13
Nodes (21): sonner, FoldersIcon(), InstallPageProps, AppSettingsDialogProps, RemoveAppDialogProps, GeneralSettingsSection(), AppsActions, AppsActionsContext (+13 more)

### Community 30 - "MachError"
Cohesion: 0.33
Nodes (5): Display, Error, Formatter, MachError, Result

### Community 31 - "apps.ts"
Cohesion: 0.13
Nodes (9): @tauri-apps/plugin-opener, AppSettingsDialog(), MAX_SIZE, MIN_SIZE, parseSize(), validateSize(), getAppSettings(), iconCache (+1 more)

### Community 33 - "icons/index.tsx"
Cohesion: 0.10
Nodes (25): ArrowLeftIcon(), DownloadIcon(), FileIcon(), FolderIcon(), IconProps, InfoIcon(), LayoutGridIcon(), SearchIcon() (+17 more)

### Community 34 - "learning-2026-009-11c9-paplay-app-icons-ios-icon-pngs-are-cgbi-so-app-ico.md"
Cohesion: 0.33
Nodes (5): Decided, Decided, Update 2026-12-05 — PaPlay app icons: iOS icon PNGs are CgBI, so app_icon re-encodes them with sips and returns a data: URL, Watch out, Watch out

### Community 35 - "AppDetailPage.tsx"
Cohesion: 0.23
Nodes (9): ExternalLinkIcon(), AppAvatar, AppAvatarProps, colorIndex(), sizes, useAppIcon(), AppDetailPageProps, DetailRowProps (+1 more)

### Community 36 - "App.tsx"
Cohesion: 0.17
Nodes (19): App(), AppContent(), PlayIcon(), PlusIcon(), TrashIcon(), Sidebar, SidebarProps, AppDetailPage() (+11 more)

### Community 38 - "SidebarSection.tsx"
Cohesion: 0.25
Nodes (8): ChevronDownIcon(), loadCollapsedSections(), SidebarRow, SidebarRowProps, SidebarSectionHeader(), SidebarSectionHeaderProps, SidebarSectionId, useCollapsedSection()

## Knowledge Gaps
- **162 isolated node(s):** `name`, `private`, `version`, `type`, `dev` (+157 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 212 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `AppInfo` connect `install.rs` to `settings.rs`, `cli.rs`, `lib.rs`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **Why does `react` connect `ui/index.tsx` to `InstallPage.tsx`, `icons/index.tsx`, `package.json`, `App.tsx`, `AppDetailPage.tsx`, `SidebarSection.tsx`, `AppearanceSettingsSection.tsx`, `GeneralSettingsSection.tsx`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **Why does `installed_app_at()` connect `lib.rs` to `install.rs`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **What connects `name`, `private`, `version` to the rest of the system?**
  _162 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `InstallPage.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.12043010752688173 - nodes in this community are weakly interconnected._
- **Should `macho.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.12784313725490196 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.04541062801932367 - nodes in this community are weakly interconnected._