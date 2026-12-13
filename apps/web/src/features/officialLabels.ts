import type { OfficialEvaluation } from "@epigrades/engine";
import type { Locale, MessageKey } from "@/i18n/messages";

type T = (key: MessageKey, vars?: Record<string, string | number>) => string;
const KNOWN = new Set(["EXA", "EXF", "DMA", "EXO", "FAF", "RAP", "PRJ"]);

/**
 * The sheet's text under an evaluation is sometimes a short title ("Contrôle de cours (30 min)",
 * "TP en condition d'exam"), sometimes a full description (the PET and C "Exercices" paragraph).
 * Only a short title may be a row's main label (owner, 2026-12-13); a description stays in the
 * details window and the official label ("Exercices", "Examen final") is used instead.
 */
export const SHORT_TITLE_MAX = 40;
export function isShortTitle(text: string): boolean {
  const s = text.trim();
  return s.length > 0 && s.length <= SHORT_TITLE_MAX && !/[.;:!?]\s|[.;!?]$|,/.test(s);
}

/**
 * Label of an official assessment (D10): the student's custom label wins, then
 * the official text of the sheet (always French), with a generic kind next to it
 * (the sheet's own French word, or its English translation).
 */
export function officialEvalLabel(ev: OfficialEvaluation, locale: Locale, t: T, custom?: string | null): { main: string; kind: string; custom: boolean } {
  const kind = locale === "fr" ? ev.label : t(ev.code && KNOWN.has(ev.code) ? (`code.${ev.code}` as MessageKey) : "code.unknown");
  if (custom) return { main: custom, kind, custom: true };
  const main = isShortTitle(ev.description) ? ev.description.trim() : ev.label;
  return { main, kind: main === ev.label && locale === "fr" ? "" : kind, custom: false };
}
