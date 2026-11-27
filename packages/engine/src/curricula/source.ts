/**
 * Authoring format for a maquette: ONE file per semester, transcribed row by
 * row from the original PDF, each row tagged with its colour:
 *   "common" = no colour, "PC" = green ("Programme spécifique PC"),
 *   "PA" = pink ("Programme spécifique PA").
 * `buildCurriculum(source, track)` turns it into one distinct, self-contained
 * configuration per track. PC and PA are never mixed in a built curriculum.
 */
import type { Curriculum, CurriculumSubject, CurriculumUE, SourceRef, Track } from "../types";

export type Scope = "common" | Track;

export interface EcueSource {
  /** Stable id inside the semester, e.g. "CN.DP". Never reuse an id for another ECUE. */
  id: string;
  label: string;
  domain: string | null;
  subdomain: string | null;
  coefficient: number | null;
  /** "Note seuil" column, raw value. Meaning undocumented. */
  threshold: number | null;
  scope: Scope;
  /** Auriga local-code prefixes observed in a real export (token prefix, see codes.ts). */
  codePatterns: string[];
}

export interface UESource {
  id: string;
  label: string;
  type: "RESSOURCE" | "SAÉ";
  ects: number;
  /** Colour of the UE cell itself ("common" when the UE exists for both tracks). */
  scope: Scope;
  /** Token used in Auriga codes for this UE when known (e.g. "CN"). Hypothesis. */
  codeToken: string | null;
  ecues: EcueSource[];
}

export interface SemesterSource {
  promotion: string;
  semester: string;
  /** Revision of the transcription. Bump it for any correction; never edit a published one in place. */
  version: string;
  title: string;
  document: SourceRef;
  ues: UESource[];
}

const inTrack = (scope: Scope, track: Track) => scope === "common" || scope === track;

export function curriculumId(src: SemesterSource, track: Track) {
  return `${src.promotion}-${src.semester}-${track}`;
}

/** Reference stored with student data: "<id>@<version>". */
export function curriculumRef(src: SemesterSource, track: Track) {
  return `${curriculumId(src, track)}@${src.version}`;
}

export function buildCurriculum(src: SemesterSource, track: Track): Curriculum {
  const ues: CurriculumUE[] = src.ues
    .filter((u) => inTrack(u.scope, track))
    .map((u) => {
      const subjects: CurriculumSubject[] = u.ecues
        .filter((e) => inTrack(e.scope, track))
        .map((e) => ({
          id: `${src.semester}.${e.id}`,
          name: e.label,
          codePatterns: e.codePatterns,
          codeStatus: e.codePatterns.length > 0 ? "observed" : "unknown",
          coefficient: { value: e.coefficient, status: e.coefficient === null ? "needs_validation" : "extracted", source: src.document },
          threshold: { value: e.threshold, status: e.threshold === null ? "needs_validation" : "extracted", source: src.document },
          domain: e.domain,
          subdomain: e.subdomain,
          scope: e.scope,
        }));
      return {
        id: `${src.semester}.${u.id}`,
        code: u.codeToken ?? u.id,
        name: u.label,
        type: u.type,
        scope: u.scope,
        ects: { value: u.ects, status: "extracted", source: src.document },
        // No official UE weighting in the semester is documented in the maquettes.
        weight: { value: null, status: "needs_validation" },
        subjects,
      };
    });
  return {
    id: curriculumId(src, track),
    schemaVersion: 1,
    version: src.version,
    promotion: src.promotion,
    semester: src.semester,
    track,
    name: `${src.title} — ${track}`,
    ues,
    sources: [src.document],
  };
}
