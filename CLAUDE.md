# Atelier de jeux

Base pour créer plein de petits jeux web. Chaque jeu vit dans `games/<slug>/` et s'appuie sur le kit partagé `kit/`.

## Selon la demande (même sans commande tapée)

Les commandes `/…` ne sont pas toujours disponibles (ex : projets). Quand la demande correspond, **lire le fichier et suivre ses étapes** :

| Demande | Fichier à suivre |
|---|---|
| des idées de jeu | `.claude/commands/idees.md` |
| une idée de jeu à créer | `.claude/commands/nouveau-jeu.md` |
| changer le style, le look, les couleurs | `.claude/commands/style.md` |
| plus d'effets, de sons, de sensations | `.claude/commands/juice.md` |
| « teste », « vérifie », « ça bugue » | `.claude/commands/verifier.md` |
| « ça rame », optimiser, alléger | `.claude/commands/perf.md` |
| ajouter un objet 3D, un animal, un véhicule… (en code d'abord, modèle externe si nécessaire) | `.claude/commands/modele-3d.md` |
| « on en est où ? », reprendre un jeu | `.claude/commands/suite.md` |
| retours d'un test (« les enfants trouvent que… ») | `.claude/commands/retours.md` |
| mettre en ligne, sur la tablette, « c'est fini » | `.claude/commands/publier.md` |

Le parcours complet est dans `docs/flow.md`. Après chaque étape, cocher la section « Avancement » de `games/<slug>/DESIGN.md`.

Pour une modif d'un jeu existant : lire son `DESIGN.md` et son `main.js` d'abord.

## Stack

- Vite + JavaScript (modules ES). Pas de TypeScript, pas de framework UI.
- 2D : Canvas 2D via `createCanvas2D`. 3D : three.js via `@kit/three.js`.
- Pas de nouvelle dépendance npm sans demander.
- Textes du jeu en français.

## Commandes

- `npm run dev` : serveur, galerie sur http://localhost:5173/
- `npm run new -- <slug> <2d|3d> "Titre"` : crée `games/<slug>/` depuis un gabarit
- `npm run snap -- <slug> [options]` : joue le jeu en headless, fait des captures, sort l'état et les erreurs
  - `--actions "right*30,action,wait*60"` : touches tenues N frames (actions : left right up down action action2)
  - `--frames 120` `--shots 3` `--seed 1` `--mobile` `--title` (écran titre) `--cover` (vignette galerie) `--perf` `--query "veh=train"` (paramètres d'URL en plus)
  - sortie : `.snaps/<slug>/*.png` + `rapport.json`
- `npm run check` : capture rapide de tous les jeux (erreurs console)
- `npm run poids [-- <slug>]` : poids des jeux et alertes selon le budget tablette
- `npm run optimiser -- <fichier.glb | dossier> [--essai] [--simplifier 0.5]` : compresse les modèles (gltf-transform)
- `npm run build` : site statique dans `dist/`

## Règles

1. **Toujours se vérifier.** Après chaque changement visible : `npm run snap`, puis ouvrir les PNG avec Read et lire le rapport. Zéro erreur console. Ne jamais dire "c'est fait" sans avoir regardé.
2. **Boucle de jeu d'abord**, avec des formes simples. Menus, contenu et habillage ensuite.
3. Un jeu = ses fichiers dans `games/<slug>/`. Ne pas modifier `kit/` pour un seul jeu. Si une amélioration sert à tous les jeux, la faire dans `kit/`, lancer `npm run check`, et le signaler.
4. Valeurs réglables dans un objet `TUNING` en haut de `main.js`.
5. Aléatoire de gameplay : `rng` (avec graine). Jamais `Math.random()` dans le gameplay. Effets visuels : `fxRng`.
6. Toute la logique dans `update(dt)` (pas fixe 60 Hz). `render()` dessine seulement, sans modifier l'état.
7. Exposer l'état utile dans `state()` de `startGame` : c'est ce que lisent les tests.
8. Contrôles clavier ET tactile. Vérifier avec `--mobile`. Un canvas 16:9 est petit sur téléphone en portrait : choisir le format selon le jeu (ex : `createCanvas2D({ width: 540, height: 960 })` pour un jeu vertical).
9. Perf : pas d'allocation dans la boucle, pools, géométries/matériaux partagés, InstancedMesh pour les objets répétés. Voir `docs/performance.md`.
10. Chaque action du joueur a un retour : son + effet visuel. Voir `docs/game-feel.md`.
11. Une palette par jeu, rien en dehors. Voir `docs/direction-artistique.md`.
12. Assets (modèles, textures, sons) : licence CC0 ou CC-BY uniquement, ligne dans `games/<slug>/assets/CREDITS.txt`. Exception : images générées par une IA dont le modèle est sous licence libre (ex : Apache 2.0), avec le modèle et la page utilisée notés dans `CREDITS.txt`. Modèles chargés avec `createGLTFLoader()` et passés par `npm run optimiser`. Budget : `npm run poids`.
13. Cible principale : tablette Android (Chrome), PWA. Budget chiffré dans `docs/performance.md`.

15. Deux galeries en ligne : `/loulous/` et `/pipoute/` (`galerie.js`). Chaque jeu dit où il apparaît dans son `game.json` : `"pour": ["loulous"]`, `["pipoute"]` ou les deux. Sans `pour`, il n'apparaît que dans la galerie de dev.

## Kit (`@kit/index.js`)

| Module | Rôle |
|---|---|
| `startGame({update, render, state, debugInfo, onPause})` | boucle à pas fixe, hooks de test, pause, mute (M) |
| `input` | `down/pressed/released(action)`, `axis(neg,pos)`, `pointer`, `bindPointer` |
| `juice` | `shake`, `flash`, `hitstop`, `tween`, `punch`, `after`, `ease` |
| `fx2d` | particules et textes flottants 2D (pool) |
| `sfx` / `tone` | sons synthétisés : jump coin hit explode click powerup lose select |
| `rng` / `fxRng` | aléatoire avec graine |
| `createCanvas2D` | canvas à résolution fixe, mis à l'échelle, DPR limité |
| `createUI` | HUD + écrans (titre, pause, fin) |
| `createTouchControls` | boutons tactiles reliés aux actions |
| `palettes` / `applyPalette` | palettes prêtes, variables CSS |
| `store` | sauvegarde locale (record) |
| `@kit/three.js` | `createThree` (rendu réglé), `createParticles3D`, `createGLTFLoader`, `THREE` |

API détaillée : `docs/kit.md`. Les gabarits `templates/2d` et `templates/3d` montrent l'usage complet.
