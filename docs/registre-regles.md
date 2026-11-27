# Registre des règles académiques

Légende : **C** confirmé officiellement · **E** extrait d'une maquette (page) · **H** hypothèse · **V** à valider.

| # | Règle / information | Statut | Source | Remarque |
|---|---|---|---|---|
| R1 | Moyenne matière = Σ(note × coef évaluation) / Σ(coef) | H | Brief | Formule standard ; à confirmer avec le règlement des études |
| R2 | Moyenne UE = moyenne des matières pondérée par les coefficients de la maquette | H | Brief | Coefficients à extraire des maquettes |
| R3 | Moyenne semestrielle pondérée selon règles officielles | V | — | Poids des UE inconnus tant que les maquettes ne sont pas lues |
| R4 | Les ECTS ne sont pas des coefficients | C | Brief (consigne) | Politique `ects` disponible uniquement comme hypothèse affichée |
| R5 | Une note absente ≠ 0 | C | Brief (consigne) | |
| R6 | Traitement d'une absence (ABI/ABJ) | V | — | Exclue du calcul avec avertissement en attendant |
| R7 | Seuils de validation (UE ≥ 10 ? note éliminatoire ? compensation ?) | V | — | À extraire des maquettes (couleurs/légendes) et du règlement |
| R8 | Structure des codes Auriga : `AAAA_I_INF_FISE_Sxx_…` | H | Exemples du brief | Le parcours PC/PA n'apparaît pas toujours (`…_PR_CAML_EXF`) |
| R9 | Signification de CN, DP, OBM, PR, CAML, DMA, EXA, EXF | V | — | À rapprocher des maquettes |
| R10 | Maquettes S1 PC, S1 PA, S2 PC, S2 PA | V | Epure_Maquette_S01_2026.pdf, Epure_Maquette_S02_2027-1(1).pdf | **Fichiers non reçus au 2026-11-27** |
| R11 | Structure du CSV Auriga (3 lignes spéciales, en-tête `Épreuve;Type d'examen;Note;Coef`) | H | Brief | Parseur tolérant ; à valider sur export.csv réel |
