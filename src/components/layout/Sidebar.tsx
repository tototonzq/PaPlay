import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useApps } from "../../context/AppsContext";
import { useAppMenu } from "../../context/AppMenuContext";
import { useI18n } from "../../i18n";
import { IconButton, Input } from "../ui";
import { DownloadIcon, GlobeIcon, LayoutGridIcon, PlusIcon, SearchIcon, SearchOffIcon, XIcon } from "../icons";
import { SidebarRow, SidebarSectionHeader, useCollapsedSection } from "../sidebar/SidebarSection";
import { AppAvatar } from "../library/AppAvatar";
import { Footer } from "./Footer";
import { shortcut } from "../../lib/platform";
import type { View } from "../../lib/view";

interface SidebarProps {
  view: View;
  onNavigate: (view: View) => void;
  onOpenSettings: () => void;
}

export const Sidebar = memo(function Sidebar({ view, onNavigate, onOpenSettings }: SidebarProps) {
  const { apps } = useApps();
  const { t } = useI18n();
  const openAppMenu = useAppMenu();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [generalCollapsed, toggleGeneral] = useCollapsedSection("general");
  const [appsCollapsed, toggleApps] = useCollapsedSection("apps");

  const needle = query.trim().toLowerCase();
  const visibleApps = useMemo(
    () =>
      needle
        ? apps.filter((app) => app.name.toLowerCase().includes(needle) || app.bundleId.toLowerCase().includes(needle))
        : apps,
    [apps, needle],
  );

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    setQuery("");
  }, []);

  const toggleSearch = useCallback(() => {
    if (searchOpen) closeSearch();
    else setSearchOpen(true);
  }, [searchOpen, closeSearch]);

  useEffect(() => {
    if (searchOpen) requestAnimationFrame(() => searchInputRef.current?.focus());
  }, [searchOpen]);

  const handleSearchKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      if (query) setQuery("");
      else closeSearch();
    },
    [query, closeSearch],
  );

  return (
    <div className="relative w-full h-full bg-bg-secondary border-r border-border flex flex-col select-none">
      {/* Drag region */}
      <div className="h-11 shrink-0" data-tauri-drag-region></div>
      <div className="flex items-center justify-between pl-4 pr-3 pb-2 border-b border-border shrink-0">
        <div className="flex items-center gap-1">
          <div className="font-medium text-base">{t("layout.sidebar.apps")}</div>
          <div className="text-text-muted font-medium text-2xs min-w-4.75 h-4.75 flex items-center justify-center px-1 bg-bg-muted rounded-sm mt-0.5 pt-px">
            {apps.length}
          </div>
        </div>
        <div className="flex items-center gap-px">
          <IconButton onClick={toggleSearch} title={t("layout.sidebar.searchApps")}>
            {searchOpen ? (
              <SearchOffIcon className="w-4.25 h-4.25 stroke-[1.5]" />
            ) : (
              <SearchIcon className="w-4.25 h-4.25 stroke-[1.5]" />
            )}
          </IconButton>
          <IconButton onClick={() => onNavigate({ kind: "install" })} title={t("layout.sidebar.installIpaTitle", { shortcut: shortcut("O") })}>
            <PlusIcon className="w-5.25 h-5.25 stroke-[1.4]" />
          </IconButton>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pb-14">
        {searchOpen && (
          <div className="sticky top-0 z-10 px-2 pt-2 bg-bg-secondary">
            <div className="relative">
              <Input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder={t("layout.sidebar.searchPlaceholder")}
                className="h-9 pr-8 text-sm"
              />
              {query && (
                <button
                  onClick={() => setQuery("")}
                  tabIndex={-1}
                  aria-label={t("layout.sidebar.clearSearch")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-text-muted hover:text-text"
                >
                  <XIcon className="w-4.5 h-4.5 stroke-[1.5]" />
                </button>
              )}
            </div>
          </div>
        )}

        {!needle && (
          <section aria-label={t("layout.sidebar.general")} className="pb-1">
            <SidebarSectionHeader collapsed={generalCollapsed} onToggle={toggleGeneral}>
              {t("layout.sidebar.general")}
            </SidebarSectionHeader>
            {!generalCollapsed && (
              <div className="flex flex-col gap-0.5 px-1.5">
                <SidebarRow
                  icon={<LayoutGridIcon className="w-4 h-4 stroke-[1.6] text-(--avatar-0) shrink-0" />}
                  label={t("layout.sidebar.library")}
                  isSelected={view.kind === "library"}
                  onClick={() => onNavigate({ kind: "library" })}
                />
                <SidebarRow
                  icon={<DownloadIcon className="w-4 h-4 stroke-[1.6] text-(--avatar-2) shrink-0" />}
                  label={t("layout.sidebar.installIpa")}
                  isSelected={view.kind === "install"}
                  onClick={() => onNavigate({ kind: "install" })}
                />
                <SidebarRow
                  icon={<GlobeIcon className="w-4 h-4 stroke-[1.6] text-(--avatar-4) shrink-0" />}
                  label={t("sources.title")}
                  isSelected={view.kind === "sources"}
                  onClick={() => onNavigate({ kind: "sources" })}
                />
              </div>
            )}
          </section>
        )}

        <section aria-label={t("layout.sidebar.installedAria")} className="pb-1">
          <SidebarSectionHeader collapsed={appsCollapsed && !needle} onToggle={needle ? undefined : toggleApps}>
            {needle ? t("layout.sidebar.results", { count: visibleApps.length }) : t("layout.sidebar.installed")}
          </SidebarSectionHeader>
          {(!appsCollapsed || needle) && (
            <div className="flex flex-col gap-0.5 px-1.5">
              {visibleApps.map((app) => (
                <SidebarRow
                  key={app.path}
                  icon={<AppAvatar name={app.name} bundleId={app.bundleId} path={app.path} version={app.version} size="sm" />}
                  label={app.name}
                  isSelected={view.kind === "app" && view.path === app.path}
                  onClick={() => onNavigate({ kind: "app", path: app.path })}
                  onContextMenu={(event) => openAppMenu(event, app)}
                />
              ))}
              {visibleApps.length === 0 && (
                <p className="px-2 py-1.5 text-xs text-text-muted">
                  {needle ? t("layout.sidebar.noMatch") : t("layout.sidebar.nothingInstalled")}
                </p>
              )}
            </div>
          )}
        </section>
      </div>

      <Footer onOpenSettings={onOpenSettings} />
    </div>
  );
});
