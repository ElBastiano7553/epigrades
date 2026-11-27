/**
 * Auriga assessment codes, e.g. "2627_I_INF_FISE_S01_CN_PC_DP_EXA_1".
 *
 * We do NOT assume a single grammar. The tokenizer only recognises a few
 * shapes that look stable on the examples seen so far, and keeps everything
 * else as raw tokens. The full code is always kept as the stable identifier.
 *
 * Interpretations below are hypotheses until confirmed (see docs/registre-regles.md):
 * - "2627"  → academic year 2026-2027 (hypothesis)
 * - "S01"   → semester 1 (hypothesis, strongly suggested by the curriculum names)
 * - "PC"/"PA" → track (hypothesis; absent from some codes, e.g. "..._PR_CAML_EXF")
 */
export interface ParsedCode {
  raw: string;
  tokens: string[];
  year?: string;
  semester?: string;
  track?: "PC" | "PA";
  /** Tokens after the semester token: the part used to match curriculum subjects. */
  local: string[];
  /** Tokens before the semester token (school / programme prefix), kept raw. */
  prefix: string[];
}

const YEAR = /^\d{4}$/;
const SEMESTER = /^S\d{2}$/;

export function parseCode(raw: string): ParsedCode {
  const code = raw.trim();
  const tokens = code.split("_").filter((t) => t.length > 0);
  const semIdx = tokens.findIndex((t) => SEMESTER.test(t));
  const prefix = semIdx >= 0 ? tokens.slice(0, semIdx) : [];
  const local = semIdx >= 0 ? tokens.slice(semIdx + 1) : tokens.slice();
  const out: ParsedCode = { raw: code, tokens, local, prefix };
  if (tokens[0] && YEAR.test(tokens[0])) out.year = tokens[0];
  if (semIdx >= 0) out.semester = tokens[semIdx]!;
  const track = local.find((t) => t === "PC" || t === "PA");
  if (track === "PC" || track === "PA") out.track = track;
  return out;
}

/** True when `pattern` ("CN_PC_DP") is a token prefix of the code's local part. */
export function matchesPattern(code: ParsedCode, pattern: string): boolean {
  const p = pattern.split("_").filter(Boolean);
  if (p.length === 0 || p.length > code.local.length) return false;
  return p.every((t, i) => code.local[i] === t);
}

/**
 * Finds the subject whose pattern is the longest token prefix of the code.
 * Returns null when nothing matches or when two subjects tie (ambiguous):
 * the student will then map it manually.
 */
export function matchSubject(
  code: ParsedCode,
  subjects: readonly { id: string; codePatterns: readonly string[] }[],
): string | null {
  let best: { id: string; len: number } | null = null;
  let tie = false;
  for (const s of subjects) {
    for (const pat of s.codePatterns) {
      if (!matchesPattern(code, pat)) continue;
      const len = pat.split("_").filter(Boolean).length;
      if (!best || len > best.len) {
        best = { id: s.id, len };
        tie = false;
      } else if (len === best.len && best.id !== s.id) {
        tie = true;
      }
    }
  }
  return best && !tie ? best.id : null;
}
