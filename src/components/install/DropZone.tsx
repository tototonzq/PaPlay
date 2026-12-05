import { Button } from "../ui";
import { PackageIcon, SpinnerIcon } from "../icons";
import { baseName, cn } from "../../lib/utils";

/** Where an IPA is dropped or chosen; shows a spinner while it's being read. */
export function DropZone({
  isDragging,
  inspecting,
  onChoose,
}: {
  isDragging: boolean;
  inspecting: string | null;
  onChoose: () => void;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center text-center gap-3 py-16 px-6 rounded-[10px] border-2 border-dashed transition-colors",
        isDragging ? "border-accent bg-bg-muted" : "border-border",
      )}
    >
      <div className="p-3 rounded-xl bg-bg-muted text-text-muted">
        {inspecting ? (
          <SpinnerIcon className="w-6 h-6 animate-spin" />
        ) : (
          <PackageIcon className="w-6 h-6 stroke-[1.5]" />
        )}
      </div>
      {inspecting ? (
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-medium text-text">Reading {baseName(inspecting)}…</h2>
          <p className="text-sm text-text-muted">Checking the app's architecture and encryption.</p>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-medium text-text">
              {isDragging ? "Drop to read this IPA" : "Drop an .ipa file here"}
            </h2>
            <p className="text-sm text-text-muted max-w-md">
              It must be decrypted: App Store downloads are FairPlay-encrypted and won't launch.
            </p>
          </div>
          <Button variant="outline" onClick={onChoose}>
            Choose file…
          </Button>
        </>
      )}
    </div>
  );
}
