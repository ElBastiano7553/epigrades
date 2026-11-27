/**
 * Compares a new import with the data already stored, without changing anything.
 * The UI shows this diff to the student, who validates it before it is applied.
 *
 * Rules (from the brief):
 * - never delete data just because it is absent from the new export;
 * - never overwrite a manually entered or corrected grade silently;
 * - duplicates inside the new file are reported, the first occurrence wins.
 */

export type ProvenanceKind = "auriga_csv" | "auriga_pdf" | "ocr" | "manual" | "correction" | "json_backup";

export interface StoredGrade {
  /** Full Auriga code (stable id). */
  id: string;
  grade: number | null;
  coefficient: number | null;
  provenance: ProvenanceKind;
}

export interface IncomingGrade {
  id: string;
  grade: number | null;
  coefficient: number | null;
}

export type ChangeKind =
  | "new_assessment"
  | "grade_published"
  | "grade_changed"
  | "coefficient_changed"
  | "unchanged"
  | "conflict_manual"
  | "missing_from_new";

export interface Change {
  id: string;
  kind: ChangeKind;
  before?: StoredGrade;
  after?: IncomingGrade;
}

export interface ReimportDiff {
  changes: Change[];
  duplicatesInFile: string[];
  /** Convenience counters for the preview. */
  counts: Record<ChangeKind, number>;
}

const PROTECTED: ReadonlySet<ProvenanceKind> = new Set(["manual", "correction"]);

const sameNumber = (a: number | null, b: number | null) =>
  a === b || (a !== null && b !== null && Math.abs(a - b) < 1e-9);

export function diffImport(existing: readonly StoredGrade[], incoming: readonly IncomingGrade[]): ReimportDiff {
  const before = new Map(existing.map((e) => [e.id, e]));
  const seen = new Set<string>();
  const duplicatesInFile: string[] = [];
  const changes: Change[] = [];

  for (const inc of incoming) {
    if (seen.has(inc.id)) {
      duplicatesInFile.push(inc.id);
      continue;
    }
    seen.add(inc.id);
    const old = before.get(inc.id);
    if (!old) {
      changes.push({ id: inc.id, kind: "new_assessment", after: inc });
      continue;
    }
    const gradeSame = sameNumber(old.grade, inc.grade);
    const coefSame = sameNumber(old.coefficient, inc.coefficient);
    if (gradeSame && coefSame) {
      changes.push({ id: inc.id, kind: "unchanged", before: old, after: inc });
    } else if (PROTECTED.has(old.provenance)) {
      changes.push({ id: inc.id, kind: "conflict_manual", before: old, after: inc });
    } else if (!gradeSame && old.grade === null) {
      changes.push({ id: inc.id, kind: "grade_published", before: old, after: inc });
    } else if (!gradeSame) {
      changes.push({ id: inc.id, kind: "grade_changed", before: old, after: inc });
    } else {
      changes.push({ id: inc.id, kind: "coefficient_changed", before: old, after: inc });
    }
  }

  for (const old of existing) {
    if (!seen.has(old.id)) changes.push({ id: old.id, kind: "missing_from_new", before: old });
  }

  const counts = {
    new_assessment: 0,
    grade_published: 0,
    grade_changed: 0,
    coefficient_changed: 0,
    unchanged: 0,
    conflict_manual: 0,
    missing_from_new: 0,
  } satisfies Record<ChangeKind, number>;
  for (const c of changes) counts[c.kind]++;
  return { changes, duplicatesInFile, counts };
}
