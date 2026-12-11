/** What the main area shows. An app's `.app` path is its identity. */
export type View =
  | { kind: "library" }
  | { kind: "install" }
  | { kind: "sources" }
  | { kind: "app"; path: string }
  | { kind: "settings" };
