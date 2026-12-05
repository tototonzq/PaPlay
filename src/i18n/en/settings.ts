// English strings for the "settings" area. Keys are "settings.<name>"; use {name} for values.
const settings = {
  "settings.tab.general": "General",
  "settings.tab.appearance": "Appearance",
  "settings.tab.about": "About",

  "settings.general.installFolder.title": "Install folder",
  "settings.general.installFolder.description":
    "Where converted apps go. The default, ~/Applications/PaPlay, shows them in Launchpad and Spotlight.",
  "settings.general.change": "Change…",
  "settings.general.showInFinder": "Show in Finder",
  "settings.general.useDefault": "Use default",
  "settings.general.updated": "Install folder updated",
  "settings.general.readError": "Couldn't read settings: {error}",
  "settings.general.changeError": "Couldn't change the folder: {error}",

  "settings.language.title": "Language",
  "settings.language.description": "Choose the language used throughout the app.",

  "settings.appearance.title": "Theme",
  "settings.appearance.description": "System follows your Mac's light or dark appearance.",
  "settings.appearance.system": "System",
  "settings.appearance.light": "Light",
  "settings.appearance.dark": "Dark",

  "settings.about.description":
    "Runs iOS apps on Apple Silicon Macs: it converts each binary to Mac Catalyst, signs the app ad-hoc and installs it like a regular Mac app. Use it only with apps you own or have the right to run.",
  "settings.about.cli.title": "Command line",
  "settings.about.cli.description":
    "The app's own binary is also the {command} command: run it with arguments in Terminal.",
  "settings.about.cli.install": "Convert and install an IPA",
  "settings.about.cli.list": "List installed apps",
  "settings.about.cli.run": "Launch an app",
  "settings.about.cli.check": "Check an IPA before installing",
};
export default settings;
