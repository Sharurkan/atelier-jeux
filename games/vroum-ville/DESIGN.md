# Vroum Ville

> Fiche de jeu. À remplir avant de coder, à tenir à jour ensuite.

## Pitch
Une petite ville 3D où l'on choisit son véhicule (tracteur, bolide, moto, camion de pompiers, train...) et où chacun a son propre métier à faire.

## Boucle de 30 secondes
On roule librement dans la ville. Une flèche montre la mission du véhicule. On y va, on fait l'action
(arroser le feu, attraper le voleur, ramasser les poubelles, moissonner, passer les anneaux, sauter, livrer, s'arrêter en gare),
on gagne 1 à 3 étoiles selon le temps, et la mission suivante arrive, un peu plus dure.

## Véhicules et métiers
| Véhicule | Conduite | Mission |
|---|---|---|
| Tracteur | lent, à l'aise dans l'herbe | moissonner le champ de blé |
| Bolide F1 | très rapide, nerveux | anneaux chronométrés |
| Sportive | rapide, équilibrée | anneaux chronométrés |
| Supercar | rapide, grosse accélération | anneaux chronométrés |
| Moto cross | agile, à l'aise hors route | sauter sur les tremplins pour attraper les étoiles |
| Moto de course | très rapide, glisse dans l'herbe | anneaux chronométrés |
| Camion | lourd, large | charger une caisse à l'entrepôt et la livrer |
| Camion poubelle | lourd | s'arrêter à côté de chaque poubelle : le bras la vide à l'arrière (lui foncer dedans ne marche pas, elle est solide) |
| Camion de pompiers | moyen | éteindre la maison en feu (lance à eau) |
| Voiture de police | rapide | rattraper la voiture du voleur |
| Train | sur rails : avancer / freiner | s'arrêter pile en gare pour prendre les passagers |

Noms génériques, sans marques ni logos.

## Contrôles
- Clavier : ↑ accélérer, ↓ freiner / reculer, ← → tourner, Espace = action du véhicule (eau, sirène, klaxon), X = garage (changer de véhicule).
- Tactile : ◀ ▶ à gauche ; ▼ ▲ et A à droite ; bouton Garage en haut.

## Règles
- Score : étoiles (1 à 3 par mission selon le temps restant), total gardé en mémoire, et record par véhicule (niveau atteint).
- Défaite : aucune. Temps écoulé = « Raté », la mission recommence.
- Difficulté qui monte : chaque mission réussie monte le niveau du véhicule (plus d'anneaux, de poubelles, voleur plus rapide, feu plus gros, moins de temps).
- Collisions : on rebondit sur les maisons (pas de dégâts). Tout le monde peut sauter sur les tremplins.

## Direction artistique
- Style en 3 mots : jouet, franc, ensoleillé.
- Look retenu (LOOKS dans main.js) : `jouet` (choisi contre `soir` coucher de soleil et `pastel` doux).
- Palette : HUD fond `#23314f`, texte `#ffffff`, principal `#ff5a4e`, bonus `#ffc93c`, effets `#4fc3f7`. Ciel `#9fd8f5`. Couleurs des objets dans `BASE` (main.js), toutes tirées de là.
- Objectif toujours signalé par une flèche jaune au sol devant le véhicule + une colonne de lumière jaune.

## Moments de juice
| Moment | Effet |
|---|---|
| Mission réussie | pluie d'étoiles, son powerup, étoiles qui pop dans le HUD |
| Choc contre un mur | secousse, petit hitstop, son hit, étincelles |
| Atterrissage d'un saut | squash du véhicule, poussière, secousse légère |
| Action du véhicule | jet d'eau / gyrophare + sirène / klaxon |
| Objet ramassé (poubelle, blé, anneau) | particules, son, +1 flottant |

## Hors périmètre (v1)
- Piétons, circulation, feux rouges.
- Dégâts, essence, argent, boutique.
- (Mini-carte ajoutée après la v1 : ronde, tournée dans le sens du véhicule, objectifs en jaune.)
- Multijoueur.

## Tests
- `npm run snap -- vroum-ville --query "veh=train"` : démarre avec un véhicule donné.
- En mode test, `window.__vv` donne accès au joueur et aux missions (`tp(x, z, a)` pour téléporter).

## Assets externes
- Véhicules : 12 modèles Sketchfab CC-BY 4.0 (auteurs et liens dans `assets/CREDITS.txt`, noms sur l'écran titre). Préparés avec `outils/pack_vehicules.py` (Blender) : avant = +z, taille réelle, roues séparées (`wheel_F*` / `wheel_R*`, origine sur l'axe : elles tournent, celles de devant braquent), textures WebP 512 px. ~12 Mo. Roues des motos mesurées à la main (`WHEELS` dans le script).
- Si un fichier manque, le véhicule en formes simples (code) est utilisé.
- Pilotes des motos, gyrophares, lance à eau : formes simples ajoutées dans le code.
- La ville reste en formes simples (style jouet).
