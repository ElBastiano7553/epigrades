"use client";

import { useI18n } from "@/i18n/I18nProvider";

/**
 * Auriga export tutorial (20 s). Static file served next to the app: nothing is
 * loaded before the student presses play (preload="none"), no autoplay,
 * captions in a <track> (WebVTT) and a downloadable SRT.
 */
export const TUTORIAL = {
  mp4: "/tutorial/auriga-export.mp4",
  poster: "/tutorial/auriga-export-poster.jpg",
  vtt: "/tutorial/auriga-export.fr.vtt",
  srt: "/tutorial/auriga-export.fr.srt",
};

export function TutorialVideo() {
  const { t } = useI18n();
  return (
    <figure className="m-0">
      <video
        controls
        preload="none"
        playsInline
        poster={TUTORIAL.poster}
        aria-label={t("import.video.title")}
        className="aspect-video w-full rounded-lg bg-black object-contain"
        width={1920}
        height={1080}
      >
        <source src={TUTORIAL.mp4} type="video/mp4" />
        <track kind="captions" src={TUTORIAL.vtt} srcLang="fr" label="Français" default />
        <p className="p-4 text-sm text-white">{t("import.video.fallback")}</p>
      </video>
      <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-muted">
        <span>{t("import.video.caption")}</span>
        <a href={TUTORIAL.srt} download className="inline-flex min-h-11 items-center underline decoration-faint underline-offset-2 hover:text-ink md:min-h-0">{t("import.video.srt")}</a>
      </figcaption>
    </figure>
  );
}
