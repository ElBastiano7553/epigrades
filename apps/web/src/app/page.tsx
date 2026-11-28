"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import type { Track, UEAim, UEResult } from "@epigrades/engine";
import { buttonCls, gradeTone, Notice, PageHeader } from "@/components/ui";
import { semesterView, semesters, subjectLabel } from "@/features/curriculum";
import { summariseBySubject } from "@/features/subjects";
import { useAssessments } from "@/features/useAssessments";
import { formatGrade, formatRequired } from "@/i18n/format";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";
import { getDB } from "@/storage/client";
import { setTrack } from "@/storage/repository";
import type { CurriculumUE } from "@epigrades/engine";

export default function Dashboard() {
  const { t, locale } = useI18n();
  const list = useAssessments();
  const tracks = useLiveQuery(async () => {
    const out: Record<string, Track | null> = {};
    for (const s of semesters) {
      const v = (await getDB().meta.get(`track:${s}`))?.value;
      out[s] = v === "PC" || v === "PA" ? v : null;
    }
    return out;
  }, []);
  const [picked, setPicked] = useState<string | null>(null);

  if (!list || !tracks) return <PageHeader title={t("dashboard.title")} />;

  // Default tab: the latest semester that has data, else the first one.
  const withData = semesters.filter((s) => list.some((a) => a.semester === s));
  const semester = picked ?? withData.at(-1) ?? semesters[0]!;
  const track = tracks[semester] ?? null;
  const view = track ? semesterView(list, semester, track) : null;
  const legacy = summariseBySubject(list.filter((a) => a.semester === null));

  return (
    <>
      <PageHeader title={t("dashboard.title")}>
        <Link href="/import/" className={buttonCls.secondary}>{t("dash.importCta")}</Link>
      </PageHeader>

      <div role="tablist" aria-label={t("track.label")} className="mb-6 inline-flex rounded-lg border border-line bg-surface p-1">
        {semesters.map((s) => (
          <button key={s} role="tab" type="button" aria-selected={s === semester} onClick={() => setPicked(s)}
            className="rounded-md px-3 py-1.5 text-sm text-muted aria-selected:bg-hover aria-selected:font-medium aria-selected:text-ink">
            {t(`semester.${s}` as MessageKey)}
          </button>
        ))}
      </div>

      <div className="space-y-6">
        {!track ? (
          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 className="mb-1 text-sm font-medium">{t("track.choose")}</h2>
            <p className="mb-4 text-sm text-muted">{t("track.chooseHint")}</p>
            <div className="flex gap-2">
              {(["PC", "PA"] as const).map((tr) => (
                <button key={tr} type="button" className={buttonCls.secondary} onClick={() => void setTrack(getDB(), semester, tr)}>{tr}</button>
              ))}
            </div>
          </section>
        ) : view && (
          <>
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
              <span>{t("track.label")}</span>
              <div role="group" aria-label={t("track.label")} className="inline-flex rounded-md border border-line bg-surface p-0.5 text-xs">
                {(["PC", "PA"] as const).map((tr) => (
                  <button key={tr} type="button" aria-pressed={track === tr} onClick={() => void setTrack(getDB(), semester, tr)}
                    className="rounded px-2.5 py-1 text-muted aria-pressed:bg-hover aria-pressed:font-medium aria-pressed:text-ink">{tr}</button>
                ))}
              </div>
            </div>

            <section aria-labelledby="sem-h" data-testid="semester-validation" className="rounded-xl border border-line bg-surface p-5">
              <h2 id="sem-h" className="mb-2 text-sm font-medium text-muted">{t("dash.semester.title")}</h2>
              {view.validation.status === "passed" ? (
                <p className="text-sm font-medium text-good">{t("dash.semester.passed")}</p>
              ) : view.validation.status === "not_reachable" ? (
                <p className="text-sm font-medium text-bad">
                  {t("dash.semester.notReachable", { list: view.validation.ues.filter((u) => u.state === "lost").map((u) => view.curriculum.ues.find((x) => x.id === u.ueId)?.name ?? u.ueId).join(", ") })}
                </p>
              ) : (
                <p className="text-sm text-ink-2">
                  <span className="num font-semibold text-ink">{t("dash.semester.count", { n: view.validation.atOrAbove, m: view.validation.total })}</span>{" "}
                  <span className="text-muted">{t("dash.semester.provisional")}</span>
                </p>
              )}
              <p className="mt-1 text-xs text-muted">{t("dash.semester.rule")}</p>
            </section>

            {view.count === 0 && (
              <div className="rounded-xl border border-dashed border-line bg-surface px-6 py-10 text-center">
                <p className="mb-4 text-sm text-muted">{t("dash.empty.semester")}</p>
                <Link href="/import/" className={buttonCls.primary}>{t("dash.importCta")}</Link>
              </div>
            )}

            <p className="text-xs text-muted">{t("dash.rulesNote")}</p>
            <div className="space-y-4">
              {view.curriculum.ues.map((ue, i) => <UECard key={ue.id} ue={ue} result={view.official.ues[i]!} aim={view.aims[i]!} />)}
            </div>

            {view.unattached.length > 0 && (
              <Notice title={t("dash.unattached.title")}>
                <p className="mb-2">{t("dash.unattached.body")}</p>
                <ul className="num space-y-0.5 text-xs">
                  {view.unattached.map((a) => (
                    <li key={a.id}>{a.label} · {a.status === "graded" ? formatGrade(a.grade, locale) : t("import.pending")}</li>
                  ))}
                </ul>
              </Notice>
            )}
          </>
        )}

        {legacy.length > 0 && (
          <section aria-labelledby="legacy-h">
            <h2 id="legacy-h" className="mb-3 text-sm font-medium text-muted">{t("dash.legacy.title")}</h2>
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
              {legacy.map((s) => (
                <li key={s.subjectId} className="flex items-center justify-between gap-4 px-4 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{s.label || t("common.none")}</p>
                    {s.pendingCount > 0 && <p className="text-xs text-muted">{t("dashboard.pending", { n: s.pendingCount })}</p>}
                  </div>
                  <p className={`num text-lg font-semibold ${gradeTone(s.value)}`}>{formatGrade(s.value, locale)}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className="text-xs text-muted">{t("privacy.local")}</p>
      </div>
    </>
  );
}

function UECard({ ue, result, aim }: { ue: CurriculumUE; result: UEResult; aim: UEAim }) {
  const { t, locale } = useI18n();
  return (
    <section aria-label={ue.name} className="overflow-hidden rounded-xl border border-line bg-surface">
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div className="min-w-0">
          <h3 className="truncate text-[15px] font-semibold">{ue.name}</h3>
          <p className="text-xs text-muted">{ue.type} · {t("dash.ects", { n: ue.ects?.value ?? "?" })}</p>
        </div>
        <div className="text-right">
          <p className={`num text-xl font-semibold ${gradeTone(result.value)}`}>{formatGrade(result.value, locale)}</p>
          {result.value !== null && !result.complete && <p className="text-[11px] text-muted">{t("dash.incomplete")}</p>}
        </div>
      </header>
      <ul className="divide-y divide-line">
        {ue.subjects.map((s, i) => {
          const r = result.subjects[i]!;
          return (
            <li key={s.id} className="flex items-center gap-3 px-4 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm leading-snug">{subjectLabel(s.id)}</p>
                <p className="text-xs text-muted">
                  {t("dash.coef", { n: s.coefficient.value ?? "?" })}
                  {s.threshold?.value != null && (
                    <> · <abbr title={t("dash.thresholdHelp")} className="cursor-help no-underline">{t("dash.threshold", { n: s.threshold.value })}</abbr></>
                  )}
                  {r.pendingCount > 0 && <> · {t("dash.pendingShort", { n: r.pendingCount })}</>}
                </p>
                {aim.remainingSubjects.includes(s.id) && <AimHint aim={aim} />}
              </div>
              <p className={`num text-sm font-semibold ${gradeTone(r.value)}`}>
                {r.value === null ? <span className="font-normal text-faint">{t("common.none")}</span> : formatGrade(r.value, locale)}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Discreet line under an ECUE with a missing grade: what to aim for to keep 10/20 in its UE. */
function AimHint({ aim }: { aim: UEAim }) {
  const { t, locale } = useI18n();
  const target = formatGrade(aim.target, locale);
  let text: string;
  let tone = "text-muted";
  let detail: string | null = null;
  switch (aim.kind) {
    case "aim": {
      const keep = aim.current !== null && aim.current >= aim.target;
      text = t(keep ? "aim.keep" : "aim.reach", { t: target, req: formatRequired(aim.required!, locale) });
      tone = "text-accent";
      if (!(aim.remainingCount === 1 && aim.remainingCountExact))
        detail = aim.remainingCountExact ? t("aim.avgN", { n: aim.remainingCount }) : t("aim.avg");
      break;
    }
    case "secured":
      text = t("aim.secured", { t: target });
      tone = "text-good";
      break;
    case "impossible":
      text = t("aim.impossible", { t: target });
      tone = "text-bad";
      break;
    case "unavailable":
      text = t("aim.unavailable");
      break;
    default:
      return null;
  }
  return (
    <p data-aim={aim.kind} title={t("aim.help")} className={`mt-0.5 text-xs ${tone}`}>
      <span className="num">{text}</span>
      {detail && <span className="text-muted"> · {detail}</span>}
    </p>
  );
}
