import {
  useEffect,
  useId,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type KeyboardEvent,
  type SetStateAction,
} from "react";
import { flushSync } from "react-dom";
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
import { ChevronDownIcon, PlusIcon, SpinnerIcon, XIcon } from "../icons";
import { errorText } from "../../lib/errors";
import {
  keyFromCode,
  keyLabel,
  MAX_BINDINGS,
  toBindings,
  toKeyRow,
  validateKeymap,
  type KeymapError,
  type KeyRow,
} from "../../lib/keymap";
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
            "flex items-center justify-center min-h-8 px-1 py-1 rounded-md text-center text-sm font-medium leading-tight transition-colors",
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

const KEYMAP_ERRORS: Record<KeymapError, MessageKey> = {
  unset: "library.settings.keymap.error.unset",
  duplicate: "library.settings.keymap.error.duplicate",
  position: "library.settings.keymap.error.position",
};

interface KeymapEditorProps {
  rows: KeyRow[];
  onChange: Dispatch<SetStateAction<KeyRow[]>>;
  /** Id of the row waiting for a key press; the dialog owns it so Escape can cancel it. */
  capturing: number | null;
  onCapturingChange: Dispatch<SetStateAction<number | null>>;
  disabled: boolean;
}

function KeymapEditor({ rows, onChange, capturing, onCapturingChange, disabled }: KeymapEditorProps) {
  const { t } = useI18n();
  const id = useId();
  const addRef = useRef<HTMLButtonElement>(null);
  // The key just captured, so releasing it doesn't click the button again (Space)
  const capturedCode = useRef<string | null>(null);
  const { error, invalid } = validateKeymap(rows);
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;

  const update = (rowId: number, patch: Partial<KeyRow>) =>
    onChange((current) => current.map((row) => (row.id === rowId ? { ...row, ...patch } : row)));

  const handleKeyDown = (event: KeyboardEvent, rowId: number) => {
    // Still holding the captured key: its repeats must not click the button or move focus
    if (event.repeat && capturedCode.current === event.code) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    // Command shortcuts keep working
    if (capturing !== rowId || event.metaKey) return;
    // Keeps Tab, Enter and Space from moving focus, clicking the button or submitting the form
    event.preventDefault();
    event.stopPropagation();
    // A held Enter that started the capture must not become the binding
    if (event.repeat) return;
    if (event.key === "Escape") {
      onCapturingChange(null);
      return;
    }
    const key = keyFromCode(event.code);
    if (key === null) return;
    capturedCode.current = event.code;
    update(rowId, { key });
    onCapturingChange(null);
  };

  return (
    <fieldset className="flex flex-col gap-2" disabled={disabled} aria-label={t("library.settings.keymap")} aria-describedby={helpId}>
      <p id={helpId} className="text-xs text-text-muted">
        {t("library.settings.keymap.help")}
      </p>
      {rows.length > 0 && (
        <div className="grid grid-cols-[1fr_5rem_5rem_2rem] items-center gap-2">
          <span className="text-xs text-text-muted" aria-hidden="true">
            {t("library.settings.keymap.key")}
          </span>
          <span className="text-xs text-text-muted" aria-hidden="true">
            X %
          </span>
          <span className="text-xs text-text-muted" aria-hidden="true">
            Y %
          </span>
          <span />
          {rows.map((row, index) => {
            const n = index + 1;
            const text =
              capturing === row.id
                ? t("library.settings.keymap.press")
                : row.key
                  ? keyLabel(row.key)
                  : t("library.settings.keymap.unset");
            return (
              <div key={row.id} className="contents">
                <Button
                  type="button"
                  variant="outline"
                  size="xl"
                  className={cn(
                    "min-w-0 px-2 text-sm",
                    invalid[index].key && "border-red-500",
                    capturing === row.id && "border-accent bg-bg-muted",
                  )}
                  aria-label={t("library.settings.keymap.keyFor", { n, key: text })}
                  aria-describedby={invalid[index].key ? errorId : undefined}
                  onClick={(event) => {
                    // WebKit doesn't focus a button on click, and the key press goes to the focused element
                    event.currentTarget.focus();
                    onCapturingChange(row.id);
                  }}
                  onKeyDown={(event) => handleKeyDown(event, row.id)}
                  onKeyUp={(event) => {
                    if (capturedCode.current !== event.code) return;
                    capturedCode.current = null;
                    event.preventDefault();
                  }}
                  onBlur={() => onCapturingChange((current) => (current === row.id ? null : current))}
                >
                  {text}
                </Button>
                {(["x", "y"] as const).map((axis) => (
                  <Input
                    key={axis}
                    inputMode="decimal"
                    value={row[axis]}
                    onChange={(event) => update(row.id, { [axis]: event.target.value })}
                    aria-label={t(`library.settings.keymap.${axis}For`, { n })}
                    aria-invalid={invalid[index][axis]}
                    aria-describedby={invalid[index][axis] ? errorId : undefined}
                    className="aria-[invalid=true]:border-red-500"
                    autoComplete="off"
                    spellCheck={false}
                  />
                ))}
                <Button
                  type="button"
                  variant="ghost"
                  className="w-8 px-0"
                  aria-label={t("library.settings.keymap.remove", { n })}
                  onClick={() => {
                    // Rendered at once so Add is enabled again and can take the focus
                    flushSync(() => onChange((current) => current.filter((other) => other.id !== row.id)));
                    addRef.current?.focus();
                  }}
                >
                  <XIcon className="w-4 h-4" />
                </Button>
              </div>
            );
          })}
        </div>
      )}
      <Button
        ref={addRef}
        type="button"
        variant="outline"
        size="xs"
        className="self-start"
        disabled={rows.length >= MAX_BINDINGS}
        onClick={() => onChange((current) => [...current, toKeyRow()])}
      >
        <PlusIcon className="w-3.5 h-3.5 mr-1" />
        {t("library.settings.keymap.add")}
      </Button>
      <span role="status" className="sr-only">
        {capturing !== null ? t("library.settings.keymap.capturing") : ""}
      </span>
      {error && (
        <p id={errorId} role="alert" className="text-xs text-red-500">
          {t(KEYMAP_ERRORS[error])}
        </p>
      )}
    </fieldset>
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
  const [keymapOpen, setKeymapOpen] = useState(false);
  const [keyRows, setKeyRows] = useState<KeyRow[]>([]);
  const [capturing, setCapturing] = useState<number | null>(null);

  // Each time the dialog opens, read the app's current settings
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setSaveError(null);
    setCapturing(null);
    setKeymapOpen(false);
    getAppSettings(app.path)
      .then((settings) => {
        if (cancelled) return;
        setWidth(settings.windowWidth === null ? "" : String(settings.windowWidth));
        setHeight(settings.windowHeight === null ? "" : String(settings.windowHeight));
        setDeviceModel(settings.deviceModel);
        setOrientation(settings.orientation ?? "default");
        setHideTitlebar(settings.hideTitlebar);
        setKeyRows((settings.keymap ?? []).map((binding) => toKeyRow(binding)));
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
    // No scrolling, so a save error at the bottom of a tall dialog stays in view
    widthRef.current?.focus({ preventScroll: true });
  }, [open, locked]);
  const keymapError = validateKeymap(keyRows).error;
  const canSave = !locked && loadError === null && sizeError === null && keymapError === null;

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
      keymap: toBindings(keyRows),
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
  const deviceHelpId = `${id}-device-help`;
  const keymapPanelId = `${id}-keymap-panel`;
  const orientationHelpId = `${id}-orientation-help`;
  const landscape = orientation === "landscape";
  const devicePreset = SIZE_PRESETS.find((preset) => preset.id === deviceModel && preset.width);
  const defaultSize = t("library.settings.sizePlaceholder");
  const widthPlaceholder = (landscape ? devicePreset?.height : devicePreset?.width) ?? defaultSize;
  const heightPlaceholder = (landscape ? devicePreset?.width : devicePreset?.height) ?? defaultSize;

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent
        className="w-[calc(100%-2rem)] max-w-2xl max-h-[calc(100dvh-2rem)] overflow-hidden p-0"
        // Radix would focus Cancel, so Enter would dismiss the dialog. Focus the width input instead
        // (or the dialog itself while the settings load, then the input once they have).
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          const input = widthRef.current;
          if (input && !input.disabled) input.focus();
          else (event.currentTarget as HTMLElement).focus();
        }}
        onEscapeKeyDown={(event) => {
          // While capturing a key, Escape only cancels the capture
          if (saving || capturing !== null) event.preventDefault();
          setCapturing(null);
        }}
      >
        <form onSubmit={(event) => void handleSubmit(event)} className="grid min-h-0 max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto]">
          <AlertDialogHeader className="px-5 py-4 border-b border-border">
            <AlertDialogTitle>{t("library.settings.title", { name: app.name })}</AlertDialogTitle>
            <AlertDialogDescription>{t("library.settings.description")}</AlertDialogDescription>
          </AlertDialogHeader>

          <div className="min-h-0 overflow-y-auto px-5 py-4 space-y-3">
            <section aria-labelledby={`${id}-display`} className="rounded-xl border border-border">
              <div className="space-y-4 p-3.5">
                <h3 id={`${id}-display`} className="text-sm font-semibold text-text">
                  {t("library.settings.display")}
                </h3>
                <div className="grid items-start gap-4 min-[560px]:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <span id={deviceLabelId} className="text-sm font-medium text-text">
                      {t("library.settings.device")}
                    </span>
                    <SegmentedControl
                      name={`${id}-device-model`}
                      labelId={deviceLabelId}
                      describedBy={deviceHelpId}
                      options={DEVICE_OPTIONS.map((o) => ({ value: o.value, label: o.labelKey ? t(o.labelKey) : (o.label ?? "") }))}
                      value={deviceModel}
                      onChange={setDeviceModel}
                      disabled={locked}
                    />
                    <p id={deviceHelpId} className="text-xs text-text-muted">
                      {t(`library.settings.device.help.${deviceModel}`)}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2">
                    <span id={orientationLabelId} className="text-sm font-medium text-text">
                      {t("library.settings.orientation")}
                    </span>
                    <SegmentedControl
                      name={`${id}-orientation`}
                      labelId={orientationLabelId}
                      describedBy={orientationHelpId}
                      options={ORIENTATION_OPTIONS.map((o) => ({ value: o.value, label: t(o.labelKey) }))}
                      value={orientation}
                      onChange={setOrientation}
                      disabled={locked}
                    />
                    <p id={orientationHelpId} className="text-xs text-text-muted">
                      {t("library.settings.orientation.help")}
                    </p>
                  </div>
                </div>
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
                        placeholder={widthPlaceholder}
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
                        placeholder={heightPlaceholder}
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
                <p className="text-xs text-text-muted">{t("library.settings.device.help.legacy")}</p>
              </div>
              <div className="border-t border-border">
                <SwitchRow
                  title={t("library.settings.hideTitlebar")}
                  description={t("library.settings.hideTitlebar.help")}
                  checked={hideTitlebar}
                  onChange={setHideTitlebar}
                  disabled={locked}
                />
              </div>
            </section>

            <section className="rounded-xl border border-border">
              <button
                type="button"
                aria-expanded={keymapOpen}
                aria-controls={keymapPanelId}
                className="flex w-full items-center gap-2 rounded-xl px-3.5 py-3 text-start text-sm font-medium text-text hover:bg-bg-muted focus-visible:outline focus-visible:outline-accent"
                onClick={() => {
                  setCapturing(null);
                  setKeymapOpen((current) => !current);
                }}
              >
                <span className="flex-1">{t("library.settings.keymap")}</span>
                {keyRows.length > 0 && <span className="text-xs text-text-muted tabular-nums">{keyRows.length}</span>}
                <ChevronDownIcon
                  className={cn("size-4 text-text-muted transition-transform", keymapOpen && "rotate-180")}
                />
              </button>
              {!keymapOpen && keymapError && (
                <p role="alert" className="px-3.5 pb-3 text-xs text-red-500">
                  {t(KEYMAP_ERRORS[keymapError])}
                </p>
              )}
              <div id={keymapPanelId} hidden={!keymapOpen} className="border-t border-border p-3.5">
                {keymapOpen && (
                  <KeymapEditor
                    rows={keyRows}
                    onChange={setKeyRows}
                    capturing={capturing}
                    onCapturingChange={setCapturing}
                    disabled={locked}
                  />
                )}
              </div>
            </section>
          </div>

          <div className="space-y-3 border-t border-border px-5 py-3">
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
          </div>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
