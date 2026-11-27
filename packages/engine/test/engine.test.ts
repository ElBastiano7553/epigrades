import { describe, expect, it } from "vitest";
import {
  applyScenario,
  computeSemester,
  computeSubject,
  computeUE,
  requiredForSemester,
  requiredForSubject,
  requiredForUE,
  solveRequired,
  weightedMean,
  type Assessment,
  type CurriculumSubject,
} from "../src/index.js";
import { fictional, sample } from "./fixtures.js";

const [U1, U2] = fictional.ues as [(typeof fictional.ues)[0], (typeof fictional.ues)[0]];
const [A, B] = U1.subjects as [CurriculumSubject, CurriculumSubject];
const codes = (issues: { code: string }[]) => issues.map((i) => i.code);

describe("weightedMean", () => {
  it("computes sum(v×w)/sum(w)", () => {
    // (12×1 + 15×2) / 3 = 42/3 = 14
    expect(weightedMean([{ value: 12, weight: 1 }, { value: 15, weight: 2 }])).toBe(14);
  });
  it("returns null with no weight (zero coefficients or empty)", () => {
    expect(weightedMean([])).toBeNull();
    expect(weightedMean([{ value: 18, weight: 0 }])).toBeNull();
  });
  it("rejects invalid items", () => {
    expect(() => weightedMean([{ value: 10, weight: -1 }])).toThrow(RangeError);
    expect(() => weightedMean([{ value: Number.NaN, weight: 1 }])).toThrow(RangeError);
  });
  it("does not round internally", () => {
    // (10 + 11 + 11) / 3 = 10.666…
    expect(weightedMean([{ value: 10, weight: 1 }, { value: 11, weight: 2 }])).toBeCloseTo(32 / 3, 12);
  });
});

describe("computeSubject", () => {
  it("ignores pending assessments in the current average", () => {
    const r = computeSubject(A, sample);
    expect(r.value).toBe(14); // (12 + 30) / 3
    expect(r.usedWeight).toBe(3);
    expect(r.pendingWeight).toBe(1);
    expect(r.pendingCount).toBe(1);
  });
  it("never counts an absence as zero", () => {
    const r = computeSubject(U2.subjects[0]!, sample);
    expect(r.value).toBe(10);
    expect(codes(r.issues)).toContain("ABSENCE_RULE_UNKNOWN");
  });
  it("returns null with no grade at all", () => {
    const r = computeSubject(A, [{ id: "x", subjectId: "A", coefficient: 1, status: "upcoming", grade: null }]);
    expect(r.value).toBeNull();
  });
  it("flags unknown coefficients and out-of-range grades and excludes them", () => {
    const list: Assessment[] = [
      { id: "ok", subjectId: "A", coefficient: 1, status: "graded", grade: 10 },
      { id: "nocoef", subjectId: "A", coefficient: null, status: "graded", grade: 20 },
      { id: "big", subjectId: "A", coefficient: 1, status: "graded", grade: 21 },
      { id: "neg", subjectId: "A", coefficient: -1, status: "graded", grade: 5 },
      { id: "nograde", subjectId: "A", coefficient: 1, status: "graded", grade: null },
      { id: "cancel", subjectId: "A", coefficient: 5, status: "cancelled", grade: 0 },
    ];
    const r = computeSubject(A, list);
    expect(r.value).toBe(10);
    expect(codes(r.issues).sort()).toEqual(
      ["GRADED_WITHOUT_GRADE", "GRADE_OUT_OF_RANGE", "NEGATIVE_COEFFICIENT", "UNKNOWN_COEFFICIENT"].sort(),
    );
  });
  it("handles zero coefficients", () => {
    const r = computeSubject(A, [{ id: "z", subjectId: "A", coefficient: 0, status: "graded", grade: 4 }]);
    expect(r.value).toBeNull();
  });
});

describe("computeUE / computeSemester", () => {
  it("weights subjects by curriculum coefficients", () => {
    // A = 14 (coef 3), B = 8 (coef 1) → (42 + 8) / 4 = 12.5
    const r = computeUE(U1, sample);
    expect(r.value).toBe(12.5);
    expect(r.complete).toBe(false);
  });
  it("weights UEs by official weights, not ECTS", () => {
    // (12.5×2 + 10×1) / 3 = 35/3
    const r = computeSemester(fictional, sample);
    expect(r.value).toBeCloseTo(35 / 3, 12);
    expect(r.complete).toBe(false);
    expect(codes(r.issues)).toContain("UNCONFIRMED_RULE"); // subject C coefficient
  });
  it("reports ECTS weighting as an assumption", () => {
    // (12.5×6 + 10×4) / 10 = 11.5
    const r = computeSemester(fictional, sample, { ueWeightPolicy: "ects" });
    expect(r.value).toBeCloseTo(11.5, 12);
    expect(codes(r.issues)).toContain("ASSUMED_WEIGHTING");
  });
  it("excludes a UE with unknown weight and says so", () => {
    const cur = JSON.parse(JSON.stringify(fictional)) as typeof fictional;
    cur.ues[1]!.weight = { value: null, status: "needs_validation" };
    const r = computeSemester(cur, sample);
    expect(r.value).toBe(12.5);
    expect(codes(r.issues)).toContain("MISSING_UE_WEIGHT");
  });
  it("reports unmapped assessments", () => {
    const r = computeSemester(fictional, [...sample, { id: "??", subjectId: null, coefficient: 1, status: "graded", grade: 3 }]);
    expect(r.unmapped).toEqual(["??"]);
    expect(r.value).toBeCloseTo(35 / 3, 12);
  });
});

describe("required grade (inverse calculation)", () => {
  it("matches the brief's formula for a subject", () => {
    // (15 × 4 − 42) / 1 = 18
    const r = requiredForSubject(A, sample, 15);
    expect(r.feasibility).toBe("reachable");
    expect(r.required).toBeCloseTo(18, 9);
    expect(r.minAchievable).toBeCloseTo(10.5, 12); // 42/4
    expect(r.maxAchievable).toBeCloseTo(15.5, 12); // 62/4
  });
  it("detects impossible targets (required > 20)", () => {
    const r = requiredForSubject(A, sample, 16); // (64 − 42) = 22
    expect(r.feasibility).toBe("impossible");
    expect(r.required).toBeNull();
    expect(r.rawRequired).toBeCloseTo(22, 9);
  });
  it("detects already reached targets", () => {
    const r = requiredForSubject(A, sample, 10); // (40 − 42) = −2
    expect(r.feasibility).toBe("already_reached");
    expect(r.required).toBe(0);
  });
  it("handles exact boundaries 20 and 0 without float noise", () => {
    expect(requiredForSubject(A, sample, 15.5).feasibility).toBe("reachable"); // needs exactly 20
    expect(requiredForSubject(A, sample, 10.5).feasibility).toBe("already_reached"); // needs exactly 0
  });
  it("solves at UE level across subjects", () => {
    // U1(x) = (35.5 + 1.25x) / 4 → 12 ⇒ x = 10
    const r = requiredForUE(U1, sample, 12);
    expect(r.required).toBeCloseTo(10, 9);
  });
  it("can restrict the unknown to the next assessment", () => {
    // Only A3 varies, B stays 8: U1(x) = (39.5 + 0.75x) / 4 → 12 ⇒ x = 34/3
    const r = requiredForUE(U1, sample, 12, { only: ["A3"] });
    expect(r.required).toBeCloseTo(34 / 3, 9);
  });
  it("solves at semester level", () => {
    // S(x) = (27.75 + 0.625x) / 3 → 12 ⇒ x = 13.2
    const r = requiredForSemester(fictional, sample, 12);
    expect(r.required).toBeCloseTo(13.2, 9);
  });
  it("handles no remaining coefficient", () => {
    const done = sample.filter((a) => a.subjectId === "C");
    const sub = U2.subjects[0]!;
    expect(requiredForSubject(sub, done, 12).feasibility).toBe("impossible");
    expect(requiredForSubject(sub, done, 9).feasibility).toBe("already_reached");
    expect(requiredForSubject(sub, done, 12).hasRemaining).toBe(false);
  });
  it("is undetermined with no data at all", () => {
    expect(requiredForSubject(B, [], 10).feasibility).toBe("undetermined");
  });
  it("rejects invalid targets", () => {
    expect(() => solveRequired(21, () => 10)).toThrow(RangeError);
    expect(() => solveRequired(-1, () => 10)).toThrow(RangeError);
  });
});

describe("scenarios", () => {
  it("never mutates real data and flags simulated grades", () => {
    const snapshot = JSON.parse(JSON.stringify(sample)) as typeof sample;
    const sim = applyScenario(sample, { id: "s", name: "s", grades: { A3: 20, A1: 0, C2: 5 } });
    expect(sample).toEqual(snapshot);
    expect(sim.find((a) => a.id === "A3")).toMatchObject({ grade: 20, simulated: true });
    expect(sim.find((a) => a.id === "A1")).toMatchObject({ grade: 12, simulated: false }); // real grade kept
    // A with A3 = 20: (42 + 20) / 4 = 15.5
    expect(computeSubject(A, sim).value).toBeCloseTo(15.5, 12);
  });
  it("can override real grades only when asked", () => {
    const sim = applyScenario(sample, { id: "s", name: "s", grades: { A1: 0 } }, { overrideReal: true });
    expect(sim.find((a) => a.id === "A1")).toMatchObject({ grade: 0, simulated: true });
  });
});
