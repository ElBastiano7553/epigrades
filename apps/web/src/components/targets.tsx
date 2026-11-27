"use client";

import type { TargetAnalysis, TargetStatus, WatchItem } from "@epigrades/engine";
import { formatGrade, formatRequired } from "@/i18n/format";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";
import { subjectLabel } from "@/features/curriculum";

const TONE: Record<TargetStatus, string> = {
  secured: "border-good/30 bg-good/10 text-good",
  met_no_pending: "border-good/30 bg-good/10 text-good",
  keep: "border-accent/30 bg-accent/10 text-accent",
  needs: "border-warn/30 bg-warn/10 text-warn",
  impossible: "border-bad/30 bg-bad/10 text-bad",
  missed_no_pending: "border-bad/30 bg-bad/10 text-bad",
  no_data: "border-line bg-subtle text-muted",
};

export function StatusBadge({ status }: { status: TargetStatus }) {
  const { t } = useI18n();
  return (
    <span data-status={status} className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${TONE[status]}`}>
      {t(`targets.status.${status}` as MessageKey)}
    </span>
  );
}

/** One sentence explaining a goal status. `n` = remaining assessments (ECUE) or subjects with remaining assessments (UE). */
export function TargetDetail({ a, kind, n }: { a: TargetAnalysis; kind: "ue" | "subject"; n: number }) {
  const { t, locale } = useI18n();
  const vars = {
    current: formatGrade(a.current, locale),
    target: formatGrade(a.target, locale),
    req: a.required === null ? "—" : formatRequired(a.required, locale),
    max: formatGrade(a.maxAchievable, locale),
    n,
  };
  const key =
    (a.status === "keep" || a.status === "needs") && kind === "ue" ? `targets.detail.${a.status}UE` : `targets.detail.${a.status}`;
  return <p className="text-xs leading-relaxed text-ink-2">{t(key as MessageKey, vars)}</p>;
}

export const itemName = (i: WatchItem, ueNames: Map<string, string>) => (i.kind === "ue" ? ueNames.get(i.id) ?? i.id : subjectLabel(i.id));

export const itemCount = (i: WatchItem) => (i.kind === "ue" ? i.pendingSubjects : i.pendingCount);

/** The grade to aim for, big, when there is one. */
export function RequiredFigure({ a }: { a: TargetAnalysis }) {
  const { locale } = useI18n();
  if ((a.status === "keep" || a.status === "needs") && a.required !== null)
    return <p className="num text-lg font-semibold">{formatRequired(a.required, locale)}<span className="text-xs font-normal text-muted">/20</span></p>;
  return null;
}
