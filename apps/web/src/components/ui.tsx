"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

/*
 * EpiGrades design system: shared building blocks.
 * Sizes: controls are 44 px tall below `md` (touch) and 36 px above (pointer).
 * Surfaces: grey canvas, white grouped sections (no border, 1 px shadow ring), inset separators.
 */

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-3 md:mb-8">
      <div className="min-w-0">
        <h1 className="text-[28px] font-semibold leading-tight tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-[15px] text-muted">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

/** Grouped section: white surface on the grey canvas. */
export function Card({ children, className = "", ...rest }: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLElement>) {
  return (
    <section {...rest} className={`rounded-xl bg-surface shadow-card ${className}`}>
      {children}
    </section>
  );
}

/** Small uppercase-free group heading above a card, like a grouped list header. */
export function GroupLabel({ id, children, action }: { id?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 flex items-baseline justify-between gap-3 px-1">
      <h2 id={id} className="text-[13px] font-medium text-muted">{children}</h2>
      {action}
    </div>
  );
}

export function Notice({ tone = "info", title, children }: { tone?: "info" | "warning" | "error" | "success"; title?: string; children: ReactNode }) {
  const tones = {
    info: "bg-surface shadow-card text-ink-2",
    success: "bg-good/8 text-ink ring-1 ring-inset ring-good/20",
    warning: "bg-warn/8 text-ink ring-1 ring-inset ring-warn/25",
    error: "bg-bad/8 text-ink ring-1 ring-inset ring-bad/25",
  };
  const dot = { info: "bg-faint", success: "bg-good", warning: "bg-warn", error: "bg-bad" };
  return (
    <div role={tone === "error" ? "alert" : tone === "success" ? "status" : "note"} className={`flex gap-3 rounded-xl px-4 py-3 text-sm ${tones[tone]}`}>
      <span aria-hidden className={`mt-[7px] size-1.5 shrink-0 rounded-full ${dot[tone]}`} />
      <div className="min-w-0 flex-1 leading-relaxed">
        {title && <p className="mb-0.5 font-medium text-ink">{title}</p>}
        {children}
      </div>
    </div>
  );
}

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-[15px] font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-40 md:min-h-9 md:px-3.5 md:text-sm";

export const buttonCls = {
  primary: `${base} bg-ink text-surface hover:bg-ink-2`,
  accent: `${base} bg-accent text-accent-ink hover:opacity-90`,
  secondary: `${base} bg-surface text-ink shadow-card hover:bg-hover`,
  danger: `${base} bg-bad text-surface hover:opacity-90`,
  dangerQuiet: `${base} bg-surface text-bad shadow-card hover:bg-bad/8`,
  ghost:
    "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg px-2.5 text-sm text-muted transition-colors duration-150 hover:bg-hover hover:text-ink md:min-h-8 md:min-w-0 md:text-[13px]",
};

export const inputCls =
  "w-full min-h-11 rounded-lg border border-line bg-surface px-3 text-base text-ink placeholder:text-muted transition-colors duration-150 focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent/20 disabled:bg-subtle disabled:text-muted aria-[invalid=true]:border-bad md:min-h-9 md:text-sm";

export const labelCls = "mb-1.5 block text-[13px] font-medium text-ink-2";

/** Segmented control (single choice). Renders buttons with aria-pressed, or tabs. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  role = "group",
  size = "md",
}: {
  value: T | null;
  options: { value: T; label: ReactNode; lang?: string }[];
  onChange: (v: T) => void;
  label: string;
  role?: "group" | "tablist";
  size?: "sm" | "md";
}) {
  const h = size === "sm" ? "min-h-11 min-w-11 md:min-h-7 md:min-w-0 px-2.5 text-[13px]" : "min-h-11 md:min-h-8 px-3.5 text-sm";
  return (
    <div role={role} aria-label={label} className="inline-flex rounded-lg bg-hover p-0.5">
      {options.map((o) => {
        const on = o.value === value;
        const a11y = role === "tablist" ? { role: "tab", "aria-selected": on } : { "aria-pressed": on };
        return (
          <button
            key={o.value}
            type="button"
            lang={o.lang}
            {...a11y}
            onClick={() => onChange(o.value)}
            className={`inline-flex items-center justify-center rounded-md font-medium transition-colors duration-150 ${h} ${on ? "bg-surface text-ink shadow-card" : "text-muted hover:text-ink"}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Badge({ tone = "neutral", children }: { tone?: "neutral" | "good" | "warn" | "bad" | "accent"; children: ReactNode }) {
  const tones = {
    neutral: "bg-hover text-muted",
    good: "bg-good/10 text-good",
    warn: "bg-warn/10 text-warn",
    bad: "bg-bad/10 text-bad",
    accent: "bg-accent/10 text-accent",
  };
  return <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

/** Loading placeholder with the shape of the content it replaces. */
export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`skeleton ${className}`} />;
}

export function PageSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-4">
      <span className="sr-only">{label}</span>
      {[0, 1, 2].map((i) => (
        <div key={i} className="rounded-xl bg-surface p-4 shadow-card">
          <Skeleton className="mb-3 h-4 w-1/3" />
          <Skeleton className="mb-2 h-3 w-2/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}

/**
 * Confirmation dialog for uncommon destructive actions (native <dialog>: focus trap,
 * Escape to close). The default focused button is Cancel.
 */
export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel,
  destructive = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  body?: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => { e.preventDefault(); onCancel(); }}
      aria-labelledby={titleId}
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl bg-surface p-0 text-ink shadow-pop"
    >
      <div className="p-5">
        <h2 id={titleId} className="text-[17px] font-semibold">{title}</h2>
        {body && <div className="mt-1.5 text-sm leading-relaxed text-ink-2">{body}</div>}
      </div>
      <div className="flex flex-col-reverse gap-2 border-t border-line p-3 sm:flex-row sm:justify-end">
        <button type="button" autoFocus className={buttonCls.secondary} onClick={onCancel}>{cancelLabel}</button>
        <button type="button" className={destructive ? buttonCls.danger : buttonCls.primary} onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </dialog>
  );
}

/**
 * Signature element: where a UE average sits on 0–20, with the 10/20 validation mark.
 * Purely visual (aria-hidden): the number next to it carries the information.
 */
export function GradeBar({ value, mark = 10 }: { value: number | null; mark?: number }) {
  const pct = value === null ? 0 : Math.max(0, Math.min(100, (value / 20) * 100));
  return (
    <div aria-hidden className="relative h-1.5 w-full rounded-full bg-hover">
      {value !== null && <div className={`absolute inset-y-0 left-0 rounded-full ${value >= mark ? "bg-ink" : "bg-bad"}`} style={{ width: `${pct}%` }} />}
      <div className="absolute -top-1 -bottom-1 w-0.5 rounded-full bg-faint" style={{ left: `calc(${(mark / 20) * 100}% - 1px)` }} />
    </div>
  );
}

/** Grade colour: functional, never the only signal (the number is always shown). */
export function gradeTone(v: number | null) {
  if (v === null) return "text-muted";
  if (v < 10) return "text-bad";
  return "text-ink";
}

/**
 * Details window (native <dialog>: focus trap, Escape, focus returned on close).
 * A bottom sheet on phones, a centred window from `md`.
 */
export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  closeLabel,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  closeLabel: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      data-testid="details-sheet"
      aria-labelledby={titleId}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="m-0 mt-auto max-h-[88dvh] w-full max-w-none overflow-y-auto rounded-t-2xl bg-surface p-0 text-ink shadow-pop backdrop:bg-black/30 md:m-auto md:max-h-[85vh] md:w-[min(34rem,calc(100vw-2rem))] md:rounded-2xl"
    >
      <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-line bg-surface px-5 pb-3 pt-4">
        <div className="min-w-0">
          <h2 id={titleId} className="break-words text-[17px] font-semibold leading-snug">{title}</h2>
          {subtitle && <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p>}
        </div>
        <button type="button" className={buttonCls.ghost} onClick={onClose}>{closeLabel}</button>
      </div>
      {open && <div className="space-y-5 px-5 pb-6 pt-4 text-sm">{children}</div>}
    </dialog>
  );
}
