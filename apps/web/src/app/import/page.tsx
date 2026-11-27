"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  detectSemester,
  MAX_CSV_BYTES,
  parseAurigaCsv,
  planImport,
  type ChangeKind,
  type ImportPlan,
  type MatchKind,
  type Track,
} from "@epigrades/engine";
import { buttonCls, inputCls, Notice, PageHeader } from "@/components/ui";
import { curriculumFor, sourceFor, subjectLabel } from "@/features/curriculum";
import { formatGrade } from "@/i18n/format";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";
import { getDB } from "@/storage/client";
import { applyImport, getTrack, type ImportSummary, type RowChoice } from "@/storage/repository";
import type { StoredAssessment } from "@/storage/schema";

interface Loaded {
  name: string;
  sha256: string;
  text: string;
}

async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const MATCH_TONE: Record<MatchKind, string> = {
  matched: "bg-good/10 text-good",
  other_track: "bg-subtle text-muted",
  unknown: "bg-warn/10 text-warn",
  other_semester: "bg-bad/10 text-bad",
};

export default function ImportPage() {
  const { t, locale } = useI18n();
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [track, setTrackState] = useState<Track | null>(null);
  const [existing, setExisting] = useState<StoredAssessment[]>([]);
  const [choices, setChoices] = useState<Record<string, RowChoice>>({});
  const [done, setDone] = useState<ImportSummary | null>(null);
  const [busy, setBusy] = useState(false);

  const parsed = useMemo(() => (loaded ? parseAurigaCsv(loaded.text) : null), [loaded]);
  const detection = useMemo(() => (parsed ? detectSemester(parsed) : null), [parsed]);
  const source = detection?.semester ? sourceFor(detection.semester) : null;
  const plan: ImportPlan | null = useMemo(() => {
    if (!parsed || !source || !track) return null;
    return planImport(parsed, source, track, existing.map((a) => ({ id: a.id, grade: a.grade, coefficient: a.coefficient, provenance: a.provenance })));
  }, [parsed, source, track, existing]);

  const ecueOptions = useMemo(() => (source && track ? curriculumFor(source.semester, track)?.curriculum.ues ?? [] : []), [source, track]);
  const kinds = useMemo(() => new Map(plan?.diff.changes.map((c) => [c.id, c]) ?? []), [plan]);

  function initChoices(p: ImportPlan, stored: StoredAssessment[]) {
    const byId = new Map(stored.map((a) => [a.id, a]));
    const c: Record<string, RowChoice> = {};
    for (const r of p.rows) {
      const prev = byId.get(r.id);
      // Keep an association the student made earlier.
      const subjectId = prev?.mapping === "user" && prev.curriculum === p.curriculumRef ? prev.subjectId : r.suggestedSubjectId;
      const kind = p.diff.changes.find((x) => x.id === r.id)?.kind;
      c[r.id] = { subjectId, take: kind !== "conflict_manual" };
    }
    setChoices(c);
  }

  async function onFile(file: File | undefined) {
    setError(null);
    setDone(null);
    setLoaded(null);
    if (!file) return;
    try {
      if (file.size > MAX_CSV_BYTES) throw new Error("import.error.size");
      const text = await file.text();
      const csv = parseAurigaCsv(text);
      if (csv.issues.some((i) => i.code === "HEADER_NOT_FOUND" || i.code === "EMPTY_FILE")) throw new Error("import.error.format");
      const det = detectSemester(csv);
      const src = det.semester ? sourceFor(det.semester) : null;
      if (!src) {
        setError(t("import.error.semester", { s: det.semester ?? "?" }));
        return;
      }
      const stored = await getDB().assessments.toArray();
      const saved = await getTrack(getDB(), src.semester);
      setExisting(stored);
      setTrackState(saved);
      setLoaded({ name: file.name, sha256: await sha256(text), text });
      if (saved) initChoices(planImport(csv, src, saved, stored.map((a) => ({ id: a.id, grade: a.grade, coefficient: a.coefficient, provenance: a.provenance }))), stored);
    } catch (e) {
      const key = e instanceof Error && e.message.startsWith("import.") ? e.message : "import.error.read";
      setError(t(key as MessageKey));
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function chooseTrack(tr: Track) {
    setTrackState(tr);
    if (parsed && source) initChoices(planImport(parsed, source, tr, existing.map((a) => ({ id: a.id, grade: a.grade, coefficient: a.coefficient, provenance: a.provenance }))), existing);
  }

  async function validate() {
    if (!plan || !loaded) return;
    setBusy(true);
    try {
      setDone(await applyImport(getDB(), plan, choices, { name: loaded.name, sha256: loaded.sha256 }));
      setLoaded(null);
    } finally {
      setBusy(false);
    }
  }

  const missing = plan ? plan.diff.changes.filter((c) => c.kind === "missing_from_new" && existing.find((a) => a.id === c.id)?.semester === plan.semester) : [];
  const toReview = plan ? plan.rows.filter((r) => r.match === "unknown" && !choices[r.id]?.subjectId).length : 0;
  const shown: ChangeKind[] = ["new_assessment", "grade_published", "grade_changed", "coefficient_changed", "conflict_manual", "unchanged"];

  return (
    <>
      <PageHeader title={t("import.title")} />
      <div className="space-y-6">
        <section className="rounded-xl border border-line bg-surface p-5">
          <p className="mb-4 text-sm text-ink-2">{t("import.how")}</p>
          <label className={`${buttonCls.primary} cursor-pointer`}>
            {t("import.pick")}
            <input ref={fileRef} type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => void onFile(e.target.files?.[0])} />
          </label>
          <p className="mt-3 text-xs text-muted">{t("import.local")}</p>
        </section>

        {error && <Notice tone="error">{error}</Notice>}

        {done && (
          <Notice>
            <p className="mb-2">{t("import.done", { created: done.created, updated: done.updated, kept: done.keptManual })}</p>
            <Link href="/" className={buttonCls.secondary}>{t("import.seeDashboard")}</Link>
          </Notice>
        )}

        {loaded && parsed && detection && source && (
          <section className="space-y-4 rounded-xl border border-line bg-surface p-5">
            <p className="text-sm font-medium">
              {loaded.name} · {t("import.detected", { n: parsed.rows.length, sem: t(`semester.${source.semester}` as MessageKey), promo: detection.promotion ?? "?" })}
            </p>
            <div>
              <p className="mb-1 text-sm">{t("track.choose")}</p>
              <p className="mb-2 text-xs text-muted">{t("import.trackHint", { pc: detection.trackTokens.PC, pa: detection.trackTokens.PA })} {t("track.chooseHint")}</p>
              <div role="group" aria-label={t("track.label")} className="flex gap-2">
                {(["PC", "PA"] as const).map((tr) => (
                  <button key={tr} type="button" aria-pressed={track === tr} onClick={() => chooseTrack(tr)} className={track === tr ? buttonCls.primary : buttonCls.secondary}>{tr}</button>
                ))}
              </div>
            </div>
          </section>
        )}

        {loaded && plan && (
          <>
            <section aria-labelledby="sum-h" className="rounded-xl border border-line bg-surface p-5">
              <h2 id="sum-h" className="mb-3 text-sm font-medium">{t("import.summary")}</h2>
              <ul className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm md:grid-cols-3">
                {[...shown, "missing_from_new" as const].map((k) => {
                  const n = k === "missing_from_new" ? missing.length : plan.diff.counts[k];
                  return n > 0 ? <li key={k}><span className="num font-semibold">{n}</span> <span className="text-muted">{t(`import.count.${k}` as MessageKey)}</span></li> : null;
                })}
              </ul>
              {plan.diff.duplicatesInFile.length > 0 && <p className="mt-3 text-xs text-warn">{t("import.duplicates", { n: plan.diff.duplicatesInFile.length })}</p>}
              {parsed!.issues.filter((i) => i.code !== "DUPLICATE_CODE").length > 0 && (
                <ul className="mt-3 text-xs text-warn">
                  {parsed!.issues.filter((i) => i.code !== "DUPLICATE_CODE").map((i) => <li key={`${i.code}-${i.line}`}>L{i.line} · {i.code}{i.detail ? ` (${i.detail})` : ""}</li>)}
                </ul>
              )}
            </section>

            <section className="overflow-hidden rounded-xl border border-line bg-surface">
              <ul className="divide-y divide-line">
                {plan.rows.map((r) => {
                  const change = kinds.get(r.id);
                  const c = choices[r.id] ?? { subjectId: r.suggestedSubjectId, take: true };
                  const set = (patch: Partial<RowChoice>) => setChoices((all) => ({ ...all, [r.id]: { ...c, ...patch } }));
                  const isValueChange = change && ["grade_published", "grade_changed", "coefficient_changed"].includes(change.kind);
                  return (
                    <li key={r.id} className="grid gap-2 px-4 py-3 md:grid-cols-[1fr_auto_minmax(0,18rem)] md:items-center md:gap-4">
                      <div className="min-w-0">
                        <p className="num truncate font-mono text-[13px]" title={r.id}>{r.id.split("_").slice(5).join("_") || r.id}</p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                          <span className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${MATCH_TONE[r.match]}`}>{t(`import.match.${r.match}` as MessageKey)}</span>
                          {change && change.kind !== "missing_from_new" && <span>{t(`import.change.${change.kind}` as MessageKey)}</span>}
                          <span>· {r.examType}</span>
                        </p>
                      </div>
                      <p className="num text-sm md:text-right">
                        <span className="font-semibold">{r.status === "graded" ? formatGrade(r.grade, locale) : <span className="font-normal text-muted">{r.rawGrade ?? t("import.pending")}</span>}</span>
                        <span className="text-muted"> · {t("import.col.coef")} {r.coefficient === null ? "?" : formatGrade(r.coefficient, locale)}</span>
                      </p>
                      <div className="space-y-1.5">
                        <select aria-label={`${t("import.col.ecue")} ${r.id}`} className={`${inputCls} py-1.5 text-[13px]`} value={c.subjectId ?? ""} onChange={(e) => set({ subjectId: e.target.value || null })}>
                          <option value="">{t("import.notAttached")}</option>
                          {ecueOptions.map((u) => (
                            <optgroup key={u.id} label={u.name}>
                              {u.subjects.map((s) => <option key={s.id} value={s.id}>{subjectLabel(s.id)}</option>)}
                            </optgroup>
                          ))}
                        </select>
                        {isValueChange && change.before && (
                          <label className="flex items-start gap-2 text-xs">
                            <input type="checkbox" checked={c.take} onChange={(e) => set({ take: e.target.checked })} className="mt-0.5 accent-[var(--accent)]" />
                            {t("import.apply", { before: formatGrade(change.before.grade, locale), after: formatGrade(r.grade, locale) })}
                          </label>
                        )}
                        {change?.kind === "conflict_manual" && change.before && (
                          <label className="flex items-start gap-2 rounded bg-warn/5 p-1.5 text-xs">
                            <input type="checkbox" checked={c.take} onChange={(e) => set({ take: e.target.checked })} className="mt-0.5 accent-[var(--accent)]" />
                            {t("import.keepManual", { before: formatGrade(change.before.grade, locale), after: formatGrade(r.grade, locale) })}
                          </label>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            {missing.length > 0 && (
              <Notice title={t("import.count.missing_from_new")}>
                <p className="mb-1">{t("import.missingList")}</p>
                <ul className="num font-mono text-xs">{missing.map((m) => <li key={m.id}>{m.id}</li>)}</ul>
              </Notice>
            )}

            <div className="sticky bottom-20 flex flex-wrap items-center justify-end gap-3 rounded-xl border border-line bg-surface/95 p-3 backdrop-blur md:bottom-4">
              {toReview > 0 && <p className="flex-1 text-sm text-warn">{t("import.needsReview", { n: toReview })}</p>}
              <button type="button" className={buttonCls.primary} disabled={busy} onClick={() => void validate()}>{t("import.validate")}</button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
