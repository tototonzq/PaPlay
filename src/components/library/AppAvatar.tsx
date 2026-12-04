import { memo } from "react";
import { cn } from "../../lib/utils";

const COLORS = 8;

function colorIndex(seed: string): number {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return Math.abs(hash) % COLORS;
}

interface AppAvatarProps {
  name: string;
  bundleId: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizes = {
  sm: "w-4.5 h-4.5 rounded-[5px] text-[10px]",
  md: "w-10 h-10 rounded-[10px] text-lg",
  lg: "w-16 h-16 rounded-2xl text-3xl",
};

/** The app's first letter on a color picked from its bundle ID, standing in for its icon. */
export const AppAvatar = memo(function AppAvatar({ name, bundleId, size = "md", className }: AppAvatarProps) {
  const letter = (name.trim()[0] ?? "?").toUpperCase();
  return (
    <div
      aria-hidden
      className={cn(
        "shrink-0 flex items-center justify-center font-semibold text-white select-none",
        sizes[size],
        className,
      )}
      style={{ backgroundColor: `var(--avatar-${colorIndex(bundleId || name)})` }}
    >
      {letter}
    </div>
  );
});
