"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";

const NAV: { href: string; key: MessageKey; short: MessageKey; icon: ReactNode }[] = [
  { href: "/", key: "nav.dashboard", short: "navShort.dashboard", icon: <path d="M3 12h7V3H3zM14 21h7v-9h-7zM14 3v5h7V3zM3 21h7v-5H3z" /> },
  { href: "/grades/", key: "nav.grades", short: "navShort.grades", icon: <path d="M4 5h16M4 12h16M4 19h10" /> },
  { href: "/targets/", key: "nav.targets", short: "navShort.targets", icon: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></> },
  { href: "/simulator/", key: "nav.simulator", short: "navShort.simulator", icon: <path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3M7 15h10" /> },
  { href: "/import/", key: "nav.import", short: "navShort.import", icon: <path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" /> },
  { href: "/settings/", key: "nav.settings", short: "navShort.settings", icon: <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /> },
];

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { t, locale, setLocale } = useI18n();
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <div className="flex min-h-dvh">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-line bg-surface px-3 py-5 md:flex">
        <Link href="/" className="mb-6 px-3">
          <span className="text-[15px] font-semibold tracking-tight">EpiGrades</span>
          <span className="block text-xs text-muted">{t("app.tagline")}</span>
        </Link>
        <nav aria-label="Navigation" className="flex flex-col gap-0.5">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active(n.href) ? "page" : undefined}
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-ink-2 transition-colors hover:bg-hover aria-[current=page]:bg-hover aria-[current=page]:font-medium aria-[current=page]:text-ink"
            >
              <Icon>{n.icon}</Icon>
              {t(n.key)}
            </Link>
          ))}
        </nav>
        <div className="mt-auto px-3">
          <LocaleSwitch locale={locale} setLocale={setLocale} label={t("settings.language")} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-line bg-surface px-4 py-3 md:hidden">
          <span className="text-[15px] font-semibold tracking-tight">EpiGrades</span>
          <LocaleSwitch locale={locale} setLocale={setLocale} label={t("settings.language")} />
        </header>
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-24 pt-6 md:px-8 md:pb-10 md:pt-10">{children}</main>
      </div>

      <nav aria-label="Navigation" className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {NAV.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active(n.href) ? "page" : undefined}
            aria-label={t(n.key)}
            className="flex min-w-0 flex-1 flex-col items-center gap-1 py-2.5 text-[10.5px] text-muted aria-[current=page]:text-accent"
          >
            <Icon>{n.icon}</Icon>
            <span className="truncate">{t(n.short)}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

function LocaleSwitch({ locale, setLocale, label }: { locale: string; setLocale: (l: "fr" | "en") => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-md border border-line p-0.5 text-xs">
      {(["fr", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={locale === l}
          onClick={() => setLocale(l)}
          className="rounded px-2 py-1 uppercase text-muted aria-pressed:bg-hover aria-pressed:font-medium aria-pressed:text-ink"
        >
          {l}
        </button>
      ))}
    </div>
  );
}
