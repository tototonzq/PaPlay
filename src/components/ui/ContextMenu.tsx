import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "../../lib/utils";

export type ContextMenuEntry =
  | { kind: "item"; label: string; icon?: ReactNode; danger?: boolean; onSelect: () => void }
  | { kind: "separator" };

interface ContextMenuProps {
  /** Where the pointer was (viewport coordinates); the menu moves to stay fully on screen. */
  x: number;
  y: number;
  entries: ContextMenuEntry[];
  onClose: () => void;
}

const EDGE_GAP = 8;

/** A right-click menu drawn in the app's own style, replacing the webview's native one. */
export function ContextMenu({ x, y, entries, onClose }: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);

  // Measured before paint, so the menu never shows at an unclamped spot first
  useLayoutEffect(() => {
    const menu = ref.current;
    if (!menu) return;
    const { width, height } = menu.getBoundingClientRect();
    setPosition({
      left: Math.max(EDGE_GAP, Math.min(x, window.innerWidth - width - EDGE_GAP)),
      top: Math.max(EDGE_GAP, Math.min(y, window.innerHeight - height - EDGE_GAP)),
    });
    menu.focus({ preventScroll: true });
  }, [x, y]);

  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) onClose();
    };
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("pointerdown", closeOutside, true);
    window.addEventListener("keydown", closeOnEscape);
    window.addEventListener("blur", onClose);
    window.addEventListener("resize", onClose);
    window.addEventListener("wheel", onClose, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", closeOutside, true);
      window.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("blur", onClose);
      window.removeEventListener("resize", onClose);
      window.removeEventListener("wheel", onClose);
    };
  }, [onClose]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(ref.current?.querySelectorAll<HTMLButtonElement>("[role='menuitem']") ?? []);
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    let next: number | null = null;
    if (event.key === "ArrowDown") next = (current + 1) % items.length;
    else if (event.key === "ArrowUp") next = current <= 0 ? items.length - 1 : current - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = items.length - 1;
    else if (event.key === "Tab") onClose();
    if (next !== null) {
      event.preventDefault();
      items[next]?.focus();
    }
  };

  return createPortal(
    <div
      ref={ref}
      role="menu"
      tabIndex={-1}
      onKeyDown={handleKeyDown}
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      style={{ left: position?.left ?? x, top: position?.top ?? y, visibility: position ? "visible" : "hidden" }}
      className="fixed z-[1000] min-w-44 p-1 rounded-lg border border-border bg-bg shadow-lg outline-none select-none animate-fade-in"
    >
      {entries.map((entry, index) =>
        entry.kind === "separator" ? (
          <div key={index} role="separator" className="my-1 mx-1 h-px bg-border" />
        ) : (
          <button
            key={index}
            type="button"
            role="menuitem"
            onClick={() => {
              onClose();
              entry.onSelect();
            }}
            onMouseMove={(event) => event.currentTarget.focus({ preventScroll: true })}
            className={cn(
              "flex w-full items-center gap-2 px-2 py-1.5 rounded-md text-sm text-left outline-none cursor-default",
              entry.danger ? "text-red-500 focus:bg-red-500/10" : "text-text focus:bg-bg-muted",
            )}
          >
            {entry.icon}
            {entry.label}
          </button>
        ),
      )}
    </div>,
    document.body,
  );
}
