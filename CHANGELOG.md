# Changelog

## [Unreleased]

### 2026-11-27 — Phases 1 et 3 : maquettes et import Auriga réel
- Maquettes S1 et S2 transcrites (`packages/engine/src/curricula/`), 4 configurations distinctes S1/S2 × PC/PA générées depuis une source par semestre, avec provenance, version, notes seuils brutes. Vérification par double transcription indépendante.
- Registre des règles dans le code (`rules.ts`) : seule une règle de calcul est confirmée (note vide = non disponible).
- Moteur : `detectSemester`, `planImport` (rapprochement code → ECUE, autre parcours, codes inconnus, autre semestre, doublons, diff de réimport).
- Web : page Import (prévisualisation, corrections d'association, conflits, réimport) ; tableau de bord par semestre et parcours avec moyennes d'UE et d'ECUE ; moyenne du semestre volontairement non calculée, estimation ECTS sur demande ; saisie manuelle rattachable à une ECUE.
- Stockage : schéma IndexedDB v2 (`semester`, `mapping`) avec migration ; sauvegardes JSON v1 toujours acceptées ; export en v2.
- Tests : 72 moteur + 21 web = 93, smoke navigateur ordinateur + iPhone incluant import et réimport.

### 2026-11-27 — Phase 4 (début)
- `apps/web` : Next.js 16 en export statique, thème clair, navigation ordinateur (barre latérale) et mobile (barre du bas).
- Stockage IndexedDB (Dexie) : évaluations, journal des modifications en ajout seul, export/restauration JSON validés par Zod, effacement total, détection du stockage indisponible.
- FR/EN : dictionnaire typé, formats de nombres par langue, préférence mémorisée, `lang` mis à jour.
- Pages : tableau de bord (moyennes par matière, avertissement « maquettes non intégrées »), Mes notes (saisie, modification, suppression, validation), Paramètres.
- Tests : 13 Vitest (stockage, i18n) + smoke test Playwright ordinateur/iPhone (saisie, moyenne, langue, export, effacement, aucune requête externe).

### 2026-11-27 — Phase 0
- Audit initial (environnement, skills, architecture, modèle de données).
- `@epigrades/engine` : moyennes pondérées, moyennes matière/UE/semestre avec provenance des règles, calcul inverse exact (matière, UE, semestre, prochaine évaluation), scénarios isolés, tokenizer de codes Auriga, parseur CSV Auriga, diff de réimport. 41 tests.
