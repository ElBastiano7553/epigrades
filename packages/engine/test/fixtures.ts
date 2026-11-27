/**
 * FICTIONAL curriculum used only for tests. It does NOT reflect any EPITA
 * maquette. Expected values in the tests are computed by hand in comments.
 */
import type { Assessment, Curriculum } from "../src/index.js";

export const fictional: Curriculum = {
  id: "test-S01-PC",
  schemaVersion: 1,
  version: "test",
  promotion: "test",
  semester: "S01",
  track: "PC",
  name: "Fictional test curriculum",
  sources: [],
  ues: [
    {
      id: "U1",
      code: "U1",
      name: "UE one",
      ects: { value: 6, status: "extracted" },
      weight: { value: 2, status: "extracted" },
      subjects: [
        { id: "A", name: "Subject A", codePatterns: ["U1_A"], coefficient: { value: 3, status: "extracted" } },
        { id: "B", name: "Subject B", codePatterns: ["U1_B"], coefficient: { value: 1, status: "extracted" } },
      ],
    },
    {
      id: "U2",
      code: "U2",
      name: "UE two",
      ects: { value: 4, status: "extracted" },
      weight: { value: 1, status: "extracted" },
      subjects: [
        { id: "C", name: "Subject C", codePatterns: ["U2_C"], coefficient: { value: 1, status: "needs_validation" } },
      ],
    },
  ],
};

export const sample: Assessment[] = [
  { id: "A1", subjectId: "A", coefficient: 1, status: "graded", grade: 12 },
  { id: "A2", subjectId: "A", coefficient: 2, status: "graded", grade: 15 },
  { id: "A3", subjectId: "A", coefficient: 1, status: "upcoming", grade: null },
  { id: "B1", subjectId: "B", coefficient: 1, status: "graded", grade: 8 },
  { id: "B2", subjectId: "B", coefficient: 1, status: "awaiting_grade", grade: null },
  { id: "C1", subjectId: "C", coefficient: 1, status: "graded", grade: 10 },
  { id: "C2", subjectId: "C", coefficient: 1, status: "absent", grade: null },
];
