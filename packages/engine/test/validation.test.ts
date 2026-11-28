import { describe, expect, it } from "vitest";
import { buildCurriculum, parseAurigaCsv, planImport, S01_2627, semesterValidation, type Assessment, type Curriculum } from "../src/index";
import { syntheticExport } from "./auriga-fixture";

const sem = (coefs: number[][]): Curriculum => ({
  id: "t", schemaVersion: 1, version: "t", promotion: "t", semester: "S01", track: "PC", name: "t", sources: [],
  ues: coefs.map((cs, u) => ({
    id: `U${u}`, code: `U${u}`, name: `U${u}`, weight: { value: null, status: "needs_validation" },
    subjects: cs.map((c, i) => ({ id: `U${u}S${i}`, name: "s", codePatterns: [], coefficient: { value: c, status: "extracted" } })),
  })),
});
const g = (id: string, s: string, grade: number): Assessment => ({ id, subjectId: s, coefficient: 1, status: "graded", grade });
const p = (id: string, s: string): Assessment => ({ id, subjectId: s, coefficient: 1, status: "awaiting_grade", grade: null });

describe("semester validation: every UE at 10 or more", () => {
  it("passed when every UE is fully graded at 10 or more (no average across UEs)", () => {
    const r = semesterValidation(sem([[1], [1]]), [g("a", "U0S0", 10), g("b", "U1S0", 19)]);
    expect(r).toMatchObject({ status: "passed", atOrAbove: 2, total: 2 });
  });
  it("one UE below 10 fails the semester even if the other compensates on average", () => {
    // (19 + 9)/2 = 14 on average, but U1 = 9 < 10 and nothing remains
    const r = semesterValidation(sem([[1], [1]]), [g("a", "U0S0", 19), g("b", "U1S0", 9)]);
    expect(r.status).toBe("not_reachable");
    expect(r.ues[1]).toMatchObject({ state: "lost", current: 9 });
  });
  it("secured with remaining work counts as secured: U0 (2 coef) 18, U0S1 pending → (36 + 0)/3 = 12", () => {
    const r = semesterValidation(sem([[2, 1]]), [g("a", "U0S0", 18), p("b", "U0S1")]);
    expect(r).toMatchObject({ status: "passed", ues: [{ state: "secured" }] });
  });
  it("lost when even 20 does not reach 10: (2×2 + 20)/3 = 8", () => {
    expect(semesterValidation(sem([[2, 1]]), [g("a", "U0S0", 2), p("b", "U0S1")]).status).toBe("not_reachable");
  });
  it("provisional while a UE depends on grades to come; an empty grade is not zero", () => {
    const r = semesterValidation(sem([[1, 1], [1]]), [g("a", "U0S0", 12), p("b", "U0S1"), g("c", "U1S0", 15)]);
    expect(r).toMatchObject({ status: "provisional", atOrAbove: 2, ues: [{ state: "above", current: 12 }, { state: "secured" }] });
  });
  it("unknown UE (nothing graded) keeps the semester provisional", () => {
    expect(semesterValidation(sem([[1]]), []).status).toBe("provisional");
  });

  it("synthetic S01 PC: provisional, Agir/Concevoir/Piloter/Produire at 10 or more, CDSF unknown", () => {
    const plan = planImport(parseAurigaCsv(syntheticExport), S01_2627, "PC");
    const as: Assessment[] = plan.rows.map((r) => ({ id: r.id, subjectId: r.suggestedSubjectId, coefficient: r.coefficient, status: r.status, grade: r.grade }));
    const r = semesterValidation(buildCurriculum(S01_2627, "PC"), as);
    expect(r.status).toBe("provisional");
    expect(r.ues.map((u) => u.state)).toEqual(["above", "above", "above", "above", "unknown"]);
    expect(r).toMatchObject({ atOrAbove: 4, total: 5 });
  });
});
