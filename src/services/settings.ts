import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import type { InstallDirInfo } from "../types/app";

export async function getInstallDir(): Promise<InstallDirInfo> {
  return invoke("get_install_dir");
}

/** `null` goes back to `~/Applications/RustCover`. */
export async function setInstallDir(path: string | null): Promise<InstallDirInfo> {
  return invoke("set_install_dir", { path });
}

export async function getAppVersion(): Promise<string> {
  return invoke("app_version");
}

export async function pickFolder(defaultPath?: string): Promise<string | null> {
  const selected = await open({ directory: true, multiple: false, defaultPath });
  return typeof selected === "string" ? selected : null;
}
