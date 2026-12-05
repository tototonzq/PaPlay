import common from "./common";
import layout from "./layout";
import library from "./library";
import install from "./install";
import settings from "./settings";

/** English is the source of truth: every other language must define exactly these keys. */
export const en = { ...common, ...layout, ...library, ...install, ...settings };
export type MessageKey = keyof typeof en;
