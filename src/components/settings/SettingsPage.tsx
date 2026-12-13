import { useEffect, useRef, useState } from "react";
import { ArrowLeftIcon, InfoIcon, SettingsIcon, SwatchIcon } from "../icons";
import { Button, IconButton } from "../ui";
import { GeneralSettingsSection } from "./GeneralSettingsSection";
import { AppearanceSettingsSection } from "./AppearanceSettingsSection";
import { AboutSettingsSection } from "./AboutSettingsSection";
import { useI18n, type MessageKey } from "../../i18n";
import { isMac, shortcut } from "../../lib/platform";
import { cn } from "../../lib/utils";

interface SettingsPageProps {
  onBack: () => void;
}

type SettingsTab = "general" | "appearance" | "about";

const tabs: { id: SettingsTab; labelKey: MessageKey; icon: typeof SettingsIcon; shortcut: string }[] = [
  { id: "general", labelKey: "settings.tab.general", icon: SettingsIcon, shortcut: "1" },
  { id: "appearance", labelKey: "settings.tab.appearance", icon: SwatchIcon, shortcut: "2" },
  { id: "about", labelKey: "settings.tab.about", icon: InfoIcon, shortcut: "3" },
];

export function SettingsPage({ onBack }: SettingsPageProps) {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollContainerRef.current) scrollContainerRef.current.scrollTop = 0;
  }, [activeTab]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || !(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey) return;
      const tab = tabs.find((candidate) => candidate.shortcut === e.key);
      if (!tab) return;
      e.preventDefault();
      setActiveTab(tab.id);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const currentTab = tabs.find((tab) => tab.id === activeTab) ?? tabs[0];
  const CurrentIcon = currentTab.icon;

  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-bg min-[880px]:flex-row">
      <aside className="flex shrink-0 select-none flex-col border-b border-border bg-bg-secondary min-[880px]:w-64 min-[880px]:border-r min-[880px]:border-b-0">
        <div className="h-11 shrink-0" data-tauri-drag-region />
        <div className="flex items-center gap-2 px-3 pb-2">
          <IconButton
            onClick={onBack}
            aria-label={t("common.back")}
            title={`${t("common.back")} (${shortcut(",")})`}
          >
            <ArrowLeftIcon className="h-4.5 w-4.5 stroke-[1.5]" aria-hidden="true" />
          </IconButton>
          <span className="text-base font-semibold">{t("common.settings")}</span>
        </div>
        <nav aria-label={t("common.settings")} className="flex flex-wrap gap-1.5 px-3 pb-3 min-[880px]:flex-nowrap min-[880px]:flex-col">
          {tabs.map(({ id, icon: Icon, labelKey, shortcut: key }) => {
            const isActive = activeTab === id;
            return (
              <Button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={isActive ? "page" : undefined}
                aria-keyshortcuts={`${isMac ? "Meta" : "Control"}+${key}`}
                variant={isActive ? "secondary" : "ghost"}
                size="sm"
                className={cn(
                  "h-10 gap-2 border px-2.5 min-[880px]:w-full",
                  isActive ? "border-accent/35" : "border-transparent",
                )}
              >
                <Icon
                  className={cn("h-4.5 w-4.5 shrink-0 stroke-[1.5]", isActive && "text-accent")}
                  aria-hidden="true"
                />
                <span className="min-[880px]:flex-1 min-[880px]:text-left">{t(labelKey)}</span>
                <kbd aria-hidden="true" className="rounded border border-border px-1 font-sans text-xs text-text-muted">
                  {shortcut(key)}
                </kbd>
              </Button>
            );
          })}
        </nav>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="hidden h-11 shrink-0 min-[880px]:block" data-tauri-drag-region />
        <div ref={scrollContainerRef} className="min-h-0 flex-1 overflow-auto scrollbar-gutter-stable">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-5 sm:px-6 min-[880px]:pt-2">
            <header className="flex items-center gap-3 pb-2">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-bg-muted text-accent">
                <CurrentIcon className="h-5 w-5 stroke-[1.5]" aria-hidden="true" />
              </div>
              <h1 className="text-2xl font-semibold">{t(currentTab.labelKey)}</h1>
            </header>
            {activeTab === "general" && <GeneralSettingsSection />}
            {activeTab === "appearance" && <AppearanceSettingsSection />}
            {activeTab === "about" && <AboutSettingsSection />}
          </div>
        </div>
      </div>
    </div>
  );
}
