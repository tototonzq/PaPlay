import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { revealItemInDir } from "@tauri-apps/plugin-opener";
import type { InstallRequest, InstalledApp, IpaInfo } from "../types/app";

export async function listApps(): Promise<InstalledApp[]> {
  return invoke("list_apps");
}

export async function inspectIpa(path: string): Promise<IpaInfo> {
  return invoke("inspect_ipa", { path });
}

export async function installIpa(request: InstallRequest): Promise<InstalledApp> {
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
  return invoke("uninstall_app", { path, withData });
}

export async function revealInFinder(path: string): Promise<void> {
  return revealItemInDir(path);
}
