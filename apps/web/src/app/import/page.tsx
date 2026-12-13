"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  detectSemester,
  findOfficialEvaluation,
  getReferential,
  linkAurigaRows,
  MAX_CSV_BYTES,
  parseAurigaCsv,
  planImport,
  type ChangeKind,
  type ImportPlan,
  type LinkKind,
  type Track,
} from "@epigrades/engine";
import { Badge, buttonCls, Card, inputCls, Notice, PageHeader } from "@/components/ui";
import { TutorialVideo } from "@/components/TutorialVideo";
import { curriculumFor, sourceFor, subjectLabel } from "@/features/curriculum";
import { describeAssessment, shortSubjectName } from "@epigrades/engine";
import { LabelTag } from "@/components/LabelTag";
import { formatGrade } from "@/i18n/format";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";
import { getDB } from "@/storage/client";
import { applyImport, type ImportSummary, type RowChoice } from "@/storage/repository";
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

/** D11: PC only. PA rows are flagged out of scope and never attached. */
const TRACK: Track = "PC";

const LINK_TONE: Record<LinkKind, "good" | "neutral" | "warn" | "bad"> = {
  confirmed: "good",
  twin_order: "good",
  declared: "good",
  deduced: "good",
  proposed: "warn",
  contradiction: "warn",
  out_of_scope: "neutral",
  information_only: "neutral",
  unknown: "warn",
};

export default function ImportPage() {
  const { t, locale } = useI18n();
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [confirmLinks, setConfirmLinks] = useState<Set<string>>(new Set());
  const [existing, setExisting] = useState<StoredAssessment[]>([]);
  const [choices, setChoices] = useState<Record<string, RowChoice>>({});
  const [done, setDone] = useState<ImportSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  const parsed = useMemo(() => (loaded ? parseAurigaCsv(loaded.text) : null), [loaded]);
  const detection = useMemo(() => (parsed ? detectSemester(parsed) : null), [parsed]);
  const source = detection?.semester ? sourceFor(detection.semester) : null;
  const plan: ImportPlan | null = useMemo(() => {
    if (!parsed || !source) return null;
    return planImport(parsed, source, TRACK, existing.map((a) => ({ id: a.id, grade: a.grade, coefficient: a.coefficient, provenance: a.provenance })));
  }, [parsed, source, existing]);
  const referential = source ? getReferential(source.semester) : null;

  const ecueOptions = useMemo(() => (source ? curriculumFor(source.semester, TRACK)?.curriculum.ues ?? [] : []), [source]);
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
      setExisting(stored);
      setConfirmLinks(new Set()); // proposals are never pre-ticked
      setLoaded({ name: file.name, sha256: await sha256(text), text });
      initChoices(planImport(csv, src, TRACK, stored.map((a) => ({ id: a.id, grade: a.grade, coefficient: a.coefficient, provenance: a.provenance }))), stored);
    } catch (e) {
      const key = e instanceof Error && e.message.startsWith("import.") ? e.message : "import.error.read";
      setError(t(key as MessageKey));
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function validate() {
    if (!plan || !loaded) return;
    setBusy(true);
    try {
      setDone(await applyImport(getDB(), plan, choices, { name: loaded.name, sha256: loaded.sha256 }, [...confirmLinks]));
      setLoaded(null);
    } finally {
      setBusy(false);
    }
  }

  const missing = plan ? plan.diff.changes.filter((c) => c.kind === "missing_from_new" && existing.find((a) => a.id === c.id)?.semester === plan.semester) : [];
  // Whole export at once: the deduction rule looks at the other rows of each ECUE.
  const rowLinks = plan && referential ? linkAurigaRows(plan.rows, referential) : null;
  const linkOf = (id: string) => rowLinks?.get(id) ?? null;
  const toReview = plan ? plan.rows.filter((r) => r.match === "unknown" && !choices[r.id]?.subjectId && linkOf(r.id)?.kind !== "out_of_scope").length : 0;
  const shown: ChangeKind[] = ["new_assessment", "grade_published", "grade_changed", "coefficient_changed", "conflict_manual", "unchanged"];

  return (
    <>
      <PageHeader title={t("import.title")} subtitle={t("import.subtitle")} />
      <div className="space-y-6">
        <Card aria-labelledby="how-h" className="overflow-hidden">
          <div className="grid gap-0 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
            <div className="p-3 lg:p-4 lg:pr-0">
              <TutorialVideo />
            </div>
            <div className="px-5 pb-5 pt-2 lg:py-5">
              <h2 id="how-h" className="mb-3 text-[15px] font-semibold">{t("import.how.title")}</h2>
              <ol className="space-y-3">
                {(["import.step1", "import.step2", "import.step3"] as const).map((k, i) => (
                  <li key={k} className="flex gap-3 text-[15px] leading-snug text-ink-2 md:text-sm">
                    <span aria-hidden className="num flex size-6 shrink-0 items-center justify-center rounded-full bg-hover text-xs font-semibold text-ink">{i + 1}</span>
                    <span className="pt-0.5">{t(k)}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </Card>

        <label
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); void onFile(e.dataTransfer.files?.[0]); }}
          className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-8 text-center outline-accent transition-colors has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 duration-150 ${dragging ? "border-accent bg-accent/5" : "border-line bg-surface hover:border-faint"}`}
        >
          <svg aria-hidden viewBox="0 0 24 24" className="size-7 text-muted" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M12 18v-6m0 0-2.5 2.5M12 12l2.5 2.5" />
          </svg>
          <span className={buttonCls.primary}>{t("import.pick")}</span>
          <span className="hidden text-[13px] text-muted md:block">{t("import.drop")}</span>
          <span className="text-xs text-muted">{t("import.local")}</span>
          <input ref={fileRef} type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => void onFile(e.target.files?.[0])} />
        </label>

        {error && <Notice tone="error">{error}</Notice>}

        {done && (
          <Notice tone="success">
            <p className="mb-2">{t("import.done", { created: done.created, updated: done.updated, kept: done.keptManual })}</p>
            {done.simulationsReplaced > 0 && <p className="mb-2">{t("import.simsReplaced", { n: done.simulationsReplaced })}</p>}
            <Link href="/" className={buttonCls.secondary}>{t("import.seeDashboard")}</Link>
          </Notice>
        )}

        {loaded && parsed && detection && source && (
          <Card className="space-y-4 p-5">
            <p className="text-[15px] font-medium">
              {loaded.name} · {t("import.detected", { n: parsed.rows.length, sem: t(`semester.${source.semester}` as MessageKey), promo: detection.promotion ?? "?" })}
            </p>
            <p className="text-xs text-muted">{t("import.trackHint", { pc: detection.trackTokens.PC, pa: detection.trackTokens.PA })} {t("import.pcOnly")}</p>
          </Card>
        )}

        {loaded && plan && (
          <>
            <Card aria-labelledby="sum-h" className="p-5">
              <h2 id="sum-h" className="mb-3 text-[15px] font-semibold">{t("import.summary")}</h2>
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
            </Card>

            <Card className="overflow-hidden">
              <ul className="divide-y divide-line">
                {plan.rows.map((r) => {
                  const change = kinds.get(r.id);
                  const c = choices[r.id] ?? { subjectId: r.suggestedSubjectId, take: true };
                  const set = (patch: Partial<RowChoice>) => setChoices((all) => ({ ...all, [r.id]: { ...c, ...patch } }));
                  const isValueChange = change && ["grade_published", "grade_changed", "coefficient_changed"].includes(change.kind);
                  const link = linkOf(r.id);
                  const proposed = link?.kind === "proposed" && link.officialKey && referential ? findOfficialEvaluation(referential, link.officialKey)?.evaluation : undefined;
                  return (
                    <li key={r.id} className="grid gap-2 px-4 py-3.5 md:grid-cols-[1fr_auto_minmax(0,18rem)] md:items-center md:gap-4">
                      <div className="min-w-0">
                        {(() => {
                          const d = describeAssessment(r.id, locale);
                          return d.confidence !== "unknown" || d.short !== d.local ? (
                            <p className="break-words text-sm font-medium">{d.subject ? `${shortSubjectName(d.subject.name)} — ${d.short}` : d.short} <LabelTag kind={d.confidence} /></p>
                          ) : null;
                        })()}
                        <p className="num truncate font-mono text-[13px] text-ink-2" title={r.id}>{r.id.split("_").slice(5).join("_") || r.id}</p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                          {link ? <Badge tone={LINK_TONE[link.kind]}>{t(`import.link.${link.kind}` as MessageKey)}</Badge>
                            : <Badge tone={r.match === "matched" ? "good" : r.match === "other_track" ? "neutral" : "warn"}>{t(r.match === "other_track" ? "import.link.out_of_scope" : (`import.match.${r.match}` as MessageKey))}</Badge>}
                          {change && change.kind !== "missing_from_new" && <span>{t(`import.change.${change.kind}` as MessageKey)}</span>}
                          <span>· {r.examType}</span>
                        </p>
                      </div>
                      <p className="num text-sm md:text-right">
                        <span className="font-semibold">{r.status === "graded" ? formatGrade(r.grade, locale) : <span className="font-normal text-muted">{r.rawGrade ?? t("import.pending")}</span>}</span>
                        <span className="text-muted"> · {t("import.col.coef")} {r.coefficient === null ? "?" : formatGrade(r.coefficient, locale)}</span>
                      </p>
                      <div className="space-y-1.5">
                        {proposed && (
                          <label className="flex min-h-11 items-start gap-2 rounded-lg bg-warn/8 p-2 text-[13px] md:min-h-0">
                            <input type="checkbox" checked={confirmLinks.has(r.id)} className="mt-0.5 size-4 accent-[var(--accent)]"
                              onChange={(e) => setConfirmLinks((prev) => { const n = new Set(prev); if (e.target.checked) n.add(r.id); else n.delete(r.id); return n; })} />
                            {t("import.confirmLink", { label: proposed.description || proposed.label, w: formatGrade(proposed.weightPct, locale) })}
                          </label>
                        )}
                        {link?.kind !== "out_of_scope" && r.match !== "other_track" && <select aria-label={`${t("import.col.ecue")} ${r.id}`} className={inputCls} value={c.subjectId ?? ""} onChange={(e) => set({ subjectId: e.target.value || null })}>
                          <option value="">{t("import.notAttached")}</option>
                          {ecueOptions.map((u) => (
                            <optgroup key={u.id} label={u.name}>
                              {u.subjects.map((s) => <option key={s.id} value={s.id}>{subjectLabel(s.id)}</option>)}
                            </optgroup>
                          ))}
                        </select>}
                        {isValueChange && change.before && (
                          <label className="flex min-h-11 items-start gap-2 py-1 text-[13px] md:min-h-0">
                            <input type="checkbox" checked={c.take} onChange={(e) => set({ take: e.target.checked })} className="mt-0.5 size-4 accent-[var(--accent)]" />
                            {t("import.apply", { before: formatGrade(change.before.grade, locale), after: formatGrade(r.grade, locale) })}
                          </label>
                        )}
                        {change?.kind === "conflict_manual" && change.before && (
                          <label className="flex items-start gap-2 rounded-lg bg-warn/8 p-2 text-[13px]">
                            <input type="checkbox" checked={c.take} onChange={(e) => set({ take: e.target.checked })} className="mt-0.5 size-4 accent-[var(--accent)]" />
                            {t("import.keepManual", { before: formatGrade(change.before.grade, locale), after: formatGrade(r.grade, locale) })}
                          </label>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>

            {missing.length > 0 && (
              <Notice tone="warning" title={t("import.count.missing_from_new")}>
                <p className="mb-1">{t("import.missingList")}</p>
                <ul className="num font-mono text-xs">{missing.map((m) => <li key={m.id}>{m.id}</li>)}</ul>
              </Notice>
            )}

            <div className="sticky bottom-[calc(4.25rem+env(safe-area-inset-bottom))] flex flex-wrap items-center justify-end gap-3 rounded-xl bg-surface/95 p-3 shadow-pop backdrop-blur-md md:bottom-4">
              {toReview > 0 && <p className="flex-1 text-sm text-warn">{t("import.needsReview", { n: toReview })}</p>}
              <button type="button" className={buttonCls.primary} disabled={busy} onClick={() => void validate()}>{t("import.validate")}</button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
