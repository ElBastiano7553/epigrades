# Roadmap & suivi

| ID | Tâche | Resp. | Statut | Prio | Dépend | Tests | Blocage |
|---|---|---|---|---|---|---|---|
| P0-1 | Audit environnement, skills, agents | Architect | ✅ | P0 | — | — | — |
| P0-2 | Analyse maquettes S1/S2 PC/PA | Math | ✅ | P0 | — | double transcription identique | — |
| P0-3 | Analyse export.csv réel | Import | ✅ | P0 | — | 22 lignes, 0 erreur | — |
| P1-1 | 4 configurations S1/S2 × PC/PA sourcées et versionnées | Math | ✅ | P0 | P0-2 | 8 tests maquettes | — |
| P1-2 | Dictionnaire des codes EPITA | Import | 🟡 S1 : 13 ECUE reconnues ; S2 : aucun code connu | P0 | P0-3 | 100 % des lignes S1 classées | export S2 |
| P2-1 | Moteur : moyennes, calcul inverse, scénarios | Math | ✅ (générique) | P0 | — | 41 tests Vitest | règles officielles |
| P2-2 | Moyennes UE (formule standard) ; semestre et notes seuils | Math | 🟡 UE faites ; semestre non officiel | P0 | P1-1 | calculs manuels | règlement des études |
| P3-1 | Parseur CSV Auriga | Import | ✅ validé sur le vrai export | P0 | — | tests | — |
| P3-2 | Import complet : page, prévisualisation, corrections, réimport, migration v2 | Import | ✅ | P0 | — | Vitest + Playwright ordinateur/mobile | — |
| P4-1 | App Next.js, i18n, stockage Dexie, export/import JSON | Frontend | ✅ | P0 | P2-1 | Vitest + Playwright | |
| P4-2 | Design system clair | UI/UX | ⏳ | P1 | — | | |
| P4-3 | Dashboard par semestre/parcours, UE et ECUE, saisie rattachable à une ECUE | Frontend | ✅ | P0 | P4-1 | smoke Playwright | — |
| P5 | Calculateur, « Sauver mon UE », simulateur | Frontend | ✅ 2026-11-28 : indication « à viser pour 10 dans l'UE » sous chaque ECUE sans note, sur le tableau de bord (pas de page dédiée, à la demande de Romain). Moteur objectifs/simulateur conservé en interne. Calcul d'UE dépendant de R5 | P0 | P4 | | confirmation R5 |
| P6 | Historique, objectifs, comparaison S1/S2 | Frontend | ⏳ | P1 | P4 | | |
| P7 | Import PDF (pdf.js) et OCR local (tesseract.js) | Import | ⏳ | P2 | P3 | | |
| P8 | Statistiques de promotion + audit confidentialité | Security | ⏳ | P2 | P4 | | validation de l'architecture par Romain |
| P9 | Design final, i18n, tutoriel vidéo | UI/Docs | ⏳ | P1 | | | captures Auriga réelles |
| P10 | QA complet, documentation | QA | ⏳ | P0 | tout | | |
| P11 | Préparation déploiement (sans publier) | Architect | ⏳ | P1 | P10 | | accord de publication |
