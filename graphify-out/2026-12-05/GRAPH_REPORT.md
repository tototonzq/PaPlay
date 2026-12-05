# Graph Report - rustcover  (2026-12-05)

## Corpus Check
- 70 files · ~27,741 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 553 nodes · 1372 edges · 32 communities (17 shown, 13 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 11 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `4153f94d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- macho.rs
- learning-2026-005-e233-paplay-install-hardening-bundle-id-check-before-da.md
- package.json
- lib.rs
- PaPlay
- paplay
- install.rs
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
- ThemeContext.tsx
- icons/index.tsx
- MachError
- InstallPage.tsx
- learning-2026-004-8508-rustcover-was-renamed-paplay-cli-paplay-id-com-pap.md
- learning-2026-009-11c9-paplay-app-icons-ios-icon-pngs-are-cgbi-so-app-ico.md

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
- `read_main_from_zip()` --calls--> `classify()`  [INFERRED]
  src-tauri/src/install.rs → src-tauri/src/macho.rs
- `confirm_delete_with_data()` --references--> `AppInfo`  [EXTRACTED]
  src-tauri/src/cli.rs → src-tauri/src/install.rs
- `macho_kind()` --calls--> `classify()`  [INFERRED]
  src-tauri/src/install.rs → src-tauri/src/macho.rs
- `installed_app_at()` --references--> `AppInfo`  [EXTRACTED]
  src-tauri/src/lib.rs → src-tauri/src/install.rs
- `InstalledApp` --references--> `AppInfo`  [EXTRACTED]
  src-tauri/src/lib.rs → src-tauri/src/install.rs

## Import Cycles
- None detected.

## Communities (32 total, 13 thin omitted)

### Community 1 - "macho.rs"
Cohesion: 0.12
Nodes (34): R, Range, macho_kind(), arm64_range(), be32(), be64(), build_version_cmd(), classify() (+26 more)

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
Nodes (57): Drop, FnMut, app_icon_png(), AppInfo, BinaryReport, bundle_executable(), check(), check_main_executable() (+49 more)

### Community 9 - "tauri.conf.json"
Cohesion: 0.10
Nodes (20): app, security, windows, build, beforeBuildCommand, beforeDevCommand, devUrl, frontendDist (+12 more)

### Community 10 - "ui/index.tsx"
Cohesion: 0.13
Nodes (30): react, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter(), AlertDialogHeader(), AlertDialogOverlay (+22 more)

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

### Community 28 - "ThemeContext.tsx"
Cohesion: 0.25
Nodes (9): sonner, Toaster(), loadTheme(), systemPrefersDark(), ThemeContext, ThemeContextValue, ThemeMode, ThemeProvider() (+1 more)

### Community 29 - "icons/index.tsx"
Cohesion: 0.07
Nodes (42): AlertTriangleIcon(), ArrowLeftIcon(), CheckIcon(), ChevronDownIcon(), DownloadIcon(), ExternalLinkIcon(), IconProps, InfoIcon() (+34 more)

### Community 30 - "MachError"
Cohesion: 0.33
Nodes (5): Display, Error, Formatter, MachError, Result

### Community 31 - "InstallPage.tsx"
Cohesion: 0.05
Nodes (65): @tauri-apps/plugin-opener, App(), AppContent(), CircleCheckIcon(), FileIcon(), FolderIcon(), FoldersIcon(), PackageIcon() (+57 more)

### Community 34 - "learning-2026-009-11c9-paplay-app-icons-ios-icon-pngs-are-cgbi-so-app-ico.md"
Cohesion: 0.33
Nodes (5): Decided, Decided, Update 2026-12-05 — PaPlay app icons: iOS icon PNGs are CgBI, so app_icon re-encodes them with sips and returns a data: URL, Watch out, Watch out

## Knowledge Gaps
- **152 isolated node(s):** `name`, `private`, `version`, `type`, `dev` (+147 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 188 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `ui/index.tsx` to `package.json`, `ThemeContext.tsx`, `icons/index.tsx`, `InstallPage.tsx`?**
  _High betweenness centrality (0.057) - this node is a cross-community bridge._
- **Why does `AppInfo` connect `install.rs` to `cli.rs`, `lib.rs`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Why does `installed_app_at()` connect `lib.rs` to `install.rs`?**
  _High betweenness centrality (0.017) - this node is a cross-community bridge._
- **What connects `name`, `private`, `version` to the rest of the system?**
  _152 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `macho.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.1244343891402715 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.04541062801932367 - nodes in this community are weakly interconnected._
- **Should `lib.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.1323671497584541 - nodes in this community are weakly interconnected._