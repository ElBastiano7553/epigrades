# Roadmap & suivi

| ID | Tâche | Resp. | Statut | Prio | Dépend | Tests | Blocage |
|---|---|---|---|---|---|---|---|
| P0-1 | Audit environnement, skills, agents | Architect | ✅ | P0 | — | — | — |
| P0-2 | Analyse maquettes S1/S2 PC/PA | Math | ⛔ | P0 | fichiers | — | PDF non reçus |
| P0-3 | Analyse export.csv réel | Import | ⛔ | P0 | fichiers | — | CSV non reçu |
| P1-1 | Saisie des 4 maquettes en JSON sourcé | Math | ⏳ | P0 | P0-2 | validation Zod + relecture | PDF |
| P1-2 | Dictionnaire des codes EPITA | Import | ⏳ | P0 | P0-2, P0-3 | correspondance 100 % des lignes du CSV | |
| P2-1 | Moteur : moyennes, calcul inverse, scénarios | Math | ✅ (générique) | P0 | — | 41 tests Vitest | règles officielles |
| P2-2 | Règles de validation UE (seuils, compensation) | Math | ⏳ | P0 | P0-2 | | règlement |
| P3-1 | Parseur CSV Auriga | Import | ✅ (synthétique) | P0 | — | tests | valider sur vrai CSV |
| P3-2 | Diff de réimport | Import | ✅ | P0 | — | tests | |
| P4-1 | App Next.js, i18n, stockage Dexie, export/import JSON | Frontend | ✅ | P0 | P2-1 | Vitest + Playwright | |
| P4-2 | Design system clair | UI/UX | ⏳ | P1 | — | | |
| P4-3 | Dashboard, notes, saisie manuelle | Frontend | 🟡 saisie + moyennes matière ; UE/semestre après maquettes | P0 | P4-1 | 13 tests Vitest + smoke Playwright desktop/mobile | maquettes |
| P5 | Calculateur, « Sauver mon UE », simulateur | Frontend | ⏳ | P0 | P4 | | |
| P6 | Historique, objectifs, comparaison S1/S2 | Frontend | ⏳ | P1 | P4 | | |
| P7 | Import PDF (pdf.js) et OCR local (tesseract.js) | Import | ⏳ | P2 | P3 | | |
| P8 | Statistiques de promotion + audit confidentialité | Security | ⏳ | P2 | P4 | | validation de l'architecture par Romain |
| P9 | Design final, i18n, tutoriel vidéo | UI/Docs | ⏳ | P1 | | | captures Auriga réelles |
| P10 | QA complet, documentation | QA | ⏳ | P0 | tout | | |
| P11 | Préparation déploiement (sans publier) | Architect | ⏳ | P1 | P10 | | accord de publication |
