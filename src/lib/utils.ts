import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** A long path with its middle cut out, so the folder and file name both stay visible. */
export function shortenPath(path: string, max = 56): string {
  if (path.length <= max) return path;
  const home = path.replace(/^\/Users\/[^/]+/, "~");
  if (home.length <= max) return home;
  return `${home.slice(0, 20)}…${home.slice(-(max - 21))}`;
}

/** The file or folder name at the end of a path. */
export function baseName(path: string): string {
  return path.split("/").filter(Boolean).pop() ?? path;
}
