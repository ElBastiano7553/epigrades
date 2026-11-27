import { describe, expect, it } from "vitest";
import {
  buildCurriculum, computeSemester, computeSubject, computeUE, detectSemester, isReliable, parseAurigaCsv,
  planImport, planImportAuto, requiredForUE, S01_2627, S02_2627, type Assessment,
} from "../src/index";
import { makeAuriga, syntheticExport, syntheticRows } from "./auriga-fixture";

const csv = parseAurigaCsv(syntheticExport);
const toAssessments = (plan: ReturnType<typeof planImport>): Assessment[] =>
  plan.rows.map((r) => ({ id: r.id, subjectId: r.suggestedSubjectId, coefficient: r.coefficient, status: r.status, grade: r.grade }));

describe("real Auriga structure", () => {
  it("parses the three special lines and 22 rows without issue", () => {
    expect(csv.preamble).toEqual(["Attention : ne pas modifier ou supprimer les 3 premières lignes de ce fichier"]);
    expect(csv.typeRow).toEqual(["code", "code", "calculatedField", "obligationRelationParentCoefficient"]);
    expect(csv.rows).toHaveLength(22);
    expect(csv.issues).toEqual([]);
  });
  it("reads long decimals with a dot", () => {
    const c = parseAurigaCsv(makeAuriga([["2627_I_INF_FISE_S01_PR_PET_EXO", "EXO", "13.48127534", "20"]]));
    expect(c.rows[0]?.grade).toBe(13.48127534);
  });
  it("detects semester, promotion and track tokens", () => {
    expect(detectSemester(csv)).toEqual({ promotion: "2627", semester: "S01", semesters: { S01: 22 }, trackTokens: { PC: 7, PA: 2 } });
  });
});

describe("import plan S1 PC", () => {
  const plan = planImport(csv, S01_2627, "PC");
  it("maps every observed code, flags PA codes as other track", () => {
    expect(plan.counts).toEqual({ matched: 20, other_track: 2, unknown: 0, other_semester: 0 });
    const by = Object.fromEntries(plan.rows.map((r) => [r.id, r]));
    expect(by["2627_I_INF_FISE_S01_CN_PC_DP_EXA_1"]?.suggestedSubjectId).toBe("S01.CN.DP");
    expect(by["2627_I_INF_FISE_S01_PR_PET_FAF"]?.suggestedSubjectId).toBe("S01.PR.PET");
    expect(by["2627_I_INF_FISE_S01_CN_PA_SEM_EXA_1"]).toMatchObject({ match: "other_track", suggestedSubjectId: null });
  });
  it("treats empty grades as pending, never zero", () => {
    const r = plan.rows.find((x) => x.id.endsWith("CN_PC_DP_EXA_2"))!;
    expect(r).toMatchObject({ status: "awaiting_grade", grade: null, coefficient: 60 });
  });
  it("is a full creation on first import", () => {
    expect(plan.diff.counts.new_assessment).toBe(22);
  });

  // Hand computation (synthetic grades), CSV coefficients inside each ECUE:
  //  ACF 11 · OAC 11 · MECA 3 · DP (12×20+15×20)/40 = 13.5 · OBM (7×20+10×20)/40 = 8.5
  //  TAA (10×30+14×70)/100 = 12.8 · ADP 11 · GDG 12 · MDT 14 · CAML (7×30+9×70)/100 = 8.4
  //  NUM 15 · PET (8×60+12×20+16×20)/100 = 10.4
  // UEs, maquette coefficients:
  //  Agir = 11 (only ACF graded) · Concevoir = (12.8×2+11+3+8.5×3+13.5×4)/11 = 119.1/11 = 10.82…
  //  Piloter = (11+14+12)×3/9 = 37/3 = 12.33… · Produire = (8.4×3+10.4×2+15×1)/6 = 61/6 = 10.16… · CDSF = none
  const cur = buildCurriculum(S01_2627, "PC");
  const as = toAssessments(plan);
  const ue = (name: string) => computeUE(cur.ues.find((u) => u.name === name)!, as);

  it("computes ECUE averages", () => {
    const sub = (id: string) => computeSubject(cur.ues.flatMap((u) => u.subjects).find((s) => s.id === id)!, as);
    expect(sub("S01.CN.DP").value).toBeCloseTo(13.5, 12);
    expect(sub("S01.CN.DP").pendingWeight).toBe(60);
    expect(sub("S01.CN.TAA").value).toBeCloseTo(12.8, 12);
    expect(sub("S01.PR.PET").value).toBeCloseTo(10.4, 12);
    expect(sub("S01.PR.CAML").value).toBeCloseTo(8.4, 12);
  });
  it("computes UE averages from maquette coefficients", () => {
    expect(ue("Agir S1").value).toBeCloseTo(11, 12);
    expect(ue("Concevoir S1").value).toBeCloseTo(119.1 / 11, 12);
    expect(ue("Piloter S1").value).toBeCloseTo(37 / 3, 12);
    expect(ue("Produire S1").value).toBeCloseTo(61 / 6, 12);
    expect(ue("Cahier des spécifications").value).toBeNull();
    expect(ue("Concevoir S1").complete).toBe(false);
  });
  it("gives no official semester average (UE weights undocumented)", () => {
    const s = computeSemester(cur, as);
    expect(s.value).toBeNull();
    expect(s.issues.filter((i) => i.code === "MISSING_UE_WEIGHT")).toHaveLength(5);
  });
  it("gives an ECTS estimate only as an explicit assumption", () => {
    // (11×2 + (119.1/11)×12 + (37/3)×3 + (61/6)×11) / 28
    const s = computeSemester(cur, as, { ueWeightPolicy: "ects" });
    expect(s.value).toBeCloseTo((11 * 2 + (119.1 / 11) * 12 + (37 / 3) * 3 + (61 / 6) * 11) / 28, 12);
    expect(s.issues.map((i) => i.code)).toContain("ASSUMED_WEIGHTING");
  });
  it("prepares the UE calculator but marks it unreliable", () => {
    // Concevoir S1 with x on DP_EXA_2 (60) and OBM_EXA_3 (60), APIS has no assessment:
    // DP(x) = (540+60x)/100 ; OBM(x) = (340+60x)/100 ; UE = (25.6+11+3+3·OBM+4·DP)/11
    // = (39.6 + 10.2 + 1.8x + 21.6 + 2.4x)/11 = (71.4 + 4.2x)/11 → 12 ⇒ x = 60.6/4.2
    const r = requiredForUE(cur.ues.find((u) => u.name === "Concevoir S1")!, as, 12);
    expect(r.required).toBeCloseTo(60.6 / 4.2, 9);
    expect(isReliable(["UE_WEIGHTED_BY_ECUE_COEF"])).toBe(false);
  });
});

describe("import plan S1 PA", () => {
  const plan = planImport(csv, S01_2627, "PA");
  it("keeps PC codes out of the PA configuration", () => {
    expect(plan.counts).toEqual({ matched: 15, other_track: 7, unknown: 0, other_semester: 0 });
    // Concevoir PA: TAA 12.8 (2), OAC 11 (1) → 36.6/3 = 12.2
    const cur = buildCurriculum(S01_2627, "PA");
    expect(computeUE(cur.ues.find((u) => u.name === "Concevoir S1")!, toAssessments(plan)).value).toBeCloseTo(12.2, 12);
  });
});

describe("incomplete, unknown and foreign codes", () => {
  it("flags unknown codes for manual association", () => {
    const c = parseAurigaCsv(makeAuriga([["2627_I_INF_FISE_S01_PR_LM_EXA_1", "EXA", "9", "50"]]));
    expect(planImport(c, S01_2627, "PC").rows[0]).toMatchObject({ match: "unknown", suggestedSubjectId: null });
  });
  it("flags codes from another semester", () => {
    const c = parseAurigaCsv(makeAuriga([["2627_I_INF_FISE_S02_PR_X_EXA", "EXA", "9", "50"]]));
    expect(planImport(c, S01_2627, "PC").rows[0]?.match).toBe("other_semester");
  });
  it("chooses S02 automatically, where no code is known yet", () => {
    const c = parseAurigaCsv(makeAuriga([["2627_I_INF_FISE_S02_CN_ALG_EXA", "EXA", "", "50"]]));
    const { plan, detection } = planImportAuto(c, "PC");
    expect(detection.semester).toBe("S02");
    expect(plan?.semester).toBe(S02_2627.semester);
    expect(plan?.rows[0]?.match).toBe("unknown");
  });
  it("returns no plan for an unknown semester", () => {
    const c = parseAurigaCsv(makeAuriga([["2627_I_INF_FISE_S07_X_EXA", "EXA", "", "50"]]));
    expect(planImportAuto(c, "PC").plan).toBeNull();
  });
  it("keeps a non-numeric grade raw and pending", () => {
    const c = parseAurigaCsv(makeAuriga([["2627_I_INF_FISE_S01_PR_NUM_EXA_2", "EXA", "ABS", "90"]]));
    expect(planImport(c, S01_2627, "PC").rows[0]).toMatchObject({ status: "awaiting_grade", grade: null, rawGrade: "ABS" });
  });
  it("reports in-file duplicates once and keeps the first occurrence", () => {
    const dup = [...syntheticRows, ["2627_I_INF_FISE_S01_PI_MDT_EXF", "EXF", "2", "100"]] as typeof syntheticRows;
    const c = parseAurigaCsv(makeAuriga(dup));
    const plan = planImport(c, S01_2627, "PC");
    expect(plan.rows).toHaveLength(22);
    expect(plan.rows.find((r) => r.id.endsWith("PI_MDT_EXF"))?.grade).toBe(14);

    expect(plan.diff.duplicatesInFile).toEqual(["2627_I_INF_FISE_S01_PI_MDT_EXF"]);
  });
});

describe("reimport", () => {
  it("classifies new, published, changed, manual conflicts and missing", () => {
    const existing = [
      { id: "2627_I_INF_FISE_S01_CN_PC_DP_EXA_2", grade: null, coefficient: 60, provenance: "auriga_csv" as const },
      { id: "2627_I_INF_FISE_S01_PR_CAML_EXF", grade: 4, coefficient: 70, provenance: "auriga_csv" as const },
      { id: "2627_I_INF_FISE_S01_PI_MDT_EXF", grade: 19, coefficient: 100, provenance: "manual" as const },
      { id: "2627_I_INF_FISE_S01_PR_OLD", grade: 10, coefficient: 10, provenance: "auriga_csv" as const },
    ];
    const rows = syntheticRows.map((r) => (r[0].endsWith("CN_PC_DP_EXA_2") ? [r[0], r[1], "15", r[3]] : r)) as typeof syntheticRows;
    const plan = planImport(parseAurigaCsv(makeAuriga(rows)), S01_2627, "PC", existing);
    const kind = Object.fromEntries(plan.diff.changes.map((c) => [c.id.replace("2627_I_INF_FISE_S01_", ""), c.kind]));
    expect(kind["CN_PC_DP_EXA_2"]).toBe("grade_published");
    expect(kind["PR_CAML_EXF"]).toBe("grade_changed");
    expect(kind["PI_MDT_EXF"]).toBe("conflict_manual");
    expect(kind["PR_OLD"]).toBe("missing_from_new");
    expect(plan.diff.counts.new_assessment).toBe(19);
  });
});

describe("browser test fixture", () => {
  it("is byte-identical to the synthetic export", async () => {
    const { readFileSync } = await import("node:fs");
    const f = readFileSync(new URL("../../../apps/web/e2e/fixtures/auriga-synthetic.csv", import.meta.url), "utf8");
    expect(f).toBe(syntheticExport);
  });
});
