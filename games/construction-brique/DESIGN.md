# Construction Brique

> Venu du dépôt `Sharurkan/construction-brique` (importé le 2026-12-27, commit 7703d07). Code converti de TypeScript en JavaScript. Les deux copies sont indépendantes : une correction faite ici ne va pas là-bas.

## Pitch
Un monde de blocs 3D à construire, pensé pour des enfants qui ne lisent pas encore.

## Boucle de 30 secondes
Casser, poser, se promener. Meubles, animaux à nourrir et à monter, potager, plans de bâtiments tout faits.

## Contrôles
- Clavier : ZQSD ou flèches, Espace (sauter), F (voler), 1 à 9 (bloc), E (épée). Souris : clic gauche casser, clic droit poser.
- Tactile : joystick à gauche, glisser à droite pour regarder, boutons casser / poser / sauter. Paysage seulement : en portrait, une image demande de tourner la tablette.

## Règles
- Pas de score, pas de défaite. La lave et les monstres font rebondir, sans dégât.
- Deux modes au départ : calme (fleur) ou monstres (Gloup).
- Un seul monde par appareil, partagé entre les galeries. Bouton violet, appui long : nouveau monde. Le monde précédent se récupère dans le panneau « i ».
- Retour à la galerie : maison en haut à gauche de l'écran de départ. En partie : bouton « i », puis « Écran d'accueil ».

## Fichiers
- `main.js` lance `game/game.js`, qui relie tout : `engine/` (monde, affichage), `player/`, `controls/`, `ui/`, `platform/` (sauvegarde), `audio/`, `game/` (animaux, monstres, plans, meubles, ciel, carte, tenue).
- Écarts avec l'atelier : boucle, sons, entrées et interface maison (pas ceux du kit). Les réglages sont en haut de chaque module, pas dans un `TUNING`.
- Sauvegarde : IndexedDB `construction-brique`, la même que sur l'ancien site (même domaine). Ne pas renommer.
- Tests : `?test`, `?test&mode=monsters`, `?debug`. Pas de sauvegarde en mode test.

## Assets externes
Kenney (CC0) et police Andika (OFL) : `assets/CREDITS.txt`, aussi affiché dans le jeu.

## Avancement
- [x] Boucle, style, sons, habillage (jeu d'origine)
- [x] Intégré à l'atelier et vérifié (tactile, sauvegarde, build)
- [x] Assets crédités, vignette, description
- [ ] Test en famille depuis l'atelier (`/retours`)
- [x] Publié (`/publier`)
