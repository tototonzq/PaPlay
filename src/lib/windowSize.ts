export const MIN_SIZE = 200;
export const MAX_SIZE = 10000;

/** A width or height from its input text: `null` when empty, `NaN` when not a valid whole number. */
export function parseSize(text: string): number | null {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  return /^\d+$/.test(trimmed) ? Number(trimmed) : Number.NaN;
}

/** Mirrors the backend's rules: width and height both set or both empty, each 200..=10000. */
export function validateSize(width: string, height: string): string | null {
  const w = parseSize(width);
  const h = parseSize(height);
  if (w === null && h === null) return null;
  if (w === null || h === null) return "Set both width and height, or clear both to use the app's default.";
  if (Number.isNaN(w) || Number.isNaN(h) || w < MIN_SIZE || w > MAX_SIZE || h < MIN_SIZE || h > MAX_SIZE) {
    return `Width and height must each be a whole number from ${MIN_SIZE} to ${MAX_SIZE}.`;
  }
  return null;
}
