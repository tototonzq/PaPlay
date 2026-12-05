import { useMemo, useState, type ReactNode } from "react";
import { AlertTriangleIcon, CheckIcon, SpinnerIcon, XIcon } from "../icons";
import { Section } from "../layout/Page";
import { useI18n, type MessageKey } from "../../i18n";

const STEP_PREFIX = "==> ";

/** Step headers the backend is known to send, shown in the UI language; anything else stays as sent. */
const STEP_LABELS: Record<string, MessageKey> = {
  "Unpacking IPA": "install.step.unpacking",
  "Cleaning bundle": "install.step.cleaning",
  "Converting binaries to Mac Catalyst": "install.step.converting",
  "Updating Info.plist": "install.step.plist",
  "Signing (ad-hoc)": "install.step.signing",
  Installing: "install.step.installing",
  "Embedding title bar helper": "install.step.titlebar",
  "Embedding injected libraries": "install.step.injected",
};

/** Each install step as it runs, the error if one fails, and the raw log on request. */
export function InstallProgress({
  log,
  state,
  error,
  footer,
}: {
  log: string[];
  state: "installing" | "done" | "failed";
  error: string | null;
  footer: ReactNode;
}) {
  const { t } = useI18n();
  const [showLog, setShowLog] = useState(false);
  const steps = useMemo(
    () => log.filter((line) => line.startsWith(STEP_PREFIX)).map((line) => line.slice(STEP_PREFIX.length)),
    [log],
  );
  const details = useMemo(() => log.filter((line) => line.trim() && !line.startsWith(STEP_PREFIX)), [log]);

  return (
    <Section
      title={
        state === "done"
          ? t("install.progress.done")
          : state === "failed"
            ? t("install.progress.failed")
            : t("install.progress.installing")
      }
      description={
        state === "done"
          ? t("install.progress.doneHint")
          : state === "failed"
            ? t("install.progress.failedHint")
            : t("install.progress.installingHint")
      }
    >
      <div className="rounded-[10px] border border-border overflow-hidden">
        <ol className="flex flex-col py-1.5">
          {steps.map((step, index) => {
            const isLast = index === steps.length - 1;
            const status = !isLast || state === "done" ? "done" : state === "failed" ? "failed" : "running";
            return (
              <li key={`${index}-${step}`} className="flex items-center gap-2.5 px-3.5 py-1.5 text-sm animate-fade-in">
                {status === "done" ? (
                  <CheckIcon className="w-4 h-4 stroke-[2] text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : status === "failed" ? (
                  <XIcon className="w-4 h-4 stroke-[2] text-red-500 shrink-0" />
                ) : (
                  <SpinnerIcon className="w-4 h-4 animate-spin text-text-muted shrink-0" />
                )}
                <span className={status === "running" ? "text-text" : "text-text-muted"}>{STEP_LABELS[step] ? t(STEP_LABELS[step]) : step}</span>
              </li>
            );
          })}
          {steps.length === 0 && (
            <li className="flex items-center gap-2.5 px-3.5 py-1.5 text-sm text-text-muted">
              <SpinnerIcon className="w-4 h-4 animate-spin shrink-0" />
              {t("install.progress.starting")}
            </li>
          )}
        </ol>
        {error && (
          <div className="flex items-start gap-2 px-3.5 py-2.5 border-t border-border text-sm text-red-500 select-text">
            <AlertTriangleIcon className="w-4.5 h-4.5 stroke-[1.6] shrink-0 mt-px" />
            <span className="break-words min-w-0">{error}</span>
          </div>
        )}
        {details.length > 0 && (
          <div className="border-t border-border">
            <button
              type="button"
              onClick={() => setShowLog((v) => !v)}
              className="w-full text-left px-3.5 py-2 text-xs text-text-muted hover:text-text hover:bg-bg-muted cursor-pointer"
            >
              {showLog
                ? t("install.progress.hideDetails")
                : t(details.length === 1 ? "install.progress.showDetails.one" : "install.progress.showDetails.other", {
                    count: details.length,
                  })}
            </button>
            {showLog && (
              <pre className="max-h-56 overflow-auto px-3.5 pb-3 text-xs font-mono text-text-muted whitespace-pre-wrap select-text">
                {details.map((line) => line.trim()).join("\n")}
              </pre>
            )}
          </div>
        )}
      </div>
      {footer && <div className="pt-4">{footer}</div>}
    </Section>
  );
}
