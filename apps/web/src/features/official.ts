/**
 * View model of a semester for the dashboard and "Mes notes" (design V2 §5).
 * Pure: reads stored data, never writes. All rules come from the engine.
 */
import {
  buildCurriculum,
  computeEcue,
  computeSubject,
  getReferential,
  indicativeUEAverage,
  resolveLinks,
  type CurriculumSubject,
  type CurriculumUE,
  type EcueComputation,
  type LinkDecision,
  type OfficialEcue,
  type Referential,
  type ResolvedLink,
} from "@epigrades/engine";
import type { StoredAssessment } from "@/storage/schema";
import { toReal } from "@/storage/official";
import { sourceFor, toEngine } from "./curriculum";

export interface EcueView {
  subject: CurriculumSubject;
  /** Official sheet (S1 PC only), null otherwise. */
  official: OfficialEcue | null;
  /** Strict computation (S1 PC only). */
  comp: EcueComputation | null;
  /** Indicative ECUE value shown (provisional average, simulations included when there are some). */
  value: number | null;
  /** True when `value` includes simulated grades: always shown with the "simulated" tag. */
  simulated: boolean;
  /** Stored assessments grouped under this ECUE (counted or not). */
  assessments: StoredAssessment[];
}

export interface UEView {
  ue: CurriculumUE;
  ecues: EcueView[];
  /** Indicative only (B1): never a guarantee. `simulated`: includes a simulated ECUE value. */
  average: { value: number | null; complete: boolean; simulated: boolean };
}

export interface SemesterOfficialView {
  semester: string;
  referential: Referential | null;
  ues: UEView[];
  links: Map<string, ResolvedLink>;
  /** Assessments of this semester attached to no PC ECUE (counted nowhere). */
  unattached: StoredAssessment[];
  /** PA rows of an export (D11): shown apart, never attached. */
  outOfScope: StoredAssessment[];
  count: number;
}

export interface OfficialData {
  assessments: readonly StoredAssessment[];
  decisions: readonly LinkDecision[];
  /** officialKey → simulated grade. */
  simulations: Readonly<Record<string, number>>;
  raw: Readonly<Record<string, string>>;
}

export function semesterOfficialView(data: OfficialData, semester: string): SemesterOfficialView | null {
  const src = sourceFor(semester);
  if (!src) return null;
  const curriculum = buildCurriculum(src, "PC"); // D11: PC only
  const ref = getReferential(semester);
  const mine = data.assessments.filter((a) => a.semester === semester);
  const real = mine.map((a) => toReal(a, data.raw));
  const links = ref ? resolveLinks(real, data.decisions, ref) : new Map<string, ResolvedLink>();
  const ids = new Set(curriculum.ues.flatMap((u) => u.subjects.map((s) => s.id)));

  const grouped = new Map<string, StoredAssessment[]>();
  const unattached: StoredAssessment[] = [];
  const outOfScope: StoredAssessment[] = [];
  for (const a of mine) {
    const l = links.get(a.id);
    if (l?.kind === "out_of_scope") {
      outOfScope.push(a);
      continue;
    }
    const subjectId = l?.subjectId ?? a.subjectId;
    if (subjectId && ids.has(subjectId)) grouped.set(subjectId, [...(grouped.get(subjectId) ?? []), a]);
    else unattached.push(a);
  }

  const ues: UEView[] = curriculum.ues.map((ue) => {
    const ecues: EcueView[] = ue.subjects.map((subject) => {
      const official = ref?.ecues.find((e) => e.subjectId === subject.id) ?? null;
      const assessments = grouped.get(subject.id) ?? [];
      if (official) {
        const comp = computeEcue(official, { assessments: real, links, simulations: data.simulations });
        const simulated = comp.simulatedAverage !== null;
        return { subject, official, comp, value: simulated ? comp.simulatedAverage : comp.average.value, simulated, assessments };
      }
      // No referential (S2): indicative value from the Auriga coefficients, as before.
      const r = computeSubject(subject, assessments.map(toEngine));
      return { subject, official: null, comp: null, value: r.value, simulated: false, assessments };
    });
    const average = { ...indicativeUEAverage(ecues.map((e) => ({ coefficient: e.subject.coefficient.value, average: e.value }))), simulated: ecues.some((e) => e.simulated) };
    return { ue, ecues, average };
  });

  return { semester, referential: ref, ues, links, unattached, outOfScope, count: mine.length };
}
