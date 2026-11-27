"use client";

import { useEffect, useRef, useState } from "react";
import { buttonCls, Notice, PageHeader } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import { getDB, isStorageAvailable, resetDB } from "@/storage/client";
import { exportBackup, restoreBackup, wipeAll } from "@/storage/repository";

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

        <section className="rounded-xl border border-line bg-surface p-5">
          <h2 className="mb-3 text-sm font-medium">{t("settings.language")}</h2>
          <div className="flex gap-2">
            {(["fr", "en"] as const).map((l) => (
              <button key={l} type="button" lang={l} aria-pressed={locale === l} onClick={() => setLocale(l)} className={locale === l ? buttonCls.primary : buttonCls.secondary}>
                {l === "fr" ? "Français" : "English"}
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-5 rounded-xl border border-line bg-surface p-5">
          <h2 className="text-sm font-medium">{t("settings.data")}</h2>
          <p className="text-xs text-muted">{t("privacy.local")}</p>
          {message && <Notice tone={message.tone}>{message.text}</Notice>}

          <div className="flex flex-col gap-1.5">
            <div><button type="button" className={buttonCls.secondary} onClick={() => void doExport()}>{t("settings.export")}</button></div>
            <p className="text-xs text-muted">{t("settings.exportHint")}</p>
          </div>

          <div className="flex flex-col gap-1.5">
            <div>
              <label className={`${buttonCls.secondary} cursor-pointer`}>
                {t("settings.import")}
                <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" onChange={(e) => void pickFile(e.target.files?.[0])} />
              </label>
            </div>
            <p className="text-xs text-muted">{t("settings.importHint")}</p>
            {pendingRestore !== null && (
              <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-warn/30 bg-warn/5 p-3 text-sm">
                <span className="flex-1">{t("settings.importConfirm")}</span>
                <button type="button" className={buttonCls.secondary} onClick={() => setPendingRestore(null)}>{t("common.cancel")}</button>
                <button type="button" className={buttonCls.primary} onClick={() => void confirmRestore()}>{t("settings.import")}</button>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.5 border-t border-line pt-5">
            <div><button type="button" className={buttonCls.danger} onClick={() => setConfirmWipe(true)}>{t("settings.wipe")}</button></div>
            <p className="text-xs text-muted">{t("settings.wipeHint")}</p>
            {confirmWipe && (
              <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-bad/30 bg-bad/5 p-3 text-sm">
                <span className="flex-1">{t("settings.wipeConfirm")}</span>
                <button type="button" className={buttonCls.secondary} onClick={() => setConfirmWipe(false)}>{t("common.cancel")}</button>
                <button type="button" className={buttonCls.danger} onClick={() => void doWipe()}>{t("settings.wipe")}</button>
              </div>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
