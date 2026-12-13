import { Fragment, useEffect, useState } from "react";
import { TerminalIcon } from "../icons";
import { useI18n, type MessageKey } from "../../i18n";
import { getAppVersion } from "../../services/settings";

const COMMANDS: [string, MessageKey][] = [
  ["paplay install app.ipa", "settings.about.cli.install"],
  ["paplay list", "settings.about.cli.list"],
  ['paplay run "Name"', "settings.about.cli.run"],
  ["paplay check app.ipa", "settings.about.cli.check"],
];

export function AboutSettingsSection() {
  const { t } = useI18n();
  const [version, setVersion] = useState("");

  useEffect(() => {
    getAppVersion()
      .then(setVersion)
      .catch(() => setVersion(""));
  }, []);

  // The sentence has a {command} slot that is rendered as inline code
  const commandIntro = t("settings.about.cli.description").split("{command}");

  return (
    <>
      <section className="min-w-0 rounded-xl border border-border bg-bg-secondary p-4 sm:p-5">
        <h2 className="mb-1 text-base font-semibold">PaPlay {version && <span className="text-text-muted">{version}</span>}</h2>
        <p className="text-sm text-text-muted">{t("settings.about.description")}</p>
      </section>
      <section className="min-w-0 rounded-xl border border-border bg-bg-secondary p-4 sm:p-5">
        <h2 className="mb-1 text-base font-semibold">{t("settings.about.cli.title")}</h2>
        <p className="text-sm text-text-muted mb-4">
          {commandIntro.map((part, index) =>
            index === 0 ? (
              part
            ) : (
              <Fragment key={index}>
                <code className="font-mono">paplay</code>
                {part}
              </Fragment>
            ),
          )}
        </p>
        <div className="rounded-[10px] border border-border divide-y divide-border">
          {COMMANDS.map(([command, descriptionKey]) => (
            <div key={command} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1 px-3.5 py-2.5 lg:grid-cols-[auto_minmax(0,1fr)_auto]">
              <TerminalIcon className="w-4 h-4 stroke-[1.6] text-text-muted shrink-0" />
              <code className="break-words select-text font-mono text-sm text-text">{command}</code>
              <span className="col-start-2 text-xs text-text-muted lg:col-start-auto">{t(descriptionKey)}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
