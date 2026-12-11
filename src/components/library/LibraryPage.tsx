import { memo } from "react";
import { useApps, useAppsActions } from "../../context/AppsContext";
import { useAppMenu } from "../../context/AppMenuContext";
import { Button, IconButton } from "../ui";
import { PackageIcon, PlayIcon, PlusIcon, SpinnerIcon } from "../icons";
import { Page, PageTitle } from "../layout/Page";
import { useI18n } from "../../i18n";
import { AppAvatar } from "./AppAvatar";
import type { InstalledApp } from "../../types/app";
import type { View } from "../../lib/view";

interface LibraryPageProps {
  onNavigate: (view: View) => void;
}

export function LibraryPage({ onNavigate }: LibraryPageProps) {
  const { apps, isLoading } = useApps();
  const { t } = useI18n();
  const openInstall = () => onNavigate({ kind: "install" });

  return (
    <Page>
      <PageTitle
        title={t("library.title")}
        description={
          apps.length === 1 ? t("library.count.one") : t("library.count.other", { count: apps.length })
        }
        actions={
          <Button variant="primary" onClick={openInstall} className="gap-1.5">
            <PlusIcon className="w-4.5 h-4.5 stroke-[1.6]" />
            {t("library.installIpa")}
          </Button>
        }
      />
      {isLoading ? (
        <div className="flex justify-center py-16 text-text-muted">
          <SpinnerIcon className="w-5 h-5 animate-spin" />
        </div>
      ) : apps.length === 0 ? (
        <EmptyLibrary onInstall={openInstall} />
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-2.5">
          {apps.map((app) => (
            <AppCard key={app.path} app={app} onNavigate={onNavigate} />
          ))}
        </div>
      )}
    </Page>
  );
}

const AppCard = memo(function AppCard({ app, onNavigate }: { app: InstalledApp; onNavigate: (view: View) => void }) {
  const { launch } = useAppsActions();
  const openAppMenu = useAppMenu();
  const { t } = useI18n();
  const onOpen = () => onNavigate({ kind: "app", path: app.path });
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onContextMenu={(e) => openAppMenu(e, app)}
      onKeyDown={(e) => e.key === "Enter" && onOpen()}
      className="group flex items-center gap-2.5 p-2.5 rounded-[10px] border border-border hover:bg-bg-muted cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-accent animate-fade-in-up"
    >
      <AppAvatar name={app.name} bundleId={app.bundleId} path={app.path} version={app.version} />
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium text-text truncate">{app.name}</div>
        <div className="text-xs text-text-muted truncate">
          {app.version} · {app.bundleId}
        </div>
      </div>
      <IconButton
        variant="ghost"
        size="md"
        title={t("library.launchApp", { name: app.name })}
        aria-label={t("library.launchApp", { name: app.name })}
        className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 shrink-0"
        onClick={(e) => {
          e.stopPropagation();
          void launch(app);
        }}
      >
        <PlayIcon className="w-4.5 h-4.5 stroke-[1.6]" />
      </IconButton>
    </div>
  );
});

function EmptyLibrary({ onInstall }: { onInstall: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-center text-center gap-3 py-16 px-6 rounded-[10px] border border-dashed border-border">
      <div className="p-3 rounded-xl bg-bg-muted text-text-muted">
        <PackageIcon className="w-6 h-6 stroke-[1.5]" />
      </div>
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-medium text-text">{t("library.empty.title")}</h2>
        <p className="text-sm text-text-muted max-w-sm">
          {t("library.empty.description")}
        </p>
      </div>
      <Button variant="outline" onClick={onInstall}>
        {t("library.empty.choose")}
      </Button>
    </div>
  );
}
