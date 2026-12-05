import { useCallback } from "react";
import { useI18n } from "../i18n";

/**
 * Message for a thrown value. Non-`Error` throws (Tauri `invoke` rejects with a plain
 * string) fall back to their own text, then to `fallback`.
 */
export function errorText(error: unknown, fallback = "Unknown error"): string {
  if (error instanceof Error) return error.message;
  const text = typeof error === "string" ? error : String(error ?? "");
  return text || fallback;
}

/**
 * `errorText` for components: the "unknown error" fallback is in the UI language.
 * The text of an error itself comes from the backend or the OS and is shown as is.
 */
export function useErrorText(): (error: unknown) => string {
  const { t } = useI18n();
  return useCallback((error) => errorText(error, t("errors.unknown")), [t]);
}
