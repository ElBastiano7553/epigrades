import { describe, expect, it } from "vitest";
import {
  ASSESSMENT_TYPES, buildCurriculum, computeSemester, describeAssessment, ecuesWithoutAssessments, missingLabel,
  parseAurigaCsv, planImport, S01_2627, S02_2627, shortSubjectName, subjectStructure, TYPES_BY_SUBJECT,
} from "../src/index";
import { syntheticExport, syntheticRows } from "./auriga-fixture";

const P = "2627_I_INF_FISE_S01_";

describe("describeAssessment: known codes", () => {
  it("reads ECUE + type + number (S1, PC)", () => {
    const d = describeAssessment(`${P}CN_PC_DP_EXA_2`);
    expect(d).toMatchObject({
      local: "CN_PC_DP_EXA_2", semester: "S01", track: "PC", typeCode: "EXA", number: "2",
      short: "Examen 2", confidence: "probable",
    });
    // DP is « Dénombrement et probabilités » in the maquette, not « Dynamique du point ».
    expect(d.subject).toMatchObject({ id: "S01.CN.DP", name: "Dénombrement et probabilités", confidence: "probable" });
  });
  it("reads a type without number", () => {
    expect(describeAssessment(`${P}PR_CAML_EXF`)).toMatchObject({ short: "Examen final", number: null, confidence: "probable" });
    expect(describeAssessment(`${P}PI_ADP_EXA`)).toMatchObject({ short: "Examen", subject: { id: "S01.PI.ADP" } });
  });
  it("uses per-subject readings before generic ones", () => {
    expect(describeAssessment(`${P}AG_ACF_EXO_1`)).toMatchObject({ short: "Expression écrite en classe 1", confidence: "probable" });
    expect(describeAssessment(`${P}PR_PET_FAF`)).toMatchObject({ short: "TP en conditions d'examen", confidence: "probable" });
  });
  it("reads PA codes (other track) too", () => {
    expect(describeAssessment(`${P}CN_PA_SEM_EXA_1`)).toMatchObject({ track: "PA", short: "Examen 1", subject: { id: "S01.CN.SEM", name: "Séminaire" } });
  });
  it("translates to English", () => {
    expect(describeAssessment(`${P}CN_PC_OBM_EXA_3`, "en").short).toBe("Exam 3");
    expect(describeAssessment(`${P}CN_TAA_EXF`, "en").short).toBe("Final exam");
  });
  it("every observed code of the synthetic export gets a structured reading", () => {
    for (const [code] of syntheticRows) {
      const d = describeAssessment(code);
      expect(d.subject, code).not.toBeNull();
      expect(d.typeCode, code).not.toBeNull();
    }
  });
});

describe("describeAssessment: unknown and untranslated", () => {
  it("keeps an untranslated abbreviation as is, flagged unknown", () => {
    const d = describeAssessment(`${P}CN_PC_DP_DMA`);
    expect(d).toMatchObject({ short: "DMA", typeCode: "DMA", typeLabel: null, confidence: "unknown", sources: [] });
    expect(describeAssessment(`${P}PR_PET_EXO`)).toMatchObject({ short: "EXO", confidence: "unknown" });
  });
  it("EXO outside English is NOT read as « expression écrite »", () => {
    expect(describeAssessment(`${P}PR_PET_EXO`).typeLabel).toBeNull();
  });
  it("keeps the raw local code when the subject is unknown and the tail is not in the dictionary", () => {
    expect(describeAssessment(`${P}XX_ZZZ_QQQ_7`)).toMatchObject({ short: "XX_ZZZ_QQQ_7", subject: null, confidence: "unknown" });
  });
  it("still reads a dictionary type at the end of an unknown subject", () => {
    expect(describeAssessment(`${P}XX_NEW_EXA_1`)).toMatchObject({ short: "Examen 1", subject: null, confidence: "probable" });
  });
  it("S2: no observed code yet, so no subject is invented", () => {
    const d = describeAssessment("2627_I_INF_FISE_S02_CN_PC_ALG_EXA_1");
    expect(d.semester).toBe("S02");
    expect(d.subject).toBeNull();
    expect(d.short).toBe("Examen 1");
  });
  it("never matches a pattern of another semester", () => {
    expect(describeAssessment("2627_I_INF_FISE_S02_CN_PC_DP_EXA_1").subject).toBeNull();
  });
  it("handles odd inputs without throwing", () => {
    expect(describeAssessment("").short).toBe("");
    expect(describeAssessment("manual:abc").confidence).toBe("unknown");
  });
  it("no entry claims to be confirmed today", () => {
    const all = [...Object.values(ASSESSMENT_TYPES), ...Object.values(TYPES_BY_SUBJECT).flatMap((o) => Object.values(o))];
    expect(all.every((e) => e.confidence === "probable" && e.source.document.length > 0)).toBe(true);
  });
});

describe("shortSubjectName", () => {
  it("cuts long maquette labels at the first separator, keeps short ones", () => {
    expect(shortSubjectName("Mécanique du point - Dynamique en référentiel galiléen, cinématique en coordonnées cartésiennes et cylindriques.")).toBe("Mécanique du point");
    expect(shortSubjectName("Outils d'analyse de circuits : Définitions, Lois et Théorèmes")).toBe("Outils d'analyse de circuits");
    expect(shortSubjectName("C - Les bases")).toBe("C - Les bases");
  });
});

const item = (local: string, coefficient: number | null, grade: number | null) => ({
  id: `${P}${local}`, coefficient, grade, status: grade === null ? "awaiting_grade" : "graded",
});

describe("subjectStructure", () => {
  it("coefficients totalling 100 (60/20/20), one without grade", () => {
    const s = subjectStructure([item("CN_PC_DP_EXA_2", 60, null), item("CN_PC_DP_EXA_1", 20, 7), item("CN_PC_DP_DMA", 20, 18.5)]);
    expect(s).toEqual({ graded: 2, withoutGrade: 1, total: 100, unknownCoefficients: 0, totalState: "reaches_100", possiblyMissing: [] });
  });
  it("total below 100 is reported but nothing is created", () => {
    const items = [item("CN_OAC_EXA_2", 45, 9)];
    const s = subjectStructure(items);
    expect(s.totalState).toBe("below_100");
    expect(s.total).toBe(45);
    expect(s.possiblyMissing).toEqual([{ typeCode: "EXA", number: "1" }]);
    expect(items).toHaveLength(1);
  });
  it("numbering gap labels use the same dictionary", () => {
    expect(missingLabel({ typeCode: "EXA", number: "1" }, "CN_OAC")).toBe("Examen 1");
    expect(missingLabel({ typeCode: "DMA", number: "1" }, null)).toBe("DMA 1");
  });
  it("a single unnumbered assessment at 100 has no gap", () => {
    expect(subjectStructure([item("PI_GDG_EXF", 100, 4)])).toMatchObject({ totalState: "reaches_100", possiblyMissing: [] });
  });
  it("unknown coefficient → total state unknown", () => {
    expect(subjectStructure([item("CN_TAA_EXF", null, 3), item("CN_TAA_DMA", 30, 19)]).totalState).toBe("unknown");
  });
  it("above 100 is reported as such", () => {
    expect(subjectStructure([item("PR_CAML_EXF", 70, 2), item("PR_CAML_EXA", 70, 8)]).totalState).toBe("above_100");
  });
  it("empty list", () => {
    expect(subjectStructure([]).totalState).toBe("unknown");
  });
  it("an absent grade is never counted as graded", () => {
    const s = subjectStructure([{ id: `${P}PR_NUM_EXA_2`, coefficient: 90, status: "graded", grade: null }]);
    expect(s).toMatchObject({ graded: 0, withoutGrade: 1 });
  });
});

describe("synthetic export, S1 PC and PA", () => {
  const csv = parseAurigaCsv(syntheticExport);
  const bySubject = (track: "PC" | "PA") => {
    const plan = planImport(csv, S01_2627, track);
    const groups = new Map<string, typeof plan.rows>();
    for (const r of plan.rows) if (r.suggestedSubjectId) groups.set(r.suggestedSubjectId, [...(groups.get(r.suggestedSubjectId) ?? []), r]);
    return { plan, groups };
  };
  it("PC: subjects whose identified coefficients reach 100", () => {
    const { groups } = bySubject("PC");
    const reach = [...groups].filter(([, rows]) => subjectStructure(rows).totalState === "reaches_100").map(([id]) => id).sort();
    expect(reach).toEqual(["S01.CN.DP", "S01.CN.OBM", "S01.CN.TAA", "S01.PI.GDG", "S01.PI.MDT", "S01.PR.CAML", "S01.PR.PET"]);
    const below = [...groups].filter(([, rows]) => subjectStructure(rows).totalState === "below_100").map(([id]) => id).sort();
    expect(below).toEqual(["S01.AG.ACF", "S01.CN.MECA", "S01.CN.OAC", "S01.PI.ADP", "S01.PR.NUM"]);
  });
  it("PA: Séminaire reaches 100, PC-only ECUEs are not attached", () => {
    const { groups } = bySubject("PA");
    expect(subjectStructure(groups.get("S01.CN.SEM")!)).toMatchObject({ totalState: "reaches_100", graded: 0, withoutGrade: 2 });
    expect(groups.has("S01.CN.DP")).toBe(false);
  });
  it("ECUEs of the maquette with no assessment in the export (S1 PC)", () => {
    const { plan } = bySubject("PC");
    const subjects = buildCurriculum(S01_2627, "PC").ues.flatMap((u) => u.subjects);
    const missing = ecuesWithoutAssessments(subjects, plan.rows.map((r) => ({ subjectId: r.suggestedSubjectId })));
    expect(missing.sort()).toEqual(["S01.AG.DDRS", "S01.AG.IAG", "S01.CDSF.CON", "S01.CDSF.PIL", "S01.CN.APIS", "S01.PI.ATEXE", "S01.PI.ATEXO", "S01.PR.BOOL", "S01.PR.CB", "S01.PR.LM"]);
  });
  it("S2: every ECUE is without assessment when nothing is imported", () => {
    const subjects = buildCurriculum(S02_2627, "PA").ues.flatMap((u) => u.subjects);
    expect(ecuesWithoutAssessments(subjects, [])).toHaveLength(subjects.length);
  });
  it("labels do not change any computed value", () => {
    const { plan } = bySubject("PC");
    const a = plan.rows.map((r) => ({ id: r.id, subjectId: r.suggestedSubjectId, coefficient: r.coefficient, status: r.status, grade: r.grade }));
    const before = JSON.stringify(computeSemester(buildCurriculum(S01_2627, "PC"), a));
    for (const r of plan.rows) describeAssessment(r.id);
    subjectStructure(a);
    expect(JSON.stringify(computeSemester(buildCurriculum(S01_2627, "PC"), a))).toBe(before);
  });
});
