import { describe, expect, it } from "vitest";
import { diffImport, matchSubject, parseAurigaCsv, parseCode, parseFrenchNumber } from "../src/index.js";

// SYNTHETIC export written from the structure described in the brief.
// To be replaced by an anonymised fixture derived from the real export.csv.
const synthetic =
  "﻿" +
  [
    "Mes notes (éval);;;",
    "Épreuve;Type d'examen;Note;Coef",
    "Texte;Texte;Numérique;Numérique",
    "2627_I_INF_FISE_S01_CN_PC_DP_DMA;Devoir maison;12,5;1",
    "2627_I_INF_FISE_S01_CN_PC_DP_EXA_1;\"Examen; écrit\";;2",
    "",
    "2627_I_INF_FISE_S01_CN_PC_OBM_EXA_3;Examen;ABS;1",
    "2627_I_INF_FISE_S01_PR_CAML_EXF;Examen final;21;3",
    "2627_I_INF_FISE_S01_CN_PC_DP_DMA;Devoir maison;12,5;1",
  ].join("\r\n");

describe("parseFrenchNumber", () => {
  it.each([
    ["12,5", 12.5],
    ["12.5", 12.5],
    [" 14 ", 14],
    ["0", 0],
    [",5", 0.5],
  ])("parses %s", (raw, v) => expect(parseFrenchNumber(raw)).toEqual({ kind: "number", value: v }));
  it("separates empty and tokens", () => {
    expect(parseFrenchNumber("").kind).toBe("empty");
    expect(parseFrenchNumber("ABS").kind).toBe("token");
    expect(parseFrenchNumber("12,5,3").kind).toBe("token");
  });
});

describe("parseAurigaCsv", () => {
  const r = parseAurigaCsv(synthetic);
  it("keeps the special lines and recognises header and type row", () => {
    expect(r.preamble).toEqual(["Mes notes (éval);;;"]);
    expect(r.header).toEqual(["Épreuve", "Type d'examen", "Note", "Coef"]);
    expect(r.typeRow).toEqual(["Texte", "Texte", "Numérique", "Numérique"]);
  });
  it("extracts rows, quoted fields, decimals and missing grades", () => {
    expect(r.rows).toHaveLength(5);
    expect(r.rows[0]).toMatchObject({ code: "2627_I_INF_FISE_S01_CN_PC_DP_DMA", grade: 12.5, coefficient: 1, line: 4 });
    expect(r.rows[1]).toMatchObject({ examType: "Examen; écrit", grade: null, gradeKind: "empty", coefficient: 2 });
    expect(r.rows[2]).toMatchObject({ gradeKind: "token", gradeRaw: "ABS", line: 7 });
  });
  it("reports problems instead of guessing", () => {
    const c = r.issues.map((i) => `${i.code}@${i.line}`);
    expect(c).toContain("UNPARSABLE_GRADE@7");
    expect(c).toContain("GRADE_OUT_OF_RANGE@8");
    expect(c).toContain("DUPLICATE_CODE@9");
  });
  it("works without preamble or type row, and with LF", () => {
    const p = parseAurigaCsv("Épreuve;Type d'examen;Note;Coef\nX_S01_A;Exam;10;1\n");
    expect(p.preamble).toEqual([]);
    expect(p.typeRow).toBeNull();
    expect(p.rows).toHaveLength(1);
  });
  it("rejects empty and headerless files", () => {
    expect(parseAurigaCsv("").issues[0]?.code).toBe("EMPTY_FILE");
    expect(parseAurigaCsv("a;b;c\n1;2;3").issues[0]?.code).toBe("HEADER_NOT_FOUND");
  });
  it("detects unterminated quotes", () => {
    const p = parseAurigaCsv('Épreuve;Type d\'examen;Note;Coef\nX_S01_A;"Exam;10;1\n');
    expect(p.issues.map((i) => i.code)).toContain("UNTERMINATED_QUOTE");
  });
});

describe("codes", () => {
  it("tokenises without assuming one grammar", () => {
    const c = parseCode("2627_I_INF_FISE_S01_CN_PC_DP_EXA_1");
    expect(c).toMatchObject({ year: "2627", semester: "S01", track: "PC", prefix: ["2627", "I", "INF", "FISE"], local: ["CN", "PC", "DP", "EXA", "1"] });
    const d = parseCode("2627_I_INF_FISE_S01_PR_CAML_EXF");
    expect(d.track).toBeUndefined();
    expect(d.local).toEqual(["PR", "CAML", "EXF"]);
  });
  it("matches the longest token prefix and refuses ties", () => {
    const c = parseCode("2627_I_INF_FISE_S01_CN_PC_DP_EXA_1");
    expect(matchSubject(c, [{ id: "cn", codePatterns: ["CN"] }, { id: "dp", codePatterns: ["CN_PC_DP"] }])).toBe("dp");
    expect(matchSubject(c, [{ id: "a", codePatterns: ["CN_PC"] }, { id: "b", codePatterns: ["CN_PC"] }])).toBeNull();
    // token prefix, not string prefix: "CN_P" must not match "CN_PC"
    expect(matchSubject(c, [{ id: "a", codePatterns: ["CN_P"] }])).toBeNull();
  });
});

describe("diffImport", () => {
  it("classifies changes and never drops missing data", () => {
    const d = diffImport(
      [
        { id: "a", grade: null, coefficient: 1, provenance: "auriga_csv" },
        { id: "b", grade: 10, coefficient: 1, provenance: "auriga_csv" },
        { id: "c", grade: 14, coefficient: 1, provenance: "manual" },
        { id: "d", grade: 9, coefficient: 1, provenance: "auriga_csv" },
        { id: "e", grade: 11, coefficient: 1, provenance: "auriga_csv" },
        { id: "f", grade: 12, coefficient: 1, provenance: "auriga_csv" },
      ],
      [
        { id: "a", grade: 13, coefficient: 1 },
        { id: "b", grade: 11, coefficient: 1 },
        { id: "c", grade: 12, coefficient: 1 },
        { id: "d", grade: 9, coefficient: 1 },
        { id: "f", grade: 12, coefficient: 2 },
        { id: "g", grade: null, coefficient: 2 },
        { id: "g", grade: 5, coefficient: 2 },
      ],
    );
    const kind = Object.fromEntries(d.changes.map((c) => [c.id, c.kind]));
    expect(kind).toEqual({
      a: "grade_published",
      b: "grade_changed",
      c: "conflict_manual",
      d: "unchanged",
      e: "missing_from_new",
      f: "coefficient_changed",
      g: "new_assessment",
    });
    expect(d.duplicatesInFile).toEqual(["g"]);
  });
});
