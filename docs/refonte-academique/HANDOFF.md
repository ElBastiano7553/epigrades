# Handoff — EPIGRADES-ACADEMIC-REFORM-01

Mis à jour le 2026-12-13.

## Où en est la mission

| Phase | État |
|---|---|
| A — Audit documentaire et technique | **Terminée** |
| Point A — validation du référentiel et de la note seuil | **Validé sous réserves** le 13/12/2026 (`DECISIONS_EN_ATTENTE.md`) |
| B — Conception technique | **Rédigée** (`CONCEPTION_TECHNIQUE.md`), en attente du point B (questions B1–B6) |
| C — Implémentation | Interdite avant les points A et B |
| D — Validation | — |

## Emplacements

- Copie de travail : `D:\developpement\projets\epigrades`, branche locale `refonte-academique` (depuis `origin/main` `4e56723`). Rien n'est poussé, rien n'est déployé.
- Livrables : `docs/refonte-academique/` (`AUDIT_INITIAL.md`, `REFERENTIEL_ECUE.md`, `referentiel-S01-PC.json`, `MATRICE_EVALUATIONS.md`, `ANALYSE_NOTE_SEUIL.md`, `DECISIONS_EN_ATTENTE.md`, ce fichier).
- Fiches ECUE (source, lecture seule) : `D:\Desktop\prochaines tâches pour claude\tâches epigrades\documentations par ECUE\`.
- Export Auriga réel : `D:\Downloads\export.csv` (privé : jamais copié, jamais commité ; seuls codes, coefficients et présence d'une note ont été utilisés).

## Pour reprendre

1. Attendre la validation explicite du point B (B1–B6) avant tout code.
2. Phase C dans l'ordre : référentiel moteur, rattachement, calculs, stockage v3 + sauvegarde v3, Mes notes, tableau de bord, import, puis phase D.
3. Lancer les tests hors d'un chemin contenant un espace tant que `apps/web/vitest.config.mts` n'est pas corrigé (voir `AUDIT_INITIAL.md` §4).
4. Extraction reproductible : `outils/extract_ecue.py <dossier des fiches> <sortie>` (pdfplumber, colonne « Évaluations » lue par coordonnées) puis `outils/generate_referentiel.py <sortie>/parsed.json <dossier>` produit `referentiel-S01-PC.json` et les tables.
