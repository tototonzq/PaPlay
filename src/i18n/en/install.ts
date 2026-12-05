// English strings for the "install" area. Keys are "install.<name>"; use {name} for values.
// Also holds "ui.*" (shared UI components) and "errors.*" (frontend-side error text).
const install = {
  // Page
  "install.title": "Install IPA",
  "install.description": "Convert a decrypted iOS app to Mac Catalyst, sign it and add it to your library.",

  // Drop zone
  "install.drop.reading": "Reading {name}…",
  "install.drop.readingHint": "Checking the app's architecture and encryption.",
  "install.drop.dragging": "Drop to read this IPA",
  "install.drop.idle": "Drop an .ipa file here",
  "install.drop.hint": "It must be decrypted: App Store downloads are FairPlay-encrypted and won't launch.",
  "install.drop.choose": "Choose file…",

  // IPA card
  "install.card.change": "Change…",
  "install.card.clear": "Clear",
  "install.card.platform": "Platform",
  "install.card.architecture": "Architecture",
  "install.card.headerSpace": "Header space",
  "install.card.bytes": "{count} bytes",
  "install.card.encrypted": "FairPlay-encrypted — use a decrypted IPA",
  "install.card.ready": "Ready to install",

  // File row
  "install.file.remove": "Remove",
  "install.file.entitlements": "Entitlements: {name}",

  // Options
  "install.options.title": "Options",
  "install.options.description": "The defaults suit most apps.",
  "install.options.sandbox": "App Sandbox",
  "install.options.sandboxCustom": "Set by your custom entitlements.",
  "install.options.sandboxDefault": "Keep the app's data in its own container, the way iOS does.",
  "install.options.extensions": "Keep app extensions",
  "install.options.extensionsHint": "Widgets and share extensions are removed by default; they often break signing.",
  "install.options.titlebar": "Hide title bar",
  "install.options.titlebarHint": "For apps whose top buttons are cut off under the Mac title bar.",
  "install.options.force": "Install even though it's encrypted",
  "install.options.forceHint": "The app will install but won't launch until you use a decrypted IPA.",

  // Advanced
  "install.advanced.title": "Advanced",
  "install.advanced.description":
    "Inject a prebuilt macOS arm64 library (for example a keymapping tweak) or sign with your own entitlements.",
  "install.advanced.addDylib": "Add .dylib…",
  "install.advanced.addFramework": "Add .framework…",
  "install.advanced.entitlements": "Use custom entitlements…",
  "install.advanced.needFramework": "Choose a .framework folder",

  // Install button and blockers
  "install.action.install": "Install {name}",
  "install.blocked.arch": "This app can't run on Apple Silicon.",
  "install.blocked.encrypted": "Needs a decrypted IPA.",

  // Progress
  "install.progress.installing": "Installing…",
  "install.progress.installingHint": "This takes a few seconds for most apps.",
  "install.progress.done": "Installed",
  "install.progress.doneHint": "It's in your library, Launchpad and Spotlight.",
  "install.progress.failed": "Install failed",
  "install.progress.failedHint": "Nothing was installed. The error is below.",
  "install.progress.starting": "Starting…",
  "install.progress.hideDetails": "Hide details",
  "install.progress.showDetails.one": "Show details ({count} line)",
  "install.progress.showDetails.other": "Show details ({count} lines)",

  // Known step headers sent by the backend ("==> <header>")
  "install.step.unpacking": "Unpacking IPA",
  "install.step.cleaning": "Cleaning bundle",
  "install.step.converting": "Converting binaries to Mac Catalyst",
  "install.step.plist": "Updating Info.plist",
  "install.step.signing": "Signing (ad-hoc)",
  "install.step.installing": "Installing",
  "install.step.titlebar": "Embedding title bar helper",
  "install.step.injected": "Embedding injected libraries",

  // Done / failed footers
  "install.done.launch": "Launch {name}",
  "install.done.viewInLibrary": "View in library",
  "install.done.another": "Install another",
  "install.failed.back": "Back to options",
  "install.failed.chooseAnother": "Choose another IPA",

  // Toasts
  "install.toast.readFailed": "Couldn't read {name}: {error}",
  "install.toast.busy": "Wait for the current install to finish",
  "install.toast.installed": "Installed {name}",
  "install.toast.installFailed": "Couldn't install {name}: {error}",

  // Native file dialog filter names
  "install.dialog.ipa": "iOS App",
  "install.dialog.dylib": "Dynamic library",
  "install.dialog.entitlements": "Entitlements",

  // Frontend-side errors (the shared ui components carry no text of their own)
  "errors.unknown": "Unknown error",
} as const;
export default install;
