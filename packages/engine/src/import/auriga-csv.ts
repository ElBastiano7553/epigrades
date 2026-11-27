/**
 * Parser for the Auriga "Mes notes (éval)" CSV export.
 *
 * Structure described by the brief (TO BE CONFIRMED against a real export.csv):
 *   - a few special lines at the top, including the header
 *       Épreuve;Type d'examen;Note;Coef
 *     and a line describing field types;
 *   - one assessment per line after that;
 *   - ';' separator, optional UTF-8 BOM, optional double quotes.
 *
 * The parser never assumes fixed line positions: it locates the header by its
 * column names, keeps every line before the data verbatim in `preamble`, and
 * reports anything unexpected as an issue instead of guessing.
 * It works on a string and never touches the network or storage.
 */

export type CsvIssueCode =
  | "EMPTY_FILE"
  | "HEADER_NOT_FOUND"
  | "MISSING_COLUMN"
  | "UNTERMINATED_QUOTE"
  | "EMPTY_CODE"
  | "UNPARSABLE_GRADE"
  | "GRADE_OUT_OF_RANGE"
  | "UNPARSABLE_COEFFICIENT"
  | "NEGATIVE_COEFFICIENT"
  | "DUPLICATE_CODE"
  | "EXTRA_COLUMNS";

export interface CsvIssue {
  code: CsvIssueCode;
  /** 1-based physical line number in the file. */
  line: number;
  severity: "warning" | "error";
  detail?: string;
}

export type ValueKind = "number" | "empty" | "token";

export interface AurigaRow {
  line: number;
  code: string;
  examType: string;
  gradeRaw: string;
  grade: number | null;
  gradeKind: ValueKind;
  coefficientRaw: string;
  coefficient: number | null;
  coefficientKind: ValueKind;
}

export interface AurigaCsv {
  /** Lines before the header, verbatim. */
  preamble: string[];
  header: string[];
  /** Line right after the header when it describes field types, verbatim cells. */
  typeRow: string[] | null;
  rows: AurigaRow[];
  issues: CsvIssue[];
}

/** Hard limit to protect the tab from absurd files. */
export const MAX_CSV_BYTES = 2 * 1024 * 1024;

const COLUMNS = {
  code: ["epreuve"],
  examType: ["type d'examen", "type d examen", "type"],
  grade: ["note"],
  coefficient: ["coef", "coefficient"],
} as const;

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’‘]/g, "'")
    .trim()
    .toLowerCase();

/** RFC 4180-style splitter with a configurable separator. Returns rows with their start line. */
export function splitCsv(text: string, sep = ";"): { cells: string[]; line: number }[] & { unterminated?: number } {
  const out: { cells: string[]; line: number }[] & { unterminated?: number } = [];
  let cells: string[] = [];
  let cell = "";
  let inQuotes = false;
  let line = 1;
  let rowStart = 1;
  let quoteStart = 0;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else inQuotes = false;
      } else {
        if (ch === "\n") line++;
        cell += ch;
      }
      continue;
    }
    if (ch === '"' && cell.trim() === "") {
      cell = "";
      inQuotes = true;
      quoteStart = line;
    } else if (ch === sep) {
      cells.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      cells.push(cell);
      out.push({ cells, line: rowStart });
      cells = [];
      cell = "";
      line++;
      rowStart = line;
    } else {
      cell += ch;
    }
  }
  if (inQuotes) out.unterminated = quoteStart;
  if (cell !== "" || cells.length > 0) {
    cells.push(cell);
    out.push({ cells, line: rowStart });
  }
  return out;
}

/** Parses "12,5", "12.5", " 14 " → number; "" → empty; anything else → token. */
export function parseFrenchNumber(raw: string): { kind: ValueKind; value: number | null } {
  const s = raw.trim().replace(/ /g, "").replace(/\s+/g, "");
  if (s === "") return { kind: "empty", value: null };
  if (!/^[+-]?(\d+([.,]\d+)?|[.,]\d+)$/.test(s)) return { kind: "token", value: null };
  return { kind: "number", value: Number(s.replace(",", ".")) };
}

const isBlank = (cells: string[]) => cells.every((c) => c.trim() === "");

export function parseAurigaCsv(input: string): AurigaCsv {
  const issues: CsvIssue[] = [];
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  const result: AurigaCsv = { preamble: [], header: [], typeRow: null, rows: [], issues };

  if (text.trim() === "") {
    issues.push({ code: "EMPTY_FILE", line: 1, severity: "error" });
    return result;
  }

  const rawLines = text.split(/\r\n|\n|\r/);
  const rows = splitCsv(text);
  if (rows.unterminated !== undefined) {
    issues.push({ code: "UNTERMINATED_QUOTE", line: rows.unterminated, severity: "error" });
  }

  // Locate the header among the first lines.
  const headerIdx = rows.slice(0, 10).findIndex((r) => {
    const names = r.cells.map(norm);
    return COLUMNS.code.some((c) => names.includes(c)) && COLUMNS.grade.some((c) => names.includes(c));
  });
  if (headerIdx < 0) {
    issues.push({ code: "HEADER_NOT_FOUND", line: 1, severity: "error" });
    return result;
  }

  const headerRow = rows[headerIdx]!;
  result.preamble = rawLines.slice(0, headerRow.line - 1);
  result.header = headerRow.cells.map((c) => c.trim());
  const names = headerRow.cells.map(norm);
  const col = (keys: readonly string[]) => names.findIndex((n) => keys.includes(n));
  const idx = {
    code: col(COLUMNS.code),
    examType: col(COLUMNS.examType),
    grade: col(COLUMNS.grade),
    coefficient: col(COLUMNS.coefficient),
  };
  for (const [k, v] of Object.entries(idx)) {
    if (v < 0) issues.push({ code: "MISSING_COLUMN", line: headerRow.line, severity: "error", detail: k });
  }
  if (idx.code < 0 || idx.grade < 0) return result;

  let dataStart = headerIdx + 1;
  const next = rows[dataStart];
  if (next && !isBlank(next.cells)) {
    // A "type row" describes fields: its grade and coefficient cells are not numbers
    // and its code cell is not an assessment code (no underscore).
    const g = parseFrenchNumber(next.cells[idx.grade] ?? "");
    const c = idx.coefficient >= 0 ? parseFrenchNumber(next.cells[idx.coefficient] ?? "") : g;
    const code = (next.cells[idx.code] ?? "").trim();
    if (g.kind === "token" && c.kind === "token" && !code.includes("_")) {
      result.typeRow = next.cells.slice();
      dataStart++;
    }
  }

  const seen = new Map<string, number>();
  for (const r of rows.slice(dataStart)) {
    if (isBlank(r.cells)) continue;
    if (r.cells.length > result.header.length) {
      issues.push({ code: "EXTRA_COLUMNS", line: r.line, severity: "warning" });
    }
    const code = (r.cells[idx.code] ?? "").trim();
    if (code === "") {
      issues.push({ code: "EMPTY_CODE", line: r.line, severity: "error" });
      continue;
    }
    const gradeRaw = r.cells[idx.grade] ?? "";
    const coefficientRaw = idx.coefficient >= 0 ? (r.cells[idx.coefficient] ?? "") : "";
    const g = parseFrenchNumber(gradeRaw);
    const c = parseFrenchNumber(coefficientRaw);

    if (g.kind === "token") issues.push({ code: "UNPARSABLE_GRADE", line: r.line, severity: "warning", detail: gradeRaw.trim() });
    if (g.value !== null && (g.value < 0 || g.value > 20)) {
      issues.push({ code: "GRADE_OUT_OF_RANGE", line: r.line, severity: "error", detail: gradeRaw.trim() });
    }
    if (c.kind === "token") issues.push({ code: "UNPARSABLE_COEFFICIENT", line: r.line, severity: "warning", detail: coefficientRaw.trim() });
    if (c.value !== null && c.value < 0) issues.push({ code: "NEGATIVE_COEFFICIENT", line: r.line, severity: "error" });

    const prev = seen.get(code);
    if (prev !== undefined) {
      issues.push({ code: "DUPLICATE_CODE", line: r.line, severity: "warning", detail: `first seen line ${prev}` });
    } else seen.set(code, r.line);

    result.rows.push({
      line: r.line,
      code,
      examType: idx.examType >= 0 ? (r.cells[idx.examType] ?? "").trim() : "",
      gradeRaw,
      grade: g.value,
      gradeKind: g.kind,
      coefficientRaw,
      coefficient: c.value,
      coefficientKind: c.kind,
    });
  }
  return result;
}
