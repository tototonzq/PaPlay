//! IPA -> runnable macOS .app (macOS / Apple Silicon only at runtime).
//!
//! Uses only tools that ship with macOS: `ditto`, `plutil`, `codesign`, `xattr`, `open`.

use crate::macho::{self, classify, Kind, MachO};
use plist::Value;
use std::error::Error;
use std::fs;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};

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
    /// Embed the helper with the title bar hidden (for apps whose top buttons get cut off).
    pub hide_titlebar: bool,
}

/// The helper that applies per-app settings at launch; built by build.rs.
const HELPER_DYLIB: &str = "PaPlayHelper.dylib";
const HELPER_BYTES: &[u8] = include_bytes!(concat!(env!("OUT_DIR"), "/PaPlayHelper.dylib"));
/// Names the title bar helper had before it became the settings helper (or the product was renamed).
const LEGACY_HELPER_DYLIBS: [&str; 2] = ["PaPlayHideTitlebar.dylib", "RustCoverHideTitlebar.dylib"];
/// Read by the helper at launch; sits at the bundle root next to Info.plist.
pub const SETTINGS_FILE: &str = "paplay-settings.json";
/// Same shape as `AppSettings` (src/settings.rs, which has a test pinning this string).
pub const HIDE_TITLEBAR_SETTINGS_JSON: &str =
    r#"{"windowWidth":null,"windowHeight":null,"hideTitlebar":true,"deviceModel":"default","orientation":"default"}"#;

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

pub(crate) fn home() -> PathBuf {
    std::env::var_os("HOME").map(PathBuf::from).unwrap_or_else(|| PathBuf::from("."))
}

// --------------------------------------------------------------------------
// temp dir that cleans itself up
// --------------------------------------------------------------------------
static TEMP_DIR_COUNTER: std::sync::atomic::AtomicUsize = std::sync::atomic::AtomicUsize::new(0);

pub struct TempDir(pub PathBuf);
impl TempDir {
    pub fn new() -> Res<Self> {
        let nanos = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)?
            .as_nanos();
        // The counter keeps two dirs made in the same clock tick (parallel threads) apart
        let n = TEMP_DIR_COUNTER.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
        let p = std::env::temp_dir().join(format!("paplay-{}-{nanos}-{n}", std::process::id()));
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

fn plist_get(plist: &Path, key: &str) -> Option<String> {
    run("plutil", &["-extract", key, "raw", "-o", "-", s(plist)])
        .ok()
        .map(|v| v.trim().to_string())
        .filter(|v| !v.is_empty())
}

struct InfoPlist {
    path: PathBuf,
    value: Option<Value>,
}

impl InfoPlist {
    fn read(path: PathBuf) -> Self {
        let value = Value::from_file(&path).ok();
        Self { path, value }
    }

    /// Read all common fields from one in-process parse of the XML or binary plist.
    fn get(&self, key: &str) -> Option<String> {
        let Some(root) = &self.value else {
            // Keep plutil's support for older formats for existing bundles.
            return self.path.exists().then(|| plist_get(&self.path, key)).flatten();
        };
        let value = key.split('.').try_fold(root, |value, part| match value {
            Value::Dictionary(values) => values.get(part),
            Value::Array(values) => values.get(part.parse::<usize>().ok()?),
            _ => None,
        })?;
        match value.as_string() {
            Some(value) => Some(value.trim()).filter(|value| !value.is_empty()).map(str::to_owned),
            // Preserve the raw formatting of non-string values accepted by plutil.
            None => plist_get(&self.path, key),
        }
    }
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
            let to = dst.join(e.file_name());
            let ft = e.file_type()?;
            if ft.is_symlink() {
                std::os::unix::fs::symlink(fs::read_link(e.path())?, to)?;
            } else if ft.is_dir() {
                copy_recursive(&e.path(), &to)?;
            } else {
                fs::copy(e.path(), to)?;
            }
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
    let plist = InfoPlist::read(plist);
    let exe_name = plist.get("CFBundleExecutable").ok_or("Info.plist has no CFBundleExecutable")?;
    // A path here (`/dev/zero`, `../x`) would make PaPlay read or patch a file outside the app
    if Path::new(&exe_name).file_name() != Some(exe_name.as_ref()) {
        bail!("CFBundleExecutable is not a plain file name: {exe_name:?}");
    }
    let bundle_id = plist.get("CFBundleIdentifier").unwrap_or_else(|| "unknown".into());
    let name = plist.get("CFBundleDisplayName")
        .or_else(|| plist.get("CFBundleName"))
        .unwrap_or_else(|| exe_name.clone());
    let version = plist.get("CFBundleShortVersionString").unwrap_or_else(|| "?".into());
    Ok(AppInfo {
        path: app.to_path_buf(),
        name,
        bundle_id,
        version,
        executable: app.join(exe_name),
    })
}

/// The main executable's bytes. Only a regular file is read: not a link, device or folder.
fn read_executable(info: &AppInfo) -> Res<Vec<u8>> {
    let path = &info.executable;
    let fail = |e: std::io::Error| format!("can't read main executable {}: {e}", path.display());
    if !fs::symlink_metadata(path).map_err(fail)?.is_file() {
        bail!("main executable {} is not a regular file", path.display());
    }
    Ok(fs::read(path).map_err(fail)?)
}

/// The app's home-screen icon as a standard PNG at most `max` pixels wide, or `None` when the
/// bundle has no icon PNG at its top level (some keep it only in Assets.car). iOS ships icons
/// in Apple's CgBI PNG variant, which web views can't decode, so `sips` re-encodes them.
pub fn app_icon_png(app: &Path, max: u32) -> Option<Vec<u8>> {
    use std::sync::atomic::{AtomicUsize, Ordering};
    static NEXT: AtomicUsize = AtomicUsize::new(0);

    let src = icon_file(app)?;
    let n = NEXT.fetch_add(1, Ordering::Relaxed);
    let out = std::env::temp_dir().join(format!("paplay-icon-{}-{n}.png", std::process::id()));
    let size = max.to_string();
    let converted = run("sips", &["-s", "format", "png", "-Z", &size, s(&src), "--out", s(&out)]);
    let bytes = converted.ok().and_then(|_| fs::read(&out).ok());
    let _ = fs::remove_file(&out);
    bytes
}

/// The largest PNG at the top of the bundle whose name starts with an icon name from
/// Info.plist (`AppIcon60x60` matches `AppIcon60x60@2x.png`).
fn icon_file(app: &Path) -> Option<PathBuf> {
    let plist = InfoPlist::read(app.join("Info.plist"));
    let mut prefixes: Vec<String> = [
        "CFBundleIcons.CFBundlePrimaryIcon.CFBundleIconName",
        "CFBundleIcons.CFBundlePrimaryIcon.CFBundleIconFiles.0",
        "CFBundleIcons~ipad.CFBundlePrimaryIcon.CFBundleIconFiles.0",
        "CFBundleIcons~ipad.CFBundlePrimaryIcon.CFBundleIconFiles.1",
        "CFBundleIconFiles.0",
        "CFBundleIconFile",
    ]
    .iter()
    .filter_map(|key| plist.get(key))
    .map(|name| name.trim_end_matches(".png").to_lowercase())
    .filter(|name| !name.is_empty())
    .collect();
    if prefixes.is_empty() {
        prefixes = vec!["appicon".into(), "icon".into()];
    }
    fs::read_dir(app)
        .ok()?
        .flatten()
        .filter(|e| e.file_type().is_ok_and(|t| t.is_file()))
        .filter_map(|e| {
            let name = e.file_name().to_string_lossy().to_lowercase();
            // After the prefix only a size/scale suffix may follow, so `icon` doesn't match `iconShare.png`
            let matches = name.ends_with(".png")
                && prefixes.iter().any(|p| {
                    name.strip_prefix(p.as_str())
                        .is_some_and(|rest| rest.starts_with(|c: char| !c.is_alphabetic()))
                });
            matches.then(|| (e.metadata().map(|m| m.len()).unwrap_or(0), e.path()))
        })
        .max_by_key(|(len, _)| *len)
        .map(|(_, path)| path)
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
        .find(|p| p.extension().is_some_and(|x| x == "app") && fs::symlink_metadata(p).is_ok_and(|m| m.is_dir()))
        .ok_or("no .app inside Payload/")?;
    check_symlinks(&fs::canonicalize(&app)?, tmp)?;
    Ok(app)
}

/// Rejects symlinks under `dir` unless resolving them stays inside `app` (a canonical path) at
/// every step, since PaPlay, plutil and codesign would follow them. Each step goes through the
/// filesystem because `..` after a link is not the textual parent, and a target that leaves the
/// bundle and comes back would point elsewhere once the app is renamed into place.
fn check_symlinks(app: &Path, dir: &Path) -> Res<()> {
    for e in fs::read_dir(dir)? {
        let p = e?.path();
        let md = fs::symlink_metadata(&p)?;
        if md.file_type().is_symlink() {
            let mut at = fs::canonicalize(dir)?;
            for c in fs::read_link(&p)?.components() {
                match fs::canonicalize(at.join(c)) {
                    Ok(next) if next.starts_with(app) => at = next,
                    _ => bail!("IPA contains a broken symlink or one pointing outside the app: {:?}", p.file_name().unwrap_or_default()),
                }
            }
        } else if md.is_dir() {
            check_symlinks(app, &p)?;
        }
    }
    Ok(())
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
    let (info, data) = match read_main_from_zip(ipa, &tmp.0.join("entries")) {
        Some(found) => found,
        None => {
            let app = extract_ipa(ipa, &tmp.0.join("full"))?;
            let info = read_app_info(&app)?;
            let data = read_executable(&info)?;
            (info, data)
        }
    };
    let binary = MachO::from_vec(data).map_err(|e| e.to_string()).and_then(|m| {
        Ok(BinaryReport {
            platform: macho::platform_name(m.platform().map_err(|e| e.to_string())?),
            encrypted: m.is_encrypted().map_err(|e| e.to_string())?,
            padding: m.header_padding().map_err(|e| e.to_string())?,
        })
    });
    Ok(IpaReport {
        name: info.name,
        bundle_id: info.bundle_id,
        version: info.version,
        binary,
    })
}

/// Reads Info.plist and the main executable straight out of the IPA without unpacking the
/// rest, which can be gigabytes. `None` whenever anything is unusual (no single app, odd names,
/// a symlink or non-Mach-O entry): the caller then unpacks it all, with the full checks.
fn read_main_from_zip(ipa: &Path, dir: &Path) -> Option<(AppInfo, Vec<u8>)> {
    if !ipa.is_file() {
        return None;
    }
    // Symlink entries need extract_ipa's check, so those IPAs take the full path
    let long_listing = run("unzip", &["-Z", s(ipa)]).ok()?;
    if long_listing.lines().any(|l| l.starts_with('l')) {
        return None;
    }
    let listing = run("unzip", &["-Z1", s(ipa)]).ok()?;
    let entries: Vec<&str> = listing.lines().collect();
    let mut apps = entries.iter().filter_map(|l| {
        let app = l.strip_prefix("Payload/")?.strip_suffix("/Info.plist")?;
        (!app.contains('/') && app.ends_with(".app")).then_some(app)
    });
    let app_name = apps.next()?;
    if apps.next().is_some() {
        return None;
    }
    let app = dir.join("Payload").join(app_name);
    fs::create_dir_all(&app).ok()?;
    unzip_entry(ipa, &format!("Payload/{}/Info.plist", zip_literal(app_name)), &app.join("Info.plist"))?;
    let info = read_app_info(&app).ok()?;
    let exe_name = info.executable.strip_prefix(&app).ok()?.to_str()?;
    let exe_entry = format!("Payload/{app_name}/{exe_name}");
    if exe_name.contains('/') || !entries.contains(&exe_entry.as_str()) {
        return None;
    }
    let exe_pattern = format!("Payload/{}/{}", zip_literal(app_name), zip_literal(exe_name));
    unzip_entry(ipa, &exe_pattern, &info.executable)?;
    let data = fs::read(&info.executable).ok()?;
    (classify(&data) != Kind::Other).then_some((info, data))
}

/// Writes one archive entry to `out`. `entry` is an unzip pattern (see `zip_literal`).
fn unzip_entry(ipa: &Path, entry: &str, out: &Path) -> Option<()> {
    let file = fs::File::create(out).ok()?;
    let status = Command::new("unzip")
        .args(["-p", s(ipa), entry])
        .stdout(file)
        .stderr(Stdio::null())
        .status()
        .ok()?;
    status.success().then_some(())
}

/// An archive name as an unzip pattern that matches only itself.
fn zip_literal(name: &str) -> String {
    let mut out = String::with_capacity(name.len());
    for c in name.chars() {
        if matches!(c, '[' | ']' | '*' | '?' | '\\') {
            out.push('\\');
        }
        out.push(c);
    }
    out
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

/// Where embedded libraries go inside the app, and how the executable refers to them.
const FRAMEWORKS_DIR: &str = "Frameworks";
const FRAMEWORKS_INSTALL_PREFIX: &str = "@executable_path/Frameworks";

/// Files the App Store adds that a Mac app doesn't need.
const STORE_ONLY_FILES: [&str; 3] = ["embedded.mobileprovision", "SC_Info", "iTunesMetadata.plist"];
/// App extensions, watch apps and app clips: not needed to run the app, and the most common
/// reason ad-hoc signing fails.
const EXTENSION_DIRS: [&str; 4] = ["PlugIns", "Extensions", "Watch", "AppClips"];
/// Nested bundles that are signed on their own before the app.
const SIGNED_BUNDLE_EXTENSIONS: [&str; 3] = ["framework", "appex", "xpc"];

/// `log` receives each progress line; step headers start with "==> ".
pub fn install(o: &InstallOpts, log: &mut dyn FnMut(&str)) -> Res<PathBuf> {
    let tmp = TempDir::new()?;
    log("==> Unpacking IPA");
    let app = extract_ipa(&o.ipa, &tmp.0)?;
    let info = read_app_info(&app)?;
    log(&format!("    {} {} ({})", info.name, info.version, info.bundle_id));
    check_main_executable(&info, o.force)?;

    log("==> Cleaning bundle");
    clean_bundle(&app, o.keep_extensions)?;

    let embedded = embed_libraries(&app, o, log)?;

    log("==> Converting binaries to Mac Catalyst");
    let machos = convert_binaries(&app, &info, &embedded, log)?;

    log("==> Updating Info.plist");
    update_info_plist(&app)?;

    log("==> Signing (ad-hoc)");
    let entitlements = entitlements_file(o, &tmp.0)?;
    sign_app(&app, &info, machos, &entitlements)?;

    log("==> Installing");
    let target = move_into_place(&app, &o.dest, &info, o.force)?;
    log("");
    log(&format!("✔ Installed {} → {}", info.name, target.display()));
    Ok(target)
}

/// Encrypted App Store binaries install fine but never launch, so they're refused unless forced.
fn check_main_executable(info: &AppInfo, force: bool) -> Res<()> {
    let data = read_executable(info)?;
    let main = MachO::from_vec(data).map_err(|e| format!("main executable: {e}"))?;
    if main.is_encrypted()? && !force {
        bail!(
            "the app binary is FairPlay-encrypted (cryptid=1). Use a decrypted IPA \
             (or --force to try anyway — it won't launch)."
        );
    }
    Ok(())
}

/// Removes old signatures, App Store files and (unless kept) app extensions.
fn clean_bundle(app: &Path, keep_extensions: bool) -> Res<()> {
    let mut dirs = vec![];
    walk_dirs(app, &mut dirs)?;
    for d in dirs.iter().filter(|d| d.file_name().is_some_and(|n| n == "_CodeSignature")) {
        remove_any(d);
    }
    for junk in STORE_ONLY_FILES {
        remove_any(&app.join(junk));
    }
    if !keep_extensions {
        for d in EXTENSION_DIRS {
            remove_any(&app.join(d));
        }
    }
    Ok(())
}

/// Libraries copied into the app's Frameworks folder.
struct EmbeddedLibraries {
    /// Install names the main executable gets weak load commands for.
    install_names: Vec<String>,
    /// Where they sit in the app; already built for macOS, so they're signed but not patched.
    paths: Vec<PathBuf>,
}

/// Copies the settings helper (when the title bar is hidden) and every `--inject` library into the app.
fn embed_libraries(app: &Path, o: &InstallOpts, log: &mut dyn FnMut(&str)) -> Res<EmbeddedLibraries> {
    let fw_dir = app.join(FRAMEWORKS_DIR);
    let mut embedded = EmbeddedLibraries { install_names: vec![], paths: vec![] };
    if o.hide_titlebar {
        log("==> Embedding title bar helper");
        fs::create_dir_all(&fw_dir)?;
        write_over_or_create(&fw_dir.join(HELPER_DYLIB), HELPER_BYTES)?;
        // Written before signing so the seal covers it
        write_over_or_create(&app.join(SETTINGS_FILE), HIDE_TITLEBAR_SETTINGS_JSON.as_bytes())?;
        embedded.install_names.push(helper_install_name());
        embedded.paths.push(fw_dir.join(HELPER_DYLIB));
    }
    if !o.inject.is_empty() {
        log("==> Embedding injected libraries");
        fs::create_dir_all(&fw_dir)?;
        for src in &o.inject {
            let fname = src.file_name().ok_or("bad --inject path")?.to_string_lossy().to_string();
            if src.is_dir() && fname.ends_with(".framework") {
                let stem = fname.trim_end_matches(".framework");
                copy_recursive(src, &fw_dir.join(&fname))?;
                embedded.install_names.push(format!("{FRAMEWORKS_INSTALL_PREFIX}/{fname}/{stem}"));
            } else if src.is_file() {
                fs::copy(src, fw_dir.join(&fname))?;
                embedded.install_names.push(format!("{FRAMEWORKS_INSTALL_PREFIX}/{fname}"));
            } else {
                bail!("--inject {}: not a .dylib file or .framework folder", src.display());
            }
            embedded.paths.push(fw_dir.join(&fname));
            log(&format!("    + {fname}"));
        }
    }
    Ok(embedded)
}

/// Patches every Mach-O in the app to Mac Catalyst (the main executable also gets the
/// embedded libraries' load commands). Returns every Mach-O to sign.
fn convert_binaries(
    app: &Path,
    info: &AppInfo,
    embedded: &EmbeddedLibraries,
    log: &mut dyn FnMut(&str),
) -> Res<Vec<PathBuf>> {
    let mut files = vec![];
    walk_files(app, &mut files)?;
    let mut machos = vec![];
    let (mut patched, mut skipped) = (0, 0);
    for f in &files {
        let kind = macho_kind(f);
        if kind == Kind::Other {
            continue;
        }
        if embedded.paths.iter().any(|p| f.starts_with(p)) {
            machos.push(f.clone());
            continue;
        }
        let rel = f.strip_prefix(app).unwrap_or(f).display().to_string();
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
        let original_len = data.len();
        let mut m = match MachO::from_vec(data) {
            Ok(m) => m,
            Err(e) if !is_main => {
                log(&format!("    ! skipping {rel}: {e}"));
                skipped += 1;
                continue;
            }
            Err(e) => bail!("{rel}: {e}"),
        };
        let inject: &[String] = if is_main { &embedded.install_names } else { &[] };
        let rep = m.patch(inject).map_err(|e| format!("{rel}: {e}"))?;
        // A fat binary thinned to arm64 changes size even when nothing else changed
        if rep.changed() || original_len != m.data.len() {
            write_over(f, &m.data)?;
            patched += 1;
        }
        machos.push(f.clone());
    }
    log(&format!("    {patched} binaries patched, {skipped} skipped"));
    Ok(machos)
}

/// Writes `data` to `path` even when the file came out of the IPA read-only.
fn write_over(path: &Path, data: &[u8]) -> Res<()> {
    let mut perm = fs::metadata(path)?.permissions();
    #[allow(clippy::permissions_set_readonly_false)]
    perm.set_readonly(false);
    fs::set_permissions(path, perm)?;
    fs::write(path, data)?;
    Ok(())
}

fn update_info_plist(app: &Path) -> Res<()> {
    let plist = app.join("Info.plist");
    plist_remove(&plist, "UISupportedDevices"); // device allow-list blocks launch
    plist_set(&plist, "UIDeviceFamily", "-json", "[1,2]")?; // Catalyst needs the iPad family
    plist_set(&plist, "LSMinimumSystemVersion", "-string", "12.0")?;
    Ok(())
}

/// The user's entitlements file, or the default one written into `tmp`.
fn entitlements_file(o: &InstallOpts, tmp: &Path) -> Res<PathBuf> {
    if let Some(p) = &o.entitlements {
        return Ok(p.clone());
    }
    let p = tmp.join("entitlements.plist");
    fs::write(&p, if o.sandbox { DEFAULT_ENTITLEMENTS_SANDBOX } else { DEFAULT_ENTITLEMENTS_NO_SANDBOX })?;
    Ok(p)
}

/// Signs ad-hoc, innermost first: loose binaries, then nested bundles, then the app itself
/// (whose signature covers the main executable) with the entitlements.
fn sign_app(app: &Path, info: &AppInfo, mut machos: Vec<PathBuf>, entitlements: &Path) -> Res<()> {
    let _ = run("xattr", &["-crs", s(app)]);
    let mut bundles = vec![];
    walk_dirs(app, &mut bundles)?;
    bundles.retain(|d| d.extension().is_some_and(|x| SIGNED_BUNDLE_EXTENSIONS.iter().any(|e| x == *e)));
    bundles.sort_by_key(|p| std::cmp::Reverse(depth(p)));
    // Signing a bundle signs its main executable, so signing that file on its own first
    // only hashes it twice (seconds for a large framework)
    let bundle_executables: Vec<PathBuf> = bundles.iter().filter_map(|b| bundle_executable(b)).collect();
    machos.retain(|p| *p != info.executable && !bundle_executables.contains(p));
    machos.sort_by_key(|p| std::cmp::Reverse(depth(p)));
    for m in &machos {
        codesign(m, None)?;
    }
    for b in &bundles {
        codesign(b, None)?;
    }
    codesign(app, Some(entitlements))
}

/// A flat bundle's main executable, named by CFBundleExecutable in its Info.plist.
/// Versioned frameworks (Info.plist under Resources/) give `None` and keep their own signing.
fn bundle_executable(bundle: &Path) -> Option<PathBuf> {
    plist_get(&bundle.join("Info.plist"), "CFBundleExecutable").map(|name| bundle.join(name))
}

fn helper_install_name() -> String {
    format!("{FRAMEWORKS_INSTALL_PREFIX}/{HELPER_DYLIB}")
}

fn codesign(path: &Path, entitlements: Option<&Path>) -> Res<()> {
    let mut args = vec!["-f", "-s", "-", "--timestamp=none"];
    if let Some(e) = entitlements {
        args.extend(["--entitlements", s(e)]);
    }
    args.push(s(path));
    run("codesign", &args)?;
    Ok(())
}

// --------------------------------------------------------------------------
// per-app settings
// --------------------------------------------------------------------------
/// True when the app still carries the old title bar helper from before per-app settings,
/// which hid the title bar unconditionally.
pub fn has_legacy_titlebar_helper(app: &Path) -> bool {
    LEGACY_HELPER_DYLIBS.iter().any(|n| app.join(FRAMEWORKS_DIR).join(n).exists())
}

/// What `apply_settings` has to do for an app.
#[derive(Debug, PartialEq, Eq)]
enum ApplyPlan {
    /// All-default settings on an app that never had the helper: only drop a stale settings file.
    Clear,
    /// Embed (or refresh) the helper, write the settings file and re-sign.
    Embed,
}

fn plan_apply(needs_helper: bool, has_helper: bool, has_legacy_helper: bool) -> ApplyPlan {
    if !needs_helper && !has_helper && !has_legacy_helper {
        ApplyPlan::Clear
    } else {
        ApplyPlan::Embed
    }
}

/// Makes an installed app use `settings_json` (the contents of `paplay-settings.json`) from
/// its next launch: writes the file, makes sure the helper that reads it is embedded and
/// loaded, then re-signs the app. `needs_helper` is false for all-default settings, in which
/// case an app that never had the helper is left untouched.
pub fn apply_settings(app: &AppInfo, settings_json: &str, needs_helper: bool) -> Res<()> {
    let fw_dir = app.path.join(FRAMEWORKS_DIR);
    let helper = fw_dir.join(HELPER_DYLIB);
    let legacy: Vec<PathBuf> = LEGACY_HELPER_DYLIBS.iter().map(|n| fw_dir.join(n)).filter(|p| p.exists()).collect();
    if plan_apply(needs_helper, helper.exists(), !legacy.is_empty()) == ApplyPlan::Clear {
        remove_any(&app.path.join(SETTINGS_FILE));
        return Ok(());
    }

    // A helper from an older PaPlay is replaced so every app gets the current behaviour
    let stale = fs::read(&helper).map_or(true, |b| b != HELPER_BYTES);
    if stale {
        fs::create_dir_all(&fw_dir)?;
        write_over_or_create(&helper, HELPER_BYTES)?;
        let _ = run("xattr", &["-c", s(&helper)]);
        codesign(&helper, None)?;
    }

    let backup = patch_executable(app)?;
    run_with_rollback(&app.executable, backup.as_ref().map(|(_, saved)| saved.as_path()), || {
        for p in &legacy {
            remove_any(p);
        }
        write_over_or_create(&app.path.join(SETTINGS_FILE), settings_json.as_bytes())?;
        resign_keeping_entitlements(&app.path)
    })
}

/// Runs `work`; when it fails, puts the saved copy of the executable back so the app is not
/// left with an executable whose signature no longer matches.
fn run_with_rollback(executable: &Path, saved: Option<&Path>, work: impl FnOnce() -> Res<()>) -> Res<()> {
    let finished = work();
    if let (Err(_), Some(saved)) = (&finished, saved) {
        if let Ok(original) = fs::read(saved) {
            let _ = write_over(executable, &original);
        }
    }
    finished
}

/// Replaces whatever is at `path` with a new file, so a symlink there is never written through.
fn write_over_or_create(path: &Path, data: &[u8]) -> Res<()> {
    let _ = fs::remove_file(path);
    Ok(fs::write(path, data)?)
}

/// Adds the helper's weak load command to the main executable unless it is already there.
/// Returns a copy of the original executable when it was changed, for rolling back.
fn patch_executable(app: &AppInfo) -> Res<Option<(TempDir, PathBuf)>> {
    let data = read_executable(app)?;
    let mut main = MachO::from_vec(data).map_err(|e| format!("main executable: {e}"))?;
    let rep = main.patch(&[helper_install_name()]).map_err(|e| format!("main executable: {e}"))?;
    if !rep.changed() {
        return Ok(None);
    }
    let dir = TempDir::new()?;
    let saved = dir.0.join("executable");
    fs::copy(&app.executable, &saved)?;
    write_over(&app.executable, &main.data)?;
    Ok(Some((dir, saved)))
}

/// Re-signs ad-hoc after the bundle changed. The entitlements come from the app's current
/// signature: without `--preserve-metadata` codesign drops them (and with them the sandbox).
fn resign_keeping_entitlements(app: &Path) -> Res<()> {
    let _ = run("xattr", &["-crs", s(app)]);
    run(
        "codesign",
        &["-f", "-s", "-", "--timestamp=none", "--preserve-metadata=entitlements", s(app)],
    )?;
    Ok(())
}

/// Moves the finished app to `<dest>/<name>.app`, replacing an older install of the same app
/// (or, when `force` is set, whatever app has that name).
fn move_into_place(app: &Path, dest: &Path, info: &AppInfo, force: bool) -> Res<PathBuf> {
    fs::create_dir_all(dest)?;
    let safe_name: String = info.name.chars().map(|c| if c == '/' || c == ':' { '-' } else { c }).collect();
    let target = dest.join(format!("{safe_name}.app"));
    if let Some(other) = plist_get(&target.join("Info.plist"), "CFBundleIdentifier") {
        if other != info.bundle_id && !force {
            bail!(
                "a different app named \"{safe_name}\" is already installed ({other}, this IPA is {}). \
                 Remove it first (or use --force to replace it).",
                info.bundle_id
            );
        }
    }
    let staged = dest.join(format!(".{safe_name}.app.paplay-new"));
    let old = dest.join(format!(".{safe_name}.app.paplay-old"));
    remove_any(&staged);
    if fs::rename(app, &staged).is_err() {
        let copied = run("ditto", &[s(app), s(&staged)]).and_then(|_| run("codesign", &["--verify", s(&staged)]));
        if let Err(e) = copied {
            remove_any(&staged);
            return Err(e);
        }
    }
    if target.exists() {
        remove_any(&old);
        if let Err(e) = fs::rename(&target, &old) {
            remove_any(&staged);
            return Err(e.into());
        }
    }
    if let Err(e) = fs::rename(&staged, &target) {
        let _ = fs::rename(&old, &target);
        remove_any(&staged);
        return Err(e.into());
    }
    remove_any(&old);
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
    v.sort_by_cached_key(|a| a.name.to_lowercase());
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

/// A reverse-DNS style id that can't climb out of `~/Library/Containers` when used as a folder name.
pub fn is_safe_bundle_id(id: &str) -> bool {
    !id.is_empty()
        && id
            .split('.')
            .all(|p| !p.is_empty() && p.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_'))
}

pub fn uninstall(app: &AppInfo, with_data: bool) -> Res<()> {
    if with_data && !is_safe_bundle_id(&app.bundle_id) {
        bail!("refusing to delete app data: unsafe bundle id {:?}", app.bundle_id);
    }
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

#[cfg(test)]
mod tests {
    use super::*;
    use crate::macho::tests::fake_ios;

    #[test]
    fn app_metadata_and_icon_selection_work_with_xml_and_binary_plists() {
        let tmp = TempDir::new().unwrap();
        let app = tmp.0.join("Demo.app");
        fs::create_dir(&app).unwrap();
        let path = app.join("Info.plist");
        let info = Value::from_reader_xml(br#"<plist version="1.0"><dict>
            <key>CFBundleExecutable</key><string>Demo</string>
            <key>CFBundleIdentifier</key><string>com.example.demo</string>
            <key>CFBundleDisplayName</key><string> </string>
            <key>CFBundleName</key><string>Demo Player</string>
            <key>CFBundleShortVersionString</key><string>1.2.3</string>
            <key>CFBundleIcons~ipad</key><dict>
                <key>CFBundlePrimaryIcon</key><dict>
                    <key>CFBundleIconFiles</key><array><string>Tablet.png</string></array>
                </dict>
            </dict>
        </dict></plist>"#.as_slice()).unwrap();
        fs::write(app.join("Tablet.png"), b"small").unwrap();
        fs::write(app.join("Tablet@2x.png"), b"bigger").unwrap();
        fs::write(app.join("TabletShare.png"), b"unrelated and bigger still").unwrap();

        for binary in [false, true] {
            if binary {
                info.to_file_binary(&path).unwrap();
            } else {
                info.to_file_xml(&path).unwrap();
            }
            let metadata = read_app_info(&app).unwrap();
            assert_eq!(metadata.name, "Demo Player");
            assert_eq!(metadata.bundle_id, "com.example.demo");
            assert_eq!(metadata.version, "1.2.3");
            assert_eq!(metadata.executable, app.join("Demo"));
            assert_eq!(icon_file(&app), Some(app.join("Tablet@2x.png")));
        }
    }

    /// A fake installed app (no Info.plist) whose executable is a synthetic iOS Mach-O.
    fn fake_app(tmp: &TempDir) -> (AppInfo, Vec<u8>) {
        let path = tmp.0.join("Demo.app");
        fs::create_dir_all(&path).unwrap();
        let original = fake_ios(0);
        fs::write(path.join("Demo"), &original).unwrap();
        let info = AppInfo {
            executable: path.join("Demo"),
            path,
            name: "Demo".into(),
            bundle_id: "com.example.demo".into(),
            version: "1".into(),
        };
        (info, original)
    }

    #[test]
    fn plan_apply_only_clears_when_nothing_ever_needed_the_helper() {
        assert_eq!(plan_apply(false, false, false), ApplyPlan::Clear);
        for (needs, helper, legacy) in
            [(true, false, false), (true, true, true), (false, true, false), (false, false, true), (false, true, true)]
        {
            assert_eq!(plan_apply(needs, helper, legacy), ApplyPlan::Embed, "{needs} {helper} {legacy}");
        }
    }

    #[test]
    fn default_settings_without_helper_remove_the_file_and_touch_nothing_else() {
        let tmp = TempDir::new().unwrap();
        let (app, original) = fake_app(&tmp);
        fs::write(app.path.join(SETTINGS_FILE), "{}").unwrap();
        // Would fail (no Info.plist to sign) if it tried to re-sign
        apply_settings(&app, "{}", false).unwrap();
        assert!(!app.path.join(SETTINGS_FILE).exists());
        assert!(!app.path.join(FRAMEWORKS_DIR).exists(), "no helper embedded");
        assert_eq!(fs::read(&app.executable).unwrap(), original, "executable untouched");
        // Nothing to remove the second time is fine too
        apply_settings(&app, "{}", false).unwrap();
    }

    #[test]
    fn failed_work_puts_the_original_executable_back() {
        let tmp = TempDir::new().unwrap();
        let exe = tmp.0.join("exe");
        let saved = tmp.0.join("saved");
        fs::write(&exe, b"patched").unwrap();
        fs::write(&saved, b"original").unwrap();
        let err = run_with_rollback(&exe, Some(&saved), || Err("codesign failed".into())).unwrap_err();
        assert_eq!(err.to_string(), "codesign failed");
        assert_eq!(fs::read(&exe).unwrap(), b"original");
    }

    #[test]
    fn successful_work_or_no_backup_leaves_the_executable_alone() {
        let tmp = TempDir::new().unwrap();
        let exe = tmp.0.join("exe");
        let saved = tmp.0.join("saved");
        fs::write(&exe, b"patched").unwrap();
        fs::write(&saved, b"original").unwrap();
        run_with_rollback(&exe, Some(&saved), || Ok(())).unwrap();
        assert_eq!(fs::read(&exe).unwrap(), b"patched");
        assert!(run_with_rollback(&exe, None, || Err("boom".into())).is_err());
        assert_eq!(fs::read(&exe).unwrap(), b"patched");
        // A missing backup file must not clobber or panic
        assert!(run_with_rollback(&exe, Some(&tmp.0.join("gone")), || Err("boom".into())).is_err());
        assert_eq!(fs::read(&exe).unwrap(), b"patched");
    }

    /// End to end: the helper gets embedded and the executable patched, then re-signing the
    /// fake app (no Info.plist) fails, and the executable must be back to its original bytes.
    #[cfg(target_os = "macos")]
    #[test]
    fn apply_settings_restores_the_executable_when_resigning_fails() {
        let tmp = TempDir::new().unwrap();
        let (app, original) = fake_app(&tmp);
        let err = apply_settings(&app, "{}", true).unwrap_err();
        assert!(err.to_string().contains("codesign"), "{err}");
        assert_eq!(fs::read(&app.executable).unwrap(), original);
    }

    #[test]
    fn patch_executable_adds_the_helper_once_and_keeps_a_backup() {
        let tmp = TempDir::new().unwrap();
        let (app, original) = fake_app(&tmp);
        let (_keep, saved) = patch_executable(&app).unwrap().expect("first patch changes the file");
        assert_eq!(fs::read(&saved).unwrap(), original);
        let patched = MachO::parse(&fs::read(&app.executable).unwrap()).unwrap();
        assert!(patched.dylibs().unwrap().iter().any(|(_, n)| *n == helper_install_name()));
        assert!(patch_executable(&app).unwrap().is_none(), "second patch is a no-op");
    }

    #[test]
    fn symlinks_must_stay_inside_the_app_at_every_step() {
        use std::os::unix::fs::symlink;
        let tmp = TempDir::new().unwrap();
        let app = tmp.0.join("Payload/A.app");
        let fw = app.join("Frameworks/F.framework");
        fs::create_dir_all(fw.join("Versions/A")).unwrap();
        fs::write(fw.join("Versions/A/F"), "x").unwrap();
        fs::write(tmp.0.join("canary"), "x").unwrap();
        symlink("A", fw.join("Versions/Current")).unwrap();
        symlink("Versions/Current/F", fw.join("F")).unwrap();
        let root = fs::canonicalize(&app).unwrap();
        check_symlinks(&root, &tmp.0).unwrap();

        symlink(".", app.join("here")).unwrap();
        for bad in ["here/here/../../canary", "../A.app/Frameworks", "/etc/hosts", "missing", SETTINGS_FILE] {
            let link = app.join(SETTINGS_FILE);
            symlink(bad, &link).unwrap();
            assert!(check_symlinks(&root, &tmp.0).is_err(), "{bad}");
            fs::remove_file(link).unwrap();
        }
        // PaPlay's own writes replace a link instead of following it
        symlink(tmp.0.join("canary"), app.join(SETTINGS_FILE)).unwrap();
        write_over_or_create(&app.join(SETTINGS_FILE), b"new").unwrap();
        assert_eq!(fs::read(tmp.0.join("canary")).unwrap(), b"x");
    }

    #[test]
    fn zip_literal_escapes_unzip_wildcards() {
        assert_eq!(zip_literal("My App.app"), "My App.app");
        assert_eq!(zip_literal("A[1]*?.app"), "A\\[1\\]\\*\\?.app");
        assert_eq!(zip_literal("a\\b"), "a\\\\b");
    }

    #[test]
    fn bundle_id_safety() {
        for ok in ["com.example.demo", "a-b_c.d"] {
            assert!(is_safe_bundle_id(ok), "{ok}");
        }
        for bad in ["", "..", "../a", "/x", "a..b", ".a"] {
            assert!(!is_safe_bundle_id(bad), "{bad}");
        }
    }
}
