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
- Record de temps et étoiles gardés par niveau et par mode. Tous les niveaux sont ouverts.

## Niveaux (`niveaux.js`)
Une grande surprise par monde, jamais la même recette partout (demande de Bryan).

| # | Monde | Style | Grande surprise | Obstacles |
|---|---|---|---|---|
| 1 | Le jardin | naturel | départ en haut d'un arbre géant, spirale autour du tronc | haies, coccinelles, champignons à rebond, quilles, troncs, plots |
| 2 | La plage | naturel | tube de verre sous la mer ; trois sauts d'île en île sur des cibles | crabes, châteaux de sable, tremplins, passerelle, route fine en virage |
| 3 | Le chantier | naturel | grande descente le long de l'immeuble ; planches dressées à renverser pour faire un pont | marteaux, barre tournante, pilons, poutres en zigzag, nacelle mobile |
| 4 | La banquise | naturel | grotte de glace | sol glissant, pingouins, boules de neige, pont de glace, plots |
| 5 | L'espace | néon | deux loopings à la suite | faible gravité, plateformes mobiles, météores, poutres, pilons, grand saut |
| 6 | Les tuyaux | jouet | passage dans le gros tuyau vert | briques, tuyaux, boulets, boules à piquants, îles, pilons, poutres de brique |
| 7 | Les dinosaures | naturel | canon qui tire la boule dans le volcan, spirale à l'intérieur, sortie juste avant la lave (30 % plus rapide : `vite`) | troncs, raptors, pattes du géant, looping, œufs, balanciers, os |
| 8 | Les aimants | tuile | vue de loin de toute la construction au départ ; route de tuiles magnétiques qui s'assemble devant la boule | tube transparent, cubes, aimants à yeux, plots, barre tournante |
| 9 | Les briques | brique | escaliers géants et murs de briques à casser, un très grand mur à la fin | voitures en face, robots, pilons, poutres, tremplin |
| 10 | Les cubes | cube | promenade en wagonnet dans une mine à cristaux, routes qui s'effondrent derrière la boule | gelées sauteuses, blocs de minerai, cubes de pierre qui roulent, poutres |
| 11 | Les super-héros | heros | balancier au bout d'un fil de toile, d'un toit à l'autre ; ponts de toile qui font rebondir ; boule rouge et bleue | robots du vilain, climatisations, boules à yeux rouges, tremplin en toile |
| 12 | Le concert | concert | la foule porte la boule à bout de bras ; dalles qui jouent la mélodie (8 = feu d'artifice) ; route et décor en rythme ; grande scène à l'arrivée | petits démons, boules à facettes, enceintes, bâton lumineux qui tourne |

Le niveau 6 est un clin d'œil aux jeux de plateforme : formes à nous, aucun personnage, logo ni musique existants.

## Fichiers
`main.js` (physique, règles, écrans), `niveaux.js` (parcours), `piste.js` (courbe et maillage), `objets.js` (formes), `monde.js` (assemblage), `looks.js` (palettes et styles), `lumiere.js` (soleil, ciel, brume, reflets, ombres), `matieres.js` (bois, béton, glace, herbe, eau, matières des objets), `modeles.js` (modèles détaillés), `decor.js` (décor autour), `merveilles.js` (arbre géant, immeuble, tunnels, fond marin, planche, cible), `concert.js` (musique, foule, chanteuses, démons, scène), `heros.js` (ville, toiles, héros, balancier, dessin de la boule), `cubes.js` (blocs en gros pixels, mine, wagonnet, route qui s'effondre), `briques.js` (briques à plots, bonshommes, murs à casser), `tuiles.js` (tuiles transparentes, lumière colorée au sol, tours, route qui s'assemble), `volcan.js`, `faune.js` (animaux animés, arbres du monde dino), `dinos.js` (décor dino), `mer.js` (baleines, orques, tortues qui sautent), `vivant.js` (mouvement des décors : vent, vagues, vols), `pilote.js` (pilote automatique : démo du menu et tests).
Tests : `--query "niv=3&barrieres=1&pilote=1"`.

## Direction artistique
- Style : un style par niveau (choix de Bryan) : naturel, jouet ou néon. `?look=neon` force le même partout.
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
- [x] 10. Publié (`/publier`), galerie Pipoute seulement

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
