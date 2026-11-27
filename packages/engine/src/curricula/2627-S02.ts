import type { SemesterSource } from "./source";

/**
 * Transcription of "Epure_Maquette_S02_2027-1(1).pdf" ("Maquette S02 IINF FISE PC/PA"),
 * single page. Colours checked by pixel sampling + visual review (2026-11-27).
 * No S02 Auriga export has been seen yet: no code pattern is known, every
 * S02 assessment will be associated manually by the student until then.
 */
const MECA =
  "Mécanique du point - Dynamique en référentiel galiléen, cinématique en coordonnées cartésiennes et cylindriques.";

export const S02_2627: SemesterSource = {
  promotion: "2627",
  semester: "S02",
  version: "2026-11-27.1",
  title: "Maquette S02 IINF FISE PC/PA",
  document: { document: "Epure_Maquette_S02_2027-1(1).pdf", page: 1 },
  ues: [
    {
      id: "AG", label: "Agir S2", type: "RESSOURCE", ects: 5, scope: "common", codeToken: null,
      ecues: [
        { id: "AG.CEO", label: "Compréhension et Expression Orale", domain: "Sciences Humaines (SH)", subdomain: "Anglais communication formelle (ACF)", coefficient: 3, threshold: 5, scope: "common", codePatterns: [] },
        { id: "AG.RSE", label: "Rédaction, synthèse et explication orale de graphique", domain: "Sciences Humaines (SH)", subdomain: "Anglais documents et presse (ADP)", coefficient: 3, threshold: 5, scope: "common", codePatterns: [] },
        { id: "AG.ANAC", label: "Activités Non Académiques", domain: "Sciences Humaines (SH)", subdomain: "ANAC", coefficient: 1, threshold: 8, scope: "common", codePatterns: [] },
        { id: "AG.DDRS", label: "DDRS : atelier création d'entreprise à mission", domain: "Sciences Humaines (SH)", subdomain: "Développement durable et Responsabilité Sociétale (DDRS)", coefficient: 1, threshold: 5, scope: "common", codePatterns: [] },
        { id: "AG.COM", label: "Communication professionnelle", domain: "Sciences Humaines (SH)", subdomain: "Communication", coefficient: 3, threshold: 5, scope: "common", codePatterns: [] },
        { id: "AG.ASS", label: "Assertivité", domain: "Sciences Humaines (SH)", subdomain: "Assertivité", coefficient: 1, threshold: 5, scope: "common", codePatterns: [] },
        { id: "AG.CN", label: "Culture du Numérique", domain: "Sciences Humaines (SH)", subdomain: "Culture du Numérique", coefficient: 2, threshold: 5, scope: "common", codePatterns: [] },
      ],
    },
    {
      id: "CN", label: "Concevoir S2", type: "RESSOURCE", ects: 10, scope: "common", codeToken: null,
      ecues: [
        { id: "CN.MECA", label: MECA, domain: "Sciences de l'ingénieur (SI)", subdomain: "Physique (PHYS)", coefficient: 2, threshold: 5, scope: "PA", codePatterns: [] },
        { id: "CN.THERMO", label: "Thermodynamique - Equations d'état, bilans énergétiques.", domain: "Sciences de l'ingénieur (SI)", subdomain: "Physique (PHYS)", coefficient: 1, threshold: 5, scope: "PC", codePatterns: [] },
        { id: "CN.EM", label: "Electromagnétisme", domain: "Sciences de l'ingénieur (SI)", subdomain: "Physique (PHYS)", coefficient: 1, threshold: 5, scope: "PC", codePatterns: [] },
        { id: "CN.FILT", label: "Études des filtres", domain: "Sciences de l'ingénieur (SI)", subdomain: "Électronique (ELEC)", coefficient: 1, threshold: 5, scope: "common", codePatterns: [] },
        { id: "CN.RT", label: "Études des régimes transitoires", domain: "Sciences de l'ingénieur (SI)", subdomain: "Électronique (ELEC)", coefficient: 1, threshold: 5, scope: "common", codePatterns: [] },
        { id: "CN.EFDP", label: "Ensembles, fonctions, dénombrement et probabilités", domain: "Mathémathiques (MATH)", subdomain: null, coefficient: 6, threshold: 7, scope: "PA", codePatterns: [] },
        { id: "CN.APIS", label: "Analyse : primitives, intégrales et suites", domain: "Mathémathiques (MATH)", subdomain: null, coefficient: 6, threshold: 7, scope: "PA", codePatterns: [] },
        { id: "CN.AED", label: "Analyse (équations différentielles, étude locale de fonctions)", domain: "Mathémathiques (MATH)", subdomain: null, coefficient: 4, threshold: 7, scope: "PC", codePatterns: [] },
        { id: "CN.ALG", label: "Algèbre linéaire", domain: "Mathémathiques (MATH)", subdomain: null, coefficient: 6, threshold: 7, scope: "PC", codePatterns: [] },
      ],
    },
    {
      id: "PR", label: "Produire S2", type: "RESSOURCE", ects: 10, scope: "common", codeToken: null,
      ecues: [
        { id: "PR.ABG", label: "Arbres Binaires et Généraux", domain: "Algorithmique (ALGO)", subdomain: null, coefficient: 2, threshold: 8, scope: "common", codePatterns: [] },
        { id: "PR.AR", label: "Arbres de Recherche", domain: "Algorithmique (ALGO)", subdomain: null, coefficient: 2, threshold: 7, scope: "common", codePatterns: [] },
        { id: "PR.CGM", label: "C - Gestion Mémoire", domain: "Informatique pratique (IP)", subdomain: "Programmation (PROG)", coefficient: 2, threshold: 5, scope: "common", codePatterns: [] },
        { id: "PR.CTD", label: "C – Traitement des données", domain: "Informatique pratique (IP)", subdomain: "Programmation (PROG)", coefficient: 2, threshold: 5, scope: "common", codePatterns: [] },
        { id: "PR.LS", label: "Logique Séquentielle", domain: "Sciences de l'ingénieur (SI)", subdomain: "Architecture des ordinateurs (ARCHI)", coefficient: 1, threshold: 5, scope: "common", codePatterns: [] },
        { id: "PR.MEM", label: "Mémoires", domain: "Sciences de l'ingénieur (SI)", subdomain: "Architecture des ordinateurs (ARCHI)", coefficient: 1, threshold: 5, scope: "common", codePatterns: [] },
      ],
    },
    {
      // The UE cell itself is green: this "Jeu 3D" UE (2 ECTS) exists only for PC.
      id: "J3D_PC", label: "Jeu 3D", type: "SAÉ", ects: 2, scope: "PC", codeToken: null,
      ecues: [
        { id: "J3D_PC.PIL", label: "Piloter Novice - SAE PC Jeu3D", domain: "Informatique pratique (IP)", subdomain: "Projet (PROJ)", coefficient: 1, threshold: null, scope: "PC", codePatterns: [] },
        { id: "J3D_PC.PRO", label: "Produire Néophyte - SAE PC Jeu3D", domain: "Informatique pratique (IP)", subdomain: "Projet (PROJ)", coefficient: 1, threshold: null, scope: "PC", codePatterns: [] },
      ],
    },
    {
      // Pink UE cell: this "Jeu 3D" UE (4 ECTS) exists only for PA.
      id: "J3D_PA", label: "Jeu 3D", type: "SAÉ", ects: 4, scope: "PA", codeToken: null,
      ecues: [
        { id: "J3D_PA.PIL", label: "Piloter Novice - SAE PA Jeu3D", domain: "Informatique pratique (IP)", subdomain: "Projet (PROJ)", coefficient: 1, threshold: null, scope: "PA", codePatterns: [] },
        { id: "J3D_PA.PRO", label: "Produire Néophyte - SAE PA Jeu3D", domain: "Informatique pratique (IP)", subdomain: "Projet (PROJ)", coefficient: 1, threshold: null, scope: "PA", codePatterns: [] },
      ],
    },
    {
      id: "PPEX1", label: "PPEX 1", type: "SAÉ", ects: 1, scope: "common", codeToken: null,
      ecues: [
        { id: "PPEX1.MM", label: "Produire Néophyte - SAE MiniMake", domain: "Informatique pratique (IP)", subdomain: "MiniMake (PROJ)", coefficient: 1, threshold: null, scope: "common", codePatterns: [] },
      ],
    },
    {
      id: "PFA", label: "PFA", type: "SAÉ", ects: 1, scope: "PC", codeToken: null,
      ecues: [
        { id: "PFA.CON", label: "Concevoir Néophyte - SAE Probabilité, Finance et Assurance", domain: "Mathémathiques (MATH)", subdomain: null, coefficient: 1, threshold: null, scope: "PC", codePatterns: [] },
        { id: "PFA.PRO", label: "Produire Néophyte - SAE Probabilité, Finance et Assurance", domain: "Mathémathiques (MATH)", subdomain: null, coefficient: 1, threshold: null, scope: "PC", codePatterns: [] },
      ],
    },
    {
      id: "MARS", label: "Objectif Mars", type: "SAÉ", ects: 1, scope: "PC", codeToken: null,
      ecues: [
        { id: "MARS.CON", label: "Concevoir Néophyte - SAE Objectif Mars", domain: "Sciences de l'ingénieur (SI)", subdomain: "Projet (PROJ)", coefficient: 1, threshold: null, scope: "PC", codePatterns: [] },
        { id: "MARS.AGI", label: "Agir Néophyte - SAE Objectif Mars", domain: "Sciences de l'ingénieur (SI)", subdomain: "Projet (PROJ)", coefficient: 1, threshold: null, scope: "PC", codePatterns: [] },
      ],
    },
  ],
};
