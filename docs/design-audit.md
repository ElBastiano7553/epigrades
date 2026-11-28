# Audit design EpiGrades (Apple Design Skill, 2026-11-28)

Méthode : Apple Design Skill (`dickwu/apple-design-skill`), lentilles accessibilité, conventions, craft.
Mesures faites sur le build statique avec Playwright, aux tailles 1440×900, 1280×800, iPad Mini,
iPhone 13 et Pixel 7, avec l'export synthétique (aucune vraie note). Captures « avant » :
`epigrades-captures/design/before/`.

## Design review : EpiGrades (avant refonte)

### Summary
Note : **Needs work**. L'app est propre, lisible et sans débordement, mais elle ressemble à un
gabarit (Geist, gris zinc, bleu, cartes à bordure partout) et n'a pas d'élément propre au sujet.
Plusieurs points d'accessibilité concrets sont sous les minimums : contraste de trois couleurs,
taille des zones tactiles, zoom iOS sur les champs.

### Critical
- **What** : cibles tactiles trop petites sur mobile. Boutons « Modifier / Supprimer » (≈24 px de
  haut), sélecteurs PC/PA et FR/EN (≈26 px). 59 cibles sous 44 px sur Mes notes (iPhone), 7 sur le
  tableau de bord.
  **Why** : `accessibility.md › Mobility` : "Strive to meet the recommended minimum control size",
  44×44 pt par défaut sur iOS.
  **Fix** : contrôles à `min-h-11` (44 px) en dessous de `md`, `md:min-h-9` au-dessus ; boutons
  fantômes à `min-h-11 min-w-11`.
- **What** : champs de saisie en 14 px ; Safari iOS zoome la page à chaque focus.
  **Why** : `typography.md` : taille par défaut iOS 17 pt ; le zoom casse la mise en page.
  **Fix** : `text-base md:text-sm` sur tous les champs et listes déroulantes.
- **What** : contraste insuffisant. `faint #a1a1aa` sur blanc 2,56:1 (utilisé pour « — » et les
  placeholders), `good #1f8a5b` 4,33:1, `warn #b26b00` 4,20:1.
  **Why** : `color.md` / `dark-mode.md` : "make sure the contrast ratio between colors is no lower
  than 4.5:1 … strive for 7:1, especially in small text".
  **Fix** : muted #62626b (6,04:1), good #16794a (5,43:1), warn #955700 (5,77:1) ;
  faint #8a8a93 (3,42:1) réservé aux éléments non textuels.

### Improvements
- **High**, pas de mode sombre. `dark-mode.md › Best practices` : "Avoid offering an app-specific
  appearance setting" et "Ensure that your app looks good in both appearance modes". Fix : jetons
  sombres via `prefers-color-scheme`, sans réglage dans l'app ; `theme-color` clair et sombre.
- **High**, page Import : une seule phrase d'instructions avec des flèches, aucune aide visuelle.
  C'est l'étape où l'on perd les nouveaux utilisateurs. Fix : trois étapes numérotées, la vidéo
  tutoriel intégrée, une zone de dépôt du fichier (clic ou glisser-déposer).
- **Medium**, chargement : pendant la lecture IndexedDB, seul le titre s'affiche.
  `loading.md` : "Show something as soon as possible … consider showing placeholder".
  Fix : squelettes discrets aux dimensions des cartes.
- **Medium**, confirmations destructives en ligne (Tout effacer, Restaurer). `alerts.md` : afficher
  une alerte pour "an uncommon destructive action that they can't undo". Fix : `<dialog>` natif,
  bouton par défaut « Annuler », action destructive en rouge.
- **Medium**, bruit : « seuil N » sur chaque ligne (valeur non utilisée), paragraphe de règles
  au-dessus des UE, en-tête répété. Fix : retirer « seuil » de la ligne (gardé dans le registre),
  règle déplacée en pied de section.
- **Medium**, onglets de semestre et sélecteur PC/PA : deux styles de contrôles segmentés
  différents. Fix : un seul composant `Segmented`.
- **Low**, libellés de la barre d'onglets mobile en 11 px. `typography.md` : minimum 11 pt, c'est
  la limite ; passer à 12 px et une icône active pleine.

### Craft notes
- **High**, aucun élément signature. Proposition : une **barre 0–20 avec un repère à 10** sous chaque
  UE, qui montre la position de la moyenne par rapport au seuil de validation (la seule règle qui
  compte pour passer le semestre). Elle est propre à EpiGrades : elle traduit visuellement la règle
  « 10 dans chaque UE », elle n'est pas décorative.
- **Medium**, cartes à bordure sur fond presque blanc : tout a le même poids. Fix : fond groupé
  gris (#f4f4f6), sections blanches sans bordure (ombre 1 px très légère), séparateurs en retrait.
  `lists-and-tables.md` : "the grouped style uses headers, footers, and additional space to
  separate groups of data".

### What works
- Chiffres tabulaires partout, format FR/EN correct, aucune note arrondie en interne.
- Indication « À viser pour 10 dans l'UE » en ligne, discrète, sans page dédiée.
- Hiérarchie de navigation simple : 4 entrées, barre latérale sur ordinateur, barre d'onglets en bas
  sur mobile, `safe-area-inset-bottom` respecté.
- Aucun débordement horizontal à toutes les tailles testées, focus clavier visible,
  `prefers-reduced-motion` respecté.

### Platform notes
- Web statique (Next.js export, Tailwind 4) : les jetons vivent dans `globals.css` (variables CSS +
  `@theme inline`), les composants partagés dans `components/ui.tsx`.
- iPhone : 16 px minimum dans les champs, cibles 44 px, barre du bas au-dessus de la zone sûre.

## Plan de jetons retenu

| Rôle | Clair | Contraste | Sombre | Contraste |
| --- | --- | --- | --- | --- |
| canvas | #f4f4f6 | | #111113 | |
| surface | #ffffff | | #1c1c1f | |
| ink | #1d1d1f | 16,8:1 | #f2f2f4 | 15,2:1 |
| ink-2 | #3a3a40 | 11,3:1 | #d0d0d6 | 11,1:1 |
| muted | #62626b | 6,0:1 | #a0a0aa | 6,6:1 |
| faint (non textuel) | #8a8a93 | 3,4:1 | #7a7a84 | 4,0:1 |
| accent | #2c4fd6 | 6,6:1 | #8ea6ff | 7,3:1 |
| good | #16794a | 5,4:1 | #4fc48c | 7,8:1 |
| warn | #955700 | 5,8:1 | #e8a948 | 8,3:1 |
| bad | #c0352b | 5,6:1 | #ff7a70 | 6,7:1 |

Contrastes mesurés sur la surface (blanc / #1c1c1f).

Typographie : Geist (corps 15 px desktop / 16 px champs mobile, titres 28/20/15 semibold),
Geist Mono pour les codes d'évaluation, chiffres tabulaires pour les notes.
Rayons : 8 (contrôles), 12 (sections), 16 (vidéo). Ombres : une seule, 1 px + flou 2 px à 4 %.
Mouvement : transitions de couleur 150 ms uniquement.

Critique du plan : avec un autre sujet, on aurait la même palette neutre ; ce qui rend le plan
spécifique, c'est la barre 0–20 au repère 10 et la page Import guidée par la vraie capture d'Auriga.
Rien à retirer de plus : la palette reste volontairement sobre, comme demandé.
