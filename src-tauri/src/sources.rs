//! IPA sources: JSON catalogs at URLs the user adds (none are built in), and the downloads
//! made from them. Network goes through `/usr/bin/curl`, https only.

use serde::Serialize;
use serde_json::Value;
use std::collections::hash_map::DefaultHasher;
use std::fs;
use std::hash::{Hash, Hasher};
use std::io::{BufRead, BufReader, Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::time::{Duration, SystemTime};

const CURL: &str = "/usr/bin/curl";
const MAX_URL_LEN: usize = 2048;
const MAX_SOURCE_BYTES: u64 = 20 * 1024 * 1024;
const SOURCE_TIMEOUT_SECS: u32 = 60;
const MAX_IPA_BYTES: u64 = 8 * 1024 * 1024 * 1024;
const IPA_TIMEOUT_SECS: u32 = 6 * 60 * 60;
const MAX_APPS: usize = 5000;
/// Downloaded IPAs older than this are removed when PaPlay starts.
const KEEP_DOWNLOADS: Duration = Duration::from_secs(7 * 24 * 60 * 60);

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SourceApp {
    pub name: String,
    pub bundle_id: String,
    pub developer: Option<String>,
    pub version: String,
    pub size: Option<u64>,
    pub description: Option<String>,
    pub download_url: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct Catalog {
    pub name: String,
    pub apps: Vec<SourceApp>,
}

// --------------------------------------------------------------------------
// URLs and the saved list (<config>/sources.json)
// --------------------------------------------------------------------------

/// The trimmed URL when it is a plain `https://host…` one. Anything else (other schemes,
/// credentials, spaces) is refused, so what reaches curl can't be an option or a local file.
pub fn validate_url(url: &str) -> Result<String, String> {
    let url = url.trim();
    let bad = || "Enter a full https:// URL".to_string();
    if url.len() > MAX_URL_LEN || url.chars().any(|c| c.is_whitespace() || c.is_control() || c == '\\') {
        return Err(bad());
    }
    let scheme = url.get(..8).filter(|s| s.eq_ignore_ascii_case("https://")).ok_or_else(bad)?;
    let rest = &url[scheme.len()..];
    let authority = rest.split(['/', '?', '#']).next().unwrap_or_default();
    if authority.is_empty() || authority.starts_with(':') || authority.contains('@') {
        return Err(bad());
    }
    Ok(format!("https://{rest}"))
}

fn list_file(config_dir: &Path) -> PathBuf {
    config_dir.join("sources.json")
}

/// The user's sources. A damaged file is an error, so adding one never silently wipes the rest.
pub fn list(config_dir: &Path) -> Result<Vec<String>, String> {
    let path = list_file(config_dir);
    match fs::read_to_string(&path) {
        Ok(text) => serde_json::from_str(&text).map_err(|e| format!("Couldn't read {}: {e}", path.display())),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(Vec::new()),
        Err(e) => Err(format!("Couldn't read {}: {e}", path.display())),
    }
}

fn save(config_dir: &Path, urls: &[String]) -> Result<(), String> {
    let fail = |e: std::io::Error| format!("Couldn't save sources: {e}");
    fs::create_dir_all(config_dir).map_err(fail)?;
    let path = list_file(config_dir);
    let staged = path.with_extension("json.tmp");
    let json = serde_json::to_string_pretty(urls).map_err(|e| e.to_string())?;
    fs::write(&staged, json).map_err(fail)?;
    fs::rename(&staged, &path).map_err(fail)
}

pub fn add(config_dir: &Path, url: &str) -> Result<Vec<String>, String> {
    let url = validate_url(url)?;
    let mut urls = list(config_dir)?;
    if urls.contains(&url) {
        return Err("That source is already in the list".into());
    }
    urls.push(url);
    save(config_dir, &urls)?;
    Ok(urls)
}

pub fn remove(config_dir: &Path, url: &str) -> Result<Vec<String>, String> {
    let mut urls = list(config_dir)?;
    urls.retain(|u| u != url);
    save(config_dir, &urls)?;
    Ok(urls)
}

// --------------------------------------------------------------------------
// parsing (AltStore and PlayCover formats)
// --------------------------------------------------------------------------

fn text(value: &Value, key: &str, max: usize) -> Option<String> {
    let s = value.get(key)?.as_str()?.trim();
    (!s.is_empty()).then(|| s.chars().take(max).collect())
}

fn usable_url(value: &Value, key: &str) -> Option<String> {
    validate_url(value.get(key)?.as_str()?).ok()
}

fn size(value: &Value) -> Option<u64> {
    value.get("size")?.as_u64().filter(|&n| n > 0)
}

fn altstore_app(app: &Value) -> Option<SourceApp> {
    // `versions` is newest first; sources without it carry the fields on the app itself
    let release = app
        .get("versions")
        .and_then(Value::as_array)
        .and_then(|all| all.iter().find(|v| usable_url(v, "downloadURL").is_some()))
        .unwrap_or(app);
    let download_url = usable_url(release, "downloadURL")?;
    let bundle_id = text(app, "bundleIdentifier", 200).unwrap_or_default();
    Some(SourceApp {
        name: text(app, "name", 200).or_else(|| (!bundle_id.is_empty()).then(|| bundle_id.clone()))?,
        developer: text(app, "developerName", 200),
        version: text(release, "version", 60).unwrap_or_default(),
        size: size(release),
        description: text(app, "localizedDescription", 600),
        bundle_id,
        download_url,
    })
}

fn playcover_app(app: &Value) -> Option<SourceApp> {
    let download_url = usable_url(app, "link")?;
    let bundle_id = text(app, "bundleID", 200).unwrap_or_default();
    Some(SourceApp {
        name: text(app, "name", 200).or_else(|| (!bundle_id.is_empty()).then(|| bundle_id.clone()))?,
        developer: None,
        version: text(app, "version", 60).unwrap_or_default(),
        size: None,
        description: None,
        bundle_id,
        download_url,
    })
}

/// Reads either format; `url` names a PlayCover source, which has no name of its own.
/// Unknown fields are ignored and apps without a usable https link are left out.
pub fn parse(url: &str, json: &[u8]) -> Result<Catalog, String> {
    let json = json.strip_prefix(b"\xef\xbb\xbf").unwrap_or(json);
    let root: Value = serde_json::from_slice(json).map_err(|e| format!("The source isn't valid JSON: {e}"))?;
    let host = url.trim_start_matches("https://").split(['/', '?', '#']).next().unwrap_or(url);
    let (name, apps, read): (_, _, fn(&Value) -> Option<SourceApp>) = if let Some(apps) = root.as_array() {
        (None, apps, playcover_app)
    } else if let Some(apps) = root.get("apps").and_then(Value::as_array) {
        (text(&root, "name", 200), apps, altstore_app)
    } else {
        return Err("This is not an AltStore or PlayCover source".into());
    };
    Ok(Catalog {
        name: name.unwrap_or_else(|| host.to_string()),
        apps: apps.iter().filter_map(read).take(MAX_APPS).collect(),
    })
}

// --------------------------------------------------------------------------
// network
// --------------------------------------------------------------------------

fn curl_args(url: &str, max_bytes: u64, max_secs: u32) -> Vec<String> {
    let (max_bytes, max_secs) = (max_bytes.to_string(), max_secs.to_string());
    [
        "-q", // first: ignore the user's ~/.curlrc
        "--globoff",
        "--silent",
        "--show-error",
        "--fail",
        "--location",
        "--max-redirs",
        "10",
        "--proto",
        "=https",
        "--proto-redir",
        "=https",
        "--connect-timeout",
        "20",
        "--speed-limit",
        "1024",
        "--speed-time",
        "60",
        "--max-time",
        &max_secs,
        "--max-filesize",
        &max_bytes,
        // Headers on stderr give the total for the progress bar
        "--dump-header",
        "/dev/stderr",
        "--",
        url,
    ]
    .map(String::from)
    .to_vec()
}

/// Streams `url` into `out`; `Ok(false)` means `cancel` was set. curl writes to a pipe so the
/// size cap holds even without a Content-Length, and curl stops if PaPlay quits.
fn transfer(
    url: &str,
    max_bytes: u64,
    max_secs: u32,
    out: &mut (dyn Write + Send),
    cancel: &AtomicBool,
    progress: &mut dyn FnMut(u64, Option<u64>),
) -> Result<bool, String> {
    let url = validate_url(url)?;
    let mut child = Command::new(CURL)
        .args(curl_args(&url, max_bytes, max_secs))
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("Couldn't run curl: {e}"))?;
    let mut stdout = child.stdout.take().ok_or("Couldn't read from curl")?;
    let stderr = child.stderr.take().ok_or("Couldn't read from curl")?;
    let received = AtomicU64::new(0);
    let total = AtomicU64::new(0);
    let failed = AtomicBool::new(false);

    std::thread::scope(|scope| {
        let (received, total, failed) = (&received, &total, &failed);
        let copier = scope.spawn(move || {
            let mut buffer = vec![0u8; 64 * 1024];
            let result = loop {
                match stdout.read(&mut buffer) {
                    Ok(0) => break out.flush().map_err(|e| format!("Couldn't save the download: {e}")),
                    Ok(n) => {
                        if received.fetch_add(n as u64, Ordering::SeqCst) + n as u64 > max_bytes {
                            break Err(format!("The file is larger than {} MB", max_bytes / (1024 * 1024)));
                        }
                        if let Err(e) = out.write_all(&buffer[..n]) {
                            break Err(format!("Couldn't save the download: {e}"));
                        }
                    }
                    Err(e) => break Err(format!("Couldn't read from curl: {e}")),
                }
            };
            failed.store(result.is_err(), Ordering::SeqCst);
            result
        });
        let messages = scope.spawn(move || {
            let mut message = String::new();
            for line in BufReader::new(stderr).split(b'\n').map_while(Result::ok) {
                let line = String::from_utf8_lossy(&line);
                let line = line.trim();
                let lower = line.to_ascii_lowercase();
                if lower.starts_with("http/") {
                    // A redirect's length is not the file's
                    total.store(0, Ordering::SeqCst);
                } else if let Some(length) = lower.strip_prefix("content-length:") {
                    total.store(length.trim().parse().unwrap_or(0), Ordering::SeqCst);
                } else if let Some(error) = line.strip_prefix("curl: ") {
                    message = error.to_string();
                }
            }
            message
        });

        let mut cancelled = false;
        let mut reported = 0;
        let status = loop {
            cancelled |= cancel.load(Ordering::SeqCst);
            if cancelled || failed.load(Ordering::SeqCst) {
                let _ = child.kill();
                break child.wait();
            }
            match child.try_wait() {
                Ok(None) => {}
                Ok(Some(status)) => break Ok(status),
                Err(e) => break Err(e),
            }
            let now = received.load(Ordering::SeqCst);
            if now != reported {
                reported = now;
                progress(now, Some(total.load(Ordering::SeqCst)).filter(|&t| t > 0));
            }
            std::thread::sleep(Duration::from_millis(150));
        };
        let copied = copier.join().map_err(|_| "The download failed".to_string())?;
        let message = messages.join().unwrap_or_default();
        if cancelled {
            return Ok(false);
        }
        copied?;
        let status = status.map_err(|e| format!("Couldn't run curl: {e}"))?;
        if !status.success() {
            let reason = if message.is_empty() { status.to_string() } else { message };
            return Err(format!("Couldn't download: {reason}"));
        }
        Ok(true)
    })
}

pub fn fetch(url: &str) -> Result<Catalog, String> {
    let mut body = Vec::new();
    transfer(url, MAX_SOURCE_BYTES, SOURCE_TIMEOUT_SECS, &mut body, &AtomicBool::new(false), &mut |_, _| {})?;
    parse(url, &body)
}

// --------------------------------------------------------------------------
// downloads
// --------------------------------------------------------------------------

/// PaPlay's own file name for a download: nothing from the server ends up in a path.
fn file_name(url: &str) -> String {
    let mut hasher = DefaultHasher::new();
    url.hash(&mut hasher);
    format!("download-{:016x}.ipa", hasher.finish())
}

/// Downloads `url` into `dir`, staged under `.part` and renamed once complete.
/// `Ok(None)` means it was cancelled. A failed or cancelled download leaves nothing behind.
pub fn download(
    url: &str,
    dir: &Path,
    cancel: &AtomicBool,
    progress: &mut dyn FnMut(u64, Option<u64>),
) -> Result<Option<PathBuf>, String> {
    let fail = |e: std::io::Error| format!("Couldn't save the download: {e}");
    fs::create_dir_all(dir).map_err(fail)?;
    let target = dir.join(file_name(url));
    let staged = target.with_extension("ipa.part");
    let result = (|| {
        let mut file = fs::File::create(&staged).map_err(fail)?;
        if !transfer(url, MAX_IPA_BYTES, IPA_TIMEOUT_SECS, &mut file, cancel, progress)? {
            return Ok(None);
        }
        drop(file);
        let mut magic = [0u8; 2];
        let is_zip = fs::File::open(&staged).and_then(|mut f| f.read_exact(&mut magic)).is_ok() && &magic == b"PK";
        if !is_zip {
            return Err("The downloaded file isn't an IPA".to_string());
        }
        fs::rename(&staged, &target).map_err(fail)?;
        Ok(Some(target.clone()))
    })();
    let _ = fs::remove_file(&staged); // already gone after a successful rename
    result
}

/// Removes partial downloads left by a quit, and IPAs older than a week.
pub fn clean_downloads(dir: &Path) {
    let Ok(entries) = fs::read_dir(dir) else { return };
    for entry in entries.flatten() {
        let name = entry.file_name();
        let name = name.to_string_lossy();
        let old = entry
            .metadata()
            .and_then(|m| m.modified())
            .is_ok_and(|t| SystemTime::now().duration_since(t).is_ok_and(|age| age > KEEP_DOWNLOADS));
        if name.starts_with("download-") && (name.ends_with(".part") || (name.ends_with(".ipa") && old)) {
            let _ = fs::remove_file(entry.path());
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_dir(tag: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("paplay-sources-{tag}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn only_plain_https_urls_are_accepted() {
        assert_eq!(validate_url(" HTTPS://example.com/a.json ").unwrap(), "https://example.com/a.json");
        assert!(validate_url("https://example.com:8443/a?x=1&y=[2]").is_ok());
        for bad in [
            "",
            "example.com",
            "http://example.com",
            "file:///etc/passwd",
            "ftp://example.com",
            "-o/tmp/x",
            "--config=/tmp/x",
            "https://",
            "https:///path",
            "https://:443/",
            "https://user:pw@example.com/",
            "https://exa mple.com/",
            "https://example.com/a\nb",
            "https://example.com\\@evil/",
            "https:/é",
        ] {
            assert!(validate_url(bad).is_err(), "{bad:?}");
        }
        assert!(validate_url(&format!("https://example.com/{}", "a".repeat(MAX_URL_LEN))).is_err());
    }

    #[test]
    fn curl_is_https_only_and_the_url_cannot_be_an_option() {
        let args = curl_args("https://example.com/", 10, 5);
        assert_eq!(args[0], "-q");
        assert_eq!(args[args.len() - 2..], ["--".to_string(), "https://example.com/".to_string()]);
        for flag in ["--proto", "--proto-redir"] {
            let at = args.iter().position(|a| a == flag).unwrap();
            assert_eq!(args[at + 1], "=https");
        }
    }

    #[test]
    fn parses_an_altstore_source() {
        let json = br#"{"name":"Mine","extra":1,"apps":[
            {"name":"New","bundleIdentifier":"a.b","developerName":"Dev","localizedDescription":"About",
             "version":"1","downloadURL":"https://example.com/old.ipa",
             "versions":[{"version":"3","downloadURL":"http://example.com/3.ipa"},
                         {"version":"2","downloadURL":"https://example.com/2.ipa","size":42,"minOSVersion":"15"}]},
            {"name":"Flat","bundleIdentifier":"c.d","version":"5","downloadURL":"https://example.com/5.ipa","size":"big"},
            {"name":"NoLink","bundleIdentifier":"e.f"},
            {"name":"Insecure","downloadURL":"http://example.com/x.ipa"},
            "junk"]}"#;
        let catalog = parse("https://example.com/s.json", json).unwrap();
        assert_eq!(catalog.name, "Mine");
        assert_eq!(catalog.apps.len(), 2);
        let new = &catalog.apps[0];
        assert_eq!((new.version.as_str(), new.size, new.download_url.as_str()), ("2", Some(42), "https://example.com/2.ipa"));
        assert_eq!((new.developer.as_deref(), new.description.as_deref()), (Some("Dev"), Some("About")));
        let flat = &catalog.apps[1];
        assert_eq!((flat.version.as_str(), flat.size), ("5", None));
    }

    #[test]
    fn parses_a_playcover_source() {
        let json = b"\xef\xbb\xbf[{\"bundleID\":\"a.b\",\"name\":\"A\",\"version\":\"1.0\",\"link\":\"https://example.com/a.ipa\",\"itunesLookup\":\"x\"},
            {\"bundleID\":\"c.d\",\"name\":\"C\",\"link\":\"file:///etc/passwd\"}]";
        let catalog = parse("https://host.example/s.json", json).unwrap();
        assert_eq!(catalog.name, "host.example");
        assert_eq!(catalog.apps.len(), 1);
        assert_eq!((catalog.apps[0].bundle_id.as_str(), catalog.apps[0].version.as_str()), ("a.b", "1.0"));
    }

    #[test]
    fn other_documents_are_refused() {
        for bad in ["<html>", "{}", "\"x\"", "{\"apps\":{}}"] {
            assert!(parse("https://example.com/", bad.as_bytes()).is_err(), "{bad}");
        }
    }

    #[test]
    fn the_source_list_is_saved_and_starts_empty() {
        let dir = temp_dir("list");
        assert!(list(&dir).unwrap().is_empty());
        assert_eq!(add(&dir, "https://example.com/a.json").unwrap().len(), 1);
        assert!(add(&dir, "https://example.com/a.json").is_err());
        assert!(add(&dir, "http://example.com/b.json").is_err());
        assert_eq!(list(&dir).unwrap(), ["https://example.com/a.json"]);
        assert!(remove(&dir, "https://example.com/a.json").unwrap().is_empty());
        fs::write(list_file(&dir), "not json").unwrap();
        assert!(add(&dir, "https://example.com/a.json").is_err());
        fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn file_names_are_ours_and_cleanup_removes_partials_only() {
        let name = file_name("https://example.com/../../evil.sh");
        assert!(name.starts_with("download-") && name.ends_with(".ipa") && !name.contains('/'));
        let dir = temp_dir("clean");
        for f in ["download-1.ipa", "download-2.ipa.part", "keep.txt"] {
            fs::write(dir.join(f), "x").unwrap();
        }
        clean_downloads(&dir);
        assert!(dir.join("download-1.ipa").exists() && dir.join("keep.txt").exists());
        assert!(!dir.join("download-2.ipa.part").exists());
        fs::remove_dir_all(&dir).unwrap();
    }
}
