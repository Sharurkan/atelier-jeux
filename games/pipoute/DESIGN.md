# Décrocher la lune (Pipoute et le loup)

> Fiche de jeu. À tenir à jour.

## Pitch
Le loup promet à Pipoute de lui décrocher la lune. Ensemble, ils plantent une graine et font pousser un arbre-maison jusqu'à elle. Elle a 13 petites sœurs perdues, de plus en plus haut : l'arbre ne s'arrête plus de grandir.

## L'histoire est le cœur du jeu
Demande de Bryan : « il y a une histoire, on va décrocher la lune ensemble, tout se base autour de ça ». Textes du premier monde dans `histoire.js`, des 13 sœurs dans `mondes.js`.
- Prologue : la promesse et la graine.
- 8 étages = 8 chapitres. On apprend que la lune s'ennuie, seule là-haut. Les nuages la cachent (chapitre 6), puis elle fait signe.
- Final : la lune est contente d'avoir de la visite et accepte de venir. Envol en balai, elle rapetisse et rentre avec eux.
- Ensuite : Blanche, la première lune, demande de retrouver ses 13 sœurs. Chaque sœur a son caractère, son monde (ciel, feuillage, lumière) et ses dialogues (arrivée, milieu, rencontre).
- À la 14e : la famille réunie. Puis des bébés lunes, sans fin.
- Les lunes décrochées restent en lanternes dans l'arbre.
- La lune grossit à chaque étage (fenêtres et ciel) : on sent qu'on approche.

## Boucle de 30 secondes
Glisser le doigt sur les objets de l'étage → lueurs → monter le niveau, réveiller l'aide de l'étage, faire pousser l'arbre → nouvel étage, nouveau chapitre.

## Un voyage presque infini
- **Rien ne repart de zéro** : l'arbre garde tous ses étages et continue de monter.
- Chaque monde a un étage de plus que le précédent (8, 9, 10… 21) et dure plus longtemps.
- 16 sortes de pièces. Elles reviennent mélangées, avec la lumière du monde.
- **Toujours quelque chose à faire, jamais d'énergie ni d'attente imposée** :
  - trois vœux d'habitants de la forêt, remplacés dès qu'ils sont exaucés (poussières d'étoile)
  - une étoile filante toutes les 35 à 60 s (poussières, pluie de trésors ou lueurs)
  - des trésors argentés, dorés et arc-en-ciel à cueillir au doigt : album de 64 cases, +3 % chacune
  - des constellations à améliorer pour toujours avec les poussières

## Selon son énergie
Demande de Bryan : rester très détente (jouable très fatiguée ou aux toilettes), avec de quoi réfléchir un peu, et beaucoup de variété. **Tout ce qui demande un effort est facultatif** : sortie à tout moment, aucun chrono, aucune défaite, indice disponible.
- **Rien à faire** : veillée (lumière douce, petites phrases), promenade du loup (90 s, 20 souvenirs avec leur histoire).
- **Repos** : les bulles, brosser le loup, le vitrail (il s'accroche ensuite au mur).
- **Facile** : pêche aux poissons-lunes, cache-cache avec Viggo et Harry, les paires, balade en balai.
- **Réfléchir un peu** : potion à deviner (12 recettes), constellation perdue (10 dessins), démêler la laine, chemin de la luciole, chanson des clochettes.
- Chaque jeu existe en « Doux » (par défaut) et « Plus corsé » (plus long, récompense double).

## Surprises et choix
- Toutes les 35 à 60 s : une porte mystère. Elle ouvre un petit jeu peu joué, jamais un des 12 derniers.
- Toutes les 90 à 150 s : un visiteur (12 rencontres, deux réponses, jamais de mauvaise). Porte et visiteur attendent sans limite, et peuvent être là ensemble.
- Au milieu de chaque monde : un choix. L'ami choisi s'installe à cet étage et accueille la lune.
- Magie des mondes : les 13 sœurs ont chacune une façon différente de cueillir (`regles.js`). Toujours un bonus ; les aides et le loup cueillent comme d'habitude.

## Maison
- 20 décorations par étage (tapis, guirlande, mur, objet), 6 tenues pour Pipoute, 5 capes pour le loup. Payées une fois en poussières.

## L'oracle de Pipoute
- 45 cartes dessinées, chacune avec un message doux : 6 de famille (Pipoute, le Loup, Viggo, Harry, les Deux Frères, la Promesse), 24 de magie et de forêt, 15 de lune.
- Une carte de lune arrive avec chaque lune décrochée. Les 24 cartes de magie et de forêt ont chacune une petite quête (`QUETES` dans `aventures.js`). Sans faire de quête, on les obtient aussi par tirage. Les tirages : tous les quelques vœux exaucés (2, 5, 9, 14… 495 en tout), choix d'une carte parmi trois, face cachée.
- La famille arrive tôt (tirages 1, 3, 5, 6, 14). La Promesse est la dernière carte tirée.
- Chaque carte : +2 % sur toutes les récoltes. Jamais de doublon.
- « Poser une question » : relire une carte trouvée au hasard, autant de fois qu'on veut.
- Limite technique : les nombres de JavaScript s'arrêtent vers l'étage 440, soit environ 25 lunes.

## Mots doux et coffre à souvenirs
- Quatre mots de Bryan, dans `motsdoux.js`. Pour en ajouter : à la fin de la liste
- Étoile dorée au mur d'une pièce, toutes les 4 à 7 min (10 à 15 min quand tout est lu). Elle attend sans limite
- Enveloppe rapportée par le loup : toujours à la première promenade, puis 4 fois sur 10
- Chaque mot va dans l'onglet « Coffre » du carnet, avec les souvenirs de promenade. On peut tout relire
- Essayer : `?test&etages=4&doree=0`

## Événement de Noël (1er décembre au 6 janvier)
- À la première ouverture : une fenêtre propose d'entrer. « Plus tard » : le bouton rond sous manette et lune, quand elle veut
- Un portail mène à un sapin à part, de 24 étages (8 pièces de Noël). Tout en haut, le Père Noël rejoint la terrasse
- Pipoute en Mère Noël, le loup (« Pipou », seulement ici) avec son bonnet, Viggo et Harry qui aident et suivent en luge
- 12 cartes d'oracle de Noël avec leur petite quête, 32 trésors. Fin : 40 poussières et plus, tenues de Noël à garder
- L'arbre de lune attend à côté, rien n'est perdu. Poussières, oracle, album et tenues sont partagés
- Le sapin se garde pendant la saison et repart à neuf chaque année. Les cartes restent
- Simulation : 52 min en jouant beaucoup, 1 h 55 tranquille
- Essayer hors saison : `?noel`

## Automatisation
- Le loup cueille tout seul à l'étage où ils se trouvent.
- Chaque étage a une aide enchantée qui récolte sans fin.
- Les lunes décrochées améliorent seules leurs étages quand ça ne coûte presque rien (`ECO.gardienne`).
- Récolte doublée aux niveaux 10, 25, 50, 100, 150, 200, puis tous les 50.
- Veillée : le loup améliore les étages tout seul, récolte +25 %.
- Récolte pendant l'absence : 8 h au plus, à 15 % de la vitesse (plus avec la constellation du Sommeil).

## Contrôles
- Tactile / souris : glisser sur les objets, toucher les boutons (maintenir « Niveau » = achats à la chaîne), flèches ou glisser à côté de l'arbre pour changer d'étage, toucher le loup (cœur) pour un câlin, toucher le livre, les vœux ou les poussières pour ouvrir le carnet, toucher le chemin du haut pour remonter au sommet.
- Clavier : haut / bas étage, Espace cueillir ou faire pousser, X meilleur achat, M son, Échap pause.

## Règles
- Pas de défaite, pas de chrono.
- Câlin : récoltes x2 pendant 15 s, toutes les 60 s.
- Chaque lune décrochée double toutes les récoltes.
- Les trésors rares et les vœux n'ont pas de limite de temps.

## Fichiers
| Fichier | Rôle |
|---|---|
| `partie.js` | état, `TUNING`, récolte, achats, duo, sauvegarde |
| `economie.js` | prix, gains, nombres. Rythme simulé : `node games/pipoute/outils/rythme.mjs [lunes]` |
| `histoire.js` | dialogues |
| `mondes.js` | les sœurs du ciel : couleurs, caractère, dialogues ; bébés lunes |
| `mer.js` | Nacre, la lune de mer (5e lune) : histoire, choix, magie « Les copains » |
| `mer-decor.js` | animaux marins, huit pièces sous l'eau, aides, grand large, tortue |
| `decor.js`, `decor-suite.js` | pièces, arbre, lunes, ciel, objets, aides, habitants |
| `betes.js` | les habitants et les animaux de l'oracle, style album griffonné |
| `pets.js` | petits prouts du balai, bulle de Pipou |
| `motsdoux.js` | mots doux, étoile dorée, enveloppe, coffre |
| `noel.js` | Noël : dates, dialogues, quêtes |
| `noel-decor.js` | Noël : pièces, objets, chalet, Père Noël |
| `noel-scene.js` | Noël : portail, luge, neige, aurore, invitation |
| `transfert.js` | exporter et importer la partie (code ou fichier) |
| `jeux.js` | les 12 premiers petits jeux et le cadre commun |
| `jeux-doux.js` | 7 jeux de repos : nuages, jardin, lanternes, sable, harpe, gâteau, feu d'artifice |
| `jeux-faciles.js` | 9 jeux faciles : guimauves, intrus, différences, nénuphars, crêpes, chapeaux, chaussettes, puzzle, familles |
| `jeux-malins.js` | 5 jeux de réflexion : ruisseau, lampions, collier, armoire, balance |
| `jeux-cocon.js` | coloriage, étoiles à relier, bain, aquarium, cookies |
| `jeux-rigolos.js` | machine à bulles, queue de Pipou, chatouilles, salon, chewing-gum, château de sable |
| `jeux-livre.js` | le livre pour enfants : une page dessinée par partie, lecture à la cinquième |
| `betises.js` | les bêtises de Pipou, au hasard, quand tout est calme |
| `betes-suite.js` | douze bêtes de plus, même style que `betes.js` |
| `paroles.js` | tout ce que disent les 18 bêtes : mercis, visites, accueils, nouveaux choix d'amis |
| `bravos.js` | les mots d'amour et d'encouragement de Pipou à la fin des petits jeux |
| `loulous.js` | Viggo et Harry : leurs visites, bavardages, tours de magie, places de spectateurs |
| `jeux-maison.js` | boutique de Couac, procès de Pipou (4 affaires), cabane sous la pluie |
| `trouvailles.js` | les 18 objets inutiles de Couac, posables dans la cabane |
| `jeux-nous.js` | fenêtre allumée (14 scènes), notre ciel (noms et dates) |
| `jeux-betises.js` | musée des bêtises (12 tableaux, dévoilés en finissant des jeux), météo de Pipou (15 bulletins), Spitolet de Viggo (jouet qui tire des étoiles) |
| `pointclic.js` | moteur des point and click : marche, sac, dialogues, énigmes, indices, partie gardée dans `vus[cle]`. Une nouvelle histoire = un objet passé à `pointClic()` |
| `enquete.js` | « Sherlock Pipoute et la lune disparue » : énigmes et réglages de l'enquête |
| `chasse.js`, `chasse-histoire.js`, `chasse-decors.js` | « La chasse au trésor des loulous » : carte pleine de fautes (exprès), cinq lieux, six pièces facultatives, les quatre en pirates (`P.pirate`, option `pirate`) |
| `enquete-histoire.js` | lieux, zones et règles, objets, indices, aides de Pipou, accusations, fin |
| `enquete-decors.js` | six décors, objets du sac, les quatre détectives (`P.casquette`, option `detective`) |
| `enferme*.js` | « Pipou est coincé ! » : sauvetage à travers la porte de la salle de bain, cinq mauvais conseils à collectionner |
| `train*.js` | « Le gâteau du train de nuit » : quatre wagons, les bêtes en passagers |
| `jeux-rires.js` | cache-cache (décors des aventures), salon de coiffure (`vus.coiffure` → `P.coiffure`, dessiné dans `teteLoup`), photo ratée (`vus.photos`, 24 au plus, redessinées), petit-déjeuner au lit (4 plats tirés sur 9) |
| `jeux-hiver.js` | le bonhomme de neige (trois boules à rouler, cinq choix, les loulous en font un Pipou), la boule à neige (9 scènes, vues gardées dans `vus.boules`) |
| `jeux-coussins.js` | la cabane en coussins (empiler, écroulement, toit, lumière, mot de passe, histoire à choix) |
| `jeux-defile.js` | le défilé de mode (4 modèles, 12 pièces, 7 poses, Couac commente) |
| `jeux-chocolat.js` | le chocolat chaud (verser, remuer, empiler, essuyer Pipou) |
| `jeux-tendresse.js` | jardin des loulous (30 jours, « MAMAN » et un cœur), danse du salon, bons à offrir |
| `jours.js` | ce qui change une fois par jour de visite |
| `gros-calin.js` | « J'ai besoin d'un câlin » : scène, phrases, bouton cœur |
| `journal.js` | les 60 pages du journal de Pipou |
| `jeux-tendres.js` | le spectacle des loulous (10 tours), respirer avec Pipou |
| `jeux-loulous.js` | la bataille de polochons |
| `jeux-outils.js` | dessin partagé par les petits jeux |
| `regles.js` | la magie de chaque monde |
| `aventures.js` | quêtes, visiteurs, choix, promenades, phrases de veillée |
| `maison.js` | décorations et tenues |
| `oracle.js` | les 44 cartes : messages, dessins, ordre des tirages ; Viggo et Harry en sorciers |
| `carnet.js` | vœux, jeux, oracle, maison, étoiles (constellations), album, lunes (page HTML) |
| `personnages.js` | Pipoute et le loup |
| `sons.js` | gamme pentatonique, berceuse |
| `main.js` | dessin de l'écran et lancement |

Rythme simulé pour les 15 lunes, oracle compris : environ 18 h pour une joueuse très active, 38 h en jouant tranquillement (de 9 à 16 min pour la première lune, de 1 h 55 à 4 h 30 pour la dernière). Repère réel : Pipoute a fini la première version en 27 min.

## Direction artistique
- Style en 3 mots : doux, rond, nuit de conte
- Look : choisi au fil de l'eau avec Bryan (pas de planche de 3 looks)
- Palette : `P` dans `personnages.js`, murs et saisons dans `decor.js`
- Format : paysage 960x540

## Personnages (`personnages.js`)
- Pipoute, poses : repos, salut, magie, panier, potion, marche, balai, dodo
  - ressemblance (image de Bryan, non copiée dans le dépôt public) : longues boucles rousses, lunettes noires, yeux brun doré à reflets, taches de rousseur, anneau au nez, deux billes sous la lèvre, broche et col de fourrure, tenue entre bleu canard et vert abysse
- Le loup (c'est Bryan), poses : assis, joie, marche, aide, dodo
  - ressemblance : barbe et chignon roux, marteau de Thor, sangle en cuir, cape de fourrure, broche argent, yeux bleus ; pelage tout roux, bout de queue sombre pour ne pas faire renard
- `?planche` affiche toutes les poses.

## Moments de juice
| Moment | Effet |
|---|---|
| Cueillir | note qui monte la gamme, éclats, +n, compteur qui rebondit |
| Palier de niveau | arpège, confettis, bandeau « Récolte doublée » |
| Nouvel étage | l'arbre pousse avec rebond, feuilles, montée de notes |
| Câlin | cœurs, petit mot du loup |
| Décrocher la lune | envol, éclair doux, pluie d'étincelles |

## Hors périmètre (v1)
- Décorer les étages, habits, musique enregistrée, partage entre appareils

## Assets externes
Aucun. Tout est dessiné et joué en code.

## Avancement
> Coché au fur et à mesure. `/suite` (ou « on en est où ? ») lit cette liste et propose l'étape suivante.

- [x] 0. Personnages dessinés et animés
- [x] 1. Fiche remplie (pitch, boucle, contrôles, règles)
- [x] 2. Boucle de jeu jouable, vérifiée par captures
- [x] 3. Style choisi
- [x] 4. Juice + sons
- [x] 5. Habillage : titre, fin de partie, consignes
- [x] 6. Mobile vérifié (`--mobile`), pas encore essayé sur une vraie tablette
- [x] 7. Assets externes : aucun
- [x] 8. Vignette + description (`game.json`)
- [x] 9. Test en famille (`/retours`) : 1re version adorée. Version longue à faire tester
- [x] 10. Publié (`/publier`) : 16 décembre 2026, demande de Bryan

## Retours de test
| Date | Testeur | Retour | Décision |
|---|---|---|---|
| 2026-12-16 | Bryan | « Tu peux pas faire plus ressemblant ? » | Personnages refaits d'après leur image |
| 2026-12-16 | Bryan | Sorcière en bleu canard, puis un peu plus vert abysse ; loup aux yeux bleus | Fait |
| 2026-12-16 | Bryan | Yeux de Pipoute brun doré ; barbe rousse sur loup gris bizarre, essayer tout roux | Fait |
| 2026-12-16 | Bryan | Choix de l'arbre-maison : « ensemble, allons décrocher la lune », tout autour de cette histoire | Jeu construit là-dessus |
| 2026-12-16 | Pipoute (par Bryan) | Elle a adoré, mais fini en 27 min : trop court. Elle veut un jeu comme ça, presque infini, toujours quelque chose à faire, sans énergie | L'arbre ne repart plus de zéro, vœux, étoiles filantes, album, constellations. Anciennes parties reprises |
| 2026-12-16 | Bryan | « 14 lunes à aller chercher, de plus en plus long pour chaque lune » | 14 sœurs, un étage de plus à chaque monde |
| 2026-12-16 | Bryan | Une collection tout du long : elle adore les oracles de sorcières, avec des cartes Harry, Viggo (deux g), Pipoute | Oracle de 44 cartes |
| 2026-12-16 | Pipoute (par Bryan) | « Un peu redondant », il faudrait du piment | Petits jeux, portes, visiteurs, magie par monde |
| 2026-12-16 | Bryan | Rester très détente, jouable très fatiguée ; le plus compliqué totalement secondaire | Veillée, promenade, trois niveaux d'énergie, rien d'obligatoire |
| 2026-12-16 | Bryan | Grosse variation, plein de petites quêtes secondaires avec une récompense, par exemple une carte d'oracle | 24 cartes ont leur quête |
| 2026-12-16 | Bryan | Les personnages autres que Pipoute, le loup, Viggo et Harry dans le style de Chien Pourri | Habitants et animaux de l'oracle redessinés (inspiration, aucun personnage du livre repris) : poil au pinceau, gros yeux de travers, pattes maigres, mouches |
| 2026-12-16 | Bryan | Exporter et importer la partie (téléphone vers tablette), numéro de version discret | Onglet « Partie » et lien sur l'écran titre ; version dans `game.json`, à changer à chaque publication |
| 2026-12-16 | Bryan | Événement de Noël : portail, Mère Noël, bonnets, toute la famille, arriver chez le Père Noël, cartes d'oracle, fenêtre à la première ouverture puis petit bouton | Fait, version 4.0 |
| 2026-12-16 | Bryan | Mots doux cachés dans une étoile dorée ou une enveloppe du loup, gardés dans un coffre à souvenirs | Fait, version 4.0 |
| 2026-12-16 | Pipoute (par Bryan) | Plus de portes, et une bien plus grande variété de petits jeux (au moins une trentaine) | Une porte toutes les 35 à 60 s, avec son propre rythme ; 33 petits jeux (46 en 4.2) ; bouton « Surprends-moi » ; version 4.1 |
| 2026-12-16 | Bryan | En balai, des petits prouts la font voler, et Pipou dit « Oh, mais ça pue ici » | Fait entre les étages, vers la lune et dans la balade en balai. La bulle revenait au plus toutes les 25 s (5 à 8 min depuis la 4.2) |
| 2026-12-16 | Bryan | Un bouton qui achète le max de niveaux selon l'argent, jusqu'au niveau 50 | Bouton « Max : niveau N » sous « Niveau ». Il montre le niveau atteint et le prix, et s'arrêtait au niveau 50 (il continue depuis la 4.2) |
| 2026-12-16 | Bryan | Une pop-up avec un mot d'amour à la première ouverture de la mise à jour | `MISE_A_JOUR` dans `motsdoux.js`. Une seule fois, avant l'invitation de Noël, jamais pour une partie neuve. Pour la prochaine version : nouveau texte, `id` plus grand |
| 2026-12-16 | Bryan | Une 15e lune en 5e position : une lune de mer, où l'on descend (pieuvres, méduses, phoques, bébés phoques) | Nacre, au fond du lac sous les racines. 12 étages vers le bas, bouton vague / arbre pour passer de l'un à l'autre |
| 2026-12-17 | Bryan | Le chocolat chaud, avec la moustache de mousse | `jeux-chocolat.js` ; version 4.5 |
| 2026-12-17 | Bryan | La boule à neige, la famille dedans | `jeux-hiver.js` ; version 4.5 |
| 2026-12-17 | Bryan | Le défilé de mode, avec des poses ridicules | `jeux-defile.js` ; version 4.5 |
| 2026-12-17 | Bryan | La cabane en coussins, avec une histoire dedans | `jeux-coussins.js` ; version 4.5 |
| 2026-12-17 | Bryan | Le bonhomme de neige qui ressemble à Pipou | `jeux-hiver.js` ; version 4.5 |
| 2026-12-17 | Bryan | Six idées choisies : salle de bain, cache-cache, train de nuit, coiffure, photo ratée, petit-déjeuner au lit | `enferme*.js`, `train*.js`, `jeux-rires.js` ; version 4.5 |
| 2026-12-17 | Bryan | Une grosse enquête point and click en Sherlock, avec des clins d'œil (Scooby-Doo), puis une chasse au trésor | `pointclic.js`, `enquete*.js`, `chasse*.js` ; version 4.4 |
| 2026-12-16 | Bryan | Du doux et du rigolo, sans chrono : dix mini-jeux choisis à l'oral, et Pipou qui fait des bêtises | `jeux-cocon.js`, `jeux-rigolos.js`, `betises.js` ; version 4.2 |
| 2026-12-16 | Bryan | Un mini-jeu qui revient où elle dessine une page ; à la cinquième, « Voici ton premier livre pour enfants ». Écrire un livre est un de ses rêves | `jeux-livre.js` ; les livres se relisent dans le Coffre, titre et phrases à réécrire |
| 2026-12-16 | Bryan | Caresser la queue de Pipou, quatre mots doux de plus | Jeu « La queue de Pipou » ; `motsdoux.js` |
| 2026-12-16 | Bryan | Les bêtes façon chien pourri sont toujours les mêmes, et disent toujours la même chose | 18 bêtes au lieu de 6, 90 mercis (5 chacune, à tour de rôle) et 54 visites au lieu de 12 ; les dernières venues laissent la place (`vus.venues`, `vus.visites`, `vus.mercis`) ; les amis déjà choisis ne bougent pas |
| 2026-12-17 | Bryan | Des petits mots d'encouragement et d'amour à la fin des mini-jeux | Pipou apparaît à côté de la carte de fin : 40 mots à tour de rôle, et 18 écrits pour un jeu précis |
| 2026-12-17 | Bryan | Aux trois chapeaux, la couleur suffisait à gagner | Trois chapeaux identiques, la couleur change à chaque manche |
| 2026-12-17 | Bryan | Plus de Harry et Viggo : ce sont ses loulous, elle les adore | Ils viennent jouer dans l'arbre environ la moitié du temps (14 scènes, 14 bavardages, 4 tours), regardent 20 petits jeux, félicitent une fois sur trois ; jeu « La bataille de polochons » |
| 2026-12-17 | Bryan | « Elle achète pour arriver à 50, puis elle achète plus », alors que d'autres étages sont à 160 | Le bouton « Max » disparaissait à 50. Il continue maintenant de palier en palier : 100, 150, 200… |
| 2026-12-17 | Bryan | Feu d'artifice : des cœurs de temps en temps, et un grand cœur qui dure pour finir | Une fusée sur quatre est un cœur ; le final reste environ 6 secondes dans le ciel |
| 2026-12-17 | Bryan | Pipou dit trop souvent « ça pue » ; qu'il dise aussi des mots doux pour compenser | « Ça pue » toutes les 5 à 8 minutes au plus, une seule fois par balade en balai ; 24 mots doux (`DOUCEURS` dans `paroles.js`), un toutes les 1 à 2 minutes de calme |
| 2026-12-17 | Bryan | Harry et Viggo disent « Maman », pas « Pipoute » | Toutes leurs phrases (arbre, scènes, mini-jeux, félicitations) |
| 2026-12-17 | Bryan | Retirer Harry et Viggo de la partie « queue de Pipou » | Ils n'y sont plus du tout, ni pendant ni à la fin (`A_DEUX` dans `loulous.js`) |
| 2026-12-17 | Bryan | Les bulles ne sortent pas du tuyau de la machine | La bulle gonfle collée au tuyau, puis vole vers le doigt ; tuyau évasé, manivelle qui tourne quand ça souffle |
| 2026-12-17 | Bryan | Pour elle, qui ne va pas très bien : du plaisir, de l'amour, du rire. Choisis : bouton câlin, journal de Pipou, spectacle des loulous, respirer avec Pipou | Câlin : cœur toujours visible (arbre, petits jeux, veillée), tout s'arrête, aucune durée. Aucune phrase ne lui demande d'aller mieux. Journal : une page par jour de visite, un jour sauté ne perd rien. Respirer : 4 s / 6 s, aucun souffle raté. 48 petits jeux |
| 2026-12-17 | Bryan | Choisis : boutique de Couac, procès du biscuit, fenêtre allumée, ciel à vous, cabane sous la pluie | Les achats se paient en bisous, jamais en lueurs. La petite maison se touche dans le ciel et clignote quand une scène est nouvelle. Les noms et dates du ciel restent dans la partie, jamais dans le code (dépôt public). 53 petits jeux |
| 2026-12-17 | Bryan | Choisis : musée des bêtises, météo, jardin des loulous, danse du salon, bons à offrir | Jardin : compte les jours de visite, ordre de plantation mélangé, jamais de fleur perdue. Bons : seulement les trois qu'il a cités, un par 8 jeux finis, 3 en poche au plus pour qu'il puisse les tenir |
| 2026-12-17 | Bryan | Des pistolets et des cibles, Viggo dit « Regarde comme il est beau mon Spitolet » | Stand de foire, jouets en plastique qui tirent des étoiles. Visée aidée, rien à rater. 59 petits jeux |
| 2026-12-17 | Bryan | Spectacle : 5 tours au lieu de 10, différents à chaque fois, environ 30 tours | `NB_TOURS`, `vus.tours` ; 20 tours de plus dans `jeux-tours.js` |
| 2026-12-17 | Bryan | Machine à bulles : la bulle part vers le bas | Elle monte toujours ; une fois éclatée, l'habitant s'envole sous un ballon |

Écartés par Bryan : calendrier de l'Avent, karaoké d'animaux, château de cartes, pêche aux chaussettes, nuages à sculpter, boîte à musique.

Le livre : `livre` (pages en cours, brouillon) et `livres` (finis) dans la sauvegarde. Une page = un texte court (couleur, taille, points en base 36). Elle est gardée dès « Page finie ! ». Le livre passe par les portes toutes les 4 à 6 surprises.

## La mer : numéros et hauteurs

- Un étage a un **numéro** (ordre d'achat, prix) et une **hauteur** (sa place). Les étages de la mer ont un numéro normal et une hauteur de -1 à -12. `game.cam`, `pip.f` et `focus()` sont des hauteurs ; `ici()`, `etageA(h)`, `hauteur(i)` font le passage.
- `voyage.mer` : rang du monde sous l'eau, gardé dans la sauvegarde. 4 d'habitude. Une partie d'avant la 4.1 qui avait plus de 4 lunes le reçoit comme prochain monde.
- `sorte(m)` donne la sœur d'origine du monde m : les cartes `lune4`, `lune5`… et les textes gardent leur ancien numéro.
- Une partie qui avait déjà des étages après la 4e lune les retrouve sous l'eau, avec leurs niveaux, et le loup le raconte.
