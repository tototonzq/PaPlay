# Graph Report - rustcover  (2026-12-05)

## Corpus Check
- 68 files · ~25,923 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 541 nodes · 1328 edges · 37 communities (21 shown, 14 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 11 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c1b91308`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- SidebarSection.tsx
- macho.rs
- learning-2026-005-e233-paplay-install-hardening-bundle-id-check-before-da.md
- package.json
- lib.rs
- PaPlay
- paplay
- install.rs
- App.tsx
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
- SettingsPage.tsx
- MachError
- GeneralSettingsSection.tsx
- learning-2026-004-8508-rustcover-was-renamed-paplay-cli-paplay-id-com-pap.md
- icons/index.tsx
- learning-2026-009-11c9-paplay-app-icons-ios-icon-pngs-are-cgbi-so-app-ico.md
- InstallPage.tsx
- AppAvatar.tsx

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

## Communities (37 total, 14 thin omitted)

### Community 0 - "SidebarSection.tsx"
Cohesion: 0.25
Nodes (8): ChevronDownIcon(), loadCollapsedSections(), SidebarRow, SidebarRowProps, SidebarSectionHeader(), SidebarSectionHeaderProps, SidebarSectionId, useCollapsedSection()

### Community 1 - "macho.rs"
Cohesion: 0.13
Nodes (33): R, Range, arm64_range(), be32(), be64(), build_version_cmd(), classify(), Cmd (+25 more)

### Community 3 - "package.json"
Cohesion: 0.05
Nodes (44): dependencies, clsx, @radix-ui/react-alert-dialog, @radix-ui/react-tooltip, react, react-dom, sonner, tailwind-merge (+36 more)

### Community 4 - "lib.rs"
Cohesion: 0.13
Nodes (39): AppHandle, AtomicBool, FnOnce, From, Mutex, Send, app_icon(), app_in_dest() (+31 more)

### Community 5 - "PaPlay"
Cohesion: 0.18
Nodes (10): Build, Commands, Desktop app, How it works, PaPlay, PaPlay vs PlayCover, Project layout, Requirements (+2 more)

### Community 7 - "install.rs"
Cohesion: 0.13
Nodes (58): Drop, FnMut, app_icon_png(), AppInfo, BinaryReport, bundle_executable(), check(), check_main_executable() (+50 more)

### Community 8 - "App.tsx"
Cohesion: 0.17
Nodes (17): react, App(), AppContent(), DownloadIcon(), LayoutGridIcon(), PlusIcon(), SearchIcon(), SearchOffIcon() (+9 more)

### Community 9 - "tauri.conf.json"
Cohesion: 0.10
Nodes (20): app, security, windows, build, beforeBuildCommand, beforeDevCommand, devUrl, frontendDist (+12 more)

### Community 10 - "ui/index.tsx"
Cohesion: 0.15
Nodes (25): AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter(), AlertDialogHeader(), AlertDialogOverlay, AlertDialogTitle (+17 more)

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

### Community 29 - "SettingsPage.tsx"
Cohesion: 0.16
Nodes (15): SettingsIcon(), TerminalIcon(), Footer, FooterProps, AboutSettingsSection(), COMMANDS, SettingsPage(), SettingsPageProps (+7 more)

### Community 30 - "MachError"
Cohesion: 0.33
Nodes (5): Display, Error, Formatter, MachError, Result

### Community 31 - "GeneralSettingsSection.tsx"
Cohesion: 0.10
Nodes (20): @tauri-apps/plugin-opener, FoldersIcon(), InstallPageProps, AppDetailPageProps, RemoveAppDialogProps, GeneralSettingsSection(), AppsActions, AppsActionsContext (+12 more)

### Community 33 - "icons/index.tsx"
Cohesion: 0.13
Nodes (19): AlertTriangleIcon(), ArrowLeftIcon(), CheckIcon(), CircleCheckIcon(), ExternalLinkIcon(), FolderIcon(), IconProps, InfoIcon() (+11 more)

### Community 35 - "InstallPage.tsx"
Cohesion: 0.19
Nodes (15): FileIcon(), PackageIcon(), DropZone(), InstallPage(), Phase, InstallProgress(), Page(), PageTitle() (+7 more)

### Community 36 - "AppAvatar.tsx"
Cohesion: 0.43
Nodes (6): AppAvatar, AppAvatarProps, colorIndex(), sizes, useAppIcon(), getAppIcon()

## Knowledge Gaps
- **147 isolated node(s):** `name`, `private`, `version`, `type`, `dev` (+142 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 183 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `App.tsx` to `SidebarSection.tsx`, `icons/index.tsx`, `package.json`, `AppAvatar.tsx`, `InstallPage.tsx`, `ui/index.tsx`, `AppearanceSettingsSection.tsx`, `SettingsPage.tsx`, `GeneralSettingsSection.tsx`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **Why does `AppInfo` connect `install.rs` to `cli.rs`, `lib.rs`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Why does `installed_app_at()` connect `lib.rs` to `install.rs`?**
  _High betweenness centrality (0.017) - this node is a cross-community bridge._
- **What connects `name`, `private`, `version` to the rest of the system?**
  _147 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `macho.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.12784313725490196 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.04541062801932367 - nodes in this community are weakly interconnected._
- **Should `lib.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.1276595744680851 - nodes in this community are weakly interconnected._