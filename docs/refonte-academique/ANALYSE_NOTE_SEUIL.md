# Analyse de la note seuil

Phase A, 2026-12-13. **Point bloquant (section 3 du cahier des charges)** : aucune formule liée à la note seuil n'est activée tant que Romain n'a pas validé une règle.

## 1. Ce que disent les sources, mot pour mot

| Source | Transcription fidèle | Emplacement |
|---|---|---|
| 19 fiches ECUE S1 PC (type RESSOURCE) | En-tête, sous « COEF » : « NOTE SEUIL 1 / 20 » | p. 1, bandeau d'en-tête, à droite |
| Fiche CDSF (en anglais) | « MIN. GRADE 0 / 20 », sous « COEF — » | `CDSF.pdf` p. 1, en-tête |
| Fiche API (PA, en anglais, hors périmètre) | « MIN. GRADE 1 / 20 » | `API.pdf` p. 1, en-tête (citée seulement pour la traduction du libellé) |
| Maquette S1 | Colonne « Note seuil » : 1 pour chaque ECUE RESSOURCE, vide pour les SAÉ | `Epure_Maquette_S01_2026.pdf` p. 1 |
| Maquette S2 | Colonne « Note seuil » : 5 en général, 7 (maths, « Arbres de Recherche »), 8 (« Activités Non Académiques », « Arbres Binaires et Généraux »), vide pour les SAÉ | `Epure_Maquette_S02_2027-1(1).pdf` p. 1 |

Recherche plein texte dans les 24 fiches et les deux maquettes (« seuil », « rattrapage », « minimum », « compensation », « valid », « élimin ») : la note seuil n'apparaît **que comme une valeur**, jamais avec une phrase qui dirait à quoi elle s'applique ni ce qui se passe en dessous. Aucun règlement des études n'est disponible sur le poste (recherche locale faite), et le cahier des charges interdit de le remplacer par des informations trouvées ailleurs.

Faits structurels utiles (constatés, pas interprétés) :
- La note seuil est imprimée **dans l'en-tête de l'ECUE**, au même niveau que le coefficient de l'ECUE, et **jamais** dans l'encadré des évaluations. Aucune évaluation n'a de seuil propre.
- La version anglaise traduit le champ par **« MIN. GRADE »** (note minimale).
- Elle vaut 1/20 partout en S1 et monte à 5, 7 ou 8 en S2 ; elle est vide (maquette) ou 0 (fiche CDSF) pour les SAÉ.
- Les fiches C et PET contiennent une évaluation « Examen de rattrapage » pondérée **0 %** : un rattrapage existe donc au niveau de certaines ECUE, mais sa règle (remplacement de quelle note, à quelle condition) n'est pas écrite.

## 2. Réponses aux questions de la section 3.1

| Question | Réponse possible à partir des sources | Certitude |
|---|---|---|
| À quoi correspond la note seuil ? | Une note minimale (« MIN. GRADE ») associée à l'ECUE | Moyenne : le libellé anglais le dit, le reste non |
| S'applique-t-elle à la moyenne finale de l'ECUE ? | Probablement : elle est placée au niveau de l'ECUE, pas des évaluations | Faible à moyenne (déduction de la mise en page) |
| À une évaluation individuelle ? | Rien ne l'indique ; aucune évaluation ne porte de seuil | Faible |
| Est-elle éliminatoire ? | Non écrit | Inconnue |
| Sous le seuil, l'ECUE est-elle non validée ? | Non écrit | Inconnue |
| Un rattrapage est-il obligatoire ? | Non écrit ; des rattrapages à 0 % existent en C et PET, sans lien écrit avec le seuil | Inconnue |
| Exceptions ? | SAÉ : pas de seuil (maquette) ou 0/20 (fiche CDSF) | Écrit (valeurs), sens inconnu |
| Interaction avec la moyenne de 10/20 ? | Non écrite | Inconnue |
| Identique pour toutes les ECUE et tous les parcours ? | Même valeur (1) pour toutes les ECUE S1, PC comme PA | Écrit (valeurs) |
| Change entre S1 et S2 ? | Oui pour les valeurs (1 → 5/7/8) ; on ne sait pas si le sens change | Écrit (valeurs) |

## 3. Interprétations possibles

| # | Interprétation | Ce qui la soutient | Ce qui manque | Conséquence sur le calcul |
|---|---|---|---|---|
| **I1** | **Plancher de compensation par ECUE** : la moyenne finale de l'ECUE doit atteindre la note seuil pour que l'UE puisse être validée par compensation ; sous le seuil, l'UE n'est pas validée même si sa moyenne ≥ 10 | Placement au niveau ECUE ; libellé « MIN. GRADE » ; seuils plus élevés en S2, cohérents avec un plancher ; usage courant des « notes planchers » dans les règlements modulaires | Aucune phrase officielle | Nouveau statut d'ECUE « sous la note seuil » ; « 10/20 déjà assuré » d'une UE ne vaudrait pas validation tant que chaque ECUE n'a pas sécurisé son seuil |
| I2 | Seuil de rattrapage : sous le seuil, l'ECUE passe obligatoirement en rattrapage | Existence d'évaluations de rattrapage | Rien ne relie le seuil au rattrapage | Statut « rattrapage probable », aucun effet sur les moyennes |
| I3 | Note minimale **par évaluation** | Aucun élément | Tout | Contrôle de chaque note réelle ; **non retenue** |
| I4 | Information sans effet sur la validation | Absence de toute règle écrite | — | Aucun |

L'exemple du cahier des charges reste valable : une note seuil de 1/20 ne démontre pas qu'un 0 à **une** évaluation entraîne un rattrapage. Avec I1, ce qui compte est la **moyenne de l'ECUE** : 0 à un devoir de 10 % n'a aucun effet si les autres notes remontent la moyenne au-dessus de 1.

## 4. Proposition à valider

**Je propose de ne rien activer dans les calculs**, et de n'ajouter qu'une **information affichée** dans la fenêtre de détails de l'ECUE :

> « Note seuil : 1/20 (fiche ECUE). Son effet exact n'est pas décrit dans les documents disponibles. »

Si Romain confirme **I1** (idéalement par une source : règlement des études ou réponse écrite de la scolarité), voici ce que j'implémenterais, et rien d'autre :

1. Statut d'ECUE, calculé uniquement quand toutes les pondérations de l'ECUE sont documentées (somme 100 %) :
   - « Seuil déjà assuré » si M_min ≥ seuil (M_min = Σ wᵢ·nᵢ sur les notes réelles, les évaluations restantes comptées à 0) ;
   - « Sous la note seuil » si toutes les évaluations sont notées et M < seuil ;
   - « Seuil atteignable » sinon, avec la note nécessaire sur l'évaluation sélectionnée (même formule que pour 10/20, cible T = seuil) ;
   - « Seuil inatteignable » si M_max < seuil.
2. Ces statuts restent **séparés** de l'objectif de moyenne 10/20 : deux objectifs distincts, jamais fusionnés.
3. L'indication « 10/20 déjà assuré » de l'UE reste une affirmation **sur la moyenne seulement**, avec la mention « ne vaut pas validation officielle ».

### Exemples de calcul (I1, valeurs fictives)

| Cas | ECUE (pondérations de la fiche) | Notes | Résultat |
|---|---|---|---|
| 1 | NUM : DMA 10 %, EXA 90 % | DMA = 0, EXA = 4 | M = 0,1×0 + 0,9×4 = 3,6 ≥ 1 → seuil atteint ; moyenne < 10 |
| 2 | NUM | DMA = 8, EXA non passé | M_min = 0,8 < 1 → seuil non assuré ; note nécessaire sur EXA : (1 − 0,8)/0,9 = 0,222… → affiché 0,23/20 (arrondi vers le haut) |
| 3 | TAA : DMA 30 %, EXF 70 % | DMA = 5, EXF non passé | M_min = 1,5 ≥ 1 → **seuil déjà assuré** ; pour 10/20 il faut (10 − 1,5)/0,7 = 12,142… → affiché 12,15/20 à l'EXF |
| 4 | DP (S1), seuil 1 | tout noté, M = 0,8 | Sous la note seuil (I1) → UE non validée même si moyenne d'UE ≥ 10 |
| 5 | S2, seuil 7 (maths), pondérations inconnues | — | Aucun calcul : pas de fiche S2 |

### Conséquences sur les statuts

- S1 : avec un seuil de 1/20, I1 ne change le résultat que dans des cas extrêmes (ECUE quasi abandonnée). L'enjeu réel est **S2** (seuils 5 à 8), où aucune fiche n'est encore disponible.
- Tant qu'aucune règle n'est validée : la note seuil n'entre dans aucun calcul, aucun statut, aucun objectif. C'est le comportement actuel (`THRESHOLD_MEANING: needs_validation`), qui est conservé.

## 5. Ce qu'il manque pour conclure

1. Le règlement des études / modalités de contrôle des connaissances 2026-2027, ou une réponse écrite de la scolarité, qui définisse la note seuil.
2. La règle des rattrapages (quelle note remplace quoi ; la note de rattrapage est-elle plafonnée ?).
3. Les fiches ECUE S2 (pondérations), sans lesquelles même une règle validée ne pourrait pas être calculée en S2.
