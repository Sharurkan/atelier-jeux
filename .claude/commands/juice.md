---
description: Ajoute du game feel (effets, sons, sensations) à un jeu
argument-hint: <slug> [moment précis à travailler]
---

Jeu : $ARGUMENTS

1. Lis `docs/game-feel.md`, puis `games/<slug>/DESIGN.md` et `main.js`.
2. Liste chaque action et événement du jeu (bouger, sauter, toucher, ramasser, perdre, gagner, UI) et ce qui se passe aujourd'hui.
3. Pour chacun sans retour suffisant, choisis 1 à 3 effets du kit (`juice`, `fx2d` / `createParticles3D`, `sfx`). Proportionnels à l'importance du moment.
4. Ajoute les intensités dans `TUNING`.
5. Vérifie avec `npm run snap -- <slug> --actions "..." --shots 3` au moment des effets. Regarde les PNG.
6. Résume en tableau : moment → effets ajoutés.
