---
description: Trouve, ajoute et optimise un modèle 3D (.glb) pour un jeu, licence comprise
argument-hint: <slug> <ce qu'il faut, ex : "un tricératops animé">
---

Jeu et besoin : $ARGUMENTS

1. **Chercher** sur Sketchfab (API `api.sketchfab.com/v3/search?type=models&downloadable=true&q=...`, connectée en session cloud) ou chez Quaternius / Kenney / Poly Pizza (CC0).
   - Licences acceptées : **CC0** ou **CC-BY**. Refuser NC (non commercial), ND (pas de modification), « Editorial » et toute licence floue.
   - Pas de personnage ni de marque d'un jeu ou film existant.
   - Préférer peu de polygones (< 30 k triangles pour un objet, < 10 k s'il est répété) et des animations si le jeu en a besoin.
   - Proposer 2-3 candidats (nom, auteur, licence, triangles, lien) et laisser choisir si le choix n'est pas évident.
2. **Télécharger** le .glb dans `games/<slug>/assets/`, nom en français, minuscules, tirets (`triceratops.glb`).
3. **Créditer** dans `games/<slug>/assets/CREDITS.txt` : titre, auteur, lien, licence, fichier, modifications faites. Obligatoire pour CC-BY.
4. **Optimiser** : `npm run optimiser -- games/<slug>/assets/<fichier>.glb`.
   - Si le code doit retrouver un matériau par son nom, ajouter le fichier à `assets/.optimiser-sauf` à la place.
   - Encore trop lourd (> 2 Mo) : `--simplifier 0.5` puis vérifier à l'œil.
5. **Charger** avec `createGLTFLoader()` de `@kit/three.js` (jamais `new GLTFLoader()`). Objet répété → `InstancedMesh`.
6. **Vérifier** : `npm run snap -- <slug>` (captures où le modèle est visible) + `npm run poids -- <slug>`. Regarder les PNG.
7. Résumer : modèle, auteur, licence, poids avant / après, captures.
