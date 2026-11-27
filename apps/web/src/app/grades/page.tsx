"use client";

import { useId, useState, type FormEvent } from "react";
import type { AssessmentStatus } from "@epigrades/engine";
import { buttonCls, gradeTone, inputCls, PageHeader } from "@/components/ui";
import { useLiveQuery } from "dexie-react-hooks";
import { curriculumFor, semesters } from "@/features/curriculum";
import { summariseBySubject } from "@/features/subjects";
import { useAssessments } from "@/features/useAssessments";
import { formatGrade, parseUserNumber } from "@/i18n/format";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";
import { getDB } from "@/storage/client";
import { deleteAssessment, saveManual } from "@/storage/repository";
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
  const [draft, setDraft] = useState<Draft>(empty);
  const [errors, setErrors] = useState<Errors>({});
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const ids = { subject: useId(), label: useId(), status: useId(), grade: useId(), coef: useId(), subjects: useId(), ecue: useId() };

  const subjects = list ? summariseBySubject(list) : [];
  const freeSubjects = subjects.filter((s) => s.label === s.subjectId);
  // ECUEs of the tracks the student has chosen (one group per semester).
  const ecueGroups = useLiveQuery(async () => {
    const groups = [];
    for (const sem of semesters) {
      const v = (await getDB().meta.get(`track:${sem}`))?.value;
      if (v !== "PC" && v !== "PA") continue;
      const c = curriculumFor(sem, v);
      if (c) groups.push({ semester: sem, ref: c.ref, ues: c.curriculum.ues });
    }
    return groups;
  }, []) ?? [];
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const v = validate(draft);
    setErrors(v.errors);
    if (Object.keys(v.errors).length > 0 || saving) return;
    setSaving(true);
    try {
    const group = draft.ecue ? ecueGroups.find((g) => draft.ecue.startsWith(`${g.semester}.`)) : undefined;
    await saveManual(getDB(), {
      ...(draft.id ? { id: draft.id } : {}),
      curriculum: group?.ref ?? null,
      semester: group?.semester ?? null,
      subjectId: draft.ecue || draft.subject.trim(),
      label: draft.label.trim(),
      coefficient: v.coefficient,
      status: draft.status,
      grade: draft.status === "graded" ? v.grade : null,
    });
    setDraft({ ...empty, subject: draft.subject, ecue: draft.ecue });
    } finally {
      setSaving(false);
    }
  }

  function edit(a: StoredAssessment) {
    setErrors({});
    const isEcue = a.semester !== null && a.subjectId !== null;
    setDraft({
      id: a.id,
      ecue: isEcue ? (a.subjectId ?? "") : "",
      subject: isEcue ? "" : (a.subjectId ?? ""),
      label: a.label,
      status: a.status,
      grade: a.grade === null ? "" : String(a.grade),
      coefficient: a.coefficient === null ? "" : String(a.coefficient),
    });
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
      <PageHeader title={t("grades.title")} />

      <form onSubmit={submit} noValidate className="mb-10 rounded-xl border border-line bg-surface p-4 md:p-5">
        <h2 className="mb-4 text-sm font-medium">{draft.id ? t("common.edit") : t("grades.add")}</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
          {ecueGroups.length > 0 && (
            <div className="col-span-2 md:col-span-6">
              <label htmlFor={ids.ecue} className="mb-1 block text-xs text-muted">{t("grades.ecue")}</label>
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
            <label htmlFor={ids.subject} className="mb-1 block text-xs text-muted">{t("grades.subject")}</label>
            <input id={ids.subject} list={ids.subjects} className={inputCls} value={draft.subject} onChange={(e) => set({ subject: e.target.value })} aria-invalid={!!errors.subject} aria-describedby={errors.subject ? "subject-err" : undefined} autoComplete="off" />
            <datalist id={ids.subjects}>{freeSubjects.map((s) => <option key={s.subjectId} value={s.subjectId} />)}</datalist>
            {err("subject")}
          </div>
          <div className="col-span-2 md:col-span-2">
            <label htmlFor={ids.label} className="mb-1 block text-xs text-muted">{t("grades.label")}</label>
            <input id={ids.label} className={inputCls} value={draft.label} onChange={(e) => set({ label: e.target.value })} aria-invalid={!!errors.label} aria-describedby={errors.label ? "label-err" : undefined} />
            {err("label")}
          </div>
          <div className="col-span-2 md:col-span-2">
            <label htmlFor={ids.status} className="mb-1 block text-xs text-muted">{t("grades.status")}</label>
            <select id={ids.status} className={inputCls} value={draft.status} onChange={(e) => set({ status: e.target.value as AssessmentStatus })}>
              {STATUSES.map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={ids.grade} className="mb-1 block text-xs text-muted">{t("grades.grade")}</label>
            <input id={ids.grade} inputMode="decimal" className={`${inputCls} num`} value={draft.grade} disabled={draft.status !== "graded"} onChange={(e) => set({ grade: e.target.value })} aria-invalid={!!errors.grade} aria-describedby={errors.grade ? "grade-err" : undefined} />
            {err("grade")}
          </div>
          <div>
            <label htmlFor={ids.coef} className="mb-1 block text-xs text-muted">{t("grades.coefficient")}</label>
            <input id={ids.coef} inputMode="decimal" className={`${inputCls} num`} value={draft.coefficient} onChange={(e) => set({ coefficient: e.target.value })} aria-invalid={!!errors.coefficient} aria-describedby={errors.coefficient ? "coefficient-err" : undefined} />
            {err("coefficient")}
          </div>
          <div className="col-span-2 flex items-end gap-2 md:col-span-4 md:justify-end">
            {draft.id && <button type="button" className={buttonCls.secondary} onClick={() => setDraft(empty)}>{t("common.cancel")}</button>}
            <button type="submit" disabled={saving} className={`${buttonCls.primary} w-full md:w-auto`}>{t("common.save")}</button>
          </div>
        </div>
      </form>

      {list && list.length === 0 && <p className="text-sm text-muted">{t("grades.empty")}</p>}

      <div className="space-y-6">
        {subjects.map((s) => (
          <section key={s.subjectId} aria-label={s.label} className="overflow-hidden rounded-xl border border-line bg-surface">
            <header className="flex items-baseline justify-between gap-3 border-b border-line bg-subtle/60 px-4 py-2.5">
              <h2 className="truncate text-sm font-medium">{s.label || t("dash.unattached.title")}</h2>
              <p className="text-xs text-muted">
                {t("grades.average")} <span className={`num ml-1 text-sm font-semibold ${gradeTone(s.value)}`}>{formatGrade(s.value, locale)}</span>
              </p>
            </header>
            <ul className="divide-y divide-line">
              {s.assessments.map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{a.label}</p>
                    <p className="text-xs text-muted">
                      {t(`status.${a.status}`)} · {t("grades.coefficient").toLowerCase()} <span className="num">{a.coefficient === null ? t("grades.unknownCoef") : formatGrade(a.coefficient, locale)}</span> · {t(`provenance.${a.provenance}`)}
                    </p>
                  </div>
                  <p className={`num w-12 text-right text-sm font-semibold ${gradeTone(a.grade)}`}>{a.status === "graded" ? formatGrade(a.grade, locale) : t("common.none")}</p>
                  <div className="flex shrink-0 gap-1">
                    <button type="button" className={buttonCls.ghost} onClick={() => edit(a)}>{t("common.edit")}</button>
                    {confirmDelete === a.id ? (
                      <button type="button" className={`${buttonCls.ghost} text-bad`} onClick={() => { void deleteAssessment(getDB(), a.id); setConfirmDelete(null); }}>
                        {t("common.delete")} ?
                      </button>
                    ) : (
                      <button type="button" className={buttonCls.ghost} onClick={() => setConfirmDelete(a.id)}>{t("common.delete")}</button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
