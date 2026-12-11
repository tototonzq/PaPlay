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

/** The device the app believes it runs on (`default` leaves the app's own choice alone). */
export type DeviceModel = "default" | "iphone" | "ipad";

/** Which way the window is oriented (`default` leaves the size as set, or the app's own). */
export type Orientation = "default" | "portrait" | "landscape";

/** A keyboard key that acts as a touch while held. */
export interface KeyBinding {
  /** Key name such as `a`, `space` or `up` (the physical key, whatever the keyboard layout). */
  key: string;
  /** Permille (0..=1000) of the app window, left to right and top to bottom. */
  x: number;
  y: number;
}

/** Per-app launch settings (`get_app_settings` / `set_app_settings`). */
export interface AppSettings {
  /** Window size in points; both set, or both `null` for the app's default. */
  windowWidth: number | null;
  windowHeight: number | null;
  hideTitlebar: boolean;
  deviceModel: DeviceModel;
  orientation: Orientation;
  /** Left out by the backend when empty. */
  keymap?: KeyBinding[];
}
