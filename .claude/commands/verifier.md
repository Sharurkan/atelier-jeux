---
description: Joue un jeu, regarde les captures, liste et corrige les problèmes
argument-hint: <slug>
---

Jeu : $ARGUMENTS

1. Lis `games/<slug>/DESIGN.md` et `main.js` pour savoir comment jouer.
2. Lance :
   - `npm run snap -- <slug> --title`
   - `npm run snap -- <slug> --actions "..." --shots 4` (une vraie partie)
   - `npm run snap -- <slug> --mobile --actions "..." --shots 2`
3. Ouvre chaque PNG et lis `rapport.json`.
4. Vérifie :
   - Zéro erreur console
   - L'état évolue comme prévu (score, positions, fin de partie)
   - Check visuel de `docs/direction-artistique.md`
   - Textes lisibles et non coupés, aussi sur mobile
   - Contrôles tactiles présents si nécessaires
5. Liste les problèmes trouvés (gravité + capture concernée), corrige-les, recapture.
6. Dis clairement ce qui n'a pas pu être vérifié (le son, la sensation de contrôle...).
