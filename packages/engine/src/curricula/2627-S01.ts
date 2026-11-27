import type { SemesterSource } from "./source";

/**
 * Transcription of "Epure_Maquette_S01_2026.pdf" ("Maquette S01 IINF FISE PC/PA (version épure)"),
 * single page. Colours checked on the rendered page by pixel sampling of the
 * Coefficients / Note seuil cells AND visual review (2026-11-27).
 * Labels are kept exactly as printed (including "Mathémathiques").
 *
 * codePatterns: only codes OBSERVED in a real Auriga export are listed. The
 * association code ↔ ECUE is inferred from matching acronyms (e.g. "OBM" ↔
 * "Outils de base mathématiques"); see docs/dictionnaire-codes.md.
 */
export const S01_2627: SemesterSource = {
  promotion: "2627",
  semester: "S01",
  version: "2026-11-27.1",
  title: "Maquette S01 IINF FISE PC/PA (version épure)",
  document: { document: "Epure_Maquette_S01_2026.pdf", page: 1 },
  ues: [
    {
      id: "AG", label: "Agir S1", type: "RESSOURCE", ects: 2, scope: "common", codeToken: "AG",
      ecues: [
        { id: "AG.ACF", label: "Anglais Communication Formel", domain: "Sciences Humaines (SH)", subdomain: "Anglais communication formelle (ACF)", coefficient: 3, threshold: 1, scope: "common", codePatterns: ["AG_ACF"] },
        { id: "AG.DDRS", label: "DDRS : Atelier système Terre", domain: "Sciences Humaines (SH)", subdomain: "Développement durable et Responsabilité Sociétale (DDRS)", coefficient: 1, threshold: 1, scope: "common", codePatterns: [] },
        { id: "AG.IAG", label: "IA générative au sens large", domain: "Sciences de l'ingénieur (SI)", subdomain: "Nouvelles technologies et société (NTS)", coefficient: 1, threshold: 1, scope: "common", codePatterns: [] },
      ],
    },
    {
      id: "CN", label: "Concevoir S1", type: "RESSOURCE", ects: 12, scope: "common", codeToken: "CN",
      ecues: [
        { id: "CN.TAA", label: "Types Algébriques Abstraits", domain: "Algorithmique (ALGO)", subdomain: null, coefficient: 2, threshold: 1, scope: "common", codePatterns: ["CN_TAA"] },
        { id: "CN.OAC", label: "Outils d'analyse de circuits : Définitions, Lois et Théorèmes", domain: "Sciences de l'ingénieur (SI)", subdomain: "Électronique (ELEC)", coefficient: 1, threshold: 1, scope: "common", codePatterns: ["CN_OAC"] },
        { id: "CN.MECA", label: "Mécanique du point - Dynamique en référentiel galiléen, cinématique en coordonnées cartésiennes et cylindriques.", domain: "Sciences de l'ingénieur (SI)", subdomain: "Physique (PHYS)", coefficient: 1, threshold: 1, scope: "PC", codePatterns: ["CN_PC_MECA"] },
        { id: "CN.SEM", label: "Séminaire", domain: "Mathémathiques (MATH)", subdomain: null, coefficient: 1, threshold: 1, scope: "PA", codePatterns: ["CN_PA_SEM"] },
        { id: "CN.ASF", label: "Analyse : suites et fonctions", domain: "Mathémathiques (MATH)", subdomain: null, coefficient: 4, threshold: 1, scope: "PA", codePatterns: [] },
        { id: "CN.GPE", label: "Géométrie du plan et de l'espace", domain: "Mathémathiques (MATH)", subdomain: null, coefficient: 2, threshold: 1, scope: "PA", codePatterns: [] },
        { id: "CN.API", label: "Analyse : primitives et intégrales", domain: "Mathémathiques (MATH)", subdomain: null, coefficient: 2, threshold: 1, scope: "PA", codePatterns: [] },
        { id: "CN.OBM", label: "Outils de base mathématiques", domain: "Mathémathiques (MATH)", subdomain: null, coefficient: 3, threshold: 1, scope: "PC", codePatterns: ["CN_PC_OBM"] },
        { id: "CN.DP", label: "Dénombrement et probabilités", domain: "Mathémathiques (MATH)", subdomain: null, coefficient: 4, threshold: 1, scope: "PC", codePatterns: ["CN_PC_DP"] },
        { id: "CN.APIS", label: "Analyse : primitives, intégrales et suites", domain: "Mathémathiques (MATH)", subdomain: null, coefficient: 4, threshold: 1, scope: "PC", codePatterns: [] },
      ],
    },
    {
      id: "PI", label: "Piloter S1", type: "RESSOURCE", ects: 3, scope: "common", codeToken: "PI",
      ecues: [
        { id: "PI.ADP", label: "Étude de la grammaire, Conjugaison et écriture spontanée.", domain: "Sciences Humaines (SH)", subdomain: "Anglais documents et presse (ADP)", coefficient: 3, threshold: 1, scope: "common", codePatterns: ["PI_ADP"] },
        { id: "PI.MDT", label: "Méthodologie de Travail", domain: "Sciences Humaines (SH)", subdomain: "Méthodologie transversale (MT)", coefficient: 3, threshold: 1, scope: "common", codePatterns: ["PI_MDT"] },
        // Domain and sub-domain cells are empty on the original page.
        { id: "PI.GDG", label: "Méthodologie - Gestion du groupe", domain: null, subdomain: null, coefficient: 3, threshold: 1, scope: "common", codePatterns: ["PI_GDG"] },
        { id: "PI.ATEXE", label: "Méthodologie de la Communication Ecrite", domain: "Sciences Humaines (SH)", subdomain: "Atelier d'expression écrite (ATEXE)", coefficient: 3, threshold: 1, scope: "common", codePatterns: [] },
        { id: "PI.ATEXO", label: "Méthodologie de la Communication Orale", domain: "Sciences Humaines (SH)", subdomain: "Atelier d'expression orale (ATEXO)", coefficient: 3, threshold: 1, scope: "common", codePatterns: [] },
      ],
    },
    {
      id: "PR", label: "Produire S1", type: "RESSOURCE", ects: 11, scope: "common", codeToken: "PR",
      ecues: [
        { id: "PR.CAML", label: "Caml et récursivité", domain: "Algorithmique (ALGO)", subdomain: null, coefficient: 3, threshold: 1, scope: "common", codePatterns: ["PR_CAML"] },
        { id: "PR.LM", label: "Listes et Matrices", domain: "Algorithmique (ALGO)", subdomain: null, coefficient: 3, threshold: 1, scope: "common", codePatterns: [] },
        { id: "PR.PET", label: "Python et Environnement de Travail", domain: "Informatique pratique (IP)", subdomain: "Programmation (PROG)", coefficient: 2, threshold: 1, scope: "common", codePatterns: ["PR_PET"] },
        { id: "PR.CB", label: "C - Les bases", domain: "Informatique pratique (IP)", subdomain: "Programmation (PROG)", coefficient: 4, threshold: 1, scope: "common", codePatterns: [] },
        { id: "PR.NUM", label: "Numération", domain: "Sciences de l'ingénieur (SI)", subdomain: "Architecture des ordinateurs (ARCHI)", coefficient: 1, threshold: 1, scope: "common", codePatterns: ["PR_NUM"] },
        { id: "PR.BOOL", label: "Algèbre de Boole", domain: "Sciences de l'ingénieur (SI)", subdomain: "Architecture des ordinateurs (ARCHI)", coefficient: 2, threshold: 1, scope: "common", codePatterns: [] },
      ],
    },
    {
      id: "CDSF", label: "Cahier des spécifications", type: "SAÉ", ects: 2, scope: "common", codeToken: null,
      ecues: [
        { id: "CDSF.PIL", label: "Piloter novice - SAE CDSF", domain: "Sciences Humaines (SH)", subdomain: "Cahier des spécifications Fonctionnelles (CDSF)", coefficient: 1, threshold: null, scope: "common", codePatterns: [] },
        { id: "CDSF.CON", label: "Concevoir Néophyte - SAE CDSF", domain: "Sciences Humaines (SH)", subdomain: "Cahier des spécifications Fonctionnelles (CDSF)", coefficient: 1, threshold: null, scope: "common", codePatterns: [] },
      ],
    },
  ],
};
