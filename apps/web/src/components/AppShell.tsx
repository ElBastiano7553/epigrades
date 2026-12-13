"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";
import { Notice, Segmented } from "@/components/ui";
import { getDB } from "@/storage/client";
import { syncReferentials } from "@/storage/official";
import { AUTHOR, COPYRIGHT_YEAR } from "@/author";

const NAV: { href: string; key: MessageKey; icon: ReactNode }[] = [
  { href: "/", key: "nav.dashboard", icon: <path d="M3 12h7V3H3zM14 21h7v-9h-7zM14 3v5h7V3zM3 21h7v-5H3z" /> },
  { href: "/grades/", key: "nav.grades", icon: <path d="M4 5h16M4 12h16M4 19h10" /> },
  { href: "/import/", key: "nav.import", icon: <path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" /> },
  { href: "/settings/", key: "nav.settings", icon: <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /> },
];

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-5 shrink-0 md:size-[18px]" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { t, locale, setLocale } = useI18n();
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const [syncFailed, setSyncFailed] = useState(false);
  // Q2: first load after a new referential version, one atomic and idempotent transaction.
  useEffect(() => {
    if (typeof indexedDB === "undefined") return;
    void syncReferentials(getDB()).then((r) => { if (!r.ok) setSyncFailed(true); });
  }, []);

  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col px-3 py-6 md:flex">
        <Link href="/" className="mb-7 flex items-center gap-2.5 px-3">
          <Mark />
          <span>
            <span className="block text-[15px] font-semibold leading-tight tracking-tight">EpiGrades</span>
            <span className="block text-xs text-muted">{t("app.tagline")}</span>
          </span>
        </Link>
        <nav aria-label="Navigation" className="flex flex-col gap-0.5">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active(n.href) ? "page" : undefined}
              className="flex min-h-9 items-center gap-2.5 rounded-lg px-3 text-sm text-ink-2 transition-colors duration-150 hover:bg-hover aria-[current=page]:bg-surface aria-[current=page]:font-medium aria-[current=page]:text-ink aria-[current=page]:shadow-card"
            >
              <Icon>{n.icon}</Icon>
              {t(n.key)}
            </Link>
          ))}
        </nav>
        <div className="mt-auto space-y-3 px-3">
          <LocaleSwitch locale={locale} setLocale={setLocale} label={t("settings.language")} />
          <p className="text-xs leading-relaxed text-muted">{t("privacy.local")}</p>
          <p className="text-xs leading-relaxed text-muted">{t("unofficial")}</p>
          <Credit label={t("credit.by")} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center justify-between bg-canvas/90 px-4 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur-md md:hidden">
          <span className="flex items-center gap-2 text-[15px] font-semibold tracking-tight"><Mark />EpiGrades</span>
          <LocaleSwitch locale={locale} setLocale={setLocale} label={t("settings.language")} />
        </header>
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-28 pt-4 md:px-8 md:pb-12 md:pt-10">
          {syncFailed && <div className="mb-6"><Notice tone="error">{t("sync.error")}</Notice></div>}
          {children}
          <footer className="mt-10 space-y-2 text-center md:hidden">
            <p className="text-xs leading-relaxed text-muted">{t("unofficial")}</p>
            <Credit label={t("credit.by")} />
          </footer>
        </main>
      </div>

      {/* Authorship watermark: faint, never intercepts clicks or text selection. */}
      <div
        aria-hidden
        data-watermark
        className="pointer-events-none fixed bottom-4 right-5 z-0 hidden select-none text-[11px] font-medium tracking-wide text-ink opacity-[0.18] md:block print:block"
      >
        EpiGrades · {AUTHOR}
      </div>

      <nav aria-label="Navigation" className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
        {NAV.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active(n.href) ? "page" : undefined}
            className="flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 text-xs text-muted aria-[current=page]:font-medium aria-[current=page]:text-accent"
          >
            <Icon>{n.icon}</Icon>
            {t(n.key)}
          </Link>
        ))}
      </nav>
    </div>
  );
}

function Credit({ label }: { label: string }) {
  return (
    <p className="text-xs text-muted" data-credit>
      © {COPYRIGHT_YEAR} · {label} <span className="whitespace-nowrap font-medium text-ink-2">{AUTHOR}</span>
    </p>
  );
}

/** Brand mark: a 0–20 scale with the 10/20 line, the app's one rule. */
function Mark() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-6 shrink-0">
      <rect width="24" height="24" rx="6" className="fill-ink" />
      <rect x="5" y="14" width="14" height="3" rx="1.5" className="fill-surface opacity-35" />
      <rect x="5" y="14" width="10" height="3" rx="1.5" className="fill-surface" />
      <rect x="11.25" y="7" width="1.5" height="13" rx="0.75" className="fill-surface" />
    </svg>
  );
}

function LocaleSwitch({ locale, setLocale, label }: { locale: string; setLocale: (l: "fr" | "en") => void; label: string }) {
  return (
    <Segmented
      size="sm"
      label={label}
      value={locale as "fr" | "en"}
      onChange={setLocale}
      options={(["fr", "en"] as const).map((l) => ({ value: l, lang: l, label: <span className="uppercase">{l}</span> }))}
    />
  );
}
