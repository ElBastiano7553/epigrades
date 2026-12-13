"use client";

import { useId, useState, type FormEvent } from "react";
import { missingLabel, subjectStructure, type AssessmentStatus } from "@epigrades/engine";
import { buttonCls, Card, gradeTone, GroupLabel, inputCls, labelCls, Notice, PageHeader, PageSkeleton, Segmented } from "@/components/ui";
import { curriculumFor, semesters } from "@/features/curriculum";
import { semesterOfficialView } from "@/features/official";
import { useOfficialData } from "@/features/useOfficialData";
import { DetailsDialog, EcueSection, type DialogTarget } from "@/components/OfficialGrades";
import { summariseBySubject } from "@/features/subjects";
import { useAssessments } from "@/features/useAssessments";
import { formatGrade, parseUserNumber } from "@/i18n/format";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";
import { getDB } from "@/storage/client";
import { saveManual, setCustomLabel } from "@/storage/repository";
import { displayLabel, fullLabel, type DisplayLabel } from "@/features/assessmentLabel";
import { subjectLabel } from "@/features/curriculum";
import { LabelTag } from "@/components/LabelTag";
import type { StoredAssessment } from "@/storage/schema";

const STATUSES: AssessmentStatus[] = ["graded", "awaiting_grade", "upcoming", "absent", "cancelled"];

interface Draft {
  id?: string;
  /** ECUE id from the maquette, "" for a free-text subject. */
  ecue: string;
  subject: string;
  label: string;
  status: AssessmentStatus;
  grade: string;
  coefficient: string;
  /** Auriga assessment: the label field renames it locally (custom label), it never edits the code. */
  auriga?: { label: string; grade: string; coefficient: string; status: AssessmentStatus; ecue: string };
}

const empty: Draft = { ecue: "", subject: "", label: "", status: "graded", grade: "", coefficient: "1" };

type Errors = Partial<Record<"subject" | "label" | "grade" | "coefficient", MessageKey>>;

function validate(d: Draft): { errors: Errors; grade: number | null; coefficient: number | null } {
  const errors: Errors = {};
  if (!d.ecue && !d.subject.trim()) errors.subject = "grades.error.required";
  if (!d.label.trim()) errors.label = "grades.error.required";
  const grade = parseUserNumber(d.grade);
  if (d.status === "graded" && (grade === null || grade > 20)) errors.grade = "grades.error.grade";
  const coefficient = d.coefficient.trim() === "" ? null : parseUserNumber(d.coefficient);
  if (d.coefficient.trim() !== "" && coefficient === null) errors.coefficient = "grades.error.coefficient";
  return { errors, grade, coefficient };
}

export default function GradesPage() {
  const { t, locale } = useI18n();
  const list = useAssessments();
  const data = useOfficialData();
  const [draft, setDraft] = useState<Draft>(empty);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [dialog, setDialog] = useState<DialogTarget | null>(null);
  const custom = data?.custom ?? {};
  const labelOf = (a: StoredAssessment) => displayLabel(a, custom, locale);
  const ids = { subject: useId(), label: useId(), status: useId(), grade: useId(), coef: useId(), subjects: useId(), ecue: useId() };

  // Free-text subjects (no semester): kept as before.
  const legacy = list ? summariseBySubject(list.filter((a) => a.semester === null)) : [];
  const freeSubjects = legacy.filter((s) => s.label === s.subjectId);
  // D11: PC only, for every semester.
  const ecueGroups = semesters.flatMap((sem) => {
    const c = curriculumFor(sem, "PC");
    return c ? [{ semester: sem, ref: c.ref, ues: c.curriculum.ues }] : [];
  });
  const withData = semesters.filter((s) => list?.some((a) => a.semester === s));
  const semester = picked ?? withData[0] ?? semesters[0]!;
  const view = data ? semesterOfficialView(data, semester) : null;
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const v = validate(draft);
    setErrors(v.errors);
    if (Object.keys(v.errors).length > 0 || saving) return;
    setSaving(true);
    try {
    if (draft.id && draft.auriga) {
      // Renaming never touches the assessment: it is stored apart, keyed by the Auriga code.
      const o = draft.auriga;
      const label = draft.label.trim();
      if (label !== o.label) await setCustomLabel(getDB(), draft.id, label);
      const valuesChanged = draft.grade !== o.grade || draft.coefficient !== o.coefficient || draft.status !== o.status || draft.ecue !== o.ecue;
      if (!valuesChanged) {
        setDraft({ ...empty });
        return;
      }
    }
    const group = draft.ecue ? ecueGroups.find((g) => draft.ecue.startsWith(`${g.semester}.`)) : undefined;
    await saveManual(getDB(), {
      ...(draft.id ? { id: draft.id } : {}),
      curriculum: group?.ref ?? null,
      semester: group?.semester ?? null,
      subjectId: draft.ecue || draft.subject.trim(),
      label: draft.auriga ? (list?.find((x) => x.id === draft.id)?.label ?? draft.label.trim()) : draft.label.trim(),
      coefficient: v.coefficient,
      status: draft.status,
      grade: draft.status === "graded" ? v.grade : null,
    });
    setDraft({ ...empty, subject: draft.subject, ecue: draft.ecue });
    setFormOpen(false);
    } finally {
      setSaving(false);
    }
  }

  function edit(a: StoredAssessment) {
    setErrors({});
    const isEcue = a.semester !== null && a.subjectId !== null;
    const d = labelOf(a);
    const fields = {
      ecue: isEcue ? (a.subjectId ?? "") : "",
      status: a.status,
      grade: a.grade === null ? "" : String(a.grade),
      coefficient: a.coefficient === null ? "" : String(a.coefficient),
    };
    setDraft({
      id: a.id,
      ...fields,
      subject: isEcue ? "" : (a.subjectId ?? ""),
      label: d.code ? d.text : a.label,
      ...(d.code ? { auriga: { ...fields, label: d.text } } : {}),
    });
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const err = (k: keyof Errors) =>
    errors[k] ? (
      <p id={`${k}-err`} className="mt-1 text-xs text-bad">
        {t(errors[k])}
      </p>
    ) : null;

  return (
    <>
      <PageHeader title={t("grades.title")}>
        {!formOpen && (
          <button type="button" aria-expanded={false} aria-controls="grade-form" className={buttonCls.secondary} onClick={() => { setDraft(empty); setErrors({}); setFormOpen(true); }}>
            {t("grades.addToggle")}
          </button>
        )}
      </PageHeader>

      {formOpen && (
      <form id="grade-form" onSubmit={submit} noValidate className="mb-10 rounded-xl bg-surface p-4 shadow-card md:p-5">
        <h2 className="mb-4 text-[15px] font-semibold">{draft.id ? t("common.edit") : t("grades.add")}</h2>
        <div className="grid grid-cols-2 gap-x-3 gap-y-4 md:grid-cols-6">
          {ecueGroups.length > 0 && (
            <div className="col-span-2 md:col-span-6">
              <label htmlFor={ids.ecue} className={labelCls}>{t("grades.ecue")}</label>
              <select id={ids.ecue} className={inputCls} value={draft.ecue} onChange={(e) => set({ ecue: e.target.value })}>
                <option value="">{t("grades.ecueNone")}</option>
                {ecueGroups.map((g) => g.ues.map((u) => (
                  <optgroup key={u.id} label={`${t(`semester.${g.semester}` as MessageKey)} · ${u.name}`}>
                    {u.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </optgroup>
                )))}
              </select>
            </div>
          )}
          <div className={`col-span-2 md:col-span-2 ${draft.ecue ? "hidden" : ""}`}>
            <label htmlFor={ids.subject} className={labelCls}>{t("grades.subject")}</label>
            <input id={ids.subject} list={ids.subjects} className={inputCls} value={draft.subject} onChange={(e) => set({ subject: e.target.value })} aria-invalid={!!errors.subject} aria-describedby={errors.subject ? "subject-err" : undefined} autoComplete="off" />
            <datalist id={ids.subjects}>{freeSubjects.map((s) => <option key={s.subjectId} value={s.subjectId} />)}</datalist>
            {err("subject")}
          </div>
          <div className="col-span-2 md:col-span-2">
            <label htmlFor={ids.label} className={labelCls}>{t("grades.label")}</label>
            <input id={ids.label} className={inputCls} value={draft.label} onChange={(e) => set({ label: e.target.value })} aria-invalid={!!errors.label} aria-describedby={errors.label ? "label-err" : undefined} />
            {err("label")}
            {draft.auriga && <p className="mt-1 text-xs text-muted">{t("label.renameHint")}</p>}
          </div>
          <div className="col-span-2 md:col-span-2">
            <label htmlFor={ids.status} className={labelCls}>{t("grades.status")}</label>
            <select id={ids.status} className={inputCls} value={draft.status} onChange={(e) => set({ status: e.target.value as AssessmentStatus })}>
              {STATUSES.map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={ids.grade} className={labelCls}>{t("grades.grade")}</label>
            <input id={ids.grade} inputMode="decimal" className={`${inputCls} num`} value={draft.grade} disabled={draft.status !== "graded"} onChange={(e) => set({ grade: e.target.value })} aria-invalid={!!errors.grade} aria-describedby={errors.grade ? "grade-err" : undefined} />
            {err("grade")}
          </div>
          <div>
            <label htmlFor={ids.coef} className={labelCls}>{t("grades.coefficient")}</label>
            <input id={ids.coef} inputMode="decimal" className={`${inputCls} num`} value={draft.coefficient} onChange={(e) => set({ coefficient: e.target.value })} aria-invalid={!!errors.coefficient} aria-describedby={errors.coefficient ? "coefficient-err" : undefined} />
            {err("coefficient")}
          </div>
          <div className="col-span-2 flex items-end gap-2 md:col-span-4 md:justify-end">
            <button type="button" className={buttonCls.secondary} onClick={() => { setDraft(empty); setFormOpen(false); }}>{t("common.cancel")}</button>
            <button type="submit" disabled={saving} className={`${buttonCls.primary} w-full md:w-auto`}>{t("common.save")}</button>
          </div>
        </div>
      </form>
      )}

      {(!list || !data) && <PageSkeleton label={t("common.loading")} />}
      {list && list.length === 0 && <p className="mb-6 px-1 text-sm text-muted">{t("grades.empty")}</p>}

      {data && view && (
        <>
          <div className="mb-6">
            <Segmented role="tablist" label={t("track.label")} value={semester} onChange={setPicked}
              options={semesters.map((s) => ({ value: s, label: t(`semester.${s}` as MessageKey) }))} />
          </div>
          {!view.referential && <div className="mb-6"><Notice tone="info">{t("dash.s2.noReferential")}</Notice></div>}
          <div className="space-y-10">
            {view.ues.map((u) => (
              <section key={u.ue.id} aria-label={u.ue.name} className="space-y-6">
                <GroupLabel><span className="text-[13px] font-medium uppercase tracking-wide text-muted">{u.ue.name}</span></GroupLabel>
                {u.ecues.map((e) => e.comp
                  ? <EcueSection key={e.subject.id} e={e} data={data} view={view} open={setDialog} />
                  : e.assessments.length > 0 && <PlainSubject key={e.subject.id} title={subjectLabel(e.subject.id)} value={e.value} items={e.assessments} labelOf={labelOf} open={(id) => setDialog({ kind: "assessment", id })} />)}
              </section>
            ))}
            {view.unattached.length > 0 && (
              <PlainSubject title={t("grades.other")} value={null} items={view.unattached} labelOf={labelOf} open={(id) => setDialog({ kind: "assessment", id })} full />
            )}
            {view.outOfScope.length > 0 && (
              <details className="rounded-xl bg-surface px-4 py-3 shadow-card">
                <summary className="cursor-pointer text-[15px] font-medium md:text-sm">{t("grades.outOfScope")} ({view.outOfScope.length})</summary>
                <p className="mt-1 text-xs text-muted">{t("grades.outOfScopeHint")}</p>
                <ul className="num mt-2 space-y-0.5 font-mono text-xs text-ink-2">{view.outOfScope.map((a) => <li key={a.id}>{a.id}</li>)}</ul>
              </details>
            )}
          </div>
        </>
      )}

      {legacy.length > 0 && (
        <div className="mt-10 space-y-8">
          {legacy.map((s) => (
            <PlainSubject key={s.subjectId} title={s.label || t("grades.other")} value={s.value} items={s.assessments} labelOf={labelOf} open={(id) => setDialog({ kind: "assessment", id })} full={s.subjectId === ""} />
          ))}
        </div>
      )}

      {data && <DetailsDialog target={dialog} view={dialog?.kind === "assessment" && !view?.links.has(dialog.id) ? null : view} data={data} onClose={() => setDialog(null)} onEdit={edit} />}
    </>
  );
}

/** Compact list of stored assessments (S2, free-text subjects, unattached grades). */
function PlainSubject({ title, value, items, labelOf, open, full = false }: {
  title: string; value: number | null; items: readonly StoredAssessment[]; labelOf: (a: StoredAssessment) => DisplayLabel; open: (id: string) => void; full?: boolean;
}) {
  const { t, locale } = useI18n();
  return (
    <section aria-label={title}>
      <GroupLabel action={value !== null ? <p className="text-[13px] text-muted">{t("dash.ue.indicative")} <span className={`num ml-1 text-[15px] font-semibold ${gradeTone(value)}`}>{formatGrade(value, locale)}</span></p> : undefined}>
        <span className="text-[15px] font-semibold text-ink">{title}</span>
      </GroupLabel>
      {!full && <StructureLine items={items} />}
      <Card>
        <ul className="divide-y divide-line">
          {sortForDisplay(items).map((a) => {
            const d = labelOf(a);
            return (
              <li key={a.id}>
                <button type="button" data-testid="assessment-row" aria-label={t("grades.openDetails", { label: d.text })} onClick={() => open(a.id)}
                  className="flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left transition-colors duration-150 hover:bg-hover/60 focus-visible:bg-hover/60 focus-visible:outline-none md:min-h-10">
                  <span data-testid="assessment-label" className="min-w-0 flex-1 break-words text-[15px] md:text-sm" title={d.code ?? undefined}>
                    {full ? fullLabel(d) : d.text} <LabelTag kind={d.kind} />
                  </span>
                  <span className="num w-20 shrink-0 text-right text-[13px] text-muted md:text-xs">{a.coefficient === null ? "" : t("dash.coef", { n: formatGrade(a.coefficient, locale) })}</span>
                  <span className={`num w-16 shrink-0 text-right text-[15px] font-semibold md:text-sm ${gradeTone(a.grade)}`}>{a.status === "graded" ? formatGrade(a.grade, locale) : t("common.none")}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </Card>
    </section>
  );
}

/** Auriga codes in code order (DMA, EXA_1, EXA_2…), manual entries after, newest first. */
function sortForDisplay(list: readonly StoredAssessment[]): StoredAssessment[] {
  const manual = (a: StoredAssessment) => a.id.startsWith("manual:");
  return [...list].sort((a, b) => {
    if (manual(a) !== manual(b)) return manual(a) ? 1 : -1;
    if (manual(a)) return b.updatedAt.localeCompare(a.updatedAt);
    return a.id.localeCompare(b.id, "en", { numeric: true });
  });
}

/** One discreet line under a subject made of Auriga assessments: counts, coefficient total, numbering gaps. */
function StructureLine({ items }: { items: readonly StoredAssessment[] }) {
  const { t, locale } = useI18n();
  const auriga = items.filter((a) => !a.id.startsWith("manual:"));
  if (auriga.length === 0) return null;
  const st = subjectStructure(auriga);
  const parts = [t("structure.counts", { graded: st.graded, pending: st.withoutGrade })];
  if (st.totalState === "reaches_100") parts.push(t("structure.reaches100"));
  else if (st.totalState === "below_100") parts.push(t("structure.below100", { total: formatGrade(st.total, locale) }));
  else if (st.totalState === "above_100") parts.push(t("structure.above100", { total: formatGrade(st.total, locale) }));
  if (st.unknownCoefficients > 0) parts.push(t("structure.unknownCoef", { n: st.unknownCoefficients }));
  const pattern = displayLabel(auriga[0]!, {}, locale).auto?.subject?.pattern ?? null;
  const missing = st.possiblyMissing.map((m) => missingLabel(m, pattern, locale));
  return (
    <p data-testid="structure-line" className="-mt-1 mb-2 px-1 text-[13px] text-muted md:text-xs">
      {parts.join(" · ")}
      {missing.length > 0 && <><br />{t("structure.missing", { list: missing.join(", ") })}</>}
    </p>
  );
}
