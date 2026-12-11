//! Per-app settings: what the user chose in the app's menu, kept in PaPlay's config folder
//! (`<config>/app-settings/<bundleId>.json`). That copy is the source of truth; the one in the
//! app bundle (`paplay-settings.json`, see `install::apply_settings`) is derived from it.

use crate::install::{self, is_safe_bundle_id, AppInfo};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};

/// Smallest and largest window side the helper is asked to use, in points.
const WINDOW_SIDE_RANGE: std::ops::RangeInclusive<u32> = 200..=10_000;

/// Keys a binding can name (physical keys; Command and Escape are left to the system). The
/// helper's key table and the settings dialog use the same names.
const KEY_NAMES: &[&str] = &[
    "a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l", "m", "n", "o", "p", "q", "r", "s",
    "t", "u", "v", "w", "x", "y", "z", "0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "space",
    "return", "tab", "delete", "shift", "control", "option", "up", "down", "left", "right",
    "minus", "equal", "leftbracket", "rightbracket", "backslash", "semicolon", "quote", "comma",
    "period", "slash", "grave",
];

/// More fingers than anyone has, and still a small settings file.
const MAX_BINDINGS: usize = 32;

/// Coordinates are in permille of the app window.
const PERMILLE_MAX: u32 = 1000;

/// Tauri's bundle identifier (`identifier` in tauri.conf.json, which a test keeps in step).
pub const APP_IDENTIFIER: &str = "com.paplay.app";

/// Which device the app should believe it runs on.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum DeviceModel {
    #[default]
    Default,
    Iphone,
    Ipad,
}

/// Which window orientation the app should be held to.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Orientation {
    #[default]
    Default,
    Portrait,
    Landscape,
}

/// Holding `key` holds a touch at `x`/`y`, in permille of the app window from its top left.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct KeyBinding {
    pub key: String,
    pub x: u32,
    pub y: u32,
}

/// Field names and values are what the helper dylib reads; keep them in step with it.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct AppSettings {
    /// Window size in points; both or neither.
    pub window_width: Option<u32>,
    pub window_height: Option<u32>,
    pub hide_titlebar: bool,
    pub device_model: DeviceModel,
    pub orientation: Orientation,
    /// Keyboard controls; left out of the JSON when there are none.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub keymap: Vec<KeyBinding>,
}

impl DeviceModel {
    /// The names `--device` and the saved JSON use.
    pub fn parse(name: &str) -> Result<Self, String> {
        match name {
            "default" => Ok(Self::Default),
            "iphone" => Ok(Self::Iphone),
            "ipad" => Ok(Self::Ipad),
            other => Err(format!("unknown device {other:?} (use default, iphone or ipad)")),
        }
    }
}

impl Orientation {
    /// The names `--orientation` and the saved JSON use.
    pub fn parse(name: &str) -> Result<Self, String> {
        match name {
            "default" => Ok(Self::Default),
            "portrait" => Ok(Self::Portrait),
            "landscape" => Ok(Self::Landscape),
            other => Err(format!("unknown orientation {other:?} (use default, portrait or landscape)")),
        }
    }

    /// The name the saved JSON and `paplay settings` use.
    pub fn name(self) -> &'static str {
        match self {
            Self::Default => "default",
            Self::Portrait => "portrait",
            Self::Landscape => "landscape",
        }
    }
}

impl AppSettings {
    pub fn validate(&self) -> Result<(), String> {
        self.validate_window_size()?;
        self.validate_keymap()
    }

    fn validate_window_size(&self) -> Result<(), String> {
        match (self.window_width, self.window_height) {
            (None, None) => Ok(()),
            (Some(w), Some(h)) => {
                for (label, side) in [("width", w), ("height", h)] {
                    if !WINDOW_SIDE_RANGE.contains(&side) {
                        return Err(format!(
                            "Window {label} must be between {} and {} (got {side})",
                            WINDOW_SIDE_RANGE.start(),
                            WINDOW_SIDE_RANGE.end()
                        ));
                    }
                }
                Ok(())
            }
            _ => Err("Set both window width and height, or leave both empty".into()),
        }
    }

    fn validate_keymap(&self) -> Result<(), String> {
        if self.keymap.len() > MAX_BINDINGS {
            return Err(format!("Too many key bindings ({}, at most {MAX_BINDINGS})", self.keymap.len()));
        }
        for (i, binding) in self.keymap.iter().enumerate() {
            let KeyBinding { key, x, y } = binding;
            if !KEY_NAMES.contains(&key.as_str()) {
                return Err(format!("Unknown key {key:?} in the keymap"));
            }
            if *x > PERMILLE_MAX || *y > PERMILLE_MAX {
                return Err(format!("Position of key {key:?} must be between 0 and {PERMILLE_MAX} (got {x}, {y})"));
            }
            if self.keymap[..i].iter().any(|other| other.key == *key) {
                return Err(format!("Key {key:?} is bound twice"));
            }
        }
        Ok(())
    }

    /// Nothing changed from how the app behaves without the helper.
    pub fn is_default(&self) -> bool {
        *self == AppSettings::default()
    }

    pub fn to_json(&self) -> Result<String, String> {
        serde_json::to_string_pretty(self).map_err(|e| e.to_string())
    }
}

fn settings_file(dir: &Path, bundle_id: &str) -> Result<PathBuf, String> {
    if !is_safe_bundle_id(bundle_id) {
        return Err(format!("Unsupported bundle id {bundle_id:?}"));
    }
    Ok(dir.join(format!("{bundle_id}.json")))
}

/// The saved settings, or `None` when the app never had any (or the file is unreadable).
pub fn load(dir: &Path, bundle_id: &str) -> Option<AppSettings> {
    let text = fs::read_to_string(settings_file(dir, bundle_id).ok()?).ok()?;
    serde_json::from_str(&text).ok()
}

pub fn save(dir: &Path, bundle_id: &str, settings: &AppSettings) -> Result<(), String> {
    let path = settings_file(dir, bundle_id)?;
    fs::create_dir_all(dir).map_err(|e| format!("Couldn't create {}: {e}", dir.display()))?;
    // Written next to the target and renamed, so a crash never leaves half a file
    let staged = path.with_extension("json.tmp");
    fs::write(&staged, settings.to_json()?).map_err(|e| format!("Couldn't save settings: {e}"))?;
    fs::rename(&staged, &path).map_err(|e| format!("Couldn't save settings: {e}"))
}

/// PaPlay's config folder: what Tauri's `app_config_dir()` returns for `APP_IDENTIFIER`
/// (`dirs::config_dir()/<identifier>`). The window and the command line both use it.
pub fn config_dir() -> PathBuf {
    config_base(&install::home()).join(APP_IDENTIFIER)
}

#[cfg(target_os = "macos")]
fn config_base(home: &Path) -> PathBuf {
    home.join("Library").join("Application Support")
}

#[cfg(target_os = "windows")]
fn config_base(home: &Path) -> PathBuf {
    std::env::var_os("APPDATA").map(PathBuf::from).unwrap_or_else(|| home.join("AppData").join("Roaming"))
}

#[cfg(not(any(target_os = "macos", target_os = "windows")))]
fn config_base(home: &Path) -> PathBuf {
    std::env::var_os("XDG_CONFIG_HOME")
        .map(PathBuf::from)
        .filter(|p| p.is_absolute())
        .unwrap_or_else(|| home.join(".config"))
}

/// Where each app's settings live (`<config>/app-settings/<bundleId>.json`).
pub fn settings_dir() -> PathBuf {
    config_dir().join("app-settings")
}

/// The settings an installed app has right now: the saved ones, or (never saved) what the app
/// does by itself. An app still carrying the old always-on title bar helper reports that as
/// "hide title bar" until it is saved once.
pub fn current(dir: &Path, app: &AppInfo) -> AppSettings {
    load(dir, &app.bundle_id).unwrap_or_else(|| AppSettings {
        hide_titlebar: install::has_legacy_titlebar_helper(&app.path),
        ..Default::default()
    })
}

/// Validates, saves and writes `settings` into the app; they take effect the next time it
/// starts. The one path the window and `paplay settings` share.
pub fn update(dir: &Path, app: &AppInfo, settings: &AppSettings) -> Result<(), String> {
    settings.validate()?;
    save(dir, &app.bundle_id, settings)?;
    install::apply_settings(app, &settings.to_json()?, !settings.is_default()).map_err(|e| e.to_string())
}

/// What to do with the saved settings after a (re)install; see `plan_restore`.
#[derive(Debug, PartialEq, Eq)]
pub struct RestorePlan {
    /// New contents for the saved file, when it has to change.
    pub save: Option<AppSettings>,
    /// Settings to write into the fresh bundle (never all-default: a fresh install has no helper).
    pub apply: Option<AppSettings>,
}

/// `saved` is what the user chose before; `hide_titlebar` is the install's own "hide title bar"
/// tick, which counts as chosen too (OR-ed in) so the settings menu shows what the app does.
pub fn plan_restore(saved: Option<AppSettings>, hide_titlebar: bool) -> RestorePlan {
    let Some(saved) = saved else {
        // The install already embedded the helper with exactly this, so nothing to apply
        let save = hide_titlebar.then(|| AppSettings { hide_titlebar: true, ..Default::default() });
        return RestorePlan { save, apply: None };
    };
    let mut wanted = saved.clone();
    wanted.hide_titlebar |= hide_titlebar;
    RestorePlan {
        save: (wanted != saved).then(|| wanted.clone()),
        apply: (!wanted.is_default()).then_some(wanted),
    }
}

/// After a (re)install, puts the app's saved settings back into the fresh bundle. A failure
/// only goes to the log: the app itself is installed and works.
pub fn restore_after_install(dir: &Path, app: &AppInfo, hide_titlebar: bool, log: &mut dyn FnMut(&str)) {
    let plan = plan_restore(load(dir, &app.bundle_id), hide_titlebar);
    if let Some(to_save) = &plan.save {
        if let Err(e) = save(dir, &app.bundle_id, to_save) {
            log(&format!("    ! couldn't save app settings: {e}"));
        }
    }
    let Some(to_apply) = plan.apply else { return };
    log("==> Restoring app settings");
    let applied = to_apply
        .to_json()
        .and_then(|json| install::apply_settings(app, &json, true).map_err(|e| e.to_string()));
    if let Err(e) = applied {
        log(&format!("    ! couldn't restore app settings: {e}"));
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::install::TempDir;

    #[test]
    fn defaults_are_nulls_false_and_default_model() {
        let d = AppSettings::default();
        assert_eq!(d.window_width, None);
        assert!(!d.hide_titlebar);
        assert_eq!(d.device_model, DeviceModel::Default);
        assert_eq!(d.orientation, Orientation::Default);
        assert!(d.is_default());
    }

    #[test]
    fn json_uses_the_names_the_helper_reads() {
        let s = AppSettings {
            window_width: Some(800),
            window_height: Some(600),
            hide_titlebar: true,
            device_model: DeviceModel::Ipad,
            orientation: Orientation::Landscape,
            keymap: vec![bind("w", 500, 250)],
        };
        let v: serde_json::Value = serde_json::from_str(&s.to_json().unwrap()).unwrap();
        assert_eq!(v["windowWidth"], 800);
        assert_eq!(v["windowHeight"], 600);
        assert_eq!(v["hideTitlebar"], true);
        assert_eq!(v["deviceModel"], "ipad");
        assert_eq!(v["orientation"], "landscape");
        assert_eq!(v["keymap"], serde_json::json!([{ "key": "w", "x": 500, "y": 250 }]));
        let default: serde_json::Value = serde_json::to_value(AppSettings::default()).unwrap();
        assert!(default["windowWidth"].is_null());
        assert_eq!(default["deviceModel"], "default");
        assert_eq!(default["orientation"], "default");
        assert!(default.get("keymap").is_none());
    }

    #[test]
    fn roundtrips_and_fills_missing_fields() {
        for model in [DeviceModel::Default, DeviceModel::Iphone, DeviceModel::Ipad] {
            for orientation in [Orientation::Default, Orientation::Portrait, Orientation::Landscape] {
                let s = AppSettings {
                    window_width: Some(300),
                    window_height: Some(400),
                    hide_titlebar: true,
                    device_model: model,
                    orientation,
                    keymap: vec![bind("space", 0, 1000)],
                };
                assert_eq!(serde_json::from_str::<AppSettings>(&s.to_json().unwrap()).unwrap(), s);
            }
        }
        let partial: AppSettings = serde_json::from_str(r#"{"hideTitlebar":true}"#).unwrap();
        assert!(partial.hide_titlebar && partial.window_width.is_none());
        assert!(serde_json::from_str::<AppSettings>(r#"{"deviceModel":"tablet"}"#).is_err());
        assert!(serde_json::from_str::<AppSettings>(r#"{"orientation":"sideways"}"#).is_err());
    }

    #[test]
    fn files_saved_before_orientation_existed_still_load_as_default() {
        let old = r#"{"windowWidth":800,"windowHeight":600,"hideTitlebar":true,"deviceModel":"ipad"}"#;
        let loaded: AppSettings = serde_json::from_str(old).unwrap();
        assert_eq!(loaded.orientation, Orientation::Default);
        assert_eq!(loaded.device_model, DeviceModel::Ipad);
        // Also through the real load path
        let tmp = TempDir::new().unwrap();
        fs::write(tmp.0.join("com.example.old.json"), old).unwrap();
        assert_eq!(load(&tmp.0, "com.example.old"), Some(loaded));
        let only: AppSettings = serde_json::from_str(r#"{"orientation":"portrait"}"#).unwrap();
        assert_eq!(only, AppSettings { orientation: Orientation::Portrait, ..Default::default() });
    }

    #[test]
    fn a_non_default_orientation_alone_makes_settings_non_default() {
        for o in [Orientation::Portrait, Orientation::Landscape] {
            let s = AppSettings { orientation: o, ..Default::default() };
            assert!(!s.is_default());
            // Orientation needs no window size, and works with one
            assert!(s.validate().is_ok());
            assert!(AppSettings { orientation: o, ..sized() }.validate().is_ok());
        }
    }

    #[test]
    fn a_device_model_alone_is_non_default_and_restored() {
        // The helper shapes the window from the device model, so it must survive a reinstall
        for device in ["iphone", "ipad"] {
            let s: AppSettings = serde_json::from_str(&format!(r#"{{"deviceModel":"{device}"}}"#)).unwrap();
            assert!(!s.is_default());
            assert!(s.validate().is_ok());
            assert_eq!(plan_restore(Some(s.clone()), false), RestorePlan { save: None, apply: Some(s) });
        }
    }

    #[test]
    fn orientation_names() {
        assert_eq!(Orientation::parse("default"), Ok(Orientation::Default));
        assert_eq!(Orientation::parse("portrait"), Ok(Orientation::Portrait));
        assert_eq!(Orientation::parse("landscape"), Ok(Orientation::Landscape));
        assert!(Orientation::parse("Portrait").is_err() && Orientation::parse("").is_err());
        for o in [Orientation::Default, Orientation::Portrait, Orientation::Landscape] {
            assert_eq!(Orientation::parse(o.name()), Ok(o));
            assert_eq!(serde_json::to_string(&o).unwrap(), format!("\"{}\"", o.name()));
        }
    }

    #[test]
    fn validate_window_size() {
        let size = |w, h| AppSettings { window_width: w, window_height: h, ..Default::default() };
        for ok in [size(None, None), size(Some(200), Some(10_000)), size(Some(800), Some(600))] {
            assert!(ok.validate().is_ok());
        }
        for bad in [size(Some(800), None), size(None, Some(600)), size(Some(199), Some(600)), size(Some(800), Some(10_001))] {
            assert!(bad.validate().is_err());
        }
    }

    fn bind(key: &str, x: u32, y: u32) -> KeyBinding {
        KeyBinding { key: key.into(), x, y }
    }

    fn mapped(keymap: Vec<KeyBinding>) -> AppSettings {
        AppSettings { keymap, ..Default::default() }
    }

    #[test]
    fn validate_keymap_names_range_duplicates_and_count() {
        let every: Vec<_> = KEY_NAMES.iter().map(|k| bind(k, 0, 1000)).collect();
        for chunk in every.chunks(MAX_BINDINGS) {
            assert!(mapped(chunk.to_vec()).validate().is_ok());
        }
        for bad in ["", "W", "command", "escape", "f1", "ctrl"] {
            assert!(mapped(vec![bind(bad, 1, 1)]).validate().is_err(), "{bad:?}");
        }
        assert!(mapped(vec![bind("w", 1001, 0)]).validate().is_err());
        assert!(mapped(vec![bind("w", 0, 1001)]).validate().is_err());
        assert!(mapped(vec![bind("w", 1, 1), bind("a", 1, 1), bind("w", 2, 2)]).validate().is_err());
        // Two keys on the same spot are fine
        assert!(mapped(vec![bind("w", 1, 1), bind("up", 1, 1)]).validate().is_ok());
        assert!(mapped(every[..MAX_BINDINGS].to_vec()).validate().is_ok());
        assert!(mapped(every[..MAX_BINDINGS + 1].to_vec()).validate().is_err());
        // Negative or fractional positions don't even parse
        for json in [r#"{"keymap":[{"key":"w","x":-1,"y":0}]}"#, r#"{"keymap":[{"key":"w","x":1.5,"y":0}]}"#, r#"{"keymap":[{"key":"w"}]}"#] {
            assert!(serde_json::from_str::<AppSettings>(json).is_err(), "{json}");
        }
    }

    #[test]
    fn the_helper_and_the_dialog_know_every_key_name() {
        let helper = include_str!("../helpers/paplay_helper.m");
        let dialog = include_str!("../../src/lib/keymap.ts");
        for name in KEY_NAMES {
            assert!(helper.contains(&format!("{{\"{name}\", ")), "helper lacks {name}");
            // letters are generated in the dialog rather than listed
            if name.len() > 1 {
                assert!(dialog.contains(&format!(": \"{name}\"")), "dialog lacks {name}");
            }
        }
    }

    #[test]
    fn a_keymap_alone_is_non_default_and_survives_a_reinstall() {
        let s = mapped(vec![bind("space", 500, 900)]);
        assert!(!s.is_default());
        assert_eq!(plan_restore(Some(s.clone()), false), RestorePlan { save: None, apply: Some(s.clone()) });
        let hidden_too = AppSettings { hide_titlebar: true, ..s.clone() };
        assert_eq!(
            plan_restore(Some(s), true),
            RestorePlan { save: Some(hidden_too.clone()), apply: Some(hidden_too.clone()) }
        );
        let tmp = TempDir::new().unwrap();
        save(&tmp.0, "com.example.game", &hidden_too).unwrap();
        assert_eq!(load(&tmp.0, "com.example.game"), Some(hidden_too));
        // An empty list is the same as none
        assert!(serde_json::from_str::<AppSettings>(r#"{"keymap":[]}"#).unwrap().is_default());
    }

    #[test]
    fn install_time_hide_titlebar_json_matches_the_struct() {
        let parsed: AppSettings = serde_json::from_str(crate::install::HIDE_TITLEBAR_SETTINGS_JSON).unwrap();
        assert_eq!(parsed, AppSettings { hide_titlebar: true, ..Default::default() });
        // Pins key names/order too: the helper reads this exact shape
        let compact = serde_json::to_string(&parsed).unwrap();
        assert_eq!(compact, crate::install::HIDE_TITLEBAR_SETTINGS_JSON);
    }

    #[test]
    fn save_and_load_use_the_bundle_id_as_file_name() {
        let dir = std::env::temp_dir().join(format!("paplay-settings-test-{}", std::process::id()));
        let s = AppSettings { hide_titlebar: true, ..Default::default() };
        save(&dir, "com.example.app", &s).unwrap();
        assert_eq!(load(&dir, "com.example.app"), Some(s));
        assert_eq!(load(&dir, "com.example.other"), None);
        assert!(save(&dir, "../evil", &AppSettings::default()).is_err());
        assert_eq!(load(&dir, "../evil"), None);
        let _ = fs::remove_dir_all(&dir);
    }

    fn fake_app(tmp: &TempDir) -> AppInfo {
        let path = tmp.0.join("Demo.app");
        fs::create_dir_all(&path).unwrap();
        AppInfo {
            executable: path.join("Demo"),
            path,
            name: "Demo".into(),
            bundle_id: "com.example.demo".into(),
            version: "1".into(),
        }
    }

    fn hidden() -> AppSettings {
        AppSettings { hide_titlebar: true, ..Default::default() }
    }

    fn sized() -> AppSettings {
        AppSettings { window_width: Some(800), window_height: Some(600), ..Default::default() }
    }

    #[test]
    fn unsafe_bundle_ids_are_refused_by_save_and_load() {
        let tmp = TempDir::new().unwrap();
        let dir = tmp.0.join("app-settings");
        // Files a traversal would reach if the id were used as-is
        fs::write(tmp.0.join("evil.json"), r#"{"hideTitlebar":true}"#).unwrap();
        for bad in ["", "..", "../evil", "a/b", "/abs/path", "a..b", ".a", "a b", "a\\b", "com.example."] {
            assert!(save(&dir, bad, &hidden()).is_err(), "save {bad:?}");
            assert_eq!(load(&dir, bad), None, "load {bad:?}");
        }
        assert!(!dir.exists(), "a refused save creates nothing");
        assert_eq!(fs::read_to_string(tmp.0.join("evil.json")).unwrap(), r#"{"hideTitlebar":true}"#);
        assert!(save(&dir, "com.example.good-id_1", &hidden()).is_ok());
    }

    #[test]
    fn load_ignores_unreadable_files() {
        let tmp = TempDir::new().unwrap();
        fs::write(tmp.0.join("com.example.app.json"), "not json").unwrap();
        assert_eq!(load(&tmp.0, "com.example.app"), None);
    }

    #[test]
    fn plan_restore_merges_the_install_tick_and_applies_only_non_default() {
        let plan = |saved, tick| plan_restore(saved, tick);
        // Never saved: only the tick matters, and it is already in the bundle
        assert_eq!(plan(None, false), RestorePlan { save: None, apply: None });
        assert_eq!(plan(None, true), RestorePlan { save: Some(hidden()), apply: None });
        // Saved defaults: nothing to write into a fresh bundle
        assert_eq!(plan(Some(AppSettings::default()), false), RestorePlan { save: None, apply: None });
        // The tick is OR-ed into saved settings and saved back when it changes them
        assert_eq!(
            plan(Some(AppSettings::default()), true),
            RestorePlan { save: Some(hidden()), apply: Some(hidden()) }
        );
        let both = AppSettings { hide_titlebar: true, ..sized() };
        assert_eq!(plan(Some(sized()), true), RestorePlan { save: Some(both.clone()), apply: Some(both.clone()) });
        // A saved "hidden" is not turned off by an install without the tick
        assert_eq!(plan(Some(hidden()), false), RestorePlan { save: None, apply: Some(hidden()) });
        assert_eq!(plan(Some(both.clone()), true), RestorePlan { save: None, apply: Some(both) });
        assert_eq!(plan(Some(sized()), false), RestorePlan { save: None, apply: Some(sized()) });
        // A saved orientation is carried over and counts as non-default on its own
        let landscape = AppSettings { orientation: Orientation::Landscape, ..Default::default() };
        assert_eq!(plan(Some(landscape.clone()), false), RestorePlan { save: None, apply: Some(landscape.clone()) });
        let landscape_hidden = AppSettings { hide_titlebar: true, ..landscape.clone() };
        assert_eq!(
            plan(Some(landscape), true),
            RestorePlan { save: Some(landscape_hidden.clone()), apply: Some(landscape_hidden) }
        );
    }

    #[test]
    fn restore_after_install_without_anything_to_apply_logs_and_changes_nothing() {
        let tmp = TempDir::new().unwrap();
        let dir = tmp.0.join("app-settings");
        let app = fake_app(&tmp);
        let mut lines = vec![];
        restore_after_install(&dir, &app, false, &mut |l| lines.push(l.to_string()));
        assert!(lines.is_empty() && !dir.exists());
        save(&dir, &app.bundle_id, &AppSettings::default()).unwrap();
        restore_after_install(&dir, &app, false, &mut |l| lines.push(l.to_string()));
        assert!(lines.is_empty());
        assert!(!app.path.join(crate::install::SETTINGS_FILE).exists() && !app.path.join("Frameworks").exists());
        // The install's own tick is remembered when nothing was saved before
        let other = AppInfo { bundle_id: "com.example.other".into(), ..app };
        restore_after_install(&dir, &other, true, &mut |l| lines.push(l.to_string()));
        assert_eq!(load(&dir, "com.example.other"), Some(hidden()));
        assert!(lines.is_empty());
    }

    /// The fake app has no executable, so applying fails; that must be logged, not panic, and the
    /// merged settings must still be saved.
    #[cfg(target_os = "macos")]
    #[test]
    fn restore_after_install_logs_a_failed_apply_but_keeps_the_saved_settings() {
        let tmp = TempDir::new().unwrap();
        let dir = tmp.0.join("app-settings");
        let app = fake_app(&tmp);
        save(&dir, &app.bundle_id, &sized()).unwrap();
        let mut lines = vec![];
        restore_after_install(&dir, &app, true, &mut |l| lines.push(l.to_string()));
        assert_eq!(lines.first().map(String::as_str), Some("==> Restoring app settings"));
        assert!(lines.iter().any(|l| l.contains("couldn't restore app settings")), "{lines:?}");
        assert_eq!(load(&dir, &app.bundle_id), Some(AppSettings { hide_titlebar: true, ..sized() }));
    }

    #[test]
    fn current_prefers_saved_then_legacy_helper_then_defaults() {
        let tmp = TempDir::new().unwrap();
        let dir = tmp.0.join("app-settings");
        let app = fake_app(&tmp);
        assert_eq!(current(&dir, &app), AppSettings::default());
        let fw = app.path.join("Frameworks");
        fs::create_dir_all(&fw).unwrap();
        fs::write(fw.join("PaPlayHideTitlebar.dylib"), b"old").unwrap();
        assert_eq!(current(&dir, &app), hidden());
        save(&dir, &app.bundle_id, &sized()).unwrap();
        assert_eq!(current(&dir, &app), sized());
    }

    #[test]
    fn update_validates_before_saving_and_default_settings_just_clear_the_bundle() {
        let tmp = TempDir::new().unwrap();
        let dir = tmp.0.join("app-settings");
        let app = fake_app(&tmp);
        let half = AppSettings { window_width: Some(800), ..Default::default() };
        assert!(update(&dir, &app, &half).is_err());
        assert_eq!(load(&dir, &app.bundle_id), None);
        let file = app.path.join(crate::install::SETTINGS_FILE);
        fs::write(&file, "{}").unwrap();
        update(&dir, &app, &AppSettings::default()).unwrap();
        assert_eq!(load(&dir, &app.bundle_id), Some(AppSettings::default()));
        assert!(!file.exists());
    }

    #[test]
    fn device_names() {
        assert_eq!(DeviceModel::parse("ipad"), Ok(DeviceModel::Ipad));
        assert_eq!(DeviceModel::parse("iphone"), Ok(DeviceModel::Iphone));
        assert_eq!(DeviceModel::parse("default"), Ok(DeviceModel::Default));
        assert!(DeviceModel::parse("iPad").is_err() && DeviceModel::parse("").is_err());
    }

    #[test]
    fn config_dir_is_tauris_app_config_dir_for_the_identifier() {
        let conf: serde_json::Value = serde_json::from_str(include_str!("../tauri.conf.json")).unwrap();
        assert_eq!(conf["identifier"], APP_IDENTIFIER);
        assert!(config_dir().ends_with(APP_IDENTIFIER));
        assert!(settings_dir().starts_with(config_dir()) && settings_dir().ends_with("app-settings"));
        #[cfg(target_os = "macos")]
        assert_eq!(config_base(Path::new("/Users/x")), Path::new("/Users/x/Library/Application Support"));
    }
}
