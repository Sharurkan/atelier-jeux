# Direction artistique

Le look "généré par IA" vient de choix génériques. Chaque jeu fixe ses règles dans son `DESIGN.md`.

## Règles

1. **Une palette, rien d'autre.** Prendre une palette de `kit/palettes.js` ou en définir une (5 à 7 couleurs hexa). Toutes les couleurs du jeu en viennent.
2. **Rôles de couleur clairs** : `bg` fond, `primary` joueur, `secondary` bonus, `danger` ennemis, `accent` effets, `muted` décor. Le joueur doit se repérer en un coup d'œil.
3. **Contraste** : joueur et dangers doivent ressortir du décor. Décor plus sombre/désaturé que les éléments interactifs.
4. **Même niveau de détail partout.** Un objet très détaillé dans un monde simple jure.
5. **Silhouettes lisibles** avant les détails. Tester en plissant les yeux sur une capture.
6. **Stylisé, pas réaliste.** Formes simples, couleurs franches, contours ou ombres nettes.
7. **Style en 3 mots** dans la fiche (ex : "doux, rond, pastel") et s'y tenir.

## Recettes 2D (Canvas)

- Formes arrondies (`ctx.roundRect`), ombre portée simple (même forme, décalée, noir 25 %).
- Fond : couleur unie + motif discret (points, grille, dégradé léger). Jamais un fond chargé.
- Contour sombre de 2-3 px sur les personnages = lisibilité immédiate.
- Yeux sur les personnages et ennemis : ça donne de la vie pour presque rien.
- Pixel art : `createCanvas2D({ pixelArt: true, width: 320, height: 180 })`.

## Recettes 3D (three.js)

- `createThree` règle déjà : tone mapping ACES, sRGB, lumière ciel + soleil, ombres douces, brouillard.
- `flatShading: true` + palette = low poly propre.
- Brouillard de la couleur du ciel : profondeur gratuite.
- Caméra un peu haute, légèrement en plongée, qui suit en douceur (lerp).
- Éclairage : 1 soleil qui projette des ombres + 1 hémisphérique. Pas plus.
- Bonus : `emissive` léger pour qu'ils "brillent".

## Assets externes (si les formes en code ne suffisent pas)

- **Kenney** (kenney.nl) : CC0, 2D et 3D, très cohérent.
- **Quaternius** : modèles 3D low poly CC0.
- **OpenGameArt** : vérifier la licence de chaque fichier.
- 3D : format **GLB**, chargé avec `GLTFLoader` (`three/addons/loaders/GLTFLoader.js`).
- Ranger les assets dans `games/<slug>/assets/` et noter la source + licence dans `DESIGN.md`.

## Check visuel (sur chaque capture)

- [ ] On voit tout de suite où est le joueur.
- [ ] Les dangers se distinguent des bonus.
- [ ] Aucune couleur hors palette.
- [ ] HUD lisible, rien de coupé (aussi en `--mobile`).
- [ ] Pas d'écran vide ou de zone morte.
