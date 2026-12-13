# Conception technique — refonte académique S1 PC

**Version 2 (13/12/2026), révisée après le point B.** Elle intègre les décisions B1 à B6 de Romain et ses corrections 2.1 à 2.3. Le référentiel utilisé est la version 2026-12-13.2 validée sous réserves au point A (`REFERENTIEL_ECUE.md`), avec les décisions D1 à D14.

**Rien n'est implémenté.** Ce document attend l'autorisation explicite et distincte d'implémenter. La liste des modifications depuis la version 1 est en section 11, les questions encore ouvertes en section 12.

## 1. Principes

1. **Une seule source de vérité par nature de donnée.**
   - Définition des évaluations officielles (code, intitulé, description, pondération) : le référentiel versionné, dans le moteur (code source, jamais dans IndexedDB).
   - Notes réelles : la table `assessments` existante, dont la forme ne change pas (lignes Auriga et saisies manuelles).
   - Décisions de l'étudiant sur les rattachements : une nouvelle table `linkDecisions`.
   - Simulations : une nouvelle table `simulations`, séparée des notes réelles.
2. **B3.** Les évaluations officielles absentes d'Auriga sont **dérivées du référentiel au moment de l'affichage**. Aucune ligne fictive n'est créée dans IndexedDB.
3. Le moteur reste pur, sans dépendance au DOM ni au stockage. Toute règle de calcul passe par lui.
4. Inconnu ≠ 0. Une pondération inconnue n'est jamais assimilée à 0 %. Aucune renormalisation silencieuse n'est présentée comme définitive.
5. **B1.** Les garanties mathématiques n'existent **qu'au niveau de l'ECUE**. La moyenne d'UE n'est qu'un indicateur.
6. Périmètre : **S1 PC uniquement**. S2 garde la structure de sa maquette, présentée comme incomplète.

## 2. Modèle de données

### 2.1 Référentiel (moteur, `packages/engine/src/curricula/2627-S01-PC-evaluations.ts`)

```ts
type Reliability =
  | "documented"        // fiche présente, somme = 100 %, aucune contradiction
  | "contradictory"     // MECA : la fiche fait foi, Auriga diffère (D3)
  | "incomplete"        // IAG : évaluations connues, pondérations inconnues (D2)
  | "information_only"; // CDSF : fiche affichée, aucun rattachement (D4)

interface OfficialEvaluation {
  key: string;              // identifiant stable : "S01.CN.DP#2" (ECUE + rang dans la fiche)
  code: string | null;      // "EXA", "DMA"… ; null si inconnu (IAG)
  label: string;            // intitulé officiel, texte de la fiche (en français)
  description: string;      // description officielle, mot pour mot
  weightPct: number | null; // 30 ; 0 pour un rattrapage ; null = inconnue
  retake: boolean;          // « Examen de rattrapage » (C, PET)
  source: { document: string; page: number } | { declaredBy: "owner"; at: string };
}

interface OfficialEcue {
  subjectId: string;            // id existant du moteur : "S01.CN.DP" (inchangé)
  officialCode: string | null;  // "2627_I_INF_FISE_S01_CN_PC_DP"
  officialTitle: string | null;
  document: string | null;      // "DP.pdf"
  threshold: { value: number; meaning: "undocumented" } | null; // D8 : affichage seulement
  reliability: Reliability;
  evaluations: OfficialEvaluation[];
}

export const REFERENTIAL_S01_PC = { id: "2627-S01-PC-ECUE", version: "2026-12-13.2", ecues: [/* 22 ECUE */] };
```

- Les 22 ECUE S1 PC y figurent. Les identifiants d'ECUE existants ne changent pas : aucune donnée existante n'est à réécrire.
- Les motifs de code (`codePatterns`) sont complétés avec les codes officiels manquants : DDRS1, APIS, ATEXE, ATEXO, LIMA, C, BOOL. *Implémentation : non fait, inutile — le rattachement passe par `officialCode` du référentiel (section 13).*
- Un test vérifie que ce fichier est identique à `docs/refonte-academique/referentiel-S01-PC.json`.
- S2 : aucun référentiel d'évaluations.

### 2.2 Stockage local (IndexedDB, Dexie version 3)

| Table | Changement |
|---|---|
| `assessments` | **Aucun.** Même forme, mêmes ids (code Auriga complet) |
| `gradeEvents` | **Aucun.** Ni les simulations ni les décisions de rattachement n'y écrivent |
| `linkDecisions` (nouvelle) | `{ assessmentId, officialKey, decision: "confirmed" \| "rejected", fingerprint, referentialVersion, at }` ; clé `assessmentId` (= code Auriga complet pour une ligne importée ; id local pour une saisie manuelle, section 13) |
| `simulations` (nouvelle) | `{ officialKey, grade, createdAt, updatedAt, referentialVersion }` ; clé `officialKey` |
| `scenarios`, `goals` | Conservées telles quelles. L'interface ne les utilise pas ; elles restent dans les sauvegardes |
| `meta` | `track:S01` et `track:S02` conservés mais plus lus (D11) ; ajout de `referential:S01` (dernière version de référentiel rapprochée, section 4.2) |

Une simulation est attachée à une **évaluation officielle**, pas à un code Auriga : on peut simuler une évaluation qui n'existe pas encore dans Auriga. Une évaluation officielle a au plus une simulation.

### 2.3 Rattachement Auriga → évaluation officielle

Le rattachement est **calculé** par une fonction pure du moteur, `linkAuriga(code, examType, coefficient, referential)`. Seules les décisions de l'étudiant sont stockées.

| Résultat | Condition | Exemple | Effet |
|---|---|---|---|
| `confirmed` | ECUE identifiée par son code officiel ; même code court ; coefficient égal à la pondération ; couple (code, pondération) unique dans la fiche | `CN_PC_DP_EXA_1` | **Rattachement effectif** automatique |
| `twin_order` | Couple non unique, mais évaluations strictement identiques (intitulé, description, pondération) ; rang donné par le suffixe Auriga | `CN_OAC_EXA_2` (D5) | **Rattachement effectif** automatique, mention « ordre supposé » dans les détails |
| `proposed` | Couple non unique avec intitulés différents (OBM), ou même pondération avec un code différent (NUM) | `CN_PC_OBM_EXA_1`, `PR_NUM_EXA_1` | Non rattaché tant que l'étudiant n'a pas confirmé (D5, D6) ; note visible, marquée « À vérifier » |
| `contradiction` | Code court trouvé, pondération différente | `CN_PC_MECA_EXA_2` (D3) | Jamais rattaché ; « À vérifier » ; l'ECUE est contradictoire |
| `out_of_scope` | Code PA | `CN_PA_SEM_EXA_1` | « Hors périmètre (parcours PA) » ; jamais rattaché (D11) |
| `unknown` | Rien ne correspond | — | Non rattaché |

Rattachement **effectif** = `confirmed`, `twin_order`, ou `proposed` confirmé par l'étudiant. Un rejet (`rejected`) retire la proposition. Une décision n'est appliquée que si elle porte sur la même version du référentiel et la même proposition. Sinon elle est ignorée et redemandée, jamais appliquée à une autre évaluation.

Garde-fou : une évaluation officielle reçoit au plus une note réelle. Si deux lignes Auriga visent la même clé, aucune n'est rattachée et les deux passent « À vérifier ».

## 3. Règles de calcul

Notations pour une ECUE : évaluation i de pondération pᵢ (en %). L'état d'une évaluation est l'un des suivants :

| État | Signification |
|---|---|
| **R** | Note réelle numérique, rattachement effectif |
| **S** | Note simulée (aucune note réelle rattachée) |
| **U** | Inconnue : ni réelle rattachée, ni simulée |
| **X** | Exclue : rattrapage à 0 % (D7), ou valeur non numérique VA, NV, ABI… (D9) |

Une note Auriga non rattachée (proposée, contradictoire, inconnue) est **affichée** mais ne compte dans aucun calcul. Son évaluation officielle reste U.

### 3.1 Fiabilité d'une ECUE

Une ECUE est **complète** si `reliability = "documented"`, si toutes ses pondérations sont connues et si Σ pᵢ = 100.

| ECUE | Moyenne provisoire | Note nécessaire | Garantie / inatteignable | Message affiché |
|---|---|---|---|---|
| Complète (18 ECUE) | Oui (3.2) | Oui (3.4) | Oui (3.3) | — |
| MECA (`contradictory`) | Oui, **restreinte** (3.2) | Non | Non | « Pondérations contradictoires entre la fiche et Auriga : confirmation pédagogique nécessaire. » |
| IAG (`incomplete`) | **Non** | Non | Non | « Moyenne indisponible — pondérations inconnues. » |
| CDSF.PIL / CDSF.CON (`information_only`) | Non | Non | Non | « Fonctionnement de la notation de la SAÉ non établi. » |
| Complète avec une valeur non numérique | Oui, sans cette valeur | Non | Non | « Une note non numérique (VA, NV…) : sa règle n'est pas documentée. » |

### 3.2 Moyenne provisoire d'ECUE (B2, D14)

Pour une ECUE complète, la formule validée (B2) est **M = Σ pᵢ·nᵢ / 100** quand toutes les évaluations sont R.

Tant qu'il reste des évaluations U ou S, on affiche la **moyenne provisoire** :

M_prov = Σ_R pᵢ·nᵢ / Σ_R pᵢ (notes réelles rattachées seulement)

Elle porte toujours le libellé **« Moyenne provisoire »**, ne prend jamais les simulations en compte et ne sert jamais à affirmer une garantie. Les rattrapages (pᵢ = 0) n'y figurent pas.

- **MECA** : M_prov est calculée sur les seules évaluations dont la pondération est fiable et le rattachement effectif. Ce sont la DMA 10 % si elle arrive, et les EXA si un jour leur rattachement est effectif. `CN_PC_MECA_EXA_2` (40) en est exclue. L'interface précise les évaluations exclues : « Calculée sans `CN_PC_MECA_EXA_2` (pondération contradictoire). »
- **IAG** : pas de moyenne. Les notes reçues, s'il y en a, sont listées une par une avec « Moyenne indisponible — pondérations inconnues. »
- **CDSF** : pas de moyenne de référentiel. Les éventuelles lignes Auriga restent visibles, non rattachées.

### 3.3 Garantie mathématique et inatteignabilité (ECUE seulement)

Pour une ECUE complète, sans valeur non numérique :

- A = Σ_R pᵢ·nᵢ / 100 (contribution déjà acquise) ;
- M_min = A ;
- M_max = A + 20 · Σ_U pᵢ / 100.

| Statut | Condition | Libellé |
|---|---|---|
| Assuré | M_min ≥ 10 (tolérance 1e-9) | « 10/20 déjà assuré » + « Garantie mathématique sur la moyenne, pas une validation officielle. » |
| Inatteignable | M_max < 10 | « 10/20 n'est plus atteignable avec les notes réelles » + la même mention (voir Q1) |
| Sinon | — | aucun statut |

Les simulations n'interviennent **jamais** dans ces statuts. **Aucun statut de garantie ni d'inatteignabilité n'existe au niveau de l'UE ou du semestre (B1).**

### 3.4 Note nécessaire sur une évaluation choisie (D13, cas 1)

Le calcul porte sur une évaluation j à l'état U, avec pⱼ > 0, dans une ECUE complète sans valeur non numérique. L'objectif T = 10 est la moyenne de l'ECUE (D12). On note :

- B = (Σ_R pᵢ·nᵢ + Σ_S pᵢ·sᵢ) / 100 (réel + simulé) ;
- W_U = Σ_{U, i≠j} pᵢ / 100 (autres évaluations inconnues) ;
- wⱼ = pⱼ / 100.

Si **W_U = 0**, la note nécessaire vaut x = (T − B) / wⱼ, sans autre hypothèse que les simulations éventuelles, qui sont citées.

Si **W_U > 0**, trois valeurs sont affichées :

| Hypothèse | Formule |
|---|---|
| Même note aux autres évaluations restantes | x = (T − B) / (wⱼ + W_U) |
| Autres évaluations restantes à 20 | x = (T − B − 20·W_U) / wⱼ |
| Autres évaluations restantes à 0 | x = (T − B) / wⱼ |

Lecture du résultat, sans plafonnement silencieux :
- x > 20 : « Objectif inatteignable dans ces hypothèses » ;
- x ≤ 0 : « Objectif déjà atteint dans ces hypothèses » ;
- sinon : « x/20 nécessaires », arrondi **vers le haut** au centième à l'affichage.

Aucun calcul n'est fait sur une évaluation X (rattrapage, valeur non numérique) ni dans une ECUE non complète. Le message de 3.1 s'affiche à la place.

Exemple : 30 % réelle 12, 30 % simulée 14, 40 % inconnue. On a B = (30×12 + 30×14) / 100 = 7,8 et W_U = 0, donc x = (10 − 7,8) / 0,4 = **5,5**. Affichage : « 5,5/20 nécessaires, avec 14/20 simulé à l'évaluation 2. »

### 3.5 Simulation libre (D13, cas 2 ; B4)

L'étudiant saisit une note envisagée dans la **fenêtre de détails** d'une évaluation U. L'évaluation passe à l'état S, et toutes les notes nécessaires de l'ECUE sont recalculées immédiatement selon 3.4.

Une moyenne qui inclut les simulations n'apparaît **que dans les détails**, avec le libellé « Moyenne avec tes simulations ». Elle n'apparaît jamais sur le tableau de bord ni dans l'en-tête de l'ECUE.

On ne peut pas simuler une évaluation R, X, ni une évaluation d'une ECUE non complète.

### 3.6 Précision et arrondis

- Calculs en flottants double précision, sans arrondi intermédiaire.
- Affichage : 2 décimales au plus. La note nécessaire est arrondie vers le haut au centième, les moyennes au plus proche.
- Les comparaisons à 10 utilisent une tolérance de 1e-9.
- Une simulation se saisit entre 0 et 20, au centième, avec une virgule ou un point.

## 4. Simulations : cycle de vie (B5)

### 4.1 Règles

| Événement | Effet |
|---|---|
| Saisie ou modification | Écrit seulement dans `simulations` |
| Suppression d'une simulation | Supprime cette entrée ; aucune autre donnée n'est modifiée |
| « Effacer mes simulations » (Paramètres) | Vide `simulations` ; aucune autre table n'est touchée |
| Vraie note avec rattachement **effectif automatique** (`confirmed`, `twin_order`) | **Suppression immédiate** de la simulation de cette évaluation, dans la même transaction que l'enregistrement de la note |
| Vraie note avec rattachement **proposé**, **contradictoire** ou **inconnu** | Simulation **conservée** ; l'évaluation affiche « Note reçue sur Auriga, à vérifier » |
| Confirmation d'une proposition par l'étudiant | **Suppression immédiate** de la simulation, dans la même transaction que l'écriture de la décision |
| Rejet d'une proposition | Simulation conservée |

### 4.2 Transactions

- **Import** : une transaction couvre `assessments`, `gradeEvents`, `imports`, `meta` et `simulations`. Les lignes à rattachement effectif suppriment leur simulation dans cette transaction.
- **Confirmation** : une transaction couvre `linkDecisions` et `simulations`.
- **Restauration d'une sauvegarde** : dans la même transaction, toute simulation dont l'évaluation a désormais une note réelle à rattachement effectif est supprimée.
- **Changement de version du référentiel** (mise à jour de l'application) : au premier chargement, si `meta.referential:S01` diffère de la version embarquée, une transaction unique rapproche les rattachements, supprime les simulations devenues remplacées, puis enregistre la nouvelle version (voir Q2).

Il n'y a ni champ `supersededAt` ou `supersededBy`, ni purge différée.

## 5. Interface

### 5.1 Tableau de bord

**Retiré**
- Le pied de carte « Objectif UE : x/20 à viser » (`AimFooter`, `ueAim`).
- Le choix de parcours PC/PA (D11).
- Tout statut de semestre ou d'UE fondé sur la moyenne d'UE : « Semestre validé », « non atteignable », les couleurs « assuré/perdu » des pastilles d'UE, et la ligne sur la semaine de rattrapage qui en dépendait (B1).

**Conservé**
- La moyenne d'UE, avec le libellé « Moyenne indicative (coefficients de la maquette) ».
- La barre, la liste des ECUE, les coefficients, les ECTS.
- Le nombre d'évaluations restantes, désormais compté sur le référentiel.

**Ajouté**
- Sur chaque ligne d'ECUE de la carte d'UE, une coche discrète « 10/20 déjà assuré » quand 3.3 le démontre. Une info-bulle (et un texte accessible) porte la mention de 3.3. Aucune indication au niveau de l'UE.

**Carte « Résultat du semestre »**
- Elle devient informative : « N UE sur M ont actuellement une moyenne indicative ≥ 10 », plus le rappel que ce n'est ni une validation ni une garantie.

**Onglet S2**
- La structure de la maquette s'affiche avec la mention « Référentiel S2 non disponible : évaluations et pondérations non documentées ».

### 5.2 Mes notes

La page liste les UE puis les ECUE, dans l'ordre de la maquette. Exemple illustratif :

```
Dénombrement et probabilités              Moyenne provisoire 14
  Contrôle de cours        20 %    14
  Épreuve écrite           60 %    —    À obtenir 7
  Devoir maison            20 %    15   Simulée
```

Calcul de l'exemple : la seule évaluation inconnue est l'épreuve écrite, (10 − 0,2×14 − 0,2×15) / 0,6 = 7.

**Lignes compactes (B4)**
- Intitulé, choisi dans l'ordre de D10 : personnalisé, puis officiel si le rattachement est effectif, puis lecture actuelle de `labels.ts`.
- Pondération (« Pondération inconnue » pour IAG).
- Valeur : la note réelle, « — » si elle est inconnue, la note simulée avec l'étiquette « Simulée », ou « À obtenir x » quand une seule évaluation reste U.
- **Aucun champ de saisie dans la ligne.**

**Étiquettes** : le composant `LabelTag` existant sert aussi pour « À vérifier », « Hors périmètre », « Pondération inconnue » et « Rattrapage ».

**En-tête d'ECUE**
- La moyenne provisoire, ou le message de 3.1.
- « Note seuil 1/20 (fiche), effet non documenté » (D8).
- La coche de garantie de 3.3.

**Fenêtre de détails** (élément `<dialog>` natif) : une feuille en bas d'écran sur mobile, une fenêtre centrée sur ordinateur, avec focus piégé, touche Échap et bouton « Fermer ». Elle contient, quand l'information existe :
- l'intitulé officiel, le code court, la description officielle, la pondération et la source (fiche, page) ;
- la note actuelle, le code Auriga, la provenance (import Auriga, correction, saisie), le statut et la qualité du rattachement ;
- **Objectif 10/20** : la note nécessaire avec son hypothèse en une phrase, la fourchette 0/20 – 20/20 si d'autres évaluations restent, ou la raison pour laquelle le calcul est impossible ;
- **Simuler** : un champ « Note envisagée » et un bouton « Effacer la simulation », plus la ligne « Moyenne avec tes simulations » ;
- pour une proposition (OBM, NUM), la question « Cette note Auriga correspond-elle à cette évaluation ? » avec Oui / Non.

**Autres éléments**
- Les notes Auriga non rattachées (MECA `EXA_2`, lignes inconnues) apparaissent sous leur ECUE avec l'étiquette « À vérifier », hors calcul.
- Les lignes PA sont dans un bloc replié « Hors périmètre (parcours PA) ».
- Le formulaire d'ajout manuel est **replié derrière un bouton « Ajouter une note »** (B6). Les saisies manuelles libres restent dans « Autres notes ».
- Tout est disponible en français et en anglais. Les textes des fiches restent en français dans les deux langues ; en anglais, un intitulé générique traduit (« Exam », « Homework ») les accompagne.

### 5.3 Import

- Il n'y a plus de choix de parcours : PC est imposé. Les lignes PA sont listées « Hors périmètre (parcours PA) » et ne sont jamais rattachées.
- Chaque ligne montre la qualité de son rattachement (2.3). Les propositions sont **décochées par défaut** et demandent une confirmation explicite.
- Le résumé d'import indique le nombre de simulations remplacées.

## 6. Réimport

Le principe de `diffImport` ne change pas : aucune suppression, corrections manuelles protégées, historique journalisé. S'y ajoutent :
- le rattachement officiel est recalculé à chaque import ;
- les simulations remplacées sont supprimées dans la même transaction (4.2) ;
- une décision de l'étudiant n'est jamais écrasée.

## 7. Migration et sauvegardes

**Dexie v3**
- Ajoute les tables `linkDecisions` et `simulations`, vides.
- Ne modifie, ne supprime aucune ligne existante et n'ajoute aucun événement.
- Le parcours enregistré dans `meta` reste en place.

**Sauvegarde JSON v3**
- Ajoute `simulations` (tableau séparé, chaque entrée porte `kind: "simulation"`), `linkDecisions` et `referentialVersion`.
- Les sauvegardes v1 et v2 restent lisibles : les tableaux manquants sont vides par défaut.
- La restauration valide tout avant d'écrire, comme aujourd'hui, puis applique 4.2.
- Une simulation ne peut pas être restaurée dans `assessments` : les schémas sont distincts.

**Vérification avant/après**
- Test automatique sur un jeu synthétique représentatif : lignes Auriga, saisies manuelles, corrections, intitulés personnalisés, historique, scénarios, parcours PA enregistré.
- Après la montée de version, les éléments suivants doivent être strictement identiques : nombres d'évaluations, de notes réelles, de corrections, d'événements, de scénarios, d'intitulés personnalisés ; ids ; contenu de `meta`.
- En cas d'écart, la transaction est annulée.

Aucune migration n'est exécutée sur des données réelles pendant le développement.

## 8. Tests prévus

### Moteur

**Référentiel**
- 22 ECUE, 46 évaluations documentées et 2 évaluations IAG à pondération `null`.
- Sommes à 100 % pour les 18 ECUE complètes (22 − IAG − MECA − 2 SAÉ CDSF).
- Égalité avec le JSON de la documentation.

**Rattachement** (fixture synthétique : mêmes codes et coefficients que l'export réel, notes inventées)
- Chaque ligne obtient le statut de la matrice : 16 `confirmed`, 1 `twin_order` (OAC), 3 `proposed` (OBM ×2, NUM), 1 `contradiction` (MECA), 4 `out_of_scope`.
- Deux lignes visant une même clé.
- Une décision portant sur une autre version du référentiel est ignorée.

**Moyenne provisoire**
- Elle ignore les simulations, les rattrapages et les notes non rattachées.
- Pour MECA, elle exclut `EXA_2` et nomme l'exclusion.
- Pour IAG, elle est indisponible (`null` + motif), même avec des notes.
- Pour CDSF, aucun calcul.

**Garantie**
- Assurée seulement pour une ECUE complète avec M_min ≥ 10.
- Jamais pour IAG, MECA, CDSF, une ECUE avec VA/NV, ni avec des simulations seules.
- Aucune fonction de garantie au niveau UE ou semestre.
- Le cas « Piloter » reproduit en synthétique (ADP à 10 % seulement) ne donne aucune garantie, ni pour ADP ni pour l'UE.

**Note nécessaire**
- Toutes les évaluations notées ; une seule restante ; plusieurs restantes (valeur uniforme et fourchette).
- Rattrapage à 0 % : aucun calcul.
- Pondération inconnue ; contradiction ; VA/NV.
- Déjà atteint (x ≤ 0) ; inatteignable (x > 20, sans plafonnement).
- Simulation à 0 et à 20 ; plusieurs simulations ; scénario devenu impossible après modification.
- Exemple 5,5 ; arrondi vers le haut.

### Web

**Migration et sauvegardes**
- Migration v2 → v3 avec comparaison avant/après.
- Sauvegarde et restauration v1, v2 et v3.

**Simulations**
- Les simulations ne sont jamais écrites dans `assessments` ni dans `gradeEvents` (comptage avant/après).
- Suppression immédiate à l'import pour un rattachement automatique ; conservation pour un rattachement proposé ou contradictoire.
- Suppression immédiate à la confirmation ; conservation au rejet.
- Atomicité : une erreur simulée pendant la transaction ne laisse ni note sans suppression ni suppression sans note.
- Restauration d'une sauvegarde contenant une simulation déjà remplacée.
- « Effacer mes simulations » ne touche qu'à `simulations`.

**Autres**
- Réimport.
- Intitulé personnalisé prioritaire.
- Libellés en français et en anglais.

### Navigateur (`smoke.mjs` étendu)

- Le tableau de bord n'affiche ni « À viser », ni garantie d'UE, ni statut de semestre « non atteignable » ou « validé ».
- Mes notes est compacte et ses lignes n'ont aucun champ de saisie.
- La fenêtre de détails est utilisable au clavier (ouverture, Échap, retour du focus).
- La simulation affiche sa note nécessaire.
- Vérification sur ordinateur et sur mobile (375 px), en français et en anglais.

### Outillage

- Correction de `apps/web/vitest.config.mts` (`fileURLToPath`) pour que les tests passent aussi dans un chemin avec espace.
- Les 200 tests existants sont conservés. Ceux qui testent `ueAim`, « À viser » et la validation de semestre seront adaptés ou retirés, et la liste en sera donnée dans le rapport final.

## 9. Critères d'acceptation de l'implémentation future

L'implémentation sera acceptée si et seulement si :

1. Les 22 ECUE S1 PC et leurs évaluations s'affichent dans Mes notes depuis le référentiel, y compris celles absentes d'Auriga, sans aucune ligne ajoutée dans `assessments`.
2. Les pondérations affichées sont celles des fiches. Celles d'IAG sont « Pondération inconnue », et aucune n'est normalisée.
3. Les 21 lignes PC de la fixture synthétique ont exactement le statut de rattachement de la matrice ; les 4 lignes PA sont « Hors périmètre ».
4. Aucune note proposée, contradictoire ou inconnue n'entre dans un calcul avant confirmation.
5. « 10/20 déjà assuré » n'apparaît que sur des ECUE complètes avec M_min ≥ 10, toujours avec la mention de 3.3. Il n'apparaît jamais au niveau d'une UE ou du semestre, et jamais pour IAG, MECA ou CDSF.
6. Aucun « À viser » ni aucun statut « non atteignable » ou « validé » d'UE ou de semestre ne subsiste.
7. La note nécessaire respecte 3.4 : valeur, hypothèse en clair, fourchette si plusieurs évaluations restent, aucun plafonnement silencieux. Elle donne 5,5 sur l'exemple du cahier des charges.
8. Une simulation ne modifie ni `assessments` ni `gradeEvents`, s'affiche « Simulée », et se supprime immédiatement et atomiquement selon 4.1.
9. La migration v3 laisse strictement identiques les données existantes (7) ; les sauvegardes v1, v2 et v3 se restaurent ; une sauvegarde v3 identifie les simulations comme telles.
10. Aucun choix ni aucune mention PA dans l'interface étudiante ; les anciennes valeurs `track:*` restent dans `meta`.
11. Tous les tests (anciens adaptés et nouveaux) et `typecheck` passent ; le test navigateur passe sur ordinateur et mobile, en français et en anglais. Le rapport final distingue les niveaux DOCUMENTÉ, COHÉRENT, VÉRIFIÉ TECHNIQUEMENT et VALIDÉ OPÉRATIONNELLEMENT.
12. Rien n'est poussé ni déployé.

## 10. Risques

| Risque | Parade |
|---|---|
| Les fiches changent en cours d'année | Référentiel versionné ; décisions liées à la version ; rapprochement transactionnel au changement de version |
| Le rang Auriga (`_1`, `_2`) ne suit pas l'ordre des fiches | Il n'est jamais utilisé seul, seulement pour OAC (évaluations identiques) |
| Un étudiant confirme une mauvaise proposition | Décision annulable dans les détails. Une simulation déjà supprimée n'est pas recréée (voir Q3) |
| Les seules données réelles sont celles de Romain | Aucune migration n'est testée sur ses données réelles, seulement sur des copies synthétiques |

## 11. Modifications depuis la version 1

| Section | Avant (v1) | Après (v2) | Décision |
|---|---|---|---|
| 1 | — | Principes 5 (garantie seulement par ECUE) et 6 (périmètre S1 PC) ajoutés | B1, D1 |
| 2.2 | `simulations` avec `supersededAt`, `supersededBy` | Champs supprimés ; ajout de `meta.referential:S01` | B5 |
| 3.1 | Liste de cas non calculables | Tableau par ECUE de ce qui est calculé ou non (MECA, IAG, CDSF, VA/NV) | 2.2 |
| 3.2 | Moyenne provisoire calculée aussi pour IAG et MECA | IAG : « Moyenne indisponible — pondérations inconnues » ; MECA : restreinte aux évaluations fiables, exclusions nommées ; formule B2 écrite | B2, 2.2 |
| 3.3 | Garantie ECUE **et UE** | Garantie et inatteignabilité **ECUE seulement** ; aucun statut d'UE ou de semestre | B1, 2.1 |
| 3.5 | Saisie dans les détails (proposée) | Saisie dans les détails (validée) ; pas de simulation sur une ECUE non complète | B4 |
| 4 | Simulation marquée remplacée, purge après 30 jours | Suppression immédiate dans la même transaction ; conservation si proposé, contradictoire, rejeté ; transactions détaillées | B5, 2.3 |
| 5.1 | Ligne « 10/20 déjà assuré » sur la carte d'UE ; « non atteignable » dans la carte semestre | Coche par ECUE seulement ; moyenne d'UE « indicative » ; carte semestre informative ; ligne de rattrapage retirée | B1, 2.1 |
| 5.2 | Formulaire replié proposé | Validé ; aucun champ dans les lignes | B4, B6 |
| 8 | Tests v1 | Tests ajoutés : absence de garantie UE, atomicité, rejet, restauration avec simulation remplacée, IAG sans moyenne, exclusions MECA | — |
| 9 | — | Critères d'acceptation | demandé |
| 10 (ancienne) | Questions B1–B6 | Tranchées ; remplacées par les questions restantes (12) | — |

## 12. Questions encore ouvertes

Seuls ces points demandent encore ton avis. Le reste est tranché.

| # | Question | Recommandation |
|---|---|---|
| **Q1** | Afficher **au niveau ECUE** « 10/20 n'est plus atteignable avec les notes réelles » (M_max < 10, ECUE complète) ? La formule est validée (B2), mais l'existence de rattrapages rend l'affirmation sensible | Oui, avec la même mention « pas une décision officielle » et la phrase « des rattrapages peuvent exister » |
| **Q2** | Lors d'une mise à jour du référentiel, autoriser au premier chargement une transaction automatique qui rapproche les rattachements et supprime les simulations devenues remplacées (4.2) ? C'est la seule écriture qui ne suit pas une action de l'étudiant | Oui. Sans cela, une simulation pourrait coexister avec une vraie note rattachée |
| **Q3** | Si l'étudiant annule une confirmation après coup, la simulation supprimée n'est pas recréée | Ne pas la recréer : la vraie note existe, l'étudiant peut resimuler en un geste |
| **Q4** | Notes OBM et NUM proposées mais pas encore confirmées : visibles avec « À vérifier », exclues de la moyenne provisoire | Comme indiqué (conforme à D5 et D6) |

Réserves académiques qui demeurent, sans décision attendue maintenant : pondérations d'IAG, contradiction MECA (à confirmer par le référent), notation de la SAÉ CDSF, sens de la note seuil, règle des rattrapages, formule de la moyenne d'UE (indicative), absence de toute fiche S2.

## 13. Décisions Q1–Q4 et écarts d'implémentation (2026-12-13)

Q1 à Q4 ont été acceptées par Romain telles que recommandées (section 12), avec ces précisions : Q1 affiche « 10/20 n'est plus atteignable avec tes notes réelles. » puis « Hors éventuels rattrapages ou dispositifs particuliers non pris en compte. » ; Q4 affiche les propositions avec l'étiquette « À confirmer ».

Écarts entre cette conception et le code livré :

| Point | Conception | Implémenté | Raison |
|---|---|---|---|
| Clé de `linkDecisions` | `aurigaCode` | `assessmentId` + empreinte (`fingerprint`) de l'évaluation | Une même table sert aux lignes importées (id = code Auriga complet) et aux saisies manuelles rattachées par l'étudiant ; l'empreinte empêche qu'une décision soit transférée si la fiche change |
| `codePatterns` | Complétés | Inchangés | Le rattachement lit `officialCode` dans le référentiel ; les motifs ne servent plus qu'aux semestres sans référentiel |
| Valeurs non numériques (VA, NV, ABI) | Non précisé | `meta["auriga:rawValues"]` (id → valeur brute) ; la ligne garde `grade: null` | Aucun changement de forme de `assessments` |
| Saisie manuelle | Non précisé | Comptée seulement si l'étudiant la rattache à une évaluation officielle sans résultat (détails de la note) | Ne jamais déduire un rattachement |
| Test web avec chemin à espace | `vitest.config.mts` à corriger | Corrigé (`fileURLToPath`) | Les tests tournent depuis `D:\developpement\…` |
