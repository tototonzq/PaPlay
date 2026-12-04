export const isMac = typeof navigator !== "undefined" && /Mac/i.test(navigator.platform);
export const mod = isMac ? "⌘" : "Ctrl";

/** `⌘,` on macOS, `Ctrl+,` elsewhere. */
export function shortcut(key: string): string {
  return `${mod}${isMac ? "" : "+"}${key}`;
}
