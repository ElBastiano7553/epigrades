import { describe, expect, it } from "vitest";
import { ueAim, type Assessment, type Track } from "@epigrades/engine";
import { aimSummary } from "@/features/aimSummary";
import { curriculumFor, semesters } from "@/features/curriculum";

const g = (id: string, s: string, coef: number | null, grade: number): Assessment => ({ id, subjectId: s, coefficient: coef, status: "graded", grade });
const p = (id: string, s: string, coef: number | null): Assessment => ({ id, subjectId: s, coefficient: coef, status: "awaiting_grade", grade: null });
const mk = (coefs: (number | null)[]) => ({
  id: "U", code: "U", name: "U", weight: { value: null, status: "needs_validation" as const },
  subjects: coefs.map((c, i) => ({ id: `S${i + 1}`, name: `S${i + 1}`, codePatterns: [], coefficient: { value: c, status: "extracted" as const } })),
});

describe("UE goal footer (shown once per UE)", () => {
  it("one remaining assessment: grade needed on that assessment, value unchanged", () => {
    // (16 + x)/3 = 10 → 14
    const s = aimSummary(ueAim(mk([2, 1]), [g("a", "S1", 1, 8), p("b", "S2", 1)]));
    expect(s).toMatchObject({ kind: "aim", detail: { scope: "single" } });
    expect(s!.kind === "aim" && s!.required).toBeCloseTo(14, 12);
  });
  it("several remaining assessments: weighted average over n, not a per-assessment grade", () => {
    // S1 (coef 2) = 8, S2 two pending → (16 + x)/3 = 10 → x = 14 average on S2's remaining assessments
    const s = aimSummary(ueAim(mk([2, 1]), [g("a", "S1", 1, 8), p("b", "S2", 1), p("c", "S2", 3)]));
    expect(s).toMatchObject({ kind: "aim", detail: { scope: "count", n: 2 } });
    expect(s!.kind === "aim" && s!.required).toBeCloseTo(14, 12);
  });
  it("remaining ECUE with no known assessment: count unknown, no number shown", () => {
    const s = aimSummary(ueAim(mk([2, 1]), [g("a", "S1", 1, 8)]));
    expect(s).toMatchObject({ kind: "aim", detail: { scope: "unknown" } });
  });
  it("already secured, impossible, unavailable", () => {
    expect(aimSummary(ueAim(mk([2, 1]), [g("a", "S1", 1, 18), p("b", "S2", 1)]))).toEqual({ kind: "secured", target: 10 });
    expect(aimSummary(ueAim(mk([2, 1]), [g("a", "S1", 1, 2), p("b", "S2", 1)]))).toEqual({ kind: "impossible", target: 10 });
    expect(aimSummary(ueAim(mk([2, null]), [g("a", "S1", 1, 12), p("b", "S2", 1)]))).toEqual({ kind: "unavailable", target: 10 });
  });
  it("UE fully graded (validated or not): no footer", () => {
    expect(aimSummary(ueAim(mk([2, 1]), [g("a", "S1", 1, 12), g("b", "S2", 1, 8)]))).toBeNull();
    expect(aimSummary(ueAim(mk([2, 1]), [g("a", "S1", 1, 2), g("b", "S2", 1, 3)]))).toBeNull();
  });
});

describe("every UE of every semester, PC and PA", () => {
  const cases = semesters.flatMap((sem) => (["PC", "PA"] as Track[]).map((tr) => [sem, tr] as const));
  it.each(cases)("%s %s: footer matches ueAim exactly", (sem, tr) => {
    const c = curriculumFor(sem, tr)!;
    expect(c.curriculum.ues.length).toBeGreaterThan(0);
    for (const ue of c.curriculum.ues) {
      const last = ue.subjects.at(-1)!;
      const graded = ue.subjects.slice(0, -1).map((s, i) => g(`g${i}`, s.id, 1, 12));
      const scenarios: Assessment[][] = [
        [], // nothing yet
        [...graded, p("p1", last.id, 1)], // one remaining
        [...graded, p("p1", last.id, 1), p("p2", last.id, 2)], // two remaining
        ue.subjects.map((s, i) => g(`f${i}`, s.id, 1, 14)), // complete
      ];
      for (const as of scenarios) {
        const aim = ueAim(ue, as, 10);
        const s = aimSummary(aim);
        if (aim.kind === "none") { expect(s).toBeNull(); continue; }
        expect(s!.kind).toBe(aim.kind);
        if (s && s.kind === "aim") {
          expect(s.required).toBe(aim.required);
          expect(s.detail.scope).toBe(!aim.remainingCountExact ? "unknown" : aim.remainingCount === 1 ? "single" : "count");
        }
      }
      // Nothing entered: 10 on everything remaining keeps exactly 10.
      const empty = ueAim(ue, [], 10);
      if (ue.subjects.every((s) => s.coefficient.value !== null)) expect(empty.required).toBeCloseTo(10, 12);
    }
  });
});
