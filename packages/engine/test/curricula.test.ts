import { describe, expect, it } from "vitest";
import { buildCurriculum, getCurriculumByRef, S01_2627, S02_2627, SEMESTER_SOURCES, TRACKS, curriculumRef } from "../src/index";

const sum = (xs: (number | null | undefined)[]) => xs.reduce<number>((s, x) => s + (x ?? 0), 0);
const cfg = (src: typeof S01_2627, t: "PC" | "PA") => buildCurriculum(src, t);

describe("maquettes: four distinct configurations", () => {
  it.each([
    ["S01", "PC", S01_2627, 22, 5],
    ["S01", "PA", S01_2627, 22, 5],
    ["S02", "PC", S02_2627, 26, 7],
    ["S02", "PA", S02_2627, 21, 5],
  ] as const)("%s %s: 30 ECTS, %i ECUE, %i UE", (_s, t, src, ecues, ues) => {
    const c = cfg(src, t);
    expect(sum(c.ues.map((u) => u.ects?.value))).toBe(30);
    expect(c.ues.flatMap((u) => u.subjects)).toHaveLength(ecues);
    expect(c.ues).toHaveLength(ues);
  });

  it("never mixes PC and PA rows", () => {
    for (const src of SEMESTER_SOURCES) for (const t of TRACKS) {
      const other = t === "PC" ? "PA" : "PC";
      const c = cfg(src, t);
      expect(c.ues.some((u) => u.scope === other)).toBe(false);
      expect(c.ues.flatMap((u) => u.subjects).some((s) => s.scope === other)).toBe(false);
    }
  });

  it("has unique ids and stable references", () => {
    for (const src of SEMESTER_SOURCES) for (const t of TRACKS) {
      const ids = cfg(src, t).ues.flatMap((u) => [u.id, ...u.subjects.map((s) => s.id)]);
      expect(new Set(ids).size).toBe(ids.length);
      expect(getCurriculumByRef(curriculumRef(src, t))?.track).toBe(t);
    }
    expect(getCurriculumByRef("nope@1")).toBeNull();
  });

  it("S1 Concevoir differs between PC and PA exactly as coloured", () => {
    const names = (t: "PC" | "PA") => cfg(S01_2627, t).ues.find((u) => u.name === "Concevoir S1")!.subjects;
    const pc = names("PC"), pa = names("PA");
    // PC: TAA 2, OAC 1, Mécanique 1, OBM 3, DP 4, APIS 4 = 15
    expect(sum(pc.map((s) => s.coefficient.value))).toBe(15);
    expect(pc.map((s) => s.name)).toContain("Dénombrement et probabilités");
    expect(pc.map((s) => s.name)).not.toContain("Séminaire");
    // PA: TAA 2, OAC 1, Séminaire 1, ASF 4, GPE 2, API 2 = 12
    expect(sum(pa.map((s) => s.coefficient.value))).toBe(12);
    expect(pa.some((s) => s.name.startsWith("Mécanique"))).toBe(false);
  });

  it("S2 Concevoir and SAÉ UEs differ between PC and PA", () => {
    const pc = cfg(S02_2627, "PC"), pa = cfg(S02_2627, "PA");
    const conc = (c: typeof pc) => c.ues.find((u) => u.name === "Concevoir S2")!.subjects;
    expect(sum(conc(pc).map((s) => s.coefficient.value))).toBe(14);
    expect(sum(conc(pa).map((s) => s.coefficient.value))).toBe(16);
    expect(pc.ues.find((u) => u.name === "Jeu 3D")?.ects?.value).toBe(2);
    expect(pa.ues.find((u) => u.name === "Jeu 3D")?.ects?.value).toBe(4);
    expect(pc.ues.map((u) => u.name)).toEqual(expect.arrayContaining(["PFA", "Objectif Mars", "PPEX 1"]));
    expect(pa.ues.map((u) => u.name)).not.toContain("PFA");
    expect(pa.ues.map((u) => u.name)).not.toContain("Objectif Mars");
  });

  it("keeps the 'Note seuil' values raw, unconfirmed, and empty for SAÉ", () => {
    const s1 = cfg(S01_2627, "PC").ues.flatMap((u) => u.subjects);
    expect(new Set(s1.filter((s) => s.threshold?.value !== null).map((s) => s.threshold?.value))).toEqual(new Set([1]));
    const s2 = cfg(S02_2627, "PA").ues;
    const th = (name: string) => s2.flatMap((u) => u.subjects).find((s) => s.name === name)?.threshold;
    expect(th("Activités Non Académiques")?.value).toBe(8);
    expect(th("Arbres Binaires et Généraux")?.value).toBe(8);
    expect(th("Arbres de Recherche")?.value).toBe(7);
    expect(th("Analyse : primitives, intégrales et suites")?.value).toBe(7);
    expect(th("Produire Néophyte - SAE PA Jeu3D")?.value).toBeNull();
    for (const s of s2.flatMap((u) => u.subjects)) expect(s.threshold?.status).not.toBe("confirmed");
  });

  it("never sets an official UE weight (not documented)", () => {
    for (const src of SEMESTER_SOURCES) for (const t of TRACKS)
      for (const u of cfg(src, t).ues) expect(u.weight).toEqual({ value: null, status: "needs_validation" });
  });

  it("every ECUE has a known coefficient", () => {
    for (const src of SEMESTER_SOURCES) for (const t of TRACKS)
      for (const s of cfg(src, t).ues.flatMap((u) => u.subjects)) expect(s.coefficient.value).toBeGreaterThan(0);
  });
});
