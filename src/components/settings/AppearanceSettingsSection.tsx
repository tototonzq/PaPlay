import { useTheme, type ThemeMode } from "../../context/ThemeContext";
import { MonitorIcon, MoonIcon, SunIcon } from "../icons";
import { useI18n, type MessageKey } from "../../i18n";
import { cn } from "../../lib/utils";

const options: { id: ThemeMode; labelKey: MessageKey; icon: typeof SunIcon }[] = [
  { id: "system", labelKey: "settings.appearance.system", icon: MonitorIcon },
  { id: "light", labelKey: "settings.appearance.light", icon: SunIcon },
  { id: "dark", labelKey: "settings.appearance.dark", icon: MoonIcon },
];

export function AppearanceSettingsSection() {
  const { theme, setTheme } = useTheme();
  const { t } = useI18n();

  return (
    <section className="min-w-0 rounded-xl border border-border bg-bg-secondary p-4 sm:p-5">
      <h2 className="mb-1 text-base font-semibold">{t("settings.appearance.title")}</h2>
      <p className="text-sm text-text-muted mb-4">{t("settings.appearance.description")}</p>
      <div className="grid grid-cols-3 gap-2.5 max-w-md">
        {options.map(({ id, labelKey, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTheme(id)}
            aria-pressed={theme === id}
            className={cn(
              "flex flex-col items-center gap-2 py-4 rounded-[10px] border cursor-pointer transition-colors",
              "focus:outline-none focus-visible:ring-2 focus-visible:ring-accent",
              theme === id ? "border-accent bg-bg-muted text-text" : "border-border text-text-muted hover:bg-bg-muted",
            )}
          >
            <Icon className="w-5 h-5 stroke-[1.5]" />
            <span className="text-sm font-medium">{t(labelKey)}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
