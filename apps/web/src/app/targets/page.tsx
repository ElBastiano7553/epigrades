"use client";

import Link from "next/link";
import { useId, useState } from "react";
import type { CurriculumUE, SubjectTarget, UETarget } from "@epigrades/engine";
import { itemCount, itemName, RequiredFigure, StatusBadge, TargetDetail } from "@/components/targets";
import { buttonCls, gradeTone, inputCls, Notice, PageHeader } from "@/components/ui";
import { subjectLabel } from "@/features/curriculum";
import { SemesterTabs, useSemesterPick, useTracks } from "@/features/semester";
import { targetsView, useGoals } from "@/features/targets";
import { useAssessments } from "@/features/useAssessments";
import { formatGrade, parseUserNumber } from "@/i18n/format";
import { useI18n } from "@/i18n/I18nProvider";
import { getDB } from "@/storage/client";
import { GOAL_PRESETS, setDefaultGoal, setGoal } from "@/storage/repository";

export default function TargetsPage() {
  const { t, locale } = useI18n();
  const list = useAssessments();
  const tracks = useTracks();
  const goals = useGoals();
  const { semester, setPicked } = useSemesterPick(list);
  const [assumeEmpty, setAssumeEmpty] = useState(false);

  if (!list || !tracks || !goals) return <PageHeader title={t("targets.title")} />;
  const track = tracks[semester] ?? null;
  const view = track ? targetsView(list, semester, track, goals, assumeEmpty) : null;
  const ueNames = new Map(view?.curriculum.ues.map((u) => [u.id, u.name]) ?? []);

  return (
    <>
      <PageHeader title={t("targets.title")}>
        <Link href="/simulator/" className={buttonCls.secondary}>{t("targets.simulate")}</Link>
      </PageHeader>
      <p className="-mt-5 mb-6 max-w-2xl text-sm text-muted">{t("targets.intro")}</p>
      <SemesterTabs semester={semester} onPick={setPicked} />

      {!view ? (
        <Notice>{t("targets.chooseTrack")} <Link href="/" className="underline">{t("nav.dashboard")}</Link></Notice>
      ) : (
        <div className="space-y-6">
          <GoalPicker value={goals.default} />

          <section aria-labelledby="watch-h">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 id="watch-h" className="text-sm font-medium">{t("targets.watch.title")}</h2>
              {view.watch.length > 0 && <p className="text-xs text-muted">{t("targets.watch.hint")}</p>}
            </div>
            {view.watch.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line bg-surface px-4 py-6 text-center text-sm text-muted">
                {t("targets.watch.empty", { n: formatGrade(goals.default, locale) })}
              </p>
            ) : (
              <ul data-testid="watch-list" className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
                {view.watch.map((i) => (
                  <li key={`${i.kind}:${i.id}`} data-id={i.id} className="flex items-start gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="mb-0.5 flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-medium uppercase tracking-wide text-faint">{t(`targets.kind.${i.kind}`)}</span>
                        <StatusBadge status={i.status} />
                        {i.assumptions.length > 0 && <span className="text-[11px] text-warn">{t("targets.assumption")}</span>}
                      </div>
                      <p className="text-sm font-medium leading-snug">{itemName(i, ueNames)}</p>
                      <TargetDetail a={i} kind={i.kind} n={itemCount(i)} />
                    </div>
                    <RequiredFigure a={i} />
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-xs text-muted">{t("targets.uniformNote")}</p>
          </section>

          <section aria-labelledby="all-h" className="space-y-4">
            <h2 id="all-h" className="text-sm font-medium">{t("targets.all.title")}</h2>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" checked={assumeEmpty} onChange={(e) => setAssumeEmpty(e.target.checked)} className="mt-0.5 size-4 accent-[var(--accent)]" />
              <span>
                {t("targets.assumeEmpty")}
                <span className="block text-xs text-muted">{t("targets.assumeEmptyHelp")}</span>
              </span>
            </label>
            {view.curriculum.ues.map((ue, i) => (
              <UEBlock key={ue.id} ue={ue} target={view.targets.ues[i]!} subjects={view.targets.subjects.filter((s) => ue.subjects.some((x) => x.id === s.id))} goals={goals} />
            ))}
          </section>

          <div className="space-y-2">
            <Notice tone="warning">{t("targets.ueRule")}</Notice>
            <Notice>
              <ul className="list-disc space-y-1 pl-4">
                <li>{t("targets.missingAssessments")}</li>
                <li>{t("targets.noSemester")}</li>
                <li>{t("targets.noThreshold")}</li>
              </ul>
            </Notice>
          </div>
        </div>
      )}
    </>
  );
}

function GoalPicker({ value }: { value: number }) {
  const { t, locale } = useI18n();
  const isPreset = (GOAL_PRESETS as readonly number[]).includes(value);
  const [free, setFree] = useState(isPreset ? "" : formatGrade(value, locale));
  const [freeOpen, setFreeOpen] = useState(!isPreset);
  const [error, setError] = useState(false);
  const id = useId();
  const commit = (raw: string) => {
    const n = parseUserNumber(raw);
    if (n === null || n > 20) return setError(true);
    setError(false);
    void setDefaultGoal(getDB(), n);
  };
  return (
    <section aria-labelledby={`${id}-h`} className="rounded-xl border border-line bg-surface p-4">
      <h2 id={`${id}-h`} className="mb-3 text-sm font-medium">{t("targets.goal")}</h2>
      <div role="radiogroup" aria-labelledby={`${id}-h`} className="flex flex-wrap gap-2">
        {GOAL_PRESETS.map((g) => (
          <button key={g} type="button" role="radio" aria-checked={!freeOpen && value === g}
            onClick={() => { setFreeOpen(false); setError(false); void setDefaultGoal(getDB(), g); }}
            className="num min-w-12 rounded-md border border-line px-3 py-1.5 text-sm aria-checked:border-ink aria-checked:bg-ink aria-checked:font-medium aria-checked:text-surface">
            {g}
          </button>
        ))}
        <button type="button" role="radio" aria-checked={freeOpen} onClick={() => setFreeOpen(true)}
          className="rounded-md border border-line px-3 py-1.5 text-sm aria-checked:border-ink aria-checked:bg-ink aria-checked:font-medium aria-checked:text-surface">
          {t("targets.goalFree")}
        </button>
      </div>
      {freeOpen && (
        <form className="mt-3 flex max-w-xs items-start gap-2" onSubmit={(e) => { e.preventDefault(); commit(free); }}>
          <div className="flex-1">
            <label htmlFor={`${id}-free`} className="mb-1 block text-xs text-muted">{t("targets.goalFreeLabel")}</label>
            <input id={`${id}-free`} inputMode="decimal" value={free} onChange={(e) => setFree(e.target.value)} onBlur={() => free && commit(free)}
              aria-invalid={error} aria-describedby={error ? `${id}-err` : undefined} className={inputCls} />
            {error && <p id={`${id}-err`} className="mt-1 text-xs text-bad">{t("targets.goalInvalid")}</p>}
          </div>
          <button type="submit" className={`${buttonCls.secondary} mt-5`}>{t("common.save")}</button>
        </form>
      )}
    </section>
  );
}

function ItemGoal({ scope, id, name, target, custom }: { scope: "ue" | "subject"; id: string; name: string; target: number; custom: boolean }) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [raw, setRaw] = useState("");
  const [error, setError] = useState(false);
  const fid = useId();
  if (!open)
    return (
      <button type="button" onClick={() => { setRaw(formatGrade(target, locale)); setOpen(true); }} aria-label={t("targets.goalEdit", { name })}
        className={`rounded px-1.5 py-0.5 text-[11px] hover:bg-hover ${custom ? "font-medium text-accent" : "text-muted"}`}>
        {t(custom ? "targets.goalCustom" : "targets.goalDefault", { n: formatGrade(target, locale) })}
      </button>
    );
  return (
    <form className="mt-1 flex flex-wrap items-center gap-1.5" onSubmit={(e) => {
      e.preventDefault();
      const n = parseUserNumber(raw);
      if (n === null || n > 20) return setError(true);
      void setGoal(getDB(), scope, id, n).then(() => setOpen(false));
    }}>
      <label htmlFor={fid} className="sr-only">{t("targets.goalEdit", { name })}</label>
      <input id={fid} autoFocus inputMode="decimal" value={raw} onChange={(e) => { setRaw(e.target.value); setError(false); }} aria-invalid={error}
        className={`${inputCls} !w-20 !py-1`} />
      <button type="submit" className={buttonCls.ghost}>{t("common.save")}</button>
      {custom && <button type="button" className={buttonCls.ghost} onClick={() => void setGoal(getDB(), scope, id, null).then(() => setOpen(false))}>{t("targets.goalReset")}</button>}
      <button type="button" className={buttonCls.ghost} onClick={() => setOpen(false)}>{t("common.cancel")}</button>
      {error && <p className="w-full text-xs text-bad">{t("targets.goalInvalid")}</p>}
    </form>
  );
}

function UEBlock({ ue, target, subjects, goals }: { ue: CurriculumUE; target: UETarget; subjects: SubjectTarget[]; goals: { perUE: Record<string, number>; perSubject: Record<string, number> } }) {
  const { t, locale } = useI18n();
  return (
    <section aria-label={ue.name} data-ue={ue.id} className="overflow-hidden rounded-xl border border-line bg-surface">
      <header className="flex items-start gap-3 border-b border-line px-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[15px] font-semibold">{ue.name}</h3>
            <StatusBadge status={target.status} />
            {target.assumptions.length > 0 && <span className="text-[11px] text-warn">{t("targets.assumption")}</span>}
          </div>
          <p className="text-xs text-muted">
            {t("targets.current")} <span className={`num ${gradeTone(target.current)}`}>{formatGrade(target.current, locale)}</span>
            {" · "}<ItemGoal scope="ue" id={ue.id} name={ue.name} target={target.target} custom={goals.perUE[ue.id] !== undefined} />
          </p>
          <TargetDetail a={target} kind="ue" n={target.pendingSubjects} />
          {target.emptySubjects.length > 0 && !target.assumptions.length && (
            <p className="mt-1 text-xs text-muted">{t("targets.emptySubjects", { list: target.emptySubjects.map(subjectLabel).join(", ") })}</p>
          )}
        </div>
        <RequiredFigure a={target} />
      </header>
      <ul className="divide-y divide-line">
        {subjects.map((s) => (
          <li key={s.id} data-subject={s.id} className="flex items-start gap-3 px-4 py-2.5">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm leading-snug">{subjectLabel(s.id)}</p>
                <StatusBadge status={s.status} />
              </div>
              <p className="text-xs text-muted">
                {t("targets.current")} <span className={`num ${gradeTone(s.current)}`}>{formatGrade(s.current, locale)}</span>
                {" · "}<ItemGoal scope="subject" id={s.id} name={subjectLabel(s.id)} target={s.target} custom={goals.perSubject[s.id] !== undefined} />
              </p>
              {s.status !== "no_data" && <TargetDetail a={s} kind="subject" n={s.pendingCount} />}
            </div>
            <RequiredFigure a={s} />
          </li>
        ))}
      </ul>
    </section>
  );
}
