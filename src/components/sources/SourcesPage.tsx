import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button, IconButton, Input } from "../ui";
import { GlobeIcon, SpinnerIcon, TrashIcon } from "../icons";
import { Page, PageTitle } from "../layout/Page";
import { AppAvatar } from "../library/AppAvatar";
import * as sourcesService from "../../services/sources";
import type { Catalog, DownloadProgress, SourceApp } from "../../services/sources";
import { useErrorText } from "../../lib/errors";
import { useI18n } from "../../i18n";
import { cn } from "../../lib/utils";

/** Large sources list thousands of apps; the rest are reached by searching. */
const SHOWN_APPS = 100;

type Listing =
  | { kind: "loading" }
  | { kind: "ready"; catalog: Catalog }
  | { kind: "failed"; error: unknown };

function megabytes(bytes: number): string {
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

interface SourcesPageProps {
  /** A download just finished. */
  onDownloaded: (path: string, name: string) => void;
  /** The user asked to install a downloaded IPA. */
  onInstall: (path: string) => void;
}

export function SourcesPage({ onDownloaded, onInstall }: SourcesPageProps) {
  const { t } = useI18n();
  const errorText = useErrorText();
  const [sources, setSources] = useState<string[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [listing, setListing] = useState<Listing>({ kind: "loading" });
  const [reload, setReload] = useState(0);
  const [newUrl, setNewUrl] = useState("");
  const [query, setQuery] = useState("");
  const [download, setDownload] = useState<(DownloadProgress & { name: string }) | null>(null);
  /** Download URL and version to the IPA fetched this session, so it can be handed over again. */
  const [downloaded, setDownloaded] = useState<Record<string, string>>({});
  // A download can outlive the render that started it
  const handOver = useRef(onDownloaded);
  handOver.current = onDownloaded;

  useEffect(() => {
    sourcesService.listSources().then(
      (urls) => {
        setSources(urls);
        setSelected((current) => current ?? urls[0] ?? null);
      },
      (error) => {
        setSources([]);
        toast.error(errorText(error));
      },
    );
  }, [errorText]);

  useEffect(() => {
    if (!selected) return;
    let active = true;
    setListing({ kind: "loading" });
    sourcesService.fetchSource(selected).then(
      (catalog) => active && setListing({ kind: "ready", catalog }),
      (error) => active && setListing({ kind: "failed", error }),
    );
    return () => {
      active = false;
    };
  }, [selected, reload]);

  const select = (url: string | null) => {
    if (url === selected) return;
    setSelected(url);
    setListing({ kind: "loading" });
    setQuery("");
  };

  const add = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const urls = await sourcesService.addSource(newUrl);
      setSources(urls);
      select(urls[urls.length - 1]);
      setNewUrl("");
    } catch (error) {
      toast.error(errorText(error));
    }
  };

  const remove = async (url: string) => {
    try {
      const urls = await sourcesService.removeSource(url);
      setSources(urls);
      if (url === selected) select(urls[0] ?? null);
    } catch (error) {
      toast.error(errorText(error));
    }
  };

  const start = useCallback(
    async (source: string, app: SourceApp) => {
      const url = app.downloadUrl;
      setDownload({ url, name: app.name, received: 0, total: app.size });
      let unlisten: (() => void) | undefined;
      try {
        unlisten = await sourcesService.onDownloadProgress((progress) => {
          if (progress.url === url) setDownload({ ...progress, name: app.name, total: progress.total ?? app.size });
        });
        const path = await sourcesService.downloadSourceApp(source, url);
        if (path) {
          setDownloaded((current) => ({ ...current, [`${url} ${app.version}`]: path }));
          handOver.current(path, app.name);
        }
      } catch (error) {
        toast.error(t("sources.toast.downloadFailed", { name: app.name, error: errorText(error) }));
      } finally {
        unlisten?.();
        setDownload(null);
      }
    },
    [t, errorText],
  );

  const apps = useMemo(() => (listing.kind === "ready" ? listing.catalog.apps : []), [listing]);
  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle
      ? apps.filter((app) => [app.name, app.developer ?? "", app.bundleId].some((s) => s.toLowerCase().includes(needle)))
      : apps;
  }, [apps, query]);
  const percent = download?.total ? Math.min(100, Math.round((download.received / download.total) * 100)) : null;

  return (
    <Page>
      <PageTitle title={t("sources.title")} description={t("sources.description")} />

      <form onSubmit={(e) => void add(e)} className="flex gap-2 pb-4">
        <Input
          type="url"
          value={newUrl}
          onChange={(e) => setNewUrl(e.target.value)}
          placeholder={t("sources.add.placeholder")}
          aria-label={t("sources.add.placeholder")}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          className="h-9"
        />
        <Button type="submit" variant="primary" size="lg" disabled={!newUrl.trim()}>
          {t("sources.add.button")}
        </Button>
      </form>

      {sources?.length === 0 && (
        <div className="flex flex-col items-center text-center gap-3 py-16 px-6 rounded-[10px] border border-dashed border-border">
          <div className="p-3 rounded-xl bg-bg-muted text-text-muted">
            <GlobeIcon className="w-6 h-6 stroke-[1.5]" />
          </div>
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-medium text-text">{t("sources.empty.title")}</h2>
            <p className="text-sm text-text-muted max-w-sm">{t("sources.empty.description")}</p>
          </div>
        </div>
      )}

      {sources && sources.length > 0 && (
        <div className="rounded-[10px] border border-border divide-y divide-border mb-5">
          {sources.map((url) => (
            <div key={url} className={cn("flex items-center gap-2 pr-2", url === selected && "bg-bg-muted")}>
              <button
                type="button"
                onClick={() => select(url)}
                aria-pressed={url === selected}
                className="flex-1 min-w-0 text-left px-3 py-2 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {url === selected && listing.kind === "ready" && (
                  <div className="text-sm font-medium text-text truncate">{listing.catalog.name}</div>
                )}
                <div className="text-xs text-text-muted truncate">{url}</div>
              </button>
              {url === selected && (
                <Button variant="ghost" size="sm" onClick={() => setReload((n) => n + 1)}>
                  {t("sources.reload")}
                </Button>
              )}
              <IconButton title={t("sources.remove")} onClick={() => void remove(url)}>
                <TrashIcon className="w-4.25 h-4.25 stroke-[1.5]" />
              </IconButton>
            </div>
          ))}
        </div>
      )}

      {selected &&
        (listing.kind === "loading" ? (
          <div className="flex justify-center items-center gap-2 py-10 text-sm text-text-muted">
            <SpinnerIcon className="w-5 h-5 animate-spin" />
            {t("sources.loading")}
          </div>
        ) : listing.kind === "failed" ? (
          <p className="text-sm text-text-muted break-words">{errorText(listing.error)}</p>
        ) : apps.length === 0 ? (
          <p className="text-sm text-text-muted">{t("sources.noApps")}</p>
        ) : (
          <>
            <Input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("sources.search")}
              aria-label={t("sources.search")}
              className="h-9 mb-3"
            />
            {matches.length === 0 && <p className="text-sm text-text-muted">{t("sources.noMatch")}</p>}
            <div className="flex flex-col gap-2.5">
              {matches.slice(0, SHOWN_APPS).map((app, index) => {
                const path = downloaded[`${app.downloadUrl} ${app.version}`];
                const active = download?.url === app.downloadUrl;
                const details = [app.version, app.developer, app.size ? megabytes(app.size) : null, app.bundleId];
                return (
                  <div key={`${index}:${app.downloadUrl}`} className="flex items-center gap-2.5 p-2.5 rounded-[10px] border border-border">
                    <AppAvatar name={app.name} bundleId={app.bundleId} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-text truncate">{app.name}</div>
                      <div className="text-xs text-text-muted truncate">{details.filter(Boolean).join(" · ")}</div>
                      {app.description && <div className="text-xs text-text-muted line-clamp-2">{app.description}</div>}
                    </div>
                    {active ? (
                      <SpinnerIcon className="w-5 h-5 animate-spin text-text-muted shrink-0" />
                    ) : (
                      <>
                        {path && (
                          <Button variant="primary" onClick={() => onInstall(path)}>
                            {t("sources.install")}
                          </Button>
                        )}
                        {/* Stays available: the saved file may be outdated or broken */}
                        <Button variant="outline" disabled={download !== null} onClick={() => void start(selected, app)}>
                          {t("sources.download")}
                        </Button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
            {matches.length > SHOWN_APPS && (
              <p className="pt-3 text-xs text-text-muted">
                {t("sources.more", { shown: SHOWN_APPS, total: matches.length })}
              </p>
            )}
          </>
        ))}

      {/* Pinned to the bottom so it stays reachable when its row is scrolled, filtered or switched away */}
      {download && (
        <div className="sticky bottom-3 mt-3 flex items-center gap-3 p-2.5 rounded-[10px] border border-border bg-bg shadow-lg">
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-text truncate">{download.name}</div>
            <div className="h-1 my-1 rounded-full bg-bg-emphasis overflow-hidden">
              <div
                className={cn("h-full bg-accent", percent === null && "w-full animate-pulse")}
                style={percent === null ? undefined : { width: `${percent}%` }}
              />
            </div>
            <div className="text-xs text-text-muted">
              {t("sources.downloading", { done: percent === null ? megabytes(download.received) : `${percent}%` })}
            </div>
          </div>
          <Button variant="outline" onClick={() => void sourcesService.cancelSourceDownload()}>
            {t("sources.cancel")}
          </Button>
        </div>
      )}
    </Page>
  );
}
