# Décisions — points de validation

## État au 13/12/2026

- **Point A : validé sous réserves** par Romain (V-A option B). Décisions retenues : D1 B · D2 B (IAG : oral + DM affichés, pondération inconnue) · D3 A · D4 C · D5 : OAC automatique, OBM confirmé par l'étudiant · D6 A (confirmation explicite) · D7 A · D8 I4 · D9 A · D10 A · D11 A · D12 A · D13 : les deux (note uniforme + fourchette 0/20–20/20, et simulation libre) · D14 A. Elles sont intégrées à `REFERENTIEL_ECUE.md` (section 0), `MATRICE_EVALUATIONS.md` et `CONCEPTION_TECHNIQUE.md`.
- **Point B : conception validée avec corrections** (13/12/2026) : B1 B (garantie au niveau ECUE seulement) · B2 A · B3 A · B4 B (saisie dans les détails) · B5 C (suppression immédiate) · B6 A. Intégré dans `CONCEPTION_TECHNIQUE.md` v2.
- **Tranché le 13/12/2026** : Q1–Q4 acceptées et implémentation locale autorisée (`CONCEPTION_TECHNIQUE.md` §13, `RAPPORT_IMPLEMENTATION.md`). Push, PR, merge et déploiement restent non autorisés.

---

Texte d'origine du point A, conservé pour la traçabilité :

## Point A

Phase A, 2026-12-13. Chaque décision a une recommandation. Tant qu'elle n'est pas prise, rien n'est implémenté sur le point concerné.

## Validation globale demandée

**V-A. Valider le référentiel S1 PC** tel qu'il figure dans `REFERENTIEL_ECUE.md` et `MATRICE_EVALUATIONS.md` (22 ECUE, 46 évaluations, pondérations des fiches, codes officiels). Les décisions ci-dessous précisent les points litigieux.

## Décisions de contenu académique

| # | Sujet | Options | Recommandation |
|---|---|---|---|
| D1 | **S2 PC sans aucune fiche ECUE** | (a) Fournir les fiches S2 et je les traite comme S1 ; (b) continuer S1 seul, S2 garde la structure de la maquette sans évaluations | (b) maintenant, (a) dès que les fiches existent. Rien d'autre n'est possible sans source |
| D2 | **« IA générative au sens large » (AG.IAG) sans fiche** | (a) Fournir la fiche ; (b) ECUE affichée sans évaluations, « pondérations inconnues » | (b) en attendant (a). Conséquence : l'UE Agir ne peut jamais afficher « 10/20 déjà assuré » ni une note nécessaire au niveau UE |
| D3 | **MECA : Auriga 40, fiche 45 %** | (a) Fiche fait foi : `MECA_EXA_2` reste importée mais « à vérifier », MECA marquée « pondérations contradictoires », aucun calcul d'objectif ; (b) Auriga fait foi ; (c) l'étudiant rattache lui-même avec un avertissement | (a), et demander au référent (J. Brunet / E. Ha Kavousanaki) laquelle est juste. Sa note reste visible mais n'entre dans aucun calcul « fiable » |
| D4 | **CDSF : une fiche pour deux ECUE** (Piloter novice, Concevoir Néophyte, coef 1 chacune dans la maquette) | (a) La même évaluation PRJ 100 % alimente les deux ECUE ; (b) rattacher à une seule ; (c) laisser la SAÉ sans évaluation officielle | (c) tant que l'export Auriga ne montre pas comment la SAÉ est notée ; la fiche est affichée en information |
| D5 | **Évaluations jumelles** (OAC : 2 × EXA 45 % identiques ; OBM : 2 × EXA 20 %, QCM et Contrôle de cours) | (a) Rattachement automatique par ordre, marqué « ordre supposé » ; (b) confirmation par l'étudiant (un clic) avant rattachement | OAC : (a), car les deux évaluations sont strictement identiques (même intitulé, description, pondération) : aucune information ne peut être fausse. OBM : (b), car les intitulés diffèrent. Dans les deux cas la moyenne est la même quel que soit l'ordre |
| D6 | **NUM : `EXA_1` (10) ↔ DMA 10 % de la fiche** | (a) Proposé, confirmé par l'étudiant ; (b) jamais rattaché | (a) |
| D7 | **Rattrapages à 0 %** (C, PET) | (a) Affichés avec « pondération 0 %, règle de remplacement non documentée », exclus des moyennes et des notes nécessaires ; (b) masqués | (a) |
| D8 | **Note seuil** (voir `ANALYSE_NOTE_SEUIL.md`) | I4 : affichage seulement ; I1 : plancher de moyenne d'ECUE (nécessite une source) | I4 maintenant ; I1 seulement avec le règlement des études ou une réponse écrite de la scolarité |
| D9 | **Notes non numériques** (VA, NV, ABI…) | Garder le comportement actuel : valeur brute affichée, « en attente », jamais 0, aucune note nécessaire calculée dessus | Garder. Aucune règle officielle n'est disponible |
| D10 | **Intitulés** | Ordre d'affichage : intitulé personnalisé de l'étudiant > intitulé officiel de la fiche (si correspondance confirmée) > lecture actuelle de `labels.ts` | Comme indiqué. L'intitulé personnalisé n'est jamais écrasé |

## Décisions de produit (à confirmer avant la conception)

| # | Sujet | Recommandation |
|---|---|---|
| D11 | **Parcours** : retirer le choix PC/PA de l'interface | PC imposé partout. Une valeur « PA » déjà enregistrée dans `meta` n'est ni effacée ni utilisée. Les lignes PA d'un export sont listées à l'import comme « hors périmètre (parcours PA) », jamais rattachées |
| D12 | **Objectif de moyenne** : la fonction d'objectif personnalisé existe dans le stockage (`goals`) mais n'est exposée nulle part | Un seul objectif, 10/20, plus la note seuil si D8 = I1. Pas de nouvel écran de réglage |
| D13 | **Plusieurs évaluations restantes** : hypothèse sur les autres pour calculer la note nécessaire sur l'évaluation choisie | Dans la fenêtre de détails : note nécessaire « si tu as la même note aux N autres évaluations restantes », plus la fourchette « entre X (20 ailleurs) et Y (0 ailleurs) ». Si toutes les autres sont notées ou simulées : valeur unique, sans hypothèse. À détailler en phase B |
| D14 | **ECUE renormalisée** : la moyenne actuelle d'une ECUE incomplète est calculée sur les seules évaluations notées | La garder comme « moyenne provisoire » (libellé explicite), mais ne plus jamais en déduire « 10/20 déjà assuré » ; ce dernier n'utilise que M_min avec les pondérations officielles complètes |

## Note seuil — déclaration de Romain (13/12/2026)

> Si la note se situe en dessous de la note seuil, la matière n'est pas validée et il faut forcément passer en rattrapage.

Source : déclaration du propriétaire (pas de document écrit). Elle remplace le « effet non documenté » de D8.

**Précision de Romain (14/12/2026) : option A**, c'est la moyenne finale de l'ECUE qui est comparée au seuil, jamais une évaluation seule.

**Implémenté (14/12/2026)** : champ `threshold` de `computeEcue`, sur les notes réelles seulement (comme la garantie 10/20) :
- « déjà atteinte » si la moyenne minimale (évaluations restantes à 0) atteint le seuil ;
- « sous la note seuil » si toutes les évaluations sont notées et la moyenne est sous le seuil : matière non validée, rattrapage obligatoire ;
- « plus atteignable » si même 20/20 partout ailleurs ne suffit pas ;
- « pas encore assurée » sinon ;
- les simulations ne changent jamais ce statut ; elles ajoutent seulement un avertissement si la moyenne simulée complète reste sous le seuil.

Pas de statut pour une ECUE bloquée (MECA, IAG, CDSF, valeur non numérique) : on affiche « non vérifiable ». **Non décidé** : l'effet d'une ECUE sous le seuil sur la validation de l'UE ; le résultat d'UE n'est pas modifié.
