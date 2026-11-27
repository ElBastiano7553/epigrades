# Dictionnaire des codes Auriga

Le code complet (ex. `2627_I_INF_FISE_S01_CN_PC_DP_EXA_1`) est **l'identifiant stable** d'une évaluation. EpiGrades ne suppose pas une grammaire unique (`packages/engine/src/codes.ts`).

## Découpage observé
| Partie | Exemple | Lecture | Statut |
|---|---|---|---|
| Promotion | `2627` | 2026-2027 | H (cohérent avec les maquettes `MAQ_2627_…`) |
| Préfixe | `I_INF_FISE` | Ingénieur, informatique, FISE (titre des maquettes « IINF FISE ») | H |
| Semestre | `S01` | Semestre 1 | H fort |
| UE | `AG`, `CN`, `PI`, `PR` | Agir, Concevoir, Piloter, Produire | H (correspondance des initiales) |
| Parcours | `PC`, `PA` | Présent seulement pour les ECUE spécifiques à un parcours | E |
| ECUE | `DP`, `OBM`, `TAA`… | Voir tableau | H |
| Évaluation | `EXA_1`, `EXF`, `DMA`, `EXO`, `FAF` | Type d'examen (2ᵉ colonne du CSV), numéro facultatif | E |

## Correspondances S1 (observées dans un export réel)
| Motif | ECUE (maquette S1) | Parcours |
|---|---|---|
| `AG_ACF` | Anglais Communication Formel | commun |
| `CN_TAA` | Types Algébriques Abstraits | commun |
| `CN_OAC` | Outils d'analyse de circuits : Définitions, Lois et Théorèmes | commun |
| `CN_PC_MECA` | Mécanique du point… | PC |
| `CN_PC_OBM` | Outils de base mathématiques | PC |
| `CN_PC_DP` | Dénombrement et probabilités | PC |
| `CN_PA_SEM` | Séminaire | PA |
| `PI_ADP` | Étude de la grammaire, Conjugaison et écriture spontanée. (sous-domaine ADP) | commun |
| `PI_MDT` | Méthodologie de Travail | commun |
| `PI_GDG` | Méthodologie - Gestion du groupe | commun |
| `PR_CAML` | Caml et récursivité | commun |
| `PR_NUM` | Numération | commun |
| `PR_PET` | Python et Environnement de Travail | commun |

Toutes ces correspondances sont des **hypothèses fondées sur les acronymes** ; elles sont proposées automatiquement mais l'étudiant voit et peut changer chaque association avant de valider l'import.

ECUE S1 sans code observé : DDRS, IA générative, ATEXE, ATEXO, Listes et Matrices, C - Les bases, Algèbre de Boole, Analyse : primitives, intégrales et suites (PC), les 3 ECUE de maths PA hors Séminaire, CDSF. **S2 : aucun code connu** (pas encore d'export S2) : toutes les lignes S2 seront « À vérifier ».

## Ajouter un code
Ajouter le motif (jetons après `Sxx`) dans `codePatterns` de l'ECUE (`packages/engine/src/curricula/2627-S0x.ts`), incrémenter `version`, ajouter un test dans `packages/engine/test/plan.test.ts`.
