---
id: learning-2026-013-f0dc
type: learning
title: "UI language (English/Thai) lives in src/i18n: English files define the keys and tsc forces th to match; the choice is kept in localStorage paplay:locale"
status: approved
tags: [paplay, i18n, frontend]
keys: [ภาษา ไทย อังกฤษ, add translation, i18n key missing, change language]
files: ["src/i18n/th/index.ts:9"]
verified: ["code:src/i18n/th/index.ts:9", "test:npx tsx i18ncheck.ts (172 keys en/th, placeholders equal)", "test:npx tsc --noEmit"]
verifiedAt: 2026-12-05
author: txnq
costTokens: 85489
costMinutes: 14
commit: 69ee78eeaf05
created: 2026-12-05
updated: 2026-12-05
---
## Decided
- I18nProvider (src/i18n/index.tsx) wraps the app in App.tsx; components call `const { t } = useI18n()` and `t("area.key", { name })` (`{name}` placeholders). The Language buttons are in Settings > General.
- English dictionaries (src/i18n/en/<area>.ts, merged in en/index.ts) are the source of truth; th/index.ts is typed `Record<MessageKey,string>`, so a missing or extra Thai key fails `tsc`. Placeholders were also compared between en and th with a one-off tsx script (172 keys, all equal).
- The language is saved in localStorage `paplay:locale`; without it the OS language decides (th* -> Thai, otherwise English). `document.documentElement.lang` follows it.
- Counts use separate `.one` / `.other` keys. Validation helpers return codes (windowSize.ts validateSize) and the component maps them to `t(...)`.
## Watch out
- Text from the Rust backend (install `==>` steps that are not mapped, error messages after the colon, CLI output) stays English.
- A toast or dialog error already on screen keeps its language until it is shown again.
- "Library" = คลังแอป; "ไลบรารี" is only used for code libraries (dylib).
