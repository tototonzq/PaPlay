import { useCallback, useEffect, useMemo, useState } from "react";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { toast } from "sonner";
import { AppsProvider, useApps } from "./context/AppsContext";
import { AppMenuProvider } from "./context/AppMenuContext";
import { ThemeProvider } from "./context/ThemeContext";
import { I18nProvider, useI18n } from "./i18n";
import { Toaster, TooltipProvider } from "./components/ui";
import { Sidebar } from "./components/layout/Sidebar";
import { LibraryPage } from "./components/library/LibraryPage";
import { AppDetailPage } from "./components/library/AppDetailPage";
import { InstallPage } from "./components/install/InstallPage";
import { SettingsPage } from "./components/settings/SettingsPage";
import { SourcesPage } from "./components/sources/SourcesPage";
import { isIpa, pickIpa } from "./services/files";
import { cn } from "./lib/utils";
import type { View } from "./lib/view";

const SIDEBAR_WIDTH_PX = 256;

function AppContent() {
  const { apps, isLoading } = useApps();
  const { t } = useI18n();
  const [view, setView] = useState<View>({ kind: "library" });
  const [lastView, setLastView] = useState<View>({ kind: "library" });
  const [pendingIpa, setPendingIpa] = useState<string | null>(null);
  const [installEmpty, setInstallEmpty] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [sourcesOpened, setSourcesOpened] = useState(false);
  if (view.kind === "sources" && !sourcesOpened) setSourcesOpened(true);

  const navigate = useCallback((next: View) => {
    setView((current) => {
      if (next.kind === "settings" && current.kind !== "settings") setLastView(current);
      return next;
    });
  }, []);

  const toggleSettings = useCallback(() => {
    setView((current) => {
      if (current.kind === "settings") return lastView;
      setLastView(current);
      return { kind: "settings" };
    });
  }, [lastView]);

  const openIpa = useCallback((path: string) => {
    setPendingIpa(path);
    setView({ kind: "install" });
  }, []);

  const takePendingIpa = useCallback(() => setPendingIpa(null), []);

  // A finished download goes to the Install page only when that neither pulls the user off
  // another page nor replaces what is already there
  const openDownload = useCallback(
    (path: string, name: string) => {
      if (view.kind === "sources" && installEmpty) openIpa(path);
      else toast.success(t("sources.toast.downloaded", { name }));
    },
    [view.kind, installEmpty, openIpa, t],
  );

  // Dropping an .ipa anywhere on the window opens it on the Install page
  useEffect(() => {
    const unlisten = getCurrentWebview().onDragDropEvent((event) => {
      const payload = event.payload;
      if (payload.type === "enter") {
        setIsDragging(payload.paths.some(isIpa));
      } else if (payload.type === "leave") {
        setIsDragging(false);
      } else if (payload.type === "drop") {
        setIsDragging(false);
        const ipa = payload.paths.find(isIpa);
        if (ipa) openIpa(ipa);
        else if (payload.paths.length > 0) toast.error(t("layout.app.dropInvalid"));
      }
    });
    return () => {
      void unlisten.then((stop) => stop());
    };
  }, [openIpa, t]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey) return;
      if (e.key === ",") {
        e.preventDefault();
        toggleSettings();
      } else if (e.key.toLowerCase() === "o") {
        e.preventDefault();
        void pickIpa()
          .catch(() => null)
          .then((path) => path && openIpa(path));
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleSettings, openIpa]);

  const selectedApp = useMemo(
    () => (view.kind === "app" ? apps.find((app) => app.path === view.path) : undefined),
    [apps, view],
  );

  // An app removed from outside (another window, the command line) leaves its page
  useEffect(() => {
    if (view.kind === "app" && !isLoading && !selectedApp) setView({ kind: "library" });
  }, [view, isLoading, selectedApp]);

  const sidebarView = view.kind === "settings" ? lastView : view;

  return (
    <div className="h-full min-h-0 flex flex-col bg-bg text-text overflow-hidden">
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {view.kind === "settings" && <SettingsPage onBack={toggleSettings} />}
        {/* Kept mounted behind Settings so a running install survives opening it */}
        <div className={cn("flex flex-1 min-w-0 min-h-0 overflow-hidden", view.kind === "settings" && "hidden")}>
          <div className="relative shrink-0" style={{ width: SIDEBAR_WIDTH_PX }}>
            <Sidebar view={sidebarView} onNavigate={navigate} onOpenSettings={toggleSettings} />
          </div>
          {/* Kept mounted so an install keeps running (and reporting) while other pages show */}
          <div className={cn("flex flex-1 min-w-0", view.kind !== "install" && "hidden")}>
            <InstallPage
              pendingIpa={pendingIpa}
              onPendingIpaTaken={takePendingIpa}
              onEmptyChange={setInstallEmpty}
              isDragging={isDragging}
              onOpenApp={(app) => navigate({ kind: "app", path: app.path })}
            />
          </div>
          {/* Mounted from the first visit on, so a download keeps reporting while other pages show */}
          {sourcesOpened && (
            <div className={cn("flex flex-1 min-w-0", view.kind !== "sources" && "hidden")}>
              <SourcesPage onDownloaded={openDownload} onInstall={openIpa} />
            </div>
          )}
          {view.kind !== "install" && view.kind !== "sources" &&
            (selectedApp ? (
              <AppDetailPage key={selectedApp.path} app={selectedApp} onRemoved={() => navigate({ kind: "library" })} />
            ) : (
              <LibraryPage onNavigate={navigate} />
            ))}
        </div>
      </div>
      {isDragging && view.kind !== "install" && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-bg/60 backdrop-blur-sm pointer-events-none animate-fade-in">
          <div className="px-5 py-3 rounded-xl border-2 border-dashed border-accent bg-bg text-base font-medium">
            {t("layout.app.dropToInstall")}
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <ThemeProvider>
        <TooltipProvider>
          <AppsProvider>
            <AppMenuProvider>
              <AppContent />
            </AppMenuProvider>
            <Toaster />
          </AppsProvider>
        </TooltipProvider>
      </ThemeProvider>
    </I18nProvider>
  );
}
