import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  Input,
  SwitchRow,
} from "../ui";
import { SpinnerIcon } from "../icons";
import { errorText } from "../../lib/errors";
import { cn } from "../../lib/utils";
import { parseSize, validateSize } from "../../lib/windowSize";
import { getAppSettings, setAppSettings } from "../../services/apps";
import type { AppSettings, DeviceModel, InstalledApp } from "../../types/app";

interface AppSettingsDialogProps {
  app: InstalledApp;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SIZE_PRESETS = [
  { label: "iPhone", width: "430", height: "932" },
  { label: "iPad", width: "1024", height: "1366" },
  { label: "Default", width: "", height: "" },
];

const DEVICE_OPTIONS: { value: DeviceModel; label: string }[] = [
  { value: "default", label: "App default" },
  { value: "iphone", label: "iPhone" },
  { value: "ipad", label: "iPad" },
];

export function AppSettingsDialog({ app, open, onOpenChange }: AppSettingsDialogProps) {
  const id = useId();
  const widthRef = useRef<HTMLInputElement>(null);
  // Set when focus should return to the width input once its fieldset is enabled again
  const focusWidthPending = useRef(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [deviceModel, setDeviceModel] = useState<DeviceModel>("default");
  const [hideTitlebar, setHideTitlebar] = useState(false);

  // Each time the dialog opens, read the app's current settings
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setSaveError(null);
    getAppSettings(app.path)
      .then((settings) => {
        if (cancelled) return;
        setWidth(settings.windowWidth === null ? "" : String(settings.windowWidth));
        setHeight(settings.windowHeight === null ? "" : String(settings.windowHeight));
        setDeviceModel(settings.deviceModel);
        setHideTitlebar(settings.hideTitlebar);
      })
      .catch((error) => {
        if (!cancelled) setLoadError(`Couldn't read the settings: ${errorText(error)}`);
      })
      .finally(() => {
        if (cancelled) return;
        focusWidthPending.current = true;
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, app.path]);

  const sizeError = validateSize(width, height);
  const locked = loading || saving;

  // A disabled fieldset can't hold focus, so it moves to the width input once loading or saving ends
  useEffect(() => {
    if (!open || locked || !focusWidthPending.current) return;
    focusWidthPending.current = false;
    widthRef.current?.focus();
  }, [open, locked]);
  const canSave = !locked && loadError === null && sizeError === null;

  const handleOpenChange = (next: boolean) => {
    // Re-signing can't be interrupted, so the dialog stays until it finishes
    if (!next && saving) return;
    onOpenChange(next);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canSave) return;
    const settings: AppSettings = {
      windowWidth: parseSize(width),
      windowHeight: parseSize(height),
      hideTitlebar,
      deviceModel,
    };
    setSaving(true);
    setSaveError(null);
    try {
      await setAppSettings(app.path, settings);
      toast.success(`Saved ${app.name} settings. They apply the next time it launches.`);
      onOpenChange(false);
    } catch (error) {
      setSaveError(errorText(error));
      focusWidthPending.current = true;
    } finally {
      setSaving(false);
    }
  };

  const widthId = `${id}-width`;
  const heightId = `${id}-height`;
  const sizeErrorId = `${id}-size-error`;
  const deviceLabelId = `${id}-device`;

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent
        className="max-w-lg"
        // Radix would focus Cancel, so Enter would dismiss the dialog. Focus the width input instead
        // (or the dialog itself while the settings load, then the input once they have).
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          const input = widthRef.current;
          if (input && !input.disabled) input.focus();
          else (event.currentTarget as HTMLElement).focus();
        }}
        onEscapeKeyDown={(event) => {
          if (saving) event.preventDefault();
        }}
      >
        <form onSubmit={(event) => void handleSubmit(event)} className="grid gap-4">
          <AlertDialogHeader>
            <AlertDialogTitle>{app.name} settings</AlertDialogTitle>
            <AlertDialogDescription>Changes apply the next time the app launches.</AlertDialogDescription>
          </AlertDialogHeader>

          <fieldset className="flex flex-col gap-2" disabled={locked}>
            <legend className="text-sm font-medium text-text mb-0.5">Window size</legend>
            <p className="text-xs text-text-muted">
              Converted iOS apps can open in a window far larger than they were designed for. Set a size in points, or
              leave both empty for the app's default.
            </p>
            <div className="flex items-end gap-2">
              <div className="flex flex-col gap-1 flex-1">
                <label htmlFor={widthId} className="text-xs text-text-muted">
                  Width
                </label>
                <Input
                  id={widthId}
                  ref={widthRef}
                  inputMode="numeric"
                  placeholder="Default"
                  value={width}
                  onChange={(event) => setWidth(event.target.value)}
                  aria-invalid={sizeError !== null}
                  className="aria-[invalid=true]:border-red-500"
                  aria-describedby={sizeError ? sizeErrorId : undefined}
                  autoComplete="off"
                  spellCheck={false}
                />
              </div>
              <span className="pb-2.5 text-text-muted" aria-hidden="true">
                ×
              </span>
              <div className="flex flex-col gap-1 flex-1">
                <label htmlFor={heightId} className="text-xs text-text-muted">
                  Height
                </label>
                <Input
                  id={heightId}
                  inputMode="numeric"
                  placeholder="Default"
                  value={height}
                  onChange={(event) => setHeight(event.target.value)}
                  aria-invalid={sizeError !== null}
                  className="aria-[invalid=true]:border-red-500"
                  aria-describedby={sizeError ? sizeErrorId : undefined}
                  autoComplete="off"
                  spellCheck={false}
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SIZE_PRESETS.map((preset) => (
                <Button
                  key={preset.label}
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => {
                    setWidth(preset.width);
                    setHeight(preset.height);
                  }}
                >
                  {preset.width ? `${preset.label} ${preset.width}×${preset.height}` : preset.label}
                </Button>
              ))}
            </div>
            {sizeError && (
              <p id={sizeErrorId} role="alert" className="text-xs text-red-500">
                {sizeError}
              </p>
            )}
          </fieldset>

          <div className="flex flex-col gap-2">
            <span id={deviceLabelId} className="text-sm font-medium text-text">
              Device model
            </span>
            <p className="text-xs text-text-muted">The device the app thinks it is running on.</p>
            <div
              role="radiogroup"
              aria-labelledby={deviceLabelId}
              className={cn("grid grid-cols-3 gap-1 p-1 rounded-[10px] bg-bg-muted", locked && "opacity-60")}
            >
              {DEVICE_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className={cn(
                    "flex items-center justify-center h-8 rounded-md text-sm font-medium transition-colors",
                    "has-[:focus-visible]:outline has-[:focus-visible]:outline-accent",
                    locked ? "cursor-default" : "cursor-pointer",
                    deviceModel === option.value
                      ? "bg-bg text-text shadow-sm"
                      : "text-text-muted hover:text-text",
                  )}
                >
                  <input
                    type="radio"
                    name={`${id}-device-model`}
                    value={option.value}
                    checked={deviceModel === option.value}
                    onChange={() => setDeviceModel(option.value)}
                    disabled={locked}
                    className="sr-only"
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-[10px] border border-border">
            <SwitchRow
              title="Hide title bar"
              description="For apps whose top buttons are cut off under the Mac title bar."
              checked={hideTitlebar}
              onChange={setHideTitlebar}
              disabled={locked}
            />
          </div>

          {(loadError || saveError) && (
            <p role="alert" className="text-xs text-red-500 break-words">
              {loadError ?? `Couldn't save the settings: ${saveError}`}
            </p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel type="button" disabled={saving}>
              Cancel
            </AlertDialogCancel>
            <Button type="submit" variant="primary" disabled={!canSave}>
              {saving ? (
                <>
                  <SpinnerIcon className="w-4 h-4 mr-1.5 animate-spin" />
                  Saving…
                </>
              ) : (
                "Save"
              )}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
