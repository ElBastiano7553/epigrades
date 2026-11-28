# Tutoriel vidéo « Exporter ses notes depuis Auriga »

Vidéo de 20 s (1920×1080, 30 i/s, H.264 + AAC) intégrée à la page Import.

- `public/auriga-*.png` : vraies captures d'Auriga (28/11/2026), nom et notes floutés avant usage. Aucun export n'a été lancé pendant la capture.
- `public/eg-*.png` : captures d'EpiGrades avec l'export synthétique (`apps/web/e2e/fixtures`), aucune vraie note.
- `public/voice-*.wav` : voix off ElevenLabs (voix « Julien », eleven_multilingual_v2), une seule prise découpée aux pauses.
- `src/scenes.ts` : storyboard (temps, zoom, curseur, surbrillance). `src/Tutorial.tsx` : mise en scène Remotion.

Rendu :

```bash
npm install
npx remotion render src/index.ts Tutorial out/tutorial.mp4 --codec=h264 --crf=23 --audio-codec=aac --audio-bitrate=128k --x264-preset=slow --pixel-format=yuv420p
ffmpeg -i out/tutorial.mp4 -c:v copy -af "atrim=0:19.97,afade=t=out:st=19.6:d=0.37" -c:a aac -b:a 128k -movflags +faststart out/final.mp4
```

Puis copier `out/final.mp4` vers `apps/web/public/tutorial/auriga-export.mp4`. Les sous-titres (`.srt`, `.vtt`) sont dans `apps/web/public/tutorial/`.
Licence Remotion : gratuite pour un particulier ou une équipe de 3 personnes au plus.
