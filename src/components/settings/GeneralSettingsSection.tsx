import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "../ui";
import { FolderIcon, FoldersIcon } from "../icons";
import { useAppsActions } from "../../context/AppsContext";
import { getInstallDir, setInstallDir } from "../../services/settings";
import { pickFolder } from "../../services/files";
import { useI18n, LOCALES } from "../../i18n";
import { cn } from "../../lib/utils";
import { errorText } from "../../lib/errors";
import { shortenPath } from "../../lib/utils";
import type { InstallDirInfo } from "../../types/app";

export function GeneralSettingsSection() {
  const { refresh, reveal } = useAppsActions();
  const { t, locale, setLocale } = useI18n();
  const [dir, setDir] = useState<InstallDirInfo | null>(null);

  useEffect(() => {
    getInstallDir()
      .then(setDir)
      .catch((error) => toast.error(t("settings.general.readError", { error: errorText(error) })));
  }, []);

  const save = async (path: string | null) => {
    try {
      setDir(await setInstallDir(path));
      await refresh();
      toast.success(t("settings.general.updated"));
    } catch (error) {
      toast.error(t("settings.general.changeError", { error: errorText(error) }));
    }
  };

  const change = async () => {
    const path = await pickFolder(dir?.path).catch(() => null);
    if (path) await save(path);
  };

  const open = () => {
    if (dir) void reveal(dir.path);
  };

  return (
    <>
      <section className="min-w-0 rounded-xl border border-border bg-bg-secondary p-4 sm:p-5">
        <h2 className="mb-1 text-base font-semibold">{t("settings.general.installFolder.title")}</h2>
        <p className="text-sm text-text-muted mb-4">
          {t("settings.general.installFolder.description")}
        </p>
        <div className="flex items-center gap-2.5 p-2.5 rounded-[10px] border border-border mb-2.5">
          <div className="p-2 rounded-md bg-bg-muted">
            <FolderIcon className="w-4.5 h-4.5 stroke-[1.5] text-text-muted" />
          </div>
          <p className="min-w-0 truncate text-sm text-text-muted" title={dir?.path}>
            {dir ? shortenPath(dir.path) : "…"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <Button onClick={() => void change()} variant="outline" size="md" className="gap-1.25">
            <FoldersIcon className="w-4.5 h-4.5 stroke-[1.5]" />
            {t("settings.general.change")}
          </Button>
          <Button onClick={open} disabled={!dir} variant="ghost" size="md" className="gap-1.25 text-text">
            {t("settings.general.showInFinder")}
          </Button>
          {dir && !dir.isDefault && (
            <Button onClick={() => void save(null)} variant="ghost" size="md" className="gap-1.25 text-text">
              {t("settings.general.useDefault")}
            </Button>
          )}
        </div>
      </section>
      <section className="min-w-0 rounded-xl border border-border bg-bg-secondary p-4 sm:p-5">
        <h2 className="mb-1 text-base font-semibold">{t("settings.language.title")}</h2>
        <p className="text-sm text-text-muted mb-4">{t("settings.language.description")}</p>
        <div className="grid grid-cols-2 gap-2.5 max-w-md">
          {LOCALES.map(({ id, name }) => (
            <button
              key={id}
              type="button"
              onClick={() => setLocale(id)}
              aria-pressed={locale === id}
              lang={id}
              className={cn(
                "flex items-center justify-center py-4 rounded-[10px] border cursor-pointer transition-colors",
                "focus:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                locale === id ? "border-accent bg-bg-muted text-text" : "border-border text-text-muted hover:bg-bg-muted",
              )}
            >
              <span className="text-sm font-medium">{name}</span>
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
