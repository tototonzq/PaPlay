# Graph Report - rustcover  (2026-12-05)

## Corpus Check
- 58 files · ~22,202 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 474 nodes · 1068 edges · 33 communities (22 shown, 9 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 9 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `487f814a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- SettingsPage.tsx
- macho.rs
- icons/index.tsx
- package.json
- lib.rs
- PaPlay
- paplay
- install.rs
- ui/index.tsx
- tauri.conf.json
- AppDetailPage.tsx
- compilerOptions
- real_main
- AppearanceSettingsSection.tsx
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
- App.tsx
- GeneralSettingsSection.tsx
- apps.ts
- InstallPage.tsx
- MachError
- AppAvatar.tsx
- learning-2026-004-8508-rustcover-was-renamed-paplay-cli-paplay-id-com-pap.md

## God Nodes (most connected - your core abstractions)
1. `cn()` - 28 edges
2. `react` - 23 edges
3. `install()` - 18 edges
4. `compilerOptions` - 16 edges
5. `MachO` - 15 edges
6. `le32()` - 12 edges
7. `InstalledApp` - 12 edges
8. `AppInfo` - 11 edges
9. `AppState` - 11 edges
10. `blocking()` - 11 edges

## Surprising Connections (you probably didn't know these)
- `macho_kind()` --calls--> `classify()`  [INFERRED]
  src-tauri/src/install.rs → src-tauri/src/macho.rs
- `AppCard` --calls--> `useAppsActions()`  [EXTRACTED]
  src/components/library/LibraryPage.tsx → src/context/AppsContext.tsx
- `macho_kind()` --references--> `Kind`  [EXTRACTED]
  src-tauri/src/install.rs → src-tauri/src/macho.rs
- `installed_app_at()` --references--> `AppInfo`  [EXTRACTED]
  src-tauri/src/lib.rs → src-tauri/src/install.rs
- `InstalledApp` --references--> `AppInfo`  [EXTRACTED]
  src-tauri/src/lib.rs → src-tauri/src/install.rs

## Import Cycles
- None detected.

## Communities (33 total, 9 thin omitted)

### Community 0 - "SettingsPage.tsx"
Cohesion: 0.14
Nodes (16): ArrowLeftIcon(), InfoIcon(), SettingsIcon(), SwatchIcon(), Footer, FooterProps, AboutSettingsSection(), COMMANDS (+8 more)

### Community 1 - "macho.rs"
Cohesion: 0.14
Nodes (30): R, be32(), be64(), build_version_cmd(), classify(), Cmd, converts_ios_to_catalyst(), dylib_cmd() (+22 more)

### Community 2 - "icons/index.tsx"
Cohesion: 0.10
Nodes (24): AlertTriangleIcon(), CheckIcon(), CircleCheckIcon(), DownloadIcon(), ExternalLinkIcon(), FileIcon(), FolderIcon(), FoldersIcon() (+16 more)

### Community 3 - "package.json"
Cohesion: 0.05
Nodes (44): dependencies, clsx, @radix-ui/react-alert-dialog, @radix-ui/react-tooltip, react, react-dom, sonner, tailwind-merge (+36 more)

### Community 4 - "lib.rs"
Cohesion: 0.15
Nodes (35): AppHandle, FnOnce, From, Mutex, Send, AppConfig, AppState, blocking() (+27 more)

### Community 5 - "PaPlay"
Cohesion: 0.18
Nodes (10): Build, Commands, Desktop app, How it works, PaPlay, PaPlay vs PlayCover, Project layout, Requirements (+2 more)

### Community 7 - "install.rs"
Cohesion: 0.15
Nodes (39): Drop, FnMut, AppInfo, BinaryReport, check(), copy_recursive(), data_dir(), default_dest() (+31 more)

### Community 8 - "ui/index.tsx"
Cohesion: 0.11
Nodes (34): react, ChevronDownIcon(), DropZone(), loadCollapsedSections(), SidebarRow, SidebarRowProps, SidebarSectionHeader(), SidebarSectionHeaderProps (+26 more)

### Community 9 - "tauri.conf.json"
Cohesion: 0.10
Nodes (20): app, security, windows, build, beforeBuildCommand, beforeDevCommand, devUrl, frontendDist (+12 more)

### Community 10 - "AppDetailPage.tsx"
Cohesion: 0.21
Nodes (11): InstallPageProps, AppDetailPageProps, DetailRowProps, RemoveAppDialogProps, AppsActions, AppsActionsContext, AppsData, AppsDataContext (+3 more)

### Community 11 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+10 more)

### Community 12 - "real_main"
Cohesion: 0.33
Nodes (9): Args, main(), parse(), real_main(), ExitCode, Option, Res, String (+1 more)

### Community 13 - "AppearanceSettingsSection.tsx"
Cohesion: 0.18
Nodes (13): MonitorIcon(), MoonIcon(), SunIcon(), AppearanceSettingsSection(), options, Toaster(), loadTheme(), systemPrefersDark() (+5 more)

### Community 14 - "knowledge-graph (`kg`)"
Cohesion: 0.22
Nodes (8): After changing code, Before answering — check what is already known, Code map (`kg code`, when tree-sitter is installed), During the conversation — save what proved correct, knowledge-graph (`kg`), Quality — you verify, approve and rate notes yourself, Rules, Skills — the steps that worked for a job, kept only on the user's yes

### Community 15 - "compilerOptions"
Cohesion: 0.25
Nodes (7): compilerOptions, allowSyntheticDefaultImports, composite, module, moduleResolution, skipLibCheck, include

### Community 16 - "default.json"
Cohesion: 0.33
Nodes (5): description, identifier, permissions, $schema, windows

### Community 26 - "App.tsx"
Cohesion: 0.26
Nodes (11): sonner, App(), AppContent(), InstallPage(), Sidebar, LibraryPage(), useApps(), isIpa() (+3 more)

### Community 27 - "GeneralSettingsSection.tsx"
Cohesion: 0.27
Nodes (12): FileRow(), IpaCard(), AppDetailPage(), RemoveAppDialog(), GeneralSettingsSection(), useAppsActions(), shortenPath(), revealInFinder() (+4 more)

### Community 28 - "apps.ts"
Cohesion: 0.22
Nodes (3): @tauri-apps/plugin-opener, InstallRequest, IpaInfo

### Community 29 - "InstallPage.tsx"
Cohesion: 0.24
Nodes (6): Phase, Page(), PageTitle(), PageTitleProps, Section(), SectionProps

### Community 30 - "MachError"
Cohesion: 0.33
Nodes (5): Display, Error, Formatter, MachError, Result

### Community 31 - "AppAvatar.tsx"
Cohesion: 0.50
Nodes (4): AppAvatar, AppAvatarProps, colorIndex(), sizes

## Knowledge Gaps
- **133 isolated node(s):** `name`, `private`, `version`, `type`, `dev` (+128 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 171 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `ui/index.tsx` to `SettingsPage.tsx`, `icons/index.tsx`, `package.json`, `AppDetailPage.tsx`, `AppearanceSettingsSection.tsx`, `App.tsx`, `GeneralSettingsSection.tsx`, `InstallPage.tsx`, `AppAvatar.tsx`?**
  _High betweenness centrality (0.065) - this node is a cross-community bridge._
- **Why does `AppInfo` connect `install.rs` to `lib.rs`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **What connects `name`, `private`, `version` to the rest of the system?**
  _133 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `SettingsPage.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.14210526315789473 - nodes in this community are weakly interconnected._
- **Should `macho.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.13816425120772946 - nodes in this community are weakly interconnected._
- **Should `icons/index.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.0989247311827957 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.04541062801932367 - nodes in this community are weakly interconnected._