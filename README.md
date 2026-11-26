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

## Contenu

- `CLAUDE.md` : règles que Claude suit automatiquement
- `kit/` : code partagé (boucle de jeu, contrôles, effets, sons, tests)
- `templates/` : gabarits 2D et 3D
- `games/` : tes jeux, un dossier chacun
- `scripts/` : création de jeu, captures automatiques
- `docs/` : game feel, direction artistique, performance, API du kit, recherche

## Scripts

- `npm run new -- <slug> <2d|3d> "Titre"`
- `npm run snap -- <slug>` (options dans `scripts/snap.mjs`)
- `npm run check` : teste tous les jeux
- `npm run build` : site statique dans `dist/`, à mettre en ligne (itch.io, GitHub Pages, Netlify...)
