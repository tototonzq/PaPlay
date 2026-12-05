import { createContext, useCallback, useContext, useMemo, useState, type MouseEvent, type ReactNode } from "react";
import { useAppsActions } from "./AppsContext";
import { ContextMenu, type ContextMenuEntry } from "../components/ui";
import { FolderIcon, PlayIcon, SettingsIcon, TrashIcon } from "../components/icons";
import { AppSettingsDialog } from "../components/library/AppSettingsDialog";
import { RemoveAppDialog } from "../components/library/RemoveAppDialog";
import { useI18n } from "../i18n";
import type { InstalledApp } from "../types/app";

type OpenAppMenu = (event: MouseEvent, app: InstalledApp) => void;

const AppMenuContext = createContext<OpenAppMenu | null>(null);

/** Opens the right-click menu (Launch, Show in Finder, Settings, Remove) for an installed app. */
export function useAppMenu(): OpenAppMenu {
  const open = useContext(AppMenuContext);
  if (!open) throw new Error("useAppMenu must be used inside AppMenuProvider");
  return open;
}

/** Owns the one menu (and its remove confirmation) that every app row and card shares. */
export function AppMenuProvider({ children }: { children: ReactNode }) {
  const { launch, reveal, uninstall } = useAppsActions();
  const { t } = useI18n();
  const [menu, setMenu] = useState<{ app: InstalledApp; x: number; y: number } | null>(null);
  const [removeApp, setRemoveApp] = useState<InstalledApp | null>(null);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [settingsApp, setSettingsApp] = useState<InstalledApp | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const open = useCallback<OpenAppMenu>((event, app) => {
    event.preventDefault();
    event.stopPropagation();
    setMenu({ app, x: event.clientX, y: event.clientY });
  }, []);
  const close = useCallback(() => setMenu(null), []);

  const entries = useMemo<ContextMenuEntry[]>(() => {
    if (!menu) return [];
    const { app } = menu;
    return [
      { kind: "item", label: t("library.action.launch"), icon: <PlayIcon className="w-4 h-4 stroke-[1.6]" />, onSelect: () => void launch(app) },
      {
        kind: "item",
        label: t("library.action.showInFinder"),
        icon: <FolderIcon className="w-4 h-4 stroke-[1.5]" />,
        onSelect: () => void reveal(app.path),
      },
      {
        kind: "item",
        label: t("library.action.settings"),
        icon: <SettingsIcon className="w-4 h-4 stroke-[1.5]" />,
        onSelect: () => {
          setSettingsApp(app);
          setSettingsOpen(true);
        },
      },
      { kind: "separator" },
      {
        kind: "item",
        label: t("library.action.remove"),
        danger: true,
        icon: <TrashIcon className="w-4 h-4 stroke-[1.5]" />,
        onSelect: () => {
          setRemoveApp(app);
          setRemoveOpen(true);
        },
      },
    ];
  }, [menu, launch, reveal, t]);

  return (
    <AppMenuContext.Provider value={open}>
      {children}
      {menu && <ContextMenu x={menu.x} y={menu.y} entries={entries} onClose={close} />}
      {settingsApp && <AppSettingsDialog app={settingsApp} open={settingsOpen} onOpenChange={setSettingsOpen} />}
      {removeApp && (
        <RemoveAppDialog
          app={removeApp}
          open={removeOpen}
          onOpenChange={setRemoveOpen}
          onConfirm={(withData) => void uninstall(removeApp, withData)}
        />
      )}
    </AppMenuContext.Provider>
  );
}
