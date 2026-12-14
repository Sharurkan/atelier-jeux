---
description: Prépare un jeu pour la mise en ligne et la tablette (contrôles finaux, build, envoi)
argument-hint: <slug>
---

Jeu : $ARGUMENTS

1. **Contrôles finaux** (s'arrêter et corriger si un point échoue) :
   - `npm run check` : zéro erreur sur tous les jeux.
   - `npm run snap -- <slug> --mobile --title` puis une vraie partie en `--mobile` : lisible, contrôles tactiles OK.
   - `npm run poids -- <slug>` (après une capture `--mobile`) : mémoire, appels et triangles dans le budget, sinon optimiser (`docs/performance.md`).
   - `npm run snap -- <slug> --perf` en scène chargée : `calls` et `tris` dans le budget tablette.
   - `games/<slug>/assets/CREDITS.txt` : chaque asset externe a sa ligne (auteur, lien, licence). Rien en NC/ND.
   - `game.json` : titre et description ; `cover.png` à jour (`--cover`).
2. `npm run build` : doit passer. Puis `npm run preview` et **jouer la version construite** (PC et tactile) : des bugs n'apparaissent que là.
3. Résume ce qui part en ligne et ce qui n'a pas pu être vérifié (son, sensation sur vraie tablette).
4. Avec l'accord de l'utilisateur : commit, push de la branche, puis pull request vers `main` (ou fusion si l'utilisateur le demande). L'envoi sur `main` publie la galerie sur GitHub Pages (`.github/workflows/pages.yml`).
5. Donne le lien du jeu : `https://<utilisateur>.github.io/atelier-jeux/games/<slug>/` et rappelle comment l'ajouter à l'écran d'accueil de la tablette (Chrome ⋮ → Ajouter à l'écran d'accueil).
6. Coche « Publié » dans `DESIGN.md`.
