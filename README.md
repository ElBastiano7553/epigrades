# EpiGrades

*Your EPITA grades, simplified.*

Outil web de suivi académique pour notre promotion EPITA : import des notes Auriga, moyennes par matière / UE / semestre, calcul des notes nécessaires, simulateur, historique et objectifs. Tout est calculé et stocké **localement** dans le navigateur (IndexedDB). Aucun compte, aucun relevé envoyé à un serveur.

> État : Phase 0 (audit) terminée sans les fichiers sources ; moteur de calcul générique en place et testé. Les maquettes officielles ne sont pas encore intégrées.

## Structure

```
packages/engine   Moteur pur TypeScript (moyennes, calcul inverse, scénarios, parseur CSV Auriga, diff de réimport)
apps/web          Application Next.js (à venir, Phase 4)
data/curricula    Maquettes versionnées S1/S2 × PC/PA (à venir, Phase 1)
docs/             Documentation technique et académique
```

## Commandes

```
pnpm install
pnpm test        # tests de tous les paquets
pnpm typecheck
```

Voir `ROADMAP.md`, `docs/architecture.md`, `docs/registre-regles.md`.

## Lancer le site en local

```
pnpm install
pnpm build                                   # génère apps/web/out (site statique)
cd apps/web/out && python3 -m http.server 4173
pnpm smoke                                   # test navigateur (nécessite Playwright)
```
