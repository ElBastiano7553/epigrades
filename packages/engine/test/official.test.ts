/**
 * Official referential S1 PC, Auriga links and strict calculations (design V2).
 * Every expected value is computed by hand in a comment. Grades are INVENTED.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  computeEcue,
  ecueTone,
  listedEvaluations,
  evaluationFingerprint,
  findOfficialEvaluation,
  indicativeUEAverage,
  linkAuriga,
  replacedSimulationKeys,
  requiredFor,
  resolveLinks,
  REFERENTIAL_S01_PC as REF,
  getReferential,
  type LinkDecision,
  type OfficialEcue,
  type RealAssessment,
  type Referential,
} from "../src/index";

const P = "2627_I_INF_FISE_S01_";
const ecue = (id: string) => REF.ecues.find((e) => e.subjectId === id)!;
const graded = (code: string, grade: number, coefficient: number | null = null): RealAssessment => ({ id: P + code, subjectId: null, coefficient, status: "graded", grade });
const pending = (code: string, coefficient: number | null = null): RealAssessment => ({ id: P + code, subjectId: null, coefficient, status: "awaiting_grade", grade: null });

function compute(e: OfficialEcue, as: RealAssessment[], sims: Record<string, number> = {}, decisions: LinkDecision[] = [], ref: Referential = REF) {
  const links = resolveLinks(as, decisions, ref);
  return computeEcue(e, { assessments: as, links, simulations: sims });
}

describe("referential S1 PC", () => {
  it("has the 22 ECUE of S1 PC and stays identical to the documented JSON", () => {
    expect(REF.ecues).toHaveLength(22);
    expect(REF.version).toBe("2026-12-13.2");
    // Adapted 2026-12-13: the served referential = the sheets + the owner's declared matches.
    expect(getReferential("S01")).toMatchObject({ ecues: REF.ecues, version: `${REF.version}+owner.2` });
    expect(getReferential("S02")).toBeNull(); // D1: no S2 referential
    const json = JSON.parse(readFileSync(fileURLToPath(new URL("../../../docs/refonte-academique/referentiel-S01-PC.json", import.meta.url)), "utf8"));
    expect(json.version).toBe(REF.version);
    for (const j of json.ecues) {
      const e = ecue(j.id);
      expect(e.reliability).toBe(j.reliability);
      expect(e.officialCode).toBe(j.officialCode ?? null);
      expect(e.evaluations.map((x) => [x.rank, x.code, x.label, x.description, x.weightPct])).toEqual(
        j.evaluations.map((x: { rank: number; code: string; label: string; description: string; weightPct: number | null }) => [x.rank, x.code, x.label, x.description, x.weightPct]),
      );
    }
  });

  it("documented ECUE sum to 100 %, IAG keeps unknown weights, reliabilities as decided", () => {
    const documented = REF.ecues.filter((e) => e.reliability === "documented");
    expect(documented).toHaveLength(18); // 22 − IAG − MECA − CDSF ×2
    for (const e of documented) expect(e.evaluations.reduce((s, x) => s + (x.weightPct ?? NaN), 0)).toBeCloseTo(100, 9);
    const iag = ecue("S01.AG.IAG");
    expect(iag.reliability).toBe("incomplete");
    expect(iag.evaluations.map((x) => [x.label, x.weightPct])).toEqual([["Oral", null], ["Devoir maison (DM)", null]]);
    expect(ecue("S01.CN.MECA").reliability).toBe("contradictory");
    expect(ecue("S01.CDSF.PIL").reliability).toBe("information_only");
    expect(ecue("S01.CDSF.CON").reliability).toBe("information_only");
    // Retakes at 0 % (D7): PET rank 4, C rank 1.
    expect(REF.ecues.flatMap((e) => e.evaluations).filter((x) => x.retake).map((x) => [x.key, x.weightPct])).toEqual([["S01.PR.PET#4", 0], ["S01.PR.CB#1", 0]]);
    // Keys are unique.
    const keys = REF.ecues.flatMap((e) => e.evaluations.map((x) => x.key));
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("Auriga links (matrix, synthetic codes and coefficients of the real export)", () => {
  const rows: [string, number, string, string | null][] = [
    ["AG_ACF_EXO_1", 30, "confirmed", "S01.AG.ACF#1"],
    ["CN_TAA_DMA", 30, "confirmed", "S01.CN.TAA#1"],
    ["CN_TAA_EXF", 70, "confirmed", "S01.CN.TAA#2"],
    ["CN_PC_OBM_EXA_3", 60, "confirmed", "S01.CN.OBM#3"],
    ["CN_PC_DP_EXA_1", 20, "confirmed", "S01.CN.DP#1"],
    ["CN_PC_DP_EXA_2", 60, "confirmed", "S01.CN.DP#2"],
    ["CN_PC_DP_DMA", 20, "confirmed", "S01.CN.DP#3"],
    ["PI_ADP_EXA", 10, "confirmed", "S01.PI.ADP#1"],
    ["PI_MDT_EXF", 100, "confirmed", "S01.PI.MDT#1"],
    ["PI_GDG_EXF", 100, "confirmed", "S01.PI.GDG#1"],
    ["PR_CAML_EXF", 70, "confirmed", "S01.PR.CAML#1"],
    ["PR_CAML_EXA", 30, "confirmed", "S01.PR.CAML#2"],
    ["PR_PET_FAF", 20, "confirmed", "S01.PR.PET#1"],
    ["PR_PET_EXO", 20, "confirmed", "S01.PR.PET#2"],
    ["PR_PET_EXF_1", 60, "confirmed", "S01.PR.PET#3"],
    ["PR_NUM_EXA_2", 90, "confirmed", "S01.PR.NUM#2"],
    ["CN_OAC_EXA_2", 45, "twin_order", "S01.CN.OAC#3"], // D5: 2nd of the two identical EXA 45 % (ranks 2, 3)
    ["CN_PC_OBM_EXA_1", 20, "proposed", "S01.CN.OBM#1"], // D5: two EXA 20 % with different descriptions
    ["CN_PC_OBM_EXA_2", 20, "proposed", "S01.CN.OBM#2"],
    ["PR_NUM_EXA_1", 10, "proposed", "S01.PR.NUM#1"], // D6: EXA code, weight of the DMA 10 %
    ["CN_PC_MECA_EXA_2", 40, "contradiction", null], // D3: sheet says 45 %
    ["CN_PA_ASF_EXA_3", 40, "out_of_scope", null], // D11
    ["CN_PA_GEO_EXA_2", 50, "out_of_scope", null],
    ["CN_PA_SEM_EXA_1", 40, "out_of_scope", null],
    ["CN_PA_SEM_EXA_2", 60, "out_of_scope", null],
  ];
  it.each(rows)("%s (%d) → %s", (code, coef, kind, key) => {
    const l = linkAuriga(P + code, coef, REF);
    expect(l.kind).toBe(kind);
    expect(l.officialKey).toBe(key);
  });

  it("counts match the evaluation matrix: 16 confirmed, 1 twin, 3 proposed, 1 contradiction, 4 PA", () => {
    const kinds = rows.map(([c, w]) => linkAuriga(P + c, w, REF).kind);
    const count = (k: string) => kinds.filter((x) => x === k).length;
    expect([count("confirmed"), count("twin_order"), count("proposed"), count("contradiction"), count("out_of_scope")]).toEqual([16, 1, 3, 1, 4]);
  });

  it("never links IAG, CDSF, unknown codes or malformed suffixes", () => {
    expect(linkAuriga(`${P}CDSF_PRJ`, 100, REF).kind).toBe("information_only");
    expect(linkAuriga(`${P}XX_YY_EXA`, 100, REF).kind).toBe("unknown");
    expect(linkAuriga(`${P}CN_PC_DP_EXA_X`, 20, REF).kind).toBe("unknown");
    expect(linkAuriga(`${P}CN_PC_DP_ZZZ`, 20, REF).kind).toBe("unknown");
    // OBM EXA 20 without a rank cannot pick between the two: unknown.
    expect(linkAuriga(`${P}CN_PC_OBM_EXA`, 20, REF).kind).toBe("unknown");
    // A prefix of another code does not match (PR_C vs PR_CAML).
    expect(linkAuriga(`${P}PR_CAML_EXA`, 30, REF).subjectId).toBe("S01.PR.CAML");
    expect(linkAuriga(`${P}PR_C_EXF`, 60, REF).officialKey).toBe("S01.PR.CB#3");
  });
});

describe("decisions and resolution", () => {
  const obm1 = graded("CN_PC_OBM_EXA_1", 12, 20);
  const fp = (key: string) => evaluationFingerprint(findOfficialEvaluation(REF, key)!.evaluation);
  const decide = (id: string, key: string, decision: "confirmed" | "rejected", fingerprint = fp(key)): LinkDecision => ({ assessmentId: id, officialKey: key, decision, fingerprint, referentialVersion: REF.version, at: "2026-12-13T00:00:00Z" });

  it("a proposal counts only after confirmation; rejection keeps it out", () => {
    expect(resolveLinks([obm1], [], REF).get(obm1.id)).toMatchObject({ kind: "proposed", effective: false, decision: null });
    expect(resolveLinks([obm1], [decide(obm1.id, "S01.CN.OBM#1", "confirmed")], REF).get(obm1.id)).toMatchObject({ effective: true, decision: "confirmed" });
    expect(resolveLinks([obm1], [decide(obm1.id, "S01.CN.OBM#1", "rejected")], REF).get(obm1.id)).toMatchObject({ effective: false, decision: "rejected" });
  });

  it("a decision is never moved to another evaluation (other key or changed evaluation)", () => {
    // Adapted 2026-12-13: the student may name the strict twin (same code, same 20 %) of the
    // proposal — they know which exam it was — but never another evaluation (60 % written exam).
    expect(resolveLinks([obm1], [decide(obm1.id, "S01.CN.OBM#3", "confirmed")], REF).get(obm1.id)!.effective).toBe(false);
    expect(resolveLinks([obm1], [decide(obm1.id, "S01.CN.OBM#2", "confirmed")], REF).get(obm1.id)).toMatchObject({ effective: true, officialKey: "S01.CN.OBM#2", placement: "S01.CN.OBM#2" });
    expect(resolveLinks([obm1], [decide(obm1.id, "S01.CN.OBM#1", "confirmed", "stale")], REF).get(obm1.id)!.effective).toBe(false);
    // Confirming an automatic or contradictory link changes nothing.
    const meca = graded("CN_PC_MECA_EXA_2", 15, 40);
    expect(resolveLinks([meca], [decide(meca.id, "S01.CN.MECA#1", "confirmed")], REF).get(meca.id)!.effective).toBe(false);
  });

  it("a manual entry counts only once attached by the student", () => {
    const m: RealAssessment = { id: "manual:1", subjectId: "S01.CN.DP", coefficient: 60, status: "graded", grade: 9 };
    expect(resolveLinks([m], [], REF).get(m.id)).toMatchObject({ kind: "manual", effective: false });
    expect(resolveLinks([m], [decide(m.id, "S01.CN.DP#2", "confirmed")], REF).get(m.id)).toMatchObject({ kind: "manual", effective: true, officialKey: "S01.CN.DP#2" });
  });

  it("two real grades on one evaluation: neither counts (duplicate)", () => {
    const m: RealAssessment = { id: "manual:1", subjectId: "S01.CN.DP", coefficient: 60, status: "graded", grade: 9 };
    const a = graded("CN_PC_DP_EXA_2", 11, 60);
    const r = resolveLinks([m, a], [decide(m.id, "S01.CN.DP#2", "confirmed")], REF);
    expect([r.get(m.id)!.kind, r.get(a.id)!.kind]).toEqual(["duplicate", "duplicate"]);
    expect(r.get(a.id)!.effective).toBe(false);
  });
});

describe("ECUE calculations", () => {
  const dp = ecue("S01.CN.DP"); // #1 EXA 20 %, #2 EXA 60 %, #3 DMA 20 %
  const dpRows = [graded("CN_PC_DP_EXA_1", 15, 20), graded("CN_PC_DP_DMA", 12, 20), pending("CN_PC_DP_EXA_2", 60)];

  it("provisional average, bounds and single required grade", () => {
    const c = compute(dp, dpRows);
    // (20×15 + 20×12) / 40 = 540 / 40 = 13.5
    expect(c.average).toEqual({ value: 13.5, final: false, reason: null });
    // min = 0.2×15 + 0.2×12 = 5.4 ; max = 5.4 + 20×0.6 = 17.4
    expect(c.bounds!.min).toBeCloseTo(5.4, 12);
    expect(c.bounds!.max).toBeCloseTo(17.4, 12);
    expect(c.status).toBeNull();
    expect(c.remaining).toBe(1);
    // (10 − 5.4) / 0.6 = 7.666…
    const r = requiredFor(c, "S01.CN.DP#2");
    expect(r.kind).toBe("single");
    if (r.kind === "single") {
      expect(r.required.kind).toBe("needed");
      expect(r.required.value).toBeCloseTo(23 / 3, 12);
    }
  });

  it("simulations never count in the provisional average nor in the guarantee", () => {
    const rows = [graded("CN_PC_DP_EXA_1", 15, 20), pending("CN_PC_DP_EXA_2", 60)];
    const c = compute(dp, rows, { "S01.CN.DP#2": 20, "S01.CN.DP#3": 20 });
    expect(c.average.value).toBe(15);
    // min stays 0.2×15 = 3 even with 20 simulated everywhere.
    expect(c.bounds!.min).toBeCloseTo(3, 12);
    expect(c.status).toBeNull();
    // With simulations: 3 + 0.6×20 + 0.2×20 = 19 (details only).
    expect(c.withSimulations).toBeCloseTo(19, 12);
    expect(c.evaluations.map((v) => v.state)).toEqual(["R", "S", "S"]);
  });

  // Synthetic sheet 30 / 30 / 40 % for the example of the specification.
  const ex: OfficialEcue = {
    subjectId: "S01.T.EX", officialCode: `${P}T_EX`, officialTitle: "Exemple", document: null, threshold: null, reliability: "documented",
    evaluations: [30, 30, 40].map((w, i) => ({ key: `S01.T.EX#${i + 1}`, rank: i + 1, code: `E${i + 1}`, label: `E${i + 1}`, description: "", weightPct: w, retake: false, source: { document: "x", page: 1 } })),
  };
  const exRef: Referential = { ...REF, ecues: [ex] };

  it("specification example: 12 real, 14 simulated → 5.5 needed on the third", () => {
    const c = compute(ex, [graded("T_EX_E1", 12, 30)], { "S01.T.EX#2": 14 }, [], exRef);
    // B = 0.3×12 + 0.3×14 = 7.8 ; x = (10 − 7.8) / 0.4 = 5.5
    const r = requiredFor(c, "S01.T.EX#3");
    expect(r).toMatchObject({ kind: "single", simulated: ["S01.T.EX#2"] });
    if (r.kind === "single") expect(r.required.value).toBeCloseTo(5.5, 12);
    // Changing the simulation recomputes at once: 18 → (10 − 3.6 − 5.4) / 0.4 = 2.5
    const r2 = requiredFor(compute(ex, [graded("T_EX_E1", 12, 30)], { "S01.T.EX#2": 18 }, [], exRef), "S01.T.EX#3");
    if (r2.kind === "single") expect(r2.required.value).toBeCloseTo(2.5, 12);
  });

  it("several unknown evaluations: uniform value and range", () => {
    const c = compute(ex, [graded("T_EX_E1", 10, 30)], {}, [], exRef);
    // base = 3 ; for #3 (0.4), other unknown #2 (0.3)
    const r = requiredFor(c, "S01.T.EX#3");
    expect(r.kind).toBe("range");
    if (r.kind === "range") {
      expect(r.uniform.value).toBeCloseTo(10, 12); // (10 − 3) / 0.7
      expect(r.othersAt20.value).toBeCloseTo(1 / 0.4, 12); // (10 − 3 − 6) / 0.4 = 2.5
      expect(r.othersAt0.value).toBeCloseTo(17.5, 12); // 7 / 0.4
      expect(r.otherUnknown).toEqual(["S01.T.EX#2"]);
    }
  });

  it("objective already reached, secured; and unreachable, impossible (never capped)", () => {
    const high = compute(ex, [graded("T_EX_E1", 20, 30), graded("T_EX_E2", 20, 30)], {}, [], exRef);
    // min = 6 + 6 = 12 ≥ 10 → secured ; #3: (10 − 12) / 0.4 = −5 → reached
    expect(high.status).toBe("secured");
    const r = requiredFor(high, "S01.T.EX#3");
    expect(r.kind === "single" && r.required).toEqual({ kind: "reached", value: -5 });
    const low = compute(ex, [graded("T_EX_E1", 0, 30), graded("T_EX_E2", 2, 30)], {}, [], exRef);
    // max = 0.6 + 20×0.4 = 8.6 < 10 → unreachable ; #3: (10 − 0.6) / 0.4 = 23.5 → impossible
    expect(low.status).toBe("unreachable");
    const r2 = requiredFor(low, "S01.T.EX#3");
    expect(r2.kind === "single" && r2.required.kind).toBe("impossible");
    if (r2.kind === "single") expect(r2.required.value).toBeCloseTo(23.5, 12);
    // A simulated 0 makes the hypothesis impossible, a simulated 20 makes it reached.
    const s0 = requiredFor(compute(ex, [graded("T_EX_E1", 5, 30)], { "S01.T.EX#2": 0 }, [], exRef), "S01.T.EX#3");
    expect(s0.kind === "single" && s0.required.kind).toBe("impossible"); // (10 − 1.5) / 0.4 = 21.25
    const s20 = requiredFor(compute(ex, [graded("T_EX_E1", 20, 30)], { "S01.T.EX#2": 20 }, [], exRef), "S01.T.EX#3");
    expect(s20.kind === "single" && s20.required.kind).toBe("reached"); // (10 − 12) / 0.4 < 0
  });

  it("retake at 0 % is shown but never counted; final average (PET)", () => {
    const pet = ecue("S01.PR.PET");
    const c = compute(pet, [graded("PR_PET_FAF", 16, 20), graded("PR_PET_EXO", 12, 20), graded("PR_PET_EXF_1", 8, 60), graded("PR_PET_EXF_2", 18, 0)]);
    // (20×16 + 20×12 + 60×8) / 100 = 1040 / 100 = 10.4 ; the retake (18) is ignored.
    expect(c.average.value).toBeCloseTo(10.4, 12);
    expect(c.average.final).toBe(true);
    expect(c.status).toBe("secured");
    expect(c.evaluations[3]).toMatchObject({ state: "X", excluded: "retake", grade: 18 });
    expect(requiredFor(c, "S01.PR.PET#4")).toEqual({ kind: "unavailable", reason: "not_unknown" });
  });

  it("non-numeric value (VA): never 0, no required grade, no guarantee", () => {
    const rows = [graded("CN_PC_DP_EXA_1", 15, 20), graded("CN_PC_DP_DMA", 12, 20), { ...pending("CN_PC_DP_EXA_2", 60), rawValue: "VA" }];
    const c = compute(dp, rows);
    expect(c.blocked).toBe("non_numeric");
    expect(c.average.value).toBe(13.5); // VA ignored, not 0
    expect(c.status).toBeNull();
    expect(c.evaluations[1]).toMatchObject({ state: "X", rawValue: "VA" });
    // An absence (manual status) is handled the same way.
    const abs = compute(dp, [{ ...graded("CN_PC_DP_EXA_1", 0, 20), status: "absent", grade: null }]);
    expect(abs.blocked).toBe("non_numeric");
    expect(abs.average.value).toBeNull();
  });

  it("MECA: average restricted to reliable evaluations, EXA_2 named as excluded, no guarantee", () => {
    const meca = ecue("S01.CN.MECA");
    const exa2 = graded("CN_PC_MECA_EXA_2", 18, 40);
    const c = compute(meca, [exa2, graded("CN_PC_MECA_DMA", 12, 10)]);
    expect(c.blocked).toBe("contradictory");
    expect(c.average.value).toBe(12); // DMA only
    expect(c.notCounted).toEqual([exa2.id]);
    expect(c.status).toBeNull();
    expect(c.bounds).toBeNull();
    expect(requiredFor(c, "S01.CN.MECA#1")).toEqual({ kind: "unavailable", reason: "contradictory" });
  });

  it("IAG: no average with unknown weights; CDSF: nothing computed", () => {
    const iag = compute(ecue("S01.AG.IAG"), []);
    expect(iag.average).toEqual({ value: null, final: false, reason: "unknown_weights" });
    expect(iag.blocked).toBe("incomplete");
    expect(iag.status).toBeNull();
    const cdsf = compute(ecue("S01.CDSF.PIL"), []);
    expect(cdsf.average.reason).toBe("information_only");
    expect(cdsf.blocked).toBe("information_only");
  });

  it("proposed OBM grades stay out of the average until confirmed (Q4)", () => {
    const obm = ecue("S01.CN.OBM");
    const rows = [graded("CN_PC_OBM_EXA_1", 4, 20), graded("CN_PC_OBM_EXA_3", 14, 60)];
    expect(compute(obm, rows).average.value).toBe(14);
    expect(compute(obm, rows).notCounted).toEqual([rows[0]!.id]);
    const d: LinkDecision = { assessmentId: rows[0]!.id, officialKey: "S01.CN.OBM#1", decision: "confirmed", fingerprint: evaluationFingerprint(obm.evaluations[0]!), referentialVersion: REF.version, at: "" };
    // (20×4 + 60×14) / 80 = 920 / 80 = 11.5
    expect(compute(obm, rows, {}, [d]).average.value).toBe(11.5);
  });

  it("the real 'Piloter' case (ADP 10 % only) gives no guarantee", () => {
    const c = compute(ecue("S01.PI.ADP"), [graded("PI_ADP_EXA", 20, 10)]);
    // min = 0.1 × 20 = 2 < 10
    expect(c.status).toBeNull();
    expect(c.bounds!.min).toBeCloseTo(2, 12);
  });
});

describe("UE and simulations bookkeeping", () => {
  it("UE average is only indicative: no guarantee field at UE level (B1)", () => {
    const u = indicativeUEAverage([{ coefficient: 4, average: 13.5 }, { coefficient: 3, average: null }]);
    expect(u).toEqual({ value: 13.5, complete: false });
    expect(Object.keys(u).sort()).toEqual(["complete", "value"]);
    // (4×12 + 2×9) / 6 = 66 / 6 = 11
    expect(indicativeUEAverage([{ coefficient: 4, average: 12 }, { coefficient: 2, average: 9 }]).value).toBeCloseTo(11, 12);
  });

  it("only evaluations with an effective real result replace a simulation", () => {
    const rows = [graded("CN_PC_DP_EXA_1", 15, 20), pending("CN_PC_DP_EXA_2", 60), graded("CN_PC_OBM_EXA_1", 9, 20), { ...pending("PR_NUM_EXA_2", 90), rawValue: "ABI" }];
    const links = resolveLinks(rows, [], REF);
    expect([...replacedSimulationKeys(links, rows)].sort()).toEqual(["S01.CN.DP#1", "S01.PR.NUM#2"]);
  });
});

describe("one row per official evaluation (no duplicate, 2026-12-13)", () => {
  const obm = ecue("S01.CN.OBM");
  const meca = ecue("S01.CN.MECA");
  const fp = (key: string) => evaluationFingerprint(findOfficialEvaluation(REF, key)!.evaluation);
  const dec = (id: string, key: string, decision: "confirmed" | "rejected"): LinkDecision =>
    ({ assessmentId: id, officialKey: key, decision, fingerprint: fp(key), referentialVersion: REF.version, at: "" });
  const obmRows = () => [graded("CN_PC_OBM_EXA_1", 7, 20), graded("CN_PC_OBM_EXA_2", 10, 20), graded("CN_PC_OBM_EXA_3", 14, 60)];

  it("OBM: three Auriga rows on the three sheet evaluations, proposals shown in place and not counted", () => {
    const [e1, e2, e3] = obmRows();
    const c = compute(obm, [e1!, e2!, e3!]);
    expect(c.evaluations).toHaveLength(3);
    expect(c.unplaced).toEqual([]);
    expect(c.evaluations.map((v) => [v.evaluation.key, v.state, v.assessmentId, v.pending?.assessmentId ?? null, v.pending?.grade ?? null])).toEqual([
      ["S01.CN.OBM#1", "U", null, e1!.id, 7],
      ["S01.CN.OBM#2", "U", null, e2!.id, 10],
      ["S01.CN.OBM#3", "R", e3!.id, null, null],
    ]);
    expect(c.average.value).toBe(14); // only the automatic 60 % row counts (Q4)
    expect(c.notCounted).toEqual([e1!.id, e2!.id]); // still named as excluded
  });

  it("OBM: the student may confirm a row on its 20 % twin; each grade counts once", () => {
    const rows = obmRows();
    // The student knows EXA_1 was the course test (#2) and EXA_2 the MCQ (#1).
    const c = compute(obm, rows, {}, [dec(rows[0]!.id, "S01.CN.OBM#2", "confirmed"), dec(rows[1]!.id, "S01.CN.OBM#1", "confirmed")]);
    expect(c.evaluations.map((v) => [v.state, v.assessmentId, v.pending])).toEqual([
      ["R", rows[1]!.id, null],
      ["R", rows[0]!.id, null],
      ["R", rows[2]!.id, null],
    ]);
    // (20×10 + 20×7 + 60×14) / 100 = 1180 / 100 = 11.8
    expect(c.average.value).toBeCloseTo(11.8, 12);
    expect(c.unplaced).toEqual([]);
    // Only one confirmed on #2: the other proposal (#2 too) cannot sit there → its own row, still not counted.
    const half = compute(obm, rows, {}, [dec(rows[0]!.id, "S01.CN.OBM#2", "confirmed")]);
    expect(half.unplaced).toEqual([rows[1]!.id]);
    expect(half.evaluations[0]!.pending).toBeNull();
    // (20×7 + 60×14) / 80 = 980 / 80 = 12.25
    expect(half.average.value).toBeCloseTo(12.25, 12);
  });

  it("a rejected proposal leaves the evaluation free and gets its own row (to check)", () => {
    const rows = obmRows();
    const c = compute(obm, rows, {}, [dec(rows[0]!.id, "S01.CN.OBM#1", "rejected")]);
    expect(c.evaluations[0]!.pending).toBeNull();
    expect(c.unplaced).toEqual([rows[0]!.id]);
  });

  it("MECA: EXA_2 shown on the second sheet exam, contradiction kept, never counted, no guarantee", () => {
    const exa2 = graded("CN_PC_MECA_EXA_2", 3, 40);
    const c = compute(meca, [exa2]);
    expect(c.evaluations).toHaveLength(3);
    expect(c.unplaced).toEqual([]);
    expect(c.evaluations.map((v) => [v.evaluation.key, v.evaluation.weightPct, v.state, v.pending?.kind ?? null])).toEqual([
      ["S01.CN.MECA#1", 45, "U", null],
      ["S01.CN.MECA#2", 10, "U", null],
      ["S01.CN.MECA#3", 45, "U", "contradiction"],
    ]);
    expect(c.blocked).toBe("contradictory");
    expect(c.average.value).toBeNull();
    expect(c.status).toBeNull();
  });

  it("the colour status never uses simulations", () => {
    const dp = ecue("S01.CN.DP");
    const rows = [graded("CN_PC_DP_EXA_1", 15, 20), graded("CN_PC_DP_DMA", 12, 20)];
    expect(compute(dp, rows).status).toBeNull();
    expect(compute(dp, rows, { "S01.CN.DP#2": 20 }).status).toBeNull(); // 20 simulated: still not secured
    expect(compute(dp, rows, { "S01.CN.DP#2": 0 }).status).toBeNull(); // 0 simulated: still reachable
  });
});

describe("dashboard colour (ecueTone)", () => {
  it("green when secured, red when unreachable, neutral otherwise or when not reliable", () => {
    const taa = ecue("S01.CN.TAA");
    // TAA: DMA 30 %, EXF 70 %. 10 at DMA, 14 at EXF → 3 + 9.8 = 12.8 ≥ 10, all known: secured.
    expect(ecueTone(compute(taa, [graded("CN_TAA_DMA", 10, 30), graded("CN_TAA_EXF", 14, 70)]))).toBe("secured");
    const caml = ecue("S01.PR.CAML");
    // CAML: EXA 30 %, EXF 70 %. 7 and 9 → 2.1 + 6.3 = 8.4 < 10, nothing left: unreachable.
    expect(ecueTone(compute(caml, [graded("PR_CAML_EXA", 7, 30), graded("PR_CAML_EXF", 9, 70)]))).toBe("unreachable");
    // Only EXA at 7 → max 2.1 + 14 = 16.1: reachable → neutral (white), even below 10.
    expect(ecueTone(compute(caml, [graded("PR_CAML_EXA", 7, 30)]))).toBe("neutral");
    // Not reliable: MECA (contradiction), IAG (unknown weights), CDSF, no sheet → always neutral.
    expect(ecueTone(compute(ecue("S01.CN.MECA"), [graded("CN_PC_MECA_EXA_2", 0, 40), graded("CN_PC_MECA_DMA", 0, 10)]))).toBe("neutral");
    expect(ecueTone(compute(ecue("S01.AG.IAG"), []))).toBe("neutral");
    expect(ecueTone(compute(ecue("S01.CDSF.PIL"), []))).toBe("neutral");
    expect(ecueTone(null)).toBe("neutral");
  });

  it("simulations never change the colour", () => {
    const caml = ecue("S01.PR.CAML");
    const rows = [graded("PR_CAML_EXA", 2, 30)];
    // 0.6 + 14 = 14.6 → reachable; a simulated 0 would make it unreachable, a simulated 20 secured: ignored.
    expect(ecueTone(compute(caml, rows, { "S01.PR.CAML#2": 0 }))).toBe("neutral");
    expect(ecueTone(compute(caml, [graded("PR_CAML_EXA", 20, 30)], { "S01.PR.CAML#2": 20 }))).toBe("neutral");
  });
});

describe("retakes listed only when a real row exists (2026-12-13)", () => {
  const pet = ecue("S01.PR.PET");
  const keys = (c: ReturnType<typeof compute>) => listedEvaluations(c).map((v) => v.evaluation.key);
  it("no retake row without data; shown once Auriga has one; calculations unchanged", () => {
    const rows = [graded("PR_PET_FAF", 16, 20), graded("PR_PET_EXO", 12, 20), graded("PR_PET_EXF_1", 8, 60)];
    const c = compute(pet, rows);
    expect(c.evaluations).toHaveLength(4); // still in the engine
    expect(keys(c)).toEqual(["S01.PR.PET#1", "S01.PR.PET#2", "S01.PR.PET#3"]);
    // A retake published by Auriga (EXF, coefficient 0) is listed, and still never counted (D7).
    const withRetake = compute(pet, [...rows, graded("PR_PET_EXF_2", 15, 0)]);
    expect(keys(withRetake)).toEqual(["S01.PR.PET#1", "S01.PR.PET#2", "S01.PR.PET#3", "S01.PR.PET#4"]);
    expect(withRetake.evaluations[3]).toMatchObject({ state: "X", excluded: "retake", grade: 15 });
    // (20×16 + 20×12 + 60×8) / 100 = 1040 / 100 = 10.4, with or without the retake
    expect(c.average.value).toBeCloseTo(10.4, 12);
    expect(withRetake.average.value).toBeCloseTo(10.4, 12);
    expect(withRetake.status).toBe(c.status);
  });
  it("a manual grade attached by the student to the retake is listed", () => {
    const m: RealAssessment = { id: "manual:r", subjectId: "S01.PR.PET", coefficient: null, status: "graded", grade: 14 };
    const d: LinkDecision = { assessmentId: m.id, officialKey: "S01.PR.PET#4", decision: "confirmed", fingerprint: evaluationFingerprint(pet.evaluations[3]!), referentialVersion: REF.version, at: "" };
    const c = compute(pet, [m], {}, [d]);
    expect(keys(c)).toContain("S01.PR.PET#4");
    expect(c.average.value).toBeNull(); // the retake never counts
  });
});

describe("owner's rule: follow the sheet, then deduce; students confirm nothing (2026-12-13)", () => {
  const SERVED = getReferential("S01")!;
  const P2 = "2627_I_INF_FISE_S01_";
  // Codes and coefficients of the owner's export of 2026-12-13 (not personal). Grades INVENTED,
  // deliberately different from the real ones (public repository: no real grade, ever).
  const rows: [string, number, number | null][] = [
    ["AG_ACF_EXO_1", 30, 11], ["CN_OAC_EXA_2", 45, 13], ["CN_PA_ASF_EXA_3", 13, null], ["CN_PA_GEO_EXA_2", 20, null],
    ["CN_PA_SEM_EXA_1", 40, null], ["CN_PA_SEM_EXA_2", 60, null], ["CN_PC_DP_DMA", 20, 14], ["CN_PC_DP_EXA_1", 20, 9],
    ["CN_PC_DP_EXA_2", 60, 12], ["CN_PC_MECA_EXA_2", 40, 9], ["CN_PC_OBM_EXA_1", 20, 14], ["CN_PC_OBM_EXA_2", 20, 8],
    ["CN_PC_OBM_EXA_3", 60, 11], ["CN_TAA_DMA", 30, 16], ["CN_TAA_EXF", 70, 7], ["PI_ADP_EXA", 10, 13],
    ["PI_GDG_EXF", 100, 12], ["PI_MDT_EXF", 100, 15.5], ["PR_CAML_EXA", 30, 8], ["PR_CAML_EXF", 70, 11],
    ["PR_NUM_EXA_1", 10, null], ["PR_NUM_EXA_2", 90, 13], ["PR_PET_EXF_1", 60, 9.5], ["PR_PET_EXO", 20, 14.5], ["PR_PET_FAF", 20, 10],
  ];
  const as = rows.map(([c, w, g]): RealAssessment => g === null ? pending(c, w) : graded(c, g, w));

  it("every PC row of the export is attached automatically; nothing waits for a confirmation", () => {
    const links = resolveLinks(as, [], SERVED);
    const kinds = rows.map(([c]) => links.get(P2 + c)!.kind);
    expect(kinds.filter((k) => k === "proposed" || k === "contradiction" || k === "unknown")).toEqual([]);
    expect(kinds.filter((k) => k === "out_of_scope")).toHaveLength(4); // PA rows (D11)
    expect(kinds.filter((k) => k === "deduced")).toHaveLength(4); // OBM ×2, NUM, MECA
    for (const [c] of rows) if (links.get(P2 + c)!.kind !== "out_of_scope") expect(links.get(P2 + c)!.effective).toBe(true);
    expect(links.get(`${P2}CN_PC_OBM_EXA_1`)!.officialKey).toBe("S01.CN.OBM#1"); // sheet order
    expect(links.get(`${P2}CN_PC_OBM_EXA_2`)!.officialKey).toBe("S01.CN.OBM#2");
    expect(links.get(`${P2}CN_PC_OBM_EXA_3`)!.officialKey).toBe("S01.CN.OBM#3"); // exact (60)
    expect(links.get(`${P2}CN_PC_MECA_EXA_2`)!.weightConflict).toEqual({ aurigaPct: 40 });
    expect(links.get(`${P2}PR_NUM_EXA_1`)!.weightConflict).toBeNull();
    expect(links.get(`${P2}PR_NUM_EXA_1`)!.officialKey).toBe("S01.PR.NUM#1");
    expect(links.get(`${P2}CN_PC_MECA_EXA_2`)!.officialKey).toBe("S01.CN.MECA#3");
  });

  it("OBM counts all three grades; MECA counts with the sheet weight and stays without guarantee", () => {
    const links = resolveLinks(as, [], SERVED);
    const obm = computeEcue(ecue("S01.CN.OBM"), { assessments: as, links, simulations: {} });
    // (20×14 + 20×8 + 60×11) / 100 = (280 + 160 + 660) / 100 = 11
    expect(obm.average).toMatchObject({ value: 11, final: true });
    expect(obm.notCounted).toEqual([]);
    const meca = computeEcue(ecue("S01.CN.MECA"), { assessments: as, links, simulations: {} });
    expect(meca.evaluations[2]).toMatchObject({ state: "R", grade: 9, pending: null });
    expect(meca.average.value).toBe(9); // 45 × 9 / 45: sheet weight (D3)
    expect(meca.blocked).toBe("contradictory"); // no required grade, no colour
    expect(ecueTone(meca)).toBe("neutral");
  });

  it("deduction: only leftover rows, never a taken or retake evaluation, never twice", () => {
    // OBM with only EXA_2 (20) and EXA_3 (60): EXA_2 takes the first free 20 % evaluation.
    const one = resolveLinks([graded("CN_PC_OBM_EXA_2", 12, 20), graded("CN_PC_OBM_EXA_3", 9, 60)], [], SERVED);
    expect(one.get(`${P2}CN_PC_OBM_EXA_2`)).toMatchObject({ kind: "deduced", officialKey: "S01.CN.OBM#1", effective: true });
    // A fourth OBM EXA row at 20 % finds no free evaluation: stays not counted.
    const four = resolveLinks(["EXA_1", "EXA_2", "EXA_4"].map((c) => graded(`CN_PC_OBM_${c}`, 10, 20)), [], SERVED);
    expect(four.get(`${P2}CN_PC_OBM_EXA_4`)!.effective).toBe(false);
    // An unknown type with a weight no free evaluation has stays unknown.
    expect(resolveLinks([graded("PR_NUM_XYZ", 10, 37)], [], SERVED).get(`${P2}PR_NUM_XYZ`)!.effective).toBe(false);
    // Retakes (0 %) are never deduced: a 0-coefficient unknown row in CB stays unknown.
    expect(resolveLinks([graded("PR_CB_FAF", 10, 0)], [], SERVED).get(`${P2}PR_CB_FAF`)!.effective).toBe(false);
    // Exact matches are untouched.
    expect(resolveLinks([graded("PR_PET_EXO", 10, 20)], [], SERVED).get(`${P2}PR_PET_EXO`)!.kind).toBe("confirmed");
  });
});

describe("display order of an ECUE's evaluations (owner, 2026-12-13)", () => {
  it("increasing weight, sheet order for ties, retakes last; calculations unchanged", () => {
    const keys = (id: string, as: RealAssessment[] = []) =>
      listedEvaluations(computeEcue(ecue(id), { assessments: as, links: resolveLinks(as, [], REF), simulations: {} })).map((v) => v.evaluation.key);
    // C: Exercices 20 %, TP en condition d'exam 20 %, Examen final 60 % (retake hidden).
    expect(keys("S01.PR.CB")).toEqual(["S01.PR.CB#2", "S01.PR.CB#4", "S01.PR.CB#3"]);
    expect(keys("S01.CN.DP")).toEqual(["S01.CN.DP#1", "S01.CN.DP#3", "S01.CN.DP#2"]);
    expect(keys("S01.PR.CAML")).toEqual(["S01.PR.CAML#2", "S01.PR.CAML#1"]);
    // A recorded retake comes last.
    expect(keys("S01.PR.PET", [graded("PR_PET_EXF_2", 15, 0)])).toEqual(["S01.PR.PET#1", "S01.PR.PET#2", "S01.PR.PET#3", "S01.PR.PET#4"]);
  });
});

describe("simulations count in the shown average, tagged (owner, 2026-12-13)", () => {
  it("simulatedAverage counts R and S like an import; the real average, guarantee and colour stay real-only", () => {
    const pet = ecue("S01.PR.PET");
    const as = [graded("PR_PET_FAF", 12, 20)];
    const links = resolveLinks(as, [], REF);
    const none = computeEcue(pet, { assessments: as, links, simulations: {} });
    expect(none.simulatedAverage).toBeNull(); // no simulation: nothing simulated to show
    const c = computeEcue(pet, { assessments: as, links, simulations: { "S01.PR.PET#2": 16 } });
    // (20×12 + 20×16) / 40 = 560 / 40 = 14
    expect(c.simulatedAverage).toBe(14);
    expect(c.average.value).toBe(12); // real grades only, unchanged
    expect(c.status).toBe(none.status);
    expect(ecueTone(c)).toBe(ecueTone(none));
    // With the final exam simulated too: (240 + 320 + 60×9) / 100 = 11
    expect(computeEcue(pet, { assessments: as, links, simulations: { "S01.PR.PET#2": 16, "S01.PR.PET#3": 9 } }).simulatedAverage).toBe(11);
  });
});

describe("note seuil on the ECUE final average (owner, 2026-12-14, option A)", () => {
  // Synthetic sheet 30 / 30 / 40 % with an invented threshold of 5/20 (S2-like values).
  const th: OfficialEcue = {
    subjectId: "S01.T.TH", officialCode: `${P}T_TH`, officialTitle: "Seuil", document: null, threshold: { value: 5, meaning: "undocumented" }, reliability: "documented",
    evaluations: [30, 30, 40].map((w, i) => ({ key: `S01.T.TH#${i + 1}`, rank: i + 1, code: `E${i + 1}`, label: `E${i + 1}`, description: "", weightPct: w, retake: false, source: { document: "x", page: 1 } })),
  };
  const thRef: Referential = { ...REF, ecues: [th] };
  const run = (rows: RealAssessment[], sims: Record<string, number> = {}) => compute(th, rows, sims, [], thRef);

  it("below: every grade known and the final average under the threshold", () => {
    // 0.3×4 + 0.3×6 + 0.4×4 = 1.2 + 1.8 + 1.6 = 4.6 < 5
    const c = run([graded("T_TH_E1", 4, 30), graded("T_TH_E2", 6, 30), graded("T_TH_E3", 4, 40)]);
    expect(c.average.value).toBeCloseTo(4.6, 12);
    expect(c.threshold).toEqual({ value: 5, status: "below", simulatedBelow: false });
  });

  it("a single low grade is not a failure when the average reaches the threshold", () => {
    // 0.3×0 + 0.3×8 + 0.4×7 = 2.4 + 2.8 = 5.2 ≥ 5
    const c = run([graded("T_TH_E1", 0, 30), graded("T_TH_E2", 8, 30), graded("T_TH_E3", 7, 40)]);
    expect(c.threshold!.status).toBe("secured");
  });

  it("secured, open and unreachable before the last grade", () => {
    // min = 0.3×20 = 6 ≥ 5 → secured
    expect(run([graded("T_TH_E1", 20, 30)]).threshold!.status).toBe("secured");
    // min = 0.3×2 = 0.6, max = 0.6 + 0.7×20 = 14.6 → open
    expect(run([graded("T_TH_E1", 2, 30)]).threshold!.status).toBe("open");
    // min = 0, max = 0.3×0 + 0.3×0 + 0.4×20 = 8 ≥ 5 → still open with one exam left
    expect(run([graded("T_TH_E1", 0, 30), graded("T_TH_E2", 0, 30)]).threshold!.status).toBe("open");
  });

  it("simulations never change the status; they only flag a hypothesis below the threshold", () => {
    const rows = [graded("T_TH_E1", 2, 30)];
    const c = run(rows, { "S01.T.TH#2": 3, "S01.T.TH#3": 4 }); // 0.6 + 0.9 + 1.6 = 3.1 < 5
    expect(c.threshold).toEqual({ value: 5, status: "open", simulatedBelow: true });
    expect(run(rows, { "S01.T.TH#2": 3 }).threshold!.simulatedBelow).toBe(false); // incomplete hypothesis
  });

  it("no status without a threshold, with a threshold of 0, or for a blocked ECUE (MECA)", () => {
    expect(compute(ex0(), [graded("T_EX_E1", 1, 30)], {}, [], { ...REF, ecues: [ex0()] }).threshold).toBeNull();
    const zero = { ...th, threshold: { value: 0, meaning: "undocumented" as const } };
    expect(compute(zero, [graded("T_TH_E1", 1, 30)], {}, [], { ...REF, ecues: [zero] }).threshold).toBeNull();
    const meca = ecue("S01.CN.MECA");
    expect(compute(meca, []).threshold).toBeNull();
  });

  function ex0(): OfficialEcue {
    return { ...th, subjectId: "S01.T.EX", officialCode: `${P}T_EX`, threshold: null, evaluations: th.evaluations.map((e) => ({ ...e, key: e.key.replace("TH", "EX") })) };
  }

  it("S1 PC sheets: threshold 1/20 is now evaluated on documented ECUE", () => {
    const pet = ecue("S01.PR.PET");
    expect(pet.threshold?.value).toBe(1);
    expect(compute(pet, [graded("PR_PET_FAF", 12, 20)]).threshold!.status).toBe("secured"); // 0.2×12 = 2.4 ≥ 1
  });
});
