"use client";

import type { LabelKind } from "@/features/assessmentLabel";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";

const TAGS: Partial<Record<LabelKind, { text: MessageKey; help: MessageKey; tone: string }>> = {
  probable: { text: "label.probable", help: "label.probable.help", tone: "bg-hover text-muted" },
  unknown: { text: "label.unknown", help: "label.unknown.help", tone: "bg-warn/10 text-warn" },
  custom: { text: "label.custom", help: "label.custom.help", tone: "bg-hover text-muted" },
};

/** Discreet tag telling how sure we are of an assessment label. Nothing for confirmed or manual labels. */
export function LabelTag({ kind }: { kind: LabelKind }) {
  const { t } = useI18n();
  const tag = TAGS[kind];
  if (!tag) return null;
  return (
    <span data-label-kind={kind} title={t(tag.help)} className={`inline-flex items-center whitespace-nowrap rounded px-1 py-px align-[1px] text-[11px] font-medium leading-4 ${tag.tone}`}>
      {t(tag.text)}
      <span className="sr-only"> — {t(tag.help)}</span>
    </span>
  );
}
