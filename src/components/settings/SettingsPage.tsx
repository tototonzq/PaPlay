import { useEffect, useRef, useState } from "react";
import { ArrowLeftIcon, FolderIcon, InfoIcon, SettingsIcon, SwatchIcon } from "../icons";
import { Button, IconButton } from "../ui";
import { GeneralSettingsSection } from "./GeneralSettingsSection";
import { AppearanceSettingsSection } from "./AppearanceSettingsSection";
import { AboutSettingsSection } from "./AboutSettingsSection";
import { useI18n, type MessageKey } from "../../i18n";
import { mod, shortcut } from "../../lib/platform";

interface SettingsPageProps {
  onBack: () => void;
}

type SettingsTab = "general" | "appearance" | "about";

const tabs: { id: SettingsTab; labelKey: MessageKey; icon: typeof FolderIcon; shortcut: string }[] = [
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
      if (!e.metaKey && !e.ctrlKey) return;
      const tab = tabs.find((candidate) => candidate.shortcut === e.key);
      if (!tab) return;
      e.preventDefault();
      setActiveTab(tab.id);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div className="h-full flex bg-bg w-full">
      {/* Sidebar - matches the main sidebar */}
      <div className="w-64 h-full bg-bg-secondary border-r border-border flex flex-col select-none">
        <div className="h-11 shrink-0" data-tauri-drag-region></div>
        <div className="flex items-center justify-between px-3 pb-2 border-b border-border shrink-0">
          <div className="flex items-center gap-1">
            <IconButton onClick={onBack} title={`${t("common.back")} (${shortcut(",")})`}>
              <ArrowLeftIcon className="w-4.5 h-4.5 stroke-[1.5]" />
            </IconButton>
            <div className="font-medium text-base">{t("common.settings")}</div>
          </div>
        </div>
        <nav className="flex-1 p-2 flex flex-col gap-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <Button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                variant={isActive ? "secondary" : "ghost"}
                size="sm"
                className="justify-between gap-2.5 h-10 pr-3.5"
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-4.5 h-4.5 stroke-[1.5]" />
                  {t(tab.labelKey)}
                </div>
                <div className="text-xs text-text-muted">
                  <span className="mr-0.5">{mod}</span>
                  {tab.shortcut}
                </div>
              </Button>
            );
          })}
        </nav>
      </div>

      {/* Main content area */}
      <div className="flex-1 flex flex-col bg-bg overflow-hidden">
        <div className="h-11 shrink-0" data-tauri-drag-region></div>
        <div ref={scrollContainerRef} className="flex-1 overflow-auto scrollbar-gutter-stable">
          <div className="w-full max-w-3xl mx-auto px-6 pb-6 flex flex-col gap-6 animate-fade-in" key={activeTab}>
            {activeTab === "general" && <GeneralSettingsSection />}
            {activeTab === "appearance" && <AppearanceSettingsSection />}
            {activeTab === "about" && <AboutSettingsSection />}
          </div>
        </div>
      </div>
    </div>
  );
}
