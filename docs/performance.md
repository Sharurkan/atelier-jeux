# Performance

## Mesurer avant d'optimiser

- Ouvrir le jeu avec `?debug` : FPS + infos de `debugInfo()` (draw calls, triangles en 3D).
- `npm run snap -- <slug> --perf` : temps moyen et p95 par frame (update + rendu) en headless.
  Ça mesure le temps CPU (logique + envoi du rendu), pas le GPU. Le chiffre absolu n'est pas celui d'un vrai PC, mais il sert à comparer **avant / après**.
  En 3D, le rapport donne aussi `calls` (draw calls) et `tris` : c'est souvent l'indicateur le plus utile.
- Toujours mesurer avant, puis après chaque optimisation.

## Règles générales

- **Aucune allocation dans la boucle** : pas de `new`, `[]`, `{}` ou `.map()` par frame dans `update`/`render`. Réutiliser des variables.
- **Pools** pour tout ce qui apparaît/disparaît souvent (balles, ennemis, particules). `fx2d` et `createParticles3D` en sont déjà.
- Pas de `JSON`, de DOM ou de `getComputedStyle` dans la boucle. Le HUD passe par `ui.setHud()` qui ne touche au DOM que si le texte change.
- Collisions : grille spatiale si plus de ~200 objets testés entre eux.

## 2D (Canvas)

- Limiter les changements d'état (`fillStyle`, `font`, `globalAlpha`) : regrouper les dessins par couleur.
- Décor statique : le dessiner une fois dans un canvas hors écran, puis `drawImage`.
- Éviter `shadowBlur` (très coûteux). Faire l'ombre avec une forme décalée.
- `createCanvas2D` limite déjà le devicePixelRatio à 2.

## 3D (three.js)

- **Les draw calls coûtent, pas les polygones.** Viser < 100 sur mobile, < 300 sur PC.
- **InstancedMesh** pour les objets répétés (arbres, pièces, cônes). Après placement : `mesh.computeBoundingSphere()`.
- **Partager** géométries et matériaux entre objets identiques.
- Décor statique différent : `BufferGeometryUtils.mergeGeometries`.
- Ombres : seulement les objets qui comptent (`castShadow`). Une seule lumière à ombres.
- **`dispose()`** sur géométries, matériaux et textures retirés : le GPU ne se vide pas tout seul.
- Textures : puissances de 2, taille raisonnable (≤ 1024 sur mobile).
- Post-processing (bloom...) : seulement sur PC, désactivé si `pointer: coarse`.
- `createThree` limite déjà le pixel ratio (1,5 sur mobile, 2 sur PC) et la taille des ombres sur mobile.

## Mobile

- Toujours vérifier `npm run snap -- <slug> --mobile`.
- Physique à 30 Hz possible si le jeu est lourd : `startGame({ hz: 30, ... })`.
- Pas d'effets plein écran coûteux en continu.
