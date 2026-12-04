import { describeAssessment, shortSubjectName, type AssessmentLabel, type LabelConfidence } from "@epigrades/engine";
import type { Locale } from "@/i18n/messages";
import type { StoredAssessment } from "@/storage/schema";

export type LabelKind =
  /** Typed by the student for an Auriga assessment: wins over everything. */
  | "custom"
  /** Manual entry: the label is the student's own text. */
  | "manual"
  | LabelConfidence;

export interface DisplayLabel {
  text: string;
  kind: LabelKind;
  /** Automatic reading (null for manual entries), for the details. */
  auto: AssessmentLabel | null;
  /** Auriga code to show in the details, null for manual entries. */
  code: string | null;
}

const isManual = (a: Pick<StoredAssessment, "id">) => a.id.startsWith("manual:");

/** Label to display for an assessment. Pure: never changes the stored data. */
export function displayLabel(
  a: Pick<StoredAssessment, "id" | "label">,
  custom: Readonly<Record<string, string>>,
  locale: Locale,
): DisplayLabel {
  if (isManual(a)) return { text: custom[a.id] ?? a.label, kind: custom[a.id] ? "custom" : "manual", auto: null, code: null };
  const auto = describeAssessment(a.id, locale);
  const c = custom[a.id];
  if (c) return { text: c, kind: "custom", auto, code: a.id };
  return { text: auto.short, kind: auto.confidence, auto, code: a.id };
}

/** "Dénombrement et probabilités — Examen 1", for places without a subject heading. */
export function fullLabel(d: DisplayLabel): string {
  const subject = d.auto?.subject?.name;
  return subject && d.kind !== "manual" ? `${shortSubjectName(subject)} — ${d.text}` : d.text;
}
