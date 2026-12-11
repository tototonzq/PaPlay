import type { KeyBinding } from "../types/app";

export const MAX_BINDINGS = 32;

// `KeyboardEvent.code` (the physical key, so any keyboard layout works) to the backend's key name
const KEY_BY_CODE: Record<string, string> = {
  ...Object.fromEntries([..."abcdefghijklmnopqrstuvwxyz"].map((c) => [`Key${c.toUpperCase()}`, c])),
  ...Object.fromEntries([..."0123456789"].map((d) => [`Digit${d}`, d])),
  Space: "space",
  Enter: "return",
  Tab: "tab",
  Backspace: "delete",
  ShiftLeft: "shift",
  ShiftRight: "shift",
  ControlLeft: "control",
  ControlRight: "control",
  AltLeft: "option",
  AltRight: "option",
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  Minus: "minus",
  Equal: "equal",
  BracketLeft: "leftbracket",
  BracketRight: "rightbracket",
  Backslash: "backslash",
  Semicolon: "semicolon",
  Quote: "quote",
  Comma: "comma",
  Period: "period",
  Slash: "slash",
  Backquote: "grave",
};

// Key cap text; names not listed here are shown capitalized
const KEY_LABELS: Record<string, string> = {
  up: "↑",
  down: "↓",
  left: "←",
  right: "→",
  minus: "-",
  equal: "=",
  leftbracket: "[",
  rightbracket: "]",
  backslash: "\\",
  semicolon: ";",
  quote: "'",
  comma: ",",
  period: ".",
  slash: "/",
  grave: "`",
};

/** The key name for a physical key, or `null` when it can't be mapped (Command, Escape, F keys…). */
export function keyFromCode(code: string): string | null {
  return KEY_BY_CODE[code] ?? null;
}

export function keyLabel(key: string): string {
  return KEY_LABELS[key] ?? key.charAt(0).toUpperCase() + key.slice(1);
}

/** One row of the editor: `key` is empty until captured, `x`/`y` are the percentages as typed. */
export interface KeyRow {
  id: number;
  key: string;
  x: string;
  y: string;
}

let nextRowId = 0;

export function toKeyRow(binding?: KeyBinding): KeyRow {
  nextRowId += 1;
  return {
    id: nextRowId,
    key: binding?.key ?? "",
    x: binding ? String(binding.x / 10) : "50",
    y: binding ? String(binding.y / 10) : "50",
  };
}

/** A percentage 0-100 with at most one decimal as permille, or `null` when missing or invalid. */
function toPermille(text: string): number | null {
  const trimmed = text.trim();
  if (!/^(\d+(\.\d?)?|\.\d)$/.test(trimmed)) return null;
  const permille = Math.round(Number(trimmed) * 10);
  return permille <= 1000 ? permille : null;
}

export type KeymapError = "unset" | "duplicate" | "position";

/** Which fields of each row are invalid, and the first reason; the caller maps it to a message. */
export function validateKeymap(rows: KeyRow[]) {
  const invalid = rows.map((row) => ({
    key: row.key === "" || rows.some((other) => other !== row && other.key === row.key),
    x: toPermille(row.x) === null,
    y: toPermille(row.y) === null,
  }));
  const error: KeymapError | null = rows.some((row) => row.key === "")
    ? "unset"
    : invalid.some((fields) => fields.key)
      ? "duplicate"
      : invalid.some((fields) => fields.x || fields.y)
        ? "position"
        : null;
  return { error, invalid };
}

/** The rows as saved; only for rows `validateKeymap` accepts. */
export function toBindings(rows: KeyRow[]): KeyBinding[] {
  return rows.map((row) => ({ key: row.key, x: toPermille(row.x) ?? 0, y: toPermille(row.y) ?? 0 }));
}
