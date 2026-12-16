# Décrocher la lune (Pipoute et le loup)

> Fiche de jeu. À tenir à jour.

## Pitch
Le loup promet à Pipoute de lui décrocher la lune. Ensemble, ils plantent une graine et font pousser un arbre-maison, étage par étage, jusqu'à elle.

## L'histoire est le cœur du jeu
Demande de Bryan : « il y a une histoire, on va décrocher la lune ensemble, tout se base autour de ça ». Tous les textes sont dans `histoire.js`.
- Prologue : la promesse et la graine.
- 8 étages = 8 chapitres. On apprend que la lune s'ennuie, seule là-haut. Les nuages la cachent (chapitre 6), puis elle fait signe.
- Final : la lune est contente d'avoir de la visite et accepte de venir. Envol en balai, elle rapetisse et rentre avec eux.
- Ensuite : une nouvelle lune naît, nouvelle graine, nouvelle saison de feuillage. Les lunes décrochées restent en lanternes dans l'arbre.
- La lune grossit à chaque étage (fenêtres et ciel) : on sent qu'on approche.

## Boucle de 30 secondes
Glisser le doigt sur les objets de l'étage → lueurs → monter le niveau, réveiller l'aide de l'étage, faire pousser l'arbre → nouvel étage, nouveau chapitre.

## Automatisation
- Le loup cueille tout seul à l'étage où ils se trouvent.
- Chaque étage a une aide enchantée (panier, cuillère, arrosoir, lanterne, hibou, parapluie, longue-vue, plume) qui récolte sans fin.
- Récolte doublée aux niveaux 10, 25, 50, 100, 150, 200.
- Récolte pendant l'absence : 8 h au plus, à 15 % de la vitesse.

## Contrôles
- Tactile / souris : glisser sur les objets, toucher les boutons (maintenir « Niveau » = achats à la chaîne), flèches ou glisser à côté de l'arbre pour changer d'étage, toucher le loup (cœur) pour un câlin.
- Clavier : haut / bas étage, Espace cueillir ou faire pousser, X meilleur achat, M son, Échap pause.

## Règles
- Pas de défaite, pas de chrono.
- Câlin : récoltes x2 pendant 15 s, toutes les 60 s.
- Chaque lune décrochée : +100 % sur toutes les récoltes. La lune suivante coûte 8 fois plus.

## Fichiers
| Fichier | Rôle |
|---|---|
| `partie.js` | état, `TUNING`, récolte, achats, duo, sauvegarde |
| `economie.js` | prix, gains, nombres. Rythme simulé : `node games/pipoute/outils/rythme.mjs [lunes]` |
| `histoire.js` | dialogues |
| `decor.js` | pièces, arbre, lune, ciel, objets, aides |
| `personnages.js` | Pipoute et le loup |
| `sons.js` | gamme pentatonique, berceuse |
| `main.js` | dessin de l'écran et lancement |

Rythme simulé : première lune en 15 à 21 min pour un robot qui achète toujours au mieux, donc plus long pour un vrai joueur. À mesurer.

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
- [ ] 9. Test en famille (`/retours`)
- [x] 10. Publié (`/publier`) : 16 décembre 2026, demande de Bryan

## Retours de test
| Date | Testeur | Retour | Décision |
|---|---|---|---|
| 2026-12-16 | Bryan | « Tu peux pas faire plus ressemblant ? » | Personnages refaits d'après leur image |
| 2026-12-16 | Bryan | Sorcière en bleu canard, puis un peu plus vert abysse ; loup aux yeux bleus | Fait |
| 2026-12-16 | Bryan | Yeux de Pipoute brun doré ; barbe rousse sur loup gris bizarre, essayer tout roux | Fait |
| 2026-12-16 | Bryan | Choix de l'arbre-maison : « ensemble, allons décrocher la lune », tout autour de cette histoire | Jeu construit là-dessus |
