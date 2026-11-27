# CLAUDE.md — règles pour les agents travaillant sur EpiGrades

- Langue de travail avec Romain : français. Code, identifiants et commentaires : anglais.
- `packages/engine` ne dépend jamais de React, du DOM, du stockage ou du réseau. Toute règle académique passe par lui.
- Ne jamais inventer une règle académique. Toute valeur de maquette est un `Sourced<T>` avec statut (`confirmed` | `extracted` | `assumption` | `needs_validation`) et source (document, page). Tenir `docs/registre-regles.md` à jour.
- Ne jamais arrondir en interne ; arrondir à l'affichage seulement (et arrondir vers le haut une note requise).
- Une note absente n'est jamais 0. Une absence n'est pas 0 tant qu'aucune règle officielle ne le dit.
- Les ECTS ne sont pas des coefficients (politique `ects` = hypothèse explicite).
- Le vrai `export.csv` de Romain est privé : jamais commité, jamais envoyé à un service tiers, jamais copié dans une fixture. Les fixtures sont synthétiques ou anonymisées.
- Pas de publication, déploiement ou achat de domaine sans accord explicite de Romain.
- Les statistiques de promotion restent désactivées tant que leur architecture de confidentialité n'est pas validée.
- Avant de déclarer une fonctionnalité terminée : tests réels qui passent (`pnpm test`, `pnpm typecheck`).
- Skill projet : `.claude/skills/epigrades-engine/SKILL.md`.
