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
      <section className="pb-2">
        <h2 className="text-xl font-medium mb-0.5">PaPlay {version && <span className="text-text-muted">{version}</span>}</h2>
        <p className="text-sm text-text-muted">{t("settings.about.description")}</p>
      </section>
      <section className="pb-2">
        <h2 className="text-xl font-medium mb-0.5">{t("settings.about.cli.title")}</h2>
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
            <div key={command} className="flex items-center gap-3 px-3.5 py-2.5">
              <TerminalIcon className="w-4 h-4 stroke-[1.6] text-text-muted shrink-0" />
              <code className="text-sm font-mono text-text flex-1 truncate select-text">{command}</code>
              <span className="text-xs text-text-muted shrink-0">{t(descriptionKey)}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
