---
description: Mesure et optimise les performances d'un jeu
argument-hint: <slug>
---

Jeu : $ARGUMENTS

1. Lis `docs/performance.md`.
2. Mesure AVANT : `npm run snap -- <slug> --perf --actions "..." --frames 300` (une scène chargée : beaucoup d'objets à l'écran). Note perf, `calls`, `tris`.
3. Cherche dans le code : allocations dans la boucle, objets non partagés, objets répétés sans InstancedMesh, DOM touché par frame, `shadowBlur`, ombres inutiles, oublis de `dispose()`.
4. Corrige par ordre d'impact.
5. Mesure APRÈS avec la même commande. Vérifie que le rendu n'a pas changé (captures).
6. Tableau avant / après.
