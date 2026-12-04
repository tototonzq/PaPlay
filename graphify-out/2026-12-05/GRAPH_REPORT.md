# Graph Report - rustcover  (2026-12-05)

## Corpus Check
- 57 files · ~21,993 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 471 nodes · 1066 edges · 25 communities (15 shown, 8 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 9 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `487f814a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- icons/index.tsx
- macho.rs
- InstallPage.tsx
- package.json
- lib.rs
- PaPlay
- paplay
- install.rs
- ui/index.tsx
- tauri.conf.json
- compilerOptions
- real_main
- ThemeContext.tsx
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
- `macho_kind()` --references--> `Kind`  [EXTRACTED]
  src-tauri/src/install.rs → src-tauri/src/macho.rs
- `installed_app_at()` --references--> `AppInfo`  [EXTRACTED]
  src-tauri/src/lib.rs → src-tauri/src/install.rs
- `InstalledApp` --references--> `AppInfo`  [EXTRACTED]
  src-tauri/src/lib.rs → src-tauri/src/install.rs
- `AppContent()` --indirect_call--> `isIpa()`  [INFERRED]
  src/App.tsx → src/services/files.ts

## Import Cycles
- None detected.

## Communities (25 total, 8 thin omitted)

### Community 0 - "icons/index.tsx"
Cohesion: 0.08
Nodes (38): ArrowLeftIcon(), ChevronDownIcon(), DownloadIcon(), IconProps, InfoIcon(), LayoutGridIcon(), MonitorIcon(), MoonIcon() (+30 more)

### Community 1 - "macho.rs"
Cohesion: 0.14
Nodes (30): R, be32(), be64(), build_version_cmd(), classify(), Cmd, converts_ios_to_catalyst(), dylib_cmd() (+22 more)

### Community 2 - "InstallPage.tsx"
Cohesion: 0.05
Nodes (58): @tauri-apps/plugin-opener, App(), AppContent(), AlertTriangleIcon(), CheckIcon(), CircleCheckIcon(), ExternalLinkIcon(), FileIcon() (+50 more)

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
Cohesion: 0.12
Nodes (44): Display, Drop, Error, FnMut, Formatter, AppInfo, BinaryReport, check() (+36 more)

### Community 8 - "ui/index.tsx"
Cohesion: 0.13
Nodes (29): react, AppAvatar, AppAvatarProps, colorIndex(), sizes, AlertDialogAction, AlertDialogCancel, AlertDialogContent (+21 more)

### Community 9 - "tauri.conf.json"
Cohesion: 0.10
Nodes (20): app, security, windows, build, beforeBuildCommand, beforeDevCommand, devUrl, frontendDist (+12 more)

### Community 11 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+10 more)

### Community 12 - "real_main"
Cohesion: 0.33
Nodes (9): Args, main(), parse(), real_main(), ExitCode, Option, Res, String (+1 more)

### Community 13 - "ThemeContext.tsx"
Cohesion: 0.25
Nodes (9): sonner, Toaster(), loadTheme(), systemPrefersDark(), ThemeContext, ThemeContextValue, ThemeMode, ThemeProvider() (+1 more)

### Community 14 - "knowledge-graph (`kg`)"
Cohesion: 0.22
Nodes (8): After changing code, Before answering — check what is already known, Code map (`kg code`, when tree-sitter is installed), During the conversation — save what proved correct, knowledge-graph (`kg`), Quality — you verify, approve and rate notes yourself, Rules, Skills — the steps that worked for a job, kept only on the user's yes

### Community 15 - "compilerOptions"
Cohesion: 0.25
Nodes (7): compilerOptions, allowSyntheticDefaultImports, composite, module, moduleResolution, skipLibCheck, include

### Community 16 - "default.json"
Cohesion: 0.33
Nodes (5): description, identifier, permissions, $schema, windows

## Knowledge Gaps
- **131 isolated node(s):** `name`, `private`, `version`, `type`, `dev` (+126 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 169 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `ui/index.tsx` to `icons/index.tsx`, `InstallPage.tsx`, `package.json`, `ThemeContext.tsx`?**
  _High betweenness centrality (0.065) - this node is a cross-community bridge._
- **Why does `AppInfo` connect `install.rs` to `lib.rs`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._
- **What connects `name`, `private`, `version` to the rest of the system?**
  _131 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `icons/index.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07535460992907801 - nodes in this community are weakly interconnected._
- **Should `macho.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.13816425120772946 - nodes in this community are weakly interconnected._
- **Should `InstallPage.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.054069938289744345 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.04541062801932367 - nodes in this community are weakly interconnected._