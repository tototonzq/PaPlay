# Graph Report - rustcover  (2026-12-05)

## Corpus Check
- 5 files · ~5,619 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 114 nodes · 315 edges · 11 communities (10 shown, 1 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 1 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- macho.rs
- R
- real_main
- install.rs
- PathBuf
- RustCover
- MachError
- check
- Res
- macho_kind
- rustcover

## God Nodes (most connected - your core abstractions)
1. `install()` - 18 edges
2. `MachO` - 15 edges
3. `le32()` - 12 edges
4. `run()` - 10 edges
5. `real_main()` - 10 edges
6. `thin_arm64()` - 9 edges
7. `fake_ios()` - 9 edges
8. `Args` - 9 edges
9. `s()` - 8 edges
10. `AppInfo` - 8 edges

## Surprising Connections (you probably didn't know these)
- `macho_kind()` --calls--> `classify()`  [INFERRED]
  src/install.rs → src/macho.rs
- `macho_kind()` --references--> `Kind`  [EXTRACTED]
  src/install.rs → src/macho.rs

## Import Cycles
- None detected.

## Communities (11 total, 1 thin omitted)

### Community 0 - "macho.rs"
Cohesion: 0.20
Nodes (19): build_version_cmd(), converts_ios_to_catalyst(), dylib_cmd(), dylib_name(), fake_ios(), fat(), injects_dylib_once(), is_dylib_cmd() (+11 more)

### Community 1 - "R"
Cohesion: 0.28
Nodes (9): R, be32(), be64(), Cmd, le32(), le64(), MachO, Self (+1 more)

### Community 2 - "real_main"
Cohesion: 0.31
Nodes (9): ExitCode, Args, main(), parse(), real_main(), Option, Res, String (+1 more)

### Community 3 - "install.rs"
Cohesion: 0.40
Nodes (14): Path, copy_recursive(), depth(), extract_ipa(), install(), launch(), plist_get(), plist_remove() (+6 more)

### Community 4 - "PathBuf"
Cohesion: 0.33
Nodes (9): PathBuf, data_dir(), default_dest(), home(), InstallOpts, Option, Vec, walk_dirs() (+1 more)

### Community 5 - "RustCover"
Cohesion: 0.22
Nodes (8): Build, Commands, How it works, Requirements, Roadmap ideas, RustCover, RustCover vs PlayCover, Troubleshooting

### Community 6 - "MachError"
Cohesion: 0.33
Nodes (5): Display, Error, Formatter, Result, MachError

### Community 7 - "check"
Cohesion: 0.33
Nodes (4): Drop, check(), Self, TempDir

### Community 8 - "Res"
Cohesion: 0.67
Nodes (6): AppInfo, find_app(), installed(), read_app_info(), Res, uninstall()

### Community 9 - "macho_kind"
Cohesion: 1.00
Nodes (3): macho_kind(), classify(), Kind

## Knowledge Gaps
- **8 isolated node(s):** `rustcover`, `Requirements`, `Build`, `Commands`, `How it works` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 19 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `MachO` connect `R` to `macho.rs`?**
  _High betweenness centrality (0.074) - this node is a cross-community bridge._
- **Why does `MachError` connect `MachError` to `macho.rs`?**
  _High betweenness centrality (0.067) - this node is a cross-community bridge._
- **What connects `rustcover`, `Requirements`, `Build` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._