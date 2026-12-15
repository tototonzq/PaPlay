# Graph Report - rustcover  (2026-12-15)

## Corpus Check
- 103 files · ~55,376 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 960 nodes · 2314 edges · 50 communities (31 shown, 18 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 16 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b1f0c3f8`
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
- <PPPrivateTouch>
- learning-2026-007-bf77-paplay-build-run-tauri-build-command-cli-vs-gui-by.md
- learning-2026-008-32aa-paplay-performance-zero-copy-mach-o-parse-no-doubl.md
- settings.rs
- AppSettingsDialog.tsx
- learning-2026-012-53bb-paplayhelper-runtime-facts-on-a-converted-app-wind.md
- sources.rs
- learning-2026-004-8508-rustcover-was-renamed-paplay-cli-paplay-id-com-pap.md
- useI18n
- learning-2026-009-11c9-paplay-app-icons-ios-icon-pngs-are-cgbi-so-app-ico.md
- i18n/index.tsx
- SourcesPage.tsx
- learning-2026-010-a4e0-paplay-right-click-native-webview-menu-is-hidden-i.md
- AppDetailPage.tsx
- ls-cat-kglearning-grep.md
- learning-2026-011-50e4-re-signing-an-installed-paplay-app-must-use-preser.md
- AppearanceSettingsSection.tsx
- icons/index.tsx
- learning-2026-014-c7cf-blurry-pinedrama-video-with-devicemodel-default-th.md
- learning-2026-013-f0dc-ui-language-english-thai-lives-in-src-i18n-english.md
- learning-2026-015-ee8d-pinedrama-drama-goes-up-to-1080p-hevc-with-devicem.md
- knowledge-graph (`kg`)
- IpaCard.tsx
- knowledge-graph
- learning-2026-016-c7dc-paplay-s-dock-icon-follows-the-app-theme-themeprov.md

## God Nodes (most connected - your core abstractions)
1. `cn()` - 45 edges
2. `useI18n()` - 44 edges
3. `react` - 32 edges
4. `AppInfo` - 27 edges
5. `AppState` - 25 edges
6. `AppSettings` - 20 edges
7. `Args` - 17 edges
8. `real_main()` - 17 edges
9. `run()` - 17 edges
10. `MachO` - 17 edges

## Surprising Connections (you probably didn't know these)
- `macho_kind()` --calls--> `classify()`  [INFERRED]
  src-tauri/src/install.rs → src-tauri/src/macho.rs
- `read_main_from_zip()` --calls--> `classify()`  [INFERRED]
  src-tauri/src/install.rs → src-tauri/src/macho.rs
- `settings_file()` --calls--> `is_safe_bundle_id()`  [INFERRED]
  src-tauri/src/settings.rs → src-tauri/src/install.rs
- `fake_app()` --calls--> `fake_ios()`  [INFERRED]
  src-tauri/src/install.rs → src-tauri/src/macho.rs
- `validate_window_size()` --calls--> `size()`  [INFERRED]
  src-tauri/src/settings.rs → src-tauri/src/sources.rs

## Import Cycles
- None detected.

## Communities (50 total, 18 thin omitted)

### Community 0 - "apps.ts"
Cohesion: 0.07
Nodes (25): @tauri-apps/plugin-opener, AppSettingsDialog(), KeymapEditor(), KeymapEditorProps, KEY_BY_CODE, KEY_LABELS, keyFromCode(), keyLabel() (+17 more)

### Community 1 - "macho.rs"
Cohesion: 0.11
Nodes (38): Display, Error, Formatter, R, Range, arm64_range(), be32(), be64() (+30 more)

### Community 3 - "package.json"
Cohesion: 0.05
Nodes (43): dependencies, clsx, @radix-ui/react-alert-dialog, @radix-ui/react-tooltip, react, react-dom, sonner, tailwind-merge (+35 more)

### Community 4 - "lib.rs"
Cohesion: 0.11
Nodes (58): AppHandle, Arc, Catalog, From, HashMap, Mutex, MutexGuard, SourceApp (+50 more)

### Community 5 - "PaPlay"
Cohesion: 0.14
Nodes (13): Build, Commands, Desktop app, How it works, Keymapping and IPA sources, Knowledge base (kg), PaPlay, PaPlay vs PlayCover (+5 more)

### Community 7 - "install.rs"
Cohesion: 0.10
Nodes (78): Drop, app_icon_png(), app_metadata_and_icon_selection_work_with_xml_and_binary_plists(), AppInfo, apply_settings(), apply_settings_restores_the_executable_when_resigning_fails(), BinaryReport, bundle_executable() (+70 more)

### Community 8 - "en/index.ts"
Cohesion: 0.11
Nodes (14): common, en, install, layout, library, settings, sources, common (+6 more)

### Community 9 - "tauri.conf.json"
Cohesion: 0.10
Nodes (20): app, security, windows, build, beforeBuildCommand, beforeDevCommand, devUrl, frontendDist (+12 more)

### Community 10 - "ui/index.tsx"
Cohesion: 0.13
Nodes (29): react, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter(), AlertDialogHeader(), AlertDialogOverlay (+21 more)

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

### Community 24 - "<PPPrivateTouch>"
Cohesion: 0.09
Nodes (22): <PPPrivateEvent>, -_addTouchforDelayedDelivery, -_clearTouches, -_init, -_setHIDEvent, <PPPrivateHitTest>, -_hitTestWithContext, <PPPrivateHitTestContext> (+14 more)

### Community 28 - "settings.rs"
Cohesion: 0.08
Nodes (38): a_keymap_alone_is_non_default_and_survives_a_reinstall(), AppSettings, bind(), config_base(), config_dir(), current(), current_prefers_saved_then_legacy_helper_then_defaults(), DeviceModel (+30 more)

### Community 29 - "AppSettingsDialog.tsx"
Cohesion: 0.11
Nodes (28): react-dom, sonner, InstallPageProps, AppDetailPageProps, AppSettingsDialogProps, DEVICE_OPTIONS, KEYMAP_ERRORS, ORIENTATION_OPTIONS (+20 more)

### Community 30 - "learning-2026-012-53bb-paplayhelper-runtime-facts-on-a-converted-app-wind.md"
Cohesion: 0.03
Nodes (66): Decided, Decided, Decided, Decided, Decided, Decided, Decided, Decided (+58 more)

### Community 31 - "sources.rs"
Cohesion: 0.15
Nodes (37): add(), altstore_app(), Catalog, clean_downloads(), curl_args(), curl_is_https_only_and_the_url_cannot_be_an_option(), download(), fetch() (+29 more)

### Community 33 - "useI18n"
Cohesion: 0.14
Nodes (29): App(), AppContent(), PackageIcon(), DropZone(), InstallPage(), Phase, Page(), PageTitle() (+21 more)

### Community 34 - "learning-2026-009-11c9-paplay-app-icons-ios-icon-pngs-are-cgbi-so-app-ico.md"
Cohesion: 0.33
Nodes (5): Decided, Decided, Update 2026-12-05 — PaPlay app icons: iOS icon PNGs are CgBI, so app_icon re-encodes them with sips and returns a data: URL, Watch out, Watch out

### Community 35 - "i18n/index.tsx"
Cohesion: 0.17
Nodes (14): TerminalIcon(), AboutSettingsSection(), COMMANDS, MessageKey, detectLocale(), format(), I18nContext, I18nContextValue (+6 more)

### Community 36 - "SourcesPage.tsx"
Cohesion: 0.12
Nodes (14): AppAvatar, AppAvatarProps, colorIndex(), sizes, useAppIcon(), Listing, megabytes(), SourcesPage() (+6 more)

### Community 38 - "AppDetailPage.tsx"
Cohesion: 0.27
Nodes (7): ExternalLinkIcon(), FolderIcon(), PlayIcon(), TrashIcon(), DetailRowProps, AppMenuContext, OpenAppMenu

### Community 41 - "AppearanceSettingsSection.tsx"
Cohesion: 0.18
Nodes (13): MonitorIcon(), MoonIcon(), SunIcon(), AppearanceSettingsSection(), options, Toaster(), loadTheme(), systemPrefersDark() (+5 more)

### Community 42 - "icons/index.tsx"
Cohesion: 0.08
Nodes (37): AlertTriangleIcon(), ArrowLeftIcon(), CheckIcon(), ChevronDownIcon(), DownloadIcon(), FileIcon(), FoldersIcon(), GlobeIcon() (+29 more)

### Community 43 - "learning-2026-014-c7cf-blurry-pinedrama-video-with-devicemodel-default-th.md"
Cohesion: 0.29
Nodes (6): Decided, Decided, Tried and ruled out, Update 2026-12-08 — Setting deviceModel=ipad did not yet raise PineDrama drama above 540p; device size choice does not lock the window, Watch out, Watch out

### Community 45 - "learning-2026-015-ee8d-pinedrama-drama-goes-up-to-1080p-hevc-with-devicem.md"
Cohesion: 0.07
Nodes (26): Decided, Decided, Decided, Decided, Decided, Decided, Decided, Tried and ruled out (+18 more)

### Community 46 - "knowledge-graph (`kg`)"
Cohesion: 0.22
Nodes (8): After changing code, Before answering — check what is already known, Code map (`kg code`, when tree-sitter is installed), During the conversation — save what proved correct, knowledge-graph (`kg`), Quality — you verify, approve and rate notes yourself, Rules, Skills — the steps that worked for a job, kept only on the user's yes

### Community 47 - "IpaCard.tsx"
Cohesion: 0.28
Nodes (6): CircleCheckIcon(), FileRow(), IpaCard(), RemoveAppDialog(), shortenPath(), IpaInfo

### Community 48 - "knowledge-graph"
Cohesion: 0.50
Nodes (3): KG_INIT_MANAGED, kg, knowledge-graph

## Knowledge Gaps
- **302 isolated node(s):** `kg`, `KG_INIT_MANAGED`, `name`, `private`, `version` (+297 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 370 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **18 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `TempDir` connect `install.rs` to `lib.rs`, `settings.rs`, `sources.rs`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Why does `AppInfo` connect `install.rs` to `settings.rs`, `cli.rs`, `lib.rs`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **Why does `react` connect `ui/index.tsx` to `useI18n`, `package.json`, `SourcesPage.tsx`, `i18n/index.tsx`, `AppDetailPage.tsx`, `AppearanceSettingsSection.tsx`, `icons/index.tsx`, `IpaCard.tsx`, `AppSettingsDialog.tsx`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **What connects `kg`, `KG_INIT_MANAGED`, `name` to the rest of the system?**
  _302 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `apps.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07394957983193277 - nodes in this community are weakly interconnected._
- **Should `macho.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.10588972431077694 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.046464646464646465 - nodes in this community are weakly interconnected._