"use client";

import { useId, useState, type FormEvent } from "react";
import { missingLabel, subjectStructure, type AssessmentStatus } from "@epigrades/engine";
import { buttonCls, Card, gradeTone, GroupLabel, inputCls, labelCls, PageHeader, PageSkeleton } from "@/components/ui";
import { useLiveQuery } from "dexie-react-hooks";
import { curriculumFor, semesters } from "@/features/curriculum";
import { summariseBySubject } from "@/features/subjects";
import { useAssessments } from "@/features/useAssessments";
import { formatGrade, parseUserNumber } from "@/i18n/format";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";
import { getDB } from "@/storage/client";
import { deleteAssessment, getCustomLabels, saveManual, setCustomLabel } from "@/storage/repository";
import { displayLabel, fullLabel, type DisplayLabel } from "@/features/assessmentLabel";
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
  const [draft, setDraft] = useState<Draft>(empty);
  const [errors, setErrors] = useState<Errors>({});
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [openDetails, setOpenDetails] = useState<string | null>(null);
  const custom = useLiveQuery(() => getCustomLabels(getDB()), []) ?? {};
  const labelOf = (a: StoredAssessment) => displayLabel(a, custom, locale);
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

      <form onSubmit={submit} noValidate className="mb-10 rounded-xl bg-surface p-4 shadow-card md:p-5">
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
            {draft.id && <button type="button" className={buttonCls.secondary} onClick={() => setDraft(empty)}>{t("common.cancel")}</button>}
            <button type="submit" disabled={saving} className={`${buttonCls.primary} w-full md:w-auto`}>{t("common.save")}</button>
          </div>
        </div>
      </form>

      {!list && <PageSkeleton label={t("common.loading")} />}
      {list && list.length === 0 && <p className="px-1 text-sm text-muted">{t("grades.empty")}</p>}

      <div className="space-y-8">
        {subjects.map((s) => (
          <section key={s.subjectId} aria-label={s.label}>
            <GroupLabel action={<p className="text-[13px] text-muted">{t("grades.average")} <span className={`num ml-1 text-[15px] font-semibold ${gradeTone(s.value)}`}>{formatGrade(s.value, locale)}</span></p>}>
              <span className="text-[15px] font-semibold text-ink">{s.label || t("dash.unattached.title")}</span>
            </GroupLabel>
            {s.subjectId !== "" && <StructureLine items={s.assessments} />}
            <Card>
              <ul className="divide-y divide-line">
                {sortForDisplay(s.assessments).map((a) => {
                  const d = labelOf(a);
                  const open = openDetails === a.id;
                  return (
                  <li key={a.id} className="py-2 pl-4 pr-2">
                    <div className="flex items-center gap-2 md:gap-3">
                    <div className="min-w-0 flex-1 py-1">
                      <p className="truncate text-[15px] md:text-sm" title={d.code ?? undefined}>{s.subjectId === "" ? fullLabel(d) : d.text}</p>
                      <p className="text-[13px] text-muted md:text-xs">
                        {t(`status.${a.status}`)} · {a.coefficient === null ? t("grades.unknownCoef") : <span className="num">{t("dash.coef", { n: formatGrade(a.coefficient, locale) })}</span>}
                        {kindHint(d) && <> · <span className={d.kind === "unknown" ? "text-warn" : undefined}>{t(kindHint(d)!)}</span></>}
                        {" · "}
                        <button type="button" className="underline decoration-line underline-offset-2 hover:text-ink" aria-expanded={open} aria-controls={`det-${a.id}`} onClick={() => setOpenDetails(open ? null : a.id)}>
                          {t(open ? "label.hideDetails" : "label.details")}
                        </button>
                      </p>
                    </div>
                    <p className={`num w-12 shrink-0 text-right text-[15px] font-semibold ${gradeTone(a.grade)}`}>{a.status === "graded" ? formatGrade(a.grade, locale) : t("common.none")}</p>
                    <div className="flex shrink-0">
                      <button type="button" className={buttonCls.ghost} onClick={() => edit(a)}>{t("common.edit")}</button>
                      {confirmDelete === a.id ? (
                        <button type="button" className={`${buttonCls.ghost} font-medium text-bad hover:text-bad`} onClick={() => { void deleteAssessment(getDB(), a.id); setConfirmDelete(null); }}>
                          {t("common.delete")} ?
                        </button>
                      ) : (
                        <button type="button" className={buttonCls.ghost} onClick={() => setConfirmDelete(a.id)}>{t("common.delete")}</button>
                      )}
                    </div>
                    </div>
                    {open && <Details id={`det-${a.id}`} a={a} d={d} />}
                  </li>
                  );
                })}
              </ul>
            </Card>
          </section>
        ))}
      </div>
    </>
  );
}

function kindHint(d: DisplayLabel): MessageKey | null {
  if (d.kind === "probable") return "label.probable";
  if (d.kind === "unknown") return "label.unknown";
  if (d.kind === "custom") return "label.custom";
  return null;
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

function Details({ id, a, d }: { id: string; a: StoredAssessment; d: DisplayLabel }) {
  const { t } = useI18n();
  const row = (k: MessageKey, v: React.ReactNode) => (
    <div className="grid grid-cols-[7.5rem_1fr] gap-2 md:grid-cols-[9rem_1fr]">
      <dt className="text-muted">{t(k)}</dt>
      <dd className="min-w-0 break-words">{v}</dd>
    </div>
  );
  const auto = d.auto;
  return (
    <dl id={id} data-testid="assessment-details" className="mb-1 mt-1 space-y-1 rounded-lg bg-canvas px-3 py-2 text-[13px] md:text-xs">
      {d.code && row("label.code", <code className="font-mono break-all">{d.code}</code>)}
      {auto && row("label.auto", auto.confidence === "unknown" ? t("label.auto.unknown") : t("label.auto.probable", { text: auto.short }))}
      {auto?.subject && row("label.subject", t("label.subject.probable", { name: auto.subject.name, pattern: auto.subject.pattern }))}
      {auto && auto.sources.length > 0 && row("label.source", auto.sources.map((s) => s.note ?? s.document).join(" "))}
      {row("label.data", t(`provenance.${a.provenance}`))}
      {d.kind === "custom" && (
        <div className="pt-1">
          <button type="button" className="underline underline-offset-2 hover:text-ink" onClick={() => void setCustomLabel(getDB(), a.id, null)}>{t("label.reset")}</button>
        </div>
      )}
    </dl>
  );
}
