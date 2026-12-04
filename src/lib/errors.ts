/**
 * Message for a thrown value. Non-`Error` throws (Tauri `invoke` rejects with a plain
 * string) fall back to their own text, then to `fallback`.
 */
export function errorText(error: unknown, fallback = "Unknown error"): string {
  if (error instanceof Error) return error.message;
  const text = typeof error === "string" ? error : String(error ?? "");
  return text || fallback;
}
