# Registre des règles académiques

Mis à jour le 2026-11-27 après lecture des deux maquettes et d'un export Auriga réel ; complété le 2026-11-29 après lecture du planning national 2026-2027, du livret d'accueil, du guide Auriga et de la note de protection des données.
Légende : **C** confirmé · **E** extrait d'une maquette · **H** hypothèse · **V** à valider.
Le code reprend ces statuts dans `packages/engine/src/curricula/rules.ts`.

| # | Règle / information | Statut | Source | Utilisation dans EpiGrades |
|---|---|---|---|---|
| R1 | Vert = « Programme spécifique PC », rose = « Programme spécifique PA », sans couleur = commun | C | Légende des deux maquettes, confirmée par Romain | 4 configurations distinctes S1/S2 × PC/PA |
| R2 | UE, type, ECTS, domaines, sous-domaines, ECUE, coefficients, notes seuils | E | Maquettes p. 1 (double transcription indépendante identique) | Dictionnaire `packages/engine/src/curricula/` |
| R3 | Chaque configuration totalise 30 ECTS | E | Somme des ECTS | Test automatique |
| R4 | Moyenne d'une ECUE = Σ(note × coef Auriga) / Σ(coef Auriga) sur les évaluations notées | H | Lecture standard ; les coefs Auriga d'une ECUE complète totalisent 100 | Calcul affiché |
| R5 | Moyenne d'une UE = Σ(moyenne ECUE × coefficient maquette) / Σ(coefficients) | H | Colonne « Coefficients » des maquettes ; la formule n'est pas écrite | Calcul affiché avec la mention « formule non écrite explicitement » ; calculateur UE marqué non fiable |
| R6 | Validation du semestre : pas de moyenne de semestre, chaque UE compte pour elle-même ; semestre validé si **chaque** UE ≥ 10 | C (Romain), non confirmé par la scolarité | Romain (2026-11-28). Aucun document officiel ne l'écrit. Depuis le 2026-11-29, l'interface parle de « Résultat provisoire » et d'« UE ayant actuellement atteint 10/20 », jamais de semestre validé | `semesterValidation` : validé / 10 non atteignable dans une UE / provisoire (N UE sur M à 10 ou plus). Estimation ECTS retirée |
| R7 | Les ECTS ne sont pas des coefficients | C | Consigne de Romain | Voir R6 |
| R8 | « Note seuil » (S1 : 1 partout ; S2 : 5, 7 ou 8 ; vide pour les SAÉ) : comparée à la moyenne finale de l'ECUE ; en dessous, matière non validée et rattrapage obligatoire | C (Romain, 2026-12-13 et 2026-12-14), non confirmé par la scolarité | Déclaration du propriétaire ; aucune légende dans les documents | Statut par ECUE sur les notes réelles (déjà atteinte / pas encore assurée / sous le seuil / plus atteignable). Effet sur l'UE non décidé : aucun |
| R9 | Note vide dans le CSV = note non disponible, jamais 0 | C | Romain | Statut « en attente » |
| R10 | Absence (ABI/ABJ…) | V | Aucune occurrence observée | Valeur non numérique conservée brute, traitée comme non disponible |
| R11 | Coefficient Auriga = poids de l'évaluation dans son ECUE (et non coefficient de l'ECUE) | C | Romain ; cohérent avec les totaux de 100 | Séparation stricte dans le modèle |
| R12 | Les coefs Auriga d'une ECUE totalisent 100 quand toutes ses évaluations sont listées | H | Observé : DP, OBM, TAA, CAML, PET, SEM, GDG, MDT. Incomplet : ACF 30, OAC 45, MECA 40, NUM 90, ADP 10 | Non utilisé pour calculer ; piste pour signaler des évaluations absentes de l'export |
| R13 | L'export d'un étudiant contient aussi des codes de l'autre parcours (ex. `CN_PA_SEM` dans un export avec codes PC) | E | export.csv réel | Lignes stockées mais non rattachées, l'étudiant peut les rattacher |
| R14 | Validation d'UE, compensation, rattrapages | V | Rien dans les maquettes | Non implémenté |
| R15 | Note à viser = note uniforme sur toutes les évaluations restantes connues (calcul exact, moyenne affine) ; au niveau de l'UE ; une ECUE sans aucune évaluation est comptée comme travail restant (avec la même note x partout, sa moyenne vaut x quels que soient ses coefficients internes) ; coefficient inconnu ⇒ « Calcul indisponible » | H (outil) | Demande de Romain (2026-11-28) | Indication sous chaque ECUE sans note ; arrondi vers le haut ; note seuil non utilisée |
| R16 | Semaines de rattrapage SUP 2026-2027 : S1 semaine du 25/01/2027, S2 semaine du 21/06/2027 | E | `202604-PLANNING_NAT-2627.pdf` p. 1, ligne SUP (colonnes alignées sur « Rentrée 03/09 » = semaine du 31/08/2026 et sur les vacances de Noël) | Une ligne d'information sous « 10/20 n'est plus atteignable », masquée après la semaine de rattrapage. Règles du rattrapage inconnues : aucun calcul |
| R17 | Outil non officiel : les résultats publiés sur Auriga font foi | C | Romain (2026-11-29) | Mention dans le menu (ordinateur) et en bas de page (mobile) |
