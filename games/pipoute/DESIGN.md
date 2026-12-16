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

## L'oracle de Pipoute
- 44 cartes dessinées, chacune avec un message doux : 6 de famille (Pipoute, le Loup, Viggo, Harry, les Deux Frères, la Promesse), 24 de magie et de forêt, 14 de lune.
- Une carte de lune arrive avec chaque lune décrochée. Les 30 autres se tirent : tous les quelques vœux exaucés (2, 5, 9, 14… 495 en tout), choix d'une carte parmi trois, face cachée.
- La famille arrive tôt (tirages 1, 3, 5, 6, 14). La Promesse est la dernière carte tirée.
- Chaque carte : +2 % sur toutes les récoltes. Jamais de doublon.
- « Poser une question » : relire une carte trouvée au hasard, autant de fois qu'on veut.
- Limite technique : les nombres de JavaScript s'arrêtent vers l'étage 440, soit environ 25 lunes.

## Automatisation
- Le loup cueille tout seul à l'étage où ils se trouvent.
- Chaque étage a une aide enchantée qui récolte sans fin.
- Les lunes décrochées améliorent seules leurs étages quand ça ne coûte presque rien (`ECO.gardienne`).
- Récolte doublée aux niveaux 10, 25, 50, 100, 150, 200, puis tous les 50.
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
| `mondes.js` | les 14 sœurs : couleurs, caractère, dialogues ; bébés lunes |
| `decor.js`, `decor-suite.js` | pièces, arbre, lunes, ciel, objets, aides, habitants |
| `oracle.js` | les 44 cartes : messages, dessins, ordre des tirages ; Viggo et Harry en sorciers |
| `carnet.js` | vœux, oracle, constellations, album, lunes (page HTML) |
| `personnages.js` | Pipoute et le loup |
| `sons.js` | gamme pentatonique, berceuse |
| `main.js` | dessin de l'écran et lancement |

Rythme simulé pour les 14 lunes, oracle compris : environ 16 h pour une joueuse très active, 33 h en jouant tranquillement (de 9 à 16 min pour la première lune, de 1 h 55 à 4 h 30 pour la dernière). Repère réel : Pipoute a fini la première version en 27 min.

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
