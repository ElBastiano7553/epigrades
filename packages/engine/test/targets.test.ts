import { describe, expect, it } from "vitest";
import {
  buildCurriculum, compareScenarios, countStatuses, ecueScenarioKey, parseAurigaCsv, planImport, S01_2627,
  semesterTargets, simulate, simulateSubject, subjectTarget, ueAim, ueTarget, watchList, type Assessment,
} from "../src/index";
import { syntheticExport } from "./auriga-fixture";
import { fictional, sample } from "./fixtures";

// Synthetic S01 PC data (invented grades, real structure). Hand values:
//  DP  = (12×20 + 15×20)/40 = 13.5, pending 60
//  OBM = (7×20 + 10×20)/40 = 8.5, pending 60
//  ACF 11 · OAC 11 · MECA 3 · TAA 12.8 · CAML 8.4 · NUM 15 · no pending
//  APIS, DDRS, IAG, ATEXE, ATEXO, LM, CB, BOOL, CDSF.*: no assessment
const plan = planImport(parseAurigaCsv(syntheticExport), S01_2627, "PC");
const as: Assessment[] = plan.rows.map((r) => ({ id: r.id, subjectId: r.suggestedSubjectId, coefficient: r.coefficient, status: r.status, grade: r.grade }));
const cur = buildCurriculum(S01_2627, "PC");
const subject = (id: string) => cur.ues.flatMap((u) => u.subjects).find((s) => s.id === id)!;
const ue = (id: string) => cur.ues.find((u) => u.id === id)!;
const P = "2627_I_INF_FISE_S01_";

describe("subject goals (fictional curriculum)", () => {
  const A = fictional.ues[0]!.subjects[0]!;
  const B = fictional.ues[0]!.subjects[1]!;
  const C = fictional.ues[1]!.subjects[0]!;
  it("A = (12 + 15×2)/3 = 14, A3 pending coef 1: 10 is secured (needs (30−42)/1 < 0)", () => {
    const t = subjectTarget(A, sample, 10);
    expect(t).toMatchObject({ status: "secured", required: 0, current: 14, margin: 4, pendingCount: 1 });
  });
  it("A, goal 15: (15×4 − 42)/1 = 18 → needs", () => {
    const t = subjectTarget(A, sample, 15);
    expect(t.status).toBe("needs");
    expect(t.required).toBeCloseTo(18, 12);
  });
  it("A, goal 16: (64 − 42) = 22 > 20 → impossible, max 62/4 = 15.5", () => {
    const t = subjectTarget(A, sample, 16);
    expect(t).toMatchObject({ status: "impossible", required: null });
    expect(t.maxAchievable).toBeCloseTo(15.5, 12);
  });
  it("B = 8 with one pending coef 1: goal 10 needs (20 − 8)/1 = 12", () => {
    const t = subjectTarget(B, sample, 10);
    expect(t.status).toBe("needs");
    expect(t.required).toBeCloseTo(12, 12);
  });
  it("C: an absence is not pending and not zero → no pending, 10 met", () => {
    expect(subjectTarget(C, sample, 10)).toMatchObject({ status: "met_no_pending", required: null, current: 10 });
    expect(subjectTarget(C, sample, 12).status).toBe("missed_no_pending");
  });
  it("no data at all", () => {
    expect(subjectTarget(A, [], 10)).toMatchObject({ status: "no_data", current: null, margin: null });
  });
  it("only pending assessments: needs exactly the target", () => {
    const t = subjectTarget(A, [{ id: "x", subjectId: "A", coefficient: 2, status: "upcoming", grade: null }], 12);
    expect(t.status).toBe("needs");
    expect(t.required).toBeCloseTo(12, 12);
  });
  it("is marked unreliable while the ECUE formula is an assumption", () => {
    expect(subjectTarget(A, sample, 10)).toMatchObject({ reliable: false, rules: ["ECUE_WEIGHTED_BY_ASSESSMENT_COEF"] });
  });
});

describe("subject goals (synthetic S01 PC)", () => {
  it("DP 13.5, pending 60: keep 10 with (1000 − 540)/60 = 7.66…", () => {
    const t = subjectTarget(subject("S01.CN.DP"), as, 10);
    expect(t.status).toBe("keep");
    expect(t.required).toBeCloseTo(460 / 60, 12);
    expect(t.pendingWeight).toBe(60);
  });
  it("DP goals 12 (keep) / 14 / 16 (needs): (1200−540)/60 = 11, (1400−540)/60 = 14.33…, (1600−540)/60 = 17.66…", () => {
    expect(subjectTarget(subject("S01.CN.DP"), as, 12)).toMatchObject({ status: "keep" }); // 13.5 ≥ 12 already
    expect(subjectTarget(subject("S01.CN.DP"), as, 14)).toMatchObject({ status: "needs" });
    expect(subjectTarget(subject("S01.CN.DP"), as, 12).required).toBeCloseTo(660 / 60, 12);
    expect(subjectTarget(subject("S01.CN.DP"), as, 14).required).toBeCloseTo(860 / 60, 12);
    expect(subjectTarget(subject("S01.CN.DP"), as, 16).required).toBeCloseTo(1060 / 60, 12);
  });
  it("DP free goal 17.5: (1750 − 540)/60 = 20.16… > 20 → impossible", () => {
    expect(subjectTarget(subject("S01.CN.DP"), as, 17.5).status).toBe("impossible");
  });
  it("DP goal 5 is secured: (500 − 540)/60 < 0", () => {
    expect(subjectTarget(subject("S01.CN.DP"), as, 5)).toMatchObject({ status: "secured", required: 0 });
  });
  it("OBM 8.5, pending 60: needs (1000 − 340)/60 = 11", () => {
    const t = subjectTarget(subject("S01.CN.OBM"), as, 10);
    expect(t.status).toBe("needs");
    expect(t.required).toBeCloseTo(660 / 60, 12);
  });
  it("MECA 3 without pending is missed, never 'secured'; APIS has no data", () => {
    expect(subjectTarget(subject("S01.CN.MECA"), as, 10).status).toBe("missed_no_pending");
    expect(subjectTarget(subject("S01.AG.ACF"), as, 10).status).toBe("met_no_pending");
    expect(subjectTarget(subject("S01.CN.APIS"), as, 10).status).toBe("no_data");
  });
});

describe("UE goals (maquette coefficients, assumption R5)", () => {
  // Concevoir(x) = (12.8×2 + 11 + 3 + 3×(340+60x)/100 + 4×(540+60x)/100)/11 = (71.4 + 4.2x)/11 ; APIS left out.
  it("Concevoir 10.82… keeps 10 with (110 − 71.4)/4.2 = 9.19…", () => {
    const t = ueTarget(ue("S01.CN"), as, 10);
    expect(t.status).toBe("keep");
    expect(t.current).toBeCloseTo(119.1 / 11, 12);
    expect(t.required).toBeCloseTo(38.6 / 4.2, 12);
    expect(t.emptySubjects).toEqual(["S01.CN.APIS"]);
    expect(t.pendingSubjects).toBe(2);
    expect(t).toMatchObject({ reliable: false, assumptions: [] });
  });
  it("Concevoir goal 12: (132 − 71.4)/4.2 = 14.42…; goal 15 impossible (max 155.4/11 = 14.12…)", () => {
    expect(ueTarget(ue("S01.CN"), as, 12).required).toBeCloseTo(60.6 / 4.2, 12);
    const t = ueTarget(ue("S01.CN"), as, 15);
    expect(t.status).toBe("impossible");
    expect(t.maxAchievable).toBeCloseTo(155.4 / 11, 12);
  });
  it("opt-in assumption: APIS as one pending ECUE → (71.4 + 8.2x)/15, goal 10 needs 78.6/8.2", () => {
    const t = ueTarget(ue("S01.CN"), as, 10, { emptySubjectsAsPending: true });
    expect(t.required).toBeCloseTo(78.6 / 8.2, 12);
    expect(t.current).toBeCloseTo(119.1 / 11, 12); // the real current value is unchanged
    expect(t).toMatchObject({ assumptions: ["EMPTY_ECUE_AS_PENDING"], reliable: false, pendingSubjects: 3 });
  });
  it("Agir: only ACF graded (11) → met with no pending; with the assumption (33 + 2x)/5 → 8.5", () => {
    expect(ueTarget(ue("S01.AG"), as, 10).status).toBe("met_no_pending");
    expect(ueTarget(ue("S01.AG"), as, 10, { emptySubjectsAsPending: true }).required).toBeCloseTo(8.5, 12);
  });
  it("CDSF has no data", () => {
    expect(ueTarget(ue("S01.CDSF"), as, 10).status).toBe("no_data");
  });
  it("does not mutate the input", () => {
    const before = JSON.stringify(as);
    ueTarget(ue("S01.CN"), as, 10, { emptySubjectsAsPending: true });
    expect(JSON.stringify(as)).toBe(before);
  });
});

describe("semester goals and watch list", () => {
  const t = semesterTargets(cur, as, { default: 10 });
  it("never computes a semester goal (UE weights unknown)", () => {
    expect(Object.keys(t)).toEqual(["target", "subjects", "ues"]);
  });
  it("orders by urgency: impossible, needs, keep (highest grade first), then missed", () => {
    expect(watchList(t).map((i) => `${i.status}:${i.id}`)).toEqual([
      "needs:S01.CN.OBM",
      "keep:S01.CN",
      "keep:S01.CN.DP",

      "missed_no_pending:S01.CN.MECA",
      "missed_no_pending:S01.PR.CAML",
    ]);
  });
  it("per-item goals override the default", () => {
    const t2 = semesterTargets(cur, as, { default: 10, perSubject: { "S01.CN.DP": 16 }, perUE: { "S01.CN": 15 } });
    expect(t2.subjects.find((s) => s.id === "S01.CN.DP")).toMatchObject({ target: 16, status: "needs" });
    expect(t2.subjects.find((s) => s.id === "S01.CN.DP")?.required).toBeCloseTo(1060 / 60, 12);
    expect(t2.ues.find((u) => u.id === "S01.CN")?.status).toBe("impossible");
    expect(watchList(t2)[0]).toMatchObject({ kind: "ue", id: "S01.CN", status: "impossible" });
  });
  it("counts statuses", () => {
    const c = countStatuses(t.subjects);
    expect(c).toMatchObject({ needs: 1, keep: 1, missed_no_pending: 2, impossible: 0, secured: 0 });
    expect(Object.values(c).reduce((a, b) => a + b, 0)).toBe(t.subjects.length);
  });
});

describe("simulator", () => {
  const before = JSON.stringify(as);
  it("fills a pending grade: DP_EXA_2 = 15 → DP (540 + 900)/100 = 14.4, Concevoir 122.7/11", () => {
    const s = simulate(cur, as, { id: "s1", name: "s1", grades: { [`${P}CN_PC_DP_EXA_2`]: 15 } });
    const cn = s.result.ues.find((u) => u.ueId === "S01.CN")!;
    expect(cn.subjects.find((x) => x.subjectId === "S01.CN.DP")?.value).toBeCloseTo(14.4, 12);
    expect(cn.value).toBeCloseTo(122.7 / 11, 12);
    expect(s.applied).toEqual([`${P}CN_PC_DP_EXA_2`]);
    expect(s.assessments.find((a) => a.id === `${P}CN_PC_DP_EXA_2`)).toMatchObject({ simulated: true, grade: 15 });
    expect(JSON.stringify(as)).toBe(before);
  });
  it("leaves real grades alone unless overrideReal", () => {
    const sc = { id: "s", name: "s", grades: { [`${P}AG_ACF_EXO_1`]: 8 } };
    expect(simulate(cur, as, sc).ignored).toEqual([`${P}AG_ACF_EXO_1`]);
    expect(simulate(cur, as, sc).result.ues[0]?.value).toBeCloseTo(11, 12);
    expect(simulate(cur, as, sc, { overrideReal: true }).result.ues[0]?.value).toBeCloseTo(8, 12);
    expect(JSON.stringify(as)).toBe(before);
  });
  it("simulates an ECUE with no data: APIS 10 → Concevoir (119.1 + 40)/15", () => {
    const s = simulate(cur, as, { id: "s", name: "s", grades: { [ecueScenarioKey("S01.CN.APIS")]: 10 } });
    expect(s.result.ues.find((u) => u.ueId === "S01.CN")?.value).toBeCloseTo(159.1 / 15, 12);
  });
  it("ignores out-of-range grades, unknown ids and ECUE keys that already have data", () => {
    const s = simulate(cur, as, { id: "s", name: "s", grades: { [`${P}CN_PC_DP_EXA_2`]: 25, nope: 10, [ecueScenarioKey("S01.CN.DP")]: 12, [ecueScenarioKey("S02.X")]: 12 } });
    expect(s.applied).toEqual([]);
    expect(s.ignored).toHaveLength(4);
  });
  it("compares real and several scenarios side by side", () => {
    const { rows } = compareScenarios(cur, as, [
      { id: "a", name: "a", grades: { [`${P}CN_PC_DP_EXA_2`]: 15 } },
      { id: "b", name: "b", grades: { [`${P}CN_PC_OBM_EXA_3`]: 20 } }, // OBM (340 + 1200)/100 = 15.4
    ]);
    const row = (id: string) => rows.find((r) => r.id === id)!;
    expect(row("S01.CN.DP").real).toBeCloseTo(13.5, 12);
    expect(row("S01.CN.DP").simulated[0]).toBeCloseTo(14.4, 12);
    expect(row("S01.CN.DP").simulated[1]).toBeCloseTo(13.5, 12);
    expect(row("S01.CN.OBM").simulated[1]).toBeCloseTo(15.4, 12);
    // Concevoir with OBM 15.4: (119.1 + 3×6.9)/11 = 139.8/11 = 12.70…
    expect(row("S01.CN").simulated[1]).toBeCloseTo(139.8 / 11, 12);
    expect(row("S01.PI.ADP").changed).toBe(false);
    expect(row("S01.CN").changed).toBe(true);
    expect(rows.filter((r) => r.kind === "ue")).toHaveLength(5);
  });
  it("simulateSubject returns one ECUE value", () => {
    expect(simulateSubject(cur, as, { id: "s", name: "s", grades: { [`${P}CN_PC_DP_EXA_2`]: 0 } }, "S01.CN.DP")).toBeCloseTo(5.4, 12);
    expect(simulateSubject(cur, as, { id: "s", name: "s", grades: {} }, "nope")).toBeNull();
  });
});

describe("dashboard hint ueAim (goal 10 at UE level)", () => {
  const mk = (coefs: (number | null)[]) => ({
    id: "U", code: "U", name: "U", weight: { value: null, status: "needs_validation" as const },
    subjects: coefs.map((c, i) => ({ id: `S${i + 1}`, name: `S${i + 1}`, codePatterns: [], coefficient: { value: c, status: "extracted" as const } })),
  });
  const g = (id: string, s: string, coef: number | null, grade: number): Assessment => ({ id, subjectId: s, coefficient: coef, status: "graded", grade });
  const p = (id: string, s: string, coef: number | null): Assessment => ({ id, subjectId: s, coefficient: coef, status: "awaiting_grade", grade: null });

  it("one remaining assessment: the hint is the grade for that assessment", () => {
    // S1 (coef 2) = 8, S2 (coef 1) one pending → (16 + x)/3 = 10 → x = 14
    const r = ueAim(mk([2, 1]), [g("a", "S1", 1, 8), p("b", "S2", 1)]);
    expect(r).toMatchObject({ kind: "aim", remainingCount: 1, remainingCountExact: true });
    expect(r.required).toBeCloseTo(14, 12);
  });
  it("several remaining assessments with different coefficients", () => {
    // S1 (coef 2): 10 (c1) + pending (c3) → (10 + 3x)/4 ; S2 (coef 1): pending → x
    // UE = (2(10 + 3x)/4 + x)/3 = (5 + 2.5x)/3 = 10 → x = 10 ; goal 12 → x = 31/2.5 = 12.4
    const as2 = [g("a", "S1", 1, 10), p("b", "S1", 3), p("c", "S2", 1)];
    expect(ueAim(mk([2, 1]), as2).required).toBeCloseTo(10, 12);
    expect(ueAim(mk([2, 1]), as2, 12).required).toBeCloseTo(12.4, 12);
    expect(ueAim(mk([2, 1]), as2).remainingCount).toBe(2);
  });
  it("already secured: (36 + 0)/3 = 12 ≥ 10", () => {
    expect(ueAim(mk([2, 1]), [g("a", "S1", 1, 18), p("b", "S2", 1)])).toMatchObject({ kind: "secured", required: null });
  });
  it("impossible: (4 + 20)/3 = 8 < 10", () => {
    expect(ueAim(mk([2, 1]), [g("a", "S1", 1, 2), p("b", "S2", 1)])).toMatchObject({ kind: "impossible", required: null });
  });
  it("unavailable when a pending coefficient or an ECUE coefficient is unknown", () => {
    expect(ueAim(mk([2, 1]), [g("a", "S1", 1, 12), p("b", "S2", null)]).kind).toBe("unavailable");
    expect(ueAim(mk([2, null]), [g("a", "S1", 1, 12), p("b", "S2", 1)]).kind).toBe("unavailable");
  });
  it("nothing remaining: no hint", () => {
    expect(ueAim(mk([2, 1]), [g("a", "S1", 1, 12), g("b", "S2", 1, 8)]).kind).toBe("none");
  });
  it("an empty grade is never zero: a pending assessment does not lower the current average", () => {
    expect(ueAim(mk([2, 1]), [g("a", "S1", 1, 12), p("b", "S2", 1)]).current).toBeCloseTo(12, 12);
  });
  it("an absence is not remaining work and not zero", () => {
    const r = ueAim(mk([1]), [g("a", "S1", 1, 12), { id: "b", subjectId: "S1", coefficient: 1, status: "absent", grade: null }]);
    expect(r.kind).toBe("none");
  });
  it("an ECUE with no assessment counts as remaining work, count not exact", () => {
    // S1 (coef 2) = 8 graded, S2 (coef 1) nothing → (16 + x)/3 → 14
    const r = ueAim(mk([2, 1]), [g("a", "S1", 1, 8)]);
    expect(r).toMatchObject({ kind: "aim", remainingCount: 1, remainingCountExact: false });
    expect(r.required).toBeCloseTo(14, 12);
  });

  // Synthetic S01 PC (see top of file), ECUEs with no assessment included:
  it("Concevoir: (71.4 + 4.2x + 4x)/15 = 10 → 78.6/8.2", () => {
    const r = ueAim(ue("S01.CN"), as);
    expect(r.kind).toBe("aim");
    expect(r.required).toBeCloseTo(78.6 / 8.2, 12);
    expect(r).toMatchObject({ remainingCount: 3, remainingCountExact: false, remainingSubjects: ["S01.CN.OBM", "S01.CN.DP", "S01.CN.APIS"] });
  });
  it("Agir: ACF 11 (coef 3), DDRS and IAG empty (coef 1 each) → (33 + 2x)/5 = 10 → 8.5", () => {
    expect(ueAim(ue("S01.AG"), as).required).toBeCloseTo(8.5, 12);
  });
  it("Piloter: (11+14+12)×3 + 3x + 3x over 15 = 10 → x = 6.5", () => {
    expect(ueAim(ue("S01.PI"), as).required).toBeCloseTo(6.5, 12);
  });
  it("Produire: (8.4×3 + 10.4×2 + 15 + 9x)/15 = 10 → (150 − 61)/9", () => {
    expect(ueAim(ue("S01.PR"), as).required).toBeCloseTo(89 / 9, 12);
  });
  it("CDSF: nothing known, every ECUE remaining → 10", () => {
    expect(ueAim(ue("S01.CDSF"), as)).toMatchObject({ kind: "aim", current: null });
    expect(ueAim(ue("S01.CDSF"), as).required).toBeCloseTo(10, 12);
  });
  it("does not change the existing UE averages", () => {
    const before = JSON.stringify(as);
    ueAim(ue("S01.CN"), as);
    expect(JSON.stringify(as)).toBe(before);
    expect(ueAim(ue("S01.CN"), as).current).toBeCloseTo(119.1 / 11, 12);
  });
});
