import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useAppsActions } from "../../context/AppsContext";
import { Button, SwitchRow } from "../ui";
import { FileIcon, PackageIcon, PlayIcon, PlusIcon } from "../icons";
import { Page, PageTitle, Section } from "../layout/Page";
import { DropZone } from "./DropZone";
import { FileRow } from "./FileRow";
import { InstallProgress } from "./InstallProgress";
import { IpaCard } from "./IpaCard";
import * as appsService from "../../services/apps";
import { pickEntitlements, pickInjectLibrary, pickIpa } from "../../services/files";
import { useErrorText } from "../../lib/errors";
import { useI18n } from "../../i18n";
import { baseName } from "../../lib/utils";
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
  /** Whether the page holds no IPA, so one may be loaded without replacing anything. */
  onEmptyChange: (empty: boolean) => void;
  isDragging: boolean;
  onOpenApp: (app: InstalledApp) => void;
}

export function InstallPage({ pendingIpa, onPendingIpaTaken, onEmptyChange, isDragging, onOpenApp }: InstallPageProps) {
  const { refresh, launch } = useAppsActions();
  const { t } = useI18n();
  const errorText = useErrorText();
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
    setInject([]);
    setEntitlements(null);
    try {
      const info = await appsService.inspectIpa(path);
      if (request === inspectRequest.current) setPhase({ kind: "ready", info });
    } catch (error) {
      if (request !== inspectRequest.current) return;
      toast.error(t("install.toast.readFailed", { name: baseName(path), error: errorText(error) }));
      setPhase({ kind: "empty" });
    }
  }, [t, errorText]);

  useEffect(() => onEmptyChange(phase.kind === "empty"), [phase.kind, onEmptyChange]);

  useEffect(() => {
    if (!pendingIpa) return;
    onPendingIpaTaken();
    if (phase.kind === "installing") toast.error(t("install.toast.busy"));
    else void loadIpa(pendingIpa);
  }, [pendingIpa, onPendingIpaTaken, loadIpa, phase.kind, t]);

  const chooseIpa = useCallback(async () => {
    const path = await pickIpa(t("install.dialog.ipa")).catch(() => null);
    if (path) void loadIpa(path);
  }, [loadIpa, t]);

  const addInject = async (directory: boolean) => {
    const path = await pickInjectLibrary(directory, t("install.dialog.dylib")).catch(() => null);
    if (!path) return;
    if (directory && !path.endsWith(".framework")) {
      toast.error(t("install.advanced.needFramework"));
      return;
    }
    setInject((current) => (current.includes(path) ? current : [...current, path]));
  };

  const chooseEntitlements = async () => {
    const path = await pickEntitlements(t("install.dialog.entitlements")).catch(() => null);
    if (path) setEntitlements(path);
  };

  const info = phase.kind === "empty" || phase.kind === "inspecting" ? null : phase.info;
  const encrypted = info?.encrypted === true;
  const blocked = !info || info.binaryError !== null || (encrypted && !force);

  const install = async () => {
    if (!info || blocked) return;
    setPhase({ kind: "installing", info });
    setLog([]);
    let unlisten: (() => void) | undefined;
    try {
      unlisten = await appsService.onInstallProgress((line) => setLog((current) => [...current, line]));
      const app = await appsService.installIpa({
        ipa: info.path,
        inject,
        keepExtensions,
        sandbox,
        entitlements,
        force,
        hideTitlebar,
      });
      await refresh();
      setPhase({ kind: "done", info, app });
      toast.success(t("install.toast.installed", { name: app.name }));
    } catch (error) {
      setPhase({ kind: "failed", info, error: errorText(error) });
      toast.error(t("install.toast.installFailed", { name: info.name, error: errorText(error) }));
    } finally {
      unlisten?.();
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
        title={t("install.title")}
        description={t("install.description")}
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
              <Section title={t("install.options.title")} description={t("install.options.description")}>
                <div className="rounded-[10px] border border-border divide-y divide-border">
                  <SwitchRow
                    title={t("install.options.sandbox")}
                    description={
                      entitlements
                        ? t("install.options.sandboxCustom")
                        : t("install.options.sandboxDefault")
                    }
                    checked={sandbox}
                    onChange={setSandbox}
                    disabled={entitlements !== null}
                  />
                  <SwitchRow
                    title={t("install.options.extensions")}
                    description={t("install.options.extensionsHint")}
                    checked={keepExtensions}
                    onChange={setKeepExtensions}
                  />
                  <SwitchRow
                    title={t("install.options.titlebar")}
                    description={t("install.options.titlebarHint")}
                    checked={hideTitlebar}
                    onChange={setHideTitlebar}
                  />
                  {encrypted && (
                    <SwitchRow
                      title={t("install.options.force")}
                      description={t("install.options.forceHint")}
                      checked={force}
                      onChange={setForce}
                    />
                  )}
                </div>
              </Section>

              <Section
                title={t("install.advanced.title")}
                description={t("install.advanced.description")}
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
                      name={t("install.file.entitlements", { name: baseName(entitlements) })}
                      path={entitlements}
                      onRemove={() => setEntitlements(null)}
                    />
                  )}
                  <div className="flex flex-wrap items-center gap-1">
                    <Button variant="outline" onClick={() => void addInject(false)} className="gap-1.25">
                      <PlusIcon className="w-4 h-4 stroke-[1.6]" />
                      {t("install.advanced.addDylib")}
                    </Button>
                    <Button variant="outline" onClick={() => void addInject(true)} className="gap-1.25">
                      <PlusIcon className="w-4 h-4 stroke-[1.6]" />
                      {t("install.advanced.addFramework")}
                    </Button>
                    {!entitlements && (
                      <Button variant="ghost" onClick={() => void chooseEntitlements()} className="text-text">
                        {t("install.advanced.entitlements")}
                      </Button>
                    )}
                  </div>
                </div>
              </Section>

              <div className="flex items-center gap-3">
                <Button variant="primary" size="xl" disabled={blocked} onClick={() => void install()}>
                  {t("install.action.install", { name: phase.info.name })}
                </Button>
                {blocked && (
                  <span className="text-sm text-text-muted">
                    {info?.binaryError ? t("install.blocked.arch") : t("install.blocked.encrypted")}
                  </span>
                )}
              </div>
            </>
          )}

          {(phase.kind === "installing" || phase.kind === "done" || phase.kind === "failed") && (
            <InstallProgress
              log={log}
              state={phase.kind}
              error={phase.kind === "failed" ? phase.error : null}
              footer={
                phase.kind === "done" ? (
                  <div className="flex flex-wrap items-center gap-1">
                    <Button variant="primary" onClick={() => void launch(phase.app)} className="gap-1.5">
                      <PlayIcon className="w-4.5 h-4.5 stroke-[1.6]" />
                      {t("install.done.launch", { name: phase.app.name })}
                    </Button>
                    <Button variant="outline" onClick={() => onOpenApp(phase.app)}>
                      {t("install.done.viewInLibrary")}
                    </Button>
                    <Button variant="ghost" onClick={reset} className="text-text">
                      {t("install.done.another")}
                    </Button>
                  </div>
                ) : phase.kind === "failed" ? (
                  <div className="flex items-center gap-1">
                    <Button variant="outline" onClick={() => setPhase({ kind: "ready", info: phase.info })}>
                      {t("install.failed.back")}
                    </Button>
                    <Button variant="ghost" onClick={reset} className="text-text">
                      {t("install.failed.chooseAnother")}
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
