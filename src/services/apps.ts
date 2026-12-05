import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { revealItemInDir } from "@tauri-apps/plugin-opener";
import type { AppSettings, InstallRequest, InstalledApp, IpaInfo } from "../types/app";

export async function listApps(): Promise<InstalledApp[]> {
  return invoke("list_apps");
}

/** One lookup per app path, shared by the sidebar, library and detail page. */
const iconCache = new Map<string, Promise<string | null>>();

/** The app's own icon as a `data:` URL, or `null` when its bundle has no icon PNG. */
export function getAppIcon(path: string): Promise<string | null> {
  let request = iconCache.get(path);
  if (!request) {
    request = invoke<string | null>("app_icon", { path });
    iconCache.set(path, request);
    // A failed lookup is retried on the next request instead of staying a letter for the session
    request.catch(() => iconCache.delete(path));
  }
  return request;
}

export async function inspectIpa(path: string): Promise<IpaInfo> {
  return invoke("inspect_ipa", { path });
}

export async function installIpa(request: InstallRequest): Promise<InstalledApp> {
  // Reinstalling replaces the bundle, and with it possibly the icon
  iconCache.clear();
  return invoke("install_ipa", { request });
}

/** Each progress line `install_ipa` prints; step headers start with "==> ". */
export function onInstallProgress(handler: (line: string) => void): Promise<UnlistenFn> {
  return listen<{ line: string }>("install-progress", (event) => handler(event.payload.line));
}

export async function launchApp(path: string): Promise<void> {
  return invoke("launch_app", { path });
}

export async function uninstallApp(path: string, withData: boolean): Promise<void> {
  iconCache.delete(path);
  return invoke("uninstall_app", { path, withData });
}

export async function revealInFinder(path: string): Promise<void> {
  return revealItemInDir(path);
}

export async function getAppSettings(path: string): Promise<AppSettings> {
  return invoke("get_app_settings", { path });
}

/** Re-signs the app, so it can take a few seconds; rejects with a message when the settings are invalid or can't be applied. */
export async function setAppSettings(path: string, settings: AppSettings): Promise<void> {
  return invoke("set_app_settings", { path, settings });
}
