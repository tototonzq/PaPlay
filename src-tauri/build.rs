use std::path::PathBuf;
use std::process::Command;

fn main() {
    build_helper();
    tauri_build::build()
}

/// Compile the Mac Catalyst helper dylib that `install` embeds to apply per-app settings.
fn build_helper() {
    let src = "helpers/paplay_helper.m";
    println!("cargo:rerun-if-changed={src}");
    let out = PathBuf::from(std::env::var("OUT_DIR").unwrap()).join("PaPlayHelper.dylib");
    let sdk = Command::new("xcrun")
        .args(["--sdk", "macosx", "--show-sdk-path"])
        .output()
        .expect("failed to run `xcrun` (install Xcode or the Command Line Tools)");
    let sdk_path = String::from_utf8_lossy(&sdk.stdout).trim().to_string();
    if !sdk.status.success() || sdk_path.is_empty() {
        panic!("`xcrun --show-sdk-path` failed (install Xcode or the Command Line Tools)");
    }
    let sdk = sdk_path;
    let status = Command::new("xcrun")
        .args(["--sdk", "macosx", "clang", "-target", "arm64-apple-ios14.0-macabi"])
        .args(["-dynamiclib", "-fobjc-arc"])
        .arg("-iframework")
        .arg(format!("{sdk}/System/iOSSupport/System/Library/Frameworks"))
        .args(["-framework", "UIKit", "-framework", "Foundation", "-framework", "Security"])
        .args(["-install_name", "@executable_path/Frameworks/PaPlayHelper.dylib"])
        .arg("-o")
        .arg(&out)
        .arg(src)
        .status()
        .expect("failed to run `xcrun clang` (install Xcode or the Command Line Tools)");
    if !status.success() {
        panic!("failed to compile {src} for Mac Catalyst (needs a macOS SDK with System/iOSSupport)");
    }
}
