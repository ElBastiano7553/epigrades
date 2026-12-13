# Référentiel académique ECUE — S1 PC et S2 PC (2026-2027)

Mission EPIGRADES-ACADEMIC-REFORM-01, phase A. Version du référentiel : **2026-12-13.2**, statut **validé comme base de travail, sous réserves** (point A, Romain, 13/12/2026). Validé ne veut pas dire certifié : les réserves de la section 0 restent explicitement marquées et ne sont jamais présentées comme des règles académiques. Rien de ce document n'est encore utilisé par l'application.

Données structurées équivalentes : [`referentiel-S01-PC.json`](referentiel-S01-PC.json) (généré depuis les fiches, mêmes valeurs que ci-dessous).

## 0. Statut après le point de validation A (13/12/2026)

Romain a validé ce référentiel S1 PC comme base de travail (option B), avec les décisions suivantes :

| Élément | Statut retenu | Effet sur les calculs |
|---|---|---|
| 19 ECUE RESSOURCE documentées (hors MECA) | **Documenté** : pondérations de la fiche, somme 100 % | Calculs autorisés |
| CN.MECA | **Contradictoire** : fiche 45/10/45 (référence provisoire) contre `MECA_EXA_2` = 40 dans Auriga. Confirmation pédagogique nécessaire | `MECA_EXA_2` visible, « À vérifier » ; aucune moyenne fiable, aucune note nécessaire |
| AG.IAG | **Incomplet** : deux évaluations connues par déclaration de Romain (un oral, un devoir maison), sans fiche, **pondération inconnue** | Affichées pour information ; aucun calcul fiable (moyenne, note nécessaire, « 10/20 déjà assuré ») pour IAG ni pour l'UE Agir |
| CDSF (SAÉ) | **Information seulement** : la fiche est montrée, aucune évaluation officielle rattachée aux ECUE CDSF.PIL / CDSF.CON | Aucun calcul de référentiel pour la SAÉ |
| OAC, rangs 2 et 3 (2 × EXA 45 % identiques) | Rattachement automatique par ordre **accepté** | Normal |
| OBM, EXA 20 % (QCM / Contrôle de cours) | Rattachement **proposé**, confirmé par l'étudiant | Note comptée seulement après confirmation |
| NUM, `EXA_1` (10) ↔ DMA 10 % | Rattachement **proposé**, confirmé par l'étudiant | Idem |
| Rattrapages à 0 % (C, PET) | Affichés : « Pondération 0 %, règle de remplacement non documentée » | Exclus des moyennes et des notes nécessaires |
| Note seuil | **Information seulement** (I4) | Jamais utilisée dans un calcul |
| S2 PC | **Hors phase** : structure de maquette conservée, présentée comme non complète ; aucune extraction | Aucun calcul d'objectif S2 |

## 1. Sources

| Source | Rôle | Emplacement |
|---|---|---|
| 24 fiches ECUE (PDF EPITA, générées le 16/11/2026) | Source de référence pour les évaluations, pondérations, coefficients et notes seuils | `D:\Desktop\prochaines tâches pour claude\tâches epigrades\documentations par ECUE\` |
| Maquette S1 (`Epure_Maquette_S01_2026.pdf`, p. 1) | Structure du cursus (UE, ECTS, liste des ECUE PC) ; source complémentaire | déjà transcrite dans `packages/engine/src/curricula/2627-S01.ts` |
| Maquette S2 (`Epure_Maquette_S02_2027-1(1).pdf`, p. 1) | Idem pour S2 | `packages/engine/src/curricula/2627-S02.ts` |
| Export Auriga réel de Romain (13/12/2026) | Évaluations réellement créées dans Auriga (codes, coefficients, présence d'une note) | fichier privé, jamais copié ; aucune note n'est reproduite ici |

Méthode d'extraction : texte et positions extraits avec `pdfplumber` (colonne « Évaluations » lue par coordonnées, car la lecture linéaire mélange les colonnes), puis relecture visuelle des 20 encadrés « Évaluations » des fiches PC. Chaque fiche a son en-tête (COEF, NOTE SEUIL, durée) et son encadré « Évaluations » en **page 1** ; c'est la référence citée partout ci-dessous. Chaque évaluation y a : un code court (pastille), un intitulé, une pondération en %, puis une ligne de description terminée par « · — ».

## 2. Inventaire documentaire (24 fichiers)

| Fichier | Code officiel imprimé | Intitulé imprimé | Sem. | Parcours | Retenu |
|---|---|---|---|---|---|
| ACF.pdf | `…S01_AG_ACF` | Anglais Communication Formel | S1 | commun | oui |
| ADP.pdf | `…S01_PI_ADP` | Étude de la grammaire, Conjugaison et écriture spontanée. | S1 | commun | oui |
| APIS.pdf | `…S01_CN_PC_APIS` | Analyse : primitives, intégrales, suites | S1 | PC | oui |
| ATEXE.pdf | `…S01_PI_ATEXE` | Méthodologie de la Communication Ecrite | S1 | commun | oui |
| ATEXO.pdf | `…S01_PI_ATEXO` | Méthodologie de la Communication Orale | S1 | commun | oui |
| BOOL.pdf | `…S01_PR_BOOL` | Algèbre de Boole | S1 | commun | oui |
| C.pdf | `…S01_PR_C` | C - Les bases | S1 | commun | oui |
| CAML.pdf | `…S01_PR_CAML` | Caml et récursivité | S1 | commun | oui |
| CDG.pdf | `…S01_PI_GDG` | Méthodologie - Gestion du groupe | S1 | commun | oui (nom de fichier CDG ≠ code GDG) |
| CDSF.pdf | `…S01_CDSF` | Specifications document (fiche en anglais) | S1 | commun | oui, rattachement à préciser (D4) |
| DDRS.pdf | `…S01_AG_DDRS1` | DDRS : Atelier système Terre | S1 | commun | oui |
| DP.pdf | `…S01_CN_PC_DP` | Dénombrement et probabilités | S1 | PC | oui |
| LIMA.pdf | `…S01_PR_LIMA` | Listes et Matrices | S1 | commun | oui |
| MDT.pdf | `…S01_PI_MDT` | Méthodologie de Travail | S1 | commun | oui |
| MECA.pdf | `…S01_CN_PC_MECA` | Mécanique du point - … | S1 | PC | oui |
| NUM.pdf | `…S01_PR_NUM` | Numération | S1 | commun | oui |
| OAC.pdf | `…S01_CN_OAC` | Outils d'analyse de circuits | S1 | commun | oui |
| OBM.pdf | `…S01_CN_PC_OBM` | Outils de base mathématiques | S1 | PC | oui |
| PET.pdf | `…S01_PR_PET` | Python et Environnement de Travail | S1 | commun | oui |
| TAA.pdf | `…S01_CN_TAA` | Types Algébriques Abstraits | S1 | commun | oui |
| API.pdf | `…S01_CN_PA_API` | « Pas de PA anglo ! » (fiche en anglais) | S1 | **PA** | non (hors périmètre, signalé seulement) |
| ASF.pdf | `…S01_CN_PA_ASF` | Analyse : suites et fonctions | S1 | **PA** | non |
| GEO.pdf | `…S01_CN_PA_GEO` | Géométrie (du plan et de l'espace) | S1 | **PA** | non |
| SEM.pdf | `…S01_CN_PA_SEM` | Séminaire | S1 | **PA** | non |

`…` = `2627_I_INF_FISE`. Tous les fichiers sont lisibles (texte natif, aucun OCR nécessaire). Aucun doublon ni deux versions d'une même fiche. Aucun fichier n'a été modifié, déplacé ou supprimé.

### Couverture

- **S1 PC : 21 des 22 ECUE de la maquette sont couvertes** par 20 fiches (la fiche CDSF couvre les deux ECUE de la SAÉ, sous réserve de D4). **Manque : « IA générative au sens large » (AG.IAG, coef 1).**
- **S2 PC : aucune fiche.** Les 24 fichiers portent tous le code `S01`. Les 26 ECUE S2 PC de la maquette n'ont ni évaluations ni pondérations documentées. **Condition d'arrêt 12.1 (« documentation inaccessible ») pour S2** : rien n'est extrait pour S2, et rien n'est remplacé par une autre source.

## 3. Synthèse S1 PC

- ECUE examinées : **22** (maquette) ; ECUE documentées : **21** ; évaluations extraites : **46** (fiche CDSF comptée une fois).
- Toutes les fiches totalisent **exactement 100 %**. Aucune normalisation n'a été faite.
- Coefficients d'ECUE : **identiques** entre fiches et maquette pour les 19 ECUE de type RESSOURCE. CDSF : fiche « COEF — », maquette 1 + 1.
- Notes seuils : **1/20** sur les 19 fiches RESSOURCE (= maquette) ; CDSF : « MIN. GRADE 0 / 20 » (maquette : vide). Sens : voir `ANALYSE_NOTE_SEUIL.md`.
- Codes d'évaluation rencontrés : `EXA` Examen, `EXF` Examen final, `EXO` Exercices, `DMA` Devoir maison, `FAF` Face à face d'évaluation, `RAP` Rapport, `PRJ` Project. Ces intitulés sont imprimés dans les fiches : ils remplacent les lectures « probables » de `labels.ts`.
- Codes officiels d'ECUE : désormais **documentés** (imprimés sous le titre de chaque fiche) ; ils confirment les motifs que le code devinait par acronyme et en ajoutent sept inconnus jusqu'ici : `AG_DDRS1`, `CN_PC_APIS`, `PI_ATEXE`, `PI_ATEXO`, `PR_LIMA`, `PR_C`, `PR_BOOL`.

### Anomalies documentaires (S1 PC)

| # | ECUE | Constat | Gravité |
|---|---|---|---|
| A1 | AG.IAG | Aucune fiche ; un oral et un DM connus par Romain, pondérations inconnues | Bloque tout calcul fiable de l'UE Agir |
| A2 | CN.MECA | Fiche : EXA 45 % + DMA 10 % + EXA 45 %. Auriga : `CN_PC_MECA_EXA_2` avec coefficient **40**. Contradiction de pondération | Bloque MECA (et la certitude de l'UE Concevoir) |
| A3 | PR.NUM | Fiche : DMA 10 % + EXA 90 %. Auriga : `EXA_1` (10) + `EXA_2` (90). Même pondération, **type différent** (EXA au lieu de DMA) | Rattachement probable seulement |
| A4 | CN.OAC, CN.OBM | Deux évaluations de même type et même pondération (OAC : 2 × EXA 45 % « Examen » identiques ; OBM : EXA 20 % QCM et EXA 20 % Contrôle de cours) | Rattachement probable ; sans effet sur les moyennes |
| A5 | PR.CB, PR.PET | Évaluation « Examen de rattrapage » à **0 %** (C : EXA ; PET : EXF). La règle de remplacement n'est pas écrite | Pas d'effet sur les moyennes tant qu'elle pèse 0 % ; aucun calcul de note nécessaire dessus |
| A6 | CDSF | Une fiche (« Specifications document », PRJ 100 %, COEF —) pour deux ECUE de maquette (Piloter novice, Concevoir Néophyte) | Rattachement à décider (D4) |
| A7 | Intitulés | Fiche ≠ maquette : APIS (« …, intégrales, suites » vs « … et suites »), OAC (fiche sans « : Définitions, Lois et Théorèmes ») | Mineur ; l'intitulé de la fiche est proposé |
| A8 | Volumes horaires | La « durée totale » de l'en-tête diffère souvent du « volume horaire total » de l'encadré (ex. C : 48h00 vs 24h00) | Sans effet sur les notes, non repris |
| A9 | PET | Domaine « Sciences de base » sur la fiche, « Informatique pratique » sur la maquette | Sans effet |
| A10 | C, PET | La description de l'évaluation EXO indique : « obtenir 100% sur les tests de cette section garanti une note ≥ 12 » | Information utile pour la fenêtre de détails, pas une règle de calcul |

## 4. S2 PC

Aucune fiche ECUE S2 n'est disponible. Le référentiel actif S2 PC se limite donc à la structure déjà transcrite de la maquette (26 ECUE, coefficients, notes seuils 5/7/8, ECTS), sans aucune évaluation. Il faut les fiches ECUE S2 pour aller plus loin (décision D1).

## 5. Détail des ECUE S1 PC

Ordre de la maquette. `#` = rang de l'évaluation dans l'encadré de la fiche (proposé comme identifiant interne stable avec le code de l'ECUE : `S01.CN.DP#2`, car deux évaluations peuvent partager le même code court).

### AG.ACF — Anglais Communication Formel

- Code officiel : `2627_I_INF_FISE_S01_AG_ACF` · fiche `ACF.pdf`, p. 1 (en-tête et encadré « Évaluations »)
- UE : Agir S1 (2 ECTS) · parcours : commun
- Coefficient : fiche **3** · maquette 3 → concordant
- Note seuil : fiche **1 / 20** · maquette 1
- Somme des pondérations : **100 %**

| # | Code | Intitulé officiel | Description officielle | Pondération |
|---|---|---|---|---|
| 1 | EXO | Exercices | Rédaction | 30 % |
| 2 | EXF | Examen final | Compréhension de lecture | 30 % |
| 3 | EXO | Exercices | Oral - Débats | 40 % |

### AG.DDRS — DDRS : Atelier système Terre

- Code officiel : `2627_I_INF_FISE_S01_AG_DDRS1` · fiche `DDRS.pdf`, p. 1 (en-tête et encadré « Évaluations »)
- UE : Agir S1 (2 ECTS) · parcours : commun
- Coefficient : fiche **1** · maquette 1 → concordant
- Note seuil : fiche **1 / 20** · maquette 1
- Somme des pondérations : **100 %**

| # | Code | Intitulé officiel | Description officielle | Pondération |
|---|---|---|---|---|
| 1 | EXF | Examen final | QCM | 100 % |

### AG.IAG — IA générative au sens large

- UE : Agir S1 (2 ECTS) · coefficient maquette 1 · note seuil maquette 1/20
- **Aucune fiche ECUE dans le répertoire.** Code officiel inconnu (le motif `AG_IAG` n'est pas documenté).
- Évaluations connues **par déclaration de Romain (13/12/2026), pas par un document officiel** :

| # | Code | Intitulé | Description | Pondération |
|---|---|---|---|---|
| 1 | inconnu | Oral | — | **inconnue** |
| 2 | inconnu | Devoir maison (DM) | — | **inconnue** |

Aucune pondération n'est supposée. Ces lignes sont informatives et n'entrent dans aucun calcul fiable.

### CN.TAA — Types Algébriques Abstraits

- Code officiel : `2627_I_INF_FISE_S01_CN_TAA` · fiche `TAA.pdf`, p. 1 (en-tête et encadré « Évaluations »)
- UE : Concevoir S1 (12 ECTS) · parcours : commun
- Coefficient : fiche **2** · maquette 2 → concordant
- Note seuil : fiche **1 / 20** · maquette 1
- Somme des pondérations : **100 %**

| # | Code | Intitulé officiel | Description officielle | Pondération |
|---|---|---|---|---|
| 1 | DMA | Devoir maison | Tests Moodle | 30 % |
| 2 | EXF | Examen final | Épreuve écrite | 70 % |

### CN.OAC — Outils d'analyse de circuits

- Code officiel : `2627_I_INF_FISE_S01_CN_OAC` · fiche `OAC.pdf`, p. 1 (en-tête et encadré « Évaluations »)
- UE : Concevoir S1 (12 ECTS) · parcours : commun
- Coefficient : fiche **1** · maquette 1 → concordant
- Note seuil : fiche **1 / 20** · maquette 1
- Intitulé maquette différent : « Outils d'analyse de circuits : Définitions, Lois et Théorèmes »
- Somme des pondérations : **100 %**

| # | Code | Intitulé officiel | Description officielle | Pondération |
|---|---|---|---|---|
| 1 | DMA | Devoir maison | Tests Moodle | 10 % |
| 2 | EXA | Examen | Examen | 45 % |
| 3 | EXA | Examen | Examen | 45 % |

### CN.MECA — Mécanique du point - Dynamique en référentiel galiléen, cinématique en coordonnées cartésiennes et cylindriques.

- Code officiel : `2627_I_INF_FISE_S01_CN_PC_MECA` · fiche `MECA.pdf`, p. 1 (en-tête et encadré « Évaluations »)
- UE : Concevoir S1 (12 ECTS) · parcours : PC
- Coefficient : fiche **1** · maquette 1 → concordant
- Note seuil : fiche **1 / 20** · maquette 1
- Somme des pondérations : **100 %**

| # | Code | Intitulé officiel | Description officielle | Pondération |
|---|---|---|---|---|
| 1 | EXA | Examen | Examen | 45 % |
| 2 | DMA | Devoir maison | Tests Moodle | 10 % |
| 3 | EXA | Examen | Examen | 45 % |

### CN.OBM — Outils de base mathématiques

- Code officiel : `2627_I_INF_FISE_S01_CN_PC_OBM` · fiche `OBM.pdf`, p. 1 (en-tête et encadré « Évaluations »)
- UE : Concevoir S1 (12 ECTS) · parcours : PC
- Coefficient : fiche **3** · maquette 3 → concordant
- Note seuil : fiche **1 / 20** · maquette 1
- Somme des pondérations : **100 %**

| # | Code | Intitulé officiel | Description officielle | Pondération |
|---|---|---|---|---|
| 1 | EXA | Examen | QCM (1h30) | 20 % |
| 2 | EXA | Examen | Contrôle de cours (30 min) | 20 % |
| 3 | EXA | Examen | Épreuve écrite (2h30) | 60 % |

### CN.DP — Dénombrement et probabilités

- Code officiel : `2627_I_INF_FISE_S01_CN_PC_DP` · fiche `DP.pdf`, p. 1 (en-tête et encadré « Évaluations »)
- UE : Concevoir S1 (12 ECTS) · parcours : PC
- Coefficient : fiche **4** · maquette 4 → concordant
- Note seuil : fiche **1 / 20** · maquette 1
- Somme des pondérations : **100 %**

| # | Code | Intitulé officiel | Description officielle | Pondération |
|---|---|---|---|---|
| 1 | EXA | Examen | Contrôle de cours (30 min) | 20 % |
| 2 | EXA | Examen | Épreuve écrite (2h) | 60 % |
| 3 | DMA | Devoir maison | Test moodle | 20 % |

### CN.APIS — Analyse : primitives, intégrales, suites

- Code officiel : `2627_I_INF_FISE_S01_CN_PC_APIS` · fiche `APIS.pdf`, p. 1 (en-tête et encadré « Évaluations »)
- UE : Concevoir S1 (12 ECTS) · parcours : PC
- Coefficient : fiche **4** · maquette 4 → concordant
- Note seuil : fiche **1 / 20** · maquette 1
- Intitulé maquette différent : « Analyse : primitives, intégrales et suites »
- Somme des pondérations : **100 %**

| # | Code | Intitulé officiel | Description officielle | Pondération |
|---|---|---|---|---|
| 1 | DMA | Devoir maison | Tests moodle | 20 % |
| 2 | EXA | Examen | Contrôle de cours (1h) | 20 % |
| 3 | EXA | Examen | Épreuve écrite (3h) | 60 % |

### PI.ADP — Étude de la grammaire, Conjugaison et écriture spontanée.

- Code officiel : `2627_I_INF_FISE_S01_PI_ADP` · fiche `ADP.pdf`, p. 1 (en-tête et encadré « Évaluations »)
- UE : Piloter S1 (3 ECTS) · parcours : commun
- Coefficient : fiche **3** · maquette 3 → concordant
- Note seuil : fiche **1 / 20** · maquette 1
- Somme des pondérations : **100 %**

| # | Code | Intitulé officiel | Description officielle | Pondération |
|---|---|---|---|---|
| 1 | EXA | Examen | TOEIC 1 | 10 % |
| 2 | EXO | Exercices | Rédaction | 30 % |
| 3 | EXO | Exercices | Présentation Oral | 30 % |
| 4 | EXF | Examen final | Partiel | 30 % |

### PI.MDT — Méthodologie de Travail

- Code officiel : `2627_I_INF_FISE_S01_PI_MDT` · fiche `MDT.pdf`, p. 1 (en-tête et encadré « Évaluations »)
- UE : Piloter S1 (3 ECTS) · parcours : commun
- Coefficient : fiche **3** · maquette 3 → concordant
- Note seuil : fiche **1 / 20** · maquette 1
- Somme des pondérations : **100 %**

| # | Code | Intitulé officiel | Description officielle | Pondération |
|---|---|---|---|---|
| 1 | EXF | Examen final | QCM final | 100 % |

### PI.GDG — Méthodologie - Gestion du groupe

- Code officiel : `2627_I_INF_FISE_S01_PI_GDG` · fiche `CDG.pdf`, p. 1 (en-tête et encadré « Évaluations »)
- UE : Piloter S1 (3 ECTS) · parcours : commun
- Coefficient : fiche **3** · maquette 3 → concordant
- Note seuil : fiche **1 / 20** · maquette 1
- Somme des pondérations : **100 %**

| # | Code | Intitulé officiel | Description officielle | Pondération |
|---|---|---|---|---|
| 1 | EXF | Examen final | QCM Final | 100 % |

### PI.ATEXE — Méthodologie de la Communication Ecrite

- Code officiel : `2627_I_INF_FISE_S01_PI_ATEXE` · fiche `ATEXE.pdf`, p. 1 (en-tête et encadré « Évaluations »)
- UE : Piloter S1 (3 ECTS) · parcours : commun
- Coefficient : fiche **3** · maquette 3 → concordant
- Note seuil : fiche **1 / 20** · maquette 1
- Somme des pondérations : **100 %**

| # | Code | Intitulé officiel | Description officielle | Pondération |
|---|---|---|---|---|
| 1 | RAP | Rapport | Rédaction | 100 % |

### PI.ATEXO — Méthodologie de la Communication Orale

- Code officiel : `2627_I_INF_FISE_S01_PI_ATEXO` · fiche `ATEXO.pdf`, p. 1 (en-tête et encadré « Évaluations »)
- UE : Piloter S1 (3 ECTS) · parcours : commun
- Coefficient : fiche **3** · maquette 3 → concordant
- Note seuil : fiche **1 / 20** · maquette 1
- Somme des pondérations : **100 %**

| # | Code | Intitulé officiel | Description officielle | Pondération |
|---|---|---|---|---|
| 1 | FAF | Face à face d'évaluation | Présentation | 100 % |

### PR.CAML — Caml et récursivité

- Code officiel : `2627_I_INF_FISE_S01_PR_CAML` · fiche `CAML.pdf`, p. 1 (en-tête et encadré « Évaluations »)
- UE : Produire S1 (11 ECTS) · parcours : commun
- Coefficient : fiche **3** · maquette 3 → concordant
- Note seuil : fiche **1 / 20** · maquette 1
- Somme des pondérations : **100 %**

| # | Code | Intitulé officiel | Description officielle | Pondération |
|---|---|---|---|---|
| 1 | EXF | Examen final | Epreuve écrite | 70 % |
| 2 | EXA | Examen | QCMs séminaire | 30 % |

### PR.LM — Listes et Matrices

- Code officiel : `2627_I_INF_FISE_S01_PR_LIMA` · fiche `LIMA.pdf`, p. 1 (en-tête et encadré « Évaluations »)
- UE : Produire S1 (11 ECTS) · parcours : commun
- Coefficient : fiche **3** · maquette 3 → concordant
- Note seuil : fiche **1 / 20** · maquette 1
- Somme des pondérations : **100 %**

| # | Code | Intitulé officiel | Description officielle | Pondération |
|---|---|---|---|---|
| 1 | DMA | Devoir maison | Tests Moodle | 20 % |
| 2 | EXF | Examen final | Epreuve écrite | 80 % |

### PR.PET — Python et Environnement de Travail

- Code officiel : `2627_I_INF_FISE_S01_PR_PET` · fiche `PET.pdf`, p. 1 (en-tête et encadré « Évaluations »)
- UE : Produire S1 (11 ECTS) · parcours : commun
- Coefficient : fiche **2** · maquette 2 → concordant
- Note seuil : fiche **1 / 20** · maquette 1
- Somme des pondérations : **100 %**

| # | Code | Intitulé officiel | Description officielle | Pondération |
|---|---|---|---|---|
| 1 | FAF | Face à face d'évaluation | TP en condition d'exam | 20 % |
| 2 | EXO | Exercices | La première section de chaque TP mets en pratique un AAV de l'ECUE, obtenir 100% sur les tests de cette section garanti une note ≥ 12. Elle correspond au temps de travail attendu (environ 6h). La seconde section est pour ceux qui souhaitent aller plus loin et dépasser les objectifs, elle permet d'atteindre la note maximale mais ne sont pas requises pour valider l'ECUE. | 20 % |
| 3 | EXF | Examen final | Examen en salle machine d'évaluation de l'ensemble des AAVs de l'ECUE | 60 % |
| 4 | EXF | Examen final | Examen de rattrapage | 0 % |

### PR.CB — C - Les bases

- Code officiel : `2627_I_INF_FISE_S01_PR_C` · fiche `C.pdf`, p. 1 (en-tête et encadré « Évaluations »)
- UE : Produire S1 (11 ECTS) · parcours : commun
- Coefficient : fiche **4** · maquette 4 → concordant
- Note seuil : fiche **1 / 20** · maquette 1
- Somme des pondérations : **100 %**

| # | Code | Intitulé officiel | Description officielle | Pondération |
|---|---|---|---|---|
| 1 | EXA | Examen | Examen de rattrapage | 0 % |
| 2 | EXO | Exercices | La première section de chaque TP mets en pratique un AAV de l'ECUE, obtenir 100% sur les tests de cette section garanti une note ≥ 12. Elle correspond au temps de travail attendu (environ 6h). La seconde section est pour ceux qui souhaitent aller plus loin et dépasser les objectifs, elle permet d'atteindre la note maximale mais ne sont pas requises pour valider l'ECUE. | 20 % |
| 3 | EXF | Examen final | Examen en salle machine d'évaluation de l'ensemble des AAVs de l'ECUE | 60 % |
| 4 | EXA | Examen | TP en condition d'exam | 20 % |

### PR.NUM — Numération

- Code officiel : `2627_I_INF_FISE_S01_PR_NUM` · fiche `NUM.pdf`, p. 1 (en-tête et encadré « Évaluations »)
- UE : Produire S1 (11 ECTS) · parcours : commun
- Coefficient : fiche **1** · maquette 1 → concordant
- Note seuil : fiche **1 / 20** · maquette 1
- Somme des pondérations : **100 %**

| # | Code | Intitulé officiel | Description officielle | Pondération |
|---|---|---|---|---|
| 1 | DMA | Devoir maison | Tests Moodle | 10 % |
| 2 | EXA | Examen | Examen | 90 % |

### PR.BOOL — Algèbre de Boole

- Code officiel : `2627_I_INF_FISE_S01_PR_BOOL` · fiche `BOOL.pdf`, p. 1 (en-tête et encadré « Évaluations »)
- UE : Produire S1 (11 ECTS) · parcours : commun
- Coefficient : fiche **2** · maquette 2 → concordant
- Note seuil : fiche **1 / 20** · maquette 1
- Somme des pondérations : **100 %**

| # | Code | Intitulé officiel | Description officielle | Pondération |
|---|---|---|---|---|
| 1 | DMA | Devoir maison | Tests Moodle | 10 % |
| 2 | EXA | Examen | Examen | 90 % |

### CDSF.PIL — Specifications document (fiche commune aux deux ECUE de la SAÉ)

- Code officiel : `2627_I_INF_FISE_S01_CDSF` · fiche `CDSF.pdf`, p. 1 (en-tête et encadré « Évaluations »)
- UE : Cahier des spécifications — SAÉ (2 ECTS) · parcours : commun
- Coefficient : fiche **—** · maquette 1 → À VÉRIFIER
- Note seuil : fiche **0 / 20** · maquette vide
- Intitulé maquette différent : « Piloter novice - SAE CDSF »
- Somme des pondérations : **100 %**

| # | Code | Intitulé officiel | Description officielle | Pondération |
|---|---|---|---|---|
| 1 | PRJ | Project | Final Presentation + report | 100 % |

### CDSF.CON — Concevoir Néophyte - SAE CDSF

- Même fiche que CDSF.PIL ci-dessus (`CDSF.pdf`) : rattachement à cette ECUE **non établi** (voir décision D4).
