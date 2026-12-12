//! PaPlay desktop app: Tauri commands over the std-only core in `macho` and `install`.
//! The frontend calls these through `invoke()` (see `src/services/`).

pub mod cli;
pub mod install;
pub mod macho;
pub mod settings;
pub mod sources;

use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex, MutexGuard, PoisonError};
use settings::AppSettings;
use tauri::{AppHandle, Emitter, Manager, State};

/// Emitted once per progress line while `install_ipa` runs.
const INSTALL_PROGRESS_EVENT: &str = "install-progress";
/// Emitted while `download_source_app` runs.
const DOWNLOAD_PROGRESS_EVENT: &str = "source-download-progress";

// --------------------------------------------------------------------------
// state and config ({APP_CONFIG}/config.json)
// --------------------------------------------------------------------------
#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
struct AppConfig {
    /// Where apps are installed; `None` means `~/Applications/PaPlay`.
    install_dir: Option<String>,
}

struct AppState {
    config: Mutex<AppConfig>,
    /// Set while `install_ipa` runs: installs share one progress event, so only one at a time.
    installing: AtomicBool,
    /// Apps each source listed when last fetched: the only URLs that can be downloaded.
    catalogs: Mutex<HashMap<String, Vec<sources::SourceApp>>>,
    /// The running download's cancel flag; `Some` also means no other may start.
    download: Mutex<Option<Arc<AtomicBool>>>,
}

fn lock<T>(mutex: &Mutex<T>) -> MutexGuard<'_, T> {
    mutex.lock().unwrap_or_else(PoisonError::into_inner)
}

impl AppState {
    fn install_dir(&self) -> PathBuf {
        let config = self.config.lock().unwrap_or_else(|e| e.into_inner());
        config
            .install_dir
            .as_ref()
            .map(PathBuf::from)
            .unwrap_or_else(install::default_dest)
    }
}

fn config_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_config_dir().map_err(|e| e.to_string())?;
    Ok(dir.join("config.json"))
}

fn load_app_config(app: &AppHandle) -> AppConfig {
    config_path(app)
        .ok()
        .and_then(|p| std::fs::read_to_string(p).ok())
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default()
}

fn save_app_config(app: &AppHandle, config: &AppConfig) -> Result<(), String> {
    let path = config_path(app)?;
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir).map_err(|e| format!("Couldn't create {}: {e}", dir.display()))?;
    }
    let json = serde_json::to_string_pretty(config).map_err(|e| e.to_string())?;
    std::fs::write(&path, json).map_err(|e| format!("Couldn't save settings: {e}"))
}

// --------------------------------------------------------------------------
// data sent to the frontend (camelCase, see src/types/app.ts)
// --------------------------------------------------------------------------
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InstalledApp {
    name: String,
    bundle_id: String,
    version: String,
    path: String,
    data_dir: String,
    has_data: bool,
}

impl From<install::AppInfo> for InstalledApp {
    fn from(info: install::AppInfo) -> Self {
        let data_dir = install::data_dir(&info.bundle_id);
        // An unsafe id never offers its data for deletion: uninstall would refuse it anyway
        let has_data = install::is_safe_bundle_id(&info.bundle_id) && data_dir.is_dir();
        InstalledApp {
            name: info.name,
            bundle_id: info.bundle_id,
            version: info.version,
            path: info.path.to_string_lossy().into_owned(),
            has_data,
            data_dir: data_dir.to_string_lossy().into_owned(),
        }
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct IpaInfo {
    path: String,
    name: String,
    bundle_id: String,
    version: String,
    platform: Option<String>,
    encrypted: Option<bool>,
    padding: Option<usize>,
    /// Set when the main executable can't be installed at all (not arm64, 32-bit, …).
    binary_error: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InstallRequest {
    ipa: String,
    #[serde(default)]
    inject: Vec<String>,
    #[serde(default)]
    keep_extensions: bool,
    #[serde(default = "default_true")]
    sandbox: bool,
    entitlements: Option<String>,
    #[serde(default)]
    force: bool,
    #[serde(default)]
    hide_titlebar: bool,
}

fn default_true() -> bool {
    true
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InstallDirInfo {
    path: String,
    is_default: bool,
}

#[derive(Debug, Clone, Serialize)]
struct InstallProgress {
    line: String,
}

#[derive(Debug, Clone, Serialize)]
struct DownloadProgress {
    url: String,
    received: u64,
    total: Option<u64>,
}

// --------------------------------------------------------------------------
// helpers
// --------------------------------------------------------------------------
/// Runs disk and process work off the async runtime's threads.
async fn blocking<T: Send + 'static>(
    work: impl FnOnce() -> Result<T, String> + Send + 'static,
) -> Result<T, String> {
    tauri::async_runtime::spawn_blocking(work)
        .await
        .map_err(|e| format!("Background task failed: {e}"))?
}

/// The installed app at `path`. Only a real `.app` directly inside the install folder is
/// accepted, so a command can never launch or delete an arbitrary folder the frontend names.
/// Read only that app's metadata instead of enumerating every installed app for each action.
fn installed_app_at(dest: &Path, path: &str) -> Result<install::AppInfo, String> {
    let app = app_in_dest(dest, path)?;
    install::read_app_info(&app).map_err(|e| e.to_string())
}

/// `path` when it is a real `.app` directly inside the install folder.
fn app_in_dest(dest: &Path, path: &str) -> Result<PathBuf, String> {
    let p = PathBuf::from(path);
    let is_app = p.extension().is_some_and(|x| x == "app")
        && p.parent() == Some(dest)
        && std::fs::symlink_metadata(&p).is_ok_and(|m| m.is_dir());
    if is_app {
        Ok(p)
    } else {
        Err(format!("{path} is not an app installed by PaPlay"))
    }
}

fn base64(bytes: &[u8]) -> String {
    const ABC: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(bytes.len().div_ceil(3) * 4);
    for chunk in bytes.chunks(3) {
        let n = chunk.iter().enumerate().fold(0u32, |n, (i, &b)| n | (b as u32) << (16 - 8 * i));
        for i in 0..4 {
            if i <= chunk.len() {
                out.push(ABC[(n >> (18 - 6 * i) & 63) as usize] as char);
            } else {
                out.push('=');
            }
        }
    }
    out
}

fn install_dir_info(state: &AppState) -> InstallDirInfo {
    let is_default = state
        .config
        .lock()
        .map(|c| c.install_dir.is_none())
        .unwrap_or(true);
    InstallDirInfo {
        path: state.install_dir().to_string_lossy().into_owned(),
        is_default,
    }
}

// --------------------------------------------------------------------------
// commands
// --------------------------------------------------------------------------
#[tauri::command]
fn get_install_dir(state: State<'_, AppState>) -> InstallDirInfo {
    // "Show in Finder" needs the folder to exist
    let _ = std::fs::create_dir_all(state.install_dir());
    install_dir_info(&state)
}

/// `None` goes back to the default folder.
#[tauri::command]
fn set_install_dir(
    app: AppHandle,
    state: State<'_, AppState>,
    path: Option<String>,
) -> Result<InstallDirInfo, String> {
    if let Some(p) = &path {
        if !Path::new(p).is_absolute() {
            return Err("Choose a full folder path".into());
        }
    }
    let mut config = state.config.lock().map_err(|e| e.to_string())?;
    let mut next = config.clone();
    next.install_dir = path;
    save_app_config(&app, &next)?;
    *config = next;
    drop(config);
    let _ = std::fs::create_dir_all(state.install_dir());
    Ok(install_dir_info(&state))
}

#[tauri::command]
async fn list_apps(state: State<'_, AppState>) -> Result<Vec<InstalledApp>, String> {
    let dest = state.install_dir();
    blocking(move || {
        install::installed(&dest)
            .map(|apps| apps.into_iter().map(InstalledApp::from).collect())
            .map_err(|e| e.to_string())
    })
    .await
}

/// The app's own icon as a `data:image/png` URL, or `None` to fall back to a letter avatar.
#[tauri::command]
async fn app_icon(state: State<'_, AppState>, path: String) -> Result<Option<String>, String> {
    let dest = state.install_dir();
    blocking(move || {
        let app = app_in_dest(&dest, &path)?;
        Ok(install::app_icon_png(&app, 128).map(|png| format!("data:image/png;base64,{}", base64(&png))))
    })
    .await
}

#[tauri::command]
async fn inspect_ipa(path: String) -> Result<IpaInfo, String> {
    blocking(move || {
        let report = install::inspect(Path::new(&path)).map_err(|e| e.to_string())?;
        let (platform, encrypted, padding, binary_error) = match report.binary {
            Ok(b) => (Some(b.platform.to_string()), Some(b.encrypted), Some(b.padding), None),
            Err(e) => (None, None, None, Some(e)),
        };
        Ok(IpaInfo {
            path,
            name: report.name,
            bundle_id: report.bundle_id,
            version: report.version,
            platform,
            encrypted,
            padding,
            binary_error,
        })
    })
    .await
}

#[tauri::command]
async fn install_ipa(
    app: AppHandle,
    state: State<'_, AppState>,
    request: InstallRequest,
) -> Result<InstalledApp, String> {
    if state.installing.swap(true, Ordering::SeqCst) {
        return Err("Another install is still running".into());
    }
    let opts = install::InstallOpts {
        ipa: PathBuf::from(request.ipa),
        dest: state.install_dir(),
        inject: request.inject.into_iter().map(PathBuf::from).collect(),
        keep_extensions: request.keep_extensions,
        sandbox: request.sandbox,
        entitlements: request.entitlements.map(PathBuf::from),
        force: request.force,
        hide_titlebar: request.hide_titlebar,
    };
    let hide_titlebar = request.hide_titlebar;
    let settings_dir = settings::settings_dir();
    let result = blocking(move || {
        let mut log = |line: &str| {
            let _ = app.emit(INSTALL_PROGRESS_EVENT, InstallProgress { line: line.to_string() });
        };
        let target = install::install(&opts, &mut log).map_err(|e| e.to_string())?;
        let info = install::read_app_info(&target).map_err(|e| e.to_string())?;
        settings::restore_after_install(&settings_dir, &info, hide_titlebar, &mut log);
        Ok(InstalledApp::from(info))
    })
    .await;
    state.installing.store(false, Ordering::SeqCst);
    result
}

/// The saved settings of an installed app, or what it does without any (see `settings::current`).
#[tauri::command]
async fn get_app_settings(state: State<'_, AppState>, path: String) -> Result<AppSettings, String> {
    let dest = state.install_dir();
    blocking(move || {
        let info = installed_app_at(&dest, &path)?;
        Ok(settings::current(&settings::settings_dir(), &info))
    })
    .await
}

/// Saves the settings and writes them into the app, restarting it if it is running so they apply.
#[tauri::command]
async fn set_app_settings(
    state: State<'_, AppState>,
    path: String,
    settings: AppSettings,
) -> Result<(), String> {
    settings.validate()?;
    let dest = state.install_dir();
    blocking(move || {
        let info = installed_app_at(&dest, &path)?;
        settings::update(&settings::settings_dir(), &info, &settings)?;
        install::restart_if_running(&info).map_err(|e| e.to_string())
    })
    .await
}

#[tauri::command]
async fn launch_app(state: State<'_, AppState>, path: String) -> Result<(), String> {
    let dest = state.install_dir();
    blocking(move || {
        let app = installed_app_at(&dest, &path)?;
        install::launch(&app).map_err(|e| e.to_string())
    })
    .await
}

#[tauri::command]
async fn uninstall_app(
    state: State<'_, AppState>,
    path: String,
    with_data: bool,
) -> Result<(), String> {
    let dest = state.install_dir();
    blocking(move || {
        let app = installed_app_at(&dest, &path)?;
        install::uninstall(&app, with_data).map_err(|e| e.to_string())
    })
    .await
}

#[tauri::command]
fn app_version() -> &'static str {
    env!("CARGO_PKG_VERSION")
}

/// Shows the light or dark Dock icon while PaPlay runs; after quitting it is the bundle's again.
#[tauri::command]
fn set_dock_icon(app: AppHandle, dark: bool) -> Result<(), String> {
    #[cfg(target_os = "macos")]
    app.run_on_main_thread(move || {
        use objc2::{AllocAnyThread, MainThreadMarker};
        use objc2_app_kit::{NSApplication, NSImage};
        use objc2_foundation::NSData;

        let png: &[u8] = if dark {
            include_bytes!("../icons/dock-dark.png")
        } else {
            include_bytes!("../icons/dock-light.png")
        };
        let Some(mtm) = MainThreadMarker::new() else { return };
        if let Some(image) = NSImage::initWithData(NSImage::alloc(), &NSData::with_bytes(png)) {
            // SAFETY: on the main thread, with a real image (not None)
            unsafe { NSApplication::sharedApplication(mtm).setApplicationIconImage(Some(&image)) };
        }
    })
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn list_sources() -> Result<Vec<String>, String> {
    sources::list(&settings::config_dir())
}

#[tauri::command]
fn add_source(url: String) -> Result<Vec<String>, String> {
    sources::add(&settings::config_dir(), &url)
}

#[tauri::command]
fn remove_source(state: State<'_, AppState>, url: String) -> Result<Vec<String>, String> {
    let urls = sources::remove(&settings::config_dir(), &url)?;
    lock(&state.catalogs).remove(&url);
    Ok(urls)
}

/// The apps of one of the user's sources.
#[tauri::command]
async fn fetch_source(state: State<'_, AppState>, url: String) -> Result<sources::Catalog, String> {
    if !sources::list(&settings::config_dir())?.contains(&url) {
        return Err("That source is not in your list".into());
    }
    let wanted = url.clone();
    let catalog = blocking(move || sources::fetch(&wanted)).await?;
    lock(&state.catalogs).insert(url, catalog.apps.clone());
    Ok(catalog)
}

fn downloads_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_cache_dir().map_err(|e| e.to_string())?;
    Ok(dir.join("downloads"))
}

/// Downloads an IPA that `source` listed; returns its path, or `None` when cancelled.
#[tauri::command]
async fn download_source_app(
    app: AppHandle,
    state: State<'_, AppState>,
    source: String,
    url: String,
) -> Result<Option<String>, String> {
    let listed = lock(&state.catalogs)
        .get(&source)
        .is_some_and(|apps| apps.iter().any(|a| a.download_url == url));
    if !listed {
        return Err("That app is not in the source; reload it and try again".into());
    }
    let dir = downloads_dir(&app)?;
    let cancel = Arc::new(AtomicBool::new(false));
    {
        let mut running = lock(&state.download);
        if running.is_some() {
            return Err("Another download is still running".into());
        }
        *running = Some(cancel.clone());
    }
    let result = blocking(move || {
        let mut progress = |received, total| {
            let _ = app.emit(DOWNLOAD_PROGRESS_EVENT, DownloadProgress { url: url.clone(), received, total });
        };
        let path = sources::download(&url, &dir, &cancel, &mut progress)?;
        Ok(path.map(|p| p.to_string_lossy().into_owned()))
    })
    .await;
    *lock(&state.download) = None;
    result
}

#[tauri::command]
fn cancel_source_download(state: State<'_, AppState>) {
    if let Some(cancel) = lock(&state.download).as_ref() {
        cancel.store(true, Ordering::SeqCst);
    }
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let config = load_app_config(app.handle());
            // Apps installed before the rename move to the new default folder
            if config.install_dir.is_none() {
                install::migrate_legacy_dest();
            }
            app.manage(AppState {
                config: Mutex::new(config),
                installing: AtomicBool::new(false),
                catalogs: Mutex::default(),
                download: Mutex::default(),
            });
            if let Ok(dir) = downloads_dir(app.handle()) {
                sources::clean_downloads(&dir);
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_install_dir,
            set_install_dir,
            list_apps,
            app_icon,
            inspect_ipa,
            install_ipa,
            launch_app,
            uninstall_app,
            get_app_settings,
            set_app_settings,
            app_version,
            set_dock_icon,
            list_sources,
            add_source,
            remove_source,
            fetch_source,
            download_source_app,
            cancel_source_download,
        ])
        .run(tauri::generate_context!())
        .expect("error while running PaPlay");
}

#[cfg(test)]
mod tests {
    use super::{app_in_dest, base64, installed_app_at};
    use crate::install::TempDir;
    use std::{fs, path::Path};

    fn write_test_app(path: &Path, name: &str) {
        fs::create_dir_all(path).unwrap();
        fs::write(
            path.join("Info.plist"),
            format!(
                r#"<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>{name}</string>
<key>CFBundleIdentifier</key><string>com.example.{name}</string>
<key>CFBundleName</key><string>{name}</string>
</dict></plist>"#
            ),
        )
        .unwrap();
    }

    #[test]
    fn base64_matches_rfc4648() {
        for (raw, enc) in [("", ""), ("f", "Zg=="), ("fo", "Zm8="), ("foo", "Zm9v"), ("foobar", "Zm9vYmFy")] {
            assert_eq!(base64(raw.as_bytes()), enc, "{raw}");
        }
    }

    #[test]
    fn app_in_dest_rejects_paths_outside_the_install_folder() {
        let dest = Path::new("/nonexistent-paplay-dest");
        for bad in ["/etc", "/nonexistent-paplay-dest/A.txt", "/nonexistent-paplay-dest/x/A.app", "/other/A.app"] {
            assert!(app_in_dest(dest, bad).is_err(), "{bad}");
        }
    }

    #[test]
    fn installed_app_at_reads_a_direct_child_and_rejects_other_paths() {
        let tmp = TempDir::new().unwrap();
        let dest = tmp.0.join("installed");
        let direct = dest.join("Direct.app");
        write_test_app(&direct, "Direct");

        let info = installed_app_at(&dest, direct.to_str().unwrap()).unwrap();
        assert_eq!(info.path, direct);
        assert_eq!(info.name, "Direct");

        let outside = tmp.0.join("Outside.app");
        write_test_app(&outside, "Outside");
        let nested = dest.join("folder/Nested.app");
        write_test_app(&nested, "Nested");
        let not_app = dest.join("NotApp");
        write_test_app(&not_app, "NotApp");

        for bad in [&outside, &nested, &not_app, &dest.join("Missing.app")] {
            assert!(installed_app_at(&dest, bad.to_str().unwrap()).is_err(), "{}", bad.display());
        }

        #[cfg(unix)]
        {
            let linked = dest.join("Linked.app");
            std::os::unix::fs::symlink(&outside, &linked).unwrap();
            assert!(installed_app_at(&dest, linked.to_str().unwrap()).is_err());
        }
    }
}
