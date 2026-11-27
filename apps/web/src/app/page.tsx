"use client";

import Link from "next/link";
import { buttonCls, gradeTone, Notice, PageHeader } from "@/components/ui";
import { summariseBySubject } from "@/features/subjects";
import { useAssessments } from "@/features/useAssessments";
import { formatGrade } from "@/i18n/format";
import { useI18n } from "@/i18n/I18nProvider";

export default function Dashboard() {
  const { t, locale } = useI18n();
  const list = useAssessments();
  const subjects = list ? summariseBySubject(list) : [];

  return (
    <>
      <PageHeader title={t("dashboard.title")} />
      <div className="space-y-6">
        <Notice tone="warning" title={t("dashboard.noCurriculum.title")}>
          {t("dashboard.noCurriculum.body")}
        </Notice>

        {list && list.length === 0 && (
          <div className="rounded-xl border border-dashed border-line bg-surface px-6 py-12 text-center">
            <p className="mb-4 text-sm text-muted">{t("dashboard.empty")}</p>
            <Link href="/grades/" className={buttonCls.primary}>
              {t("dashboard.addFirst")}
            </Link>
          </div>
        )}

        {subjects.length > 0 && (
          <section aria-labelledby="subjects-h">
            <h2 id="subjects-h" className="mb-3 text-sm font-medium text-muted">
              {t("dashboard.subjects")}
            </h2>
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
              {subjects.map((s) => (
                <li key={s.subjectId} className="flex items-center justify-between gap-4 px-4 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{s.subjectId || t("common.none")}</p>
                    {s.pendingCount > 0 && <p className="text-xs text-muted">{t("dashboard.pending", { n: s.pendingCount })}</p>}
                  </div>
                  <p className={`num text-lg font-semibold ${gradeTone(s.value)}`}>{formatGrade(s.value, locale)}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className="text-xs text-muted">{t("privacy.local")}</p>
      </div>
    </>
  );
}
