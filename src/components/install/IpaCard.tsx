import { Button, IconButton } from "../ui";
import { AlertTriangleIcon, CircleCheckIcon, XIcon } from "../icons";
import { AppAvatar } from "../library/AppAvatar";
import { cn, shortenPath } from "../../lib/utils";
import { useI18n } from "../../i18n";
import type { IpaInfo } from "../../types/app";

/** The IPA about to be installed: its identity, binary facts and whether it can run. */
export function IpaCard({ info, onChange, onClear }: { info: IpaInfo; onChange?: () => void; onClear?: () => void }) {
  const { t } = useI18n();
  const status: { tone: "ok" | "bad"; text: string } = info.binaryError
    ? { tone: "bad", text: info.binaryError }
    : info.encrypted
      ? { tone: "bad", text: t("install.card.encrypted") }
      : { tone: "ok", text: t("install.card.ready") };

  return (
    <div className="rounded-[10px] border border-border mb-8 animate-fade-in-up">
      <div className="flex items-center gap-3 p-3.5">
        <AppAvatar name={info.name} bundleId={info.bundleId} />
        <div className="flex-1 min-w-0">
          <div className="text-base font-medium text-text truncate">{info.name}</div>
          <div className="text-xs text-text-muted truncate" title={info.path}>
            {info.version} · {info.bundleId} · {shortenPath(info.path, 40)}
          </div>
        </div>
        {onChange && (
          <Button variant="ghost" size="sm" onClick={onChange} className="text-text">
            {t("install.card.change")}
          </Button>
        )}
        {onClear && (
          <IconButton title={t("install.card.clear")} onClick={onClear}>
            <XIcon className="w-4.5 h-4.5 stroke-[1.5]" />
          </IconButton>
        )}
      </div>
      <div className="grid grid-cols-3 border-t border-border divide-x divide-border">
        <Fact label={t("install.card.platform")} value={info.platform ?? "—"} />
        <Fact label={t("install.card.architecture")} value={info.binaryError ? "—" : "arm64"} />
        <Fact label={t("install.card.headerSpace")} value={info.padding === null ? "—" : t("install.card.bytes", { count: info.padding.toLocaleString() })} />
      </div>
      <div
        className={cn(
          "flex items-center gap-2 px-3.5 py-2.5 border-t border-border text-sm",
          status.tone === "ok" ? "text-emerald-600 dark:text-emerald-400" : "text-red-500",
        )}
      >
        {status.tone === "ok" ? (
          <CircleCheckIcon className="w-4.5 h-4.5 stroke-[1.6] shrink-0" />
        ) : (
          <AlertTriangleIcon className="w-4.5 h-4.5 stroke-[1.6] shrink-0" />
        )}
        <span className="truncate">{status.text}</span>
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 px-3.5 py-2.5 min-w-0">
      <span className="text-xs text-text-muted">{label}</span>
      <span className="text-sm text-text truncate">{value}</span>
    </div>
  );
}
