/** An app in the install folder (`list_apps`). */
export interface InstalledApp {
  name: string;
  bundleId: string;
  version: string;
  /** Full path of the `.app`; also the app's identity in the UI. */
  path: string;
  /** `~/Library/Containers/<bundle-id>`, where a sandboxed app keeps its data. */
  dataDir: string;
  hasData: boolean;
}

/** What `inspect_ipa` reads from an IPA before installing it. */
export interface IpaInfo {
  path: string;
  name: string;
  bundleId: string;
  version: string;
  platform: string | null;
  encrypted: boolean | null;
  padding: number | null;
  /** Set when the main binary can't run on Apple Silicon at all. */
  binaryError: string | null;
}

export interface InstallRequest {
  ipa: string;
  inject: string[];
  keepExtensions: boolean;
  sandbox: boolean;
  entitlements: string | null;
  force: boolean;
  hideTitlebar: boolean;
}

export interface InstallDirInfo {
  path: string;
  isDefault: boolean;
}
