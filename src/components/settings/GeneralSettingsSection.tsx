import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "../ui";
import { FolderIcon, FoldersIcon } from "../icons";
import { useAppsActions } from "../../context/AppsContext";
import { getInstallDir, pickFolder, setInstallDir } from "../../services/settings";
import { revealInFinder } from "../../services/apps";
import { errorText } from "../../lib/errors";
import { shortenPath } from "../../lib/utils";
import type { InstallDirInfo } from "../../types/app";

export function GeneralSettingsSection() {
  const { refresh } = useAppsActions();
  const [dir, setDir] = useState<InstallDirInfo | null>(null);

  useEffect(() => {
    getInstallDir()
      .then(setDir)
      .catch((error) => toast.error(`Couldn't read settings: ${errorText(error)}`));
  }, []);

  const save = async (path: string | null) => {
    try {
      setDir(await setInstallDir(path));
      await refresh();
      toast.success("Install folder updated");
    } catch (error) {
      toast.error(`Couldn't change the folder: ${errorText(error)}`);
    }
  };

  const change = async () => {
    const path = await pickFolder(dir?.path).catch(() => null);
    if (path) await save(path);
  };

  const open = () =>
    dir && revealInFinder(dir.path).catch((error) => toast.error(`Couldn't open Finder: ${errorText(error)}`));

  return (
    <section className="pb-2">
      <h2 className="text-xl font-medium mb-0.5">Install folder</h2>
      <p className="text-sm text-text-muted mb-4">
        Where converted apps go. The default, ~/Applications/RustCover, shows them in Launchpad and Spotlight.
      </p>
      <div className="flex items-center gap-2.5 p-2.5 rounded-[10px] border border-border mb-2.5">
        <div className="p-2 rounded-md bg-bg-muted">
          <FolderIcon className="w-4.5 h-4.5 stroke-[1.5] text-text-muted" />
        </div>
        <p className="text-sm text-text-muted truncate" title={dir?.path}>
          {dir ? shortenPath(dir.path) : "…"}
        </p>
      </div>
      <div className="flex items-center gap-1">
        <Button onClick={() => void change()} variant="outline" size="md" className="gap-1.25">
          <FoldersIcon className="w-4.5 h-4.5 stroke-[1.5]" />
          Change…
        </Button>
        <Button onClick={() => void open()} variant="ghost" size="md" className="gap-1.25 text-text">
          Show in Finder
        </Button>
        {dir && !dir.isDefault && (
          <Button onClick={() => void save(null)} variant="ghost" size="md" className="gap-1.25 text-text">
            Use default
          </Button>
        )}
      </div>
    </section>
  );
}
