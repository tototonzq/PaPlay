use std::process::ExitCode;

/// With arguments this is the `rustcover` command line; without, it opens the app window.
fn main() -> ExitCode {
    // Older macOS passes a process serial number when the app is opened from Finder
    let args: Vec<String> = std::env::args().skip(1).filter(|a| !a.starts_with("-psn_")).collect();
    if args.is_empty() {
        rustcover_lib::run();
        ExitCode::SUCCESS
    } else {
        rustcover_lib::cli::main(args)
    }
}
