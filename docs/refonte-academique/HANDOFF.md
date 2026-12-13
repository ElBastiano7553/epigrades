# Handoff — EPIGRADES-ACADEMIC-REFORM-01

Mis à jour le 2026-12-13.

## Où en est la mission

| Phase | État |
|---|---|
| A — Audit documentaire et technique | **Terminée** |
| Point A — validation du référentiel et de la note seuil | **Validé sous réserves** le 13/12/2026 (`DECISIONS_EN_ATTENTE.md`) |
| B — Conception technique | **v2** ; B1–B6 et Q1–Q4 tranchés |
| C — Implémentation | **Faite localement** le 13/12/2026 (S1 PC), commits locaux sur `refonte-academique`, rien de poussé — voir `RAPPORT_IMPLEMENTATION.md` |
| D — Validation | Tests automatiques et contrôle dans le navigateur faits ; relecture par Romain attendue ; push, PR, merge et déploiement **non autorisés** |

## Emplacements

- Copie de travail : `D:\developpement\projets\epigrades`, branche locale `refonte-academique` (depuis `origin/main` `4e56723`). Rien n'est poussé, rien n'est déployé.
- Livrables : `docs/refonte-academique/` (`AUDIT_INITIAL.md`, `REFERENTIEL_ECUE.md`, `referentiel-S01-PC.json`, `MATRICE_EVALUATIONS.md`, `ANALYSE_NOTE_SEUIL.md`, `DECISIONS_EN_ATTENTE.md`, ce fichier).
- Fiches ECUE (source, lecture seule) : `D:\Desktop\prochaines tâches pour claude\tâches epigrades\documentations par ECUE\`.
- Export Auriga réel : `D:\Downloads\export.csv` (privé : jamais copié, jamais commité ; seuls codes, coefficients et présence d'une note ont été utilisés).

## Pour reprendre

1. Lire `RAPPORT_IMPLEMENTATION.md` (sections 10 et 11 : ce qui n'est pas vérifié et les limites).
2. Commandes : `corepack pnpm install --frozen-lockfile`, puis `corepack pnpm -r test`, `corepack pnpm -r typecheck`, `corepack pnpm --filter @epigrades/web lint`, `corepack pnpm --filter @epigrades/web build`. Pas de pnpm global sur cette machine.
3. `apps/web/e2e/smoke.mjs` décrit encore l'ancienne interface (« À viser », choix de parcours, sauvegarde v2) : à réécrire avant de le relancer.
4. Prochaine étape, seulement sur autorisation explicite de Romain : push de `refonte-academique`, PR, puis déploiement.
5. Extraction reproductible : `outils/extract_ecue.py <dossier des fiches> <sortie>` (pdfplumber, colonne « Évaluations » lue par coordonnées) puis `outils/generate_referentiel.py <sortie>/parsed.json <dossier>` produit `referentiel-S01-PC.json` et les tables. Le module `packages/engine/src/curricula/2627-S01-PC-evaluations.ts` en est la copie TypeScript ; un test vérifie l'égalité.
