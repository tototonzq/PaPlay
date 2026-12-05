import { open } from "@tauri-apps/plugin-dialog";

export async function pickIpa(): Promise<string | null> {
  const selected = await open({
    multiple: false,
    filters: [{ name: "iOS App", extensions: ["ipa"] }],
  });
  return typeof selected === "string" ? selected : null;
}

/** A `.dylib` file or a `.framework` folder to embed with `--inject`. */
export async function pickInjectLibrary(directory: boolean): Promise<string | null> {
  const selected = await open({
    multiple: false,
    directory,
    filters: directory ? undefined : [{ name: "Dynamic library", extensions: ["dylib"] }],
  });
  return typeof selected === "string" ? selected : null;
}

export async function pickEntitlements(): Promise<string | null> {
  const selected = await open({
    multiple: false,
    filters: [{ name: "Entitlements", extensions: ["plist", "entitlements"] }],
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
