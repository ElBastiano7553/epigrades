# Audit initial — état réel d'EpiGrades

Mission EPIGRADES-ACADEMIC-REFORM-01 (cahier des charges V2.2), phase A, 2026-12-13. Audit en lecture seule : aucune modification du moteur, de l'interface, du stockage ou des données. Les seuls fichiers créés sont ceux de `docs/refonte-academique/`.

Légende des statuts : **PRÉSENT**, **PARTIEL**, **ABSENT**, **INCONNU**. Nature de l'information : *doc* (confirmé par la documentation), *code* (présent dans le code), *testé* (couvert par un test exécuté), *supposé*, *manquant*.

## 1. Projet de référence

| Élément | Constat |
|---|---|
| Dépôt | `github.com/ElBastiano7553/epigrades` |
| Référence | `origin/main` = **`4e56723`** (6/12/2026, fusion de la PR 2). Diffère de `32e56ef` (dernier commit applicatif) uniquement par `.github/workflows/deploy.yml` et `apps/web/public/_headers` |
| Copies locales trouvées | `D:\Claude Projets\epigrades-deploy\build-32e56ef` (clone propre, HEAD détaché sur `32e56ef`, aucune modification locale) ; `build-cf22e55` (commit antérieur) ; `site/` et les `.zip` = exports statiques compilés, pas des sources. **Aucune copie locale plus récente que GitHub.** |
| Copie de travail de cette mission | `D:\developpement\projets\epigrades`, branche locale `refonte-academique` créée depuis `4e56723`. Rien n'est poussé |
| Version déployée | `https://epigrades.pages.dev` (CHANGELOG), déployée par la CI depuis `main`. Le contenu en ligne (choix de parcours PC/PA, intitulés lisibles) correspond à `4e56723` ; le hash exact n'est pas affiché par le site : **INCONNU** au sens strict |
| Branches distantes | `main`, `claude/auriga-labels` (= `cf22e55`, déjà dans `main`), `claude/project-thread-dsybvl` (fusionnée) |

## 2. Architecture

Monorepo pnpm : `packages/engine` (TypeScript pur, aucune dépendance au DOM, au stockage ou au réseau) et `apps/web` (Next.js 16 exporté en statique, React 19, Dexie/IndexedDB, Zod). Bilingue FR/EN (`apps/web/src/i18n/messages.ts`). Pages : tableau de bord `/`, Mes notes `/grades`, Import `/import`, Paramètres `/settings`. Aucune authentification, aucun backend.

## 3. État des fonctionnalités concernées

| Fonctionnalité | Statut | Détail | Nature |
|---|---|---|---|
| Structure S1/S2 (UE, ECUE, coefficients, ECTS, notes seuils) | PRÉSENT | `curricula/2627-S01.ts`, `2627-S02.ts`, transcrits des maquettes, avec PC/PA séparés | code, testé (`curricula.test.ts`) ; maquette = doc |
| Liste officielle des évaluations par ECUE | **ABSENT** | Le moteur ne connaît que les lignes importées d'Auriga. Aucune évaluation prévue n'est connue avant d'apparaître dans Auriga | manquant |
| Pondérations officielles des évaluations | **ABSENT** | Le coefficient vient de la colonne « Coef » de l'export ; `subjectStructure` signale seulement « total < 100 » | code |
| Intitulés et descriptions officielles | PARTIEL | `labels.ts` : EXA/EXF « probables », EXO/FAF via un projet étudiant non officiel, DMA non traduit ; aucune description | code, testé |
| Association code Auriga → ECUE | PARTIEL | Par motifs d'acronymes observés (13 ECUE S1) ; DDRS, APIS, ATEXE, ATEXO, LIMA, C, BOOL inconnus ; S2 : aucun | code, testé ; désormais confirmable par les fiches |
| Association code Auriga → évaluation officielle | ABSENT | Sans objet aujourd'hui (pas de référentiel d'évaluations) | — |
| Import CSV Auriga | PRÉSENT | Parseur tolérant (`import/auriga-csv.ts`), plan d'import avec choix PC/PA et rattachements modifiables, diff de réimport protégeant les saisies manuelles | code, testé |
| Exclusion des lignes PA d'un export PC | PRÉSENT | Classées `other_track`, stockées mais non rattachées | code, testé |
| Sélecteur de parcours PC/PA | PRÉSENT, **à retirer** de l'interface (périmètre V2.2) | Tableau de bord, Import ; `meta["track:S01"]` | code |
| Moyenne d'ECUE | PRÉSENT mais **fragile** | Σ(note × coef)/Σ(coef) sur les **seules** évaluations notées : renormalisée quand des évaluations manquent dans l'export | code, testé ; règle `assumption` |
| Moyenne d'UE | PRÉSENT | Σ(moy. ECUE × coef maquette)/Σ(coef) sur les ECUE ayant une moyenne | code, testé ; `assumption` |
| Validation du semestre | PRÉSENT | Chaque UE ≥ 10 (confirmé par Romain, non écrit officiellement) ; libellé « Résultat provisoire » | code, testé |
| Note à viser par UE (« À viser ») | PRÉSENT, **à supprimer** | `ueAim` : note uniforme sur toutes les évaluations restantes de l'UE | code, testé |
| « 10/20 déjà assuré » | PRÉSENT mais **inexact dans certains cas** (voir §5) | `ueAim` kind `secured` | code, testé |
| Note nécessaire par évaluation | PARTIEL | `requiredForSubject(…, { only: [id] })` existe dans le moteur, aucune interface ne l'utilise | code |
| Simulation | PARTIEL | Moteur : `scenario.ts`, `simulator.ts` (couches hypothétiques qui ne modifient pas le réel). Stockage : table `scenarios`. **Aucune interface** | code, testé (moteur) |
| Remplacement d'une simulation par une vraie note | ABSENT | — | — |
| Note seuil | PRÉSENT en affichage seulement | Valeur affichée, jamais calculée (`THRESHOLD_MEANING: needs_validation`) | code |
| Notes non numériques (VA, NV, ABI…) | PARTIEL | Gardées brutes, statut « en attente », jamais 0. Aucune règle officielle | code, testé ; règle manquante |
| Rattrapages | PARTIEL | Semaines de rattrapage affichées (planning national) ; aucune règle de calcul | doc (planning), code |
| Mes notes : liste, détails | PARTIEL | Liste groupée par ECUE avec formulaire d'ajout en haut ; détails dépliables en ligne (code, provenance, lecture probable) ; pas de fenêtre de détails, pas de description officielle, pas de pondération officielle | code, testé (smoke) |
| Renommage local d'une évaluation | PRÉSENT | `meta["labels:custom"]` clé = code Auriga ; conservé au réimport et dans la sauvegarde | code, testé |
| Historique | PRÉSENT | Journal append-only `gradeEvents` | code, testé |
| Sauvegarde / restauration JSON | PRÉSENT | Format `epigrades-backup` v2, migration v1→v2 testée | code, testé |
| Stockage local | PRÉSENT | IndexedDB `epigrades`, Dexie v2 (`assessments`, `gradeEvents`, `imports`, `goals`, `scenarios`, `meta`) | code, testé |
| Hors connexion | INCONNU | Export statique ; pas de service worker repéré | code |
| Statistiques de promotion | ABSENT (désactivées volontairement) | — | — |

## 4. Tests existants

Exécutés le 13/12/2026 sur `4e56723`, dans une copie hors du dossier contenant un espace :

| Paquet | Résultat |
|---|---|
| `packages/engine` | **154 tests, 8 fichiers : tous réussis** |
| `apps/web` | **46 tests, 7 fichiers : tous réussis** |
| `pnpm typecheck` | réussi |

Problème d'outillage constaté : dans `D:\Claude Projets\…` (chemin avec espace), les 7 suites web échouent avant de démarrer (« Cannot find package '@/i18n/messages' »). Cause : `apps/web/vitest.config.mts` construit l'alias `@` avec `new URL(...).pathname`, qui encode l'espace en `%20` et garde un `/` initial sous Windows. Ce n'est pas une régression applicative ; correction proposée en phase C (`fileURLToPath`). Le test de bout en bout `smoke.mjs` n'a pas été exécuté pendant l'audit.

## 5. Constats importants

1. **« 10/20 déjà assuré » est affiché à tort aujourd'hui pour au moins une UE.** Vérifié localement sur l'export réel de Romain (aucune note recopiée ici) : le tableau de bord en ligne classe l'UE **Piloter S1** en « déjà assuré », alors qu'avec les pondérations officielles des fiches le minimum garanti de cette UE est **inférieur à 10**. Cause : la moyenne d'ECUE est renormalisée sur les évaluations présentes dans l'export ; l'ECUE ADP n'y a que son évaluation à 10 % (TOEIC) et est donc traitée comme terminée, alors que 90 % de sa note restent à venir. Le même mécanisme touche toute ECUE dont l'export est incomplet (ACF 30 %, OAC 45 %, MECA 40 %). Ce défaut disparaît avec le référentiel des évaluations ; il justifie à lui seul la refonte.
2. Les fiches ECUE **confirment** les codes officiels des ECUE : l'association code → ECUE, jusqu'ici une hypothèse par acronyme, devient documentée pour S1.
3. Les fiches donnent intitulés **et** descriptions pour les 46 évaluations S1 PC : les lectures « probables » de `labels.ts` peuvent être remplacées par des intitulés documentés.
4. **Aucune fiche S2** et **pas de fiche pour l'ECUE « IA générative au sens large »** (S1).
5. Une contradiction de pondération (MECA : 40 dans Auriga, 45 % dans la fiche) empêche tout calcul fiable pour cette ECUE.
6. L'interface demande encore le choix PC/PA : à retirer selon la règle de périmètre 0.3, sans supprimer la notion de parcours du modèle.

## 6. Ce que cet audit n'a pas vérifié

- Le comportement exact de la version en ligne au-delà de la page d'accueil (seul l'écran de choix de parcours a été ouvert).
- Les données IndexedDB réelles d'un étudiant (aucune n'a été lue ; les constats du §5 viennent du fichier `export.csv` du 13/12, traité localement).
- Le fonctionnement hors connexion.
