import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { useAppsActions } from "../../context/AppsContext";
import { Button, IconButton, Switch } from "../ui";
import {
  AlertTriangleIcon,
  CheckIcon,
  CircleCheckIcon,
  FileIcon,
  PackageIcon,
  PlayIcon,
  PlusIcon,
  SpinnerIcon,
  XIcon,
} from "../icons";
import { Page, PageTitle, Section } from "../layout/Page";
import { AppAvatar } from "../library/AppAvatar";
import * as appsService from "../../services/apps";
import { pickEntitlements, pickInjectLibrary, pickIpa } from "../../services/files";
import { errorText } from "../../lib/errors";
import { baseName, cn, shortenPath } from "../../lib/utils";
import type { InstalledApp, IpaInfo } from "../../types/app";

type Phase =
  | { kind: "empty" }
  | { kind: "inspecting"; path: string }
  | { kind: "ready"; info: IpaInfo }
  | { kind: "installing"; info: IpaInfo }
  | { kind: "done"; info: IpaInfo; app: InstalledApp }
  | { kind: "failed"; info: IpaInfo; error: string };

interface InstallPageProps {
  /** An IPA dropped on the window or chosen with ⌘O, to load as soon as the page shows. */
  pendingIpa: string | null;
  onPendingIpaTaken: () => void;
  isDragging: boolean;
  onOpenApp: (app: InstalledApp) => void;
}

export function InstallPage({ pendingIpa, onPendingIpaTaken, isDragging, onOpenApp }: InstallPageProps) {
  const { refresh, launch } = useAppsActions();
  const [phase, setPhase] = useState<Phase>({ kind: "empty" });
  const [sandbox, setSandbox] = useState(true);
  const [keepExtensions, setKeepExtensions] = useState(false);
  const [force, setForce] = useState(false);
  const [hideTitlebar, setHideTitlebar] = useState(false);
  const [inject, setInject] = useState<string[]>([]);
  const [entitlements, setEntitlements] = useState<string | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const inspectRequest = useRef(0);

  const loadIpa = useCallback(async (path: string) => {
    const request = ++inspectRequest.current;
    setPhase({ kind: "inspecting", path });
    setForce(false);
    setLog([]);
    try {
      const info = await appsService.inspectIpa(path);
      if (request === inspectRequest.current) setPhase({ kind: "ready", info });
    } catch (error) {
      if (request !== inspectRequest.current) return;
      toast.error(`Couldn't read ${baseName(path)}: ${errorText(error)}`);
      setPhase({ kind: "empty" });
    }
  }, []);

  useEffect(() => {
    if (!pendingIpa) return;
    onPendingIpaTaken();
    if (phase.kind !== "installing") void loadIpa(pendingIpa);
  }, [pendingIpa, onPendingIpaTaken, loadIpa, phase.kind]);

  const chooseIpa = useCallback(async () => {
    const path = await pickIpa().catch(() => null);
    if (path) void loadIpa(path);
  }, [loadIpa]);

  const addInject = async (directory: boolean) => {
    const path = await pickInjectLibrary(directory).catch(() => null);
    if (!path) return;
    if (directory && !path.endsWith(".framework")) {
      toast.error("Choose a .framework folder");
      return;
    }
    setInject((current) => (current.includes(path) ? current : [...current, path]));
  };

  const chooseEntitlements = async () => {
    const path = await pickEntitlements().catch(() => null);
    if (path) setEntitlements(path);
  };

  const info = phase.kind === "empty" || phase.kind === "inspecting" ? null : phase.info;
  const encrypted = info?.encrypted === true;
  const blocked = !info || info.binaryError !== null || (encrypted && !force);

  const install = async () => {
    if (!info || blocked) return;
    setPhase({ kind: "installing", info });
    setLog([]);
    const unlisten = await appsService.onInstallProgress((line) => setLog((current) => [...current, line]));
    try {
      const app = await appsService.installIpa({
        ipa: info.path,
        inject,
        keepExtensions,
        sandbox,
        entitlements,
        force,
        hideTitlebar,
      });
      setPhase({ kind: "done", info, app });
      toast.success(`Installed ${app.name}`);
      await refresh();
    } catch (error) {
      setPhase({ kind: "failed", info, error: errorText(error) });
    } finally {
      unlisten();
    }
  };

  const reset = () => {
    inspectRequest.current++;
    setPhase({ kind: "empty" });
    setLog([]);
    setInject([]);
    setEntitlements(null);
  };

  const busy = phase.kind === "installing";

  return (
    <Page>
      <PageTitle
        title="Install IPA"
        description="Convert a decrypted iOS app to Mac Catalyst, sign it and add it to your library."
      />

      {phase.kind === "empty" || phase.kind === "inspecting" ? (
        <DropZone
          isDragging={isDragging}
          inspecting={phase.kind === "inspecting" ? phase.path : null}
          onChoose={() => void chooseIpa()}
        />
      ) : (
        <>
          <IpaCard info={phase.info} onChange={busy ? undefined : () => void chooseIpa()} onClear={busy ? undefined : reset} />

          {phase.kind === "ready" && (
            <>
              <Section title="Options" description="The defaults suit most apps.">
                <div className="rounded-[10px] border border-border divide-y divide-border">
                  <OptionRow
                    title="App Sandbox"
                    description="Keep the app's data in its own container, the way iOS does."
                    checked={sandbox}
                    onChange={setSandbox}
                  />
                  <OptionRow
                    title="Keep app extensions"
                    description="Widgets and share extensions are removed by default; they often break signing."
                    checked={keepExtensions}
                    onChange={setKeepExtensions}
                  />
                  <OptionRow
                    title="Hide title bar"
                    description="For apps whose top buttons are cut off under the Mac title bar."
                    checked={hideTitlebar}
                    onChange={setHideTitlebar}
                  />
                  {encrypted && (
                    <OptionRow
                      title="Install even though it's encrypted"
                      description="The app will install but won't launch until you use a decrypted IPA."
                      checked={force}
                      onChange={setForce}
                    />
                  )}
                </div>
              </Section>

              <Section
                title="Advanced"
                description="Inject a prebuilt macOS arm64 library (for example a keymapping tweak) or sign with your own entitlements."
              >
                <div className="flex flex-col gap-2.5">
                  {inject.map((path) => (
                    <FileRow
                      key={path}
                      icon={<PackageIcon className="w-4.5 h-4.5 stroke-[1.5] text-text-muted" />}
                      name={baseName(path)}
                      path={path}
                      onRemove={() => setInject((current) => current.filter((p) => p !== path))}
                    />
                  ))}
                  {entitlements && (
                    <FileRow
                      icon={<FileIcon className="w-4.5 h-4.5 stroke-[1.5] text-text-muted" />}
                      name={`Entitlements: ${baseName(entitlements)}`}
                      path={entitlements}
                      onRemove={() => setEntitlements(null)}
                    />
                  )}
                  <div className="flex flex-wrap items-center gap-1">
                    <Button variant="outline" onClick={() => void addInject(false)} className="gap-1.25">
                      <PlusIcon className="w-4 h-4 stroke-[1.6]" />
                      Add .dylib…
                    </Button>
                    <Button variant="outline" onClick={() => void addInject(true)} className="gap-1.25">
                      <PlusIcon className="w-4 h-4 stroke-[1.6]" />
                      Add .framework…
                    </Button>
                    {!entitlements && (
                      <Button variant="ghost" onClick={() => void chooseEntitlements()} className="text-text">
                        Use custom entitlements…
                      </Button>
                    )}
                  </div>
                </div>
              </Section>

              <div className="flex items-center gap-3">
                <Button variant="primary" size="xl" disabled={blocked} onClick={() => void install()}>
                  Install {phase.info.name}
                </Button>
                {blocked && (
                  <span className="text-sm text-text-muted">
                    {info?.binaryError ? "This app can't run on Apple Silicon." : "Needs a decrypted IPA."}
                  </span>
                )}
              </div>
            </>
          )}

          {(phase.kind === "installing" || phase.kind === "done" || phase.kind === "failed") && (
            <Progress
              log={log}
              state={phase.kind}
              error={phase.kind === "failed" ? phase.error : null}
              footer={
                phase.kind === "done" ? (
                  <div className="flex flex-wrap items-center gap-1">
                    <Button variant="primary" onClick={() => void launch(phase.app)} className="gap-1.5">
                      <PlayIcon className="w-4.5 h-4.5 stroke-[1.6]" />
                      Launch {phase.app.name}
                    </Button>
                    <Button variant="outline" onClick={() => onOpenApp(phase.app)}>
                      View in library
                    </Button>
                    <Button variant="ghost" onClick={reset} className="text-text">
                      Install another
                    </Button>
                  </div>
                ) : phase.kind === "failed" ? (
                  <div className="flex items-center gap-1">
                    <Button variant="outline" onClick={() => setPhase({ kind: "ready", info: phase.info })}>
                      Back to options
                    </Button>
                    <Button variant="ghost" onClick={reset} className="text-text">
                      Choose another IPA
                    </Button>
                  </div>
                ) : null
              }
            />
          )}
        </>
      )}
    </Page>
  );
}

function DropZone({
  isDragging,
  inspecting,
  onChoose,
}: {
  isDragging: boolean;
  inspecting: string | null;
  onChoose: () => void;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center text-center gap-3 py-16 px-6 rounded-[10px] border-2 border-dashed transition-colors",
        isDragging ? "border-accent bg-bg-muted" : "border-border",
      )}
    >
      <div className="p-3 rounded-xl bg-bg-muted text-text-muted">
        {inspecting ? (
          <SpinnerIcon className="w-6 h-6 animate-spin" />
        ) : (
          <PackageIcon className="w-6 h-6 stroke-[1.5]" />
        )}
      </div>
      {inspecting ? (
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-medium text-text">Reading {baseName(inspecting)}…</h2>
          <p className="text-sm text-text-muted">Checking the app's architecture and encryption.</p>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-medium text-text">
              {isDragging ? "Drop to read this IPA" : "Drop an .ipa file here"}
            </h2>
            <p className="text-sm text-text-muted max-w-md">
              It must be decrypted: App Store downloads are FairPlay-encrypted and won't launch.
            </p>
          </div>
          <Button variant="outline" onClick={onChoose}>
            Choose file…
          </Button>
        </>
      )}
    </div>
  );
}

function IpaCard({ info, onChange, onClear }: { info: IpaInfo; onChange?: () => void; onClear?: () => void }) {
  const status: { tone: "ok" | "bad"; text: string } = info.binaryError
    ? { tone: "bad", text: info.binaryError }
    : info.encrypted
      ? { tone: "bad", text: "FairPlay-encrypted — use a decrypted IPA" }
      : { tone: "ok", text: "Ready to install" };

  return (
    <div className="rounded-[10px] border border-border mb-8 animate-fade-in-up">
      <div className="flex items-center gap-3 p-3.5">
        <AppAvatar name={info.name} bundleId={info.bundleId} />
        <div className="flex-1 min-w-0">
          <div className="text-base font-medium text-text truncate">{info.name}</div>
          <div className="text-xs text-text-muted truncate" title={info.path}>
            {info.version} · {info.bundleId} · {shortenPath(info.path, 40)}
          </div>
        </div>
        {onChange && (
          <Button variant="ghost" size="sm" onClick={onChange} className="text-text">
            Change…
          </Button>
        )}
        {onClear && (
          <IconButton title="Clear" onClick={onClear}>
            <XIcon className="w-4.5 h-4.5 stroke-[1.5]" />
          </IconButton>
        )}
      </div>
      <div className="grid grid-cols-3 border-t border-border divide-x divide-border">
        <Fact label="Platform" value={info.platform ?? "—"} />
        <Fact label="Architecture" value={info.binaryError ? "—" : "arm64"} />
        <Fact label="Header space" value={info.padding === null ? "—" : `${info.padding.toLocaleString()} bytes`} />
      </div>
      <div
        className={cn(
          "flex items-center gap-2 px-3.5 py-2.5 border-t border-border text-sm",
          status.tone === "ok" ? "text-emerald-600 dark:text-emerald-400" : "text-red-500",
        )}
      >
        {status.tone === "ok" ? (
          <CircleCheckIcon className="w-4.5 h-4.5 stroke-[1.6] shrink-0" />
        ) : (
          <AlertTriangleIcon className="w-4.5 h-4.5 stroke-[1.6] shrink-0" />
        )}
        <span className="truncate">{status.text}</span>
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 px-3.5 py-2.5 min-w-0">
      <span className="text-xs text-text-muted">{label}</span>
      <span className="text-sm text-text truncate">{value}</span>
    </div>
  );
}

function OptionRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-6 px-3.5 py-3 cursor-pointer">
      <div className="flex flex-col gap-0.5 min-w-0">
        <span className="text-sm font-medium text-text">{title}</span>
        <span className="text-xs text-text-muted">{description}</span>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={title} />
    </label>
  );
}

function FileRow({ icon, name, path, onRemove }: { icon: ReactNode; name: string; path: string; onRemove: () => void }) {
  return (
    <div className="flex items-center gap-2.5 p-2.5 rounded-[10px] border border-border">
      <div className="p-2 rounded-md bg-bg-muted">{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-text truncate">{name}</p>
        <p className="text-xs text-text-muted truncate" title={path}>
          {shortenPath(path)}
        </p>
      </div>
      <IconButton title="Remove" onClick={onRemove}>
        <XIcon className="w-4.5 h-4.5 stroke-[1.5]" />
      </IconButton>
    </div>
  );
}

const STEP_PREFIX = "==> ";

function Progress({
  log,
  state,
  error,
  footer,
}: {
  log: string[];
  state: "installing" | "done" | "failed";
  error: string | null;
  footer: ReactNode;
}) {
  const [showLog, setShowLog] = useState(false);
  const steps = useMemo(
    () => log.filter((line) => line.startsWith(STEP_PREFIX)).map((line) => line.slice(STEP_PREFIX.length)),
    [log],
  );
  const details = useMemo(() => log.filter((line) => line.trim() && !line.startsWith(STEP_PREFIX)), [log]);

  return (
    <Section
      title={state === "done" ? "Installed" : state === "failed" ? "Install failed" : "Installing…"}
      description={
        state === "done"
          ? "It's in your library, Launchpad and Spotlight."
          : state === "failed"
            ? "Nothing was installed. The error is below."
            : "This takes a few seconds for most apps."
      }
    >
      <div className="rounded-[10px] border border-border overflow-hidden">
        <ol className="flex flex-col py-1.5">
          {steps.map((step, index) => {
            const isLast = index === steps.length - 1;
            const status = !isLast || state === "done" ? "done" : state === "failed" ? "failed" : "running";
            return (
              <li key={step} className="flex items-center gap-2.5 px-3.5 py-1.5 text-sm animate-fade-in">
                {status === "done" ? (
                  <CheckIcon className="w-4 h-4 stroke-[2] text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : status === "failed" ? (
                  <XIcon className="w-4 h-4 stroke-[2] text-red-500 shrink-0" />
                ) : (
                  <SpinnerIcon className="w-4 h-4 animate-spin text-text-muted shrink-0" />
                )}
                <span className={status === "running" ? "text-text" : "text-text-muted"}>{step}</span>
              </li>
            );
          })}
          {steps.length === 0 && (
            <li className="flex items-center gap-2.5 px-3.5 py-1.5 text-sm text-text-muted">
              <SpinnerIcon className="w-4 h-4 animate-spin shrink-0" />
              Starting…
            </li>
          )}
        </ol>
        {error && (
          <div className="flex items-start gap-2 px-3.5 py-2.5 border-t border-border text-sm text-red-500 select-text">
            <AlertTriangleIcon className="w-4.5 h-4.5 stroke-[1.6] shrink-0 mt-px" />
            <span className="break-words min-w-0">{error}</span>
          </div>
        )}
        {details.length > 0 && (
          <div className="border-t border-border">
            <button
              type="button"
              onClick={() => setShowLog((v) => !v)}
              className="w-full text-left px-3.5 py-2 text-xs text-text-muted hover:text-text hover:bg-bg-muted cursor-pointer"
            >
              {showLog ? "Hide details" : `Show details (${details.length} lines)`}
            </button>
            {showLog && (
              <pre className="max-h-56 overflow-auto px-3.5 pb-3 text-xs font-mono text-text-muted whitespace-pre-wrap select-text">
                {details.map((line) => line.trim()).join("\n")}
              </pre>
            )}
          </div>
        )}
      </div>
      {footer && <div className="pt-4">{footer}</div>}
    </Section>
  );
}
