# Architecture

## Principes
1. **Local-first** : notes, objectifs, scénarios et historique vivent dans IndexedDB. Aucun backend pour les fonctions individuelles.
2. **Moteur pur** : `packages/engine` (TypeScript strict, aucune dépendance runtime) contient toute la logique académique. L'UI ne calcule rien elle-même.
3. **Règles versionnées** : chaque maquette (`data/curricula/<promo>-<semestre>-<parcours>@<version>.json`) est immuable ; les données étudiant référencent `curriculumId + version`, donc une correction de maquette ne casse pas l'historique.
4. **Provenance partout** : règles (`Sourced<T>`) et notes (`provenance`: auriga_csv, auriga_pdf, ocr, manual, correction, json_backup).
5. **Statistiques isolées** : module séparé, désactivé par défaut et derrière un feature flag, sans accès direct au store des notes (il ne reçoit que des agrégats calculés par le moteur).

## Stack retenue (versions vérifiées le 2026-11-27)
| Besoin | Choix | Version | Justification |
|---|---|---|---|
| Framework | Next.js (App Router, `output: "export"`) | 16.4.x | Site statique, aucun serveur requis, hébergeable sur Vercel ou tout CDN |
| UI | React | 19.3 | |
| Langage | TypeScript strict | 6.0.3 | TS 7 (natif) disponible mais trop récent pour l'écosystème Next ; montée de version réversible |
| Styles | Tailwind CSS | 4.3 | |
| Graphiques | Recharts | 3.11 | |
| IndexedDB | Dexie | 4.4 | Migrations de schéma versionnées, requêtes indexées ; `idb` (8.0) en alternative plus légère |
| i18n | Module maison typé (`apps/web/src/i18n`) | — | next-intl écarté (2026-11-27) : avec l'export statique il impose un segment `[locale]` ; un dictionnaire typé FR/EN + `Intl` suffit, sans dépendance, et un test vérifie la parité des clés |
| Validation | Zod | 4.6 | Validation des imports JSON et des maquettes |
| PDF | pdfjs-dist | 6.5 | Phase 7, chargé à la demande |
| OCR | tesseract.js | 7.0 | Phase 7, chargé à la demande, modèles servis depuis notre propre domaine (pas de CDN tiers) |
| Tests | Vitest 5.1, Playwright 1.65 | | Chromium déjà installé dans l'environnement |
| Paquets | pnpm 10 workspaces | | Sépare physiquement moteur et UI |

## Arborescence cible
```
apps/web/
  app/[locale]/(pages)   dashboard, semestres, ue, matieres, notes, calculateur, simulateur,
                         historique, comparaison, objectifs, import, statistiques, parametres
  src/storage/           Dexie : schéma, migrations, export/import JSON, effacement total
  src/features/<page>/   composants par page
  src/ui/                design system
  messages/{fr,en}.json
packages/engine/         moteur + parseurs (CSV aujourd'hui ; PDF/OCR produisent le même format)
data/curricula/          maquettes JSON validées par Zod
docs/
```

## Flux d'import
Fichier → lecture locale (FileReader, limite 2 Mo) → `parseAurigaCsv` → `parseCode` + `matchSubject` (maquette choisie) → `diffImport` contre le store → prévisualisation / corrections → validation → écriture Dexie (transaction) + entrée d'historique → recalcul.

## Statistiques de promotion (Phase 8, à valider avant activation)
Backend minimal nécessaire (on ne peut pas agréger sans serveur). Piste : fonction serverless + base managée, contributions = agrégats seulement (moyenne par matière/UE/semestre, arrondies au demi-point), jeton de contribution aléatoire local permettant la révocation, seuil k ≥ 10 participants par statistique, publication sous forme d'histogrammes à classes larges, bruit différentiel sur les comptes si les effectifs restent faibles. Limites à documenter : avec une promo de taille finie et des matières à faible effectif, le risque de réidentification n'est jamais nul.

## Hébergement
Vercel (plan Hobby) ou Cloudflare Pages / GitHub Pages : le site est statique. Environnements : `preview` (chaque branche) et `production` (branche main, après accord). Aucune variable secrète requise pour le site individuel.
