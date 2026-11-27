import type { ReactNode } from "react";

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {children}
    </div>
  );
}

export function Notice({ tone = "info", title, children }: { tone?: "info" | "warning" | "error"; title?: string; children: ReactNode }) {
  const tones = {
    info: "border-line bg-subtle text-ink-2",
    warning: "border-warn/30 bg-warn/5 text-ink",
    error: "border-bad/30 bg-bad/5 text-ink",
  };
  return (
    <div role={tone === "error" ? "alert" : "note"} className={`rounded-lg border px-4 py-3 text-sm ${tones[tone]}`}>
      {title && <p className="mb-1 font-medium text-ink">{title}</p>}
      <div className="leading-relaxed">{children}</div>
    </div>
  );
}

export const buttonCls = {
  primary: "inline-flex items-center justify-center rounded-md bg-ink px-3.5 py-2 text-sm font-medium text-surface transition-opacity hover:opacity-90 disabled:opacity-40",
  secondary: "inline-flex items-center justify-center rounded-md border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-hover",
  danger: "inline-flex items-center justify-center rounded-md border border-bad/40 bg-surface px-3.5 py-2 text-sm font-medium text-bad transition-colors hover:bg-bad/5",
  ghost: "inline-flex items-center justify-center rounded px-2 py-1 text-xs text-muted hover:bg-hover hover:text-ink",
};

export const inputCls =
  "w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 aria-[invalid=true]:border-bad";

/** Grade colour: functional, never the only signal (the number is always shown). */
export function gradeTone(v: number | null) {
  if (v === null) return "text-muted";
  if (v < 10) return "text-bad";
  return "text-ink";
}
