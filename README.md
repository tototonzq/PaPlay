# PaPlay

Run iOS apps and games on Apple Silicon Macs. It's a PlayCover-style tool written in Rust: a desktop app (Tauri + React) and a command line in one binary. The converter itself (`macho.rs`, `install.rs`) uses **std only**; the crates are for the window.

```
paplay install MyGame.ipa
paplay run "My Game"
```

Or open **PaPlay.app**, drop an `.ipa` on the window, and click Install.

## Requirements

- A Mac with Apple Silicon (M1 or newer) running macOS 12+.
- A **decrypted** `.ipa`. App Store binaries are FairPlay-encrypted, and an encrypted binary won't launch. `paplay check` tells you whether an IPA is encrypted.
- Rust (`brew install rust` or https://rustup.rs) and Node.js 20+ (for the app's interface).

## Build

```bash
npm install
npm run tauri dev                      # run the app in development
npm run tauri build -- --bundles app   # → src-tauri/target/release/bundle/macos/PaPlay.app
cd src-tauri && cargo test             # Mach-O patcher tests
```

The binary inside the app is also the command line. With arguments it runs the CLI; with none it opens the window:

```bash
cp src-tauri/target/release/paplay /usr/local/bin/   # optional
```

## Desktop app

| Page | What it does |
|---|---|
| Library | Every installed app; click one for details, hover for Launch, right-click for Launch, Show in Finder, Settings… and Remove… |
| App | Launch, Show in Finder, Settings…, Remove (optionally with its saved data), and the matching CLI command |
| Install IPA | Drop an `.ipa` anywhere on the window (or ⌘O), see its platform/encryption/header space, set options, and follow each install step |
| Settings (⌘,) | Install folder, language (English / ไทย), theme (System/Light/Dark), CLI reference |

### Per-app settings

Right-click an app in the library (or in the sidebar) and choose **Settings…** to change how that one app launches:

- **Window size**: a width and height in points (200 to 10000 each). Converted iOS apps can open in a window far larger than they were designed for. Set both, or leave both empty to use the *iPhone* or *iPad* device model's size, else the app's own. Sizes are UIKit points: a Mac Catalyst window shows them at about 0.77×, so 430×932 appears as roughly 332×717 on screen. With *Portrait* or *Landscape* orientation the window is locked to this size; with *App default* it is only the starting size. The presets fill in an iPhone (430×932) or iPad (1024×1366) size.
- **Orientation**: *App default*, *Portrait* or *Landscape*. *App default* is always resizable. *Portrait* (taller than wide) and *Landscape* (wider than tall) lock the window to that shape: it can't be resized or made full screen. The shape comes from your size, else the iPhone or iPad size when that device model is selected, else the app's opening window, and is fitted to the screen. In the dialog, the iPhone and iPad presets swap their width and height when Landscape is selected (for example iPhone 932×430).
- **Device model**: *App default*, *iPhone* or *iPad*. This is the device the app thinks it is running on, for apps that lay themselves out differently per device.
  - *App default*: an iPad with a 3x screen scale. The window keeps its size and shape.
  - *iPad*: the same, and the window starts in iPad shape (1024×1366).
  - *iPhone*: an iPhone with the Mac's real screen scale, and the window starts in iPhone shape (430×932).

  A custom size replaces the starting shape, and Landscape swaps it. No device model locks the window; only Orientation does. The 3x scale lets apps pick sharper images and video (which ones is up to the app), at the cost of more memory and GPU. PaPlay changes the model string the app reads (`UIDevice.model`, `uname`, `sysctl hw.machine`/`hw.model`) but not the UI idiom: telling an app it is on an iPhone idiom made the tested app hang at launch.
- **Hide title bar**: hides the Mac title bar. Use it for apps whose top buttons are cut off under it.

Saving in the PaPlay window restarts the app if it is running; otherwise the changes apply the next time it launches. Press Enter in a field to save, Esc to cancel.

How it works: PaPlay embeds a small helper library (`Frameworks/PaPlayHelper.dylib`) into every app it installs and makes the app load it, so the *App default* device model (iPad, 3x) applies without saving anything. Saving settings writes your choices to `paplay-settings.json` in the app bundle, adds or updates the helper if needed, and signs the app again. This takes a few seconds and can't be interrupted, so the dialog stays open until it finishes. Apps installed by an earlier PaPlay get the helper the first time you save their settings, even if everything is left at the default. At launch the helper reads `paplay-settings.json`, if there is one, and applies the settings.

Your choices are also kept outside the app, in `~/Library/Application Support/com.paplay.app/app-settings/<bundle-id>.json`. If you reinstall or update the app, PaPlay puts them back into the new copy.

The same settings are available from the command line (see [Commands](#commands)).

The design follows Morrow (`../scratch`): the same color tokens, sidebar, buttons and dialogs, in light and dark.

## Project layout

Same structure as Morrow: a React frontend in `src/`, a Rust backend in `src-tauri/`, connected through Tauri commands.

```
src/                         React + TypeScript + Tailwind v4
  components/                layout/ sidebar/ library/ install/ settings/ ui/ icons/
  context/                   AppsContext (data + actions split), ThemeContext
  i18n/                      I18nProvider + en/ and th/ message files (th is typed against the English keys)
  services/                  invoke() wrappers: apps.ts, settings.ts, files.ts
  types/app.ts               the shapes the commands return
src-tauri/
  src/lib.rs                 Tauri commands: list_apps, inspect_ipa, install_ipa, launch_app,
                             uninstall_app, get/set_app_settings, get/set_install_dir; emits "install-progress"
  src/main.rs                CLI when given arguments, window otherwise
  src/cli.rs                 the command line
  src/install.rs             IPA → .app pipeline (std only)
  src/settings.rs            per-app settings: saved copy, restore after reinstall
  src/macho.rs               Mach-O reader/patcher (std only)
  helpers/paplay_helper.m    PaPlayHelper.dylib, embedded into every installed app
  capabilities/default.json  Tauri permissions
```

Settings are saved in `~/Library/Application Support/com.paplay.app/config.json`. PaPlay was called RustCover before: apps in `~/Applications/RustCover` move to `~/Applications/PaPlay` automatically the first time PaPlay (or the `paplay` command without `--dest`) runs. Launching and removing only accept apps listed in the install folder.

## Commands

| Command | What it does |
|---|---|
| `paplay check app.ipa` | Shows name, bundle ID, version, platform and encryption status |
| `paplay install app.ipa` | Converts the IPA and installs it to `~/Applications/PaPlay/` |
| `paplay list` | Lists installed apps |
| `paplay run <name or bundle-id>` | Launches an app (partial names work) |
| `paplay remove <app> [--data]` | Uninstalls the app. `--data` also deletes `~/Library/Containers/<bundle-id>` |
| `paplay settings <app> [options]` | Shows or changes an app's settings (see below) |
| `paplay info <binary>` | Inspects one Mach-O file: platform, encryption, linked dylibs, free header space |
| `paplay patch <binary> [-o out]` | Converts one Mach-O file to Mac Catalyst (no signing) |

`install` options:

- `--inject <file.dylib | X.framework>` embeds a library and makes the app load it at launch (weak link). This is the hook for adding third-party tweaks. The library must already be built for macOS or Mac Catalyst arm64. Repeatable.
- `--keep-extensions` keeps `PlugIns/` (widgets, share extensions). These are removed by default because they're the most common cause of signing and launch problems.
- `--no-sandbox` signs without the App Sandbox. By default apps are sandboxed, so their data lives in `~/Library/Containers/<bundle-id>`, the same way iOS gives each app its own home folder.
- `--hide-titlebar` turns on the app's *Hide title bar* setting (see [Per-app settings](#per-app-settings)) as part of the install. Use it for apps whose top buttons are cut off under it. The choice survives a reinstall.
- `--entitlements file.plist` uses your own entitlements.
- `--dest <dir>` installs somewhere else. This also works with `list`, `run`, `remove` and `settings`.
- `--force` installs even when the binary is encrypted, and replaces a different app that has the same name.

`settings` usage:

```
paplay settings <app> [--width N --height N] [--device default|iphone|ipad] [--orientation default|portrait|landscape] [--hide-titlebar|--show-titlebar] [--reset] [--show]
```

- `<app>` is a name, a bundle ID or the path of a `.app`, like for `run`.
- With no options (or with `--show`) it only prints the app's current settings.
- `--width N --height N` sets the window size in points. Give both; each must be from 200 to 10000. With the default orientation it is only the starting size.
- `--device default|iphone|ipad` sets the device model the app believes it runs on.
- `--orientation default|portrait|landscape`: `portrait` (taller than wide) and `landscape` (wider than tall) lock the window to that shape, with no resizing or full screen; `default` is always resizable.
- `--hide-titlebar` / `--show-titlebar` hides or shows the Mac title bar.
- `--reset` goes back to the defaults, before the other options in the same command are applied.
- Changes apply the next time the app launches, and they are saved the same way as in the Settings… dialog.

```bash
paplay settings "My Game" --width 430 --height 932 --device iphone
paplay settings "My Game" --orientation landscape
paplay settings "My Game" --reset --hide-titlebar
paplay settings "My Game" --show
```

## How it works

The `install` pipeline (`src-tauri/src/install.rs`):

1. **Unpack** the IPA with `ditto` and find `Payload/*.app`.
2. **Check** that the main executable is arm64 and not encrypted (`cryptid == 0`).
3. **Clean the bundle.** It removes `_CodeSignature`, `embedded.mobileprovision`, `SC_Info`, and (by default) `PlugIns`, `Watch` and `AppClips`.
4. **Patch every Mach-O** in the bundle (`src-tauri/src/macho.rs`):
   - A universal binary is reduced to its arm64 slice.
   - `LC_VERSION_MIN_IPHONEOS` / `LC_BUILD_VERSION(platform=iOS)` is replaced by `LC_BUILD_VERSION(platform=MACCATALYST, minos 11.0, sdk 14.0)`. This is the same values PlayCover uses, and it's the key change that makes macOS's loader accept the binary.
   - `@rpath/libswiftUIKit.dylib` is rewritten to `/System/iOSSupport/usr/lib/swift/libswiftUIKit.dylib` (old apps that ship their own Swift runtime).
   - `LC_LOAD_WEAK_DYLIB` entries are added for `PaPlayHelper.dylib` and any `--inject` library.
   - Load commands are rebuilt inside the header padding the linker leaves. If there isn't enough room, the tool stops with an error instead of corrupting the binary. Code and data sections are never touched.
5. **Edit Info.plist.** It removes `UISupportedDevices`, sets `UIDeviceFamily = [1,2]` (Catalyst needs the iPad family) and sets `LSMinimumSystemVersion = 12.0`.
6. **Sign ad-hoc**, innermost first: loose binaries, then `.framework`s, then the app with entitlements. Before signing it runs `xattr -cr` so quarantine flags don't block the app.
7. **Move** the app to `~/Applications/PaPlay/<Name>.app`, where it shows up in Launchpad and Spotlight.
8. **Restore settings.** If you saved per-app settings for this app before (or passed `--hide-titlebar`), they are applied to the new copy.

## Keymapping and IPA sources

- **Keymapping:** in the app's **Settings…** dialog, add a key and its position as X % / Y % of the window. Saving restarts the app if it is running; otherwise it applies the next time the app starts. Command, Escape and the F keys can't be mapped.
- **IPA Sources:** add the https URL of a source in the sidebar's IPA Sources page, then download an app; it goes to the normal Install page.

## PaPlay vs PlayCover

| | PlayCover | PaPlay |
|---|---|---|
| IPA → Mac app conversion | ✅ | ✅ |
| Mach-O platform patch, fat stripping, Swift UIKit fix | ✅ | ✅ |
| Ad-hoc signing + sandbox | ✅ | ✅ |
| GUI app library | ✅ SwiftUI | ✅ Tauri + React |
| Keymapping / touch-to-keyboard | ✅ PlayTools | ✅ built in: a key taps or holds a fixed point (no mouse-look or on-screen editor) |
| IPA source/store browser | ✅ | ✅ AltStore- and PlayCover-format sources you add yourself; none built in |

## Roadmap ideas

- Real app icons in the library (iOS PNGs are CgBI-compressed and need decoding first).
- Richer keymapping: joystick, mouse-look and an on-screen position editor.

## Troubleshooting

- **"app is damaged / can't be opened"**: run `xattr -cr ~/Applications/PaPlay/<App>.app` and try again.
- **The app opens then closes immediately**: check Console.app for the crash reason. Common causes are an encrypted binary, an app that needs entitlements ad-hoc signing can't give (iCloud, push, Sign in with Apple), or jailbreak/anti-tamper checks.
- **`not enough header padding`**: the binary has no space for new load commands. Try without `--inject`. Old apps whose version command grows from 16 to 24 bytes almost always still fit.

Use this only with apps you own or have the right to run.


<!-- knowledge-graph:start -->
## Knowledge base (kg)

- Start with `kg context "<task>"`.
- Use `kg brief "<question>"` or `kg search "<question>" --brief` for verified evidence with citations.
- Inspect matches with `kg search "<topic>" --explain` and `kg show <id>`.
- After edits run `kg affected` and `kg check`. Save verified decisions with `kg save`.
<!-- knowledge-graph:end -->
