import type { OfficialEvaluation } from "@epigrades/engine";
import type { Locale, MessageKey } from "@/i18n/messages";

type T = (key: MessageKey, vars?: Record<string, string | number>) => string;
const KNOWN = new Set(["EXA", "EXF", "DMA", "EXO", "FAF", "RAP", "PRJ"]);

/**
 * Label of an official assessment (D10): the student's custom label wins, then
 * the official text of the sheet (always French), with a generic kind next to it
 * (the sheet's own French word, or its English translation).
 */
export function officialEvalLabel(ev: OfficialEvaluation, locale: Locale, t: T, custom?: string | null): { main: string; kind: string; custom: boolean } {
  const kind = locale === "fr" ? ev.label : t(ev.code && KNOWN.has(ev.code) ? (`code.${ev.code}` as MessageKey) : "code.unknown");
  if (custom) return { main: custom, kind, custom: true };
  const main = ev.description.trim() || ev.label;
  return { main, kind: main === ev.label && locale === "fr" ? "" : kind, custom: false };
}
