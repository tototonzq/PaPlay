//! The `paplay` command line: the same binary runs it when given arguments.

use crate::install::{self, InstallOpts, Res};
use crate::macho;
use crate::settings::{self, AppSettings, DeviceModel, Orientation};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::ExitCode;

const HELP: &str = "\
PaPlay — run iOS apps on Apple Silicon Macs

USAGE:
    paplay <COMMAND> [ARGS]
    paplay               (no arguments: open the PaPlay window)

COMMANDS:
    install <app.ipa>     Convert a decrypted IPA and install it as a Mac app
        --inject <path>       Embed and load a .dylib or .framework (repeatable)
        --keep-extensions     Keep PlugIns/ (app extensions); removed by default
        --no-sandbox          Sign without the App Sandbox
        --hide-titlebar       Hide the Mac title bar (fixes top buttons cut off)
        --entitlements <f>    Use your own entitlements plist
        --dest <dir>          Install folder (default ~/Applications/PaPlay)
        --force               Install even if encrypted, or replace a different app of the same name
    check <app.ipa>       Show app info and whether it can be installed
    list                  List installed apps
    run <name|bundle-id>  Launch an installed app
    remove <name|bundle-id> [--data]
                          Uninstall (with --data: also delete its saved data)
    settings <name|bundle-id|path.app> [options]
                          Show or change an app's settings (applied at its next launch)
        --width <n> --height <n>  Window size in points (give both, or have both set)
        --device <default|iphone|ipad>
                              Device the app believes it runs on (default: iPad, 3x screen)
        --orientation <default|portrait|landscape>
                              Orientation the app's window is held to
        --hide-titlebar       Hide the Mac title bar
        --show-titlebar       Show the Mac title bar again
        --reset               Back to the defaults (applied before the options above)
        --show                Only print the current settings (also the default with no options)
    info <binary>         Inspect a Mach-O file (platform, encryption, dylibs)
    patch <binary> [-o <out>] [--inject <install-name>]...
                          Convert one Mach-O to Mac Catalyst (no signing)

    --dest works with list/run/remove/settings too.
";

pub fn main(args: Vec<String>) -> ExitCode {
    match real_main(args) {
        Ok(()) => ExitCode::SUCCESS,
        Err(e) => {
            eprintln!("error: {e}");
            ExitCode::FAILURE
        }
    }
}

/// Tiny argument parser: positional args + `--flag` / `--opt value`.
struct Args {
    pos: Vec<String>,
    flags: Vec<String>,
    opts: Vec<(String, String)>,
}

const VALUE_OPTS: &[&str] = &["--inject", "--entitlements", "--dest", "-o", "--width", "--height", "--device", "--orientation"];

fn parse(raw: Vec<String>) -> Res<Args> {
    let mut a = Args { pos: vec![], flags: vec![], opts: vec![] };
    let mut it = raw.into_iter();
    while let Some(x) = it.next() {
        if VALUE_OPTS.contains(&x.as_str()) {
            let v = it.next().ok_or(format!("{x} needs a value"))?;
            a.opts.push((x, v));
        } else if x.starts_with('-') && x.len() > 1 {
            a.flags.push(x);
        } else {
            a.pos.push(x);
        }
    }
    Ok(a)
}

impl Args {
    fn flag(&self, f: &str) -> bool {
        self.flags.iter().any(|x| x == f)
    }
    fn opt(&self, k: &str) -> Option<String> {
        self.opts.iter().rev().find(|(n, _)| n == k).map(|(_, v)| v.clone())
    }
    fn all(&self, k: &str) -> Vec<String> {
        self.opts.iter().filter(|(n, _)| n == k).map(|(_, v)| v.clone()).collect()
    }
    fn arg(&self, i: usize, what: &str) -> Res<String> {
        self.pos.get(i).cloned().ok_or_else(|| format!("missing {what}. Try `paplay help`.").into())
    }
    fn check_flags(&self, allowed: &[&str]) -> Res<()> {
        for f in &self.flags {
            if !allowed.contains(&f.as_str()) {
                return Err(format!("unknown option {f}").into());
            }
        }
        Ok(())
    }
}

fn real_main(raw: Vec<String>) -> Res<()> {
    let a = parse(raw)?;
    let cmd = match a.pos.first() {
        Some(c) => c.clone(),
        None if a.flag("--version") || a.flag("-V") => "version".into(),
        None => "help".into(),
    };

    match cmd.as_str() {
        "install" => cmd_install(&a, install_dir(&a)),
        "check" => {
            a.check_flags(&[])?;
            install::check(&PathBuf::from(a.arg(1, "path to .ipa")?))
        }
        "list" | "ls" => {
            a.check_flags(&[])?;
            cmd_list(&install_dir(&a))
        }
        "run" | "open" => cmd_run(&a, &install_dir(&a)),
        "remove" | "uninstall" | "rm" => cmd_remove(&a, &install_dir(&a)),
        "settings" => cmd_settings(&a, &install_dir(&a)),
        "info" => cmd_info(&a),
        "patch" => cmd_patch(&a),
        "help" | "-h" | "--help" => {
            print!("{HELP}");
            Ok(())
        }
        "version" | "-V" | "--version" => {
            println!("paplay {}", env!("CARGO_PKG_VERSION"));
            Ok(())
        }
        other => Err(format!("unknown command `{other}`. Try `paplay help`.").into()),
    }
}

/// `--dest`, or the default folder after moving apps over from the pre-rename one.
fn install_dir(a: &Args) -> PathBuf {
    if let Some(d) = a.opt("--dest") {
        return PathBuf::from(d);
    }
    for name in install::migrate_legacy_dest() {
        eprintln!("Moved {name} from ~/Applications/RustCover to ~/Applications/PaPlay");
    }
    install::default_dest()
}

fn cmd_install(a: &Args, dest: PathBuf) -> Res<()> {
    a.check_flags(&["--keep-extensions", "--no-sandbox", "--force", "--hide-titlebar"])?;
    let opts = InstallOpts {
        ipa: PathBuf::from(a.arg(1, "path to .ipa")?),
        dest,
        inject: a.all("--inject").into_iter().map(PathBuf::from).collect(),
        keep_extensions: a.flag("--keep-extensions"),
        sandbox: !a.flag("--no-sandbox"),
        entitlements: a.opt("--entitlements").map(PathBuf::from),
        force: a.flag("--force"),
        hide_titlebar: a.flag("--hide-titlebar"),
    };
    let target = install::install(&opts, &mut |line| println!("{line}"))?;
    // Same as the window: a reinstall keeps the settings chosen for the app before
    let info = install::read_app_info(&target)?;
    settings::restore_after_install(&settings::settings_dir(), &info, opts.hide_titlebar, &mut |line| println!("{line}"));
    Ok(())
}

fn cmd_list(dest: &Path) -> Res<()> {
    let apps = install::installed(dest)?;
    if apps.is_empty() {
        println!("No apps installed in {}", dest.display());
    }
    for app in apps {
        println!("{:<30} {:<12} {}", app.name, app.version, app.bundle_id);
    }
    Ok(())
}

fn cmd_run(a: &Args, dest: &Path) -> Res<()> {
    a.check_flags(&[])?;
    let app = install::find_app(dest, &a.arg(1, "app name or bundle id")?)?;
    println!("Launching {}…", app.name);
    install::launch(&app)
}

fn cmd_remove(a: &Args, dest: &Path) -> Res<()> {
    a.check_flags(&["--data", "-y", "--yes"])?;
    let app = install::find_app(dest, &a.arg(1, "app name or bundle id")?)?;
    let with_data = a.flag("--data");
    let confirmed = a.flag("-y") || a.flag("--yes");
    if with_data && !confirmed && !confirm_delete_with_data(&app)? {
        println!("Cancelled.");
        return Ok(());
    }
    install::uninstall(&app, with_data)
}

fn confirm_delete_with_data(app: &install::AppInfo) -> Res<bool> {
    print!(
        "Delete {} AND its saved data in {}? [y/N] ",
        app.name,
        install::data_dir(&app.bundle_id).display()
    );
    std::io::stdout().flush()?;
    let mut line = String::new();
    std::io::stdin().read_line(&mut line)?;
    Ok(line.trim().eq_ignore_ascii_case("y"))
}

/// What `paplay settings` was asked to change; `None` fields stay as they are.
#[derive(Debug, Default, PartialEq, Eq)]
struct SettingsEdit {
    reset: bool,
    show: bool,
    width: Option<u32>,
    height: Option<u32>,
    device: Option<DeviceModel>,
    orientation: Option<Orientation>,
    hide_titlebar: Option<bool>,
}

impl SettingsEdit {
    fn parse(a: &Args) -> Res<Self> {
        a.check_flags(&["--hide-titlebar", "--show-titlebar", "--reset", "--show"])?;
        let side = |name: &str| -> Res<Option<u32>> {
            a.opt(name)
                .map(|v| v.parse::<u32>().map_err(|_| format!("{name} needs a whole number of points (got {v:?})").into()))
                .transpose()
        };
        let hide_titlebar = match (a.flag("--hide-titlebar"), a.flag("--show-titlebar")) {
            (true, true) => return Err("--hide-titlebar and --show-titlebar contradict each other".into()),
            (true, false) => Some(true),
            (false, true) => Some(false),
            (false, false) => None,
        };
        let edit = SettingsEdit {
            reset: a.flag("--reset"),
            show: a.flag("--show"),
            width: side("--width")?,
            height: side("--height")?,
            device: a.opt("--device").map(|d| DeviceModel::parse(&d)).transpose()?,
            orientation: a.opt("--orientation").map(|o| Orientation::parse(&o)).transpose()?,
            hide_titlebar,
        };
        if edit.show && (edit.changes_anything()) {
            return Err("--show only prints the settings; drop the other options to use it".into());
        }
        Ok(edit)
    }

    fn changes_anything(&self) -> bool {
        self.reset || self.width.is_some() || self.height.is_some() || self.device.is_some() || self.orientation.is_some() || self.hide_titlebar.is_some()
    }

    /// `current` with this edit applied (`--reset` first, then the other options).
    fn apply_to(&self, current: AppSettings) -> AppSettings {
        let mut s = if self.reset { AppSettings::default() } else { current };
        if self.width.is_some() {
            s.window_width = self.width;
        }
        if self.height.is_some() {
            s.window_height = self.height;
        }
        if let Some(d) = self.device {
            s.device_model = d;
        }
        if let Some(o) = self.orientation {
            s.orientation = o;
        }
        if let Some(h) = self.hide_titlebar {
            s.hide_titlebar = h;
        }
        s
    }
}

/// An installed app by name or bundle id, or a `.app` folder given by path.
fn resolve_app(dest: &Path, query: &str) -> Res<install::AppInfo> {
    let path = Path::new(query);
    if path.extension().is_some_and(|x| x == "app") && path.is_dir() {
        return install::read_app_info(path);
    }
    install::find_app(dest, query)
}

fn describe(s: &AppSettings) -> String {
    let size = match (s.window_width, s.window_height) {
        (Some(w), Some(h)) => format!("{w} x {h}"),
        _ => "app default".into(),
    };
    let device = match s.device_model {
        DeviceModel::Default => "default (iPad, 3x screen)",
        DeviceModel::Iphone => "iphone",
        DeviceModel::Ipad => "ipad",
    };
    let keys = match s.keymap.len() {
        0 => "none".into(),
        _ => s.keymap.iter().map(|b| b.key.as_str()).collect::<Vec<_>>().join(", "),
    };
    format!(
        "  window size: {size}\n  device:      {device}\n  orientation: {}\n  title bar:   {}\n  keymap:      {keys}",
        s.orientation.name(),
        if s.hide_titlebar { "hidden" } else { "shown" }
    )
}

fn cmd_settings(a: &Args, dest: &Path) -> Res<()> {
    let edit = SettingsEdit::parse(a)?;
    let app = resolve_app(dest, &a.arg(1, "app name, bundle id or .app path")?)?;
    let dir = settings::settings_dir();
    let current = settings::current(&dir, &app);
    if !edit.changes_anything() {
        println!("{} settings:\n{}", app.name, describe(&current));
        return Ok(());
    }
    let wanted = edit.apply_to(current);
    println!("==> Applying settings to {}", app.name);
    settings::update(&dir, &app, &wanted)?;
    println!("{}\nTakes effect the next time {} starts.", describe(&wanted), app.name);
    Ok(())
}

fn cmd_info(a: &Args) -> Res<()> {
    a.check_flags(&[])?;
    let path = a.arg(1, "path to a Mach-O binary")?;
    let data = std::fs::read(&path)?;
    println!("File type:  {:?}", macho::classify(&data));
    let m = macho::MachO::parse(&data)?;
    let ft = match m.filetype() {
        macho::MH_EXECUTE => "executable",
        macho::MH_DYLIB => "dylib",
        macho::MH_BUNDLE => "bundle",
        _ => "other",
    };
    println!("Mach-O:     arm64 {ft}");
    println!("Platform:   {}", macho::platform_name(m.platform()?));
    println!("Encrypted:  {}", m.is_encrypted()?);
    println!("Padding:    {} bytes", m.header_padding()?);
    println!("Dylibs:");
    for (_, d) in m.dylibs()? {
        println!("  {d}");
    }
    Ok(())
}

fn cmd_patch(a: &Args) -> Res<()> {
    a.check_flags(&[])?;
    let path = a.arg(1, "path to a Mach-O binary")?;
    let out = a.opt("-o").unwrap_or_else(|| path.clone());
    let data = std::fs::read(&path)?;
    let original_len = data.len();
    let mut m = macho::MachO::from_vec(data)?;
    let rep = m.patch(&a.all("--inject"))?;
    if !rep.changed() && m.data.len() == original_len {
        if out != path {
            std::fs::copy(&path, &out)?;
        }
        println!("Already a Mac Catalyst binary — nothing to do.");
        return Ok(());
    }
    std::fs::write(&out, &m.data)?;
    let uikit = if rep.rewrote_swift_uikit { ", libswiftUIKit fixed" } else { "" };
    let injected = if rep.injected.is_empty() { String::new() } else { format!(", injected {}", rep.injected.join(", ")) };
    println!("{} → Mac Catalyst{uikit}{injected}  ({out})", macho::platform_name(rep.platform_before));
    println!("Note: re-sign before running (codesign -f -s - <file>).");
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::settings::KeyBinding;

    fn parse_edit(args: &[&str]) -> Res<SettingsEdit> {
        let a = parse(args.iter().map(|s| s.to_string()).collect())?;
        SettingsEdit::parse(&a)
    }

    #[test]
    fn parses_every_settings_option() {
        let e = parse_edit(&["settings", "Demo", "--width", "800", "--height", "600", "--device", "ipad", "--orientation", "landscape", "--hide-titlebar"]).unwrap();
        assert_eq!(
            e,
            SettingsEdit {
                width: Some(800),
                height: Some(600),
                device: Some(DeviceModel::Ipad),
                orientation: Some(Orientation::Landscape),
                hide_titlebar: Some(true),
                ..Default::default()
            }
        );
        let e = parse_edit(&["settings", "Demo", "--show-titlebar", "--reset"]).unwrap();
        assert!(e.reset && e.hide_titlebar == Some(false));
        for (name, want) in [("default", Orientation::Default), ("portrait", Orientation::Portrait), ("landscape", Orientation::Landscape)] {
            let e = parse_edit(&["settings", "Demo", "--orientation", name]).unwrap();
            assert_eq!(e, SettingsEdit { orientation: Some(want), ..Default::default() });
            assert!(e.changes_anything());
        }
        let none = parse_edit(&["settings", "Demo"]).unwrap();
        assert!(!none.changes_anything());
    }

    #[test]
    fn rejects_bad_settings_options() {
        for bad in [
            &["settings", "A", "--width", "wide"][..],
            &["settings", "A", "--width", "-5"],
            &["settings", "A", "--width"],
            &["settings", "A", "--device", "tablet"],
            &["settings", "A", "--orientation", "sideways"],
            &["settings", "A", "--orientation", "Portrait"],
            &["settings", "A", "--orientation"],
            &["settings", "A", "--show", "--orientation", "portrait"],
            &["settings", "A", "--hide-titlebar", "--show-titlebar"],
            &["settings", "A", "--show", "--reset"],
            &["settings", "A", "--show", "--width", "300"],
            &["settings", "A", "--bogus"],
        ] {
            assert!(parse_edit(bad).is_err(), "{bad:?}");
        }
        assert!(parse_edit(&["settings", "A", "--show"]).is_ok());
    }

    #[test]
    fn edit_merges_into_current_settings() {
        let current = AppSettings {
            window_width: Some(800),
            window_height: Some(600),
            hide_titlebar: true,
            device_model: DeviceModel::Iphone,
            orientation: Orientation::Portrait,
            keymap: vec![KeyBinding { key: "w".into(), x: 500, y: 250 }],
        };
        let e = parse_edit(&["settings", "A", "--width", "1000", "--show-titlebar"]).unwrap();
        assert_eq!(
            e.apply_to(current.clone()),
            AppSettings { window_width: Some(1000), hide_titlebar: false, ..current.clone() }
        );
        let e = parse_edit(&["settings", "A", "--reset", "--device", "ipad"]).unwrap();
        assert_eq!(e.apply_to(current.clone()), AppSettings { device_model: DeviceModel::Ipad, ..Default::default() });
        // Orientation is merged on its own, leaving everything else alone
        let e = parse_edit(&["settings", "A", "--orientation", "landscape"]).unwrap();
        assert_eq!(e.apply_to(current.clone()), AppSettings { orientation: Orientation::Landscape, ..current.clone() });
        // Without --orientation it is kept; --reset alone clears it
        let e = parse_edit(&["settings", "A", "--width", "900", "--height", "700"]).unwrap();
        assert_eq!(e.apply_to(current.clone()).orientation, Orientation::Portrait);
        let e = parse_edit(&["settings", "A", "--reset"]).unwrap();
        assert_eq!(e.apply_to(current.clone()), AppSettings::default());
        // --reset is applied first, so an orientation given with it wins
        let e = parse_edit(&["settings", "A", "--reset", "--orientation", "landscape"]).unwrap();
        assert_eq!(e.apply_to(current), AppSettings { orientation: Orientation::Landscape, ..Default::default() });
    }

    #[test]
    fn describe_prints_the_orientation_line() {
        assert!(describe(&AppSettings::default()).contains("orientation: default"));
        let s = AppSettings { orientation: Orientation::Portrait, ..Default::default() };
        assert!(describe(&s).contains("orientation: portrait"));
        assert!(describe(&s).contains("keymap:      none"));
    }

    #[test]
    fn half_a_window_size_fails_the_shared_validation() {
        let e = parse_edit(&["settings", "A", "--width", "800"]).unwrap();
        assert!(e.apply_to(AppSettings::default()).validate().is_err());
    }
}
