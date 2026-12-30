# Vroum Ville

> Fiche de jeu. À remplir avant de coder, à tenir à jour ensuite.

## Pitch
Une petite ville 3D où l'on choisit son véhicule (tracteur, bolide, moto, camion de pompiers, train...) et où chacun a son propre métier à faire.

## Boucle de 30 secondes
On roule librement dans la ville. Une flèche montre la mission du véhicule. On y va, on fait l'action
(arroser le feu, sauver un chat, attraper le voleur, flasher les chauffards, ramasser les poubelles, moissonner,
rentrer le foin, passer les anneaux, battre un rival, conduire un client, sauter, livrer, remorquer, faire monter les passagers),
on gagne 1 à 3 étoiles selon le temps, et la mission suivante arrive, un peu plus dure.

## Véhicules et métiers
| Véhicule | Conduite | Missions (1re au niveau 1, 2e au niveau 2, puis au hasard) |
|---|---|---|
| Tracteur | lent, à l'aise dans l'herbe | dans l'ordre, l'année à la ferme : labour, semis, moisson, foin, vaches |
| Bolide F1 | très rapide, nerveux | course chrono ; à fond ; rival |
| Sportive | rapide, équilibrée | course chrono ; à fond ; taxi ; rival |
| Supercar | rapide, grosse accélération | course chrono ; à fond ; rival ; taxi |
| Moto cross | agile, à l'aise hors route | sauts ; rival |
| Moto de course | très rapide, glisse dans l'herbe | course chrono ; à fond ; taxi ; rival |
| Camion | lourd, large | livraison ; dépannage ; déménagement |
| Camion poubelle | lourd | tournée des poubelles ; grand nettoyage |
| Camion de pompiers | moyen | feu ; chat sur le toit ; sauvetage à l'échelle ; feux d'herbe |
| Voiture de police | rapide | poursuite ; contrôle radar ; enfant perdu |
| Train | sur rails : une pédale, freine dès qu'on lâche | gares avec passagers ; vaches sur la voie |

Noms génériques, sans marques ni logos.

### Voitures de sport
- 15 véhicules détaillés (CC-BY) : spider, retro, gt, legende, taureau, suv, muscle, turbo, berlinette, papaye, hyper, moto, cross, police, tracteur. Couleurs dans `PEINTURES` (vehicles.js). `<id>.glb` sur PC (110 000 triangles au plus), `<id>-t.glb` sur tablette (6 000 à 41 000).
- Préparation : `outils/pack_sport.py` (Blender : logos enlevés, roues séparées, faces cachées supprimées, ombres peintes dans les sommets) puis `outils/pack_sport.mjs` (allège et compresse). `outils/sans-marques.mjs` efface les sponsors de la F1.
- Matières partagées dans `carrosserie.js` : vernis (PC seulement), vitres teintées simples, phares, chromes. Jamais de `transmission`.
- Pilotes des deux motos modelés par `outils/pilote.py` (groupe `pilote` du modèle). `FICHES` (sport.js) : formes de secours si un fichier manque.
- Pour en ajouter une : une ligne dans `CONF` (pack_sport.py), les deux scripts, une ligne dans `PEINTURES` et une dans `VEHICLES` (vehicles.js), l'auteur dans CREDITS.txt et sur l'écran titre. Marques à enlever : boîtes dans `outils/pack_sport_boites.json`.

### Vitesses
- `maxSpeed` : vitesse en ville, celle qui règle les missions. `top` : vraie pointe (m/s), affichée au garage en km/h.
- Pointe : tracteur 45, camion et poubelle 90, pompiers 110, train 120, moto cross 130, police 230, retro 240, muscle 250, legende 295, moto 300, suv 305, sportive 310, gt 315, spider et taureau 325, turbo 330, berlinette 340, papaye 345, supercar 350, F1 360, hyper 420.
- On ne dépasse la vitesse de ville que si la route est libre et droite devant (`vitesseLibre` dans main.js). La voiture ralentit toute seule avant un virage, un bout de rue ou un objectif.
- Pédale lâchée : arrêt en 0,7 s à toutes les vitesses (39 m à 420 km/h). Direction plus douce à grande vitesse, flèches lâchées le nez se remet dans l'axe. Chocs vérifiés tous les 0,6 m.

## Les missions (`missions.js`)
Nouveaux métiers dans `metiers.js` (même contrat, plus `progress()` = [fait, total] et `wants()` = le bouton A doit clignoter). Véhicule absent de `TYPES` = voiture rapide.
Tirage avec `rng`, jamais deux fois la même de suite. Table `TYPES` en haut du fichier. `?mission=xxx` force un type (tests).

| Mission | Ce qu'on fait | Ce qui monte avec le niveau |
|---|---|---|
| course | passer les anneaux sur les rues | plus d'anneaux, moins de marge |
| rival | anneaux contre une voiture pilotée (3-2-1, « Tu passes devant ! ») ; si elle finit avant : raté | plus d'anneaux, rival plus rapide (un peu d'élastique) |
| poubelles | s'arrêter à côté de chaque poubelle : le bras la vide (elle est solide) | plus de poubelles |
| nettoyage | rouler sur les papiers envolés dans la rue, combos | plus de papiers, plus de rues |
| feu | arroser la maison (Espace / A) | feu plus gros ; 2 maisons (niv. 3), 3 (niv. 6). Les flammes s'éteignent une par une et ne repartent jamais |
| chat | s'arrêter au pied de la maison, tenir Espace : l'échelle monte, le chat descend ; le ramener à son maître | moins de temps |
| poursuite | mettre la sirène (le voleur ralentit de 22 %) et le toucher | voleur plus rapide |
| radar | se garer sur le rond jaune, Espace quand un chauffard (> 50 km/h) passe ; flasher une voiture sage = −5 s | plus de flashs, vitesses plus proches de 50, plus d'indice après le niv. 3 |
| labour, semis, moisson | rouler sur tout le champ avec la charrue, le semoir ou la barre de coupe ; après 2,5 s sans rien faire, la flèche montre un coin à finir | plus de surface |
| vaches | charger le foin à la grange, s'arrêter près de chaque groupe : elles viennent manger | plus de groupes |
| sauvetage | s'arrêter sur le rond, tenir A : l'échelle descend les gens du toit un par un ; puis éteindre le feu | plus de gens |
| herbes | rouler le long d'une route de campagne en arrosant les flammes | plus de flammes |
| perdu | prendre l'enfant, le ramener à ses parents | moins de temps |
| déménagement | charger 4 meubles dans une maison, les décharger dans l'autre | moins de temps |
| troupeau | siffler (A) à moins de 45 m : la vache quitte les rails. Jamais de choc : le train s'arrête devant | plus de vaches |
| vitesse | sur la plus longue ligne droite, cumuler des secondes à fond ; record en km/h gardé par véhicule (`vv-vmax`) | vitesse demandée plus proche du maximum, plus longtemps |
| foin | ramasser les bottes une par une, les empiler contre la grange | plus de bottes |
| livraison | charger à l'entrepôt, livrer chaque maison | 2 caisses (niv. 2), 3 (niv. 5) |
| dépannage | s'arrêter devant la voiture en panne (fumée), la remorquer au garage | moins de temps |
| taxi | le client fait signe, il monte ; on le dépose, il rentre chez lui | 2 clients (niv. 2), 3 (niv. 5) |
| sauts | sauter pour attraper l'étoile au bout du tremplin | plus d'étoiles |
| gare | s'arrêter en gare : ceux du train descendent, ceux du quai montent ; compteur « Passagers » dans le texte de mission ; ils descendent à la gare suivante | plus de monde ; 2 gares (niv. 3), 3 (niv. 6) |

Personnages (quai, taxi, maître du chat) : pool de 48 figurines jouet en InstancedMesh (jambes, corps coloré, tête, cheveux).
Retours : note qui monte à chaque objet (`ding`), petits jingles, particules, textes qui pop, toast de fin propre à la mission.

## Contrôles
- Principe : une seule pédale. On appuie, ça avance ; on lâche, ça freine très fort (arrêt en moins d'une seconde, train compris). Pas d'inertie : les joueurs sont petits.
- Clavier : ↑ accélérer, ← → tourner, ↓ reculer (en plus, pour les grands), Espace = action du véhicule (eau, sirène, klaxon), X = garage (changer de véhicule).
- Tactile : grosses flèches ◀ ▶ à gauche ; une pédale à droite, A au-dessus ; bouton Garage en haut.
- Sans marche arrière tactile : coincé contre un mur avec la pédale enfoncée, le véhicule recule et se retourne tout seul. Gare dépassée de moins de 60 m : pédale lâchée, le train revient tout seul au quai.

## Règles
- Score : étoiles (1 à 3 par mission selon le temps restant), total gardé en mémoire, et record par véhicule (niveau atteint).
- Défaite : aucune. Temps écoulé (ou rival arrivé avant) = « Raté », la mission recommence.
- Difficulté qui monte : chaque mission réussie monte le niveau du véhicule (voir le tableau des missions).
- Collisions : on rebondit sur les maisons (pas de dégâts). Tout le monde peut sauter sur les tremplins.

## Direction artistique
- Style en 3 mots : réaliste, plein été, lisible. (Avant la v2.0 : style jouet, formes simples.)
- Look (LOOKS dans main.js) : `reel`. Vraies matières, soleil franc, reflets du ciel. Les objets de mission gardent des couleurs vives pour rester faciles à repérer.
- Palette : HUD fond `#23314f`, texte `#ffffff`, principal `#ff5a4e`, bonus `#ffc93c`, effets `#4fc3f7`. Brume et horizon `#b4c9dc`. Couleurs des objets dans `BASE` (main.js), toutes tirées de là.
- Objectif toujours signalé par un chemin de chevrons jaunes au sol qui suit les rues (`gps.js`), une flèche devant le véhicule et une colonne de lumière jaune.
- Sans savoir lire : pictogramme de la mission, ronds ou barre d'avancement, bouton A qui clignote quand il faut appuyer.

## Moments de juice
| Moment | Effet |
|---|---|
| Mission réussie | pluie d'étoiles, son powerup, étoiles qui pop dans le HUD |
| Choc contre un mur | secousse, petit hitstop, son hit, étincelles |
| Atterrissage d'un saut | squash du véhicule, poussière, secousse légère |
| Action du véhicule | jet d'eau / gyrophare + sirène / klaxon |
| Objet ramassé (poubelle, blé, anneau) | particules, son, +1 flottant |

## La ville (`town.js`)
- Monde de 624 m (-312 à 312). Rues de 15 m avec trottoirs de 3 m, routes de campagne de 13 m, autoroute de 26 m (2 x 3 voies). Rues larges exprès : les petits conducteurs débordent.
- Une rue tous les 48 m. Pâté = 48 - rue - 2 trottoirs = 27 m : si on élargit les rues, il faut aussi les écarter.
- Peu d'arbres (230 au plus, haies des champs en plus) et aucun arbre planté au hasard à moins de 7 m d'une chaussée.
- Quartiers (un pâté tous les 48 m, liste `BLOCKS`) :
  - centre : caserne, police, entrepôt, garage, parc à fontaine, mairie, commerces, immeubles, maisons ;
  - ouest : immeubles, commerces, supermarché et son parking, stade ;
  - sud : école, maisons, square (toboggan, bac à sable) ;
  - nord : lotissement.
- Détails : passages piétons, 3 ronds-points, stops, lampadaires, haies, bancs, voitures garées, auvents des commerces, station-service, ferme, silos, éoliennes, ballots de paille, champs cultivés, rivière.
- L'autoroute (`autoroute.js`), pour rouler à fond : deux lignes droites de 3 km (z = -231 et z = -411, x de -1500 à 1500) reliées par deux virages de rayon 90. Boucle de 6,5 km, un tour en 70 s à 337 km/h.
  - La droite sud passe au nord de la ville. On y monte par x = -276, -24 ou 228 (glissières ouvertes là, et devant la station-service). Tout le reste est hors du carré de 624 m.
  - Glissières des deux côtés : on glisse le long, on ne sort jamais. Pédale enfoncée sans tourner, elles suffisent à passer le virage.
  - La route n'est pas dans le plan dessiné : `sol.js` calcule le bitume avec une formule (`AUTO_GLSL`). `town.autoroute.point(s, out)` donne un point et sa direction sur la boucle.
  - Les missions tirées dans le graphe des rues restent en ville (bouts à x = -299 et 299).
- Une boucle de campagne relie l'autoroute à la ville (x = -24, x = 228 et z = 120 à l'est, x = -276 et z = -24 à l'ouest).
- Train : boucle d'environ 1,5 km (`RAIL_PTS`, coins arrondis), sort de la ville par l'est et fait le tour par la campagne.
  - 6 passages à niveau (barrières, croix de Saint-André), un pont rouge sur la rivière ;
  - 5 gares : Centrale (départ, index 2), Est, Ferme, Ouest, Prés ;
  - clôtures le long des voies en ville : on traverse aux passages à niveau.
- Les points de départ sont dans `HOMES` (main.js) : à déplacer avec les rues.
- Perf : tout le petit décor tient en 2 InstancedMesh (boîtes et cylindres, couleur par instance). Les panneaux sont dans un seul atlas. Les fenêtres gardent leur taille (shader). Les collisions sont rangées dans une grille de 16 m. 30 à 95 draw calls selon le véhicule.

## Le rendu réaliste (v2.0)
`town.js` garde le plan de la ville ; ces fichiers l'habillent. Aucune largeur de rue n'y est écrite : on peut changer le plan librement.
| Fichier | Rôle |
|---|---|
| `matieres.js` | pile de 25 matières (briques, enduits, tuiles, bitume, herbe...), une seule texture pour toute la ville |
| `sol.js` | le plan dessiné devient bitume, dalles, terre, herbe ; peinture au sol en géométrie ; touffes d'herbe autour de la caméra |
| `batiments.js`, `maisons.js` | façades, fenêtres, vitrines, toits ; 2 niveaux de détail par carré de 90 m |
| `voitures.js`, `mobilier.js` | voitures garées, lampadaires, petit décor, blé, eau |
| `arbres.js` | arbres photographiés sous 8 angles (Blender), un seul appel de dessin |
| `campagne.js` | cultures (colza, maïs, chaume), labours en relief, roseaux, bottes, silos, éoliennes, vaches ; `fouler(x, z)` couche les plantes. Les champs sont la liste `crops` de `town.js` (`type`) |
| `ciel.js` | ciel et nuages calculés, carte de reflets, direction du soleil |
- Pas de lumière peinte avec Blender (`npm run lumiere`) : la ville est construite par le code au chargement. Les ombres de contact sont peintes au chargement.
- Refaire les images : `node games/vroum-ville/outils/matieres.mjs` ; Blender avec `outils/arbres_ete.py`, puis `node games/vroum-ville/outils/atlas-arbres.mjs`.
- Numéro de version : `version` dans `game.json`, affiché sur l'écran titre. À changer à chaque publication.

## Hors périmètre (v1)
- Circulation libre, feux rouges (seuls piétons et voitures : ceux des missions).
- Dégâts, essence, argent, boutique.
- (Mini-carte ajoutée après la v1 : ronde, tournée dans le sens du véhicule, objectifs en jaune.)
- Multijoueur.

## Tests
- `npm run snap -- vroum-ville --query "veh=train"` : démarre avec un véhicule donné.
- En mode test, `window.__vv` donne accès au joueur et aux missions (`tp(x, z, a)` pour téléporter). `state().mi` = état de la mission en cours.
- `node games/vroum-ville/outils/robot-missions.mjs [mission...] [--level 5] [--mobile]` (depuis la racine) : un robot joue chaque type de mission jusqu'à « réussie » (`rival-perd` : le rival doit gagner). Captures dans `.snaps/vroum-ville-robot/`.

- `node games/vroum-ville/outils/verifier-plan.mjs` : vérifie qu'aucun obstacle ne gêne les rues ni les départs, et fait des vues d'en haut (`.snaps/vroum-ville-plan/`). À lancer après tout changement de plan.
- `node games/vroum-ville/outils/robot-autoroute.mjs [--images]` : un tour de l'autoroute à 300 km/h, la pédale seule sans tourner, et les entrées et sorties. Captures dans `.snaps/vroum-ville-autoroute/`.
- `node games/vroum-ville/outils/robot-conduite.mjs [mission...]` : un pilote prudent conduit pour de vrai ; compare le temps mis au temps donné (`timeMul` dans main.js : temps des missions x 1,6).

- `node games/vroum-ville/outils/robot-vitesses.mjs [véhicule...]` : mesure pour chaque véhicule la pointe, le temps pour l'atteindre, l'arrêt, le virage pédale à fond et le choc contre un poteau fin.

## Assets externes
- Véhicules : 12 modèles Sketchfab CC-BY 4.0 (auteurs et liens dans `assets/CREDITS.txt`, noms sur l'écran titre). Préparés avec `outils/pack_vehicules.py` (Blender) : avant = +z, taille réelle, roues séparées (`wheel_F*` / `wheel_R*`, origine sur l'axe : elles tournent, celles de devant braquent), textures WebP 512 px. ~12 Mo. Roues des motos mesurées à la main (`WHEELS` dans le script).
- Si un fichier manque, le véhicule en formes simples (code) est utilisé.
- Pilotes des motos, gyrophares, lance à eau : formes simples ajoutées dans le code.
- Matières de la ville : Poly Haven CC0. Arbres, maisons, voitures garées : faits pour ce projet.
