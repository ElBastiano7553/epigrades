/** Storyboard. Coordinates are pixels of the 1920×861 screenshots. Times in seconds. */
export interface Point { t: number; x: number; y: number; click?: boolean }
export interface Scene {
  from: number;
  to: number;
  image: string;
  step?: number;
  label?: string;
  zoom?: number;
  zoomFrom?: number;
  focus?: [number, number];
  cursor?: Point[];
  highlight?: { x: number; y: number; w: number; h: number; at: number };
}

export const SCENES: Scene[] = [
  {
    from: 0, to: 5, image: "auriga-1-welcome.png", step: 1, label: "Auriga › Mes notes (éval)",
    zoom: 1.12, focus: [95, 584],
    cursor: [{ t: 0.4, x: 900, y: 520 }, { t: 2.4, x: 92, y: 586 }, { t: 3.1, x: 92, y: 586, click: true }],
    highlight: { x: 24, y: 566, w: 170, h: 36, at: 2.2 },
  },
  {
    from: 5, to: 7.6, image: "auriga-2-notes.png", step: 2, label: "Exporter, en haut à droite",
    zoom: 1.1, focus: [1838, 150],
    cursor: [{ t: 0, x: 900, y: 420 }, { t: 1.2, x: 1836, y: 152 }, { t: 1.6, x: 1836, y: 152, click: true }],
    highlight: { x: 1815, y: 130, w: 73, h: 40, at: 0.8 },
  },
  {
    from: 7.6, to: 12, image: "auriga-3-export.png", step: 3, label: "Valider",
    zoom: 1.16, focus: [880, 560],
    cursor: [{ t: 0, x: 1836, y: 152 }, { t: 1.3, x: 822, y: 591 }, { t: 1.7, x: 822, y: 591, click: true }],
    highlight: { x: 765, y: 570, w: 122, h: 40, at: 0.9 },
  },
  {
    from: 12, to: 15, image: "eg-import.png", step: 4, label: "Importe le fichier dans EpiGrades",
    zoomFrom: 1.24, zoom: 1.32, focus: [1080, 470],
    cursor: [{ t: 0, x: 1400, y: 760 }, { t: 1.1, x: 1078, y: 533 }, { t: 1.5, x: 1078, y: 533, click: true }],
    highlight: { x: 997, y: 513, w: 166, h: 36, at: 0.7 },
  },
  { from: 15, to: 17, image: "eg-preview.png", step: 4, label: "Importe le fichier dans EpiGrades", zoomFrom: 1.24, zoom: 1.3, focus: [1080, 260] },
  { from: 17, to: 20, image: "eg-dashboard.png", label: "Tes moyennes par UE sont prêtes", zoomFrom: 1.24, zoom: 1.32, focus: [1080, 300] },
];

/** Narration clips (split from one ElevenLabs take at its natural pauses). */
export const NARRATION: { at: number; file: string; text: string }[] = [
  { at: 0.3, file: "voice-1.wav", text: "Pour récupérer tes notes, ouvre Auriga et va dans Mes notes, puis Mes notes éval." },
  { at: 5.2, file: "voice-2.wav", text: "Clique sur Exporter, en haut à droite, puis sur Valider." },
  { at: 12.2, file: "voice-3.wav", text: "Tu peux maintenant importer ton fichier dans EpiGrades !" },
];
