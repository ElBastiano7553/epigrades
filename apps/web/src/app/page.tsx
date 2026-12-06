"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { upcomingRetakeWeek, type Track, type UEAim, type UEResult } from "@epigrades/engine";
import { buttonCls, Card, GradeBar, gradeTone, GroupLabel, Notice, PageHeader, PageSkeleton, Segmented } from "@/components/ui";
import { semesterView, semesters, subjectLabel } from "@/features/curriculum";
import { summariseBySubject } from "@/features/subjects";
import { aimSummary } from "@/features/aimSummary";
import { useAssessments } from "@/features/useAssessments";
import { formatGrade, formatRequired, formatWeekOf } from "@/i18n/format";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";
import { getDB } from "@/storage/client";
import { getCustomLabels, setTrack } from "@/storage/repository";
import { displayLabel, fullLabel } from "@/features/assessmentLabel";
import { LabelTag } from "@/components/LabelTag";
import type { CurriculumUE } from "@epigrades/engine";

export default function Dashboard() {
  const { t, locale } = useI18n();
  const list = useAssessments();
  const customLabels = useLiveQuery(() => getCustomLabels(getDB()), []) ?? {};
  const tracks = useLiveQuery(async () => {
    const out: Record<string, Track | null> = {};
    for (const s of semesters) {
      const v = (await getDB().meta.get(`track:${s}`))?.value;
      out[s] = v === "PC" || v === "PA" ? v : null;
    }
    return out;
  }, []);
  const [picked, setPicked] = useState<string | null>(null);

  if (!list || !tracks)
    return (
      <>
        <PageHeader title={t("dashboard.title")} />
        <PageSkeleton label={t("common.loading")} />
      </>
    );

  // Default tab: the latest semester that has data, else the first one.
  const withData = semesters.filter((s) => list.some((a) => a.semester === s));
  const semester = picked ?? withData.at(-1) ?? semesters[0]!;
  const track = tracks[semester] ?? null;
  const view = track ? semesterView(list, semester, track) : null;
  const legacy = summariseBySubject(list.filter((a) => a.semester === null));
  const v = view?.validation;
  const retake = upcomingRetakeWeek(semester, new Date().toISOString().slice(0, 10));

  return (
    <>
      <PageHeader title={t("dashboard.title")}>
        <Link href="/import/" className={buttonCls.secondary}>{t("dash.importCta")}</Link>
      </PageHeader>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Segmented role="tablist" label={t("track.label")} value={semester} onChange={setPicked}
          options={semesters.map((s) => ({ value: s, label: t(`semester.${s}` as MessageKey) }))} />
        {track && (
          <div className="flex items-center gap-2 text-[13px] text-muted">
            <span>{t("track.label")}</span>
            <Segmented size="sm" label={t("track.label")} value={track} onChange={(tr) => void setTrack(getDB(), semester, tr)}
              options={(["PC", "PA"] as const).map((tr) => ({ value: tr, label: tr }))} />
          </div>
        )}
      </div>

      <div className="space-y-8">
        {!track ? (
          <Card className="p-5">
            <h2 className="mb-1 text-[15px] font-semibold">{t("track.choose")}</h2>
            <p className="mb-4 text-sm text-muted">{t("track.chooseHint")}</p>
            <div className="flex gap-2">
              {(["PC", "PA"] as const).map((tr) => (
                <button key={tr} type="button" className={buttonCls.secondary} onClick={() => void setTrack(getDB(), semester, tr)}>{tr}</button>
              ))}
            </div>
          </Card>
        ) : view && v && (
          <>
            <Card aria-labelledby="sem-h" data-testid="semester-validation" className="p-5">
              <h2 id="sem-h" className="mb-3 text-[13px] font-medium text-muted">{t("dash.semester.title")}</h2>
              {v.status === "passed" ? (
                <p className="text-[17px] font-semibold text-good">{t("dash.semester.passed")}</p>
              ) : v.status === "not_reachable" ? (
                <p className="text-[17px] font-semibold text-bad">
                  {t("dash.semester.notReachable", { list: v.ues.filter((u) => u.state === "lost").map((u) => view.curriculum.ues.find((x) => x.id === u.ueId)?.name ?? u.ueId).join(", ") })}
                </p>
              ) : (
                <p className="text-ink-2">
                  <span className="num text-[17px] font-semibold text-ink">{t("dash.semester.count", { n: v.atOrAbove, m: v.total })}</span>{" "}
                  <span className="text-sm text-muted">{t("dash.semester.provisional")}</span>
                </p>
              )}
              {v.status === "not_reachable" && retake && (
                <p data-testid="retake" className="mt-1 text-sm text-muted">
                  {t("dash.semester.retake", { date: formatWeekOf(retake.weekOf, locale) })}
                </p>
              )}
              <ul aria-hidden className="mt-4 flex gap-1.5">
                {v.ues.map((u) => (
                  <li key={u.ueId} title={view.curriculum.ues.find((x) => x.id === u.ueId)?.name}
                    className={`h-1.5 flex-1 rounded-full ${u.state === "secured" || u.state === "above" ? "bg-ink" : u.state === "unknown" ? "bg-hover" : "bg-bad"}`} />
                ))}
              </ul>
              <p className="mt-3 text-xs leading-relaxed text-muted">{t("dash.semester.rule")}</p>
            </Card>

            {view.count === 0 && (
              <Card className="px-6 py-10 text-center">
                <p className="mb-4 text-sm text-muted">{t("dash.empty.semester")}</p>
                <Link href="/import/" className={buttonCls.primary}>{t("dash.importCta")}</Link>
              </Card>
            )}

            <div className="space-y-4">
              {view.curriculum.ues.map((ue, i) => <UECard key={ue.id} ue={ue} result={view.official.ues[i]!} aim={view.aims[i]!} />)}
              <p className="px-1 text-xs leading-relaxed text-muted">{t("dash.rulesNote")}</p>
            </div>

            {view.unattached.length > 0 && (
              <Notice tone="warning" title={t("dash.unattached.title")}>
                <p className="mb-2">{t("dash.unattached.body")}</p>
                <ul className="num space-y-0.5 text-xs text-ink-2">
                  {view.unattached.map((a) => (
                    <li key={a.id}>{fullLabel(displayLabel(a, customLabels, locale))} <LabelTag kind={displayLabel(a, customLabels, locale).kind} /> · {a.status === "graded" ? formatGrade(a.grade, locale) : t("import.pending")}</li>
                  ))}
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

function UECard({ ue, result, aim }: { ue: CurriculumUE; result: UEResult; aim: UEAim }) {
  const { t, locale } = useI18n();
  return (
    <Card aria-label={ue.name} className="overflow-hidden">
      <header className="px-4 pb-3.5 pt-4">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-[17px] font-semibold leading-snug">{ue.name}</h3>
            <p className="text-[13px] text-muted">{ue.type} · {t("dash.ects", { n: ue.ects?.value ?? "?" })}</p>
          </div>
          <div className="shrink-0 text-right">
            <p className={`num text-2xl font-semibold leading-tight tracking-tight ${gradeTone(result.value)}`}>{formatGrade(result.value, locale)}</p>
            {result.value !== null && !result.complete && <p className="text-xs text-muted">{t("dash.incomplete")}</p>}
          </div>
        </div>
        <GradeBar value={result.value} />
      </header>
      <ul className="border-t border-line">
        {ue.subjects.map((s, i) => {
          const r = result.subjects[i]!;
          return (
            <li key={s.id} className="relative flex items-baseline gap-3 py-2.5 pl-4 pr-4 [&+li]:before:absolute [&+li]:before:inset-x-0 [&+li]:before:left-4 [&+li]:before:top-0 [&+li]:before:h-px [&+li]:before:bg-line">
              <p className="min-w-0 flex-1 text-[15px] leading-snug">
                {subjectLabel(s.id)}
                <span className="num text-xs text-muted">
                  {" "}<span className="whitespace-nowrap">· {t("dash.coef", { n: s.coefficient.value ?? "?" })}</span>
                  {r.pendingCount > 0 && <>{" "}<span className="whitespace-nowrap">· {t("dash.pendingShort", { n: r.pendingCount })}</span></>}
                </span>
              </p>
              <p className={`num shrink-0 text-[15px] font-semibold ${gradeTone(r.value)}`}>
                {r.value === null ? <span className="font-normal text-muted">{t("common.none")}</span> : formatGrade(r.value, locale)}
              </p>
            </li>
          );
        })}
      </ul>
      <AimFooter aim={aim} />
    </Card>
  );
}

/** Once per UE, at the bottom of its card: what to aim for to keep (or reach) 10/20 in the UE. */
function AimFooter({ aim }: { aim: UEAim }) {
  const { t, locale } = useI18n();
  const sum = aimSummary(aim);
  if (!sum) return null;
  let value: string;
  let tone = "text-muted";
  let detail: string | null = null;
  switch (sum.kind) {
    case "aim":
      value = t("aim.value", { req: formatRequired(sum.required, locale) });
      tone = "text-accent";
      detail = sum.detail.scope === "single" ? t("aim.single")
        : sum.detail.scope === "count" ? t("aim.avgN", { n: sum.detail.n }) : t("aim.avg");
      break;
    case "secured":
      value = t("aim.secured", { t: formatGrade(sum.target, locale) });
      tone = "text-good";
      break;
    case "impossible":
      value = t("aim.impossible", { t: formatGrade(sum.target, locale) });
      tone = "text-bad";
      detail = t("aim.impossibleDetail");
      break;
    case "unavailable":
      value = t("aim.unavailable");
      break;
  }
  return (
    <footer data-aim={sum.kind} title={t("aim.help")} className="border-t border-line bg-subtle/60 px-4 py-3">
      <p className="text-[13px] leading-snug">
        <span className="text-muted">{t("aim.label")} </span>
        <span className={`num font-semibold ${tone}`}>{value}</span>
      </p>
      {detail && <p className="mt-0.5 text-xs leading-snug text-muted">{detail}</p>}
    </footer>
  );
}
