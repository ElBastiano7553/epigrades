# Import Auriga

## Format réel (export.csv, 2026-11-27)
- UTF-8 avec BOM, fins de ligne CRLF, séparateur `;`, tous les champs entre guillemets.
- Ligne 1 : `Attention : ne pas modifier ou supprimer les 3 premières lignes de ce fichier`
- Ligne 2 : en-tête `Épreuve;Type d'examen;Note;Coef`
- Ligne 3 : types techniques `code;code;calculatedField;obligationRelationParentCoefficient`
- Puis une évaluation par ligne. Notes décimales avec un point et jusqu'à 13 décimales ; note vide = non disponible.

Le fichier n'est jamais modifié ; les 3 premières lignes sont conservées dans le résultat du parseur (`preamble`, `header`, `typeRow`).

## Parcours dans l'application (page Import)
1. Sélection du fichier (2 Mo max), lu localement ; seule son empreinte SHA-256 est enregistrée.
2. Analyse (`parseAurigaCsv`) puis détection de la promo et du semestre à partir des codes (`detectSemester`).
3. Choix du parcours PC/PA (mémorisé par semestre), avec le nombre de codes PC/PA trouvés.
4. Plan (`planImport`) : chaque ligne est « Reconnue », « Autre parcours », « À vérifier » ou « Autre semestre », avec une ECUE proposée.
5. Prévisualisation : résumé (nouvelles, notes disponibles, modifiées, conflits, inchangées, absentes du fichier, doublons) et une liste où chaque association peut être changée.
6. Validation (`applyImport`, une transaction) puis recalcul immédiat du tableau de bord.

## Garanties
- Aucune donnée n'est supprimée : une évaluation absente du nouvel export est conservée et listée.
- Une note saisie ou corrigée à la main n'est jamais remplacée sans case cochée (décochée par défaut).
- Les changements de note sont journalisés avec l'identifiant de l'import (historique réel).
- Un réimport identique ne crée ni doublon ni événement.
- Les associations choisies par l'étudiant sont conservées aux imports suivants.
- Les lignes de l'autre parcours sont enregistrées sans rattachement et ne comptent dans aucune moyenne.
- Vérifié dans Chromium (ordinateur et iPhone émulé) : aucune requête vers un autre hôte que le site.
