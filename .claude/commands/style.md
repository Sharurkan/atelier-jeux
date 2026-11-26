---
description: Propose 3 styles visuels en images pour un jeu, l'utilisateur choisit
argument-hint: <slug> [envie de style, ex : "plus sombre", "pixel art"]
---

Jeu et envie : $ARGUMENTS

1. Lis `games/<slug>/DESIGN.md`, `main.js` et `docs/direction-artistique.md`.
2. Crée 3 looks vraiment différents dans `LOOKS` (garde l'actuel si l'utilisateur ne demande pas de le remplacer). Varie palette, formes, ambiance, pas juste la teinte. Tiens compte de l'envie indiquée.
3. `npm run snap -- <slug> --variants "<looks>" --frames 90 --actions "..."` (actions qui montrent du jeu, pas un écran vide).
4. Regarde `planche.png` toi-même. Si un look est illisible ou raté, corrige-le avant de montrer.
5. Montre la planche (SendUserFile si dispo, sinon chemin complet) et demande le choix (AskUserQuestion, une option par look).
6. Garde le look choisi en premier dans `LOOKS`, supprime les autres, mets à jour `DESIGN.md`.
7. Refais une capture pour confirmer.
