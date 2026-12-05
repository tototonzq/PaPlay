//! PaPlay desktop app: Tauri commands over the std-only core in `macho` and `install`.
//! The frontend calls these through `invoke()` (see `src/services/`).

pub mod cli;
pub mod install;
pub mod macho;

use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, State};

/// Emitted once per progress line while `install_ipa` runs.
const INSTALL_PROGRESS_EVENT: &str = "install-progress";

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

/// The installed app at `path`. Only apps listed in the install folder are accepted, so a
/// command can never launch or delete an arbitrary folder the frontend names.
fn installed_app_at(dest: &Path, path: &str) -> Result<install::AppInfo, String> {
    let wanted = Path::new(path);
    install::installed(dest)
        .map_err(|e| e.to_string())?
        .into_iter()
        .find(|a| a.path == wanted)
        .ok_or_else(|| format!("{path} is not an app installed by PaPlay"))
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
    let result = blocking(move || {
        let mut log = |line: &str| {
            let _ = app.emit(INSTALL_PROGRESS_EVENT, InstallProgress { line: line.to_string() });
        };
        let target = install::install(&opts, &mut log).map_err(|e| e.to_string())?;
        install::read_app_info(&target)
            .map(InstalledApp::from)
            .map_err(|e| e.to_string())
    })
    .await;
    state.installing.store(false, Ordering::SeqCst);
    result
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
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_install_dir,
            set_install_dir,
            list_apps,
            inspect_ipa,
            install_ipa,
            launch_app,
            uninstall_app,
            app_version,
        ])
        .run(tauri::generate_context!())
        .expect("error while running PaPlay");
}
