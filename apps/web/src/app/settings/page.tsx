"use client";

import { useEffect, useRef, useState } from "react";
import { buttonCls, Card, ConfirmDialog, GroupLabel, Notice, PageHeader, Segmented } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import { getDB, isStorageAvailable, resetDB } from "@/storage/client";
import { exportBackup, restoreBackup, wipeAll } from "@/storage/repository";
import { clearSimulations } from "@/storage/official";

const MAX_BACKUP_BYTES = 10 * 1024 * 1024;

export default function SettingsPage() {
  const { t, locale, setLocale } = useI18n();
  const [storageOk, setStorageOk] = useState(true);
  const [message, setMessage] = useState<{ tone: "info" | "error"; text: string } | null>(null);
  const [pendingRestore, setPendingRestore] = useState<unknown>(null);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void isStorageAvailable().then(setStorageOk);
  }, []);

  async function doExport() {
    const backup = await exportBackup(getDB());
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `epigrades-${backup.exportedAt.slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function pickFile(file: File | undefined) {
    setMessage(null);
    if (!file) return;
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new Error("too large");
      setPendingRestore(JSON.parse(await file.text()));
    } catch {
      setMessage({ tone: "error", text: t("settings.importError") });
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function confirmRestore() {
    const r = await restoreBackup(getDB(), pendingRestore);
    setPendingRestore(null);
    setMessage(r.ok ? { tone: "info", text: t("settings.importOk", { n: r.counts.assessments ?? 0 }) } : { tone: "error", text: t("settings.importError") });
  }

  async function doWipe() {
    await wipeAll(getDB());
    resetDB();
    setConfirmWipe(false);
    window.location.reload();
  }

  return (
    <>
      <PageHeader title={t("settings.title")} />
      <div className="space-y-8">
        {!storageOk && <Notice tone="error">{t("settings.storageError")}</Notice>}

        <section aria-labelledby="lang-h">
          <GroupLabel id="lang-h">{t("settings.language")}</GroupLabel>
          <Card className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="text-[15px] md:text-sm">{locale === "fr" ? "Français" : "English"}</span>
            <Segmented label={t("settings.language")} value={locale} onChange={setLocale}
              options={(["fr", "en"] as const).map((l) => ({ value: l, lang: l, label: l === "fr" ? "Français" : "English" }))} />
          </Card>
        </section>

        <section aria-labelledby="data-h">
          <GroupLabel id="data-h">{t("settings.data")}</GroupLabel>
          {message && <div className="mb-3"><Notice tone={message.tone === "info" ? "success" : "error"}>{message.text}</Notice></div>}
          <Card>
            <ul className="divide-y divide-line">
              <li className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[13px] leading-relaxed text-muted sm:max-w-sm">{t("settings.exportHint")}</p>
                <button type="button" className={`${buttonCls.secondary} shrink-0`} onClick={() => void doExport()}>{t("settings.export")}</button>
              </li>
              <li className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[13px] leading-relaxed text-muted sm:max-w-sm">{t("settings.importHint")}</p>
                <label className={`${buttonCls.secondary} shrink-0 cursor-pointer has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-accent`}>
                  {t("settings.import")}
                  <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" onChange={(e) => void pickFile(e.target.files?.[0])} />
                </label>
              </li>
              <li className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[13px] leading-relaxed text-muted sm:max-w-sm">{t("settings.clearSimsHint")}</p>
                <button type="button" className={`${buttonCls.secondary} shrink-0`}
                  onClick={() => void clearSimulations(getDB()).then((n) => setMessage({ tone: "info", text: t("settings.clearSimsDone", { n }) }))}>
                  {t("settings.clearSims")}
                </button>
              </li>
              <li className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[13px] leading-relaxed text-muted sm:max-w-sm">{t("settings.wipeHint")}</p>
                <button type="button" className={`${buttonCls.dangerQuiet} shrink-0`} onClick={() => setConfirmWipe(true)}>{t("settings.wipe")}</button>
              </li>
            </ul>
          </Card>
          <p className="mt-2 px-1 text-xs text-muted">{t("privacy.local")}</p>
        </section>
      </div>

      <ConfirmDialog open={pendingRestore !== null} title={t("settings.importConfirm")} body={t("settings.importHint")}
        confirmLabel={t("settings.import")} cancelLabel={t("common.cancel")} onConfirm={() => void confirmRestore()} onCancel={() => setPendingRestore(null)} />
      <ConfirmDialog open={confirmWipe} destructive title={t("settings.wipeTitle")} body={t("settings.wipeBody")}
        confirmLabel={t("settings.wipe")} cancelLabel={t("common.cancel")} onConfirm={() => void doWipe()} onCancel={() => setConfirmWipe(false)} />
    </>
  );
}
