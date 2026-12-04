import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { parseAurigaCsv, planImport, S01_2627 } from "@epigrades/engine";
import { displayLabel, fullLabel } from "@/features/assessmentLabel";
import { EpiGradesDB } from "@/storage/db";
import {
  applyImport, CUSTOM_LABEL_MAX, exportBackup, getCustomLabels, readCustomLabels, restoreBackup, saveManual, setCustomLabel,
} from "@/storage/repository";
import { makeAuriga, syntheticExport, syntheticRows } from "../../../packages/engine/test/auriga-fixture";

let name: string;
let db: EpiGradesDB;
beforeEach(() => {
  name = `lbl-${crypto.randomUUID()}`;
  db = new EpiGradesDB(name);
});
afterEach(async () => {
  if (!db.isOpen()) db = new EpiGradesDB(name);
  await db.delete();
});

const P = "2627_I_INF_FISE_S01_";
const DP2 = `${P}CN_PC_DP_EXA_2`;
const file = { name: "export.csv", sha256: "x" };
const existing = async () => (await db.assessments.toArray()).map((a) => ({ id: a.id, grade: a.grade, coefficient: a.coefficient, provenance: a.provenance }));
const importText = async (text: string) => applyImport(db, planImport(parseAurigaCsv(text), S01_2627, "PC", await existing()), {}, file);

describe("displayLabel", () => {
  it("automatic reading for an Auriga code, with its confidence", () => {
    expect(displayLabel({ id: DP2, label: "CN_PC_DP_EXA_2" }, {}, "fr")).toMatchObject({ text: "Examen 2", kind: "probable", code: DP2 });
    expect(displayLabel({ id: `${P}CN_PC_DP_DMA`, label: "CN_PC_DP_DMA" }, {}, "fr")).toMatchObject({ text: "DMA", kind: "unknown" });
  });
  it("a custom label wins over the automatic one", () => {
    expect(displayLabel({ id: DP2, label: "x" }, { [DP2]: "Partiel final" }, "fr")).toMatchObject({ text: "Partiel final", kind: "custom", code: DP2 });
  });
  it("manual entries keep the student's text", () => {
    expect(displayLabel({ id: "manual:1", label: "Projet" }, {}, "fr")).toMatchObject({ text: "Projet", kind: "manual", code: null });
  });
  it("full label adds the (shortened) maquette subject", () => {
    expect(fullLabel(displayLabel({ id: DP2, label: "" }, {}, "fr"))).toBe("Dénombrement et probabilités — Examen 2");
    expect(fullLabel(displayLabel({ id: `${P}CN_PC_MECA_EXA_2`, label: "" }, {}, "en"))).toBe("Mécanique du point — Exam 2");
  });
});

describe("custom labels (local corrections)", () => {
  it("are stored locally and survive a reload", async () => {
    await setCustomLabel(db, DP2, "  Partiel   final ");
    db.close();
    db = new EpiGradesDB(name);
    expect(await getCustomLabels(db)).toEqual({ [DP2]: "Partiel final" });
  });

  it("never change the code, grade, coefficient, status or provenance", async () => {
    await importText(syntheticExport);
    const before = await db.assessments.get(DP2);
    const events = await db.gradeEvents.count();
    await setCustomLabel(db, DP2, "Partiel final");
    expect(await db.assessments.get(DP2)).toEqual(before);
    expect(await db.gradeEvents.count()).toBe(events);
  });

  it("are kept by a re-import, which still updates the grade normally", async () => {
    await importText(syntheticExport);
    await setCustomLabel(db, DP2, "Partiel final");
    const published = syntheticRows.map((r) => (r[0] === DP2 ? ([r[0], r[1], "13", r[3]] as typeof r) : r));
    const s = await importText(makeAuriga(published));
    expect(s.updated).toBe(1);
    expect(await db.assessments.get(DP2)).toMatchObject({ grade: 13, status: "graded", provenance: "auriga_csv" });
    expect(await getCustomLabels(db)).toEqual({ [DP2]: "Partiel final" });
  });

  it("an imported assessment renamed only is not marked as a correction (re-import is not blocked)", async () => {
    await importText(syntheticExport);
    await setCustomLabel(db, DP2, "Partiel final");
    expect((await db.assessments.get(DP2))?.provenance).toBe("auriga_csv");
  });

  it("can be removed to go back to the automatic label", async () => {
    await setCustomLabel(db, DP2, "Partiel final");
    await setCustomLabel(db, DP2, null);
    await setCustomLabel(db, `${P}PR_NUM_EXA_2`, "   ");
    expect(await getCustomLabels(db)).toEqual({});
  });

  it("are length-limited and stripped of control characters", async () => {
    await setCustomLabel(db, DP2, `a\u0000b${"x".repeat(200)}`);
    const v = (await getCustomLabels(db))[DP2]!;
    expect(v.length).toBe(CUSTOM_LABEL_MAX);
    expect(v.startsWith("a b")).toBe(true);
  });

  it("travel with the JSON backup and ignore malformed values on restore", async () => {
    await saveManual(db, { curriculum: null, subjectId: "A", label: "TP", coefficient: 1, status: "graded", grade: 12 });
    await setCustomLabel(db, DP2, "Partiel final");
    const backup = await exportBackup(db);
    const ok = await restoreBackup(db, JSON.parse(JSON.stringify(backup)));
    expect(ok.ok).toBe(true);
    expect(await getCustomLabels(db)).toEqual({ [DP2]: "Partiel final" });
    expect(readCustomLabels({ a: 3, b: "ok", "": "x" })).toEqual({ b: "ok" });
    expect(readCustomLabels(["x"])).toEqual({});
    expect(readCustomLabels(null)).toEqual({});
  });
});
