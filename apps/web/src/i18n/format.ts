import type { Locale } from "./messages";

const tag = (l: Locale) => (l === "fr" ? "fr-FR" : "en-GB");

/** Display a grade with 2 decimals max. Internal values are never rounded. */
export function formatGrade(value: number | null, locale: Locale): string {
  if (value === null) return "—";
  return new Intl.NumberFormat(tag(locale), { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(value);
}

/** Display a REQUIRED grade: rounded up to 2 decimals so the student never falls short. */
export function formatRequired(value: number, locale: Locale): string {
  const up = Math.ceil(value * 100 - 1e-7) / 100;
  return formatGrade(up, locale);
}

export function formatDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(tag(locale), { dateStyle: "medium" }).format(new Date(iso));
}

/** Monday of a calendar week ("2027-01-25" → "25 janvier 2027"), no time-zone shift. */
export function formatWeekOf(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(tag(locale), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
}

/** Parses a number typed by the user in either "12,5" or "12.5" form. */
export function parseUserNumber(raw: string): number | null {
  const s = raw.trim().replace(",", ".");
  if (s === "" || !/^\d+(\.\d+)?$/.test(s)) return null;
  return Number(s);
}
