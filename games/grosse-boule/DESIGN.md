# Roule ma boule

> Fiche de jeu. À tenir à jour.

## Pitch
Une boule roule sur une piste suspendue pleine d'obstacles, jusqu'aux dix quilles de l'arrivée.

## Boucle de 30 secondes
Accélérer, viser les pièces, contourner ou attendre un obstacle, sauter un trou, passer le point de passage, recommencer. À la fin : strike ?

## Contrôles
- Clavier : ↑ accélérer, ↓ freiner (puis reculer), ← → tourner, Échap / P pause.
- Tactile : poser le doigt = avancer, glisser de côté = tourner, tirer vers le bas = freiner, lâcher = roue libre. N'importe où sur l'écran, d'une seule main.

## Règles
- **Avec barrières** : on ne peut pas tomber, les trous sont couverts d'un pont, la boule avance seule et contourne les obstacles. Si elle reste coincée 3,5 s, elle passe au travers : on gagne toujours.
  Étoiles : arrivée, 50 % des pièces, 85 % des pièces.
- **Sans barrières** : 5 boules, retour au dernier point de passage. Plus de boules = perdu.
  Étoiles : arrivée, 60 % des pièces, aucune chute.
- Record de temps et étoiles gardés par niveau et par mode. Les 12 mondes sont ouverts ; dans un monde, finir un niveau ouvre le suivant.

## Niveaux
12 mondes de 5 niveaux = 60. Niveaux 1 à 4 : parcours de 25 à 45 s, une idée chacun (`parcours-a/b/c.js`). Niveau 5 : le grand final, avec la grande surprise du monde (`niveaux.js`).

Deux règles (demandes de Bryan) : **un obstacle n'existe que dans un seul monde**, et jamais la même recette d'un niveau à l'autre. Seuls les blocs, turbos, tremplins, tunnels, trous et pièces servent dans plusieurs mondes.

| # | Monde | Style | Niveaux 1 à 4 | Grand final | Obstacles à lui seul |
|---|---|---|---|---|---|
| 1 | Le jardin | naturel | promenade, grand bowling, champ des taupes, arrosage | spirale de l'arbre géant | taupes, jets d'eau, quilles sur la route |
| 2 | La plage | naturel | dunes, crabes, saut des méduses, pieuvre géante | tube sous la mer | vagues, tentacules, méduses à rebond, crabes |
| 3 | Le chantier | naturel | tapis roulants, aimant de la grue, marteaux, tout en haut | descente de l'immeuble | tapis roulants, grue, monte-charge, marteaux, planches, poutres |
| 4 | La banquise | naturel | file des pingouins, tempête, boule de neige géante, saut à ski | grotte de glace | pingouins, blizzard, avalanche |
| 5 | L'espace | néon | on flotte, portails, trous noirs, satellites | double looping | zones sans gravité, portails, trous noirs, barres, plateformes mobiles |
| 6 | Les tuyaux | jouet | champignons, plantes affamées, ponts secrets, flipper | gros tuyau vert | plantes, boutons et ponts, champignons, plots |
| 7 | Les dinosaures | naturel | bébés dinos, geysers, marais, sous les géants | canon et volcan | œufs (le bébé suit la boule), geysers, boue, queues, pattes de géant |
| 8 | Les aimants | tuile | change de couleur, toboggan transparent, route magique, tour des couleurs | grande construction vue de loin | anneaux et portes de couleur, route qui s'assemble |
| 9 | Les briques | brique | escalier géant, casse tout, dominos, pont en kit | mur du château | dominos, catapulte, briques à ramasser pour le pont, murs, voitures en face |
| 10 | Les cubes | cube | pistons, ça va exploser, tout s'écroule, train de la mine | mine aux cristaux | pistons, explosifs, route fragile, wagonnet |
| 11 | Les super-héros | heros | sur les toits, boing boing, drones espions, métro volant | grand balancier | drones, métro, ponts de toile, balancier |
| 12 | Le concert | concert | répétition, lasers, platines du DJ, confettis | grande scène | lasers, platines, démons à chasser, canons à confettis, dalles à musique, foule |

Le monde 6 est un clin d'œil aux jeux de plateforme : formes à nous, aucun personnage, logo ni musique existants.

## Fichiers
`main.js` (physique, règles, écrans), `niveaux.js` (mondes et grands finals), `parcours-a/b/c.js` (niveaux 1 à 4), `troncon.js` (T et lumières), `trouvailles.js` + `trouvailles-a/b/c.js` + `chocs.js` (obstacles propres à chaque monde), `piste.js` (courbe et maillage), `objets.js` (formes), `monde.js` (assemblage), `looks.js` (palettes et styles), `lumiere.js` (soleil, ciel, brume, reflets, ombres), `matieres.js` (bois, béton, glace, herbe, eau, matières des objets), `modeles.js` (modèles détaillés), `decor.js` (décor autour), `merveilles.js` (arbre géant, immeuble, tunnels, fond marin, planche, cible), `concert.js` (musique, foule, chanteuses, démons, scène), `heros.js` (ville, toiles, héros, balancier, dessin de la boule), `cubes.js` (blocs en gros pixels, mine, wagonnet, route qui s'effondre), `briques.js` (briques à plots, bonshommes, murs à casser), `tuiles.js` (tuiles transparentes, lumière colorée au sol, tours, route qui s'assemble), `volcan.js`, `faune.js` (animaux animés, arbres du monde dino), `dinos.js` (décor dino), `mer.js` (baleines, orques, tortues qui sautent), `vivant.js` (mouvement des décors : vent, vagues, vols), `pilote.js` (pilote automatique : démo du menu et tests).
Tests : `--query "monde=4&niv=3&barrieres=1&pilote=1"` (`&s=320` pour partir de 320 m).

## Direction artistique
- Style : un style par niveau (choix de Bryan) : naturel, jouet ou néon. `?look=neon` force le même partout.
- Lumière : chaque niveau a son heure (matin, soir, nuit, brume), via `air` dans les parcours.
- Palette : une par monde dans `looks.js`. Partout : boule bleue ou cyan, danger rouge, bonus jaune.

- Réalisme (demande de Bryan) : la lumière d'abord. Soleil bas, ombres longues, brume dorée vers le soleil, reflets du ciel. Tout est calculé, sauf la lave et la roche du volcan, les arbres du monde dino et les animaux (`assets/`).
- Rien n'est figé : les décors bougent dans tous les mondes.
- Tablette : si l'image tombe sous 48 par seconde, la finesse baisse toute seule, puis les ombres du décor. Seul le décor proche est dessiné.

## Moments de juice
| Moment | Effet |
|---|---|
| Pièce | note qui monte, éclats |
| Choc | arrêt bref, secousse, écrasement, particules |
| Turbo | souffle, champ de vision qui s'ouvre, traînée |
| Champignon, atterrissage | étirement ou écrasement, poussière |

## Hors périmètre (v1)
Musique (sauf au concert), choix de la boule, deux joueurs, éditeur de niveaux.

## Assets externes
Animaux, textures de lave et de roche, arbres : voir `assets/CREDITS.txt`. Chargés seulement pour le monde qui s'en sert.

## Avancement
> Coché au fur et à mesure. `/suite` (ou « on en est où ? ») lit cette liste et propose l'étape suivante.

- [x] 1. Fiche remplie (pitch, boucle, contrôles, règles)
- [x] 2. Boucle de jeu jouable (formes simples), vérifiée par captures
- [x] 3. Style choisi sur la planche
- [x] 4. Juice + sons
- [x] 5. Habillage : titre, fin de partie, record, consignes
- [x] 6. Mobile / tablette vérifié (`--mobile`)
- [x] 7. Assets externes crédités et optimisés (`npm run poids`), à cocher aussi s'il n'y en a aucun
- [x] 8. Vignette + description (`game.json`)
- [ ] 9. Test en famille (`/retours`)
- [x] 10. Publié (`/publier`), galeries Loulous et Pipoute

## Retours de test
| Date | Testeur | Retour | Décision |
|---|---|---|---|
| 26/12/2026 | Bryan | « Vraiment pas mal » : plus rapide, décors plus fournis, plus d'obstacles, routes très fines, poutres | fait |
| 26/12/2026 | Bryan | Décors plus réalistes, jouer avec la lumière, puis pareil pour camions, baleines, etc. | fait |
| 26/12/2026 | Bryan | Un monde dinosaure, réaliste ; descente en spirale dans le volcan ; lave et volcan plus réalistes | fait (niveau 7) |
| 26/12/2026 | Bryan | Les décors ne bougent pas | fait : animés dans tous les mondes |
| 26/12/2026 | Bryan | Route dino bien, un peu lente | fait : 30 % plus rapide |
| 26/12/2026 | Bryan | Niveaux diversifiés, pas de looping partout | fait : une surprise par monde |
| 26/12/2026 | Bryan | Planche à faire tomber pour passer dessus, sauts où atterrir au bon endroit | fait (chantier, plage) |
| 26/12/2026 | Bryan | Un monde en tuiles magnétiques transparentes, avec la construction vue de loin au début | fait (niveau 8) |
| 26/12/2026 | Bryan | Un monde en briques à plots | fait (niveau 9) |
| 26/12/2026 | Bryan | Un monde tout en cubes | fait (niveau 10) |
| 26/12/2026 | Bryan | Un monde super-héros, boule rouge et bleue avec des fils de toile | fait (niveau 11) |
| 26/12/2026 | Bryan | Un monde concert K-pop avec des démons | fait (niveau 12, personnages et musique inventés) |
| 26/12/2026 | Bryan | Les 3 chanteuses doivent faire penser à Huntrix, ajouter le chat | fait : clin d'œil par les coiffures (cheveux roses, tresse violette, chignons noirs) et gros chat-tigre bleu, sans logo ni copie |
| 27/12/2026 | Bryan | Plus de niveaux : 5 par monde | fait : 60 niveaux |
| 27/12/2026 | Bryan | Obstacles trop semblables d'un monde à l'autre | fait : 33 nouveaux obstacles, chacun dans un seul monde |
