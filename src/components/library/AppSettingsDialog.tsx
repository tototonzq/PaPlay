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
import { MAX_SIZE, MIN_SIZE, parseSize, validateSize } from "../../lib/windowSize";
import { useI18n, type MessageKey } from "../../i18n";
import { getAppSettings, setAppSettings } from "../../services/apps";
import type { AppSettings, DeviceModel, InstalledApp, Orientation } from "../../types/app";

interface AppSettingsDialogProps {
  app: InstalledApp;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Portrait values; Landscape swaps them. Device names aren't translated; `labelKey` is for the rest.
const SIZE_PRESETS: { id: string; label?: string; labelKey?: MessageKey; width: string; height: string }[] = [
  { id: "iphone", label: "iPhone", width: "430", height: "932" },
  { id: "ipad", label: "iPad", width: "1024", height: "1366" },
  { id: "default", labelKey: "library.settings.preset.default", width: "", height: "" },
];

const DEVICE_OPTIONS: { value: DeviceModel; label?: string; labelKey?: MessageKey }[] = [
  { value: "default", labelKey: "library.settings.device.default" },
  { value: "iphone", label: "iPhone" },
  { value: "ipad", label: "iPad" },
];

const ORIENTATION_OPTIONS: { value: Orientation; labelKey: MessageKey }[] = [
  { value: "default", labelKey: "library.settings.orientation.default" },
  { value: "portrait", labelKey: "library.settings.orientation.portrait" },
  { value: "landscape", labelKey: "library.settings.orientation.landscape" },
];

interface SegmentedControlProps<T extends string> {
  name: string;
  labelId: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  disabled: boolean;
  describedBy?: string;
}

function SegmentedControl<T extends string>({
  name,
  labelId,
  options,
  value,
  onChange,
  disabled,
  describedBy,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-labelledby={labelId}
      aria-describedby={describedBy}
      className={cn("grid grid-cols-3 gap-1 p-1 rounded-[10px] bg-bg-muted", disabled && "opacity-60")}
    >
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            "flex items-center justify-center h-8 rounded-md text-sm font-medium transition-colors",
            "has-[:focus-visible]:outline has-[:focus-visible]:outline-accent",
            disabled ? "cursor-default" : "cursor-pointer",
            value === option.value ? "bg-bg text-text shadow-sm" : "text-text-muted hover:text-text",
          )}
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            disabled={disabled}
            className="sr-only"
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}

export function AppSettingsDialog({ app, open, onOpenChange }: AppSettingsDialogProps) {
  const { t } = useI18n();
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
  const [orientation, setOrientation] = useState<Orientation>("default");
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
        setOrientation(settings.orientation ?? "default");
        setHideTitlebar(settings.hideTitlebar);
      })
      .catch((error) => {
        if (!cancelled) setLoadError(t("library.settings.loadError", { error: errorText(error) }));
      })
      .finally(() => {
        if (cancelled) return;
        focusWidthPending.current = true;
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // `t` is left out of the deps on purpose: switching language must not re-read (and reset) the form
  }, [open, app.path]);

  const sizeErrorCode = validateSize(width, height);
  const sizeError =
    sizeErrorCode === "incomplete"
      ? t("library.settings.error.incomplete")
      : sizeErrorCode === "range"
        ? t("library.settings.error.range", { min: MIN_SIZE, max: MAX_SIZE })
        : null;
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
      orientation,
    };
    setSaving(true);
    setSaveError(null);
    try {
      await setAppSettings(app.path, settings);
      toast.success(t("library.settings.saved", { name: app.name }));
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
  const orientationLabelId = `${id}-orientation`;
  const orientationHelpId = `${id}-orientation-help`;
  const landscape = orientation === "landscape";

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
            <AlertDialogTitle>{t("library.settings.title", { name: app.name })}</AlertDialogTitle>
            <AlertDialogDescription>{t("library.settings.description")}</AlertDialogDescription>
          </AlertDialogHeader>

          <fieldset className="flex flex-col gap-2" disabled={locked}>
            <legend className="text-sm font-medium text-text mb-0.5">{t("library.settings.windowSize")}</legend>
            <p className="text-xs text-text-muted">
              {t("library.settings.windowSize.help")}
            </p>
            <div className="flex items-end gap-2">
              <div className="flex flex-col gap-1 flex-1">
                <label htmlFor={widthId} className="text-xs text-text-muted">
                  {t("library.settings.width")}
                </label>
                <Input
                  id={widthId}
                  ref={widthRef}
                  inputMode="numeric"
                  placeholder={t("library.settings.sizePlaceholder")}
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
                  {t("library.settings.height")}
                </label>
                <Input
                  id={heightId}
                  inputMode="numeric"
                  placeholder={t("library.settings.sizePlaceholder")}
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
              {SIZE_PRESETS.map((preset) => {
                const presetName = preset.labelKey ? t(preset.labelKey) : (preset.label ?? "");
                const presetWidth = landscape ? preset.height : preset.width;
                const presetHeight = landscape ? preset.width : preset.height;
                return (
                  <Button
                    key={preset.id}
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => {
                      setWidth(presetWidth);
                      setHeight(presetHeight);
                    }}
                  >
                    {presetWidth ? `${presetName} ${presetWidth}×${presetHeight}` : presetName}
                  </Button>
                );
              })}
            </div>
            {sizeError && (
              <p id={sizeErrorId} role="alert" className="text-xs text-red-500">
                {sizeError}
              </p>
            )}
          </fieldset>

          <div className="flex flex-col gap-2">
            <span id={orientationLabelId} className="text-sm font-medium text-text">
              {t("library.settings.orientation")}
            </span>
            <p id={orientationHelpId} className="text-xs text-text-muted">
              {t("library.settings.orientation.help")}
            </p>
            <SegmentedControl
              name={`${id}-orientation`}
              labelId={orientationLabelId}
              describedBy={orientationHelpId}
              options={ORIENTATION_OPTIONS.map((o) => ({ value: o.value, label: t(o.labelKey) }))}
              value={orientation}
              onChange={setOrientation}
              disabled={locked}
            />
          </div>

          <div className="flex flex-col gap-2">
            <span id={deviceLabelId} className="text-sm font-medium text-text">
              {t("library.settings.device")}
            </span>
            <p className="text-xs text-text-muted">{t("library.settings.device.help")}</p>
            <SegmentedControl
              name={`${id}-device-model`}
              labelId={deviceLabelId}
              options={DEVICE_OPTIONS.map((o) => ({ value: o.value, label: o.labelKey ? t(o.labelKey) : (o.label ?? "") }))}
              value={deviceModel}
              onChange={setDeviceModel}
              disabled={locked}
            />
          </div>

          <div className="rounded-[10px] border border-border">
            <SwitchRow
              title={t("library.settings.hideTitlebar")}
              description={t("library.settings.hideTitlebar.help")}
              checked={hideTitlebar}
              onChange={setHideTitlebar}
              disabled={locked}
            />
          </div>

          {(loadError || saveError) && (
            <p role="alert" className="text-xs text-red-500 break-words">
              {loadError ?? t("library.settings.saveError", { error: saveError ?? "" })}
            </p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel type="button" disabled={saving}>
              {t("library.settings.cancel")}
            </AlertDialogCancel>
            <Button type="submit" variant="primary" disabled={!canSave}>
              {saving ? (
                <>
                  <SpinnerIcon className="w-4 h-4 mr-1.5 animate-spin" />
                  {t("library.settings.saving")}
                </>
              ) : (
                t("library.settings.save")
              )}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
