# Graph Report - rustcover  (2026-12-05)

## Corpus Check
- 67 files · ~24,895 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 526 nodes · 1285 edges · 35 communities (19 shown, 14 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 11 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `eb2e0e35`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- icons/index.tsx
- macho.rs
- learning-2026-005-e233-paplay-install-hardening-bundle-id-check-before-da.md
- package.json
- lib.rs
- PaPlay
- paplay
- install.rs
- InstallPage.tsx
- tauri.conf.json
- vite.config.ts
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
- MachError
- learning-2026-004-8508-rustcover-was-renamed-paplay-cli-paplay-id-com-pap.md
- dependencies
- apps.ts
- devDependencies
- scripts

## God Nodes (most connected - your core abstractions)
1. `cn()` - 33 edges
2. `react` - 26 edges
3. `MachO` - 17 edges
4. `real_main()` - 16 edges
5. `AppInfo` - 16 edges
6. `install()` - 16 edges
7. `compilerOptions` - 16 edges
8. `Args` - 15 edges
9. `run()` - 13 edges
10. `sign_app()` - 13 edges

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

## Communities (35 total, 14 thin omitted)

### Community 0 - "icons/index.tsx"
Cohesion: 0.06
Nodes (44): ArrowLeftIcon(), ChevronDownIcon(), CircleCheckIcon(), DownloadIcon(), ExternalLinkIcon(), FolderIcon(), FoldersIcon(), IconProps (+36 more)

### Community 1 - "macho.rs"
Cohesion: 0.13
Nodes (33): R, Range, arm64_range(), be32(), be64(), build_version_cmd(), classify(), Cmd (+25 more)

### Community 3 - "package.json"
Cohesion: 0.12
Nodes (16): name, private, type, version, clsx, @radix-ui/react-alert-dialog, @radix-ui/react-tooltip, react-dom (+8 more)

### Community 4 - "lib.rs"
Cohesion: 0.14
Nodes (36): AppHandle, AtomicBool, FnOnce, From, Mutex, Send, AppConfig, AppState (+28 more)

### Community 5 - "PaPlay"
Cohesion: 0.18
Nodes (10): Build, Commands, Desktop app, How it works, PaPlay, PaPlay vs PlayCover, Project layout, Requirements (+2 more)

### Community 7 - "install.rs"
Cohesion: 0.13
Nodes (56): Drop, FnMut, AppInfo, BinaryReport, bundle_executable(), check(), check_main_executable(), check_symlinks() (+48 more)

### Community 8 - "InstallPage.tsx"
Cohesion: 0.05
Nodes (81): react, App(), AppContent(), AlertTriangleIcon(), CheckIcon(), FileIcon(), PackageIcon(), PlayIcon() (+73 more)

### Community 9 - "tauri.conf.json"
Cohesion: 0.10
Nodes (20): app, security, windows, build, beforeBuildCommand, beforeDevCommand, devUrl, frontendDist (+12 more)

### Community 10 - "vite.config.ts"
Cohesion: 0.50
Nodes (3): @tailwindcss/vite, vite, @vitejs/plugin-react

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

### Community 30 - "MachError"
Cohesion: 0.33
Nodes (5): Display, Error, Formatter, MachError, Result

### Community 33 - "dependencies"
Cohesion: 0.18
Nodes (11): dependencies, clsx, @radix-ui/react-alert-dialog, @radix-ui/react-tooltip, react, react-dom, sonner, tailwind-merge (+3 more)

### Community 35 - "devDependencies"
Cohesion: 0.22
Nodes (9): devDependencies, tailwindcss, @tailwindcss/vite, @tauri-apps/cli, @types/react, @types/react-dom, typescript, vite (+1 more)

### Community 36 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, preview, tauri

## Knowledge Gaps
- **142 isolated node(s):** `name`, `private`, `version`, `type`, `dev` (+137 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 178 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `InstallPage.tsx` to `icons/index.tsx`, `package.json`, `ThemeContext.tsx`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Why does `AppInfo` connect `install.rs` to `cli.rs`, `lib.rs`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **Why does `installed_app_at()` connect `lib.rs` to `install.rs`?**
  _High betweenness centrality (0.017) - this node is a cross-community bridge._
- **What connects `name`, `private`, `version` to the rest of the system?**
  _142 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `icons/index.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06429070580013976 - nodes in this community are weakly interconnected._
- **Should `macho.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.12784313725490196 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.11764705882352941 - nodes in this community are weakly interconnected._