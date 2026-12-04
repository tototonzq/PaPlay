import { useEffect, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Switch,
} from "../ui";
import { shortenPath } from "../../lib/utils";
import type { InstalledApp } from "../../types/app";

interface RemoveAppDialogProps {
  app: InstalledApp;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (withData: boolean) => void;
}

export function RemoveAppDialog({ app, open, onOpenChange, onConfirm }: RemoveAppDialogProps) {
  const [withData, setWithData] = useState(false);

  // Each time the dialog opens, keeping the data is the default again
  useEffect(() => {
    if (open) setWithData(false);
  }, [open]);

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove {app.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            The app is deleted from {shortenPath(app.path)}. You can install it again from its IPA.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {app.hasData && (
          <label className="flex items-center justify-between gap-4 p-3 rounded-[10px] border border-border cursor-pointer">
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="text-sm font-medium text-text">Also delete saved data</span>
              <span className="text-xs text-text-muted truncate" title={app.dataDir}>
                {shortenPath(app.dataDir, 48)}
              </span>
            </div>
            <Switch checked={withData} onCheckedChange={setWithData} aria-label="Also delete saved data" />
          </label>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => onConfirm(withData)}
            className="bg-red-500 text-white hover:bg-red-600"
          >
            {withData ? "Remove app and data" : "Remove app"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
