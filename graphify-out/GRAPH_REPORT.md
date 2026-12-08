# Graph Report - rustcover  (2026-12-08)

## Corpus Check
- 94 files · ~260,389 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 736 nodes · 1854 edges · 53 communities (33 shown, 18 thin omitted)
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
- AppsContext.tsx
- learning-2026-004-8508-rustcover-was-renamed-paplay-cli-paplay-id-com-pap.md
- icons/index.tsx
- learning-2026-009-11c9-paplay-app-icons-ios-icon-pngs-are-cgbi-so-app-ico.md
- App.tsx
- useI18n
- learning-2026-010-a4e0-paplay-right-click-native-webview-menu-is-hidden-i.md
- MachError
- ls-cat-kglearning-grep.md
- learning-2026-011-50e4-re-signing-an-installed-paplay-app-must-use-preser.md
- AppearanceSettingsSection.tsx
- GeneralSettingsSection.tsx
- learning-2026-014-c7cf-blurry-pinedrama-video-with-devicemodel-default-th.md
- learning-2026-013-f0dc-ui-language-english-thai-lives-in-src-i18n-english.md
- learning-2026-015-ee8d-pinedrama-drama-goes-up-to-1080p-hevc-with-devicem.md
- AppSettingsDialog.tsx
- InstallPage.tsx
- AppDetailPage.tsx
- RemoveAppDialog.tsx
- SidebarSection.tsx
- Button.tsx
- learning-2026-016-c7dc-paplay-s-dock-icon-follows-the-app-theme-themeprov.md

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
- `AppSettingsDialogProps` --references--> `InstalledApp`  [EXTRACTED]
  src/components/library/AppSettingsDialog.tsx → src/types/app.ts

## Import Cycles
- None detected.

## Communities (53 total, 18 thin omitted)

### Community 0 - "apps.ts"
Cohesion: 0.13
Nodes (10): @tauri-apps/plugin-opener, AppAvatar, AppAvatarProps, colorIndex(), sizes, useAppIcon(), getAppIcon(), iconCache (+2 more)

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
Cohesion: 0.17
Nodes (17): SegmentedControl(), ContextMenu(), ContextMenuEntry, ContextMenuProps, IconButtonProps, iconButtonSizes, iconButtonVariants, Input (+9 more)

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
Cohesion: 0.18
Nodes (13): TerminalIcon(), AboutSettingsSection(), COMMANDS, MessageKey, detectLocale(), format(), I18nContext, I18nContextValue (+5 more)

### Community 30 - "learning-2026-012-53bb-paplayhelper-runtime-facts-on-a-converted-app-wind.md"
Cohesion: 0.20
Nodes (9): Decided, Decided, Decided, Tried and ruled out, Update 2026-12-05 — PaPlayHelper orientation: portrait/landscape reshape the window size (explicit size or the app's opening window), Update 2026-12-08 — PaPlayHelper: explicit size or device iPhone/iPad now locks the window (min=max, fitted to screen); only orientation-only still relaxes limits, Watch out, Watch out (+1 more)

### Community 31 - "AppsContext.tsx"
Cohesion: 0.32
Nodes (7): InstallPageProps, AppDetailPageProps, AppsActions, AppsActionsContext, AppsData, AppsDataContext, InstalledApp

### Community 33 - "icons/index.tsx"
Cohesion: 0.13
Nodes (22): ArrowLeftIcon(), CheckIcon(), DownloadIcon(), IconProps, InfoIcon(), LayoutGridIcon(), PlusIcon(), SearchIcon() (+14 more)

### Community 34 - "learning-2026-009-11c9-paplay-app-icons-ios-icon-pngs-are-cgbi-so-app-ico.md"
Cohesion: 0.33
Nodes (5): Decided, Decided, Update 2026-12-05 — PaPlay app icons: iOS icon PNGs are CgBI, so app_icon re-encodes them with sips and returns a data: URL, Watch out, Watch out

### Community 35 - "App.tsx"
Cohesion: 0.15
Nodes (20): App(), AppContent(), PlayIcon(), TrashIcon(), PageTitle(), Sidebar, SidebarProps, AppDetailPage() (+12 more)

### Community 36 - "useI18n"
Cohesion: 0.22
Nodes (11): AlertTriangleIcon(), CircleCheckIcon(), FileRow(), InstallProgress(), IpaCard(), RemoveAppDialog(), AppsProvider(), useI18n() (+3 more)

### Community 38 - "MachError"
Cohesion: 0.33
Nodes (5): Display, Error, Formatter, MachError, Result

### Community 41 - "AppearanceSettingsSection.tsx"
Cohesion: 0.18
Nodes (14): MonitorIcon(), MoonIcon(), SunIcon(), AppearanceSettingsSection(), options, Toaster(), loadTheme(), systemPrefersDark() (+6 more)

### Community 42 - "GeneralSettingsSection.tsx"
Cohesion: 0.26
Nodes (10): sonner, FolderIcon(), FoldersIcon(), GeneralSettingsSection(), LOCALES, pickFolder(), getInstallDir(), setInstallDir() (+2 more)

### Community 43 - "learning-2026-014-c7cf-blurry-pinedrama-video-with-devicemodel-default-th.md"
Cohesion: 0.29
Nodes (6): Decided, Decided, Tried and ruled out, Update 2026-12-08 — Setting deviceModel=ipad did not yet raise PineDrama drama above 540p; device size choice does not lock the window, Watch out, Watch out

### Community 45 - "learning-2026-015-ee8d-pinedrama-drama-goes-up-to-1080p-hevc-with-devicem.md"
Cohesion: 0.50
Nodes (3): Decided, Tried and ruled out, Watch out

### Community 46 - "AppSettingsDialog.tsx"
Cohesion: 0.18
Nodes (15): AppSettingsDialog(), AppSettingsDialogProps, DEVICE_OPTIONS, ORIENTATION_OPTIONS, SegmentedControlProps, SIZE_PRESETS, MAX_SIZE, MIN_SIZE (+7 more)

### Community 47 - "InstallPage.tsx"
Cohesion: 0.27
Nodes (11): FileIcon(), PackageIcon(), SpinnerIcon(), DropZone(), InstallPage(), Phase, Button, baseName() (+3 more)

### Community 48 - "AppDetailPage.tsx"
Cohesion: 0.24
Nodes (8): react, ExternalLinkIcon(), STEP_LABELS, Page(), PageTitleProps, Section(), SectionProps, DetailRowProps

### Community 49 - "RemoveAppDialog.tsx"
Cohesion: 0.29
Nodes (9): RemoveAppDialogProps, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter(), AlertDialogHeader(), AlertDialogOverlay (+1 more)

### Community 50 - "SidebarSection.tsx"
Cohesion: 0.25
Nodes (8): ChevronDownIcon(), loadCollapsedSections(), SidebarRow, SidebarRowProps, SidebarSectionHeader(), SidebarSectionHeaderProps, SidebarSectionId, useCollapsedSection()

### Community 51 - "Button.tsx"
Cohesion: 0.50
Nodes (3): ButtonProps, buttonSizes, buttonVariants

## Knowledge Gaps
- **190 isolated node(s):** `name`, `private`, `version`, `type`, `dev` (+185 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 245 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **18 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `AppInfo` connect `install.rs` to `settings.rs`, `cli.rs`, `lib.rs`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Why does `react` connect `AppDetailPage.tsx` to `apps.ts`, `icons/index.tsx`, `App.tsx`, `package.json`, `useI18n`, `AppearanceSettingsSection.tsx`, `GeneralSettingsSection.tsx`, `ui/index.tsx`, `AppSettingsDialog.tsx`, `InstallPage.tsx`, `RemoveAppDialog.tsx`, `SidebarSection.tsx`, `Button.tsx`, `i18n/index.tsx`, `AppsContext.tsx`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Why does `TempDir` connect `install.rs` to `lib.rs`, `settings.rs`?**
  _High betweenness centrality (0.019) - this node is a cross-community bridge._
- **What connects `name`, `private`, `version` to the rest of the system?**
  _190 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `apps.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1286549707602339 - nodes in this community are weakly interconnected._
- **Should `macho.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.12784313725490196 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.04541062801932367 - nodes in this community are weakly interconnected._