# Turbo Dino

> Ma version de « Super Kart Famille » (`C:\DEV\mon-jeu-kart`), refaite sur le socle de l'atelier.

## Pitch
Course de karts sur une île à dinosaures : on ramasse des bonbons qui remplissent le turbo, et on le déclenche au bon moment pour doubler.

## Boucle de 30 secondes
Un tour de circuit : tenir les virages (un virage tenu fait des étincelles puis un mini-turbo),
passer sur les flèches et les tremplins, ramasser les rangées de bonbons, lâcher le turbo dans une ligne droite pour doubler.

## Contrôles
- Le kart accélère tout seul (comme le « mode auto » de l'original, mais pour tout le monde).
- Clavier : ← → pour tourner, Espace (ou ↑) pour le turbo.
- Tactile : deux gros boutons ◀ ▶ à gauche, un gros bouton TURBO à droite.
- Aide au volant : sans appui, le kart se remet doucement dans le sens de la piste.

## Règles
- Score : place à l'arrivée (5 karts), temps total, record du meilleur temps.
- Défaite : aucune. On finit toujours la course. 5e = « Encore une ! ».
- Difficulté qui monte : tour 1 calme, tour 2 des rochers tombent du volcan sur la piste, tour 3 les adversaires roulent au maximum.
- Élastique : les adversaires rattrapent si on est loin devant, attendent si on est loin derrière.

## Ce que je change par rapport à l'original
| Original | Turbo Dino | Pourquoi |
|---|---|---|
| Gaz + frein + direction, ou mode auto | Gaz auto pour tous, 1 bouton d'action (turbo) | Un choix à faire (quand lâcher le turbo) au lieu d'un bouton à tenir |
| Inclinaison de la tablette (~400 lignes de gestion d'écran et capteurs) | Boutons seuls | Fragile selon les tablettes, et le jeu doit marcher partout |
| Bonbons = monnaie de boutique | Bonbons = carburant du turbo | Ramasser a un effet tout de suite sur la course |
| 7 grandes scènes animées (raptors, T-rex, aquarium...) ~8 000 lignes | Un volcan qui crache des rochers au tour 2 | Une seule scène, mais qui change le jeu |
| Ombres et résolution adaptative pour tenir 45 i/s | Ombres « pastille », tout le décor en InstancedMesh, < 40 draw calls | Fluide sans réglage automatique |

## Direction artistique
- Style en 3 mots : chaud, low poly, jungle.
- Look retenu (LOOKS dans main.js) : `jurassique` (choisi contre `jouet` pastel et `nuit` volcanique).
- Palette : fond `#2a1e17`, texte `#fff6e5`, joueur `#ff5d3a`, bonus `#ffd23f`, effets `#5ad1e8`, décor `#6f8f3a`. Ciel `#ffcf8a`.

## Perf (mesurée)
- 18 à 21 draw calls en course, ~53 000 triangles, aucune ombre calculée (pastilles).
- `snap --perf` : 0,1 ms par frame en moyenne (p95 0,2 ms) côté CPU.

## Moments de juice
| Moment | Effet |
|---|---|
| Turbo | champ de vision qui s'ouvre, flammes, lignes de vitesse, souffle |
| Bonbon | pop + son montant, jauge qui rebondit |
| Virage tenu | étincelles bleues puis orange, mini-turbo en sortie |
| Tremplin | étirement au décollage, écrasement + poussière + petite secousse à l'atterrissage |
| Dépassement | « +1 » qui saute sur la place, petit son |
| Rocher / mur | secousse, toupie, son de choc |
| Arrivée | confettis, fanfare, ralenti |

## Hors périmètre (v1)
- Choix du pilote et du kart, boutique, plusieurs circuits.
- Photos de la famille sur les pilotes (possible ensuite : les sprites de l'original sont réutilisables).
- Objets à lancer sur les adversaires.

## Assets externes
Aucun.
