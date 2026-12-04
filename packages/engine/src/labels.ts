/**
 * Local translation of Auriga assessment codes into short, readable labels.
 *
 * Nothing here is sent anywhere: it is a pure dictionary + parser.
 *
 * Confidence levels (never present a "probable" reading as official):
 * - "confirmed": label directly established by a reliable source (official
 *   EPITA document, Auriga syllabus, scolarité answer). NONE today.
 * - "probable": coherent interpretation, not confirmed.
 * - "unknown": cannot be determined; the Auriga abbreviation/code is kept.
 *
 * The subject (ECUE) name always comes from the maquette (official wording),
 * but the code → ECUE association is itself an acronym-based hypothesis
 * (docs/dictionnaire-codes.md), so it is reported separately.
 */
import { matchesPattern, parseCode } from "./codes";
import { SEMESTER_SOURCES } from "./curricula/index";

export type LabelConfidence = "confirmed" | "probable" | "unknown";
export type LabelLocale = "fr" | "en";

export interface LabelSource {
  document: string;
  note?: string;
}

export interface TypeEntry {
  fr: string;
  en: string;
  confidence: Exclude<LabelConfidence, "unknown">;
  source: LabelSource;
}

const CSV_SOURCE = "Export CSV Auriga « Mes notes (éval) », colonne « Type d'examen »";
const READER_SOURCE = "EPITA-Auriga-Reader (github.com/sholine/EPITA-Auriga-Reader, README, licence MIT) — projet étudiant non officiel";

/**
 * Generic assessment types (2nd CSV column, also the token after the ECUE).
 * Only types with a defensible reading are listed. DMA, EXO and FAF have no
 * generic reading: they stay as Auriga abbreviations unless a per-subject
 * entry exists below.
 */
export const ASSESSMENT_TYPES: Readonly<Record<string, TypeEntry>> = {
  EXA: {
    fr: "Examen",
    en: "Exam",
    confidence: "probable",
    source: { document: CSV_SOURCE, note: "Abréviation lue comme « examen » ; même lecture dans l'exemple public EPITA-Auriga-Reader (CN_PC_DP_EXA_1 → « Examen n°1 »)." },
  },
  EXF: {
    fr: "Examen final",
    en: "Final exam",
    confidence: "probable",
    source: { document: CSV_SOURCE, note: "« F » lu comme « final » : hypothèse, aucune source ne l'énonce." },
  },
};

/**
 * Per-subject readings, keyed by the ECUE code pattern ("AG_ACF"). They win
 * over the generic table because one abbreviation can mean different things
 * in different subjects.
 */
export const TYPES_BY_SUBJECT: Readonly<Record<string, Readonly<Record<string, TypeEntry>>>> = {
  AG_ACF: {
    EXO: {
      fr: "Expression écrite en classe",
      en: "In-class writing",
      confidence: "probable",
      source: { document: READER_SOURCE, note: "Exemple du README : AG_ACF_EXO_1 → « Expression écrite en classe n°1 »." },
    },
  },
  PR_PET: {
    FAF: {
      fr: "TP en conditions d'examen",
      en: "Practical under exam conditions",
      confidence: "probable",
      source: { document: READER_SOURCE, note: "Exemple du README : PR_PET_FAF → « TP en conditions d'examen »." },
    },
  },
};

export interface SubjectRef {
  /** Curriculum subject id, e.g. "S01.CN.DP". */
  id: string;
  /** Official maquette wording. */
  name: string;
  /** Matched code pattern, e.g. "CN_PC_DP". */
  pattern: string;
  /** The association code → ECUE is an acronym hypothesis. */
  confidence: LabelConfidence;
}

export interface AssessmentLabel {
  code: string;
  /** Code part after the semester ("CN_PC_DP_EXA_1"), or the whole code. */
  local: string;
  semester: string | null;
  track: "PC" | "PA" | null;
  subject: SubjectRef | null;
  /** Type abbreviation as found in the code ("EXA"), null when the tail could not be read. */
  typeCode: string | null;
  /** Number suffix ("1" in EXA_1), null when absent. */
  number: string | null;
  /** Readable type when known, else null. */
  typeLabel: string | null;
  /** Short label to show under the subject: "Examen 1", "DMA", or the raw local code. */
  short: string;
  /** Confidence of `short`. */
  confidence: LabelConfidence;
  sources: LabelSource[];
}

const NUMBER = /^\d+$/;
const TYPE_TOKEN = /^[A-Z]{2,5}$/;

interface PatternEntry {
  id: string;
  name: string;
  pattern: string;
  semester: string;
  promotion: string;
}

/** Every observed code pattern, across semesters and tracks. */
const PATTERNS: PatternEntry[] = SEMESTER_SOURCES.flatMap((src) =>
  src.ues.flatMap((u) =>
    u.ecues.flatMap((e) =>
      e.codePatterns.map((pattern) => ({ id: `${src.semester}.${e.id}`, name: e.label, pattern, semester: src.semester, promotion: src.promotion })),
    ),
  ),
);

function findSubject(code: ReturnType<typeof parseCode>): PatternEntry | null {
  let best: PatternEntry | null = null;
  let bestLen = 0;
  for (const p of PATTERNS) {
    if (code.semester && p.semester !== code.semester) continue;
    if (code.year && p.promotion !== code.year) continue;
    if (!matchesPattern(code, p.pattern)) continue;
    const len = p.pattern.split("_").length;
    if (len > bestLen) {
      best = p;
      bestLen = len;
    }
  }
  return best;
}

/**
 * Reads the assessment part of a code. When the ECUE pattern is known, the
 * tail after it is used; otherwise only a trailing "<TYPE>[_<n>]" is accepted.
 */
function splitTail(local: string[], subjectLen: number | null): { type: string; number: string | null } | null {
  const tail = subjectLen !== null ? local.slice(subjectLen) : null;
  if (tail) {
    if (tail.length === 1 && TYPE_TOKEN.test(tail[0]!)) return { type: tail[0]!, number: null };
    if (tail.length === 2 && TYPE_TOKEN.test(tail[0]!) && NUMBER.test(tail[1]!)) return { type: tail[0]!, number: tail[1]! };
    return null;
  }
  // Unknown subject: accept only a type from the dictionary at the end.
  const last = local[local.length - 1];
  const prev = local[local.length - 2];
  if (last && NUMBER.test(last) && prev && ASSESSMENT_TYPES[prev]) return { type: prev, number: last };
  if (last && ASSESSMENT_TYPES[last]) return { type: last, number: null };
  return null;
}

export function describeAssessment(rawCode: string, locale: LabelLocale = "fr"): AssessmentLabel {
  const code = parseCode(rawCode);
  const local = code.local.join("_") || code.raw;
  const subject = findSubject(code);
  const tail = splitTail(code.local, subject ? subject.pattern.split("_").length : null);
  const out: AssessmentLabel = {
    code: code.raw,
    local,
    semester: code.semester ?? null,
    track: code.track ?? null,
    subject: subject ? { id: subject.id, name: subject.name, pattern: subject.pattern, confidence: "probable" } : null,
    typeCode: tail?.type ?? null,
    number: tail?.number ?? null,
    typeLabel: null,
    short: local,
    confidence: "unknown",
    sources: [],
  };
  if (!tail) return out;
  const entry = (subject && TYPES_BY_SUBJECT[subject.pattern]?.[tail.type]) || ASSESSMENT_TYPES[tail.type];
  const suffix = tail.number ? ` ${tail.number}` : "";
  if (entry) {
    out.typeLabel = entry[locale];
    out.short = `${entry[locale]}${suffix}`;
    out.confidence = entry.confidence;
    out.sources.push(entry.source);
  } else if (subject) {
    // Structure is clear (ECUE + type + number) but the abbreviation is not: keep it.
    out.short = `${tail.type}${suffix}`;
  }
  return out;
}

/** Shortens a long maquette label at its first " : " or " - " (official wording kept, only cut). */
export function shortSubjectName(name: string, max = 40): string {
  if (name.length <= max) return name;
  const m = /^(.{12,}?)\s[:\-–]\s/.exec(name);
  return m ? m[1]! : name;
}

// ---------------------------------------------------------------- structure

export interface StructureItem {
  id: string;
  coefficient: number | null;
  status: string;
  grade: number | null;
}

export type CoefficientTotalState =
  /** Every coefficient is known and they add up to 100. */
  | "reaches_100"
  /** Known coefficients add up to less than 100 (does NOT prove a missing assessment). */
  | "below_100"
  | "above_100"
  /** At least one coefficient is unknown, or there is nothing to add. */
  | "unknown";

export interface PossiblyMissing {
  typeCode: string;
  number: string;
}

export interface SubjectStructure {
  /** Assessments with a grade. */
  graded: number;
  /** Assessments known (present in the data) without a grade. */
  withoutGrade: number;
  /** Sum of the known assessment coefficients (inside the ECUE). */
  total: number;
  unknownCoefficients: number;
  totalState: CoefficientTotalState;
  /**
   * Numbering gaps (EXA_2 present, EXA_1 absent). A hint only: the assessment
   * is NEVER created and its existence is NOT confirmed.
   */
  possiblyMissing: PossiblyMissing[];
}

const EPS = 1e-9;

export function subjectStructure(items: readonly StructureItem[]): SubjectStructure {
  let graded = 0;
  let withoutGrade = 0;
  let total = 0;
  let unknownCoefficients = 0;
  const numbers = new Map<string, Set<number>>();
  for (const a of items) {
    if (a.status === "graded" && a.grade !== null) graded++;
    else withoutGrade++;
    if (a.coefficient === null) unknownCoefficients++;
    else total += a.coefficient;
    const d = describeAssessment(a.id);
    if (d.typeCode && d.number) {
      const set = numbers.get(d.typeCode) ?? new Set<number>();
      set.add(Number(d.number));
      numbers.set(d.typeCode, set);
    }
  }
  const possiblyMissing: PossiblyMissing[] = [];
  for (const [typeCode, set] of [...numbers.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const max = Math.max(...set);
    for (let n = 1; n < max; n++) if (!set.has(n)) possiblyMissing.push({ typeCode, number: String(n) });
  }
  const totalState: CoefficientTotalState =
    items.length === 0 || unknownCoefficients > 0
      ? "unknown"
      : Math.abs(total - 100) < EPS
        ? "reaches_100"
        : total < 100
          ? "below_100"
          : "above_100";
  return { graded, withoutGrade, total, unknownCoefficients, totalState, possiblyMissing };
}

/** Readable label for a possibly-missing assessment ("Examen 1"), same dictionary. */
export function missingLabel(m: PossiblyMissing, subjectPattern: string | null, locale: LabelLocale = "fr"): string {
  const entry = (subjectPattern && TYPES_BY_SUBJECT[subjectPattern]?.[m.typeCode]) || ASSESSMENT_TYPES[m.typeCode];
  return `${entry ? entry[locale] : m.typeCode} ${m.number}`;
}

/**
 * ECUEs of a maquette that have no assessment at all in the given list.
 * The maquettes list ECUEs, not assessments: this is the only "known but
 * absent from the export" information available.
 */
export function ecuesWithoutAssessments(
  subjects: readonly { id: string }[],
  assessments: readonly { subjectId: string | null }[],
): string[] {
  const seen = new Set(assessments.map((a) => a.subjectId));
  return subjects.filter((s) => !seen.has(s.id)).map((s) => s.id);
}
