# Atelier de jeux

Ta base pour créer plein de petits jeux web avec Claude Code.

## Démarrer

1. Ouvrir ce dossier dans Claude Code.
2. Taper `/nouveau-jeu` suivi de ton idée, ou juste décrire ton idée.
3. Claude crée le jeu, le teste en faisant des captures, et te demande de choisir le style sur une planche d'images.

Pour jouer : `npm run dev` puis http://localhost:5173/ (galerie de tous les jeux).

## Commandes Claude

| Commande | Rôle |
|---|---|
| `/idees [thème]` | 6 idées de jeux, tu choisis |
| `/nouveau-jeu <idée>` | crée un jeu de A à Z |
| `/style <jeu> [envie]` | 3 styles en images, tu choisis |
| `/juice <jeu>` | ajoute effets, sons, sensations |
| `/verifier <jeu>` | joue, regarde, corrige |
| `/perf <jeu>` | mesure et optimise |
| `/modele-3d <jeu> <besoin>` | trouve, crédite et optimise un modèle 3D |
| `/suite [jeu]` | fait le point et lance l'étape suivante |
| `/retours <jeu> <retours>` | corrige d'après un test en famille |
| `/publier <jeu>` | contrôles finaux et mise en ligne |

**Le parcours complet, de l'idée à la tablette : [`docs/flow.md`](docs/flow.md).**

Pas de commande disponible (ex : projets) ? Demande simplement en français : `CLAUDE.md` indique à Claude quel process suivre.

## Contenu

- `CLAUDE.md` : règles que Claude suit automatiquement
- `kit/` : code partagé (boucle de jeu, contrôles, effets, sons, tests)
- `templates/` : gabarits 2D et 3D
- `games/` : tes jeux, un dossier chacun
- `scripts/` : création de jeu, captures automatiques
- `docs/` : parcours (flow), game feel, direction artistique, performance, API du kit, recherche

## Scripts

- `npm run new -- <slug> <2d|3d> "Titre"`
- `npm run snap -- <slug>` (options dans `scripts/snap.mjs`)
- `npm run check` : teste tous les jeux
- `npm run poids` : mémoire et fluidité sur tablette, taille des fichiers
- `npm run lumiere` : lumière précalculée d'un décor (Blender)
- `npm run optimiser -- <fichier.glb | dossier>` : compresse les modèles 3D
- `npm run build` : site statique dans `dist/`, à mettre en ligne (itch.io, GitHub Pages, Netlify...)
