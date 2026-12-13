# Matrice de rapprochement des évaluations — S1 PC

Version 2026-12-13.2 (décisions du point A intégrées, voir section « Décisions appliquées »). Compare, pour chaque évaluation officielle (fiches ECUE), ce qu'EpiGrades sait aujourd'hui et ce que contient l'export Auriga réel du 13/12/2026. Aucune note n'est reproduite.

Lecture des colonnes :
- **Présence dans EpiGrades** : EpiGrades ne connaît aujourd'hui que les lignes importées d'Auriga. « Oui » = la ligne existe et correspond sans ambiguïté ; « Partielle » = une ligne existe mais son identification est incertaine ; « Non » = l'évaluation n'existe pas dans EpiGrades.
- **Correspondance Auriga** : niveau de confiance selon la politique 2.5 (règles ci-dessous), code Auriga sans le préfixe `2627_I_INF_FISE_S01_`, coefficient Auriga entre parenthèses.
- **Note disponible** : une note est publiée dans l'export (oui/non), sans sa valeur.
- Une évaluation absente de l'export n'est **pas** réputée « ouverte » ni « publiée » : elle est seulement prévue par la fiche.

## Règle de rapprochement appliquée

1. **ECUE** : le code Auriga commence par le code officiel imprimé sur la fiche (`2627_I_INF_FISE_S01_CN_PC_DP…`). Année, semestre, parcours et ECUE sont donc identifiés **sans ambiguïté** pour les 21 lignes PC de l'export.
2. **Évaluation** : le code court Auriga (colonne « Type d'examen ») doit être égal au code de la fiche, **et** le coefficient Auriga égal à la pondération de la fiche, **et** ce couple (code, pondération) doit être **unique** dans la fiche → **Confirmée**.
3. Couple non unique (deux évaluations identiques), ou pondération égale mais code différent → **Probable** : ne jamais rattacher silencieusement ; montrer les indices.
4. Pondération contradictoire → **Inconnue** : aucun rattachement.
5. Le suffixe numérique Auriga (`_1`, `_2`) n'est qu'un indice : il n'est jamais suffisant seul.

## Matrice

| ECUE | Code officiel | Intitulé officiel — description | Pondération | Présence dans EpiGrades | Correspondance Auriga | Note disponible | Source | Action |
|---|---|---|---|---|---|---|---|---|
| AG.ACF | EXO | Exercices — Rédaction | 30 % | Oui | Confirmée — `AG_ACF_EXO_1` (30) | Oui | `ACF.pdf` p. 1 | Conserver |
| AG.ACF | EXF | Examen final — Compréhension de lecture | 30 % | Non | — (absente de l'export) | Non | `ACF.pdf` p. 1 | Ajouter |
| AG.ACF | EXO | Exercices — Oral - Débats | 40 % | Non | — (absente de l'export) | Non | `ACF.pdf` p. 1 | Ajouter |
| AG.DDRS | EXF | Examen final — QCM | 100 % | Non | — (absente de l'export) | Non | `DDRS.pdf` p. 1 | Ajouter |
| AG.IAG | inconnu | Oral (déclaration de Romain) | inconnue | Non | Inconnue | Non | aucune fiche | Ajouter (information, pondération inconnue) |
| AG.IAG | inconnu | Devoir maison (déclaration de Romain) | inconnue | Non | Inconnue | Non | aucune fiche | Ajouter (information, pondération inconnue) |
| CN.TAA | DMA | Devoir maison — Tests Moodle | 30 % | Oui | Confirmée — `CN_TAA_DMA` (30) | Oui | `TAA.pdf` p. 1 | Conserver |
| CN.TAA | EXF | Examen final — Épreuve écrite | 70 % | Oui | Confirmée — `CN_TAA_EXF` (70) | Oui | `TAA.pdf` p. 1 | Conserver |
| CN.OAC | DMA | Devoir maison — Tests Moodle | 10 % | Non | — (absente de l'export) | Non | `OAC.pdf` p. 1 | Ajouter |
| CN.OAC | EXA | Examen — Examen | 45 % | Non | — (absente de l'export) | Non | `OAC.pdf` p. 1 | Ajouter |
| CN.OAC | EXA | Examen — Examen | 45 % | Partielle | Probable — `CN_OAC_EXA_2` (45) | Oui | `OAC.pdf` p. 1 | À vérifier |
| CN.MECA | EXA | Examen — Examen | 45 % | Partielle | Inconnue — `CN_PC_MECA_EXA_2` (40) candidat, contradiction | ? | `MECA.pdf` p. 1 | À vérifier |
| CN.MECA | DMA | Devoir maison — Tests Moodle | 10 % | Non | — (absente de l'export) | Non | `MECA.pdf` p. 1 | Ajouter |
| CN.MECA | EXA | Examen — Examen | 45 % | Partielle | Inconnue — `CN_PC_MECA_EXA_2` (40) candidat, contradiction | ? | `MECA.pdf` p. 1 | À vérifier |
| CN.OBM | EXA | Examen — QCM (1h30) | 20 % | Partielle | Probable — `CN_PC_OBM_EXA_1` (20) | Oui | `OBM.pdf` p. 1 | À vérifier |
| CN.OBM | EXA | Examen — Contrôle de cours (30 min) | 20 % | Partielle | Probable — `CN_PC_OBM_EXA_2` (20) | Oui | `OBM.pdf` p. 1 | À vérifier |
| CN.OBM | EXA | Examen — Épreuve écrite (2h30) | 60 % | Oui | Confirmée — `CN_PC_OBM_EXA_3` (60) | Oui | `OBM.pdf` p. 1 | Conserver |
| CN.DP | EXA | Examen — Contrôle de cours (30 min) | 20 % | Oui | Confirmée — `CN_PC_DP_EXA_1` (20) | Oui | `DP.pdf` p. 1 | Conserver |
| CN.DP | EXA | Examen — Épreuve écrite (2h) | 60 % | Oui | Confirmée — `CN_PC_DP_EXA_2` (60) | Oui | `DP.pdf` p. 1 | Conserver |
| CN.DP | DMA | Devoir maison — Test moodle | 20 % | Oui | Confirmée — `CN_PC_DP_DMA` (20) | Oui | `DP.pdf` p. 1 | Conserver |
| CN.APIS | DMA | Devoir maison — Tests moodle | 20 % | Non | — (absente de l'export) | Non | `APIS.pdf` p. 1 | Ajouter |
| CN.APIS | EXA | Examen — Contrôle de cours (1h) | 20 % | Non | — (absente de l'export) | Non | `APIS.pdf` p. 1 | Ajouter |
| CN.APIS | EXA | Examen — Épreuve écrite (3h) | 60 % | Non | — (absente de l'export) | Non | `APIS.pdf` p. 1 | Ajouter |
| PI.ADP | EXA | Examen — TOEIC 1 | 10 % | Oui | Confirmée — `PI_ADP_EXA` (10) | Oui | `ADP.pdf` p. 1 | Conserver |
| PI.ADP | EXO | Exercices — Rédaction | 30 % | Non | — (absente de l'export) | Non | `ADP.pdf` p. 1 | Ajouter |
| PI.ADP | EXO | Exercices — Présentation Oral | 30 % | Non | — (absente de l'export) | Non | `ADP.pdf` p. 1 | Ajouter |
| PI.ADP | EXF | Examen final — Partiel | 30 % | Non | — (absente de l'export) | Non | `ADP.pdf` p. 1 | Ajouter |
| PI.MDT | EXF | Examen final — QCM final | 100 % | Oui | Confirmée — `PI_MDT_EXF` (100) | Oui | `MDT.pdf` p. 1 | Conserver |
| PI.GDG | EXF | Examen final — QCM Final | 100 % | Oui | Confirmée — `PI_GDG_EXF` (100) | Oui | `CDG.pdf` p. 1 | Conserver |
| PI.ATEXE | RAP | Rapport — Rédaction | 100 % | Non | — (absente de l'export) | Non | `ATEXE.pdf` p. 1 | Ajouter |
| PI.ATEXO | FAF | Face à face d'évaluation — Présentation | 100 % | Non | — (absente de l'export) | Non | `ATEXO.pdf` p. 1 | Ajouter |
| PR.CAML | EXF | Examen final — Epreuve écrite | 70 % | Oui | Confirmée — `PR_CAML_EXF` (70) | Oui | `CAML.pdf` p. 1 | Conserver |
| PR.CAML | EXA | Examen — QCMs séminaire | 30 % | Oui | Confirmée — `PR_CAML_EXA` (30) | Oui | `CAML.pdf` p. 1 | Conserver |
| PR.LM | DMA | Devoir maison — Tests Moodle | 20 % | Non | — (absente de l'export) | Non | `LIMA.pdf` p. 1 | Ajouter |
| PR.LM | EXF | Examen final — Epreuve écrite | 80 % | Non | — (absente de l'export) | Non | `LIMA.pdf` p. 1 | Ajouter |
| PR.PET | FAF | Face à face d'évaluation — TP en condition d'exam | 20 % | Oui | Confirmée — `PR_PET_FAF` (20) | Oui | `PET.pdf` p. 1 | Conserver |
| PR.PET | EXO | Exercices — La première section de chaque TP mets en pratique un AAV de … | 20 % | Oui | Confirmée — `PR_PET_EXO` (20) | Oui | `PET.pdf` p. 1 | Conserver |
| PR.PET | EXF | Examen final — Examen en salle machine d'évaluation de l'ensemble des AAVs … | 60 % | Oui | Confirmée — `PR_PET_EXF_1` (60) | Oui | `PET.pdf` p. 1 | Conserver |
| PR.PET | EXF | Examen final — Examen de rattrapage | 0 % | Non | — (absente de l'export) | Non | `PET.pdf` p. 1 | À vérifier |
| PR.CB | EXA | Examen — Examen de rattrapage | 0 % | Non | — (absente de l'export) | Non | `C.pdf` p. 1 | À vérifier |
| PR.CB | EXO | Exercices — La première section de chaque TP mets en pratique un AAV de … | 20 % | Non | — (absente de l'export) | Non | `C.pdf` p. 1 | Ajouter |
| PR.CB | EXF | Examen final — Examen en salle machine d'évaluation de l'ensemble des AAVs … | 60 % | Non | — (absente de l'export) | Non | `C.pdf` p. 1 | Ajouter |
| PR.CB | EXA | Examen — TP en condition d'exam | 20 % | Non | — (absente de l'export) | Non | `C.pdf` p. 1 | Ajouter |
| PR.NUM | DMA | Devoir maison — Tests Moodle | 10 % | Partielle | Probable — `PR_NUM_EXA_1` (10) | Non (vide) | `NUM.pdf` p. 1 | À vérifier |
| PR.NUM | EXA | Examen — Examen | 90 % | Oui | Confirmée — `PR_NUM_EXA_2` (90) | Oui | `NUM.pdf` p. 1 | Conserver |
| PR.BOOL | DMA | Devoir maison — Tests Moodle | 10 % | Non | — (absente de l'export) | Non | `BOOL.pdf` p. 1 | Ajouter |
| PR.BOOL | EXA | Examen — Examen | 90 % | Non | — (absente de l'export) | Non | `BOOL.pdf` p. 1 | Ajouter |
| CDSF (PIL ou CON, voir D4) | PRJ | Project — Final Presentation + report | 100 % | Non | — (absente de l'export) | Non | `CDSF.pdf` p. 1 | À vérifier |

## Totaux

| | Nombre |
|---|---|
| Évaluations officielles S1 PC (fiches) | 46 |
| Lignes de l'export Auriga | 25 |
| … dont lignes PC/communes | 21 |
| … dont lignes PA (hors périmètre, exclues) | 4 : `CN_PA_ASF_EXA_3`, `CN_PA_GEO_EXA_2`, `CN_PA_SEM_EXA_1`, `CN_PA_SEM_EXA_2` (toutes sans note) |
| Correspondances confirmées | 16 |
| Correspondances probables | 4 (`CN_OAC_EXA_2`, `CN_PC_OBM_EXA_1`, `CN_PC_OBM_EXA_2`, `PR_NUM_EXA_1`) |
| Correspondances inconnues | 1 (`CN_PC_MECA_EXA_2`, coefficient 40 contre 45 % dans la fiche) |
| Évaluations officielles absentes de l'export | 24 : 21 « Ajouter » + 3 « À vérifier » (2 rattrapages à 0 %, évaluation CDSF) |
| ECUE sans fiche | 1 (AG.IAG : 2 évaluations déclarées, pondérations inconnues) |

## Écarts avec EpiGrades aujourd'hui

- Les **intitulés** affichés aujourd'hui viennent de `labels.ts` (« probable », ou abréviation brute pour DMA/EXO/FAF). Les fiches donnent l'intitulé officiel et une description pour toutes les évaluations : action « Corriger » sur les libellés de toutes les lignes importées (sans toucher aux intitulés personnalisés de l'étudiant).
- Les **coefficients** d'évaluation utilisés aujourd'hui sont ceux de l'export : identiques aux fiches pour 20 lignes sur 21 ; MECA diffère (A2).
- Les **coefficients d'ECUE** de la maquette sont identiques aux fiches (aucune correction).
- Les **motifs de code** connus du moteur (`codePatterns`) ne couvrent pas DDRS, APIS, ATEXE, ATEXO, LIMA, C, BOOL : les futures lignes de ces ECUE arriveraient aujourd'hui en « À vérifier ». Les codes officiels des fiches permettent de les ajouter avec le statut « documenté ».

## Décisions appliquées (point A, 13/12/2026)

| Ligne | Avant | Après |
|---|---|---|
| `CN_OAC_EXA_2` → OAC rang 3 | Probable | **Rattachement automatique accepté** (évaluations jumelles strictement identiques, D5) |
| `CN_PC_OBM_EXA_1` / `EXA_2` → OBM rangs 1 / 2 | Probable | **Proposé, confirmation de l'étudiant requise** (D5) |
| `PR_NUM_EXA_1` → NUM rang 1 (DMA 10 %) | Probable | **Proposé, confirmation de l'étudiant requise** (D6) |
| `CN_PC_MECA_EXA_2` | Inconnue | **À vérifier**, MECA « pondérations contradictoires », confirmation pédagogique nécessaire (D3) |
| CDSF PRJ 100 % | À vérifier | **Information seulement**, aucun rattachement (D4) |
| Rattrapages C et PET (0 %) | À vérifier | **Affichés, exclus des calculs** (D7) |
| AG.IAG | sans évaluation | **2 évaluations informatives**, pondération inconnue (D2) |
