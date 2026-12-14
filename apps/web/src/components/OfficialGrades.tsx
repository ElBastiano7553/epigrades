"use client";

/*
 * "Mes notes" for a semester with an official referential (design V2 §5.2):
 * compact rows per ECUE, everything else in the details window.
 */
import { useId, useState, type FormEvent, type ReactNode } from "react";
import {
  computeEcue,
  listedEvaluations,
  requiredFor,
  type EcueComputation,
  type EvaluationView,
  type OfficialRequired,
  type RequiredReading,
  type ResolvedLink,
} from "@epigrades/engine";
import { buttonCls, Card, gradeTone, inputCls, labelCls, Sheet } from "@/components/ui";
import { LabelTag } from "@/components/LabelTag";
import { displayLabel, fullLabel } from "@/features/assessmentLabel";
import type { EcueView, SemesterOfficialView } from "@/features/official";
import { officialEvalLabel } from "@/features/officialLabels";
import type { OfficialDataWithLabels } from "@/features/useOfficialData";
import { subjectLabel } from "@/features/curriculum";
import { toReal } from "@/storage/official";
import { formatGrade, formatRequired, parseUserNumber } from "@/i18n/format";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";
import { getDB } from "@/storage/client";
import { cancelLinkDecision, confirmLink, deleteSimulation, rejectLink, saveSimulation } from "@/storage/official";
import { deleteAssessment, setCustomLabel } from "@/storage/repository";
import type { StoredAssessment } from "@/storage/schema";

export type DialogTarget = { kind: "official"; subjectId: string; key: string } | { kind: "assessment"; id: string };

type Tag = "simulated" | "retake" | "toConfirm" | "contradiction" | "toCheck" | "weightUnknown" | "notCounted";
const TAG_TONE: Record<Tag, string> = {
  simulated: "bg-accent/10 text-accent",
  retake: "bg-hover text-muted",
  toConfirm: "bg-warn/10 text-warn",
  contradiction: "bg-warn/10 text-warn",
  toCheck: "bg-warn/10 text-warn",
  weightUnknown: "bg-hover text-muted",
  notCounted: "bg-hover text-muted",
};

// Q4: a proposed link (OBM, NUM) stays visible, excluded until the student confirms it.
function unlinkedTag(l: { kind: string; effective: boolean; decision: string | null } | undefined): Tag {
  if (l?.kind === "manual") return "notCounted";
  if (l?.kind === "proposed" && l.decision === null) return "toConfirm";
  return "toCheck";
}

export function StateTag({ tag }: { tag: Tag }) {
  const { t } = useI18n();
  return (
    <span data-tag={tag} title={t(`tag.${tag}.help` as MessageKey)} className={`inline-flex items-center whitespace-nowrap rounded px-1 py-px align-[1px] text-[11px] font-medium leading-4 ${TAG_TONE[tag]}`}>
      {t(`tag.${tag}` as MessageKey)}
      <span className="sr-only"> — {t(`tag.${tag}.help` as MessageKey)}</span>
    </span>
  );
}

const weightText = (w: number | null, t: ReturnType<typeof useI18n>["t"], locale: "fr" | "en") =>
  w === null ? t("tag.weightUnknown") : t("eval.weight", { n: formatGrade(w, locale) });

/** Header lines of an ECUE: average (or why there is none), guarantee, blocked reason, threshold. */
export function EcueStatusLines({ e, compact = false }: { e: EcueView; compact?: boolean }) {
  const { t, locale } = useI18n();
  const c = e.comp;
  if (!c) return null;
  const lines: ReactNode[] = [];
  if (c.status === "secured")
    lines.push(<span key="s" data-ecue-status="secured" className="font-medium text-good">✓ {t("ecue.secured")}<span className="font-normal text-muted"> · {t("ecue.securedNote")}</span></span>);
  if (c.status === "unreachable")
    lines.push(<span key="u" data-ecue-status="unreachable" className="text-bad">{t("ecue.unreachable")}<span className="text-muted"> {t("ecue.unreachableNote")}</span></span>);
  if (c.blocked && !compact) lines.push(<span key="b" data-blocked={c.blocked}>{t(`ecue.blocked.${c.blocked}` as MessageKey)}</span>);
  if (c.notCounted.length > 0 && c.average.value !== null && !compact) {
    lines.push(<span key="n">{t("ecue.notCounted", { list: c.notCounted.map((id) => id.split("_").slice(5).join("_") || id).join(", ") })}</span>);
  }
  // Note seuil (owner, 2026-12-14): compared with the ECUE final average, real grades only.
  const th = c.threshold;
  if (th) {
    const n = formatGrade(th.value, locale);
    if (th.status === "below" || th.status === "unreachable")
      lines.push(<span key="th" data-threshold={th.status} className="font-medium text-bad">{t(`ecue.threshold.${th.status}`, { n })}</span>);
    else if (!compact) lines.push(<span key="th" data-threshold={th.status}>{t(`ecue.threshold.${th.status}`, { n })}</span>);
    if (th.simulatedBelow && th.status !== "below" && th.status !== "unreachable")
      lines.push(<span key="ths" data-threshold-simulated="below" className="text-bad">{t("ecue.threshold.simulatedBelow", { n })} <StateTag tag="simulated" /></span>);
  } else if (e.official?.threshold && e.official.threshold.value > 0 && !compact)
    lines.push(<span key="th">{t("ecue.threshold.unavailable", { n: formatGrade(e.official.threshold.value, locale) })}</span>);
  if (lines.length === 0) return null;
  return <p className="mb-2 space-y-0.5 px-1 text-[13px] leading-snug text-muted md:text-xs">{lines.map((l, i) => <span key={i} className="block">{l}</span>)}</p>;
}

export function AverageLabel({ c }: { c: EcueComputation }) {
  const { t, locale } = useI18n();
  if (c.average.reason === "unknown_weights") return <span className="text-[13px] text-muted">{t("ecue.avg.unknownWeights")}</span>;
  if (c.average.reason === "information_only") return null;
  if (c.simulatedAverage !== null) {
    // Simulations count like real grades in the shown average, always tagged (owner, 2026-12-13).
    return (
      <span className="text-[13px] text-muted">
        {t("ecue.avg.simulated")}{" "}
        <span data-testid="ecue-average" data-simulated="true" className={`num ml-1 text-[15px] font-semibold ${gradeTone(c.simulatedAverage)}`}>{formatGrade(c.simulatedAverage, locale)}</span>{" "}
        <StateTag tag="simulated" />
        {c.average.value !== null && <span data-testid="ecue-average-real" className="ml-1.5 whitespace-nowrap">· {t("ecue.avg.realOnly", { x: formatGrade(c.average.value, locale) })}</span>}
      </span>
    );
  }
  if (c.average.value === null) return <span className="text-[13px] text-muted">{t("ecue.avg.none")}</span>;
  return (
    <span className="text-[13px] text-muted">
      {t(c.average.final ? "ecue.avg.final" : "ecue.avg.provisional")}{" "}
      <span data-testid="ecue-average" className={`num ml-1 text-[15px] font-semibold ${gradeTone(c.average.value)}`}>{formatGrade(c.average.value, locale)}</span>
    </span>
  );
}

/** One ECUE in "Mes notes": header + compact rows. */
export function EcueSection({ e, data, view, open }: { e: EcueView; data: OfficialDataWithLabels; view: SemesterOfficialView; open: (d: DialogTarget) => void }) {
  const { t, locale } = useI18n();
  const c = e.comp!;
  const headingId = useId();
  // Only rows that stand for no official evaluation get their own line (no duplicate).
  const notCounted = e.assessments.filter((a) => c.unplaced.includes(a.id));
  return (
    <section aria-labelledby={headingId} data-ecue={e.subject.id}>
      <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 px-1">
        <h3 id={headingId} className="text-[15px] font-semibold">{subjectLabel(e.subject.id)}</h3>
        <AverageLabel c={c} />
      </div>
      <EcueStatusLines e={e} />
      <Card>
        <ul className="divide-y divide-line">
          {listedEvaluations(c).map((v) => {
            const a = v.assessmentId ? data.assessments.find((x) => x.id === v.assessmentId) : undefined;
            const label = officialEvalLabel(v.evaluation, locale, t, a ? data.custom[a.id] : null);
            return (
              <Row key={v.evaluation.key} testId="official-row" pending={v.pending?.assessmentId} onOpen={() => open({ kind: "official", subjectId: e.subject.id, key: v.evaluation.key })}
                label={<>{label.main}{label.kind && <span className="text-muted"> · {label.kind}</span>}{label.custom && <> <LabelTag kind="custom" /></>}</>}
                openLabel={t("grades.openDetails", { label: label.main })}
                weight={weightText(v.evaluation.weightPct, t, locale)}
                value={<EvalValue v={v} c={c} />}
                state={v.state}
              />
            );
          })}
          {notCounted.map((a) => {
            const d = displayLabel(a, data.custom, locale);
            return (
              <Row key={a.id} testId="unlinked-row" onOpen={() => open({ kind: "assessment", id: a.id })}
                label={<>{d.text} <StateTag tag={unlinkedTag(view.links.get(a.id))} /></>}
                openLabel={t("grades.openDetails", { label: d.text })}
                weight={a.coefficient === null ? "" : `${t("import.col.coef")} ${formatGrade(a.coefficient, locale)}`}
                value={<span className="text-muted">{assessmentValue(a, data.raw, t, locale)}</span>}
                state="X"
              />
            );
          })}
        </ul>
      </Card>
    </section>
  );
}

function Row({ label, weight, value, onOpen, openLabel, state, testId, pending }: { label: ReactNode; weight: string; value: ReactNode; onOpen: () => void; openLabel: string; state: string; testId: string; pending?: string }) {
  return (
    <li>
      <button type="button" data-testid={testId} data-state={state} data-pending={pending} aria-label={openLabel} onClick={onOpen}
        className="flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left transition-colors duration-150 hover:bg-hover/60 focus-visible:bg-hover/60 focus-visible:outline-none md:min-h-10">
        <span className="min-w-0 flex-1 break-words text-[15px] leading-snug md:text-sm">{label}</span>
        <span className="num w-20 shrink-0 text-right text-[13px] text-muted md:text-xs">{weight}</span>
        <span className="num w-24 shrink-0 text-right text-[15px] md:text-sm">{value}</span>
      </button>
    </li>
  );
}

function assessmentValue(a: StoredAssessment, raw: Record<string, string>, t: ReturnType<typeof useI18n>["t"], locale: "fr" | "en") {
  if (raw[a.id]) return raw[a.id];
  if (a.status === "graded") return formatGrade(a.grade, locale);
  if (a.status === "awaiting_grade" || a.status === "upcoming") return t("common.none");
  return t(`status.${a.status}` as MessageKey);
}

function EvalValue({ v, c }: { v: EvaluationView; c: EcueComputation }) {
  const { t, locale } = useI18n();
  if (v.pending) {
    // Auriga grade standing for this evaluation but not counted (proposal or MECA contradiction).
    const shown = v.pending.rawValue ?? (v.pending.grade !== null ? formatGrade(v.pending.grade, locale) : t("common.none"));
    return <span className="whitespace-nowrap"><span className="text-muted">{shown}</span> <StateTag tag={v.pending.kind === "proposed" ? "toConfirm" : "contradiction"} /></span>;
  }
  if (v.state === "R") return <span className={`font-semibold ${gradeTone(v.grade)}`}>{formatGrade(v.grade, locale)}</span>;
  if (v.state === "S") return <span className="whitespace-nowrap"><span className="italic text-accent">{formatGrade(v.simulated, locale)}</span> <StateTag tag="simulated" /></span>;
  if (v.state === "X") {
    if (v.excluded === "retake") return <span className="whitespace-nowrap">{v.grade !== null && <span className="text-muted">{formatGrade(v.grade, locale)} </span>}<StateTag tag="retake" /></span>;
    if (v.excluded === "non_numeric") return <span className="font-medium text-ink-2">{v.rawValue}</span>;
    // Unknown weight (IAG): the weight column already says so.
    return v.grade !== null ? <span className="text-ink-2">{formatGrade(v.grade, locale)}</span> : <span className="text-muted">{t("common.none")}</span>;
  }
  const r = requiredFor(c, v.evaluation.key);
  if (r.kind === "single" && r.required.kind === "needed")
    return <span data-testid="row-required" className="whitespace-nowrap text-[13px] text-accent md:text-xs">{t("eval.toGet", { x: formatRequired(r.required.value, locale) })}</span>;
  return <span className="text-muted">{t("common.none")}</span>;
}

// ------------------------------------------------------------------ details window

export function DetailsDialog({
  target,
  view,
  data,
  onClose,
  onEdit,
}: {
  target: DialogTarget | null;
  view: SemesterOfficialView | null;
  data: OfficialDataWithLabels;
  onClose: () => void;
  onEdit: (a: StoredAssessment) => void;
}) {
  const { t, locale } = useI18n();
  let title: ReactNode = "";
  let subtitle: ReactNode = null;
  let body: ReactNode = null;
  if (target?.kind === "official" && view) {
    const e = view.ues.flatMap((u) => u.ecues).find((x) => x.subject.id === target.subjectId);
    const v = e?.comp?.evaluations.find((x) => x.evaluation.key === target.key);
    if (e && v) {
      const a = v.assessmentId ? data.assessments.find((x) => x.id === v.assessmentId) : undefined;
      const label = officialEvalLabel(v.evaluation, locale, t, a ? data.custom[a.id] : null);
      title = label.main;
      subtitle = `${subjectLabel(e.subject.id)} · ${weightText(v.evaluation.weightPct, t, locale)}`;
      body = <OfficialDetails e={e} v={v} a={a} view={view} data={data} onEdit={onEdit} onClose={onClose} />;
    }
  } else if (target?.kind === "assessment") {
    const a = data.assessments.find((x) => x.id === target.id);
    if (a) {
      const d = displayLabel(a, data.custom, locale);
      title = fullLabel(d);
      body = <AssessmentDetails a={a} view={view} data={data} onEdit={onEdit} onClose={onClose} />;
    }
  }
  return (
    <Sheet open={target !== null && body !== null} onClose={onClose} title={title} subtitle={subtitle} closeLabel={t("dlg.close")}>
      {body}
    </Sheet>
  );
}

function Dl({ children }: { children: ReactNode }) {
  return <dl className="space-y-1.5 text-[13px]">{children}</dl>;
}
function Item({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[8.5rem_1fr] gap-2">
      <dt className="text-muted">{k}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}
function Block({ title, children, testId }: { title: string; children: ReactNode; testId?: string }) {
  return (
    <section data-testid={testId}>
      <h3 className="mb-2 text-[13px] font-semibold text-ink">{title}</h3>
      {children}
    </section>
  );
}

function linkText(l: ResolvedLink | undefined, t: ReturnType<typeof useI18n>["t"]): string {
  if (!l) return t("link.unknown");
  if (l.kind === "manual") return t(l.effective ? "link.manualAttached" : "link.manual");
  if (l.kind === "proposed") return t(l.decision === "confirmed" ? "link.proposedConfirmed" : l.decision === "rejected" ? "link.proposedRejected" : "link.proposed");
  return t(`link.${l.kind}` as MessageKey);
}

function OfficialDetails({ e, v, a, view, data, onEdit, onClose }: {
  e: EcueView; v: EvaluationView; a: StoredAssessment | undefined; view: SemesterOfficialView; data: OfficialDataWithLabels;
  onEdit: (a: StoredAssessment) => void; onClose: () => void;
}) {
  const { t, locale } = useI18n();
  const ev = v.evaluation;
  const c = e.comp!;
  const src = ev.source;
  // Auriga rows proposing this evaluation (OBM, NUM), still waiting for the student (or rejected).
  const proposals = [...view.links.values()].filter((l) => l.kind === "proposed" && l.officialKey === ev.key && !l.effective && l.decision === null);
  const link = a ? view.links.get(a.id) : undefined;
  const pa = v.pending ? data.assessments.find((x) => x.id === v.pending!.assessmentId) : undefined;
  const plink = pa ? view.links.get(pa.id) : undefined;
  return (
    <>
      <Block title={t("dlg.official")}>
        <Dl>
          <Item k={t("dlg.officialLabel")}>{ev.label}</Item>
          {ev.description && <Item k={t("dlg.description")}>{ev.description}</Item>}
          <Item k={t("dlg.code")}><code className="font-mono">{ev.code ?? t("common.none")}</code></Item>
          <Item k={t("dlg.weight")}>{weightText(ev.weightPct, t, locale)}{ev.retake && <> · {t("tag.retake.help")}</>}</Item>
          <Item k={t("dlg.source")}>{"document" in src ? t("dlg.sourceDoc", { doc: src.document, page: src.page }) : t("dlg.sourceOwner")}</Item>
        </Dl>
      </Block>

      <Block title={t("dlg.result")} testId="result-block">
        {a ? (
          <Dl>
            <Item k={t("dlg.grade")}><span className="num font-semibold">{assessmentValue(a, data.raw, t, locale)}</span></Item>
            {!a.id.startsWith("manual:") && <Item k={t("dlg.aurigaCode")}><code className="break-all font-mono">{a.id}</code></Item>}
            <Item k={t("dlg.provenance")}>{t(`provenance.${a.provenance}` as MessageKey)}</Item>
            <Item k={t("dlg.link")}>{linkText(link, t)}</Item>
          </Dl>
        ) : pa ? (
          <Dl>
            <Item k={t("dlg.grade")}><span className="num font-semibold text-muted">{assessmentValue(pa, data.raw, t, locale)}</span> <StateTag tag={v.pending!.kind === "proposed" ? "toConfirm" : "contradiction"} /></Item>
            <Item k={t("dlg.aurigaCode")}><code className="break-all font-mono">{pa.id}</code></Item>
            {pa.coefficient !== null && <Item k={t("dlg.aurigaWeight")}>{formatGrade(pa.coefficient, locale)} %</Item>}
            <Item k={t("dlg.provenance")}>{t(`provenance.${pa.provenance}` as MessageKey)}</Item>
            <Item k={t("dlg.link")}>{linkText(plink, t)}</Item>
          </Dl>
        ) : (
          <p className="text-muted">{t("dlg.noResult")}</p>
        )}
        {link?.weightConflict && (
          <p data-testid="declared-weight" className="mt-2 text-[13px] text-ink-2">
            {t("dlg.declaredWeight", { auriga: formatGrade(link.weightConflict.aurigaPct, locale), sheet: formatGrade(ev.weightPct, locale) })}
          </p>
        )}
        {v.pending?.kind === "contradiction" && pa && (
          <p data-testid="contradiction" className="mt-2 text-[13px] text-ink-2">
            {t("dlg.contradiction", { auriga: formatGrade(pa.coefficient, locale), sheet: formatGrade(ev.weightPct, locale) })}
          </p>
        )}
        {link && ((link.kind === "proposed" && link.decision === "confirmed") || (link.kind === "manual" && link.effective)) && (
          <button type="button" className={`${buttonCls.ghost} mt-1 underline underline-offset-2`} onClick={() => void cancelLinkDecision(getDB(), a!.id)}>
            {link.kind === "manual" ? t("attach.detach") : t("prop.cancel")}
          </button>
        )}
        {proposals.map((p) => {
          const pa = data.assessments.find((x) => x.id === p.assessmentId);
          if (!pa) return null;
          return <ProposalBox key={p.assessmentId} link={p} a={pa} evLabel={officialEvalLabel(ev, locale, t).main} raw={data.raw} ecue={e} />;
        })}
        {(a ?? pa) && <AssessmentActions a={(a ?? pa)!} data={data} onEdit={onEdit} onClose={onClose} />}
      </Block>

      <Block title={t("dlg.goal")} testId="goal-block">
        <GoalText c={c} v={v} e={e} data={data} links={view.links} />
      </Block>

      {(v.state === "U" || v.state === "S") && (c.blocked === null || c.blocked === "contradictory") && (ev.weightPct ?? 0) > 0 && (
        <Block title={t("dlg.simulate")} testId="simulate-block">
          <SimulationForm officialKey={ev.key} current={v.simulated} />
          {c.simulatedAverage !== null && <p data-testid="with-simulations" className="mt-2 text-[13px] text-ink-2">{t("sim.withSims", { x: formatGrade(c.simulatedAverage, locale) })}</p>}
        </Block>
      )}
      <p className="text-xs leading-relaxed text-muted">{t("req.method")}</p>
    </>
  );
}

function reading(r: RequiredReading, t: ReturnType<typeof useI18n>["t"], locale: "fr" | "en", short = false) {
  if (r.kind === "needed") return t("req.needed", { x: formatRequired(r.value, locale) });
  if (short) return t(r.kind === "reached" ? "req.short.reached" : "req.short.impossible");
  return t(r.kind === "reached" ? "req.reached" : "req.impossible");
}

function GoalText({ c, v, e, data, links }: { c: EcueComputation; v: EvaluationView; e: EcueView; data: OfficialDataWithLabels; links: Map<string, ResolvedLink> }) {
  const { t, locale } = useI18n();
  if (c.blocked) return <p data-blocked={c.blocked} className="text-ink-2">{t(`ecue.blocked.${c.blocked}` as MessageKey)}</p>;
  let r: OfficialRequired;
  if (v.state === "S") {
    // Without this evaluation's own simulation: what would be needed here.
    const sims = { ...data.simulations };
    delete sims[v.evaluation.key];
    const real = data.assessments.filter((x) => x.semester === e.subject.id.split(".")[0]).map((x) => toReal(x, data.raw));
    r = requiredFor(computeEcue(e.official!, { assessments: real, links, simulations: sims }), v.evaluation.key);
  } else r = requiredFor(c, v.evaluation.key);
  const simNames = (keys: string[]) => keys.map((k) => {
    const sv = c.evaluations.find((x) => x.evaluation.key === k)!;
    return `${officialEvalLabel(sv.evaluation, locale, t).main} = ${formatGrade(sv.simulated, locale)}`;
  }).join(" ; ");
  const status = c.status === "secured" ? <p className="mt-1 text-good">✓ {t("ecue.secured")} · <span className="text-muted">{t("ecue.securedNote")}</span></p>
    : c.status === "unreachable" ? <p className="mt-1 text-bad">{t("ecue.unreachable")} <span className="text-muted">{t("ecue.unreachableNote")}</span></p> : null;
  if (r.kind === "unavailable") {
    return <div className="text-ink-2"><p>{t(r.reason === "zero_weight" ? "req.unavailable.zero_weight" : r.reason === "not_unknown" ? "req.unavailable.not_unknown" : (`ecue.blocked.${r.reason}` as MessageKey))}</p>{status}</div>;
  }
  if (r.kind === "single") {
    return (
      <div data-testid="required" data-kind={r.required.kind} className="text-ink-2">
        <p className={`num text-[15px] font-semibold ${r.required.kind === "impossible" ? "text-bad" : r.required.kind === "reached" ? "text-good" : "text-accent"}`}>{reading(r.required, t, locale)}</p>
        <p className="mt-0.5 text-[13px]">{t("req.single")}</p>
        {r.simulated.length > 0 && <p className="mt-0.5 text-[13px]">{t("req.withSims", { list: simNames(r.simulated) })}</p>}
        {status}
      </div>
    );
  }
  return (
    <div data-testid="required" data-kind="range" className="text-ink-2">
      <p className="num text-[15px] font-semibold text-accent">{t("req.uniform", { n: r.otherUnknown.length, v: reading(r.uniform, t, locale, true) })}</p>
      <p className="mt-0.5 text-[13px]">{t("req.range", { low: reading(r.othersAt20, t, locale, true), high: reading(r.othersAt0, t, locale, true) })}</p>
      {r.simulated.length > 0 && <p className="mt-0.5 text-[13px]">{t("req.withSims", { list: simNames(r.simulated) })}</p>}
      {status}
    </div>
  );
}

function SimulationForm({ officialKey, current }: { officialKey: string; current: number | null }) {
  const { t, locale } = useI18n();
  const id = useId();
  const [value, setValue] = useState(current === null ? "" : formatGrade(current, locale));
  const [error, setError] = useState(false);
  async function submit(ev: FormEvent) {
    ev.preventDefault();
    const n = parseUserNumber(value);
    if (n === null || n > 20) {
      setError(true);
      return;
    }
    setError(false);
    try {
      await saveSimulation(getDB(), officialKey, n);
    } catch {
      setError(true);
    }
  }
  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="space-y-2">
      <label htmlFor={id} className={labelCls}>{t("sim.label")}</label>
      <div className="flex flex-wrap gap-2">
        <input id={id} inputMode="decimal" autoComplete="off" className={`${inputCls} num w-28 flex-none`} value={value} onChange={(e) => setValue(e.target.value)} aria-invalid={error} aria-describedby={`${id}-help`} />
        <button type="submit" className={buttonCls.secondary}>{t("sim.save")}</button>
        {current !== null && (
          <button type="button" className={buttonCls.ghost} onClick={() => { setValue(""); void deleteSimulation(getDB(), officialKey); }}>{t("sim.clear")}</button>
        )}
      </div>
      {error && <p className="text-xs text-bad">{t("sim.error")}</p>}
      <p id={`${id}-help`} className="text-xs leading-relaxed text-muted">{t("sim.help")}</p>
    </form>
  );
}

function ProposalBox({ link, a, evLabel, raw, ecue }: { link: ResolvedLink; a: StoredAssessment; evLabel: string; raw: Record<string, string>; ecue?: EcueView }) {
  const { t, locale } = useI18n();
  // Strict twins (same code, same weight): the student may say which exam it actually was.
  const others = link.candidates.filter((k) => k !== link.officialKey)
    .map((k) => ecue?.official?.evaluations.find((x) => x.key === k))
    .filter((x): x is NonNullable<typeof x> => x !== undefined);
  return (
    <div data-testid="proposal" className="mt-3 rounded-lg bg-warn/8 p-3 text-[13px] ring-1 ring-inset ring-warn/25">
      <p className="mb-2">{t("prop.question", { code: a.id.split("_").slice(5).join("_") || a.id, grade: assessmentValue(a, raw, t, locale), label: evLabel })}</p>
      {link.decision === "rejected" ? (
        <p className="text-muted">{t("link.proposedRejected")} · <button type="button" className="underline underline-offset-2" onClick={() => void cancelLinkDecision(getDB(), a.id)}>{t("prop.cancel")}</button></p>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={buttonCls.primary} onClick={() => void confirmLink(getDB(), a.id, link.officialKey!)}>{t("prop.yes")}</button>
          <button type="button" className={buttonCls.secondary} onClick={() => void rejectLink(getDB(), a.id, link.officialKey!)}>{t("prop.no")}</button>
          {others.map((o) => (
            <button key={o.key} type="button" className={buttonCls.secondary} onClick={() => void confirmLink(getDB(), a.id, o.key)}>
              {t("prop.other", { label: officialEvalLabel(o, locale, t).main })}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function AssessmentActions({ a, data, onEdit, onClose }: { a: StoredAssessment; data: OfficialDataWithLabels; onEdit: (a: StoredAssessment) => void; onClose: () => void }) {
  const { t } = useI18n();
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="mt-2 flex flex-wrap gap-1">
      <button type="button" className={buttonCls.ghost} onClick={() => { onEdit(a); onClose(); }}>{t("common.edit")}</button>
      {confirm ? (
        <button type="button" className={`${buttonCls.ghost} font-medium text-bad hover:text-bad`} onClick={() => { void deleteAssessment(getDB(), a.id); onClose(); }}>{t("common.delete")} ?</button>
      ) : (
        <button type="button" className={buttonCls.ghost} onClick={() => setConfirm(true)}>{t("common.delete")}</button>
      )}
      {data.custom[a.id] && <button type="button" className={buttonCls.ghost} onClick={() => void setCustomLabel(getDB(), a.id, null)}>{t("label.reset")}</button>}
    </div>
  );
}

function AssessmentDetails({ a, view, data, onEdit, onClose }: { a: StoredAssessment; view: SemesterOfficialView | null; data: OfficialDataWithLabels; onEdit: (a: StoredAssessment) => void; onClose: () => void }) {
  const { t, locale } = useI18n();
  const link = view?.links.get(a.id);
  const d = displayLabel(a, data.custom, locale);
  const ecue = link?.subjectId ?? a.subjectId;
  const e = view?.ues.flatMap((u) => u.ecues).find((x) => x.subject.id === ecue);
  const target = link?.officialKey ? e?.comp?.evaluations.find((x) => x.evaluation.key === link.officialKey) : undefined;
  // A manual entry can be attached by the student to a still-unknown evaluation of its ECUE.
  const candidates = link?.kind === "manual" && !link.effective && e?.comp && e.official?.reliability === "documented"
    ? e.comp.evaluations.filter((x) => x.state === "U" || x.state === "S" || (x.excluded === "retake" && x.assessmentId === null))
    : [];
  const [choice, setChoice] = useState("");
  const selectId = useId();
  return (
    <>
      <Block title={t("dlg.result")}>
        <Dl>
          <Item k={t("dlg.grade")}><span className="num font-semibold">{assessmentValue(a, data.raw, t, locale)}</span></Item>
          <Item k={t("dlg.status")}>{t(`status.${a.status}` as MessageKey)}</Item>
          {d.code && <Item k={t("dlg.aurigaCode")}><code className="break-all font-mono">{d.code}</code></Item>}
          {a.coefficient !== null && <Item k={t("import.col.coef")}>{formatGrade(a.coefficient, locale)}</Item>}
          <Item k={t("dlg.provenance")}>{t(`provenance.${a.provenance}` as MessageKey)}</Item>
          {view && <Item k={t("dlg.link")}>{linkText(link, t)}</Item>}
        </Dl>
        {link?.kind === "proposed" && target && link.decision !== "confirmed" && (
          <ProposalBox link={link} a={a} evLabel={officialEvalLabel(target.evaluation, locale, t).main} raw={data.raw} ecue={e} />
        )}
        {link && ((link.kind === "proposed" && link.decision === "confirmed") || (link.kind === "manual" && link.effective)) && (
          // Q3: cancelling never re-creates a deleted simulation and never deletes a grade.
          <button type="button" className={`${buttonCls.ghost} mt-1 underline underline-offset-2`} onClick={() => void cancelLinkDecision(getDB(), a.id)}>
            {link.kind === "manual" ? t("attach.detach") : t("prop.cancel")}
          </button>
        )}
        {candidates.length > 0 && (
          <div className="mt-3 space-y-2">
            <label htmlFor={selectId} className={labelCls}>{t("attach.label")}</label>
            <div className="flex flex-wrap gap-2">
              <select id={selectId} className={`${inputCls} flex-1`} value={choice} onChange={(ev) => setChoice(ev.target.value)}>
                <option value="">{t("attach.none")}</option>
                {candidates.map((x) => <option key={x.evaluation.key} value={x.evaluation.key}>{officialEvalLabel(x.evaluation, locale, t).main} ({weightText(x.evaluation.weightPct, t, locale)})</option>)}
              </select>
              <button type="button" className={buttonCls.secondary} disabled={!choice} onClick={() => void confirmLink(getDB(), a.id, choice)}>{t("attach.do")}</button>
            </div>
          </div>
        )}
        <AssessmentActions a={a} data={data} onEdit={onEdit} onClose={onClose} />
      </Block>
    </>
  );
}
