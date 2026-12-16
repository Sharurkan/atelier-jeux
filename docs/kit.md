# API du kit

Import : `import { ... } from '@kit/index.js'` et `import '@kit/ui.css'`.
3D : `import { THREE, createThree, createParticles3D } from '@kit/three.js'`.

## startGame(options) → loop
```js
const loop = startGame({
  update(dt, frame) {},   // logique, pas fixe (hz, défaut 60)
  render(alpha) {},       // dessin seulement
  state: () => ({}),      // état lu par snap (JSON)
  debugInfo: () => ({}),  // affiché avec ?debug (3D : three.info)
  onPause(paused) {},     // Échap / P
  hz: 60,
});
loop.pause(true); loop.timeScale = 0.3; loop.frame;
```
Touche M = couper le son (géré par le kit).

## input
- `input.down('left')`, `input.pressed('action')` (cette frame), `input.released(...)`
- `input.axis('left', 'right')` → -1, 0, 1
- `input.anyPressed()`
- `input.pointer` → `{ x, y, down, pressed, released }`
- `input.bindPointer(element, mapFn)` : en 2D `input.bindPointer(view.canvas, view.toLocal)`
- `input.setMap({ jump: ['Space'], ... })` : remplacer les touches
- Actions par défaut : `left right up down` (flèches + ZQSD/WASD), `action` (Espace, Entrée), `action2` (X, Maj)
- `isTouch` : écran tactile

## juice
- `juice.shake(amount 0..1, maxPx)` puis appliquer `juice.offset` `{x, y, angle}` à la caméra/au monde
- `juice.flash(color, durée, alpha)` puis `ui.syncFlash()` dans render (ou dessiner `juice.flashAlpha`)
- `juice.hitstop(0.06)`
- `juice.tween(obj, { x: 10 }, durée, ease.outBack, onDone)`
- `juice.punch(obj, 'scale', 0.3)` : pop élastique
- `juice.after(secondes, fn)` : minuterie en temps de jeu
- `ease` : linear, inQuad, outQuad, inOutQuad, outCubic, inOutCubic, outBack, outElastic, outBounce

## fx2d (2D)
- `fx2d.burst({ x, y, count, speed: [min,max], angle, spread, life, size, colors, gravity, drag, shape: 'square'|'circle' })`
- `fx2d.text(x, y, '+1', { color, size, rise, life })`
- `fx2d.draw(ctx)` dans render (après le monde), `fx2d.clear()` au restart

## createParticles3D(scene) (3D)
- `particles.burst({ position, count, speed, lift, lifeTime, colors, gravity })`

## Son
- `sfx.jump() coin() hit() explode() click() select() powerup() lose()`
- `tone({ type, freq, to, dur, vol, vary, noise, delay })` pour un son sur mesure
- `toggleMute()`, `setMuted(bool)`, `isMuted()`

## Aléatoire
- `rng.next() range(a,b) int(a,b) pick(arr) chance(p) sign() shuffle(arr)` : gameplay
- `fxRng` : même API, pour les effets visuels
- `createRng(seed)` : générateur séparé

## Affichage
- `createCanvas2D({ width, height, pixelArt })` → `{ canvas, ctx, width, height, begin(bg), toLocal(x, y) }`
- `createThree({ background, fog: [near, far], shadows, fov })` → `{ renderer, scene, camera, sun, hemi, render(), followShadow(v), info() }`
- Avec `quality` (voir plus bas), `createThree({ quality })` règle netteté, ombres et résolution adaptée
- `createUI()` → `{ setHud(html), show({ title, text, button, onClick }), hide(), visible, syncFlash() }`
- `createTouchControls({ left: ['left','right'], right: ['action'], labels })`

## Style
- `palettes` : sunset, ocean, forest, candy, retro, mono, desert, neon
- `applyPalette(p)` → variables CSS `--bg --fg --primary --secondary --accent --danger --muted`
- `createLoading('Titre')` → `{ track([promesses]), done(), fail(texte) }` : écran de chargement avec progression
- `pickLook(LOOKS)` → le look de `?look=xxx`, sinon le premier

## Qualité d'image (Ultra, Haute, Tablette)
```js
const quality = createQuality();              // détection automatique, ou choix du joueur
const three = createThree({ quality });
Math.round(400 * quality.density);            // moins de décor sur tablette (jamais le gameplay)
quality.mountPicker(panneau);                  // boutons « Image » sur l'écran titre
```
- `quality` : `id label auto pixelRatio shadowMap anisotropy density textures samples finish`. Remplacer une valeur : `createQuality({ profiles: { tablette: { density: 0.3 } } })`
- Écran tactile → Tablette ; carte graphique puissante → Ultra ; sinon Haute. `?qualite=tablette` pour essayer. En test : Haute, ou Tablette avec `--mobile`
- La résolution baisse par petits pas quand le jeu passe sous ~50 images/s, puis remonte (jamais en test)

## Finition d'image
```js
createFinish(three, { look: 'jouet' });                            // naturel, jouet, doux, cine, nuit
createFinish(three, { look: 'cine', vignette: 0.3, warmth: 0.2, lut: await loadLUT(url) });
```
- Réglages : `tone exposure contrast saturation warmth shadows highlights vignette`, plus `lut` (.cube) et `lutIntensity`
- À appeler une fois, juste après `createThree`. Sur tablette (`'direct'`) : aucune passe en plus, la LUT est approchée. Sur PC (`'full'`) : passe finale, LUT exacte

## Décor à lumière précalculée
```
npm run lumiere -- decor.glb games/<slug>/assets/decor.glb [--ao] [--taille 1024] [--qualite 128] [--sauf porte,roue] [--ktx2]
```
```js
const { scene: decor } = await createGLTFLoader().loadAsync(url);
three.scene.add(applyBaked(decor));           // avant le premier rendu
const blobs = createBlobShadows(three.scene); // ombres rondes des objets qui bougent
blobs.set(0, x, solY, z, 0.6);
```
- Accepte un .glb, ou un .blend avec ses propres lampes. Demande Blender. Environ 1 min 30 pour 50 objets en 1024 px
- Par défaut le soleil et le ciel sont accordés à ceux de `createThree`. Le décor ne réagit plus aux lampes du jeu ; `--ao` garde l'éclairage normal et n'ajoute que les ombres de contact
- Le décor doit rester immobile. Une seule image de lumière par fichier : couper un grand monde en plusieurs .glb

## Textures KTX2
```js
import { createKTX2Loader } from '@kit/ktx2.js';
const loader = createGLTFLoader(null, { ktx2: createKTX2Loader(three.renderer) });
```
Fichiers créés par `npm run optimiser -- <fichier.glb> --ktx2` (demande KTX-Software, gratuit).

## Divers
- `store.get(k, défaut)`, `store.set(k, v)`, `store.best('best', score)` → true si record
- `params` : `test debug seed mute look get(k) num(k)`
- `clamp lerp damp dist`

## Paramètres d'URL
`?debug` FPS et infos · `?seed=42` partie rejouable · `?look=b` variante visuelle · `?mute` · `?touch` force les boutons tactiles · `?test` mode test (pas de boucle auto)
