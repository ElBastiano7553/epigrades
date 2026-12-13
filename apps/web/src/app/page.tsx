"use client";

import Link from "next/link";
import { useState } from "react";
import { buttonCls, Card, GradeBar, gradeTone, GroupLabel, Notice, PageHeader, PageSkeleton, Segmented } from "@/components/ui";
import { semesters, subjectLabel } from "@/features/curriculum";
import { semesterOfficialView, type EcueView, type UEView } from "@/features/official";
import { summariseBySubject } from "@/features/subjects";
import { useOfficialData } from "@/features/useOfficialData";
import { formatGrade } from "@/i18n/format";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";
import { displayLabel, fullLabel } from "@/features/assessmentLabel";
import { LabelTag } from "@/components/LabelTag";

/*
 * Dashboard (design V2 §5.1): indicative UE averages only. Guarantees exist per
 * ECUE only (B1): no "à viser", no UE or semester validation status.
 */
export default function Dashboard() {
  const { t, locale } = useI18n();
  const data = useOfficialData();
  const [picked, setPicked] = useState<string | null>(null);

  if (!data)
    return (
      <>
        <PageHeader title={t("dashboard.title")} />
        <PageSkeleton label={t("common.loading")} />
      </>
    );

  const list = data.assessments;
  const withData = semesters.filter((s) => list.some((a) => a.semester === s));
  const semester = picked ?? withData.at(-1) ?? semesters[0]!;
  const view = semesterOfficialView(data, semester);
  const legacy = summariseBySubject(list.filter((a) => a.semester === null));
  const atOrAbove = view?.ues.filter((u) => u.average.value !== null && u.average.value >= 10).length ?? 0;

  return (
    <>
      <PageHeader title={t("dashboard.title")}>
        <Link href="/import/" className={buttonCls.secondary}>{t("dash.importCta")}</Link>
      </PageHeader>

      <div className="mb-6">
        <Segmented role="tablist" label={t("track.label")} value={semester} onChange={setPicked}
          options={semesters.map((s) => ({ value: s, label: t(`semester.${s}` as MessageKey) }))} />
      </div>

      <div className="space-y-8">
        {view && (
          <>
            {!view.referential && <Notice tone="info">{t("dash.s2.noReferential")}</Notice>}
            <Card aria-labelledby="sem-h" data-testid="semester-summary" className="p-5">
              <h2 id="sem-h" className="mb-3 text-[13px] font-medium text-muted">{t("dash.sem.title")}</h2>
              <p className="num text-[17px] font-semibold text-ink">{t("dash.sem.count", { n: atOrAbove, m: view.ues.length })}</p>
              <ul aria-hidden className="mt-4 flex gap-1.5">
                {view.ues.map((u) => (
                  <li key={u.ue.id} title={u.ue.name}
                    className={`h-1.5 flex-1 rounded-full ${u.average.value === null ? "bg-hover" : u.average.value >= 10 ? "bg-ink" : "bg-bad"}`} />
                ))}
              </ul>
              <p className="mt-3 text-xs leading-relaxed text-muted">{t("dash.sem.disclaimer")}</p>
            </Card>

            {view.count === 0 && (
              <Card className="px-6 py-10 text-center">
                <p className="mb-4 text-sm text-muted">{t("dash.empty.semester")}</p>
                <Link href="/import/" className={buttonCls.primary}>{t("dash.importCta")}</Link>
              </Card>
            )}

            <div className="space-y-4">
              {view.ues.map((u) => <UECard key={u.ue.id} u={u} />)}
              <p className="px-1 text-xs leading-relaxed text-muted">{t("dash.ue.rulesNote")}</p>
            </div>

            {view.unattached.length > 0 && (
              <Notice tone="warning" title={t("dash.unattached.title")}>
                <p className="mb-2">{t("dash.unattached.body")}</p>
                <ul className="num space-y-0.5 text-xs text-ink-2">
                  {view.unattached.map((a) => {
                    const d = displayLabel(a, data.custom, locale);
                    return <li key={a.id}>{fullLabel(d)} <LabelTag kind={d.kind} /> · {a.status === "graded" ? formatGrade(a.grade, locale) : t("import.pending")}</li>;
                  })}
                </ul>
              </Notice>
            )}
          </>
        )}

        {legacy.length > 0 && (
          <section aria-labelledby="legacy-h">
            <GroupLabel id="legacy-h">{t("dash.legacy.title")}</GroupLabel>
            <Card>
              <ul className="divide-y divide-line">
                {legacy.map((s) => (
                  <li key={s.subjectId} className="flex items-center justify-between gap-4 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-[15px]">{s.label || t("common.none")}</p>
                      {s.pendingCount > 0 && <p className="text-[13px] text-muted">{t("dashboard.pending", { n: s.pendingCount })}</p>}
                    </div>
                    <p className={`num text-[17px] font-semibold ${gradeTone(s.value)}`}>{formatGrade(s.value, locale)}</p>
                  </li>
                ))}
              </ul>
            </Card>
          </section>
        )}
        <p className="text-xs text-muted md:hidden">{t("privacy.local")}</p>
      </div>
    </>
  );
}

function UECard({ u }: { u: UEView }) {
  const { t, locale } = useI18n();
  const { ue, average } = u;
  return (
    <Card aria-label={ue.name} data-testid="ue-card" className="overflow-hidden">
      <header className="px-4 pb-3.5 pt-4">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-[17px] font-semibold leading-snug">{ue.name}</h3>
            <p className="text-[13px] text-muted">{ue.type} · {t("dash.ects", { n: ue.ects?.value ?? "?" })}</p>
          </div>
          <div className="shrink-0 text-right">
            <p className={`num text-2xl font-semibold leading-tight tracking-tight ${gradeTone(average.value)}`}>{formatGrade(average.value, locale)}</p>
            <p className="text-xs text-muted">{t("dash.ue.indicative")}{average.value !== null && !average.complete ? ` · ${t("dash.incomplete")}` : ""}</p>
          </div>
        </div>
        <GradeBar value={average.value} />
      </header>
      <ul className="border-t border-line">
        {u.ecues.map((e) => <EcueLine key={e.subject.id} e={e} />)}
      </ul>
    </Card>
  );
}

function EcueLine({ e }: { e: EcueView }) {
  const { t, locale } = useI18n();
  const c = e.comp;
  const remaining = c ? c.remaining : 0;
  return (
    <li data-ecue={e.subject.id} className="relative flex items-baseline gap-3 py-2.5 pl-4 pr-4 [&+li]:before:absolute [&+li]:before:inset-x-0 [&+li]:before:left-4 [&+li]:before:top-0 [&+li]:before:h-px [&+li]:before:bg-line">
      <p className="min-w-0 flex-1 text-[15px] leading-snug">
        {subjectLabel(e.subject.id)}
        <span className="num text-xs text-muted">
          {" "}<span className="whitespace-nowrap">· {t("dash.coef", { n: e.subject.coefficient.value ?? "?" })}</span>
          {remaining > 0 && <>{" "}<span className="whitespace-nowrap">· {t("dash.remaining", { n: remaining })}</span></>}
        </span>
        {c?.status === "secured" && (
          <span data-ecue-status="secured" title={t("ecue.securedNote")} className="mt-0.5 block text-xs font-medium text-good">
            ✓ {t("ecue.secured")}<span className="sr-only"> — {t("ecue.securedNote")}</span>
          </span>
        )}
        {c?.status === "unreachable" && (
          <span data-ecue-status="unreachable" title={t("ecue.unreachableNote")} className="mt-0.5 block text-xs text-bad">
            {t("ecue.unreachable")}<span className="sr-only"> {t("ecue.unreachableNote")}</span>
          </span>
        )}
      </p>
      <p className={`num shrink-0 text-[15px] font-semibold ${gradeTone(e.value)}`}>
        {e.value === null ? <span className="font-normal text-muted">{t("common.none")}</span> : formatGrade(e.value, locale)}
      </p>
    </li>
  );
}
