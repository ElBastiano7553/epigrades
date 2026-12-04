# Changelog

## [Unreleased]

### 2026-12-04 — Intitulés lisibles des évaluations Auriga
- Moteur local `labels.ts` : `CN_PC_DP_EXA_2` → « Examen 2 » sous « Dénombrement et probabilités », avec un niveau de confiance (confirmée / probable / inconnue). Aucune correspondance n'est confirmée aujourd'hui ; les abréviations non comprises (DMA, EXO, FAF hors cas connus) restent telles quelles.
- « Mes notes » : intitulé court, mention « intitulé probable / non identifié / personnalisé », lien « Détails » (code Auriga, lecture automatique, matière, source, origine des données). Ligne de structure par matière : notées / en attente, total des coefficients d'évaluation (100 ou moins de 100), trous de numérotation « existence non confirmée ». Rien n'est créé, aucune note vide n'est comptée 0.
- Renommage local : le champ « Évaluation » du formulaire « Modifier » renomme une évaluation Auriga sans toucher code, note, coefficient ni provenance ; conservé au rechargement, au réimport et dans la sauvegarde JSON ; « Rétablir l'intitulé automatique » dans les détails.
- Import : intitulé lisible au-dessus du code. Tableau de bord : notes non rattachées avec matière + intitulé. Calculs, maquettes et règles inchangés. Tests : 154 moteur + 46 web, smoke ordinateur + iPhone OK.

### 2026-11-28 — Dernière phase : design, tutoriel vidéo, mise en ligne
- Audit Apple Design Skill (`docs/design-audit.md`) puis système de design : jetons accessibles (contrastes ≥ 4,5:1 pour le texte), mode sombre automatique (`prefers-color-scheme`, sans réglage dans l'app), composants partagés (Card, Segmented, Badge, Skeleton, ConfirmDialog, GradeBar), cibles tactiles de 44 px et champs en 16 px sur mobile, squelettes de chargement.
- Élément signature : barre 0–20 avec repère à 10 sous chaque UE et dans la validation du semestre. « seuil N » retiré des lignes ECUE (la note seuil n'était déjà utilisée nulle part).
- Page Import guidée : vidéo tutoriel, trois étapes numérotées, zone de dépôt (clic ou glisser-déposer). Confirmations « Tout effacer » et « Restaurer » dans une vraie boîte de dialogue.
- Tutoriel vidéo de 20 s (1920×1080, 30 i/s, H.264 + AAC, 3,9 Mo) à partir de vraies captures d'Auriga floutées, voix française ElevenLabs, sous-titres SRT et WebVTT. Lecteur sans lecture automatique, `preload="none"`, affiche, piste de sous-titres. Source dans `tools/tutorial-video`.
- Smoke : vérifie les attributs du lecteur, l'absence de préchargement et la lecture réelle (durée, résolution, 3 sous-titres), plus la boîte de dialogue d'effacement. Règles académiques inchangées. Tests : 124 moteur + 26 web = 150.
- Mise en ligne sur Cloudflare Pages : https://epigrades.pages.dev (fil « Mettre EpiGrades en ligne »).

### 2026-11-28 — Règle de validation du semestre
- Règle confirmée par Romain : les UE ne se compensent pas, le semestre est validé avec au moins 10 dans chaque UE. Registre R6 passé en « confirmé ».
- Moteur : `semesterValidation` (UE assurée, perdue, au-dessus/en dessous de 10 provisoirement, inconnue). Tableau de bord : « Validation du semestre » remplace « Moyenne du semestre » et l'estimation ECTS est retirée.
- Tests : 124 moteur + 26 web = 150 ; smoke ordinateur + iPhone.

### 2026-11-28 — Phase 5 simplifiée : « à viser pour 10 dans l'UE » sur le tableau de bord
- Retour de Romain : pas de pages dédiées. Les pages « Mes notes à viser » et « Simulateur » et le résumé d'objectifs sont retirés de l'interface ; navigation et tableau de bord reviennent à la version précédente.
- Sous chaque ECUE sans note (ou avec une évaluation en attente), une ligne discrète : « À viser pour conserver 10 dans l'UE : X/20 » (moyenne sur les évaluations restantes quand il y en a plusieurs), « Objectif 10 déjà assuré », « 10/20 non atteignable avec les évaluations restantes » ou « Calcul indisponible ».
- Moteur : `ueAim` (calcul au niveau de l'UE, même note sur toutes les évaluations restantes, ECUE sans évaluation comptée exactement). `targets.ts` et `simulator.ts` restent disponibles en interne. Calculs existants inchangés.
- Tests : 117 moteur + 26 web = 143 ; smoke ordinateur + iPhone avec les valeurs calculées à la main.

### 2026-11-27 — Phase 5 : « Mes notes à viser » et simulateur
- Moteur `targets.ts` : statut d'objectif par ECUE et par UE (acquis, à conserver, à obtenir, hors d'atteinte, atteint/non atteint sans évaluation restante, pas de note), note minimale exacte, liste à surveiller triée par urgence, objectifs par élément. Aucune évaluation n'est inventée ; l'option « compter les matières sans note comme à venir » est une hypothèse explicite (R15).
- Moteur `simulator.ts` : scénarios appliqués sur copie (notes en attente, ECUE sans évaluation, remplacement de notes réelles seulement sur demande), comparaison réel / plusieurs scénarios.
- Web : pages « Mes notes à viser » et « Simulateur », résumé des objectifs sur le tableau de bord, navigation mobile à libellés courts. Objectifs et scénarios stockés dans les tables existantes `goals` / `scenarios` (pas de changement de schéma, inclus dans les sauvegardes).
- Aucun objectif sur la moyenne du semestre (R6) ; la note seuil n'est toujours utilisée nulle part (R8).
- Tests : 102 moteur + 26 web = 128 ; smoke navigateur ordinateur + iPhone étendu (objectifs, objectif libre, simulateur, données réelles intactes).

### 2026-11-27 — Phases 1 et 3 : maquettes et import Auriga réel
- Maquettes S1 et S2 transcrites (`packages/engine/src/curricula/`), 4 configurations distinctes S1/S2 × PC/PA générées depuis une source par semestre, avec provenance, version, notes seuils brutes. Vérification par double transcription indépendante.
- Registre des règles dans le code (`rules.ts`) : seule une règle de calcul est confirmée (note vide = non disponible).
- Moteur : `detectSemester`, `planImport` (rapprochement code → ECUE, autre parcours, codes inconnus, autre semestre, doublons, diff de réimport).
- Web : page Import (prévisualisation, corrections d'association, conflits, réimport) ; tableau de bord par semestre et parcours avec moyennes d'UE et d'ECUE ; moyenne du semestre volontairement non calculée, estimation ECTS sur demande ; saisie manuelle rattachable à une ECUE.
- Stockage : schéma IndexedDB v2 (`semester`, `mapping`) avec migration ; sauvegardes JSON v1 toujours acceptées ; export en v2.
- Tests : 72 moteur + 21 web = 93, smoke navigateur ordinateur + iPhone incluant import et réimport.

### 2026-11-27 — Phase 4 (début)
- `apps/web` : Next.js 16 en export statique, thème clair, navigation ordinateur (barre latérale) et mobile (barre du bas).
- Stockage IndexedDB (Dexie) : évaluations, journal des modifications en ajout seul, export/restauration JSON validés par Zod, effacement total, détection du stockage indisponible.
- FR/EN : dictionnaire typé, formats de nombres par langue, préférence mémorisée, `lang` mis à jour.
- Pages : tableau de bord (moyennes par matière, avertissement « maquettes non intégrées »), Mes notes (saisie, modification, suppression, validation), Paramètres.
- Tests : 13 Vitest (stockage, i18n) + smoke test Playwright ordinateur/iPhone (saisie, moyenne, langue, export, effacement, aucune requête externe).

### 2026-11-27 — Phase 0
- Audit initial (environnement, skills, architecture, modèle de données).
- `@epigrades/engine` : moyennes pondérées, moyennes matière/UE/semestre avec provenance des règles, calcul inverse exact (matière, UE, semestre, prochaine évaluation), scénarios isolés, tokenizer de codes Auriga, parseur CSV Auriga, diff de réimport. 41 tests.
