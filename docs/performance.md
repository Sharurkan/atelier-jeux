# Performance

## Mesurer avant d'optimiser

- Ouvrir le jeu avec `?debug` : FPS + infos de `debugInfo()` (draw calls, triangles en 3D).
- `npm run snap -- <slug> --perf` : temps moyen et p95 par frame (update + rendu) en headless.
  Ça mesure le temps CPU (logique + envoi du rendu), pas le GPU. Le chiffre absolu n'est pas celui d'un vrai PC, mais il sert à comparer **avant / après**.
  En 3D, le rapport donne aussi `calls` (draw calls) et `tris` : c'est souvent l'indicateur le plus utile.
- Toujours mesurer avant, puis après chaque optimisation.

## Budget tablette (cible : tablette Android milieu de gamme, Chrome)

| Mesure | Budget | Où le voir |
|---|---|---|
| Mémoire graphique | ≤ 300 Mo (estimation) | `npm run snap -- <slug> --mobile`, puis `npm run poids` |
| Draw calls (3D) | < 100 visé, 150 max | `debug.calls` dans le rapport de `snap` |
| Triangles à l'écran | < 500 k | `debug.tris` |
| Images par seconde | 60 visé, jamais < 30 | `?debug` sur la tablette |

**Pas de plafond de téléchargement** (choix de Bryan, 14 décembre 2026) : chaque jeu prend ce qu'il faut, `npm run poids` donne la taille pour information. Ce qui compte :

- **Mémoire graphique.** Une image WebP ou PNG est décompressée sur la carte : 2048 px = 22 Mo, 1024 px = 5,6 Mo, quel que soit le poids du fichier. En KTX2 : 4 à 8 fois moins.
- **Temps avant de jouer.** Au-delà de quelques Mo : `createLoading()` avec sa barre de progression. Charger d'abord le premier niveau, le reste pendant la partie. Une tablette ne charge pas les fichiers réservés au PC.
- **Hors ligne.** La PWA garde une copie de tout ce qui a été chargé une fois (`public/sw.js`) : un gros jeu occupe d'autant l'espace de la tablette.

Dépassement : le signaler et proposer une piste (instancing, version « -loin », simplification, textures plus petites).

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
- Post-processing (bloom...) : seulement sur PC. `createFinish` s'en charge : sur tablette, couleurs et vignette sans passe en plus.
- `createThree` limite déjà le pixel ratio (1,5 sur mobile, 2 sur PC) et la taille des ombres sur mobile. Avec `quality`, il baisse aussi la résolution tout seul quand ça rame.
- **Lumière précalculée** (`npm run lumiere`) pour le décor fixe : ombres douces et lumière renvoyée, sans calcul sur la tablette. Les objets qui bougent gardent une ombre ronde (`createBlobShadows`) : on peut alors couper les ombres du soleil.
- Textures **KTX2** (`npm run optimiser -- <fichier> --ktx2`) dès que la mémoire graphique dépasse ~150 Mo. Le fichier est souvent plus lourd, la mémoire 4 à 8 fois plus légère.
- Vérifier la **version construite** avant de publier (`npm run build` puis `npm run preview`). Les adresses de fichiers s'écrivent `new URL(`./assets/${nom}.bin`, import.meta.url)` : une condition (`a ? './x' : './y'`) à l'intérieur marche en développement et casse une fois en ligne.

## Mobile

- Toujours vérifier `npm run snap -- <slug> --mobile`.
- Physique à 30 Hz possible si le jeu est lourd : `startGame({ hz: 30, ... })`.
- Pas d'effets plein écran coûteux en continu.

## Pistes pour les prochains jeux

### La recette « beau sur tablette »

Petit monde, style jouet, vue de haut, lumière préparée dans Blender.

1. **Petit monde** : une île, un circuit, une pièce. Tout peut y être soigné.
2. **Style jouet ou maquette** : formes rondes, couleurs franches. Le réalisme coûte cher et se voit vite quand il est raté.
3. **Vue de haut ou de côté** : on ne montre que ce qui est beau. La vue à la première personne est la plus difficile.
4. **Décor en .glb passé par `npm run lumiere`**, puis `applyBaked`, `createBlobShadows` et `createFinish(three, { look: 'jouet' })`.
5. **Du mouvement** : voir `docs/game-feel.md`.

### WebGPU (idée gardée pour un futur jeu, pas pour petit-train)

- Avec `WebGPURenderer` de three.js (`three/webgpu`). Il repasse tout seul en WebGL2 si l'appareil ne sait pas faire.
- Utile quand le jeu a besoin de **milliers d'objets animés** : foule, particules, herbe, eau, calculés par la carte graphique (compute shaders). Ça ne rend pas un jeu simple plus beau.
- Sur Android : Chrome récent et tablette récente seulement. Les calculs sur la carte n'ont pas tous un équivalent en WebGL2 : prévoir une version simple.
- Les effets s'écrivent en TSL, pas en GLSL : `onBeforeCompile`, `ShaderMaterial` et `createFinish` ne marchent pas avec. À décider au tout début d'un jeu.
