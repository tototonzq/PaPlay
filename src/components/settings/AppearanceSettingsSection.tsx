import { useTheme, type ThemeMode } from "../../context/ThemeContext";
import { MonitorIcon, MoonIcon, SunIcon } from "../icons";
import { cn } from "../../lib/utils";

const options: { id: ThemeMode; label: string; icon: typeof SunIcon }[] = [
  { id: "system", label: "System", icon: MonitorIcon },
  { id: "light", label: "Light", icon: SunIcon },
  { id: "dark", label: "Dark", icon: MoonIcon },
];

export function AppearanceSettingsSection() {
  const { theme, setTheme } = useTheme();

  return (
    <section className="pb-2">
      <h2 className="text-xl font-medium mb-0.5">Theme</h2>
      <p className="text-sm text-text-muted mb-4">System follows your Mac's light or dark appearance.</p>
      <div className="grid grid-cols-3 gap-2.5 max-w-md">
        {options.map(({ id, label, icon: Icon }) => (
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
            <span className="text-sm font-medium">{label}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
