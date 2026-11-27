# Changelog

## [Unreleased]

### 2026-11-27 — Phase 4 (début)
- `apps/web` : Next.js 16 en export statique, thème clair, navigation ordinateur (barre latérale) et mobile (barre du bas).
- Stockage IndexedDB (Dexie) : évaluations, journal des modifications en ajout seul, export/restauration JSON validés par Zod, effacement total, détection du stockage indisponible.
- FR/EN : dictionnaire typé, formats de nombres par langue, préférence mémorisée, `lang` mis à jour.
- Pages : tableau de bord (moyennes par matière, avertissement « maquettes non intégrées »), Mes notes (saisie, modification, suppression, validation), Paramètres.
- Tests : 13 Vitest (stockage, i18n) + smoke test Playwright ordinateur/iPhone (saisie, moyenne, langue, export, effacement, aucune requête externe).

### 2026-11-27 — Phase 0
- Audit initial (environnement, skills, architecture, modèle de données).
- `@epigrades/engine` : moyennes pondérées, moyennes matière/UE/semestre avec provenance des règles, calcul inverse exact (matière, UE, semestre, prochaine évaluation), scénarios isolés, tokenizer de codes Auriga, parseur CSV Auriga, diff de réimport. 41 tests.
