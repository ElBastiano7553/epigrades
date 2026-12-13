# Conception technique — refonte académique S1 PC

Phase B, 2026-12-13. S'appuie sur le référentiel validé sous réserves au point A (`REFERENTIEL_ECUE.md` v2026-12-13.2) et sur les décisions D1–D14 de Romain. **Rien n'est implémenté** : ce document attend le point de validation B. Les questions encore ouvertes sont regroupées en fin de document (B1–B6).

## 1. Principes

1. **Une seule source de vérité par nature de donnée.**
   - Définition des évaluations officielles (code, intitulé, description, pondération) : le référentiel versionné, dans le moteur (code source, jamais dans IndexedDB).
   - Notes réelles : la table `assessments` existante, inchangée dans sa forme (lignes Auriga et saisies manuelles).
   - Décisions de l'étudiant sur les rattachements : une nouvelle table `linkDecisions`.
   - Simulations : une nouvelle table `simulations`, séparée des notes réelles.
2. Les évaluations officielles absentes d'Auriga ne sont **pas créées comme lignes** dans `assessments` : elles sont **dérivées** du référentiel à l'affichage, sans note. Aucune ligne fictive, aucun doublon possible, et elles disparaissent naturellement comme « à venir » quand la vraie note arrive (section 6).
3. Le moteur reste pur (aucune dépendance au DOM ni au stockage). Toute règle passe par lui et reste testable seule.
4. Inconnu ≠ 0. Pondération inconnue ≠ 0 %. Aucune renormalisation silencieuse présentée comme définitive.

## 2. Modèle de données

### 2.1 Référentiel (moteur, `packages/engine/src/curricula/2627-S01-PC-evaluations.ts`)

```ts
type Reliability =
  | "documented"        // fiche présente, somme = 100 %, pas de contradiction
  | "contradictory"     // MECA : fiche ≠ Auriga
  | "incomplete"        // IAG : évaluations connues, pondérations inconnues
  | "information_only"; // CDSF : fiche montrée, aucun rattachement

interface OfficialEvaluation {
  key: string;              // stable : "S01.CN.DP#2" (ECUE + rang dans la fiche)
  code: string | null;      // "EXA", "DMA"… ; null si inconnu (IAG)
  label: string;            // intitulé officiel (texte de la fiche, en français)
  description: string;      // description officielle, verbatim
  weightPct: number | null; // 30, 0 (rattrapage), null = inconnue
  retake: boolean;          // « Examen de rattrapage » (C, PET)
  source: { document: string; page: number } | { declaredBy: "owner"; at: string };
}

interface OfficialEcue {
  subjectId: string;        // id existant du moteur : "S01.CN.DP" (inchangé)
  officialCode: string | null;  // "2627_I_INF_FISE_S01_CN_PC_DP"
  officialTitle: string | null;
  document: string | null;  // "DP.pdf"
  threshold: { value: number; meaning: "undocumented" } | null; // D8 : affichage seulement
  reliability: Reliability;
  evaluations: OfficialEvaluation[];
}

export const REFERENTIAL_S01_PC = { id: "2627-S01-PC-ECUE", version: "2026-12-13.2", ecues: [...] };
```

- Les 22 ECUE S1 PC y figurent. Les identifiants d'ECUE existants (`S01.CN.DP`…) ne changent pas, donc aucune donnée existante n'est à réécrire.
- Les motifs de code des ECUE (`codePatterns`) sont complétés avec les codes officiels manquants (DDRS1, APIS, ATEXE, ATEXO, LIMA, C, BOOL), statut « documenté ».
- Un test vérifie que le fichier est identique à `docs/refonte-academique/referentiel-S01-PC.json` (aucune divergence entre la documentation et le code).
- S2 : aucun fichier de référentiel. Les ECUE S2 restent celles de la maquette, marquées « référentiel non disponible ».

### 2.2 Stockage local (IndexedDB, Dexie version 3)

| Table | Changement |
|---|---|
| `assessments` | **Aucun.** Même forme, mêmes ids (code Auriga complet) |
| `gradeEvents` | Aucun. Les simulations n'y écrivent jamais |
| `linkDecisions` (nouvelle) | `{ aurigaCode, officialKey, decision: "confirmed" \| "rejected", referentialVersion, at }`, clé = `aurigaCode` |
| `simulations` (nouvelle) | `{ officialKey, grade, createdAt, updatedAt, referentialVersion, supersededAt: string \| null, supersededBy: string \| null }`, clé = `officialKey` |
| `scenarios`, `goals` | Conservées telles quelles (non utilisées par l'interface ; conservées dans les sauvegardes) |
| `meta` | `track:S01` / `track:S02` conservés mais plus lus (D11) |

Une simulation est attachée à une **évaluation officielle**, pas à un code Auriga : on peut simuler une évaluation qui n'existe pas encore dans Auriga.

### 2.3 Rattachement Auriga → évaluation officielle (calculé, jamais stocké sauf décision)

Fonction pure du moteur `linkAuriga(code, examType, coefficient, referential)` :

| Résultat | Condition | Exemple | Effet |
|---|---|---|---|
| `confirmed` | ECUE par code officiel ; même code court ; coefficient = pondération ; couple unique dans la fiche | `CN_PC_DP_EXA_1` | Rattaché automatiquement |
| `twin_order` | Couple non unique mais évaluations strictement identiques (intitulé, description, pondération) ; rang donné par le suffixe | `CN_OAC_EXA_2` (D5) | Rattaché automatiquement, mention « ordre supposé » dans les détails |
| `proposed` | Couple non unique avec intitulés différents (OBM), ou pondération égale et code différent (NUM) | `CN_PC_OBM_EXA_1`, `PR_NUM_EXA_1` | **Non rattaché** tant que l'étudiant n'a pas confirmé (D5, D6). La note reste visible, marquée « À vérifier » |
| `contradiction` | Code court trouvé mais pondération différente | `CN_PC_MECA_EXA_2` (D3) | Non rattaché, « À vérifier », l'ECUE est marquée contradictoire |
| `out_of_scope` | Code PA | `CN_PA_SEM_EXA_1` | « Hors périmètre (parcours PA) », jamais rattaché (D11) |
| `unknown` | Rien ne correspond | — | Non rattaché |

Une décision de l'étudiant (`linkDecisions`) l'emporte : `confirmed` sur une proposition la rend effective ; `rejected` la retire. Si la version du référentiel change et que la proposition n'est plus la même, la décision est ignorée et redemandée (jamais appliquée à une autre évaluation).

Garde-fou : une évaluation officielle ne peut recevoir qu'**une** note réelle. Si deux lignes Auriga visent la même clé, aucune n'est rattachée et les deux passent « À vérifier ».

## 3. Règles de calcul

Notations pour une ECUE : évaluations i de pondération wᵢ = pᵢ / 100 (conversion explicite des pourcentages). États d'une évaluation :
- **R** : note réelle numérique, rattachée (confirmed, twin_order, ou proposition confirmée) ;
- **S** : note simulée (aucune note réelle rattachée) ;
- **U** : inconnue (ni réelle ni simulée) ;
- **X** : exclue : rattrapage à 0 % (D7), ou valeur non numérique (VA, NV, ABI : D9).

### 3.1 Conditions de fiabilité d'une ECUE

L'ECUE est **calculable** si `reliability = "documented"`, toutes les pondérations sont connues et Σ pᵢ = 100. Sinon aucun des calculs 3.3 à 3.5 n'est fait et l'interface dit pourquoi :
- MECA : « Pondérations contradictoires entre la fiche et Auriga : confirmation pédagogique nécessaire. »
- IAG : « Pondérations inconnues (pas de fiche officielle). »
- CDSF : « Fonctionnement de la notation de la SAÉ non établi. »
- Valeur non numérique présente : « Une note non numérique (VA…) : sa règle n'est pas documentée. »

### 3.2 Moyenne provisoire (D14), inchangée

M_prov = Σ_R pᵢ·nᵢ / Σ_R pᵢ sur les seules notes réelles. Toujours affichée avec le libellé **« Moyenne provisoire »** quand une évaluation reste U, S ou n'est pas rattachée. Jamais utilisée pour affirmer une garantie. Elle reste calculée pour MECA et IAG (avec ce libellé), car elle ne fait que résumer les notes reçues.

### 3.3 Garantie « 10/20 déjà assuré »

- ECUE calculable : A = Σ_R wᵢ·nᵢ (contribution acquise). M_min = A ; M_max = A + 20·Σ_{U∪S} wᵢ.
  - **Assuré** si M_min ≥ 10 (en tolérance 1e-9).
  - **Inatteignable** si M_max < 10.
  - Les simulations n'interviennent **jamais** dans ces deux statuts.
- UE : toutes ses ECUE calculables, tous les coefficients d'ECUE connus. M_min(UE) = Σ cⱼ·M_min(j) / Σ cⱼ ; assuré si ≥ 10. **AG ne peut pas l'être** (IAG), **CN non plus** tant que MECA est contradictoire, **CDSF** non plus.
- Mention fixe : « Garantie mathématique sur la moyenne, pas une validation officielle. »

### 3.4 Note nécessaire sur une évaluation choisie (D13, cas 1)

Pour une évaluation j de l'état U, avec pⱼ > 0, objectif T = 10 (moyenne de l'ECUE) :
- B = Σ_R wᵢ·nᵢ + Σ_S wᵢ·sᵢ (réel + simulé) ; W_U = Σ_{U, i≠j} wᵢ (autres inconnues).
- Si W_U = 0 : **x = (T − B) / wⱼ**, sans hypothèse supplémentaire (en dehors des simulations, citées).
- Si W_U > 0 :
  - **même note aux autres évaluations restantes** : x = (T − B) / (wⱼ + W_U) ;
  - fourchette : **autres à 20** : x = (T − B − 20·W_U) / wⱼ ; **autres à 0** : x = (T − B) / wⱼ.
- Lecture du résultat (jamais de plafonnement silencieux) :
  - x > 20 : « Objectif inatteignable dans ces hypothèses » ;
  - x ≤ 0 : « Objectif déjà atteint dans ces hypothèses » ;
  - sinon : « x/20 nécessaires », arrondi **vers le haut** au centième à l'affichage.
- Aucun calcul sur une évaluation X (rattrapage, non numérique) ni sur une ECUE non calculable.

Exemple du cahier des charges (30 % réelle 12, 30 % simulée 14, 40 % inconnue) : B = 0,3×12 + 0,3×14 = 7,8 ; W_U = 0 ; x = (10 − 7,8)/0,4 = **5,5**. Affichage : « 5,5/20 nécessaires à l'évaluation 3, avec 14/20 simulé à l'évaluation 2. »

### 3.5 Simulation libre (D13, cas 2)

L'étudiant saisit une note envisagée dans les détails d'une évaluation U. Elle devient S ; toutes les notes nécessaires de l'ECUE sont recalculées immédiatement avec 3.4. Si une seule évaluation reste U, sa note nécessaire s'affiche aussi sur sa ligne (« À obtenir : 5,5 »). Une moyenne simulée de l'ECUE peut être montrée **dans les détails uniquement**, libellée « Moyenne avec tes simulations », jamais sur le tableau de bord.

### 3.6 Précision et arrondis

Calculs en flottants double précision, sans arrondi intermédiaire. Affichage : 2 décimales au plus ; note nécessaire arrondie vers le haut au centième ; moyennes arrondies au plus proche. Comparaisons à 10 avec une tolérance de 1e-9. Saisie d'une simulation : 0 à 20, au centième, virgule ou point.

## 4. Simulations : cycle de vie

| Événement | Effet |
|---|---|
| Saisie / modification | Écrit seulement dans `simulations` |
| Suppression d'une simulation | Supprime l'entrée ; rien d'autre ne change |
| « Effacer mes simulations » (Paramètres) | Vide `simulations` ; aucune autre table touchée |
| Vraie note arrivée, rattachement **automatique** (confirmed, twin_order) | La simulation est marquée `supersededAt` + `supersededBy = code Auriga` et cesse de compter ; l'interface affiche la vraie note. Les autres simulations restent |
| Vraie note arrivée, rattachement **proposé** ou contradictoire | La simulation est **conservée** et l'évaluation affiche « Note reçue sur Auriga, à vérifier » |
| Confirmation d'une proposition par l'étudiant | La simulation est alors remplacée comme ci-dessus |

Le remplacement est évalué à l'affichage (une simulation n'est jamais utilisée si une note réelle est rattachée) et consigné au moment de l'import, dans la même transaction. Les simulations remplacées sont purgées au bout de 30 jours (aucune valeur réelle n'en dépend).

## 5. Interface

### 5.1 Tableau de bord
- **Retirés** : le pied de carte « Objectif UE : x/20 à viser » (`AimFooter`, `ueAim`) et le choix de parcours PC/PA (D11). Aucune autre refonte visuelle.
- **Conservés** : moyenne d'UE (libellé « Provisoire » quand incomplète, inchangé), barre, liste des ECUE, coefficients, nombre d'évaluations restantes (désormais compté sur le référentiel), ECTS, carte de résultat du semestre.
- **Ajouté** : sur la carte d'UE, une ligne discrète « 10/20 déjà assuré » seulement si 3.3 le démontre ; sinon rien (pas de nouvelle formulation d'objectif). Pour une ECUE, une coche discrète équivalente.
- La carte « Résultat du semestre » utilise les nouveaux statuts stricts : « non atteignable » seulement si une UE calculable a M_max < 10.
- Onglet S2 : structure de la maquette avec la mention « Référentiel S2 non disponible : évaluations et pondérations non documentées ».

### 5.2 Mes notes

Liste par UE puis ECUE, dans l'ordre de la maquette :

```
Dénombrement et probabilités                 Moyenne provisoire 14
  Contrôle de cours        20 %     14
  Épreuve écrite           60 %     —   À obtenir 7   (seule restante : (10 − 0,2×14 − 0,2×15) / 0,6)
  Devoir maison            20 %     15  Simulée
```

- Ligne compacte : intitulé (ordre D10 : personnalisé > officiel confirmé > lecture actuelle), pondération, valeur. La valeur est la note réelle, « — » si inconnue, la note simulée en italique avec l'étiquette « Simulée », ou « À obtenir x » quand une seule évaluation reste inconnue.
- Les étiquettes existantes (`LabelTag`) servent aussi pour « À vérifier », « Hors périmètre », « Pondération inconnue » et « Rattrapage ».
- Clic sur une ligne → **fenêtre de détails** (élément `<dialog>` natif : feuille en bas d'écran sur mobile, fenêtre centrée sur ordinateur ; focus piégé, Échap et bouton « Fermer »). Contenu, quand il existe :
  - intitulé officiel, code court, description officielle, pondération, source (fiche, page) ;
  - note actuelle, code Auriga, provenance (import Auriga, correction, saisie), statut, qualité du rattachement ;
  - **Objectif 10/20** : note nécessaire avec son hypothèse en une phrase, la fourchette 0/20 – 20/20 si d'autres évaluations restent, ou la raison pour laquelle le calcul est impossible ;
  - **Simuler** : un champ « Note envisagée » + « Effacer la simulation » ;
  - pour une proposition (OBM, NUM) : « Cette note Auriga correspond-elle à cette évaluation ? » Oui / Non.
- Note seuil (D8) : une ligne dans l'en-tête de l'ECUE, « Note seuil 1/20 (fiche), effet non documenté ».
- Notes non rattachées (MECA `EXA_2`, lignes inconnues) : sous leur ECUE, étiquette « À vérifier », hors calcul. Lignes PA : un bloc replié « Hors périmètre (parcours PA) ».
- Le formulaire d'ajout manuel actuel est conservé mais replié derrière « Ajouter une note » pour alléger la page. Les saisies manuelles libres restent dans « Autres notes ».
- Tout est en français et en anglais. Les textes officiels des fiches (intitulés, descriptions) restent en français dans les deux langues, avec un intitulé générique traduit (« Exam », « Homework ») en anglais.

### 5.3 Import
- Plus de choix de parcours : PC imposé. Les lignes PA sont listées « Hors périmètre (parcours PA) », non importées dans le calcul (elles restent stockées comme aujourd'hui, non rattachées).
- Chaque ligne montre la qualité de rattachement (2.3). Les propositions sont **décochées par défaut** et demandent une confirmation explicite.

## 6. Réimport

Inchangé dans son principe (`diffImport`) : aucune suppression, corrections manuelles protégées, historique journalisé. Ajouts : le rattachement officiel est recalculé à chaque import ; les simulations remplaçables le sont dans la même transaction (section 4) ; une décision de l'étudiant n'est jamais écrasée.

## 7. Migration et sauvegardes

- **Dexie v3** : ajoute `linkDecisions` et `simulations`, vides. **Aucune ligne existante n'est modifiée**, aucune n'est supprimée, aucun événement n'est ajouté. Le parcours enregistré dans `meta` reste en place.
- Les rattachements étant recalculés, aucune donnée n'a besoin d'être convertie.
- **Sauvegarde JSON v3** : ajoute `simulations` (tableau séparé, chaque entrée porte `kind: "simulation"`) et `linkDecisions`, plus `referentialVersion`. Les sauvegardes v1 et v2 restent lisibles (tableaux vides par défaut). La restauration valide tout avant d'écrire, comme aujourd'hui ; une simulation ne peut pas être restaurée dans `assessments` (schémas distincts).
- **Vérification avant/après** (test automatique, sur un jeu synthétique représentatif : lignes Auriga, saisies manuelles, corrections, intitulés personnalisés, historique, scénarios, parcours PA enregistré) : nombres d'évaluations, de notes réelles, de corrections, d'événements, de scénarios, d'intitulés personnalisés, ids et `meta` strictement identiques après la montée de version. En cas d'écart, la migration s'arrête (transaction annulée).
- Aucune migration n'est faite sur des données réelles pendant le développement : seulement sur des copies synthétiques.

## 8. Tests prévus

Moteur :
- référentiel : 22 ECUE, 46 évaluations documentées + 2 IAG, sommes à 100 %, égalité avec le JSON de la documentation ;
- rattachement : chaque ligne de l'export réel (reproduit en fixture **synthétique** : mêmes codes et coefficients, notes inventées) donne le statut de la matrice ; PA hors périmètre ; deux lignes pour une même clé ;
- calculs : toutes notées, une restante, plusieurs restantes, fourchette, rattrapage 0 %, pondération inconnue, contradiction, VA/NV, objectif déjà atteint, inatteignable (> 20), simulation à 0 et à 20, plusieurs simulations, scénario devenu impossible après modification, exemple 5,5 ;
- garantie : jamais avec une ECUE incomplète, contradictoire ou non numérique ; cas réel « Piloter » reproduit en synthétique (doit être non assuré).

Web : migration v2 → v3 avant/après, sauvegarde/restauration v1/v2/v3, simulations jamais dans `assessments` ni `gradeEvents`, remplacement automatique / conservation si incertain, effacement, réimport, intitulé personnalisé prioritaire, libellés FR/EN.

Navigateur (`smoke.mjs` étendu) : tableau de bord sans « À viser », Mes notes compacte, fenêtre de détails au clavier, simulation et note nécessaire, ordinateur et mobile (375 px), FR et EN.

Outillage : correction de `apps/web/vitest.config.mts` (`fileURLToPath`) pour que les tests passent aussi dans un chemin avec espace. Les 200 tests existants sont conservés ; ceux qui testent `ueAim` / « À viser » sont adaptés et je le signalerai.

## 9. Risques et incertitudes

| Risque | Parade |
|---|---|
| Les fiches changent en cours d'année | Référentiel versionné ; décisions de rattachement liées à la version |
| Le rang Auriga (`_1`, `_2`) ne suit pas l'ordre des fiches | N'est jamais utilisé seul ; seulement pour OAC (évaluations identiques) |
| La moyenne d'UE reste une hypothèse (formule non écrite dans la maquette) | Voir B1 |
| Un étudiant confirme une mauvaise proposition | Décision annulable dans les détails ; jamais appliquée à une autre version |
| Romain a la seule base réelle | Aucune migration testée sur ses données réelles ; seulement des copies synthétiques |

## 10. Points à valider (point B)

| # | Question | Recommandation |
|---|---|---|
| **B1** | « 10/20 déjà assuré » au niveau **UE** repose sur la moyenne d'UE pondérée par les coefficients de la maquette, formule non écrite officiellement (R5). L'afficher quand même sur la carte d'UE, ou seulement au niveau des ECUE ? | Afficher au niveau UE avec la mention « moyenne d'UE selon les coefficients de la maquette », comme la moyenne d'UE l'est déjà aujourd'hui |
| **B2** | Moyenne d'ECUE = Σ pᵢ·nᵢ / 100 : les fiches donnent des pondérations en %, mais n'écrivent pas la formule. La considérer comme documentée ? | Oui : c'est la lecture directe des pourcentages des fiches |
| **B3** | Évaluations officielles dérivées du référentiel plutôt que créées comme lignes dans IndexedDB (§1.2) | Dérivées : une seule source de vérité, aucune migration de données |
| **B4** | Saisie de la simulation dans la fenêtre de détails (ton message du point A) plutôt que dans la ligne (cahier 9.4) ; la ligne affiche la valeur simulée et « À obtenir » | Fenêtre de détails |
| **B5** | Purge des simulations remplacées après 30 jours | Oui |
| **B6** | Replier le formulaire d'ajout manuel derrière « Ajouter une note » | Oui |
