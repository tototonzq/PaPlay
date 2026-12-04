//! IPA -> runnable macOS .app (macOS / Apple Silicon only at runtime).
//!
//! Uses only tools that ship with macOS: `ditto`, `plutil`, `codesign`, `xattr`, `open`.

use crate::macho::{self, classify, Kind, MachO};
use std::error::Error;
use std::fs;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::Command;

pub type Res<T> = Result<T, Box<dyn Error>>;

macro_rules! bail {
    ($($t:tt)*) => { return Err(format!($($t)*).into()) };
}

// --------------------------------------------------------------------------
// options
// --------------------------------------------------------------------------
pub struct InstallOpts {
    pub ipa: PathBuf,
    pub dest: PathBuf,
    /// Extra .dylib files or .framework folders to embed and load at launch.
    pub inject: Vec<PathBuf>,
    pub keep_extensions: bool,
    pub sandbox: bool,
    pub entitlements: Option<PathBuf>,
    pub force: bool,
    /// Embed a helper that hides the Mac title bar (for apps whose top buttons get cut off).
    pub hide_titlebar: bool,
}

const HIDE_TITLEBAR_DYLIB: &str = "PaPlayHideTitlebar.dylib";
const HIDE_TITLEBAR_BYTES: &[u8] =
    include_bytes!(concat!(env!("OUT_DIR"), "/PaPlayHideTitlebar.dylib"));

pub fn default_dest() -> PathBuf {
    home().join("Applications").join("PaPlay")
}

/// Moves apps from the folder used before the rename to PaPlay (`~/Applications/RustCover`)
/// into the default folder. An app already present in the new folder is left where it is,
/// and the old folder is removed only once it is empty. Returns the names of moved apps.
pub fn migrate_legacy_dest() -> Vec<String> {
    let old = home().join("Applications").join("RustCover");
    let new = default_dest();
    let mut moved = vec![];
    let Ok(entries) = fs::read_dir(&old) else { return moved };
    if fs::create_dir_all(&new).is_err() {
        return moved;
    }
    for e in entries.flatten() {
        let p = e.path();
        if !p.extension().is_some_and(|x| x == "app") {
            continue;
        }
        let target = new.join(e.file_name());
        if !target.exists() && fs::rename(&p, &target).is_ok() {
            moved.push(e.file_name().to_string_lossy().into_owned());
        }
    }
    // Only succeeds when nothing (not even a skipped app) is left behind
    let _ = fs::remove_dir(&old);
    moved
}

fn home() -> PathBuf {
    std::env::var_os("HOME").map(PathBuf::from).unwrap_or_else(|| PathBuf::from("."))
}

// --------------------------------------------------------------------------
// temp dir that cleans itself up
// --------------------------------------------------------------------------
pub struct TempDir(pub PathBuf);
impl TempDir {
    pub fn new() -> Res<Self> {
        let nanos = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)?
            .as_nanos();
        let p = std::env::temp_dir().join(format!("paplay-{}-{nanos}", std::process::id()));
        fs::create_dir_all(&p)?;
        Ok(TempDir(p))
    }
}
impl Drop for TempDir {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

// --------------------------------------------------------------------------
// shell helpers
// --------------------------------------------------------------------------
fn run(cmd: &str, args: &[&str]) -> Res<String> {
    let out = Command::new(cmd)
        .args(args)
        .output()
        .map_err(|e| format!("could not run `{cmd}` ({e}). PaPlay's install step needs macOS."))?;
    if !out.status.success() {
        bail!(
            "`{cmd} {}` failed: {}",
            args.join(" "),
            String::from_utf8_lossy(&out.stderr).trim()
        );
    }
    Ok(String::from_utf8_lossy(&out.stdout).into_owned())
}

fn s(p: &Path) -> &str {
    p.to_str().unwrap_or("")
}

/// Read one top-level key from a plist (XML or binary) as a string.
pub fn plist_get(plist: &Path, key: &str) -> Option<String> {
    run("plutil", &["-extract", key, "raw", "-o", "-", s(plist)])
        .ok()
        .map(|v| v.trim().to_string())
        .filter(|v| !v.is_empty())
}

fn plist_remove(plist: &Path, key: &str) {
    let _ = run("plutil", &["-remove", key, s(plist)]);
}

fn plist_set(plist: &Path, key: &str, kind: &str, value: &str) -> Res<()> {
    run("plutil", &["-replace", key, kind, value, s(plist)])?;
    Ok(())
}

// --------------------------------------------------------------------------
// filesystem helpers
// --------------------------------------------------------------------------
/// All regular files under `dir` (symlinks are not followed).
fn walk_files(dir: &Path, out: &mut Vec<PathBuf>) -> Res<()> {
    for e in fs::read_dir(dir)? {
        let p = e?.path();
        let md = fs::symlink_metadata(&p)?;
        if md.is_dir() {
            walk_files(&p, out)?;
        } else if md.is_file() {
            out.push(p);
        }
    }
    Ok(())
}

fn walk_dirs(dir: &Path, out: &mut Vec<PathBuf>) -> Res<()> {
    for e in fs::read_dir(dir)? {
        let p = e?.path();
        if fs::symlink_metadata(&p)?.is_dir() {
            out.push(p.clone());
            walk_dirs(&p, out)?;
        }
    }
    Ok(())
}

fn macho_kind(p: &Path) -> Kind {
    let mut head = [0u8; 8];
    match fs::File::open(p).and_then(|mut f| f.read(&mut head)) {
        Ok(n) if n >= 8 => classify(&head),
        _ => Kind::Other,
    }
}

fn copy_recursive(src: &Path, dst: &Path) -> Res<()> {
    if src.is_dir() {
        fs::create_dir_all(dst)?;
        for e in fs::read_dir(src)? {
            let e = e?;
            copy_recursive(&e.path(), &dst.join(e.file_name()))?;
        }
    } else {
        fs::copy(src, dst)?;
    }
    Ok(())
}

fn remove_any(p: &Path) {
    if p.is_dir() {
        let _ = fs::remove_dir_all(p);
    } else if p.exists() {
        let _ = fs::remove_file(p);
    }
}

fn depth(p: &Path) -> usize {
    p.components().count()
}

// --------------------------------------------------------------------------
// IPA handling
// --------------------------------------------------------------------------
pub struct AppInfo {
    pub path: PathBuf,
    pub name: String,
    pub bundle_id: String,
    pub version: String,
    pub executable: PathBuf,
}

pub fn read_app_info(app: &Path) -> Res<AppInfo> {
    let plist = app.join("Info.plist");
    if !plist.exists() {
        bail!("{} has no Info.plist", app.display());
    }
    let exe_name = plist_get(&plist, "CFBundleExecutable")
        .ok_or("Info.plist has no CFBundleExecutable")?;
    let bundle_id = plist_get(&plist, "CFBundleIdentifier").unwrap_or_else(|| "unknown".into());
    let name = plist_get(&plist, "CFBundleDisplayName")
        .or_else(|| plist_get(&plist, "CFBundleName"))
        .unwrap_or_else(|| exe_name.clone());
    let version = plist_get(&plist, "CFBundleShortVersionString").unwrap_or_else(|| "?".into());
    Ok(AppInfo {
        path: app.to_path_buf(),
        name,
        bundle_id,
        version,
        executable: app.join(exe_name),
    })
}

/// Unzip the IPA into `tmp` and return the `Payload/*.app` path.
pub fn extract_ipa(ipa: &Path, tmp: &Path) -> Res<PathBuf> {
    if !ipa.is_file() {
        bail!("{} not found", ipa.display());
    }
    if run("ditto", &["-x", "-k", s(ipa), s(tmp)]).is_err() {
        run("unzip", &["-q", "-o", s(ipa), "-d", s(tmp)])?;
    }
    let payload = tmp.join("Payload");
    let app = fs::read_dir(&payload)
        .map_err(|_| "this .ipa has no Payload folder")?
        .filter_map(|e| e.ok().map(|e| e.path()))
        .find(|p| p.extension().is_some_and(|x| x == "app"))
        .ok_or("no .app inside Payload/")?;
    Ok(app)
}

// --------------------------------------------------------------------------
// check
// --------------------------------------------------------------------------
/// What `check` finds in an IPA's main executable.
pub struct BinaryReport {
    pub platform: &'static str,
    pub encrypted: bool,
    pub padding: usize,
}

pub struct IpaReport {
    pub name: String,
    pub bundle_id: String,
    pub version: String,
    /// The main executable's report, or why it can't be read as an arm64 Mach-O.
    pub binary: Result<BinaryReport, String>,
}

pub fn inspect(ipa: &Path) -> Res<IpaReport> {
    let tmp = TempDir::new()?;
    let app = extract_ipa(ipa, &tmp.0)?;
    let info = read_app_info(&app)?;
    let data = fs::read(&info.executable)?;
    let binary = match MachO::parse(&data) {
        Ok(m) => Ok(BinaryReport {
            platform: macho::platform_name(m.platform()?),
            encrypted: m.is_encrypted()?,
            padding: m.header_padding()?,
        }),
        Err(e) => Err(e.to_string()),
    };
    Ok(IpaReport {
        name: info.name,
        bundle_id: info.bundle_id,
        version: info.version,
        binary,
    })
}

pub fn check(ipa: &Path) -> Res<()> {
    let r = inspect(ipa)?;
    println!("Name:       {}", r.name);
    println!("Bundle ID:  {}", r.bundle_id);
    println!("Version:    {}", r.version);
    match r.binary {
        Ok(b) => {
            println!("Platform:   {}", b.platform);
            println!("Arch:       arm64 ✔");
            println!(
                "Encrypted:  {}",
                if b.encrypted { "YES ✘ — needs a decrypted IPA" } else { "no ✔" }
            );
            println!("Padding:    {} bytes free in header", b.padding);
            println!(
                "\n{}",
                if b.encrypted { "Can't install: the main binary is FairPlay-encrypted." } else { "Looks installable." }
            );
        }
        Err(e) => println!("Main binary: {e}"),
    }
    Ok(())
}

// --------------------------------------------------------------------------
// install
// --------------------------------------------------------------------------
const DEFAULT_ENTITLEMENTS_SANDBOX: &str = r#"<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>com.apple.security.app-sandbox</key><true/>
    <key>com.apple.security.network.client</key><true/>
    <key>com.apple.security.network.server</key><true/>
    <key>com.apple.security.files.user-selected.read-write</key><true/>
    <key>com.apple.security.device.audio-input</key><true/>
    <key>com.apple.security.device.camera</key><true/>
    <key>com.apple.security.device.bluetooth</key><true/>
    <key>com.apple.security.device.usb</key><true/>
</dict>
</plist>
"#;

const DEFAULT_ENTITLEMENTS_NO_SANDBOX: &str = r#"<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>com.apple.security.get-task-allow</key><true/>
</dict>
</plist>
"#;

/// `log` receives each progress line; step headers start with "==> ".
pub fn install(o: &InstallOpts, log: &mut dyn FnMut(&str)) -> Res<PathBuf> {
    let tmp = TempDir::new()?;
    log("==> Unpacking IPA");
    let app = extract_ipa(&o.ipa, &tmp.0)?;
    let info = read_app_info(&app)?;
    log(&format!("    {} {} ({})", info.name, info.version, info.bundle_id));

    // --- 1. sanity checks on the main binary ---------------------------
    let main_data = fs::read(&info.executable)
        .map_err(|e| format!("can't read main executable {}: {e}", info.executable.display()))?;
    let main = MachO::parse(&main_data).map_err(|e| format!("main executable: {e}"))?;
    if main.is_encrypted()? && !o.force {
        bail!(
            "the app binary is FairPlay-encrypted (cryptid=1). Use a decrypted IPA \
             (or --force to try anyway — it won't launch)."
        );
    }

    // --- 2. strip iOS-only bits ----------------------------------------
    log("==> Cleaning bundle");
    let mut dirs = vec![];
    walk_dirs(&app, &mut dirs)?;
    for d in &dirs {
        if d.file_name().is_some_and(|n| n == "_CodeSignature") {
            remove_any(d);
        }
    }
    for junk in ["embedded.mobileprovision", "SC_Info", "iTunesMetadata.plist"] {
        remove_any(&app.join(junk));
    }
    if !o.keep_extensions {
        // App extensions / watch apps / app clips aren't needed to run the app
        // and are the most common reason ad-hoc signing fails.
        for d in ["PlugIns", "Extensions", "Watch", "AppClips"] {
            remove_any(&app.join(d));
        }
    }

    // --- 3. embed injected libraries -----------------------------------
    let mut install_names = vec![];
    if o.hide_titlebar {
        log("==> Embedding title bar helper");
        let fw_dir = app.join("Frameworks");
        fs::create_dir_all(&fw_dir)?;
        fs::write(fw_dir.join(HIDE_TITLEBAR_DYLIB), HIDE_TITLEBAR_BYTES)?;
        install_names.push(format!("@executable_path/Frameworks/{HIDE_TITLEBAR_DYLIB}"));
    }
    if !o.inject.is_empty() {
        log("==> Embedding injected libraries");
        let fw_dir = app.join("Frameworks");
        fs::create_dir_all(&fw_dir)?;
        for src in &o.inject {
            let fname = src.file_name().ok_or("bad --inject path")?.to_string_lossy().to_string();
            if src.is_dir() && fname.ends_with(".framework") {
                let stem = fname.trim_end_matches(".framework");
                copy_recursive(src, &fw_dir.join(&fname))?;
                install_names.push(format!("@executable_path/Frameworks/{fname}/{stem}"));
            } else if src.is_file() {
                fs::copy(src, fw_dir.join(&fname))?;
                install_names.push(format!("@executable_path/Frameworks/{fname}"));
            } else {
                bail!("--inject {}: not a .dylib file or .framework folder", src.display());
            }
            log(&format!("    + {fname}"));
        }
    }

    // --- 4. patch every Mach-O in the bundle ---------------------------
    log("==> Converting binaries to Mac Catalyst");
    let mut files = vec![];
    walk_files(&app, &mut files)?;
    let mut injected_paths: Vec<PathBuf> = o
        .inject
        .iter()
        .filter_map(|p| p.file_name().map(|n| app.join("Frameworks").join(n)))
        .collect();
    if o.hide_titlebar {
        injected_paths.push(app.join("Frameworks").join(HIDE_TITLEBAR_DYLIB));
    }
    let mut machos = vec![];
    let (mut patched, mut skipped) = (0, 0);
    for f in &files {
        let kind = macho_kind(f);
        if kind == Kind::Other {
            continue;
        }
        if injected_paths.iter().any(|ip| f.starts_with(ip)) {
            machos.push(f.clone()); // user-supplied, already built for macOS: sign only
            continue;
        }
        let rel = f.strip_prefix(&app).unwrap_or(f).display().to_string();
        let is_main = *f == info.executable;
        if kind == Kind::Thin32 {
            if is_main {
                bail!("the app is 32-bit only — it can't run on Apple Silicon");
            }
            log(&format!("    ! skipping 32-bit {rel}"));
            skipped += 1;
            continue;
        }
        let data = fs::read(f)?;
        let mut m = match MachO::parse(&data) {
            Ok(m) => m,
            Err(e) if !is_main => {
                log(&format!("    ! skipping {rel}: {e}"));
                skipped += 1;
                continue;
            }
            Err(e) => bail!("{rel}: {e}"),
        };
        let inject: &[String] = if is_main { &install_names } else { &[] };
        let rep = m.patch(inject, true).map_err(|e| format!("{rel}: {e}"))?;
        if rep.changed() || data.len() != m.data.len() {
            let mut perm = fs::metadata(f)?.permissions();
            #[allow(clippy::permissions_set_readonly_false)]
            perm.set_readonly(false);
            fs::set_permissions(f, perm)?;
            fs::write(f, &m.data)?;
            patched += 1;
        }
        machos.push(f.clone());
    }
    log(&format!("    {patched} binaries patched, {skipped} skipped"));

    // --- 5. Info.plist tweaks -------------------------------------------
    log("==> Updating Info.plist");
    let plist = app.join("Info.plist");
    plist_remove(&plist, "UISupportedDevices"); // device allow-list blocks launch
    plist_set(&plist, "UIDeviceFamily", "-json", "[1,2]")?; // Catalyst needs iPad family
    plist_set(&plist, "LSMinimumSystemVersion", "-string", "12.0")?;

    // --- 6. sign ----------------------------------------------------------
    log("==> Signing (ad-hoc)");
    let _ = run("xattr", &["-cr", s(&app)]);
    // innermost first: loose binaries, then bundles, then the app itself
    machos.retain(|p| *p != info.executable);
    machos.sort_by_key(|p| std::cmp::Reverse(depth(p)));
    for m in &machos {
        run("codesign", &["-f", "-s", "-", "--timestamp=none", s(m)])?;
    }
    let mut bundles = vec![];
    walk_dirs(&app, &mut bundles)?;
    bundles.retain(|d| {
        d.extension()
            .is_some_and(|x| x == "framework" || x == "appex" || x == "xpc")
    });
    bundles.sort_by_key(|p| std::cmp::Reverse(depth(p)));
    for b in &bundles {
        run("codesign", &["-f", "-s", "-", "--timestamp=none", s(b)])?;
    }
    let ent_path = match &o.entitlements {
        Some(p) => p.clone(),
        None => {
            let p = tmp.0.join("entitlements.plist");
            fs::write(
                &p,
                if o.sandbox { DEFAULT_ENTITLEMENTS_SANDBOX } else { DEFAULT_ENTITLEMENTS_NO_SANDBOX },
            )?;
            p
        }
    };
    run(
        "codesign",
        &["-f", "-s", "-", "--timestamp=none", "--entitlements", s(&ent_path), s(&app)],
    )?;

    // --- 7. move into place ----------------------------------------------
    log("==> Installing");
    fs::create_dir_all(&o.dest)?;
    let safe_name: String = info
        .name
        .chars()
        .map(|c| if c == '/' || c == ':' { '-' } else { c })
        .collect();
    let target = o.dest.join(format!("{safe_name}.app"));
    remove_any(&target);
    if fs::rename(&app, &target).is_err() {
        run("ditto", &[s(&app), s(&target)])?;
    }
    log("");
    log(&format!("✔ Installed {} → {}", info.name, target.display()));
    Ok(target)
}

// --------------------------------------------------------------------------
// list / run / remove
// --------------------------------------------------------------------------
pub fn installed(dest: &Path) -> Res<Vec<AppInfo>> {
    let mut v = vec![];
    if let Ok(rd) = fs::read_dir(dest) {
        for e in rd.flatten() {
            let p = e.path();
            if p.extension().is_some_and(|x| x == "app") {
                if let Ok(i) = read_app_info(&p) {
                    v.push(i);
                }
            }
        }
    }
    v.sort_by_key(|a| a.name.to_lowercase());
    Ok(v)
}

pub fn find_app(dest: &Path, query: &str) -> Res<AppInfo> {
    let q = query.to_lowercase();
    let apps = installed(dest)?;
    let exact = apps
        .iter()
        .position(|a| a.bundle_id.to_lowercase() == q || a.name.to_lowercase() == q);
    let idx = match exact {
        Some(i) => i,
        None => {
            let hits: Vec<usize> = apps
                .iter()
                .enumerate()
                .filter(|(_, a)| a.name.to_lowercase().contains(&q) || a.bundle_id.to_lowercase().contains(&q))
                .map(|(i, _)| i)
                .collect();
            match hits.as_slice() {
                [i] => *i,
                [] => bail!("no installed app matches \"{query}\" (see `paplay list`)"),
                _ => bail!("\"{query}\" matches several apps — be more specific"),
            }
        }
    };
    Ok(apps.into_iter().nth(idx).unwrap())
}

pub fn launch(app: &AppInfo) -> Res<()> {
    run("open", &[s(&app.path)])?;
    Ok(())
}

pub fn data_dir(bundle_id: &str) -> PathBuf {
    home().join("Library").join("Containers").join(bundle_id)
}

pub fn uninstall(app: &AppInfo, with_data: bool) -> Res<()> {
    fs::remove_dir_all(&app.path)?;
    println!("Removed {}", app.path.display());
    if with_data {
        let d = data_dir(&app.bundle_id);
        if d.exists() {
            fs::remove_dir_all(&d)?;
            println!("Removed app data {}", d.display());
        }
    }
    Ok(())
}
