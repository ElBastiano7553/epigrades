# Audit des skills (2026-11-27)

Dépôts clonés en lecture seule (`git clone --depth 1`) et inspectés ; rien n'a été installé.

| Skill | Dépôt (commit) | Licence | Contenu / dépendances | Sécurité | Décision |
|---|---|---|---|---|---|
| Frontend Design | anthropics/skills `e4bb5d9` | Apache-2.0 | 1 SKILL.md (71 l.), aucune dépendance | Texte seul | **Adopter** (direction artistique) |
| Webapp Testing | anthropics/skills | Apache-2.0 | SKILL.md + script Python d'aide Playwright | Script local lisible | **Adopter** (tests navigateur) |
| UI UX Pro Max | nextlevelbuilder/ui-ux-pro-max-skill `11ca2b3` | MIT | SKILL.md + scripts Python (recherche dans des CSV locaux) | Pas d'appel réseau dans les scripts du skill | **Adopter partiellement** : palettes/typo/guidelines en consultation ; redondant avec Frontend Design + Impeccable |
| React Best Practices | vercel-labs/agent-skills `5a37a63` | MIT | SKILL.md + règles Markdown | Texte seul | **Adopter** |
| Web Design Guidelines | vercel-labs/agent-skills | MIT | SKILL.md ; télécharge les guidelines depuis GitHub (SHA épinglé) | Fetch d'un fichier texte public | **Adopter** (revue a11y/UX), récupérer le fichier une fois et le versionner |
| Superpowers | obra/superpowers `22f0b46` | MIT | 14 skills méthode (TDD, plans, debugging, subagents) + hook SessionStart | Hook shell au démarrage | **Adopter sélectivement** : `test-driven-development`, `verification-before-completion`, `systematic-debugging`, `writing-plans` ; ne pas installer le hook global |
| Impeccable | pbakaus/impeccable `2fc5e14` | Apache-2.0 | Gros dépôt (119 Mo, CLI Rust, SDK IA multiples) ; le script du skill télécharge un binaire moteur (checksums fournis) | Exécutable téléchargé | **Utiliser en phase 9 seulement** (audit/polish), en vérifiant les checksums ; non requis avant |

Redondance : Frontend Design, UI UX Pro Max et Impeccable couvrent tous la direction artistique. Choix : Frontend Design comme base, Web Design Guidelines pour la conformité, Impeccable pour l'audit final.

Installation prévue : copie des dossiers SKILL.md retenus dans `.claude/skills/` du dépôt (avec leur LICENSE et le commit d'origine), après accord sur le dépôt GitHub du projet.

## Agents
Claude Code fournit des subagents génériques (general-purpose, Explore, Plan). Les 8 rôles du brief seront des définitions `.claude/agents/<role>.md` (périmètre, fichiers autorisés, sortie attendue). Ils ne seront lancés en parallèle que sur des périmètres de fichiers disjoints ; pour la phase 0, le travail a été fait directement, sans délégation simulée.
