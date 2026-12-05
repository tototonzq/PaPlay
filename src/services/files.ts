import { open } from "@tauri-apps/plugin-dialog";

/** `label` names the file type in the native dialog's filter (pass a translated one). */
export async function pickIpa(label = "iOS App"): Promise<string | null> {
  const selected = await open({
    multiple: false,
    filters: [{ name: label, extensions: ["ipa"] }],
  });
  return typeof selected === "string" ? selected : null;
}

/** A `.dylib` file or a `.framework` folder to embed with `--inject`. */
export async function pickInjectLibrary(directory: boolean, label = "Dynamic library"): Promise<string | null> {
  const selected = await open({
    multiple: false,
    directory,
    filters: directory ? undefined : [{ name: label, extensions: ["dylib"] }],
  });
  return typeof selected === "string" ? selected : null;
}

export async function pickEntitlements(label = "Entitlements"): Promise<string | null> {
  const selected = await open({
    multiple: false,
    filters: [{ name: label, extensions: ["plist", "entitlements"] }],
  });
  return typeof selected === "string" ? selected : null;
}

export async function pickFolder(defaultPath?: string): Promise<string | null> {
  const selected = await open({ directory: true, multiple: false, defaultPath });
  return typeof selected === "string" ? selected : null;
}

export function isIpa(path: string): boolean {
  return path.toLowerCase().endsWith(".ipa");
}
