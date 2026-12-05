# Graph Report - rustcover  (2026-12-05)

## Corpus Check
- 71 files · ~27,930 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 556 nodes · 1374 edges · 38 communities (22 shown, 14 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 11 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `4153f94d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- SettingsPage.tsx
- macho.rs
- learning-2026-005-e233-paplay-install-hardening-bundle-id-check-before-da.md
- package.json
- lib.rs
- PaPlay
- paplay
- install.rs
- GeneralSettingsSection.tsx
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
- IpaCard.tsx
- learning-2026-004-8508-rustcover-was-renamed-paplay-cli-paplay-id-com-pap.md
- App.tsx
- learning-2026-009-11c9-paplay-app-icons-ios-icon-pngs-are-cgbi-so-app-ico.md
- InstallPage.tsx
- AppDetailPage.tsx
- learning-2026-010-a4e0-paplay-right-click-native-webview-menu-is-hidden-i.md

## God Nodes (most connected - your core abstractions)
1. `cn()` - 35 edges
2. `react` - 28 edges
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

## Communities (38 total, 14 thin omitted)

### Community 0 - "SettingsPage.tsx"
Cohesion: 0.13
Nodes (18): ArrowLeftIcon(), FolderIcon(), InfoIcon(), SettingsIcon(), SwatchIcon(), TerminalIcon(), Footer, FooterProps (+10 more)

### Community 1 - "macho.rs"
Cohesion: 0.13
Nodes (33): R, Range, arm64_range(), be32(), be64(), build_version_cmd(), classify(), Cmd (+25 more)

### Community 3 - "package.json"
Cohesion: 0.05
Nodes (41): dependencies, clsx, @radix-ui/react-alert-dialog, @radix-ui/react-tooltip, react, react-dom, sonner, tailwind-merge (+33 more)

### Community 4 - "lib.rs"
Cohesion: 0.13
Nodes (39): AppHandle, AtomicBool, FnOnce, From, Mutex, Send, app_icon(), app_in_dest() (+31 more)

### Community 5 - "PaPlay"
Cohesion: 0.18
Nodes (10): Build, Commands, Desktop app, How it works, PaPlay, PaPlay vs PlayCover, Project layout, Requirements (+2 more)

### Community 7 - "install.rs"
Cohesion: 0.13
Nodes (58): Drop, FnMut, app_icon_png(), AppInfo, BinaryReport, bundle_executable(), check(), check_main_executable() (+50 more)

### Community 8 - "GeneralSettingsSection.tsx"
Cohesion: 0.18
Nodes (16): FoldersIcon(), InstallPageProps, AppDetailPageProps, RemoveAppDialogProps, GeneralSettingsSection(), AppsActions, AppsActionsContext, AppsData (+8 more)

### Community 9 - "tauri.conf.json"
Cohesion: 0.10
Nodes (20): app, security, windows, build, beforeBuildCommand, beforeDevCommand, devUrl, frontendDist (+12 more)

### Community 10 - "ui/index.tsx"
Cohesion: 0.11
Nodes (34): @radix-ui/react-alert-dialog, @radix-ui/react-tooltip, react, react-dom, FileRow(), RemoveAppDialog(), AlertDialogAction, AlertDialogCancel (+26 more)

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
Cohesion: 0.17
Nodes (14): sonner, MonitorIcon(), MoonIcon(), SunIcon(), AppearanceSettingsSection(), options, Toaster(), loadTheme() (+6 more)

### Community 29 - "icons/index.tsx"
Cohesion: 0.14
Nodes (19): AlertTriangleIcon(), CheckIcon(), ChevronDownIcon(), DownloadIcon(), FileIcon(), IconProps, LayoutGridIcon(), SearchIcon() (+11 more)

### Community 30 - "MachError"
Cohesion: 0.33
Nodes (5): Display, Error, Formatter, MachError, Result

### Community 31 - "IpaCard.tsx"
Cohesion: 0.11
Nodes (13): @tauri-apps/plugin-opener, CircleCheckIcon(), IpaCard(), AppAvatar, AppAvatarProps, colorIndex(), sizes, useAppIcon() (+5 more)

### Community 33 - "App.tsx"
Cohesion: 0.20
Nodes (12): App(), AppContent(), PlayIcon(), PlusIcon(), Sidebar, SidebarProps, LibraryPage(), LibraryPageProps (+4 more)

### Community 34 - "learning-2026-009-11c9-paplay-app-icons-ios-icon-pngs-are-cgbi-so-app-ico.md"
Cohesion: 0.33
Nodes (5): Decided, Decided, Update 2026-12-05 — PaPlay app icons: iOS icon PNGs are CgBI, so app_icon re-encodes them with sips and returns a data: URL, Watch out, Watch out

### Community 35 - "InstallPage.tsx"
Cohesion: 0.22
Nodes (13): PackageIcon(), DropZone(), InstallPage(), Phase, Page(), PageTitle(), PageTitleProps, Section() (+5 more)

### Community 36 - "AppDetailPage.tsx"
Cohesion: 0.24
Nodes (10): ExternalLinkIcon(), TrashIcon(), AppDetailPage(), DetailRowProps, AppCard, AppMenuContext, AppMenuProvider(), OpenAppMenu (+2 more)

## Knowledge Gaps
- **154 isolated node(s):** `name`, `private`, `version`, `type`, `dev` (+149 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 190 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `ui/index.tsx` to `SettingsPage.tsx`, `App.tsx`, `package.json`, `InstallPage.tsx`, `AppDetailPage.tsx`, `GeneralSettingsSection.tsx`, `AppearanceSettingsSection.tsx`, `icons/index.tsx`, `IpaCard.tsx`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **Why does `AppInfo` connect `install.rs` to `cli.rs`, `lib.rs`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._
- **Why does `installed_app_at()` connect `lib.rs` to `install.rs`?**
  _High betweenness centrality (0.016) - this node is a cross-community bridge._
- **What connects `name`, `private`, `version` to the rest of the system?**
  _154 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `SettingsPage.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.12554112554112554 - nodes in this community are weakly interconnected._
- **Should `macho.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.12784313725490196 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.048726467331118496 - nodes in this community are weakly interconnected._