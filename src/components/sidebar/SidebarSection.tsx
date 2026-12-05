import { memo, useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { cn } from "../../lib/utils";
import { ChevronDownIcon } from "../icons";

const COLLAPSED_SECTIONS_KEY = "paplay:collapsedSidebarSections";

export type SidebarSectionId = "general" | "apps";

function loadCollapsedSections(): SidebarSectionId[] {
  try {
    const saved = localStorage.getItem(COLLAPSED_SECTIONS_KEY);
    const parsed: unknown = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? (parsed as SidebarSectionId[]) : [];
  } catch {
    return [];
  }
}

/** Collapsed state of a sidebar section, remembered across launches. */
export function useCollapsedSection(id: SidebarSectionId) {
  const [collapsed, setCollapsed] = useState(() => loadCollapsedSections().includes(id));

  const toggle = useCallback(() => {
    setCollapsed((current) => {
      const next = !current;
      const others = loadCollapsedSections().filter((section) => section !== id);
      try {
        localStorage.setItem(COLLAPSED_SECTIONS_KEY, JSON.stringify(next ? [...others, id] : others));
      } catch {
        // Ignore localStorage errors
      }
      return next;
    });
  }, [id]);

  return [collapsed, toggle] as const;
}

interface SidebarSectionHeaderProps {
  children: ReactNode;
  collapsed?: boolean;
  onToggle?: () => void;
}

export function SidebarSectionHeader({ children, collapsed = false, onToggle }: SidebarSectionHeaderProps) {
  if (!onToggle) {
    return <h2 className="px-3.5 pt-3 pb-1 text-xs font-medium text-text-muted/70 select-none">{children}</h2>;
  }
  return (
    <h2 className="px-1.5 pt-2 select-none">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={!collapsed}
        className="group flex w-full items-center gap-1 rounded-md px-2 pt-1 pb-1 text-xs font-medium text-text-muted/70 hover:text-text-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        {children}
        <ChevronDownIcon
          className={cn(
            "h-3 w-3 shrink-0 stroke-[2] transition-[transform,opacity]",
            collapsed ? "-rotate-90 opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
          )}
        />
      </button>
    </h2>
  );
}

interface SidebarRowProps {
  icon: ReactNode;
  label: string;
  meta?: string;
  isSelected?: boolean;
  onClick?: () => void;
  onContextMenu?: (event: MouseEvent<HTMLDivElement>) => void;
}

export const SidebarRow = memo(function SidebarRow({ icon, label, meta, isSelected = false, onClick, onContextMenu }: SidebarRowProps) {
  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isSelected) rowRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [isSelected]);

  return (
    <div
      ref={rowRef}
      role="button"
      tabIndex={-1}
      onClick={onClick}
      onContextMenu={onContextMenu}
      className={cn(
        "flex items-center gap-1.5 py-1.5 pl-2 pr-2 rounded-md select-none",
        onClick ? "cursor-pointer" : "cursor-default",
        isSelected ? "bg-bg-muted" : "hover:bg-bg-muted",
      )}
    >
      {icon}
      <span className="text-sm truncate text-text flex-1">{label}</span>
      {meta && <span className="text-2xs text-text-muted shrink-0">{meta}</span>}
    </div>
  );
});
