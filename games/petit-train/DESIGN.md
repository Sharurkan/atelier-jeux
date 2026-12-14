# Conducteur de train (slug `petit-train`)

> Fiche de jeu. Refaite le 2026-12-06 : Bryan veut un jeu **pour adultes, très réaliste, vu de l'intérieur de la cabine**.
> La première version (enfants, petit train à vapeur) est dans l'historique git.

## Pitch
Simulation de conduite d'un train régional électrique moderne (style belge) vue de la cabine : on respecte la signalisation, les limitations et l'horaire, on s'arrête au repère du quai, on gagne de l'argent par voyageur et on améliore la rame au dépôt.

## Vue
3D, vue intérieure de cabine réaliste : pare-brise avec cadre, montants, reflets et saletés, essuie-glaces animés, pupitre (manipulateur traction/frein à crans, tachymètre à aiguille, manomètres CG/CF, ampèremètre, voyants, écran d'information). Légers mouvements de tête et vibrations. Regard libre en glissant à la souris ou au doigt.

## Boucle de 30 secondes
Monter les crans de traction, surveiller le tachymètre et la limite, lire le signal suivant (vert / jaune / rouge),
anticiper le freinage (le frein met du temps à serrer, une rame lourde freine sur des centaines de mètres),
s'arrêter au repère d'arrêt (±2 m), ouvrir les portes, attendre la fermeture, repartir quand le signal de sortie passe au vert.

## Contrôles
- Clavier : ↑ / Z = cran de traction en plus, ↓ / S = vers le freinage (crans F1 à F6 puis urgence), Espace = acquitter la veille (VA) / ouvrir les portes à l'arrêt, X ou H = avertisseur, E = essuie-glaces, L = pleins phares, C = lumière de cabine, G = sable, R = changer le temps, ← → = regarder autour.
- Souris / doigt : glisser sur l'écran pour regarder autour.
- Tactile : boutons Traction + / Frein − (gauche), VA-Portes, Avertisseur, Essuie-glaces, Sable (droite).

## Règles
- Argent : prix du billet par voyageur déposé ; bonus de ponctualité (à l'heure ±30 s) et de précision d'arrêt (±0,5 m) ; pénalités : excès de vitesse, arrêt hors tolérance, retard.
- Signal rouge franchi : freinage d'urgence et grosse pénalité. Deux fois dans un service : fin de service.
- Veille automatique (VA) : sans action pendant 55 s, voyant + bip ; 5 s sans acquitter = freinage d'urgence.
- Portes : la traction est coupée tant que les portes sont ouvertes.
- Un service = une ligne de 6 gares avec horaire. À la fin : bilan, puis le dépôt.
- Difficulté : gares plus espacées, horaires plus serrés, plus de signaux fermés au fil des services.

## Dépôt (améliorations, sauvegarde `store`)
- Moteur : plus de puissance.
- Freins : serrage plus rapide, freinage plus fort.
- Voiture supplémentaire : plus de places, mais rame plus lourde.
- Pupitre : finition de la cabine (cosmétique).

## Mode sans limite de vitesse
- Choix sur l'écran de départ et au dépôt (sauvegardé ; essais : `?test&libre`). Ni panneaux, ni amendes, ni contrôle de vitesse.
- Puissance × 3 et freins × 1,5 (`TUNING.librePower`, `libreBrake`) : environ 400 km/h au maximum (406 mesurés entre Saint-Ghislain et Tournai, signaux ouverts), limité par la résistance à l'air. Moteur et freins comptent d'office au niveau 4 ; les améliorations achetées ne servent qu'en vitesse limitée.
- Signaux toujours verts, veille (VA) coupée, départ quand on veut : seuls les arrêts comptent. La cabine annonce « Freine : gare à … » selon la distance d'arrêt réelle.
- Horaire remplacé par un chrono, record par sens et par desserte (aucun si une gare est dépassée).
- Gare dépassée (les deux modes) : −30 €, on continue vers la suivante. Avant, le service restait bloqué.

## Heure, météo et adhérence
- Au départ et au dépôt : heure (aube, jour, crépuscule, nuit, heure réelle), « cycle rapide » (une journée pendant le trajet, l'horaire ne change pas) et temps (au hasard, sec, bruine, averse, orage, brouillard). Essais : `?test&heure=nuit&meteo=orage&cycle`.
- `ambiance.js` : ciel (photo de jour, couchant, étoiles, lune, nuages de pluie, éclairs), soleil calculé d'après l'heure (10 mai, ou date du jour). Aucune vraie lampe : une image vue du dessus (« carte des lampes ») éclaire tous les matériaux, les phares sont calculés dans le shader, les fenêtres sont repérées dans les images des façades. Coût fixe, 2 appels de dessin.
- Adhérence (`TUNING.adherence`, `METEOS.adh`) : trop d'effort sur rail mouillé, les roues patinent ou s'enrayent (voyant FREIN clignotant, compteur faussé, effort réduit). La bruine est plus glissante que l'averse. Le sable aide 5 s.
- Mesuré en bruine : freinage F6 de 80 km/h à l'arrêt en 444 m sans sable, roues enrayées ; avec sable, pas d'enrayage.

## Sons
- `sounds.js` : enregistrements libres (`assets/sons.webm`, 757 ko, monté par `outils/sons.mjs`) pour le roulement, le compresseur, la pluie, le tonnerre, la gare et les portes. Le reste est synthétisé : onduleur, freins, joints, aiguillages, crissement, avertisseur, sonnerie. Sans le fichier, la synthèse suffit.
- 4 volumes réglables (titre, dépôt, pause) : train, météo et ambiance, gare et annonces, signaux et alertes.
- Niveaux mesurés, jamais écoutés par Claude : à valider à l'oreille.

## Direction artistique
- Style en 3 mots : réaliste, sobre, lumineux
- Rendu : matériaux PBR, ciel physique (Sky de three.js), brouillard atmosphérique, ombres, tone mapping ACES.
- Textures procédurales en canvas (ballast, béton, cadrans, panneaux) : aucun téléchargement.
- Palette du HUD : sombre et discrète, accent jaune signalisation.

## Moments de juice (sobres, réalistes)
| Moment | Effet |
|---|---|
| Traction | sifflement du moteur électrique qui monte avec la vitesse, aiguille de l'ampèremètre |
| Roulement | bruit de roulement, joints de rail, vibrations de la cabine |
| Freinage | souffle d'air, crissement à basse vitesse, aiguille du CF qui monte |
| Arrivée en gare | gong d'annonce, bip des portes |
| Avertisseur | son grave à deux tons |
| Signal rouge franchi | freinage d'urgence, alarme, secousse |

## Hors périmètre (v1)
- Aiguillages, plusieurs lignes, vue extérieure.

## Assets externes
Textures et objets de quai Poly Haven (CC0), tracé et bâtiments OpenStreetMap (ODbL), relief SRTM : voir `assets/CREDITS.txt`.

## Modèles Blender
Fabriqués par les scripts Python de `blender/` (relance : `powershell -File blender/lancer.ps1 cabine|monuments|train|gares`, bridé à 25 % du processeur). Détails cuits dans un atlas par famille (couleur avec ombres douces et saleté, relief, rugosité / métal).
- `cabine` : pupitre, instruments, parois, siège, manipulateur, essuie-glaces (33 000 triangles)
- `monuments` : cathédrale de Tournai (5 clochers), beffroi et passerelle de Mons, gare de Tournai, chevalement, cimenterie d'Antoing, cheminée
- `train` : motrice et voiture des trains croisés
- `gares` : Saint-Ghislain, Péruwelz, Jemappes, Quaregnon, Blaton, Antoing, hall de Mons
- `tournai` : vraie gare de Tournai (118 × 18 m), passage ouvert sous le pavillon
- Tablette (écran tactile) : pas de carte de relief sur le décor, moins de bâtiments. Modèles assez légers pour se passer de versions « loin ».
- Essais : `?test&pos=<m>&regard=<rad>` place le train n'importe où. En capture headless, une plaque brune peut traverser la cabine : bug du rendu logiciel, absent sur une vraie carte graphique.

## Voies, sol et gares
- `outils/ligne-reelle.mjs` (avec `reseau.mjs` et `gares.mjs`) : voies OSM en fils continus, chaque branche part tangente au rail de sa voie mère, heurtoir à chaque bout libre, maisons écartées des voies et des quais. À lancer pour les deux sens (`SENS=retour`).
- `sol.js` : une seule formule de terrain (grille fixe de 25 m), lue par le décor, les maisons et le test. Chaque maison a un socle jusqu'au point le plus bas.
- `voies.js` (rails, traverses, caténaire), `gares.js` (quais, abris, bâtiments, parvis), `wagons.js` (wagons garés).
- **Test automatique** : `node games/petit-train/outils/verifier-ligne.mjs [--detail]`, 22 contrôles dans les deux sens (dont toits et murs qui se croisent, maisons et jardins sur la chaussée, jardins dans une maison), cible 0. À relancer après toute modif des données ou du sol.
- Approximatif : façades d'après photos, sens de la tour de Saint-Ghislain, escaliers de couloir sous voies supposés, parkings et wagons inventés, traversées-jonctions simplifiées en aiguillages.
- Mesures : PC 270 à 740 000 triangles, tablette 250 à 515 000, 70 à 141 appels de dessin (maximum à Saint-Ghislain et Quaregnon).

## Maisons, commerces et rues
- `outils/emprises.mjs` resserre chaque maison sur son vrai contour, la recule jusqu'au mur du voisin et au bord de la rue. Une maison presque entièrement dans une autre disparaît (hauteur 0, l'ordre des bâtiments ne change pas). Ordre des outils : `ligne-reelle.mjs` (deux sens), `abords-compacts.mjs`, `emprises.mjs`, `batiments.mjs`, `commerces-compacts.mjs`, `mats-passages.mjs`.
- `emprises.js` dit en jeu si un point est dans une maison : rien n'y est planté ni garé. Devant chaque magasin, sol pavé jusqu'à la rue.
- `outils/batiments.mjs` calcule pour chacun des 40 000 bâtiments réels : type, étages, côté rue, murs mitoyens, recul et jardin (`batiments.bin`, 8 octets par bâtiment).
- `batiments.js` construit les maisons par carrés, au fil du trajet, en 3 niveaux de détail. `maisons.js` : mitoyennes, maisons de maître, pavillons, immeubles, fermes, hangars, garages, serres, églises. `jardins.js` : haies, clôtures, terrasses, abris, potagers, linge, allées.
- `facades.js` : une seule matière (pile de 22 textures) et des fenêtres avec une fausse pièce derrière la vitre. Teinte, châssis, volets et rideaux tirés au hasard avec graine.
- `commerces.js` : 573 commerces OpenStreetMap rattachés à leur bâtiment, avec vitrine selon le métier, store, terrasse, enseigne éclairée la nuit. Relevé : `outils/commerces.mjs` puis `outils/commerces-compacts.mjs`.
- `abords.js` : trottoirs relevés avec bordure, abaissés aux croisements, panneaux belges, mobilier réel, voitures à cheval sur le trottoir et dans les allées.
- Inventé : couleurs, matières et intérieurs (pas de photo par maison), place des panneaux de zone 30 et de stationnement.

## Campagne, lumière et bord de voie
- Lumière : soleil de décembre bas, ombres longues, brume. `ambiance.js` règle aussi l'usure (rustines, fissures, coulures, mousse, murets en briques).
- `champs.js` : 3 039 vraies parcelles du parcellaire agricole anonyme 2022, avec leur état de décembre (labour, blé levé, chaumes, prairie). `campagne.js` : vaches, chevaux, moutons, clôtures, ballots, tas, posés dans ces parcelles.
- `foret.js` et `trees.js` : chaque arbre du relevé laser du SPW (place et hauteur). L'essence est choisie d'après la hauteur, la forme, le terrain et la photo infrarouge : elle est plausible, pas relevée. 18 essences dessinées (`blender/arbres.py`).
- Toits : couleur moyenne lue sur l'orthophoto pour 40 825 bâtiments (`outils/toits.mjs`).
- `passants.js` : piétons sur les trottoirs, cyclistes, clients en terrasse. 90 places sur PC, 12 sur tablette.
- `signalisation.js` : signaux, panneaux de vitesse et repères d'arrêt réels d'OpenStreetMap (Mons, Saint-Ghislain, Tournai surtout ; presque rien n'est relevé entre les deux). Les cantons entre les gares restent inventés. Bornes : vrai point kilométrique calé sur les bornes relevées (ligne 96 à Mons, 97, puis 78).
- `tags.js` : graffitis aux mots inventés sur culées, murets, hangars, armoires. `bord.js` : caniveau, armoires, tas de ballast, vieilles traverses, rails déposés, tourets (places inventées).
- Données préparées par `outils/spw.mjs`, `parcelles.mjs`, `champs.mjs`, `sols.mjs`, `laser.mjs`, `arbres-reels.mjs`, `toits.mjs`, `bord-reel.mjs`.
- Tablette : voies simplifiées, petites maisons lointaines une sur deux, petits objets de rue près de la voie seulement.

## Version PC : sol, herbe et image
- Trois qualités (choix « Image » à l'écran de départ) : **Ultra**, **Haute** (herbe plus légère, forêts moins loin), **Légère** (version tablette). Sur tablette : toujours Légère.
- `outils/sol-reel.mjs` prépare `assets/sol/` : relief laser du SPW tous les 5 m près de la voie, tous les 60 m au loin ; photos aériennes 2025 passées en hiver, arbres et toits effacés.
- `relief.js` lit le relief, `sol.js` l'aplanit autour des voies, `terrain.js` le dessine en carrés emboîtés jusqu'à 9 km (normales tirées du relief : aucune facette). Maille de 2,5 m près de la voie, relevé lissé par spline cubique puis moyenne 7 x 7 ; autour des gares, le sol suit la hauteur mesurée (au plus 25 cm sous le quai).
- `outils/gares-reelles.mjs` (après `emprises.mjs`) : vrai bâtiment de gare quand le choix automatique se trompe (Blaton), et bâtiments voisins qui ont leur modèle (`blender/blaton.py`). Style de chaque arrêt : `STYLES` dans `quais.js`.
- `photosol.js` assemble les photos autour du train (1 m par pixel). `champs.js` en tire la couleur et choisit la matière de près : herbe, terre, feuilles.
- `herbe.js` : herbe brin par brin jusqu'à 140 m. Une vue du dessus dit où le sol est libre. Vent, et souffle du train.
- `image.js` : ombres de contact, éblouissement, couleurs AgX, léger grain.
- `vie.js` : fumée des cheminées, vols d'oiseaux.

## Vie des gares
- `quais.js` : style propre à chaque gare (pavés, bordure, marquise, bancs, rampes). `acces.js` : escaliers, escaliers mécaniques, ascenseurs, souterrains et passerelle à leur vraie place (OpenStreetMap).
- `foule.js` : les voyageurs suivent un graphe rue ↔ souterrain ou passerelle ↔ escaliers ↔ quais ↔ trains. 220 personnes au plus sur PC, 80 sur tablette.
- `gens.js` : 16 personnes modelées (jeunes, retraités, enfant, sacs, valises), 3 niveaux de détail (environ 10 000, 2 800 et 600 triangles), un seul appel de dessin (`BatchedMesh`). Mouvements calculés au chargement pour chaque corps : marche, escaliers, attente, mains en poche, téléphone, assis. Le pas suit la distance parcourue, les pieds ne glissent pas. Couleurs des habits tirées au hasard.
- Refaire les voyageurs : MPFB2 et les packs MakeHuman (`system_assets`, `suits01`, `hats01`) installés à part, puis `blender/gens.py` (corps, manteaux, sacs), puis `outils/gens.mjs` (atlas et `gens.bin`).
- Escaliers du souterrain : `fosse()` (`quais.js`) dessine les marches et le couloir éclairé avant le terrain, un couvercle invisible les protège. Entrée par le hall, escalier du premier quai, couloir, autre quai.
- Son de gare : brouhaha, pas, annonce avec la voix française de l'appareil.
- `rames.js` : trains à quai sur les voies libres des trois grandes gares. `decor.js` : les trains croisés s'arrêtent en gare, portes ouvertes.
- `abords.js`, `commerces.js`, `vehicules.js` : rues, carrefours, passages piétons, parkings, voitures, vélos, arrêts de bus, haies, arbres et commerces réels autour des 12 gares. Données : `assets/abords.json`, fabriqué par `outils/abords.mjs` puis `outils/abords-compacts.mjs`.
- Ponts routiers réels (OpenStreetMap) : rampes calculées par la distance le long des rues jusqu'au pont (`abords.js`) ; hors des gares, `decor.js` dessine un pont type à la vraie place. Passages à niveau au bout des quais : la vraie rue franchit les rails.
- `passages.js` : passages à niveau. Tout part de l'axe réel de la rue, même de biais ou coupée en plusieurs tronçons : dalles de béton entre les rails, rampe de 16 m, barrières et feux à droite de l'automobiliste, à plus de 3 m des trains. `outils/mats-passages.mjs` écarte les poteaux électriques de la rue. Le passage du km 16,6 n'a pas de rue dans OpenStreetMap : petit chemin de champs inventé.
- Contrôle des passages (`passages()` dans `outils/defauts.js`) : route continue, sans marche, à fleur des rails, pas d'herbe dessus, barrières, poteaux et arbres hors de la rue, voitures posées sur la route et jamais sur les voies quand les barrières sont fermées.
- `ouvrages.js`, `creux.js` : ponts ferroviaires, rues en contrebas sous les voies, canaux et rivières à leur vraie place (`assets/eau.json`, fabriqué par `outils/eau.mjs`). Le béton et les talus sont coupés au bord du gabarit, une pile trop proche d'une voie est supprimée.
- **Contrôle du gabarit** : `node games/petit-train/outils/verifier-gabarit.mjs` (serveur lancé). Il cherche tout triangle dans l'espace du train, sur toute la ligne, dans les deux sens. Il vérifie aussi (`outils/defauts.js`) qu'il n'y a pas d'herbe devant les magasins, ni voiture, vélo, arbre ou rue dans une maison, et contrôle les 15 passages à niveau (ces contrôles seuls : `--sans-gabarit`). Cible 0. À relancer après tout ajout de décor.
- `bord.js` : caniveau à câbles, bornes tous les 100 m (comptées depuis le départ de notre ligne, pas les points officiels), armoires, guérites, clôtures, herbes hautes, buissons, crocodile et balises avant les signaux.
- Tournai : tunnel piéton de côté, sortie arrière vers la rue, deux escaliers sur le quai 1, escaliers des quais centraux pris des deux côtés. Place d'après OpenStreetMap, grand arc côté place refait d'après une photo de Bryan ; partie droite de la façade et intérieur du passage inventés. Petites gares : rampes au bout des quais, clôtures, chemins vers la rue.
- `vehicules.js` : 8 modèles sans marque (4 voitures, SUV, fourgon, camion, bus), version légère sur tablette. Roues qui tournent, feux stop, freinage avant croisement, feu ou passage à niveau fermé.
- Enseignes : nom réel en lettres génériques et couleurs proches, jamais de logo. Voitures sans marque.
- À Mons, Saint-Ghislain et Tournai, le train s'arrête juste avant les escaliers. Le signal de sortie reste au bout du quai.
- Budget mesuré en gare (ombres comprises) : voir « Retours de test » du 2026-12-13.

## Avancement
> Coché au fur et à mesure. `/suite` (ou « on en est où ? ») lit cette liste et propose l'étape suivante.

- [x] 1. Fiche remplie (pitch, boucle, contrôles, règles)
- [x] 2. Boucle de jeu jouable (formes simples), vérifiée par captures
- [ ] 3. Style choisi sur la planche
- [x] 4. Juice + sons (niveaux à valider à l'oreille)
- [ ] 5. Habillage : titre, fin de partie, record, consignes
- [ ] 6. Mobile / tablette vérifié (`--mobile`)
- [ ] 7. Assets externes crédités et optimisés (`npm run poids`)
- [ ] 8. Vignette + description (`game.json`)
- [ ] 9. Test en famille (`/retours`)
- [x] 10. Publié (`/publier`) : 14 décembre 2026, accord de Bryan

## Retours de test
| Date | Testeur | Retour | Décision |
|---|---|---|---|
| 2026-12-06 | Bryan | Jeu pour adultes, très réaliste, vraie vue cabine (pare-brise...) | Refonte complète : simulation de train électrique |
| 2026-12-10 | Bryan | Reprendre le vrai décor et le vrai tracé de Mons – Tournai | Tracé, gares, relief, bâtiments, eau et bois réels (OpenStreetMap, SRTM) ; qualité haute sur PC |
| 2026-12-10 | Bryan | Toutes les voies des gares, la vraie voie d'arrêt, choisir ses arrêts | Voies et quais OSM numérotés, voie d'arrêt la plus fréquente (iRail), circulation à gauche, aiguillages à 40, écran de choix des arrêts (P, L, IC, perso) |
| 2026-12-10 | Bryan | Sens Tournai → Mons | Choix du sens au départ : autre voie, quais réels de ce sens (iRail), données refaites dans ce sens |
| 2026-12-13 | Bryan | Modèles Blender pour la cabine, les monuments, les maisons et les trains | Scripts `blender/`, 4 atlas, qualité PC / tablette |
| 2026-12-13 | Bryan | Gares pas bonnes (Saint-Ghislain), maisons en l'air ou sur les rails, rails pas raccordés | Réseau refait, sol commun, 7 gares modélisées, test automatique : 22 461 défauts avant, 0 après |
| 2026-12-13 | Bryan | Mode sans limite de vitesse | Option au départ : jusqu'à environ 355 km/h, sans amende, chrono et record, annonce de freinage |
| 2026-12-13 | Bryan | Gares et personnages encore plus réels | Quais, marquises, escaliers, abords, commerces et parkings réels ; foule vivante ; trains à quai. PC : 330 000 à 920 000 triangles selon la gare ; tablette : 210 000 à 530 000 |
| 2026-12-13 | Bryan | Tournai : du monde dans le souterrain vers les autres voies | Escaliers profonds, couloir carrelé éclairé, passage par le hall, quais centraux remplis, ambiance sonore |
| 2026-12-13 | Bryan | Péruwelz, Blaton (carrefour), Antoing, enseignes, parkings | Carrefour de Blaton sur son pont, 18 vrais ponts routiers, 3 passages à niveau ajoutés (Ville-Pommeroeul, Harchies, Péruwelz) |
| 2026-12-13 | Bryan | Personnages réalistes (MPFB2 accepté) | 16 voyageurs modelés et animés. Mons au départ : PC 148 appels, 1,35 M triangles ; tablette 137 appels, 500 000 triangles. À essayer sur une vraie tablette |
| 2026-12-14 | Bryan | Ponts sur les rails, tunnel et escaliers de Tournai, autres gares, voitures, plus de réalisme | Contrôle du gabarit : 1 118 alertes au premier passage (fausses alertes comprises), 0 après dans les deux sens. Tunnel et sorties de Tournai, rampes et clôtures des gares, 8 véhicules, bord de voie. Trajet omnibus complet : PC 173 appels et 1,87 M triangles au plus ; tablette 156 appels et 573 000 triangles au plus (12 relevés sur 323 au-dessus de 500 000). À essayer sur une vraie tablette |
| 2026-12-14 | Bryan | Conduite de nuit, pluie plus réaliste, meilleurs sons | Heure et temps au choix, phares, lampadaires, fenêtres et voitures éclairées, orage avec éclairs, gouttes sur la vitre, flaques, adhérence et sable, enregistrements libres, 4 volumes. Trajets complets : PC crépuscule sous l'orage 178 appels, 1,96 M triangles ; tablette nuit en bruine 162 appels, 580 000 triangles au plus. À essayer sur une vraie tablette |
| 2026-12-14 | Bryan | Encore plus de réalisme : maisons, magasins, rues | 40 000 bâtiments réels en maisons belges variées avec jardins, 575 vrais commerces, trottoirs relevés, panneaux et mobilier, voitures garées. Trajets omnibus complets : PC 205 appels, 2,55 M triangles au plus ; tablette 159 appels, 622 000 triangles au plus (41 relevés sur 819 au-dessus de 500 000). Gabarit et ligne : 0 défaut. À essayer sur une vraie tablette |
| 2026-12-14 | Bryan | Finir les défauts du décor : toits qui se croisent, herbe devant les magasins | Maisons recalées sur leur contour et leurs voisins, jardins recoupés, devantures pavées. Contrôle automatique : 14 094 maisons qui se croisent avant, 0 après. Trajets omnibus : PC 202 appels, 2,53 M triangles au plus ; tablette 165 appels, 636 000 |
| 2026-12-14 | Bryan | Problème avec les routes des passages à niveau | 15 passages refaits : rails visibles dans des dalles, rampes, barrières du bon côté et dans l'axe de la rue, poteaux écartés, voitures posées sur la route. Contrôle automatique, 0 défaut |
| 2026-12-14 | Bryan | Le passage de côté de Tournai fait partie de la gare | Gare refaite d'après le plan OpenStreetMap et les hauteurs du relevé laser du SPW : pavillons, horloge, lucarnes, bandes de brique et de pierre. Passage ouvert sous le grand arc, marquise sur le quai 1, place au niveau du bâtiment. Gabarit, ligne et passages : 0 défaut dans les deux sens |
| 2026-12-14 | Bryan | Photo du passage de Tournai, côté place | Avant-corps en saillie, arc de 4,2 m, imposte en bois, fronton, balcon, œils-de-bœuf, pierres et briques plus grises |
| 2026-12-14 | Bryan | Décor extrêmement réaliste : nature et lumière, villes, bord de voie, tablette | 437 000 arbres réels, 3 039 champs, bêtes, toits à leur vraie couleur, usure, passants, signaux et bornes réels, tags. Tablette : 613 000 triangles avant allègement, environ 490 000 à Mons après |
| 2026-12-14 | Bryan | Réalisme au maximum sur PC, plus de collines « en vectoriel », l'impression d'être dans la vraie vie | Version PC : relief laser du SPW, photos aériennes, herbe en volume, occlusion, halo et étalonnage photo, vent, fumée, oiseaux, ciel moins orange au lever. Choix « Image » au départ : Ultra, Haute, Légère (tablette inchangée). Arbres remis à leur vraie place (carrés laser lus dans le mauvais ordre avant). Ultra en 2560×1440 sur le PC de Bryan : 3,4 à 4,2 ms par image, 20 ms au pire en roulant ; 3,9 M triangles. Contrôles à 0 dans les deux sens, avec et sans relief laser |
| 2026-12-14 | Bryan | Sans limite de vitesse : le train au maximum d'office | Moteur et freins au niveau 4 sans rien acheter dans ce mode ; la progression ne change pas |
| 2026-12-14 | Bryan | Sans limite de vitesse : retirer la VA et les signaux rouges | Veille coupée et signaux toujours verts dans ce mode, aucune pénalité ; mode normal inchangé |
| 2026-12-14 | Bryan | Améliorer encore les gares, surtout Blaton ; collines et formes trop anguleuses | Blaton : le bâtiment était sur le mauvais terrain, 200 m trop loin et de l'autre côté des voies. Refait d'après photos et vue aérienne à sa vraie place (gare bleue de 1960, cabine de signalisation en brique, local technique, abris voûtés). Toutes les gares : quais plus bas (38 cm au-dessus du rail), sol voisin à sa hauteur mesurée, bouts en pente, sols, abris et clôtures propres à chaque arrêt. Relief lissé (spline, maille de 2,5 m), ballast arrondi, traverses en béton gris. Contrôle « arête vive » ajouté : 0 |
| 2026-12-14 | Bryan | Publier pour faire tester | En ligne. Crédits sur l'écran titre, vignette refaite. Corrigé dans la version construite : adresses de fichiers, style des boutons tactiles. Menu défilant sur téléphone. Téléchargement : 32 Mo sur PC, 21 Mo sur tablette |
