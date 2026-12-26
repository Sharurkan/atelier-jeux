---
description: Ajoute un objet 3D à un jeu, en formes codées d'abord, avec un modèle externe (.glb) si nécessaire
argument-hint: <slug> <ce qu'il faut, ex : "un tricératops animé">
---

Jeu et besoin : $ARGUMENTS

Étape facultative : un jeu peut être fini sans aucun modèle externe.

## A. En code d'abord

1. **Construire** l'objet avec des formes three.js assemblées, dans la palette du jeu (`docs/direction-artistique.md`). Soigner la silhouette avant les détails. Géométries et matériaux partagés, objet répété → `InstancedMesh`.
2. **Animer** en code si besoin (pattes, roues, queue) : groupes qui pivotent, dans `update(dt)`.
3. **Regarder** : `npm run snap -- <slug>` (captures où l'objet est visible), ouvrir les PNG.
4. **Décider** :
   - Reconnaissable et dans le style du jeu → c'est fini, résumer avec les captures. Ne pas faire la partie B.
   - Raté → une passe de correction, puis regarder encore.

Passer à la partie B seulement si :
- l'objet reste peu reconnaissable après cette correction, ou
- il lui faut une forme ou une animation trop complexe à coder (animal réaliste, personnage articulé), ou
- le jeu utilise déjà des modèles externes et l'objet codé jure à côté, ou
- l'utilisateur demande un modèle externe : aller directement en B.

Dire en une phrase pourquoi on passe en B.

## B. Modèle externe, si nécessaire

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
7. **Remplacer** : supprimer la version codée si elle ne sert plus, et noter le modèle dans « Assets externes » de `DESIGN.md`.
8. Résumer : pourquoi un modèle externe, modèle, auteur, licence, poids avant / après, captures.
