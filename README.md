# EpiGrades

*Your EPITA grades, simplified.*

Outil web de suivi académique pour notre promotion EPITA : import des notes Auriga, moyennes par matière / UE / semestre, calcul des notes nécessaires, simulateur, historique et objectifs. Tout est calculé et stocké **localement** dans le navigateur (IndexedDB). Aucun compte, aucun relevé envoyé à un serveur.

> État (2026-11-27) : maquettes S1/S2 PC/PA intégrées, import Auriga opérationnel, moyennes d'ECUE et d'UE. La moyenne du semestre n'est pas calculée tant que la pondération officielle des UE n'est pas connue.

## Structure

```
packages/engine   Moteur pur TypeScript : maquettes (src/curricula), moyennes, calcul inverse, scénarios, import Auriga
apps/web          Application Next.js en export statique (tableau de bord, Mes notes, Import, Paramètres)
docs/             Documentation technique et académique
```

## Commandes

```
pnpm install
pnpm test        # tests de tous les paquets
pnpm typecheck
```

Documentation : `docs/maquettes.md`, `docs/registre-regles.md`, `docs/dictionnaire-codes.md`, `docs/import.md`, `docs/architecture.md`, `docs/data-model.md`, `ROADMAP.md`.

## Lancer le site en local

```
pnpm install
pnpm build                                   # génère apps/web/out (site statique)
cd apps/web/out && python3 -m http.server 4173
pnpm smoke                                   # test navigateur (nécessite Playwright)
```
