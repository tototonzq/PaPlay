import { useEffect, useState } from "react";
import { TerminalIcon } from "../icons";
import { getAppVersion } from "../../services/settings";

const COMMANDS: [string, string][] = [
  ["rustcover install app.ipa", "Convert and install an IPA"],
  ["rustcover list", "List installed apps"],
  ['rustcover run "Name"', "Launch an app"],
  ["rustcover check app.ipa", "Check an IPA before installing"],
];

export function AboutSettingsSection() {
  const [version, setVersion] = useState("");

  useEffect(() => {
    getAppVersion()
      .then(setVersion)
      .catch(() => setVersion(""));
  }, []);

  return (
    <>
      <section className="pb-2">
        <h2 className="text-xl font-medium mb-0.5">RustCover {version && <span className="text-text-muted">{version}</span>}</h2>
        <p className="text-sm text-text-muted">
          Runs iOS apps on Apple Silicon Macs: it converts each binary to Mac Catalyst, signs the app ad-hoc and installs
          it like a regular Mac app. Use it only with apps you own or have the right to run.
        </p>
      </section>
      <section className="pb-2">
        <h2 className="text-xl font-medium mb-0.5">Command line</h2>
        <p className="text-sm text-text-muted mb-4">
          The app's own binary is also the <code className="font-mono">rustcover</code> command: run it with arguments
          in Terminal.
        </p>
        <div className="rounded-[10px] border border-border divide-y divide-border">
          {COMMANDS.map(([command, description]) => (
            <div key={command} className="flex items-center gap-3 px-3.5 py-2.5">
              <TerminalIcon className="w-4 h-4 stroke-[1.6] text-text-muted shrink-0" />
              <code className="text-sm font-mono text-text flex-1 truncate select-text">{command}</code>
              <span className="text-xs text-text-muted shrink-0">{description}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
