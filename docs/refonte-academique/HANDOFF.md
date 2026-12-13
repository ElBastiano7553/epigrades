# Handoff — EPIGRADES-ACADEMIC-REFORM-01

Mis à jour le 2026-12-13.

## Où en est la mission

| Phase | État |
|---|---|
| A — Audit documentaire et technique | **Terminée**, en attente du point de validation A |
| Point A — validation du référentiel et de la note seuil | **En attente de Romain** (`DECISIONS_EN_ATTENTE.md`) |
| B — Conception technique | Non commencée (`CONCEPTION_TECHNIQUE.md` à produire après le point A) |
| C — Implémentation | Interdite avant les points A et B |
| D — Validation | — |

## Emplacements

- Copie de travail : `D:\developpement\projets\epigrades`, branche locale `refonte-academique` (depuis `origin/main` `4e56723`). Rien n'est poussé, rien n'est déployé.
- Livrables : `docs/refonte-academique/` (`AUDIT_INITIAL.md`, `REFERENTIEL_ECUE.md`, `referentiel-S01-PC.json`, `MATRICE_EVALUATIONS.md`, `ANALYSE_NOTE_SEUIL.md`, `DECISIONS_EN_ATTENTE.md`, ce fichier).
- Fiches ECUE (source, lecture seule) : `D:\Desktop\prochaines tâches pour claude\tâches epigrades\documentations par ECUE\`.
- Export Auriga réel : `D:\Downloads\export.csv` (privé : jamais copié, jamais commité ; seuls codes, coefficients et présence d'une note ont été utilisés).

## Pour reprendre

1. Lire les réponses de Romain aux décisions D1–D14 et à V-A.
2. Produire `CONCEPTION_TECHNIQUE.md` (phase B) puis attendre le point B.
3. Lancer les tests hors d'un chemin contenant un espace tant que `apps/web/vitest.config.mts` n'est pas corrigé (voir `AUDIT_INITIAL.md` §4).
4. Extraction reproductible : `outils/extract_ecue.py <dossier des fiches> <sortie>` (pdfplumber, colonne « Évaluations » lue par coordonnées) puis `outils/generate_referentiel.py <sortie>/parsed.json <dossier>` produit `referentiel-S01-PC.json` et les tables.
