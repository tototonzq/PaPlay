//! The `paplay` command line: the same binary runs it when given arguments.

use crate::install::{self, InstallOpts, Res};
use crate::macho;
use std::io::Write;
use std::path::PathBuf;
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
        --force               Install even if the binary is encrypted
    check <app.ipa>       Show app info and whether it can be installed
    list                  List installed apps
    run <name|bundle-id>  Launch an installed app
    remove <name|bundle-id> [--data]
                          Uninstall (with --data: also delete its saved data)
    info <binary>         Inspect a Mach-O file (platform, encryption, dylibs)
    patch <binary> [-o <out>] [--inject <install-name>]...
                          Convert one Mach-O to Mac Catalyst (no signing)

    --dest works with list/run/remove too.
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

const VALUE_OPTS: &[&str] = &["--inject", "--entitlements", "--dest", "-o"];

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
    let cmd = a.pos.first().cloned().unwrap_or_else(|| "help".into());
    let dest = match a.opt("--dest") {
        Some(d) => PathBuf::from(d),
        None => {
            for name in install::migrate_legacy_dest() {
                eprintln!("Moved {name} from ~/Applications/RustCover to ~/Applications/PaPlay");
            }
            install::default_dest()
        }
    };

    match cmd.as_str() {
        "install" => {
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
            install::install(&opts, &mut |line| println!("{line}"))?;
        }
        "check" => install::check(&PathBuf::from(a.arg(1, "path to .ipa")?))?,
        "list" | "ls" => {
            let apps = install::installed(&dest)?;
            if apps.is_empty() {
                println!("No apps installed in {}", dest.display());
            }
            for app in apps {
                println!("{:<30} {:<12} {}", app.name, app.version, app.bundle_id);
            }
        }
        "run" | "open" => {
            let app = install::find_app(&dest, &a.arg(1, "app name or bundle id")?)?;
            println!("Launching {}…", app.name);
            install::launch(&app)?;
        }
        "remove" | "uninstall" | "rm" => {
            a.check_flags(&["--data", "-y", "--yes"])?;
            let app = install::find_app(&dest, &a.arg(1, "app name or bundle id")?)?;
            let with_data = a.flag("--data");
            if with_data && !(a.flag("-y") || a.flag("--yes")) {
                print!(
                    "Delete {} AND its saved data in {}? [y/N] ",
                    app.name,
                    install::data_dir(&app.bundle_id).display()
                );
                std::io::stdout().flush()?;
                let mut line = String::new();
                std::io::stdin().read_line(&mut line)?;
                if !line.trim().eq_ignore_ascii_case("y") {
                    println!("Cancelled.");
                    return Ok(());
                }
            }
            install::uninstall(&app, with_data)?;
        }
        "info" => {
            let path = a.arg(1, "path to a Mach-O binary")?;
            let data = std::fs::read(&path)?;
            println!("File type:  {:?}", macho::classify(&data));
            let m = macho::MachO::parse(&data)?;
            let ft = match m.filetype() {
                2 => "executable",
                6 => "dylib",
                8 => "bundle",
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
        }
        "patch" => {
            let path = a.arg(1, "path to a Mach-O binary")?;
            let out = a.opt("-o").unwrap_or_else(|| path.clone());
            let data = std::fs::read(&path)?;
            let mut m = macho::MachO::parse(&data)?;
            let rep = m.patch(&a.all("--inject"), true)?;
            if rep.changed() || m.data.len() != data.len() {
                std::fs::write(&out, &m.data)?;
                println!(
                    "{} → Mac Catalyst{}{}  ({out})",
                    macho::platform_name(rep.platform_before),
                    if rep.rewrote_swift_uikit { ", libswiftUIKit fixed" } else { "" },
                    if rep.injected.is_empty() { String::new() } else { format!(", injected {}", rep.injected.join(", ")) }
                );
                println!("Note: re-sign before running (codesign -f -s - <file>).");
            } else {
                println!("Already a Mac Catalyst binary — nothing to do.");
            }
        }
        "help" | "-h" | "--help" => print!("{HELP}"),
        "version" | "-V" | "--version" => println!("paplay {}", env!("CARGO_PKG_VERSION")),
        other => return Err(format!("unknown command `{other}`. Try `paplay help`.").into()),
    }
    Ok(())
}
