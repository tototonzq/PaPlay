import type { ReactNode } from "react";
import { cn } from "../../lib/utils";
import { Switch } from "./Switch";

interface SwitchRowProps {
  title: string;
  description: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

/** A labeled on/off setting: the whole row toggles the switch. */
export function SwitchRow({ title, description, checked, onChange, disabled, className }: SwitchRowProps) {
  return (
    <label
      className={cn(
        "flex items-center justify-between gap-6 px-3.5 py-3",
        disabled ? "cursor-default opacity-60" : "cursor-pointer",
        className,
      )}
    >
      <div className="flex flex-col gap-0.5 min-w-0">
        <span className="text-sm font-medium text-text">{title}</span>
        <span className="text-xs text-text-muted">{description}</span>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} disabled={disabled} aria-label={title} />
    </label>
  );
}
