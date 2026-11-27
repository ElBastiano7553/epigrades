import { computeSubject, type Assessment, type CurriculumSubject } from "@epigrades/engine";
import type { StoredAssessment } from "@/storage/schema";

/**
 * Until curricula are loaded, subjects are the free-text names typed by the student.
 * The subject's own coefficient is irrelevant here (no UE average is computed).
 */
export interface SubjectSummary {
  subjectId: string;
  value: number | null;
  pendingCount: number;
  issues: number;
  assessments: StoredAssessment[];
}

export function summariseBySubject(list: readonly StoredAssessment[]): SubjectSummary[] {
  const groups = new Map<string, StoredAssessment[]>();
  for (const a of list) {
    const key = a.subjectId ?? "";
    groups.set(key, [...(groups.get(key) ?? []), a]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([subjectId, items]) => {
      const subject: CurriculumSubject = { id: subjectId, name: subjectId, codePatterns: [], coefficient: { value: null, status: "needs_validation" } };
      const engineItems: Assessment[] = items.map((a) => ({ id: a.id, subjectId, coefficient: a.coefficient, status: a.status, grade: a.grade }));
      const r = computeSubject(subject, engineItems);
      return { subjectId, value: r.value, pendingCount: r.pendingCount, issues: r.issues.length, assessments: items };
    });
}
