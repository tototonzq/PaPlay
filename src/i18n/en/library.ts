// English strings for the "library" area. Keys are "library.<name>"; use {name} for values.
const library = {
  // Library page
  "library.title": "Library",
  "library.count.one": "1 iOS app installed on this Mac.",
  "library.count.other": "{count} iOS apps installed on this Mac.",
  "library.installIpa": "Install IPA",
  "library.launchApp": "Launch {name}",
  "library.empty.title": "No apps yet",
  "library.empty.description": "Install a decrypted .ipa and it shows up here, in Launchpad and in Spotlight.",
  "library.empty.choose": "Choose an IPA…",

  // App detail page and right-click menu
  "library.action.launch": "Launch",
  "library.action.showInFinder": "Show in Finder",
  "library.action.settings": "Settings…",
  "library.action.remove": "Remove…",
  "library.detail.version": "Version {version} · {bundleId}",
  "library.detail.section": "Details",
  "library.detail.location": "Location",
  "library.detail.savedData": "Saved data",
  "library.detail.savedData.none": "Not created yet — the app hasn't been opened",
  "library.detail.bundleId": "Bundle ID",
  "library.detail.versionLabel": "Version",
  "library.cli.title": "Command line",
  "library.cli.description": "The same app from Terminal.",

  // Remove dialog
  "library.remove.title": "Remove {name}?",
  "library.remove.description": "The app is deleted from {path}. You can install it again from its IPA.",
  "library.remove.alsoData": "Also delete saved data",
  "library.remove.cancel": "Cancel",
  "library.remove.confirm": "Remove app",
  "library.remove.confirmWithData": "Remove app and data",

  // Per-app settings dialog
  "library.settings.title": "{name} settings",
  "library.settings.description": "Changes apply the next time the app launches.",
  "library.settings.windowSize": "Window size",
  "library.settings.windowSize.help":
    "Converted iOS apps can open in a window far larger than they were designed for. Set a size in points, or leave both empty for the app's default. A size fixes the window to that shape, fitted to the screen and not resizable.",
  "library.settings.width": "Width",
  "library.settings.height": "Height",
  "library.settings.sizePlaceholder": "Default",
  "library.settings.preset.default": "Default",
  "library.settings.error.incomplete": "Set both width and height, or clear both to use the app's default.",
  "library.settings.error.range": "Width and height must each be a whole number from {min} to {max}.",
  "library.settings.orientation": "Orientation",
  "library.settings.orientation.help":
    "Portrait makes the window taller than wide, Landscape wider than tall. Applied to the size above, else to the iPhone or iPad shape, else to the app's own default size, which stays resizable.",
  "library.settings.orientation.default": "App default",
  "library.settings.orientation.portrait": "Portrait",
  "library.settings.orientation.landscape": "Landscape",
  "library.settings.device": "Device model",
  "library.settings.device.help": "The device the app thinks it is running on. iPhone or iPad also fixes the window to that shape, fitted to the screen and not resizable. With App default and no size, the window stays freely resizable.",
  "library.settings.device.default": "App default",
  "library.settings.hideTitlebar": "Hide title bar",
  "library.settings.hideTitlebar.help": "For apps whose top buttons are cut off under the Mac title bar.",
  "library.settings.loadError": "Couldn't read the settings: {error}",
  "library.settings.saveError": "Couldn't save the settings: {error}",
  "library.settings.cancel": "Cancel",
  "library.settings.save": "Save",
  "library.settings.saving": "Saving…",
  "library.settings.saved": "Saved {name} settings. They apply the next time it launches.",

  // Toasts from app actions
  "library.toast.listError": "Couldn't read installed apps: {error}",
  "library.toast.launching": "Launching {name}…",
  "library.toast.launchError": "Couldn't launch {name}: {error}",
  "library.toast.removed": "Removed {name}",
  "library.toast.removedWithData": "Removed {name} and its data",
  "library.toast.removeError": "Couldn't remove {name}: {error}",
  "library.toast.finderError": "Couldn't open Finder: {error}",
};
export default library;
