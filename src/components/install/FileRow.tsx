import type { ReactNode } from "react";
import { IconButton } from "../ui";
import { XIcon } from "../icons";
import { shortenPath } from "../../lib/utils";
import { useI18n } from "../../i18n";

/** A chosen file (injected library, entitlements) with a button to remove it. */
export function FileRow({ icon, name, path, onRemove }: { icon: ReactNode; name: string; path: string; onRemove: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-2.5 p-2.5 rounded-[10px] border border-border">
      <div className="p-2 rounded-md bg-bg-muted">{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-text truncate">{name}</p>
        <p className="text-xs text-text-muted truncate" title={path}>
          {shortenPath(path)}
        </p>
      </div>
      <IconButton title={t("install.file.remove")} onClick={onRemove}>
        <XIcon className="w-4.5 h-4.5 stroke-[1.5]" />
      </IconButton>
    </div>
  );
}
