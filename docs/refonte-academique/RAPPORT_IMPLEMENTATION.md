# Rapport d'implémentation — EPIGRADES-ACADEMIC-REFORM-01 (phase C)

Date : 13/12/2026. Branche locale `refonte-academique`. Périmètre : semestre 1, parcours PC.

Légende utilisée dans ce rapport :
- **Documenté** : décrit dans `CONCEPTION_TECHNIQUE.md` v2 ;
- **Implémenté** : présent dans le code commité ;
- **Testé techniquement** : couvert par un test automatique exécuté et réussi ;
- **Validé dans le navigateur** : vérifié à la main sur le build statique, avec des données synthétiques ;
- **Non vérifié** : rien de ce qui précède n'a été exécuté.

## 1. Résumé

L'application calcule maintenant à partir des **fiches ECUE officielles** du S1 PC, et plus à partir des coefficients d'Auriga.

- Chaque note Auriga est rattachée à une évaluation de la fiche :
  - automatiquement quand le code et la pondération sont identiques ;
  - après confirmation de l'étudiant pour OBM et NUM ;
  - jamais pour MECA (contradiction), PA (hors périmètre) ou CDSF (information seulement).
- Les **simulations** sont stockées à part. Elles ne touchent jamais aux notes ni à l'historique. Elles disparaissent quand la vraie note est rattachée.
- Le tableau de bord ne montre plus d'objectif d'UE ni de statut de semestre. Il affiche :
  - des moyennes d'UE **indicatives** ;
  - deux statuts au niveau ECUE seulement : « 10/20 déjà assuré » et « 10/20 n'est plus atteignable avec tes notes réelles » (Q1).
- « Mes notes » est compacte : une ligne par évaluation officielle, et une fenêtre de détails pour la fiche, le rattachement, la note nécessaire et la simulation.

Vérifications :
- tests du moteur : **200/200** ;
- tests web : **64/64** ;
- typecheck et lint : réussis ;
- build statique : réussi ;
- contrôle dans le navigateur : fait.

Deux commits locaux, **aucun push, aucun déploiement**.

## 2. Architecture

```
packages/engine (TypeScript pur, sans état)
  curricula/2627-S01-PC-evaluations.ts   référentiel S1 PC (copie du JSON documentaire)
  curricula/referentials.ts              getReferential(semestre) — S01 seulement
  official.ts                            linkAuriga, resolveLinks, computeEcue, requiredFor,
                                         indicativeUEAverage, replacedSimulationKeys
apps/web
  storage/official.ts                    simulations, décisions, reconcileInTransaction, syncReferentials
  storage/repository.ts                  import, saisie, sauvegarde v3 (même transaction que le rapprochement)
  features/official.ts                   semesterOfficialView : vue calculée pour l'interface
  features/useOfficialData.ts            lecture IndexedDB réactive (useLiveQuery)
  components/OfficialGrades.tsx          sections ECUE, fenêtre de détails, simulation, proposition
```

Principes appliqués :
- les évaluations officielles sont **dérivées** du référentiel à l'affichage, jamais écrites dans IndexedDB (B3) ;
- toute écriture qui touche une note et une simulation passe par **une seule transaction Dexie**.

## 3. Fichiers

**Créés**
- `packages/engine/src/curricula/2627-S01-PC-evaluations.ts`
- `packages/engine/src/curricula/referentials.ts`
- `packages/engine/src/official.ts`
- `packages/engine/test/official.test.ts`
- `apps/web/src/storage/official.ts`
- `apps/web/src/features/official.ts`
- `apps/web/src/features/officialLabels.ts`
- `apps/web/src/features/useOfficialData.ts`
- `apps/web/src/components/OfficialGrades.tsx`
- `apps/web/test/official.test.ts`
- `docs/refonte-academique/RAPPORT_IMPLEMENTATION.md` (ce fichier)

**Modifiés**
- `packages/engine/src/index.ts` : exports.
- `apps/web/src/storage/db.ts` : version 3.
- `apps/web/src/storage/schema.ts` : sauvegarde v3.
- `apps/web/src/storage/repository.ts` : import, saisie, suppression, sauvegarde et restauration.
- `apps/web/src/app/page.tsx` : tableau de bord.
- `apps/web/src/app/grades/page.tsx` : Mes notes.
- `apps/web/src/app/import/page.tsx` : PC imposé, badges de rattachement, cases de confirmation.
- `apps/web/src/app/settings/page.tsx` : « Effacer mes simulations ».
- `apps/web/src/components/AppShell.tsx` : rapprochement au chargement (Q2).
- `apps/web/src/components/ui.tsx` : composant `Sheet`.
- `apps/web/src/i18n/messages.ts` : environ 120 clés FR/EN.
- `apps/web/vitest.config.mts` : alias via `fileURLToPath`, pour les chemins avec espaces.
- `apps/web/test/migration.test.ts`, `apps/web/test/import.test.ts` : adaptés (section 9).
- `docs/refonte-academique/CONCEPTION_TECHNIQUE.md` : v2, plus §13 (écarts).
- `docs/refonte-academique/DECISIONS_EN_ATTENTE.md`
- `docs/refonte-academique/HANDOFF.md`

**Supprimés** : aucun fichier.

Code conservé mais plus utilisé par l'interface : `aimSummary.ts`, `ueAim` et `semesterValidation`. Leurs tests restent et passent.

## 4. Modèle de données

IndexedDB `epigrades`, Dexie **version 3**.

| Table | Changement |
|---|---|
| `assessments`, `gradeEvents`, `imports`, `goals`, `scenarios` | **Aucun** (forme, ids, contenu) |
| `simulations` (nouvelle) | `{ officialKey, grade, createdAt, updatedAt, referentialVersion }`, clé `officialKey` |
| `linkDecisions` (nouvelle) | `{ assessmentId, officialKey, decision, fingerprint, referentialVersion, at }`, clé `assessmentId` |
| `meta` | Ajout de `referential:S01` (version rapprochée) et `auriga:rawValues` (VA/NV/ABI bruts) ; `track:*` n'est plus écrit ni lu, une valeur existante est conservée |

Sauvegarde JSON **v3** :
- ajout de `simulations` (chaque objet porte `kind: "simulation"`), `linkDecisions` et `referentialVersion` ;
- les sauvegardes v1 et v2 sont acceptées ;
- une simulation sans marqueur fait rejeter toute la sauvegarde ;
- la version 4 ou plus est rejetée.

## 5. Règles de calcul

Toutes les règles ci-dessous sont **implémentées et testées techniquement** (`packages/engine/test/official.test.ts`).

- **Moyenne provisoire** = Σp·n / Σp, sur les seules évaluations à note réelle rattachée (B2, D14).
  - Une note absente, VA, NV ou ABI n'est jamais 0.
  - Un rattrapage à 0 % (PET#4, CB#1) est exclu.
  - Aucun arrondi interne.
- **Bornes** :
  - M_min = Σ_R p·n/100 ;
  - M_max = M_min + 20·Σ_{U∪S} p/100.
- **Statuts au niveau ECUE seulement** (B1) :
  - M_min ≥ 10 → « 10/20 déjà assuré » ;
  - M_max < 10 → message Q1, accompagné de « Hors éventuels rattrapages ou dispositifs particuliers non pris en compte. Ce n'est pas une décision officielle. »
  - Uniquement pour une ECUE complète ; jamais pour MECA, IAG ou CDSF.
- **Note nécessaire** (objectif 10, D12) :
  - une seule évaluation restante : valeur unique, arrondie **vers le haut** au centième ;
  - plusieurs évaluations restantes : note uniforme et fourchette (« autres à 20 » / « autres à 0 »), D13 ;
  - aucun plafonnement : au-delà de 20, impossible ; à 0 ou moins, déjà atteint.
- **ECUE non calculables** :
  - MECA : moyenne restreinte aux évaluations fiables, exclusions nommées ;
  - IAG : « Moyenne indisponible — pondérations inconnues » ;
  - CDSF : information seulement ;
  - VA/NV : pas de note nécessaire.
- **Moyenne d'UE** : indicative seulement (moyenne des ECUE pondérée par les coefficients). Aucune garantie ni aucun statut d'UE ou de semestre.

**Validé dans le navigateur** (export synthétique, notes inventées) :
- DP : moyenne provisoire 13,5 ; note nécessaire 7,67 (calcul à la main : 540 + 60x = 1000) ; avec une simulation à 12, 12,6.
- CAML : 8,4, toutes notes connues, message Q1 affiché.
- TAA, MDT, GDG : coche « déjà assuré ».

## 6. Simulations

Tout ce qui suit est **implémenté et testé techniquement** ; la saisie et l'effacement sont **validés dans le navigateur**.

- La saisie se fait dans la fenêtre de détails (B4). Elle est refusée :
  - hors de 0–20 ;
  - sur une ECUE non complète ;
  - sur un rattrapage ;
  - sur une évaluation qui a déjà un résultat réel.
- Les simulations n'apparaissent jamais dans `assessments`, `gradeEvents`, ni dans la moyenne provisoire.
- Une ligne « Moyenne avec tes simulations » s'affiche séparément.
- **Suppression immédiate** (B5) dans la **même transaction** que l'écriture de la vraie note :
  - import d'une note rattachée de façon fiable ;
  - correction manuelle ;
  - confirmation d'une proposition ;
  - restauration d'une sauvegarde ;
  - mise à jour du référentiel.
- **Conservation** si la note est proposée, contradictoire, rejetée, ou encore sans valeur.
- Atomicité testée : un échec au milieu d'un import n'écrit ni la note ni la suppression.
- Bouton « Effacer mes simulations » dans les Paramètres.

## 7. Rattachements Auriga

**Implémenté et testé techniquement** : les 25 lignes de la matrice donnent 16 automatiques, 1 par ordre (OAC), 3 proposées (OBM ×2, NUM), 1 contradiction (MECA) et 4 PA hors périmètre.

**Validé dans le navigateur** :
- l'import affiche les mêmes nombres de badges ;
- les cases de confirmation sont décochées par défaut ;
- dans « Mes notes », OBM et NUM apparaissent « À confirmer » et sont exclus (Q4) ;
- « Oui, rattacher » fait entrer la note dans la moyenne (OBM passe à 7), tandis que OBM#2 non confirmé reste exclu ;
- « Annuler ma décision » la ressort du calcul, sans supprimer de note ni recréer de simulation (Q3).

Autres règles :
- Une décision est liée à l'empreinte de l'évaluation (`clé|code|pondération|intitulé|description`). Si la fiche change, la décision ne s'applique plus ; elle n'est jamais transférée.
- Deux notes rattachées à la même évaluation : aucune ne compte.
- Une saisie manuelle compte seulement après rattachement explicite par l'étudiant.
- Aucune correspondance n'est déduite d'une simple ressemblance des codes ou des rangs.

## 8. Migrations et contrôles

- **Dexie 2 → 3** : deux tables vides ajoutées, sans fonction d'upgrade.
  - Testé techniquement sur une copie synthétique représentative : notes Auriga, correction manuelle, ligne PA, saisies manuelles, historique, import, objectif, scénario, meta avec `track:S01 = PA` et un intitulé personnalisé.
  - Toutes les tables sont **strictement identiques** avant et après.
- **Rapprochement au premier chargement** (Q2) : une transaction, idempotente.
  - Testé : il ne supprime que les simulations remplacées et ne réécrit aucune note, aucun historique ni aucune décision.
  - Un échec n'écrit rien et affiche un avertissement (`sync.error`).
- **Données réelles de Romain** : aucune migration n'a été lancée sur ses données par mes soins. L'export réel n'a jamais été lu pendant cette phase ni copié dans une fixture.
  - Incident à signaler : Romain testait l'aperçu local (`127.0.0.1:4173`) en même temps que moi. Un de mes imports de test synthétique s'est appliqué à cette base locale de navigateur.
    - Il n'a modifié aucune note : 0 ajoutée, 0 mise à jour.
    - Il a ajouté une entrée d'import et une décision de confirmation OBM. J'ai supprimé cette décision aussitôt.
    - L'entrée d'import « synthetic.csv » reste dans son historique d'imports de ce navigateur.
    - Les tests suivants ont été faits sur un autre port (`4174`), donc sur une base séparée.
    - Il ne s'agit pas du site public.

## 9. Tests exécutés

Commandes lancées avec `corepack pnpm`, le 13/12/2026 :

| Commande | Résultat |
|---|---|
| `--filter @epigrades/engine test` | **9 fichiers, 200 tests réussis** (dont 46 dans `official.test.ts`) |
| `--filter @epigrades/web test` | **8 fichiers, 64 tests réussis** (dont 18 dans `official.test.ts`) |
| `-r typecheck` | Moteur et web : réussis, sans erreur. L'erreur `LayoutProps` vue avant le premier build n'apparaît plus une fois les types Next générés par `next build`. |
| `--filter @epigrades/web lint` | 0 erreur, 0 avertissement |
| `--filter @epigrades/web build` | Export statique réussi, 5 routes |

Tests adaptés, avec leur raison :
- `migration.test.ts` :
  - `db.verno` vaut maintenant 3 (au lieu de 2) ;
  - la sauvegarde exportée est en `schemaVersion` 3 ;
  - le test de rejet d'une version future utilise 4, puisque 3 est désormais connue.
- `import.test.ts` :
  - l'import n'écrit plus le parcours (D11) : le test vérifie que `track:S01` n'est pas créé ;
  - le second test vérifie qu'une ancienne valeur `PA` est conservée et qu'un plan PA rattache les lignes sans toucher aux notes.
- Aucun test n'a été supprimé.

Contrôle manuel dans le navigateur intégré (build statique, export synthétique de 25 lignes, base séparée) :
- import et badges ;
- tableau de bord, sans « À viser » ni statut d'UE ou de semestre ;
- « Mes notes » sans aucun champ de saisie dans les lignes ;
- fenêtre de détails : ouverture au clavier (Entrée), fermeture par Échap avec retour du focus ;
- simulation ;
- proposition OBM : confirmation puis annulation ;
- largeur 375 px : fenêtre en bas d'écran, pas de défilement horizontal ;
- passage en anglais.

Deux défauts trouvés pendant ce contrôle, corrigés avant le commit :
- l'étiquette « Pondération inconnue » était affichée deux fois sur IAG ;
- une proposition confirmée affichait encore la question Oui/Non.

## 10. Tests non exécutés, et pourquoi

- **`apps/web/e2e/smoke.mjs`** : non exécuté.
  - Il décrit l'ancienne interface (« À viser », choix PC/PA, sauvegarde v2, formulaire toujours visible).
  - Playwright n'est pas installé dans cette copie de travail.
  - Je ne l'ai pas réécrit sans pouvoir le lancer : il reste à adapter.
- **Données réelles** : aucun calcul n'a été vérifié sur ton vrai export, comme demandé. Il faudra le réimporter toi-même pour comparer avec Auriga.
- **Navigateurs autres que celui intégré** (Safari, Firefox, mobile réel) : non vérifiés.
- **Lecteur d'écran** : non vérifié. Les étiquettes ARIA sont posées, mais les boutons FR/EN de la langue n'ont pas de nom accessible ; c'est un défaut antérieur, non corrigé ici.

## 11. Limites

- S1 PC seulement. Le S2 affiche les anciennes moyennes (coefficients Auriga), avec la mention « pas de fiche officielle ».
- Pondérations d'IAG inconnues : aucun calcul. Contradiction MECA : à confirmer par le référent pédagogique.
- Sens de la note seuil non documenté : affichée en information seulement. Règle des rattrapages inconnue : exclus.
- La moyenne d'UE est une indication. Les règles de validation d'UE et de semestre ne sont pas confirmées par la scolarité.
- Les textes des fiches restent en français en mode anglais (ce sont des citations), seul le type d'évaluation est traduit (D10).
- Le rattachement d'une note manuelle se fait seulement vers une évaluation encore sans résultat de la même ECUE.

## 12. Commits

| Hash | Message | Contenu |
|---|---|---|
| `653c028` | Academic reform phase C (engine): S1 PC evaluation referential, Auriga links, ECUE calculations | 5 fichiers moteur : référentiel, rattachement, calculs, 46 tests |
| `8e8342b` | Academic reform phase C (web): local storage v3, compact "My grades", details sheet, simulations | 19 fichiers web : stockage v3, interface, i18n, 18 nouveaux tests, 2 fichiers de tests adaptés, config vitest |
| commit suivant (docs) | Academic reform phase C (docs): implementation report, design v2 with Q1–Q4 and deviations | Ce rapport, `CONCEPTION_TECHNIQUE.md` v2 et §13, `DECISIONS_EN_ATTENTE.md`, `HANDOFF.md` |

Les commits antérieurs de la mission sont `eb0d69b` (phase A) et `156f5a0` (phase B v1), sur la base `origin/main` `4e56723`.

## 13. État Git final

Branche `refonte-academique`, 5 commits en avance sur `origin/main`, aucun suivi distant (jamais poussée). L'arbre de travail est propre après le commit de documentation. Le dossier `apps/web/out` (build) est ignoré par Git.

## 14. Confirmation

**Aucun push, aucune pull request, aucun merge et aucun déploiement n'ont eu lieu.**

Aucune modification n'a été faite :
- à Cloudflare ou au DNS ;
- au site public ;
- à un service externe.

Aucune donnée personnelle n'a été envoyée à l'extérieur. Les serveurs utilisés pour la vérification étaient locaux (`127.0.0.1`).

## 15. Correctif du 13/12/2026 : doublons d'évaluations et couleurs du tableau de bord

### Cause exacte des doublons

Les lignes de « Mes notes » étaient construites en deux temps.
1. Une ligne par évaluation de la fiche, toujours affichée.
2. Une ligne en plus pour chaque note Auriga **non comptée** (`notCounted`) : propositions OBM et NUM non confirmées, contradiction MECA.

Une note Auriga qui représentait une évaluation de la fiche sans être encore comptée apparaissait donc deux fois :
- une fois sous l'intitulé officiel, vide ;
- une fois sous l'intitulé générique « Examen n », avec la note.

Les calculs n'étaient pas faussés, puisque ces notes n'étaient comptées nulle part. Le défaut était un doublon d'affichage.

### Corrections

- **Moteur** (`packages/engine/src/official.ts`) :
  - le rattachement donne pour chaque ligne Auriga la place qu'elle représente (`placement`) ;
  - `computeEcue` pose la note en attente **sur l'évaluation officielle** (`pending`) au lieu d'en faire une ligne à part ;
  - seules les notes sans place (rejetées, inconnues, ou dont la place est déjà prise) gardent leur propre ligne « À vérifier » (`unplaced`) ;
  - « n à venir » ne compte plus les évaluations qui ont déjà une note en attente ;
  - aucune règle de calcul n'a changé.
- **OBM** :
  - pour une proposition, l'étudiant peut désigner l'évaluation **jumelle stricte** (même code EXA, même pondération 20 %) : bouton « Non, c'est « Contrôle de cours (30 min) » » ;
  - aucune autre évaluation n'est proposée ;
  - la note ne compte qu'après ce choix explicite.
- **MECA** :
  - `CN_PC_MECA_EXA_2` est affiché sur le **second examen** de la fiche (rang 2 parmi les deux EXA), avec l'étiquette « Pondération contradictoire » ;
  - dans les détails : « Auriga indique 40 % et la fiche officielle 45 % » ;
  - la note n'est comptée nulle part, et l'ECUE reste sans garantie ni note nécessaire (D3).
- **Tableau de bord** :
  - les textes « 10/20 déjà assuré », « n'est plus atteignable » et leurs explications sont retirés des cartes ;
  - la note de l'ECUE est verte si le 10/20 est assuré, rouge s'il est inatteignable, blanche sinon ;
  - la couleur vient de `ecueTone()` du moteur : notes réelles seulement, toujours neutre si l'ECUE n'est pas calculable de façon fiable (MECA, IAG, CDSF, VA/NV, S2) ;
  - l'ancienne règle visuelle « rouge si moins de 10 » n'est plus appliquée aux ECUE.
  - Non modifié : « Mes notes » et la fenêtre de détails affichent toujours les phrases Q1.

Fichiers modifiés :
- `packages/engine/src/official.ts`
- `packages/engine/test/official.test.ts`
- `apps/web/src/components/OfficialGrades.tsx`
- `apps/web/src/app/page.tsx`
- `apps/web/src/i18n/messages.ts`
- `apps/web/test/official.test.ts`

Aucune donnée stockée n'est modifiée : le correctif ne touche que la façon dont les données sont rapprochées à l'affichage.

### Tests

| Commande | Résultat |
|---|---|
| tests moteur | **207 réussis** (7 nouveaux) |
| tests web | **65 réussis** (1 nouveau) |
| typecheck moteur et web | réussi |
| lint web | 0 erreur, 0 avertissement |
| build statique | réussi |

Test adapté :
- « a decision is never moved » acceptait auparavant seulement l'évaluation proposée ;
- il vérifie maintenant qu'une confirmation sur le jumeau strict d'OBM est acceptée et qu'une confirmation sur l'épreuve écrite à 60 % est refusée.

Contrôle dans le navigateur, sur une base synthétique séparée (port 4174) :
- OBM et MECA ont chacun 3 lignes, plus aucune ligne en double ;
- le choix « Non, c'est … » rattache EXA_1 au contrôle de cours puis EXA_2 au QCM : moyenne (20×10 + 20×7 + 60×9)/100 = 8,8 ;
- couleurs vertes (TAA, MDT, GDG, PET, NUM), rouges (CAML, OBM) et blanches (dont MECA, IAG, CDSF) ;
- une simulation à 20 sur DP ne change pas sa couleur ;
- aucun débordement à 375 px ;
- couleurs identiques en anglais.

### Correspondances restant à vérifier

- **OBM** : tu indiques « Examen 1 = Contrôle de cours » et « Examen 2 = Épreuve écrite ». Les documents ne permettent pas de valider la seconde :
  - dans ton export, `OBM_EXA_2` a un coefficient de **20** ;
  - l'épreuve écrite vaut **60 %** sur la fiche ;
  - `OBM_EXA_3` (coefficient 60) y est déjà rattaché automatiquement.
  
  Je n'ai donc appliqué aucune correspondance OBM à tes données. Si Examen 1 est le contrôle de cours, Examen 2 (20 %) serait le QCM : tu peux le confirmer toi-même avec le bouton « Non, c'est … ».
- **MECA** : le placement de `EXA_2` sur le second examen se fait par le rang du code. Les deux examens de la fiche sont identiques (Examen, 45 %), donc ce choix ne change aucun calcul. La pondération 40 % / 45 % reste à confirmer par le référent pédagogique.
- **NUM `EXA_1`** (10 %, code EXA alors que la fiche indique DMA) : toujours « À confirmer », inchangé.

## 16. Correctif du 13/12/2026 : intitulés longs et rattrapages

### Correspondances officielles retenues (vérifiées dans `PET.pdf` et `C.pdf`, page 1, colonne « Évaluations »)

| ECUE | Fiche : code · intitulé · pondération | Texte sous l'intitulé | Ligne Auriga | Intitulé affiché |
|---|---|---|---|---|
| PET | FAF · Face à face d'évaluation · 20 % | « TP en condition d'exam » | `PR_PET_FAF` (20) | TP en condition d'exam |
| PET | EXO · Exercices · 20 % | Paragraphe de 371 caractères (« La première section de chaque TP… ») | `PR_PET_EXO` (20) | **Exercices** |
| PET | EXF · Examen final · 60 % | « Examen en salle machine d'évaluation de l'ensemble des AAVs de l'ECUE » | `PR_PET_EXF_1` (60) | **Examen final** |
| PET | EXF · Examen final · 0 % | « Examen de rattrapage » | aucune | masqué |
| C | EXA · Examen · 0 % | « Examen de rattrapage » | aucune | masqué |
| C | EXO · Exercices · 20 % | même paragraphe de 371 caractères | — | **Exercices** |
| C | EXF · Examen final · 60 % | « Examen en salle machine… » | — | **Examen final** |
| C | EXA · Examen · 20 % | « TP en condition d'exam » | — | TP en condition d'exam |

**Hypothèse non retenue.** Tu pensais que le long texte pouvait correspondre à « TP en condition d'examen ». Les fiches montrent que non : ce paragraphe est la description officielle de l'évaluation **Exercices** (EXO, 20 %), qui correspond à `PR_PET_EXO` (code et pondération identiques). « TP en condition d'exam » est une **autre** évaluation de 20 % : FAF dans PET, EXA dans C. Aucun rattachement n'a été modifié : il n'était pas erroné, seul l'intitulé affiché l'était.

### Correction des intitulés

Règle générale, appliquée à toutes les ECUE (`apps/web/src/features/officialLabels.ts`) :
- l'intitulé principal d'une ligne est, dans l'ordre :
  1. l'intitulé personnalisé ;
  2. le texte de la fiche **s'il est un titre court** (40 caractères au plus, sans phrase) ;
  3. sinon l'intitulé officiel (« Exercices », « Examen final »).
- La description complète reste affichée dans la fenêtre de détails, inchangée.
- Aucun intitulé n'a été inventé : seuls des textes de la fiche sont affichés.

Sur les 49 évaluations du référentiel, seules 4 étaient concernées : EXO et EXF de PET et de C. Toutes les autres lignes gardent leur titre court actuel (par exemple « Contrôle de cours (30 min) »). Un test vérifie qu'aucune ligne n'affiche plus de 40 caractères.

### Rattrapages

- **Masqué** : une évaluation de rattrapage (0 %) n'apparaît plus dans « Mes notes » si aucune ligne réelle ne la représente.
- **Affiché** dans deux cas :
  - Auriga publie le rattrapage (rattaché par code et pondération 0) ;
  - l'étudiant y rattache une note manuelle. Le rattrapage figure désormais dans la liste du rattachement manuel.
- Le moteur garde l'évaluation, le calcul est inchangé et un rattrapage n'est jamais compté (D7). Aucune donnée n'est supprimée.

Fichiers modifiés :
- `packages/engine/src/official.ts` (`listedEvaluations`) et ses tests ;
- `apps/web/src/features/officialLabels.ts` ;
- `apps/web/src/components/OfficialGrades.tsx` ;
- `apps/web/test/official.test.ts`.

### Tests

| Commande | Résultat |
|---|---|
| tests moteur | **209 réussis** (2 nouveaux) |
| tests web | **67 réussis** (2 nouveaux) |
| typecheck moteur et web | réussi |
| lint web | 0 erreur, 0 avertissement |
| build statique | réussi |

Navigateur, sur une base synthétique séparée (port 4174) :
- PET affiche « TP en condition d'exam », « Exercices », « Examen final » ;
- le paragraphe complet est présent dans les détails ;
- C affiche les mêmes intitulés courts ;
- aucune ligne « rattrapage » sans donnée ;
- après import d'un `PR_PET_EXF_2` synthétique à coefficient 0, la ligne « Examen de rattrapage » apparaît avec l'étiquette « Rattrapage », et la moyenne PET reste 10,4.

### Incertitudes

- Le seuil de « titre court » (40 caractères, pas de phrase) est une règle de présentation. Elle ne s'applique aujourd'hui qu'aux 4 textes ci-dessus et sera à revoir si une future fiche contient un titre plus long.
- La règle de remplacement des rattrapages reste inconnue : à traiter quand un rattrapage aura lieu.

## 17. Import sans confirmation par l'élève (13/12/2026)

**Demande de Romain** : l'élève importe son CSV et toutes ses notes sont comptées tout de suite, sans rien confirmer. Les correspondances sont validées par le responsable du site, pas par l'élève.

### Ce qui change

Les correspondances ambiguës sont maintenant fixées une fois pour toutes dans le référentiel, comme « correspondances déclarées par le responsable ». Elles sont dans `packages/engine/src/curricula/2627-S01-PC-declared-links.ts`, chacune avec sa justification. À l'import, elles sont automatiques au même titre que « code et pondération identiques ».

| Ligne Auriga | Coef. | Évaluation retenue | Justification |
|---|---|---|---|
| `CN_PC_OBM_EXA_1` | 20 | OBM#2 Contrôle de cours (30 min), 20 % | ta déclaration (Examen 1 = contrôle de cours) |
| `CN_PC_OBM_EXA_2` | 20 | OBM#1 QCM (1h30), 20 % | seule évaluation à 20 % restante. L'épreuve écrite (60 %) est `OBM_EXA_3` (coef. 60). Les deux évaluations ont le même poids : l'inversion éventuelle ne change aucune moyenne. |
| `CN_PC_OBM_EXA_3` | 60 | OBM#3 Épreuve écrite, 60 % | inchangé (code et pondération identiques) |
| `PR_NUM_EXA_1` | 10 | NUM#1 Devoir maison (Tests Moodle), 10 % | seule évaluation à 10 % de la fiche. Auriga la code EXA. |
| `CN_PC_MECA_EXA_2` | 40 | MECA#3 2ᵉ examen, **compté à 45 %** (fiche) | 2ᵉ examen par son rang. La fiche prime (D3). L'écart avec Auriga (40 %) est affiché dans les détails ; MECA reste sans note nécessaire ni garantie. |

Une correspondance déclarée ne s'applique que si le coefficient est celui qui a été examiné. Si Auriga change le coefficient, la ligne repasse en contrôle normal.

### Vérification sur ton export du 13/12/2026

Analyse locale, sans copie du fichier ni fixture :
- les 21 lignes du parcours PC sont rattachées automatiquement et comptées ;
- les 4 lignes du parcours PA restent hors périmètre (D11) ;
- aucune ligne n'est à confirmer, en contradiction ou inconnue ;
- aucune ECUE n'a de note non comptée ni de ligne non placée.

### Effets de bord maîtrisés

- La version servie du référentiel devient `2026-12-13.2+owner.1`. Au premier chargement, les simulations remplacées par une vraie note sont supprimées (Q2). Les notes, l'historique et les décisions ne sont pas touchés.
- Les anciennes décisions de rattachement restent en base mais ne servent plus pour les lignes Auriga. Une correspondance déclarée prime sur une décision.
- La confirmation reste possible pour les **saisies manuelles** (rattachement à une évaluation), qui ne viennent pas d'Auriga.

### Tests adaptés (à cause du changement de règle)

- **Moteur.** `getReferential("S01")` renvoie maintenant le référentiel servi : les fiches plus les correspondances. Les fiches brutes restent identiques au JSON documenté, et un test le vérifie toujours.
- **Web.**
  - Le bloc « link decisions (OBM, NUM) » devient « owner's matches and decisions ».
  - OBM, NUM et MECA sont comptés dès l'import, et cocher une case ne confirme plus rien.
  - Moyenne OBM synthétique : (20×10 + 20×7) / 40 = 8,5.
  - La confirmation et l'annulation (Q3) restent testées sur une saisie manuelle.
  - Le test de mise à jour du référentiel attend maintenant 2 simulations supprimées : celle de OBM#1 est remplacée par la note réelle.

Nouveaux tests moteur : toutes les lignes PC d'un export reprenant les codes et coefficients de ton fichier (notes inventées) sont comptées. On vérifie aussi la moyenne OBM, et MECA avec la pondération de la fiche. Une correspondance déclarée ne s'applique qu'au coefficient examiné.

Résultats : moteur 212/212, web 67/67, typecheck OK, lint 0 erreur, build OK.

## 18. Règle de déduction générale (13/12/2026)

**Règle donnée par Romain** : « toujours suivre la fiche, puis faire par déduction ». Personne n'a besoin de confirmer.

Elle est codée dans le moteur (`linkAurigaRows`). Le fichier de correspondances au cas par cas de la section 17 est maintenant vide. Il reste disponible pour corriger un cas que la règle placerait mal.

Pour chaque ECUE, l'export est lu en entier :
1. **Correspondance exacte** (code et pondération identiques à la fiche) : inchangé.
2. **Lignes restantes**, dans l'ordre Auriga (numéro, puis code) :
   - Une ligne prend une évaluation encore libre de **même pondération**. Si plusieurs sont libres, elle prend d'abord celle de même code, puis suit l'ordre de la fiche.
   - Sinon, elle prend l'évaluation de **même code** au rang Auriga, si elle est libre. La ligne est alors comptée avec la pondération de la fiche (D3), et l'écart avec Auriga est affiché dans les détails.
   - Sinon, la ligne n'est pas rattachée et reste visible « à vérifier ». Une ligne n'est jamais placée sur une évaluation déjà prise ni sur un rattrapage.

Sur ton export : les 21 lignes PC sont comptées. Les cas OBM, NUM et MECA sont **déduits** :
- OBM : EXA_1 → QCM et EXA_2 → Contrôle de cours, dans l'ordre de la fiche comme tu l'as demandé ; EXA_3 → Épreuve écrite.
- NUM : EXA_1 → Devoir maison.
- MECA : EXA_2 → 2ᵉ examen, avec un écart 40/45.

La version servie passe à `2026-12-13.2+owner.2`. La règle est une option du référentiel servi (`deduceLeftovers`). Les fiches brutes gardent l'ancien comportement, avec des propositions à confirmer : c'est pourquoi les anciens tests du moteur sur les propositions restent valables, inchangés.

Tests ajoutés :
- une ligne déduite ne prend jamais une évaluation déjà prise ni un rattrapage ;
- une 4ᵉ ligne OBM ne trouve pas de place et n'est pas comptée ;
- un type inconnu à une pondération inconnue n'est pas compté.

Résultats : moteur 212/212, web 67/67, typecheck OK, lint 0 problème, build OK.
