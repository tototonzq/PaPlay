import { useState, type ReactNode } from "react";
import { useAppsActions } from "../../context/AppsContext";
import { useAppMenu } from "../../context/AppMenuContext";
import { Button, IconButton } from "../ui";
import { ExternalLinkIcon, FolderIcon, PlayIcon, TerminalIcon, TrashIcon } from "../icons";
import { Page, Section } from "../layout/Page";
import { AppAvatar } from "./AppAvatar";
import { RemoveAppDialog } from "./RemoveAppDialog";
import { shortenPath } from "../../lib/utils";
import { useI18n } from "../../i18n";
import type { InstalledApp } from "../../types/app";

interface AppDetailPageProps {
  app: InstalledApp;
  onRemoved: () => void;
}

export function AppDetailPage({ app, onRemoved }: AppDetailPageProps) {
  const { launch, uninstall, reveal } = useAppsActions();
  const [removeOpen, setRemoveOpen] = useState(false);
  const openAppMenu = useAppMenu();
  const { t } = useI18n();

  const handleRemove = async (withData: boolean) => {
    if (await uninstall(app, withData)) onRemoved();
  };

  return (
    <Page>
      <div className="flex items-center gap-4 pb-6" onContextMenu={(e) => openAppMenu(e, app)}>
        <AppAvatar name={app.name} bundleId={app.bundleId} path={app.path} version={app.version} size="lg" />
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-medium text-text truncate">{app.name}</h1>
          <p className="text-sm text-text-muted truncate">
            {t("library.detail.version", { version: app.version, bundleId: app.bundleId })}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1 pb-8">
        <Button variant="primary" size="lg" onClick={() => void launch(app)} className="gap-1.5">
          <PlayIcon className="w-4.5 h-4.5 stroke-[1.6]" />
          {t("library.action.launch")}
        </Button>
        <Button variant="outline" size="lg" onClick={() => void reveal(app.path)} className="gap-1.5">
          <FolderIcon className="w-4.5 h-4.5 stroke-[1.5]" />
          {t("library.action.showInFinder")}
        </Button>
        <Button
          variant="ghost"
          size="lg"
          onClick={() => setRemoveOpen(true)}
          className="gap-1.5 text-red-500 hover:text-red-500 ml-auto"
        >
          <TrashIcon className="w-4.5 h-4.5 stroke-[1.5]" />
          {t("library.action.remove")}
        </Button>
      </div>

      <Section title={t("library.detail.section")}>
        <div className="rounded-[10px] border border-border divide-y divide-border">
          <DetailRow label={t("library.detail.location")} value={shortenPath(app.path)} title={app.path}>
            <IconButton
              title={t("library.action.showInFinder")}
              aria-label={t("library.action.showInFinder")}
              onClick={() => void reveal(app.path)}
            >
              <ExternalLinkIcon className="w-4 h-4 stroke-[1.6]" />
            </IconButton>
          </DetailRow>
          <DetailRow
            label={t("library.detail.savedData")}
            value={app.hasData ? shortenPath(app.dataDir) : t("library.detail.savedData.none")}
            title={app.dataDir}
          >
            {app.hasData && (
              <IconButton
                title={t("library.action.showInFinder")}
                aria-label={t("library.action.showInFinder")}
                onClick={() => void reveal(app.dataDir)}
              >
                <ExternalLinkIcon className="w-4 h-4 stroke-[1.6]" />
              </IconButton>
            )}
          </DetailRow>
          <DetailRow label={t("library.detail.bundleId")} value={app.bundleId} />
          <DetailRow label={t("library.detail.versionLabel")} value={app.version} />
        </div>
      </Section>

      <Section title={t("library.cli.title")} description={t("library.cli.description")}>
        <div className="flex items-center gap-2.5 p-2.5 rounded-[10px] border border-border bg-bg-secondary">
          <div className="p-2 rounded-md bg-bg-muted">
            <TerminalIcon className="w-4.5 h-4.5 stroke-[1.5] text-text-muted" />
          </div>
          <code className="text-sm font-mono text-text truncate">paplay run "{app.name}"</code>
        </div>
      </Section>

      <RemoveAppDialog app={app} open={removeOpen} onOpenChange={setRemoveOpen} onConfirm={handleRemove} />
    </Page>
  );
}

interface DetailRowProps {
  label: string;
  value: string;
  title?: string;
  children?: ReactNode;
}

function DetailRow({ label, value, title, children }: DetailRowProps) {
  return (
    <div className="flex items-center gap-4 px-3.5 py-2.5 min-h-11">
      <span className="w-28 shrink-0 text-sm text-text-muted">{label}</span>
      <span className="flex-1 min-w-0 text-sm text-text truncate select-text" title={title}>
        {value}
      </span>
      {children}
    </div>
  );
}
