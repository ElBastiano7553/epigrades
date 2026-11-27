"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import type { Track } from "@epigrades/engine";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";
import type { StoredAssessment } from "@/storage/schema";
import { getDB } from "@/storage/client";
import { semesters } from "./curriculum";

/** Track chosen per semester (null = not chosen yet); undefined while loading. */
export function useTracks() {
  return useLiveQuery(async () => {
    const out: Record<string, Track | null> = {};
    for (const s of semesters) {
      const v = (await getDB().meta.get(`track:${s}`))?.value;
      out[s] = v === "PC" || v === "PA" ? v : null;
    }
    return out;
  }, []);
}

/** Selected semester: the one picked, else the latest with data, else the first. */
export function useSemesterPick(list: readonly StoredAssessment[] | undefined) {
  const [picked, setPicked] = useState<string | null>(null);
  const withData = semesters.filter((s) => list?.some((a) => a.semester === s));
  const semester = picked ?? withData.at(-1) ?? semesters[0]!;
  return { semester, setPicked };
}

export function SemesterTabs({ semester, onPick }: { semester: string; onPick: (s: string) => void }) {
  const { t } = useI18n();
  return (
    <div role="tablist" aria-label={t("track.label")} className="mb-6 inline-flex rounded-lg border border-line bg-surface p-1">
      {semesters.map((s) => (
        <button key={s} role="tab" type="button" aria-selected={s === semester} onClick={() => onPick(s)}
          className="rounded-md px-3 py-1.5 text-sm text-muted aria-selected:bg-hover aria-selected:font-medium aria-selected:text-ink">
          {t(`semester.${s}` as MessageKey)}
        </button>
      ))}
    </div>
  );
}
