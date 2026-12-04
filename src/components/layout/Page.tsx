import type { ReactNode } from "react";

/** The main area's frame: a title-bar drag strip, then centered content that scrolls. */
export function Page({ children }: { children: ReactNode }) {
  return (
    <div className="flex-1 min-w-0 flex flex-col bg-bg overflow-hidden">
      <div className="h-11 shrink-0" data-tauri-drag-region></div>
      <div className="flex-1 overflow-auto scrollbar-gutter-stable">
        <div className="w-full max-w-3xl mx-auto px-6 pb-10 animate-fade-in">{children}</div>
      </div>
    </div>
  );
}

interface PageTitleProps {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}

export function PageTitle({ title, description, actions }: PageTitleProps) {
  return (
    <div className="flex items-start justify-between gap-6 pb-5">
      <div className="flex flex-col gap-0.75 min-w-0">
        <h1 className="text-2xl font-medium text-text">{title}</h1>
        {description && <p className="text-sm text-text-muted">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-1 shrink-0">{actions}</div>}
    </div>
  );
}

interface SectionProps {
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
}

/** A settings-style section: a heading, a muted line under it, then its content. */
export function Section({ title, description, children }: SectionProps) {
  return (
    <section className="pb-6">
      <h2 className="text-xl font-medium mb-0.5">{title}</h2>
      {description ? <p className="text-sm text-text-muted mb-4">{description}</p> : <div className="mb-3" />}
      {children}
    </section>
  );
}
