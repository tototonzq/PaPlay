import { memo, useEffect, useState } from "react";
import { cn } from "../../lib/utils";
import { getAppIcon } from "../../services/apps";

const COLORS = 8;

function colorIndex(seed: string): number {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return Math.abs(hash) % COLORS;
}

function useAppIcon(path: string | undefined, version: string | undefined): string | null {
  const key = path ? `${path}\n${version ?? ""}` : null;
  const [icon, setIcon] = useState<{ key: string; url: string | null } | null>(null);

  useEffect(() => {
    if (!key || !path) return;
    let active = true;
    getAppIcon(path).then(
      (url) => active && setIcon({ key, url }),
      () => active && setIcon({ key, url: null }),
    );
    return () => {
      active = false;
    };
  }, [key, path]);

  return icon?.key === key ? icon.url : null;
}

interface AppAvatarProps {
  name: string;
  bundleId: string;
  /** Path of the installed `.app`; when given, its real icon replaces the letter once loaded. */
  path?: string;
  /** Part of the icon cache key, so a reinstalled version shows its new icon. */
  version?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizes = {
  sm: "w-4.5 h-4.5 rounded-[5px] text-[10px]",
  md: "w-10 h-10 rounded-[10px] text-lg",
  lg: "w-16 h-16 rounded-2xl text-3xl",
};

/** The app's icon, or its first letter on a color picked from its bundle ID until (or if no) icon loads. */
export const AppAvatar = memo(function AppAvatar({ name, bundleId, path, version, size = "md", className }: AppAvatarProps) {
  const icon = useAppIcon(path, version);
  const [failed, setFailed] = useState<string | null>(null);

  if (icon && failed !== icon) {
    return (
      <img
        src={icon}
        alt=""
        aria-hidden
        draggable={false}
        onError={() => setFailed(icon)}
        className={cn("shrink-0 object-cover select-none", sizes[size], className)}
      />
    );
  }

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
