import type { MessageKey } from "../en";
import common from "./common";
import layout from "./layout";
import library from "./library";
import install from "./install";
import settings from "./settings";

/** Typed against the English keys, so a missing or extra key fails `tsc`. */
export const th: Record<MessageKey, string> = { ...common, ...layout, ...library, ...install, ...settings };
