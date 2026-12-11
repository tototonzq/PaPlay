import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import * as appsService from "../services/apps";
import { errorText } from "../lib/errors";
import { useI18n } from "../i18n";
import type { InstalledApp } from "../types/app";

interface AppsData {
  apps: InstalledApp[];
  isLoading: boolean;
}

interface AppsActions {
  refresh: () => Promise<void>;
  launch: (app: InstalledApp) => Promise<void>;
  uninstall: (app: InstalledApp, withData: boolean) => Promise<boolean>;
  reveal: (path: string) => Promise<void>;
}

// Data and actions are split so components that only act never re-render on list changes
const AppsDataContext = createContext<AppsData | null>(null);
const AppsActionsContext = createContext<AppsActions | null>(null);

function sameApp(a: InstalledApp, b: InstalledApp): boolean {
  return (
    a.path === b.path &&
    a.name === b.name &&
    a.bundleId === b.bundleId &&
    a.version === b.version &&
    a.dataDir === b.dataDir &&
    a.hasData === b.hasData
  );
}

export function AppsProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  // Kept in a ref so changing language doesn't rebuild the actions (or refetch the list)
  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  }, [t]);
  const [apps, setApps] = useState<InstalledApp[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refreshRequest = useRef(0);

  const refresh = useCallback(async () => {
    const request = ++refreshRequest.current;
    try {
      const list = await appsService.listApps();
      if (request === refreshRequest.current) {
        setApps((current) =>
          current.length === list.length && current.every((app, i) => sameApp(app, list[i])) ? current : list,
        );
      }
    } catch (error) {
      if (request === refreshRequest.current) {
        toast.error(tRef.current("library.toast.listError", { error: errorText(error) }));
      }
    } finally {
      if (request === refreshRequest.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    // Apps can be added or removed from the command line while the window is open
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refresh]);

  const launch = useCallback(async (app: InstalledApp) => {
    try {
      await appsService.launchApp(app.path);
      toast.success(tRef.current("library.toast.launching", { name: app.name }));
    } catch (error) {
      toast.error(tRef.current("library.toast.launchError", { name: app.name, error: errorText(error) }));
    }
  }, []);

  const uninstall = useCallback(
    async (app: InstalledApp, withData: boolean) => {
      try {
        await appsService.uninstallApp(app.path, withData);
        toast.success(
          tRef.current(withData ? "library.toast.removedWithData" : "library.toast.removed", { name: app.name }),
        );
        await refresh();
        return true;
      } catch (error) {
        toast.error(tRef.current("library.toast.removeError", { name: app.name, error: errorText(error) }));
        await refresh();
        return false;
      }
    },
    [refresh],
  );

  const reveal = useCallback(async (path: string) => {
    try {
      await appsService.revealInFinder(path);
    } catch (error) {
      toast.error(tRef.current("library.toast.finderError", { error: errorText(error) }));
    }
  }, []);

  const data = useMemo(() => ({ apps, isLoading }), [apps, isLoading]);
  const actions = useMemo(() => ({ refresh, launch, uninstall, reveal }), [refresh, launch, uninstall, reveal]);

  return (
    <AppsActionsContext.Provider value={actions}>
      <AppsDataContext.Provider value={data}>{children}</AppsDataContext.Provider>
    </AppsActionsContext.Provider>
  );
}

export function useApps(): AppsData {
  const context = useContext(AppsDataContext);
  if (!context) throw new Error("useApps must be used inside AppsProvider");
  return context;
}

export function useAppsActions(): AppsActions {
  const context = useContext(AppsActionsContext);
  if (!context) throw new Error("useAppsActions must be used inside AppsProvider");
  return context;
}
