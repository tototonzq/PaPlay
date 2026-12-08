import { invoke } from "@tauri-apps/api/core";
import type { InstallDirInfo } from "../types/app";

export async function getInstallDir(): Promise<InstallDirInfo> {
  return invoke("get_install_dir");
}

/** `null` goes back to `~/Applications/PaPlay`. */
export async function setInstallDir(path: string | null): Promise<InstallDirInfo> {
  return invoke("set_install_dir", { path });
}

export async function getAppVersion(): Promise<string> {
  return invoke("app_version");
}

export async function setDockIcon(dark: boolean): Promise<void> {
  return invoke("set_dock_icon", { dark });
}
