import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";

export interface SourceApp {
  name: string;
  bundleId: string;
  developer: string | null;
  version: string;
  size: number | null;
  description: string | null;
  downloadUrl: string;
}

export interface Catalog {
  name: string;
  apps: SourceApp[];
}

export interface DownloadProgress {
  url: string;
  received: number;
  total: number | null;
}

export async function listSources(): Promise<string[]> {
  return invoke("list_sources");
}

export async function addSource(url: string): Promise<string[]> {
  return invoke("add_source", { url });
}

export async function removeSource(url: string): Promise<string[]> {
  return invoke("remove_source", { url });
}

export async function fetchSource(url: string): Promise<Catalog> {
  return invoke("fetch_source", { url });
}

/** `url` must be one `fetchSource(source)` returned. Resolves to the IPA's path, or `null` when cancelled. */
export async function downloadSourceApp(source: string, url: string): Promise<string | null> {
  return invoke("download_source_app", { source, url });
}

export async function cancelSourceDownload(): Promise<void> {
  return invoke("cancel_source_download");
}

export function onDownloadProgress(handler: (progress: DownloadProgress) => void): Promise<UnlistenFn> {
  return listen<DownloadProgress>("source-download-progress", (event) => handler(event.payload));
}
