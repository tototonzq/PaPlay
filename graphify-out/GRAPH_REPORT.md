# Graph Report - rustcover  (2026-12-05)

## Corpus Check
- 68 files · ~26,123 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 544 nodes · 1331 edges · 37 communities (22 shown, 13 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 11 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c1b91308`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- AboutSettingsSection.tsx
- macho.rs
- learning-2026-005-e233-paplay-install-hardening-bundle-id-check-before-da.md
- package.json
- lib.rs
- PaPlay
- paplay
- install.rs
- AppDetailPage.tsx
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
- AppearanceSettingsSection.tsx
- icons/index.tsx
- MachError
- GeneralSettingsSection.tsx
- learning-2026-004-8508-rustcover-was-renamed-paplay-cli-paplay-id-com-pap.md
- InstallPage.tsx
- learning-2026-009-11c9-paplay-app-icons-ios-icon-pngs-are-cgbi-so-app-ico.md
- App.tsx
- apps.ts

## God Nodes (most connected - your core abstractions)
1. `cn()` - 33 edges
2. `react` - 26 edges
3. `MachO` - 17 edges
4. `real_main()` - 16 edges
5. `AppInfo` - 16 edges
6. `install()` - 16 edges
7. `compilerOptions` - 16 edges
8. `Args` - 15 edges
9. `run()` - 14 edges
10. `s()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `macho_kind()` --calls--> `classify()`  [INFERRED]
  src-tauri/src/install.rs → src-tauri/src/macho.rs
- `read_main_from_zip()` --calls--> `classify()`  [INFERRED]
  src-tauri/src/install.rs → src-tauri/src/macho.rs
- `confirm_delete_with_data()` --references--> `AppInfo`  [EXTRACTED]
  src-tauri/src/cli.rs → src-tauri/src/install.rs
- `macho_kind()` --references--> `Kind`  [EXTRACTED]
  src-tauri/src/install.rs → src-tauri/src/macho.rs
- `installed_app_at()` --references--> `AppInfo`  [EXTRACTED]
  src-tauri/src/lib.rs → src-tauri/src/install.rs

## Import Cycles
- None detected.

## Communities (37 total, 13 thin omitted)

### Community 0 - "AboutSettingsSection.tsx"
Cohesion: 0.50
Nodes (4): TerminalIcon(), AboutSettingsSection(), COMMANDS, getAppVersion()

### Community 1 - "macho.rs"
Cohesion: 0.13
Nodes (33): R, Range, arm64_range(), be32(), be64(), build_version_cmd(), classify(), Cmd (+25 more)

### Community 3 - "package.json"
Cohesion: 0.05
Nodes (43): dependencies, clsx, @radix-ui/react-alert-dialog, @radix-ui/react-tooltip, react, react-dom, sonner, tailwind-merge (+35 more)

### Community 4 - "lib.rs"
Cohesion: 0.13
Nodes (39): AppHandle, AtomicBool, FnOnce, From, Mutex, Send, app_icon(), app_in_dest() (+31 more)

### Community 5 - "PaPlay"
Cohesion: 0.18
Nodes (10): Build, Commands, Desktop app, How it works, PaPlay, PaPlay vs PlayCover, Project layout, Requirements (+2 more)

### Community 7 - "install.rs"
Cohesion: 0.13
Nodes (58): Drop, FnMut, app_icon_png(), AppInfo, BinaryReport, bundle_executable(), check(), check_main_executable() (+50 more)

### Community 8 - "AppDetailPage.tsx"
Cohesion: 0.15
Nodes (15): react, ExternalLinkIcon(), PlayIcon(), TrashIcon(), Page(), PageTitle(), PageTitleProps, SectionProps (+7 more)

### Community 9 - "tauri.conf.json"
Cohesion: 0.10
Nodes (20): app, security, windows, build, beforeBuildCommand, beforeDevCommand, devUrl, frontendDist (+12 more)

### Community 10 - "ui/index.tsx"
Cohesion: 0.10
Nodes (33): @radix-ui/react-tooltip, ChevronDownIcon(), loadCollapsedSections(), SidebarRow, SidebarRowProps, SidebarSectionHeader(), SidebarSectionHeaderProps, SidebarSectionId (+25 more)

### Community 11 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+10 more)

### Community 12 - "cli.rs"
Cohesion: 0.28
Nodes (19): Args, cmd_info(), cmd_install(), cmd_list(), cmd_patch(), cmd_remove(), cmd_run(), confirm_delete_with_data() (+11 more)

### Community 14 - "knowledge-graph (`kg`)"
Cohesion: 0.22
Nodes (8): After changing code, Before answering — check what is already known, Code map (`kg code`, when tree-sitter is installed), During the conversation — save what proved correct, knowledge-graph (`kg`), Quality — you verify, approve and rate notes yourself, Rules, Skills — the steps that worked for a job, kept only on the user's yes

### Community 15 - "compilerOptions"
Cohesion: 0.25
Nodes (7): compilerOptions, allowSyntheticDefaultImports, composite, module, moduleResolution, skipLibCheck, include

### Community 16 - "default.json"
Cohesion: 0.33
Nodes (5): description, identifier, permissions, $schema, windows

### Community 28 - "AppearanceSettingsSection.tsx"
Cohesion: 0.18
Nodes (13): MonitorIcon(), MoonIcon(), SunIcon(), AppearanceSettingsSection(), options, Toaster(), loadTheme(), systemPrefersDark() (+5 more)

### Community 29 - "icons/index.tsx"
Cohesion: 0.14
Nodes (21): ArrowLeftIcon(), DownloadIcon(), FolderIcon(), IconProps, InfoIcon(), LayoutGridIcon(), PlusIcon(), SearchIcon() (+13 more)

### Community 30 - "MachError"
Cohesion: 0.33
Nodes (5): Display, Error, Formatter, MachError, Result

### Community 31 - "GeneralSettingsSection.tsx"
Cohesion: 0.17
Nodes (17): sonner, FoldersIcon(), InstallPageProps, AppDetailPageProps, RemoveAppDialogProps, GeneralSettingsSection(), AppsActions, AppsActionsContext (+9 more)

### Community 33 - "InstallPage.tsx"
Cohesion: 0.14
Nodes (18): AlertTriangleIcon(), CheckIcon(), CircleCheckIcon(), FileIcon(), PackageIcon(), SpinnerIcon(), DropZone(), FileRow() (+10 more)

### Community 34 - "learning-2026-009-11c9-paplay-app-icons-ios-icon-pngs-are-cgbi-so-app-ico.md"
Cohesion: 0.33
Nodes (5): Decided, Decided, Update 2026-12-05 — PaPlay app icons: iOS icon PNGs are CgBI, so app_icon re-encodes them with sips and returns a data: URL, Watch out, Watch out

### Community 35 - "App.tsx"
Cohesion: 0.29
Nodes (10): App(), AppContent(), InstallPage(), Sidebar, LibraryPage(), useApps(), isIpa(), pickEntitlements() (+2 more)

### Community 36 - "apps.ts"
Cohesion: 0.14
Nodes (9): @tauri-apps/plugin-opener, AppAvatar, AppAvatarProps, colorIndex(), sizes, useAppIcon(), getAppIcon(), iconCache (+1 more)

## Knowledge Gaps
- **150 isolated node(s):** `name`, `private`, `version`, `type`, `dev` (+145 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 186 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `AppDetailPage.tsx` to `AboutSettingsSection.tsx`, `InstallPage.tsx`, `App.tsx`, `package.json`, `apps.ts`, `ui/index.tsx`, `AppearanceSettingsSection.tsx`, `icons/index.tsx`, `GeneralSettingsSection.tsx`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Why does `AppInfo` connect `install.rs` to `cli.rs`, `lib.rs`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Why does `installed_app_at()` connect `lib.rs` to `install.rs`?**
  _High betweenness centrality (0.017) - this node is a cross-community bridge._
- **What connects `name`, `private`, `version` to the rest of the system?**
  _150 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `macho.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.12784313725490196 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.046464646464646465 - nodes in this community are weakly interconnected._
- **Should `lib.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.1276595744680851 - nodes in this community are weakly interconnected._