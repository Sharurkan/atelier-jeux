# Dompteur de dieux

> Fiche de jeu, à tenir à jour.

## Pitch
Un dompteur débutant se bat tout seul, apprivoise les monstres vaincus, les fait évoluer aux paliers de niveau, et finit par voir les dieux s'incliner devant lui.

## Boucle de 30 secondes
Le héros enchaîne 8 monstres puis un gardien. On dépense l'or en stats, on équipe l'arme trouvée, on choisit quoi faire du gardien vaincu (l'apprivoiser, nourrir le sien, ou le libérer), et on passe au portail suivant.

## Contrôles
- Clavier : flèches pour choisir, Espace pour valider, X pour la technique.
- Tactile : boutons du bas, taper le combat pour frapper, tenir « Améliorer » pour enchaîner.

## Règles
- Progression : portails sans fin, 6 mondes de 5 portails, puis cauchemar.
- Défaite : repli sans perte, on se renforce et on défie le boss à nouveau.
- Difficulté : vie et attaque des monstres multipliées à chaque portail.
- Compagnons : XP seulement quand ils sont sortis, 1re évolution au niveau 10, 2e au 25 (le nom change : `EVOLUTIONS` dans `donnees.js`). 1 à 6 places selon le niveau du héros. Pas de vie : seul le héros est attaqué.
- Raretés (classement seulement) : 6 rares, 6 épiques, 6 légendaires (les gardiens).
- Éveil : dès le portail 20, recommencer au portail 1 contre des éclats (11 au portail 20, 17 au 30, 25 au 40). Restent les ombres, les tenues et les talents (3 voies dans `donnees.js`).
- Pièges : chaque gardien a le sien (`PIEGES`) : loups à chasser, cocon, armure de glace à briser avec la Technique, duel sans ombres, explosion à arrêter, ombre volée. Sans rien toucher, on peut quand même gagner.
- Affinités : un élément par monde, chaque monde en craint un autre (dégâts des ombres ×1,4). Seulement un bonus, jamais un malus : on ne change d'équipe que tous les 5 portails, si on veut.
- Duos : 8 paires d'ombres avec un bonus (`DUOS`). 4 équipes enregistrées, rappelées d'un toucher.
- Portails surprises dès le portail 4, environ un portail sur trois : portail rouge, coffre ou Mimique, marchand, rival. Sans réponse en 20 s, le jeu continue seul. Perdre ne coûte rien.
- Expéditions : 3 lieux, 1, 4 ou 8 h, avec les ombres au repos (`LIEUX`), même jeu fermé.
- La Tour : dès le portail 8, 500 étages, un combat et une règle par étage (`REGLES_TOUR`), 45 s. Un gardien tous les 10 étages donne une relique permanente (`RELIQUES`). Perdre ne coûte rien, l'Éveil la garde.
- Bouton « Monter » (`grimpe()` dans `boutons.js`, v1.7) : il répond toujours. L'écran met le jeu en pause, donc `A.monte()` termine lui-même un repli en cours. Si une rencontre ou une âme attend derrière, l'écran se ferme et la montée part dès que c'est fini (`game.versTour`).
- Cauchemars : après le portail 30, une malédiction par tour de 30 portails (`MALEDICTIONS`). Leurs boss sont parfois corrompus : l'ombre levée ou corrompue fait ×1,5 dégâts, pour toujours.
- Absence : 70 % de l'or et de l'XP des ombres, 12 h au plus ; une surprise après une demi-heure.

## Direction artistique
- Style en 3 mots : anime, nocturne, lumineux.
- Look retenu : nocturne.
- Un monstre capturé garde ses couleurs. On le reconnaît à son ruban à clochette, à son halo clair, puis au sceau doré à 7 branches.
- Turquoise et or pour tout ce qui touche au lien. Pas de fumée violette, pas d'armée noire, pas de fenêtre bleue : Le Carnet est en cuir et laiton.
- Images du héros et de la couverture encore anciennes : à remplacer (voir « Version dompteur »).

## Tests
- `?test&portail=30&onglet=2&equipe=croc:27,loup:12&montre=choix|boss|tenue|stats|absence|eveil|confirme|reveil|equipes|expe&evt=rouge|coffre|marchand|rival&piege=1&tour=12&monte=1&corrompues=croc&eclats=9&talents=lame:4,serment:2&talent=cour`
- `?or=infini` (serveur de dev seulement) : or sans limite, sur une copie de la partie.
- `node games/roi-des-ombres/outils/equilibre.mjs 3` : simulation du rythme ; `6 25,30,35` ajoute des Éveils à ces portails.

## Assets externes
Illustrations générées par IA (Qwen-Image, Apache 2.0), voir `assets/CREDITS.txt`. Tenues 0 à 6 : `outils/heros/` (`LISEZMOI.md`). La progression reste sombre et monte vers le roi, l'assurance aussi : le Sans-grade a l'air faible.

## Version dompteur (2/01/2027, branche `claude/dompteur-de-dieux`, pas en ligne)
But : s'éloigner de Solo Leveling avant une sortie sur les stores. Le dossier, la clé de sauvegarde et les noms internes (`ombres`, `ames`, `corrompue`…) ne changent pas, donc les parties existantes continuent.

Les sections plus bas datent d'avant et gardent l'ancien vocabulaire : ombre = compagnon, Élite / Général = 1re / 2e évolution, âme absorbée = monstre libéré, ombre corrompue = lignée d'or, ombre mythique = dieu dompté, Système = Le Carnet, carte de chasseur = livret de dompteur, grades E à S = Bois à Divin (sigles I à VIII aux endroits serrés).

- **Capture** (`action.js`) : « Suis-moi », la clochette sonne (`sonCloche`, fabriquée en code), le ruban se noue (`NOUE`), le monstre s'incline.
- **Évolutions** : nouveau nom et taille, `nomEvolue(id, forme)`. L'image de chaque forme reste à faire.
- **Dieux** : bord doré, un serment de deux lignes chacun (`serment`), et les six s'inclinent au Panthéon (`recits.js`).
- **Vieilles parties** (`journal.js`) : les anciennes lignes du journal et les anciens titres sont traduits au chargement.
- **Crédits et vie privée** : `credits.js` (Réglages) et `public/confidentialite-dompteur.html`, à garder d'accord entre eux.
- Aperçus : `?montre=capture&id=loup&dore=1`, `?montre=pantheon`.
- **Reste à faire, avec le PC de Bryan** : images du héros dompteur, 36 formes évoluées, nouveau Chevalier-cerf, icône, couverture. `NUMERO` ne monte qu'à la mise en ligne.

## Lisibilité du combat

- **Portraits serrés** (`vuePortrait` dans `outils.js`) : dans l'onglet Ombres, chaque case montre le visage, le niveau reste à droite. Une ombre sortie a un cadre clair, les autres sont dans l'ombre.
- **Bandeau de Technique** (`planYeux`, `yeuxDe` dans `roi.js`) : les yeux sont toujours au milieu, quelle que soit la tenue.
- Le héros passe avant tout : cerné de lumière (`cerne`, `roi.js`), et ses ombres au repos sont assombries (`calme`) ; elles s'allument quand elles frappent.
- Le corps est articulé (`articule.js`) : l'illustration est tirée par des os (bassin, buste, tête, jambes, épaule, coude). Trois coups (`GESTES`) et une course, calculés une fois en images puis réutilisés. Ne jamais incliner l'image entière : ça fait « bout de carton ».
- Il est droitier sur les 8 tenues. Prise (`PRISE`, `articule.js`) : à deux mains pour les tenues 0 et 1 (il débute) et 6 et 7 (lames énormes), une main pour 2, 3 et 5, une dague par main pour 4 : la gauche frappe juste après la droite. Aucun coup ne descend racler le sol.
- Bras gauche : le coude ne plie que dans un sens (celui de l'anatomie), jamais choisi selon la position de la main. Petite lame à deux mains : les mains restent loin devant le buste, sinon le bras gauche disparaît et on croit qu'il n'en a qu'une.
- **Monstres vivants** : les trois loups, le Gobelin, le Pilleur, la Tisseuse, la Reine, la Plainte, le Colosse, le Garde, le Veilleur, le Chevalier noir, le Golem de scorie, le Démon de cendre, le Seigneur, le Rôdeur du vide, le Jeune dragon, le Dragon du néant et le Roi creux bougent pour de vrai (25 images : 10 de repos, 8 de galop, 7 d'attaque), en ennemi comme en ombre ; couronne et cape suivent son corps. Une planche par monstre dans `assets/monstres/films/`, chargée quand il entre en scène. Le moment du coup ne change pas (`COUPE` dans `boss.js`).
- **Chiffres de dégâts** (`chiffres.js`) : chacun cherche une place libre et ils montent à la même vitesse, donc jamais l'un sur l'autre ; un gros chiffre fait céder les petits. Un créateur par caméra (combat, siège).
- **Droite de la scène libre** : la tête des grands monstres s'y trouve. « Auto » est dans l'onglet Héros à côté de ×1, « Quêtes » dans la colonne de gauche.
- **Souffle des dragons** : étincelles aspirées, jet de flammes en aplats qui dépasse la cible, héros pris dans le feu (`jet` et `embrase` dans `combat.js`), grondement. Couleur `feu` dans `donnees.js` : orange pour le Jeune dragon, rose magique pour le Dragon du néant ; les ombres gardent la couleur de leur aura. Durées dans `TUNING.souffle`, dégâts au même moment qu'avant.
- **Grosses attaques** (`attaques.js`) : chaque famille a la sienne. Araignées : toile lancée qui colle au héros, puis se déchire. Golems : pics de roche (ou de glace, si leur couleur est froide) qui jaillissent jusqu'à lui. Démons : vague de lave. Spectres : prison de glace ou ronde d'âmes. Durées, recul et sons dans `TUNING.attaques` ; les dégâts tombent au même moment qu'avant. Dessinées aussi en duel, au siège et par les ombres du joueur.
- **Entrées des gardiens** (`theatre.js`) : 1,5 s (`TUNING.entree`) pendant lesquelles les règles attendent. Le dragon tombe du ciel, la Reine descend de son fil, le Colosse sort de la glace, le Seigneur de la lave, le Chevalier noir d'un brasier, le Roi creux d'une ronde d'âmes, Vieux Croc bondit. Seuls les gardiens y ont droit : les élites arrivent en marchant, pour ne pas ralentir le jeu.
- **Morts uniques** (`theatre.js`) : une photo du monstre est découpée au coup fatal. Golems en blocs, démons en cendres, dragons qui s'écrasent, araignées sur le dos, chevaliers en pièces d'armure, Plainte gelée qui éclate, spectres aspirés, gobelins projetés. Au siège, la mort simple reste (trop de monstres à la fois).
- **Mises en scène sans ralentir** : règle de Bryan, les étages ne s'allongent pas. Entrée courte (`TUNING.entreeCourte`, 0,8 s) pour un gardien déjà connu. Mesuré le 29/12/2026 sur 7 étages et 2 graines : 30,5 s par étage contre 29,8 s avant, l'écart vient de « Lève-toi ».
- **« Lève-toi »** (`anim.scene`, 2,4 s, `TUNING.leveToi`) : seulement pour une nouvelle ombre, les règles attendent, un toucher la passe. Pose `appel` dans `articule.js`.
- **Traversée du portail** (`anim.passe`, 1,4 s) : quand le monde change, pendant la marche, sans rien arrêter. `mondeVu()` garde l'ancien décor jusqu'au milieu.
- **Ombres qui surgissent** : pendant l'entrée d'un gardien, elles sortent une à une de l'ombre du héros.
- **Traînées d'armes** (`TRAINEES`, `seme`) et **sol marqué** (`marque`, 5 s, 14 traces au plus) : dans `theatre.js`.
- **Chef de siège** : même entrée et même mort que les gardiens, pendant que la bataille continue. **Loups** : fauchés, ils glissent sur le flanc et leur pelage part au vent.
- Le coup : `poseCoup` pour le corps, `elan` (`roi.js`) pour l'avancée, impact à k = 0,38 (calé sur `logique.js`). Au critique, la pose tient 0,07 s à l'image seulement, les règles ne s'arrêtent pas pour ça.

## Reste à faire
- Idées en attente : pouvoirs d'armes, quêtes du jour.

## Avancement
- [x] 1. Fiche remplie (pitch, boucle, contrôles, règles)
- [x] 2. Boucle de jeu jouable, vérifiée par captures
- [x] 3. Style choisi
- [x] 4. Juice + sons
- [x] 5. Habillage : titre, consignes, reprise
- [ ] 6. Mobile / tablette vérifié (captures faites, vraie tablette à tester)
- [x] 7. Assets externes crédités et optimisés (`npm run poids`)
- [x] 8. Vignette + description (`game.json`)
- [ ] 9. Test en famille (`/retours`)
- [x] 10. Publié (`/publier`), galerie Pipoute : siège, duels, météo, monstres et décors sculptés, palais des ombres (28 décembre 2026)
- [x] Publié à nouveau : 18 monstres redessinés et validés un par un, Chevalier noir, formations recalculées (29 décembre 2026)
- [x] Publié : v2.0, les six dieux mythiques, leurs cartes et le Panthéon, talents doublés, sceaux, Couronnement, trois expéditions (31 décembre 2026)
- [x] Publié : v2.1, sons des six dieux (attaques et arrivées), images des dieux quatre fois plus légères en mémoire graphique (31 décembre 2026)
- [x] Publié : v2.5, mémoire des monstres rendue et reprise automatique après une coupure sur iPhone (2 janvier 2027)

## Retours de test
| Date | Testeur | Retour | Décision |
|---|---|---|---|

## Monstres en images (décembre 2026)
- Style retenu : anime en aplats, encre nette, une ombre indigo par couleur. Les 18 monstres ont été revus et validés un par un (29 décembre 2026). Chacun est sculpté en volumes dans son dossier d'`outils/`, avec `outils/sculpteur.mjs` et le dessin commun `outils/bestiaire/anime.glsl` : mode d'emploi dans `outils/bestiaire/LISEZMOI.txt`. Exceptions : Dragon du néant (`outils/neant`, ses propres outils) et Gobelin (contours articulés, `pantin.mjs`).
- Le gardien du château est le **Chevalier noir** (identifiant resté `rouge` pour les sauvegardes) : armure noire, flammes et cape mauves.
- Une ombre n'a qu'une couleur : deux monstres doivent se reconnaître à leur silhouette seule.
- Couronne du Général : `rep.t` au repos, `rep.tA` pendant l'attaque.
- Chaque gardien a sa propre silhouette, jamais un monstre ordinaire agrandi ou recoloré.
- Deux poses par monstre (repos, attaque). Les ombres sont recolorées à la demande.

## Mise en scène des combats (`combat.js`)
- Sol en profondeur : z = 0 ligne de combat, 1 fond, négatif devant le héros. Tout le monde a les pieds au sol et une ombre portée.
- Une attaque par corps : loup et gobelin bondissent, chevalier charge, démon lance du feu, dragon souffle, araignée tire ses fils, golem soulève la terre, spectre se téléporte. Même chose pour l'ennemi.
- L'élan se cale sur le temps restant avant le coup (`R.coupsOmbres`, `R.attE`) : les dégâts tombent à l'impact, l'équilibre ne change pas.
- Caméra reculée (`TUNING.camera`) : le monde du combat est plus large que l'écran. `enX` / `enY` convertissent vers l'écran.
- Tailles par espèce dans `tailles.js` (en parts du héros) : dragon 1,8, colosse 1,6, seigneur 1,5, araignée 0,38… Même taille en ennemi et en ombre. Au-dessus de 1,05 c'est un géant, au-dessus de 0,7 un moyen : si un monstre change de classe, changer aussi `CLASSES` dans `outils/formation/calculer.mjs` et relancer le calcul (`mesure` prévient).
- Formations dans `places.js`, calculées par `outils/formation/calculer.mjs` pour que chaque ombre reste visible. À relancer si on change une taille, la caméra ou la place du héros ou de l'ennemi (`… mesure` affiche ce qu'on voit).
- Le tableau des dégâts est dans la tranche du sol, sous la scène : rien ne cache les combattants.
- Règles : la plus grande au fond, la plus petite devant, la tête compte plus que le corps, et les gardiens de légende passent d'abord dans les essais. Lancer depuis la racine du dépôt.
- Dans `places.js`, `200` et `310` sont posées à la main : à remettre après un calcul complet.

## Le siège
- Tous les 10 portails (`siege.js` : règles et `SIEGE` pour l'équilibre, `bataille.js` : dessin et écrans). Toutes les ombres possédées se battent, 3 vagues puis le gardien géant d'un monde différent à chaque fois, avec un piège propre à chaque chef.
- Pendant un siège (`R.siege`), l'aventure est figée. Perdre ne coûte rien. Gains : or, XP pour toutes, une bannière. `S.sieges` est gardé à l'Éveil.
- Test : `?test&portail=31&siege=5` (`&vague=3` droit au chef, `&charge=1`, `&montre=siege` pour l'écran).

## Les duels (mode actif)
- `duel.js` : règles et `DUEL` ; `arene.js` : dessin, gestes, écrans. Un gardien déjà vaincu, en gros plan. Toucher quand l'anneau se ferme pare, glisser esquive les zones rouges ; jauge jaune pleine ou parade parfaite : il s'ouvre, on frappe. Seule l'adresse compte (ni force, ni arme).
- 6 styles (rafales, côtés fermés, coups lourds, feintes, séries, souffle), 3 rangs. Gain : 1 éclat d'Éveil par rang neuf, un titre au rang 1. Perdre ne coûte rien, l'aventure est figée. `S.duels` est gardé à l'Éveil.
- Test : `?test&portail=31&duel=neant&rang=2`, `&montre=duel` pour la liste. Équilibre : `.snaps/duel-eq.mjs` (débutant 50 à 75 % au rang 1).

## Le palais des ombres (`palais.js`, `salle.js`)

- S'ouvre après le portail 8. Salle de 1440 points de large, visitée au doigt. Les ombres hors équipe et hors expédition y vivent, chacune à sa place (`VIE`). Le héros s'assoit dès que le trône est posé.
- 12 meubles × 3 styles. Nuit et Royal s'achètent (un prix en or par meuble, le même à tous les portails, choix de Bryan du 30/12/2026 : Nuit se paie des portails 9 à 32, Royal de 38 à 72), Cristal s'obtient par les sièges, duels, étages de Tour ou ombres. Un style acquis se remet gratuitement.
- Étapes : 0, 3, 6, 12 meubles (Ruine, Vieille salle, Grand hall, Palais). Tout posé : +3 éclats, une fois.
- Un cadeau par ombre au repos et par jour (or, parfois une essence). XP au repos : 15 % de celle de l'équipe. Rien ne se perd, l'Éveil garde tout.
- Bannières des 6 sièges et médailles des 6 gardiens (points = rang de duel).
- Images : `outils/palais/` (`node rendre.mjs tout|nom,nom`, `planche.mjs`). Jambes assises : `outils/heros/assis.mjs`.
- Test : `?test&portail=31&niv=36&palais=7&style=0..3&cam=600&decore=1&trophees=1`.

## La météo
- `METEOS` dans `donnees.js`, réglages `T.meteo` dans `logique.js`, dessin dans `meteo.js`. Dès le portail 4, environ un portail sur deux, jamais deux fois la même de suite, pas en siège, en duel ni dans la Tour.
- Elle ne fait que renforcer des ombres (+25 % pour un élément), jamais affaiblir : pas besoin de changer d'équipe.
- Test : `?test&portail=12&meteo=orage` (eclipse, cendres, aurore, brouillard).

## Décors sculptés
- `outils/decors/` : `mondes.mjs` compose chaque lieu (formes, couleurs), `volume.glsl` contient les formes (roche, immeuble, rame, arbre, champignon, sapin, tour, rempart, île, cristal, colonne, paroi) et les sols (dalles brisées, losanges, neige, racines, eau). `node rendre.mjs braise,col` ou `tous` écrit `assets/decors/`.
- Plans et sol font 1080 de large et se raccordent : on peint 40 px de trop de chaque côté, puis on coupe.
- Un monde l'utilise s'il a `fond` dans `donnees.js` et une entrée dans `FONDS` (`decor.js`). L'ancien dessin ne sert que pendant le chargement. La Tour utilise `fond` « tour ».
- `lumiere.js` accorde héros, ombres et monstres au lieu : teinte, reflet du sol, liseré côté astre. Une seule fois par image et par monde.

## Progression longue (28/12/2026)
- Talents : 5 branches (`VOIES`), 40 talents. Le dernier de chaque branche est sans limite (`…SF`) : gain multiplié à chaque rang, prix `5 + 2 × rang^1,3`. C'est ce prix qui règle la vitesse de la fin de partie.
- Âmes : grands paliers au niveau 50, 75, 100… (`T.palier`) : +5 niveaux une fois (`o.pal` = paliers déjà payés), dégâts ×1,5, bonus ×1,1 (aux niveaux 100, 200, 300… : voir « Paliers géants »). Titres Maréchal, Monarque, Éternel, Souverain, Divin, Absolu. XP plus douce après le niveau 25. L'XP garantie d'une âme en double diminue après le niveau 75 (`ombreXp.plein`), sinon les niveaux s'emballent.
- Vitesse ×3 : `M.vitesse()`, jusqu'à `S.explore` (record d'avant l'Éveil). Trois pas entiers de combat par image. Jamais en duel, siège, Tour ou pendant un choix.
- Tour : pente plus douce après l'étage 100 (`pasDoux`), grand gardien tous les 50 étages avec une Grâce (`GRACES`), reliques qui se répètent et s'ajoutent.
- Réglages (roue dentée) : vitesse, écran allumé (`veille.js`), son. `S.reglages`.
- Icône et installation propres au jeu : `outils/icone/icone.mjs`, `public/manifest-roi.webmanifest`.
- Équilibre : `BILAN=16 node games/roi-des-ombres/outils/equilibre.mjs 100 auto tour`. Repères : portail 64 à 8 h, 102 à 16 h, 150 à 40 h, 215 à 96 h ; étage 353 à 96 h. `REGLAGE='{…}'` essaie d'autres valeurs sans toucher au jeu.
- Tests d'écran : `?test&portail=5&explore=24`, `&montre=reglages`.

## Achats groupés et âmes automatiques (28/12/2026)
- ×1, ×10, Max (Héros et Armes) : `S.reglages.lot`, calcul dans `M.lot` / `M.lotArme`. Même prix total que les achats un par un. ×10 exige l'or des dix ; Max achète tout ce que l'or permet.
- Âmes automatiques, par espèce : `S.reglages.ames[id]` = `ame` (lever ou nourrir, corrompre si l'âme l'est), `absorbe`, ou rien (demander). Liste : bouton Auto (onglet Héros) ou Réglages. « Toujours prendre / absorber » sur l'écran de choix règle l'espèce en cours.
- Jamais d'absorption automatique d'une ombre nouvelle ou d'une corruption (`M.auto`). Une âme sortie de la réserve à la main est toujours demandée.
- Tests d'écran : `&lot=10`, `&lot=max`, `&montre=ames&auto=croc:ame,loup:absorbe`.

## Quêtes du Système et achat automatique (28/12/2026)
- `quetes.js` : trois quêtes par jour (`TYPES`, buts facile / moyenne / longue), dès le portail 3, jamais les mêmes que la veille ni sur un lieu verrouillé. Elles écoutent les annonces du jeu (`note`), une nouvelle quête = une ligne dans `TYPES` et une dans `note`.
- Rien à perdre : récompense oubliée versée le lendemain, coffre gardé (`S.quetes.prets`), une quête changeable par jour. Horloge reculée : pas de nouvelles quêtes.
- Coffre : éclats (2, ou 5 % d'un Éveil au record), or, 5 essences et une surprise. Un sur sept est doré : tout en double et une âme corrompue. Simulation (4 graines, 24 h de jeu, 1 h par jour) : même progression avec ou sans.
- Achat automatique : `S.reglages.achats`, la moins chère des cochées, deux fois par seconde. `S.reglages.garde` : part de chaque gain mise de côté (`S.cote`).
- Comparer un équilibre : toujours plusieurs `GRAINE=`, une seule peut varier du simple au double. `JOUR=2` : avec les quêtes, 2 h de jeu par jour.
- Tests d'écran : `&montre=quetes&fini=3&coffres=6`, `&montre=coffre`, `&montre=achats&achats=force,arme&garde=0.25`.

## Le donjon à étapes (29/12/2026)
- `donjon.js` : règles, `DONJON` (équilibre), 31 `POUVOIRS` en 3 raretés et 4 `FAMILLES` (sang, foudre, ombre, or ; pacte à 3 pouvoirs), `PORTES`. `descente.js` : dessin, boutons, textes. Bouton Donjon dès le portail 12.
- 10 salles, environ 200 s. La vie ne remonte pas entre elles. Salle 5 : un gardien ; salle 10 : « Le Roi creux », qui scelle un pouvoir (10 frappes en 6 s pour le garder). L'aventure attend, `R.donjon` porte tout, rien ne déborde dehors.
- Les monstres suivent la force actuelle, pas le record : après un Éveil, le record serait imbattable.
- Rien à perdre : or et essence gardés à chaque salle. Éclats à la première victoire de chaque difficulté, puis une fois par jour (`S.donjon`).
- Équilibre : `node games/roi-des-ombres/outils/donjon.mjs 100` (hasard / réfléchi / au doigt). Difficulté 1 : 34 / 86 / 98 % au portail 12 ; difficulté 5 : 6 / 29 / 62 %.
- Un seul monstre à exporter : `node outils/bestiaire/exporter.mjs <dossier> creux`.
- Test : `?test&portail=22&donjon=3&pouvoirs=lame:2,soif&phase=pouvoirs` (`portes`, `autel`, `sceau`, `gagne`, `perdu`), `&montre=donjon&difficulte=3` pour l'entrée.

## La guilde (29/12/2026)
- `guilde.js` : règles, `GUILDE` (équilibre), 11 `RECRUES` dont 2 légendaires. `hall.js` : écran. Bouton Guilde dès le portail 10. Personne ne se bat, donc jamais d'équipe à changer, et tout le monde finit par venir.
- À chaque portail franchi, si une place est libre, deux chasseurs frappent (un légendaire aux niveaux 4 et 8). Ils attendent sans limite. Prix en or seulement : l'essence renforce l'attaque, la dépenser affaiblirait le héros.
- Chaque monstre vaincu fait travailler tout le monde (chef : 10, absence comprise). Assez de travail : un examen payant, toujours réussi. La somme des rangs donne le niveau de guilde, donc les places. Tout est gardé à l'Éveil (`S.guilde`).
- Prix uniques (30/12/2026, choix de Bryan) : les mêmes à tous les portails, sans lien avec les bonus d'or (`GUILDE.prix`, `legende.prix`, `examen`). Un haut rang se paie donc seulement plus loin : vers les portails 17, 34, 43, 55 et 75. Le prix d'un rang double pour chaque chasseur qui l'a déjà (`fois`, demande de Bryan). Hors de prix juste après un Éveil : voulu. Le point rouge et le conseil d'accueil (`attend`) n'appellent que si l'or suffit.
- Équilibre : `GUILDE=1 GRAINE=2 BILAN=2 node games/roi-des-ombres/outils/equilibre.mjs 12 auto tour`. La progression reste la même avec ou sans ; guilde complète vers 11 h de jeu.
- Test : `?test&portail=22&montre=guilde&membres=forge:3,soin:0&porte=astre&pret=forge`.

## Sauvegarde : exporter, importer
- Réglages → Sauvegarde. `sauvegarde.js` : le code (`ROI1.longueur.contrôle.base64`), le même dans le fichier et dans un message. `coffre.js` : le panneau, en vraie page.
- À l'import : contrôle, essai de la partie sur une copie, comparaison, puis confirmation. La partie remplacée est gardée (`partie-avant`) et peut être reprise.
- **Menu** (`MENU` dans `main.js`) : un seul bouton pour Quêtes, Guilde, Palais, Tour, Donjon, Duels et Siège, avec un point rouge si quelque chose attend (le siège, toujours ouvert, ne compte pas). Un nouveau lieu s'ajoute dans cette liste, pas sur la scène.
- **Tout récupérer** (`recupere`) : expéditions finies, cadeaux du palais, quêtes, coffres, puis un seul écran de résumé. Ne dépense jamais d'or : les examens de la guilde restent à faire à la main.
- **Mettre à jour** (`version.js`) : le bouton paraît quand les fichiers de notre version ont disparu du serveur (HEAD → 404). En HEAD exprès, pour ne pas mélanger deux versions dans la copie hors ligne.
- **Économie de batterie** (`TUNING.eco`, réglage `eco`) : après 60 s sans toucher, écran assombri et 20 images par seconde. Les règles gardent leur rythme, et le toucher qui rallume n'appuie sur rien. Coupée en mode test, sauf `&eco=1`.
- La maison (retour à l'atelier) n'apparaît que sur l'écran titre. En jeu : Réglages → Retour à l'atelier. Ne rien remettre à côté de la roue (`.snaps/heros/touchroue.mjs`).
- **Nouvelle partie** (Réglages) : même panneau, deux confirmations, puis une partie neuve. L'ancienne va dans `partie-avant` (une seule place) et se reprend dans Sauvegarde.
- Si un nouveau contenu change la forme de la partie, garder la lecture des anciennes dans `creerPartie` : les fichiers exportés restent chez les joueurs.

## Habillage, carte, cartes d'ombre, anglais (29/12/2026)

- `parure.js` : relief et ferrures ajoutés par `cadre()` à tout cadre rempli d'au moins 28 px de haut, icônes en `Path2D` (onglets, menu). Le bouton touché s'enfonce 0,14 s (`anim.appui`).
- `cartes.js` : la carte des mondes (Menu) et l'ombre en carte à collectionner (toucher la fiche du bas de l'onglet Ombres, ou l'ombre déjà choisie). La carte penche sous le doigt, les reflets suivent la rareté. Les décors sont chargés un par un, celui du monde en cours en dernier.
- Écran titre : le héros avec sa tenue et ses six ombres les plus fortes. Au tout début : le roi et deux géants.
- `prochain()` : la ligne en bas du combat annonce le prochain lieu ou monde.
- Réglages : « Moins d'effets » (`reglages.calme`) coupe `juice.shake`, `juice.flash` et l'éclair. Langue, effets et batterie sont gardés dans une nouvelle partie.
- `anglais.js` : le code reste en français, `traduis(ctx)` traduit à l'affichage. **Tout nouveau texte demande sa ligne dans `TABLE`.** Les textes oubliés sont dans `state().oublis`. Test : `?langue=en`.

## Récits, album, confort (29/12/2026)

- `recits.js` : l'ouverture (5,4 s, première partie seulement, on touche pour passer) et le passage au monde suivant (2,1 s, une seule fois par monde : `S.voyage`). Test : `?montre=ouverture`, `?montre=voyage`.
- Album (`cartes.js`, Menu) : une page de six cartes par rareté. Les cases vides disent où chercher.
- Héros à regarder : toucher la tenue déjà portée (loupe).
- `A.meilleure()` : les ombres qui font le plus de dégâts dans ce monde, en comptant aussi la vie. Test : `.snaps/meilleure.mjs`.
- `aide.js` : le « ? » de chaque écran. Un nouvel écran demande son texte ici, puis en anglais.
- Réglages en deux pages : Réglages, puis « Affichage et confort » (écran, batterie, effets, `symboles`, `main` : 0, 1 gauche, 2 droite).

## Chargement, glissements, bilan de retour (29/12/2026)

- `index.html` : silhouette du dragon qui se remplit à mesure que les fichiers arrivent, avec une astuce (français ou anglais). `main.js` l'efface à la fin.
- `prendsAvant()` / `glisseAvant()` : l'image d'avant s'en va en 0,17 s par-dessus le nouvel écran, déjà touchable. Coupé par « Moins d'effets ».
- Bilan de retour (`ecranAbsence`, `conseil()`) : or, niveaux gagnés (`absence().montees`), expéditions finies, et un bouton vers la chose la plus utile. Test : `?montre=absence`.

## Journal, carte de chasseur, tri, avant / après, phrases des gardiens (29/12/2026)

- `journal.js` : `note(k, d)` reçoit tout ce que le jeu annonce (`emet`), même quand les annonces se taisent. 60 lignes dans `S.journal`, les répétitions se regroupent (×2). Une nouvelle annonce à garder : une ligne dans `NOTES`, sa traduction dans `anglais.js`.
- Carte de chasseur (même fichier) : rang, parcours, titre (`S.titre`), temps de jeu (`S.joue`, compté depuis `S.depuis` pour les anciennes parties).
- Menu : les quatre écrans à regarder (`DEMI`) vont deux par ligne sous les lieux.
- Tri des ombres (`S.reglages.tri` : 0 rareté, 1 niveau, 2 élément, celui que le monde craint en premier). L'ordre ne bouge pas tant que l'onglet reste ouvert.
- Avant / après : arme (phrase et pointe verte sur les plus fortes), tenue (puissance sur la vignette, détail dans le héros en grand).
- `paroles.js` : une phrase par gardien selon le moment (première fois, après une défaite, son ombre est à toi, autre voyage). Bulle de 2,2 s qui n'arrête rien.
- Tests : `?montre=journal`, `?montre=chasseur`, `.snaps/passe/gardiens.mjs`.

## Évolution en scène, places libres, temps avant achat, « Nouveau » (29/12/2026)

- Évolution (`recits.evolution`, 2 s, on touche pour passer) : deux fois au plus par ombre. Elle attend dans `evolutions` que le combat soit libre. Pas de scène au siège, en duel, au donjon ou à la Tour (simple annonce), ni après une absence (le bilan le dit).
- Places d'ombre (`majPlaces`) : annonce quand une place s'ouvre ; tant qu'une place reste vide et qu'une ombre est au repos, bouton vert dans la scène, « +1 » sur l'onglet Ombres et contour vert sur les ombres à sortir.
- Temps avant achat (`attente`) : or par seconde lissé sur 20 s de combat, affiché à la place de « Améliorer » quand l'or manque.
- « Nouveau » (`S.neufs`) : arme, tenue ou ombre jamais touchée. Point jaune sur l'onglet.
- Tests : `?montre=evolution&id=croc&forme=1`, `?montre=neuf`.

## Mieux disponible, barres de gardien, rideau d'ombre (29/12/2026)

- `majMieux` : pointe verte sur l'onglet quand une arme (+2 %), une tenue (+2 % de puissance) ou une équipe (+5 %) plus forte est déjà à toi. L'équipe se cherche avec `A.meilleure(true)`, au plus toutes les 5 s et seulement si quelque chose a changé. Le bilan de retour la propose aussi.
- `barres.js` : une barre par gardien (mâchoire, toile, glace, lame, cornes, ailes). Le cadre est une image gardée, seul le remplissage bouge.
- Rideau (`dessineRideau`, 2,3 s) : remplace la fuite quand au moins une ombre est sortie. Le repli dure toujours 1,8 s, le rideau s'ouvre pendant la marche.
- Tests : `?montre=boss`, `?montre=tombe`, `.snaps/passe/barres.mjs`.

## Fenêtres du Système, spectacle, favorite, glissement (29/12/2026)

- `systeme(texte, sous, coul, d)` : ce que le jeu offre (niveau, place, quêtes, Éveil, siège, guilde). Les fenêtres attendent leur tour (8 au plus) et ne couvrent jamais une annonce de combat ; deux niveaux en attente n'en font qu'un. `annonce()` reste pour le combat (portail, gardien, piège).
- Mode spectacle (œil à gauche sous « Mes stats », jamais près de la roue : on la touche souvent à côté ; ou tiroir « une main ») : `dessineSpectacle`, plans dans `PLANS`. Il s'arrête tout seul pour un choix, puis reprend.
- Favorites (`S.favoris`, cœur sur la carte d'une ombre) : « Meilleure » les garde, et elles cèdent leur place en dernier.
- Panneau du bas : un bouton agit quand le doigt se lève, pour laisser glisser d'un onglet à l'autre. Tenir « Améliorer » répète toujours.
- Tests : `?montre=systeme`, `?montre=spectacle`.
- Logo de l'app : le roi en gros plan (choisi par Bryan parmi six, 29/12/2026). `outils/icone/icone.mjs` refait toutes les tailles.

## Cartes vivantes, dégâts au choix, astuces (29/12/2026)

- Carte d'une ombre (`cartes.anime`) : elle cligne des yeux, son aura monte en braises, et elle rugit quand on ouvre la carte ou qu'on la touche. Glisser penche toujours la carte.
- « Chiffres de dégâts » (`S.reglages.degats` : 0 tous, 1 critiques et Technique, 2 aucun), dans « Affichage et confort ». Vaut aussi pour les sièges. Or, XP et messages restent affichés.
- Astuces du chargement : 15, dans `index.html` (français et anglais). Elles défilent dans l'ordre, clé `roi:astuce`, et changent toutes les 4,5 s si c'est long.
- Tests : `?degats=1`, `.snaps/passe/clin.mjs`, `.snaps/passe/film-c.mjs`.

## Expéditions revues, fresque, bords, nom de la Technique, sources des stats (30/12/2026)

- Expéditions : avant, 1 h valait 2 à 5 min de combat. Maintenant 15 min, 1 h ou 4 h, et chaque lieu donne ce que le combat ne donne pas (`TUNING.expe`). Mine : or de 50 à 75 % de la durée en combat (`M.rythme`). Sanctuaire : bénédiction, ombres +25 % (`S.benie`, en secondes de jeu, 3 h au plus, ne s'use pas en absence). Champ des morts : elles comblent une part de l'écart de niveau avec l'équipe, et l'âme est de préférence une nouvelle (`M.manquantes`). Le niveau des ombres envoyées ne compte plus : toutes servent.
- « Récupérer et renvoyer » (`toutEnvoyer`, `A.relance`, `S.relances`) ; « Tout récupérer » du menu renvoie aussi les mêmes.
- Équilibre : `EXPE=1 node outils/equilibre.mjs 3 auto` (à comparer avec `EXPE=0`) : de −2 à +4 portails de record en 2 h 30.
- `tableaux.js` : nom de la Technique (un par arme, 1 s, ne rallonge pas le coup), bords du monde (enlevés : ils cachaient jusqu'à 15 % de la largeur), fresque (dans l'album, repeinte seulement quand l'armée change).
- « Mes stats » : toucher une stat ouvre ses sources, la plus forte en premier, avec où l'améliorer. Armes : tri par rang, force ou étoiles.
- Tests : `?montre=fresque`, `?benie=42`, `.snaps/passe/tech.mjs`.

## Rang qui monte, mur d'armes, alerte de retour, comparer, chercher dans l'aide (30/12/2026)

- `vitrines.js` : emblème de rang (1,5 s, le combat continue ; attend la fin du bandeau et de l'écran de tenue, `majRang`), mur d'armes (onglet Armes ; image gardée, repeinte à chaque arme trouvée), comparaison de deux ombres (carte d'une ombre ; « Sortir X à la place » si l'une est sortie et l'autre au repos).
- Alerte de retour : bandeau dans le combat, prioritaire sur « place libre » ; ne renvoie que les expéditions rentrées (`toutEnvoyer(true)`).
- `guide.js` : recherche dans l'aide en vraie page (clavier du téléphone). Cherche dans `AIDES` et `LEXIQUE`, sans accents ni pluriels. Ouverte depuis Réglages et chaque « ? ».
- Tests : `?montre=mur`, `?rangde=1`, `?rentree=2`, `.snaps/passe/rang.mjs`, `.snaps/passe/guide.mjs`.

## Où se trouve quoi (30/12/2026)

`main.js` (3 430 lignes) est découpé, sans rien changer au jeu : 88 captures identiques au pixel près. `TUNING` est maintenant en haut de `etat.js`.

| Fichier | Rôle |
|---|---|
| `main.js` | lancement, état lu par les tests |
| `etat.js` | `TUNING`, couleurs, partie (`S`, `R`, `M`, `A`), `anim`, `game` |
| `effets.js` | réactions aux annonces de la partie (`EMET`), fenêtres du Système |
| `action.js` | `update()` : attaques, portails, entrées, morts |
| `commandes.js` | doigt, clavier, glissements, mise en veille |
| `boutons.js` | liste des boutons de chaque écran |
| `panneau.js` | dessin du bas et de tous les boutons |
| `scene.js`, `bandeau.js` | dessin du combat, haut de l'écran et annonces |
| `image.js` | quel écran se dessine, passage de l'un à l'autre |
| `navigation.js` | menu, expéditions, tris, « Tout récupérer » |
| `suivi.js`, `comparaisons.js` | places libres, dégâts et or par seconde, avant / après, meilleure équipe |
| `reglages.js` | pages de réglages, automatique, marque « Nouveau » |
| `ecrans.js`, `ecrans-lieux.js`, `eveil.js`, `accueil.js` | les écrans |
| `mise-en-scene.js` | rideau d'ombre, mode spectacle |
| `outils.js` | textes, cadres, jauges, images gardées |
| `lieux.js` | crée les écrans qui ont leur fichier (duel, palais, siège, cartes…) |
| `raccourcis.js` | paramètres de test |
| `chasse.js` | aller chercher une ombre manquante, puis revenir |
| `trone.js` | dessin du trône qui grandit avec les Éveils |
| `portes.js` | une porte par monde, pour la traversée |
| `journee.js` | « Ma journée » : compte du jour et d'hier |
| `verrou.js` | verrou d'écran : seul le cadenas répond |
| `moment.js` | conseil : le bon moment pour l'Éveil |
| `faveurs.js` | Écran « Ta nouvelle vie » : Faveur et Vœu |
| `horizon.js` | « Ce qui t'attend » et la surprise du retour |
| `visages.js` | le visage des mondes après chaque Éveil |
| `plan.js` | plan de talents, acheté tout seul |
| `marges.js` | téléphones allongés : ciel prolongé au-dessus du jeu |

Règle : pas de valeur d'un autre fichier utilisée au chargement (ils s'importent en rond), sauf dans `main.js`, chargé en dernier. Vérifier un rangement : `.snaps/passe/ref.mjs <dossier>` avant et après, puis `.snaps/passe/ecart.mjs`.

## Tailles d'écran (30/12/2026)

- Le jeu garde sa toile 540×960, agrandie pour tenir en entier. Sur un téléphone allongé (19:9 et plus), 60 % du vide va au-dessus, où `marges.js` prolonge le ciel du monde dans une toile à part (repeinte seulement au changement de lieu) ; le jeu descend vers le pouce.
- Téléphone couché : un mot à côté du jeu propose de le tourner (`style.css`).
- Vérifier : `.snaps/passe/tailles.mjs <dossier> <sortie> [largeur]` (320×568, 360×740, 393×852, 412×915, 430×932, 280×653, tablette, téléphone couché). Tailles simulées, pas encore essayé sur un vrai appareil.

## Où trouver cette ombre, tout marquer vu (30/12/2026)

- **Ombre manquante** : une carte vide de l'album ou une silhouette de la fresque ouvre « Où la trouver » (portail, monde, rang de son maître). « Y aller maintenant » (seulement un portail déjà dépassé) met `S.chasse`, place devant le maître, puis `chasse.js` ramène au portail quitté : vague, boss à retenter et rencontre prévue sont gardés.
- Pas d'exploit : pas d'arme, pas d'absorption proposée, ni record ni Éveil ni siège pendant une chasse. Défaite, absence ou jeu fermé : retour au portail quitté.
- **Tout marquer vu** (menu, en haut) : efface les marques « Nouveau », les points des lieux jamais essayés (`S.vus`) et celui des âmes en réserve (`S.amesVues`). Les récompenses à prendre gardent leur point.
- Tests : `.snaps/chasse.mjs`, `.snaps/heros/touchx.mjs`.

## Trône qui évolue, maintenir pour acheter (30/12/2026)

- **Trône** (`trone.js`) : fendu, puis éveillé (1 Éveil), d'épines (3), ailé (6), des ombres (10), dans la couleur du style posé. `S.palais.trone` garde le rang déjà vu : au retour au palais après un Éveil, le nouveau morceau pousse sous nos yeux. Décor seulement, aucun bonus.
- **Maintenir** : tenir « Améliorer » (stats ou arme) enchaîne les achats, de 0,16 s à 0,035 s (`TUNING.maintien`), avec un compteur à gauche du doigt. Le lot choisi (×1, ×10, Max) est respecté ; glisser change toujours d'onglet.

## Une porte par monde, ma journée (30/12/2026)

- **Portes** (`portes.js`) : tunnel du métro, racines et toiles, couronne de glace, porte du château, gueule de lave, déchirure de la faille. C'est toujours la porte du monde où l'on arrive. Cadre dessiné une fois (toile en cache), durée de traversée inchangée (`TUNING.portail`). Voir : `?portail=11&montre=porte`.
- **Ma journée** (`journee.js`, bouton du Journal) : `S.jour` et `S.hier`, de minuit à minuit (heure du téléphone). L'or compté est celui qui entre, pas ce qui reste. « Plus beau moment » : l'événement au plus gros poids (`POIDS`).

## Passages sans à-coup, verrou d'écran (30/12/2026)

- **Passages** : `prepareSuite` (action.js) dessine d'avance la porte et les personnages accordés au monde suivant (`devance`, lumiere.js), une petite tâche une image sur deux, dès l'avant-dernière vague d'un monde. Au changement de monde, l'image la plus longue passe de 155 à 53 ms (mesuré sur ordinateur, fenêtre 540×960).
- **Verrou** (`verrou.js`) : bouton « Verrouiller » des réglages, ou tiroir « une main ». Lance le mode spectacle et bloque toutes les touches ; tenir le cadenas `TUNING.verrou` s pour revenir. L'économie de batterie reste active. Non gardé si on ferme le jeu. Voir : `?montre=verrou`.

## Yeux qui s'allument, bon moment pour l'Éveil, réserve d'or (30/12/2026)

- **Yeux** (`regard`, roi.js) : à partir d'un quart de jauge de Technique, le regard s'allume ; jauge pleine, une flamme flotte derrière. Seulement en combat (`charge` passé par scene.js). Voir : `?charge=1&tenue=2`.
- **Bon moment** (`moment.js`, `S.vie`, `TUNING.moment`) : règle refaite en v1.8, voir « Quand s'éveiller ».
- **Réserve** (`S.reglages.reserve`) : les achats automatiques laissent le plus grand des deux montants, réserve ou part du marchand. Remise à zéro à l'Éveil, sinon la vie suivante n'achèterait plus rien.

## Mondes après l'Éveil, plan de talents (30/12/2026)

- **Visages** (`visages.js`) : le vrai monde à la première vie, puis lune rouge, grand hiver, monde brisé, nuit d'étoiles, à tour de rôle. Les images du décor sont repeintes une fois au chargement, pièce par pièce (`habille`), un monde à l'avance ; la lumière des personnages suit. La Tour ne change pas. Voir : `?eveils=2&portail=12`.
- **Plan** (`plan.js`, `S.plan`) : 99 lignes au plus (neuf par page), suivies strictement dans l'ordre ; un talent fermé fait d'abord acheter celui d'avant. Acheté à l'Éveil puis chaque seconde de combat. Arrêté par défaut. Voir : `?montre=plan&plan=on&eclats=30`.

## D'après les joueurs : murs, absence, suite du voyage (30/12/2026)

- **Gardien blessé** (`S.bute`, `TUNING.blessure`) : le chef du portail record revient plus faible à chaque Éveil fait sans l'avoir battu. Les longues attentes de la simulation étaient presque toutes des gardiens de fin de monde.
- **Traque** : jusqu'à 2 monstres avant le boss (6 rangs).
- **Absence** : 70 % des gains pendant 12 h (avant : 50 %, 8 h) ; Dormeur complet reste à 100 %. **Surprise du retour** : or, essence ou bénédiction. Voir : `?montre=surprise&quoi=essence&equipe=croc:30`.
- **Ce qui t'attend** (`horizon.js`) : depuis la Carte des mondes, trois nouveautés claires puis des silhouettes, plus le prochain Éveil et la prochaine grâce de la Tour. Voir : `?montre=horizon&portail=7`.
- **Montant d'or** : chiffres à largeur fixe (`txtFixe`).

## Un Éveil, une nouveauté : la Faveur et le Vœu

Liste (`PALIERS_EVEIL`, tous faits) : 1 la Faveur, 2 l'arme de réserve, 3 le Vœu, 4 la Constellation, 5 deux Faveurs. 2, 4 et 5 sont annoncés une fois (`S.dit`).

- **Faveur** (`S.faveur`, `TUNING.faveur`) : +30 % sur les coups du héros, les ombres ou l'or, jusqu'au prochain Éveil. Aucun talent n'est bloqué.
- **Vœu** (`S.voeu`, `TUNING.voeu`), dès le 3e Éveil : trois ombres au plus (+15 % d'éclats), vie divisée par deux (+15 %), un tiers d'or en moins (+20 %). Choix ouvert jusqu'au portail 5 d'une nouvelle vie ; on peut y renoncer, pas le reprendre.
- `S.renait` : 2 au début d'une vie, 1 pour une ancienne partie déjà éveillée (Faveur seulement), 0 une fois validé.
- Voir : `?montre=renait&eveils=4&faveur=ombres&voeu=trio`. Simuler : `FAVEUR=lame VOEU=trio node outils/equilibre.mjs 12 auto`.
- **Arme de réserve** (`M.reserve()`, `TUNING.reserve`) : la meilleure autre arme, choisie toute seule ; 60 % de la Technique, réduits si elle est plus faible, une seconde après. Cercle vide sur sa case.
- **Constellation** (`S.ciel`, `TUNING.constellation`) : une étoile par gardien de monde vaincu ; six donnent +5 % d'attaque, de vie et d'or pour toujours. Visible sur la Carte : `?montre=carte&eveils=4&ciel=11&constellations=2`.
- **Deux Faveurs** (`S.faveur2`) dès le 5e Éveil. En combat, le héros porte la couleur de ses Faveurs (`COUL_FAVEUR`, `scene.js`).
- **Reprendre ses éclats** (`A.redistribue`) : jusqu'au portail 5 d'une nouvelle vie seulement ; à tout moment, il aurait fallu tout déplacer avant chaque Éveil.
- **Scènes déjà vues** (`S.scenes`, `TUNING.dejaVue`) : ×1,7 après la première fois ; première fois de chaque gardien : vitesse normale.
- **Quêtes gardées** (`S.quetes.garde`) : pas finies, elles restent un jour de plus ; celles du jour arrivent dès qu'elles sont toutes prises.

## Âme et choses à trouver

- **L'âme vaut-elle le coup ?** (`A.avisAme`, `comparaisons.js`) : au choix d'une âme, une ligne dit ce qu'y gagne la meilleure équipe. Calculé une fois par âme.
- **Aller à l'endroit** : ombre grisée (onglet) → « Où la trouver » ; arme ou tenue grisée → `vitrines.viser`, avec le portail exact du boss (`M.portailArme`) ; talent fermé → bouton vers celui qu'il demande.

## Lisibilité du combat

- **Héros et ombres bien visibles** (`TUNING.herosX`, `TUNING.degage`, `voileHeros` dans `scene.js`) : il se tient un peu à droite pour laisser la place à l'armée, et un voile léger le détache des grandes ombres derrière lui.
- **Consignes** : `chiffres.reserve()` garde libre la place de « Tape ! ». Une annonce attend la fin du nom de la Technique. Le bandeau d'un piège porte le nom du gardien, la consigne n'est écrite qu'une fois.
- **Morts** : un loup s'envole vers le centre et garde ses couleurs plus longtemps. La durée ne change pas, les étages non plus.
- **Loups** (`outils/loup`) : `tenue`, `appuis`, `mus`, `bosse` et `svelte` donnent à chacun sa silhouette. L'attaque compte 14 images, reliées par une courbe continue (`continu` dans `poses.mjs`).
- **Mêmes couleurs pour toutes les ombres** (`FORMES_OMBRE` dans `formes.js`) : violette, Élite rouge sombre dès le niveau 10, Général noir et argent dès le niveau 25. La couronne est peinte une fois.
- **Ennemis entiers** (`TUNING.bordEnnemi`, `ecartEnnemi`, `ex()` dans `etat.js`) : un grand avance pour tenir dans l'écran, sans jamais couvrir le héros. Pour un géant, c'est le dos qui sort.
- **Dégâts/s** : replié, le total et les trois plus forts en grand. Un toucher montre toute l'équipe.
- **Prochain objectif** (`TUNING.objectif`) : affiché quelques secondes à chaque portail, puis il s'efface.
- **Coffre abandonné et Mimique** (`mimique()` dans `objets.js`, `outils/mimique`) : une planche de neuf images : fermée, cinq ouvertures de gueule, puis trois du vrai coffre plein d'or (`anim.tresor`, il déborde pendant que le héros repart, sans rallonger). Le coffre abandonné est l'image fermée, à la même place et à la même taille : rien ne trahit la Mimique avant de l'ouvrir. Elle s'ouvre sur place, ouvre grand avant de mordre et claque au contact. `node outils/sculpteur.mjs mimique mimique <dossier> 4` puis `node outils/objets.mjs <dossier>`.
- **Lieux sculptés** (`outils/lieux` : `betes.mjs`, `sculpt.glsl`, `ranger.mjs`, images dans `assets/objets`) :
  - sept portes de donjon (`porte-*.webp`, `dessinePorte()` dans `descente.js`), percées : la lueur de la salle bouge derrière ;
  - l'autel de sang (`autel()` dans `objets.js`), posé dans la scène à la place du monstre tant que `R.donjon.phase` vaut `autel` ;
  - trois étages de la Tour (`tour-*.webp`, `ecranTour()`), empilés, fenêtres percées : dorée si l'étage est pris, verte pour le suivant, rouge pour un gardien ;
  - un décor par expédition (`lieu-*.webp`, champ `image` de `LIEUX`), éteint sous les textes ;
  - le cadeau du palais (`cadeau.webp`) et un étendard par château pris (`mat.webp` + `etendard-<monde>.webp`, `banniere()` dans `bataille.js`).
- **Rencontres** : le marchand (`marchand()` dans `objets.js`, `outils/marchand`) est une image sculptée, sa lanterne et ses yeux vivent en code. Le portail rouge (`porteRouge()` dans `portes.js`) a son cadre d'éclats noirs parmi ceux des mondes, un tourbillon et des yeux qui guettent.
- **Objets sculptés** (`objets.js`, `outils/coffre`, `outils/arme` pour « Serment brisé », `outils/armes` pour les quinze autres) : `node outils/objets.mjs <dossier>` les range dans `assets/objets`.
- **Vraie arme en main** (`objets.js` : `FORMES`, `enMain` ; `articule.js` : `tient()`) : le héros tient l'arme choisie dans toutes ses tenues, partout (combat, duel, siège, trône). Des rangs S à ✦, les armes suivent la voie sombre : métal noir, crânes à cornes, yeux vivants, bords qui brûlent (jamais d'or ni de lumière). La forme donne la prise : une main, deux mains, lourde, ou deux dagues. Le rival et les vignettes de tenue gardent l'arme peinte.
- **Auras d'armes** (`auras.js`, table `AURAS`) : aucune au rang E, une lueur aux rangs D et C, des flammes à partir du rang A, noires à bord vif dès le rang S. Chaque arme a la sienne (neige, foudre, âmes, braises). Halo et flamme peints une fois par arme, puis posés. « Moins d'effets » ne garde que la lueur.
- **Arme éveillée** (`ETOILES_EVEIL`, 8 étoiles) : aura bien plus forte et un œil qui cligne sur la lame. Visuel seulement.
- **Marques d'armes** (`marques.js`, table `TYPES`) : chaque arme laisse sa trace sur l'ennemi pendant une seconde (entaille, brûlure, givre, foudre, griffes, toile, plaie d'âme, sceau du démon).
- **Voie sombre** : aura du roi noire et rouge (`AURA_ROI`, `auraTenue`), couronnes des ombres en fer noir, trône et gardes du style Royal en pierre noire (`outils/palais`, `DEMON`), lame d'os pour le Rival (`arme-rival`).
- **Corruption** (`CORROMPU`, `sceauSol`, `medaille` dans `formes.js`) : le corps garde la couleur de son niveau. Un sceau d'or tourne sous ses pattes, avec des étincelles, et une médaille au même sceau marque ses portraits. L'or est réservé à la corruption chez les ombres. Le sceau se grave en traits de feu (`graveSceau`, `TUNING.grave`) à la naissance ou à la corruption, sous l'ombre elle-même si elle est dans l'équipe : la durée des scènes ne change pas.
- **Voie sombre, suite** : flammes violettes du Général, style Royal du palais en fer noir et braises, ailes du roi quand la Technique est prête (`anim.ailes`).
- **Arme plantée** (`TUNING.plante`, 6 s sans toucher) : sur l'accueil et l'écran du héros, il plante son arme, le sol se fend et les flammes grandissent. En combat il continue de se battre.
- **Tenue et bonus séparés** (`S.tenue`, `S.bonus`, `S.choix`, `TUNING.tenues` dans `logique.js`) : on porte l'une, on garde le bonus d'une autre. Un bonus grandit avec chaque tenue trouvée après la sienne (or : de +10 % à +80 %). Le Roi reste le meilleur au total, chaque autre le bat dans son domaine. Une tenue neuve ne change ni un choix fait exprès, ni un bonus plus fort.
- **Siège** (`xE` dans `bataille.js`) : le chef et sa horde s'avancent pour tenir dans l'écran.
- **Donjon** (`descente.js`) : pendant le combat, le chemin des dix salles et l'effet total des pouvoirs, mesuré par les vraies formules.
- **Guilde** (`hall.js`, `hall-decor.js`) : une salle de banquet. Chaise éclairée : place libre. Chaise sous un drap : place à débloquer. Toucher la porte où l'on frappe montre qui attend.

## Les sons (v1.4, 30/12/2026)
- Bryan trouvait les bips horribles. Le jeu n'utilise plus `sfx` ni `tone` : 96 sons propres au jeu (145 avec les variantes), tous en ré mineur.
- `sons.js` : `son(nom, { vol, hauteur, delai })`, réglages dans `REGLAGE`. Jamais deux fois la même variante de suite. Les petits sons baissent sous les gros. Les sons fréquents baissent en vitesse ×3.
- Outils dans `outils/sons/` : `recettes.mjs` (un son = une recette), `fabriquer.mjs` (refait la banque, `tout` pour tout refaire), `partie.mjs` (mesure de vraies scènes, avant et après), `page.mjs` (page d'écoute `.snaps/sons-ombres/ecoute.html`).
- Format Ogg Opus : muet sur iPhone et iPad avant iOS 18.4. Sans effet sur la tablette Android.
- Cris du loup, du démon et du dragon, bond de Vieux Croc et souffle : refusés deux fois par Bryan (T-rex accéléré ou ralenti, puis voix calculées). Faits maintenant avec de vrais loups, lions, tigres et flammes, peu transformés. À retenir : pour une bête, partir d'un vrai enregistrement.
- Pour refaire la banque de zéro : `telecharger.mjs`, `decode.mjs`, puis `fabriquer.mjs tout`.
- Écoute validée par Bryan (30/12/2026). À faire : essai sur la tablette. Pas de musique ni d'ambiance pour l'instant.

## Rencontres automatiques, La cour jusqu'à 5, Traque jusqu'à 7 (v1.5 et v1.6, 30/12/2026)
- Demandé par Bryan. `S.reglages.rencontres` = `{ marchand, rouge, coffre, rival }`, réponses permises dans `REPONSES` (logique.js). Rien de réglé : le jeu demande, comme avant. Écran : Automatique, onglet « Rencontres » (`RENCONTRES`, reglages.js), aussi ouvert par le bouton « Auto » de chaque rencontre.
- `M.autoRencontre()` donne la réponse, jouée après `TUNING.autoAme` s, le temps de voir ce que c'est. `aRepondre()` : il faut montrer les boutons.
- Marchand : un seul objet choisi (étoile, âme ou essence). Il dépense l'or mis de côté, jamais la réserve. Pas assez d'or : il passe.
- Portail rouge, « Si je suis prêt » (`M.pretRouge`) : temps pour abattre le chef contre temps qu'on tient, marge `TUNING.surprise.marge`. Simulation, 6 graines, 5 h : 149 entrées conseillées, 0 perdue ; 68 déconseillées, dont 27 auraient été gagnées.
- Coffre : celui abandonné dans un portail (Mimique comprise). Le coffre des quêtes s'ouvre toujours à la main.
- Rival (v1.6) : se battre ou l'ignorer. Perdre ne coûte rien.
- Talent La cour : 5 rangs (4, 7, 10, 13, 16 éclats), donc 6 places dès le niveau 1. Le vœu du trio garde sa limite de 3.
- Talent Traque : 7 rangs (le dernier coûte 9 éclats), 1 seul monstre avant le boss. Les rencontres arrivent alors avant ce monstre.
- Tests d'écran : `&montre=rencontres&rencontres=marchand:etoile,rouge:pret,coffre:ouvre,rival:bat`, `&evt=marchand` (rouge, coffre, rival).

### Plan conseillé (v1.8, 30/12/2026)

- Demande de Bryan : que « Plan conseillé » soit le meilleur plan possible.
- `CONSEIL` (`plan.js`) couvre tous les talents limités, puis `SANS_FIN` ajoute les cinq talents sans limite par paliers (10, 30, 50…) : le bouton a toujours une suite à proposer.
- Ordre cherché en simulant des parties entières (Éveil après 1 min sans nouveau portail, plusieurs graines). Depuis zéro, 5 h : portail 160 environ contre 105 avec l'ancien conseil. Depuis une partie au portail 140, 7 h : 240 contre 184.
- Mémoire tôt (XP des ombres) compte beaucoup. Les bons ordres se valent à quelques portails près ; La cour 5 en tout premier est mauvais.
- Tout le conseil tient dans la liste (90 lignes, 9 par page, flèches en bas) : plus besoin d'y revenir. Demande de Bryan.

### Quand s'éveiller (v1.8, 30/12/2026)

- Demande de Bryan : dire combien d'éclats il reste avant le meilleur Éveil, à la place du prix du plan.
- Règle : à la première défaite au portail le plus haut (secours : 90 s sans nouveau portail). Simulée contre d'autres (délais, 2 ou 3 défaites, rendement par minute) : la meilleure depuis zéro (note 119 contre 112 pour l'ancien conseil) et depuis le portail 140 (199 contre 194).
- « Encore environ N éclats » est une estimation : on tombe d'habitude au record des vies d'avant, ou jusqu'à 5 portails plus loin. Repère : record + 2 (`loin`).

### Paliers géants : niveaux 100, 200, 300… (v1.9, 31/12/2026)

- Demandes de Bryan : que ces paliers soient « ultra marquants niveau boost », et que le bonus monte aussi « pour casser des murs ». `T.palier.cent` : dégâts ×10 et bonus ×5, à la place de ×1,5 et ×1,1. Les 5 niveaux offerts restent.
- Calculé d'après le niveau : une ombre déjà passée en profite tout de suite, sans import.
- Rien n'est perdu au plafond : la critique au-delà de 100 % (`critBrut`) s'ajoute aux dégâts des critiques, la vitesse au-delà de 20 coups/s (`cadenceMax`, `elan`) multiplie les dégâts du héros. Avant, le bonus de la Reine ne servait plus à rien une fois à 100 %.
- Scène dorée en plein écran (`recits.evolution`, `cent`), plus rapide les fois suivantes ; simple annonce en siège, duel, donjon ou Tour. Voir : `?montre=evolution&id=croc&cent=200`.
- Simulé, 2 graines, équipe « Meilleure » chaque minute. Départ au portail 140, 5 h : 249 avec les anciens paliers, 301 avec bonus ×1,5, 308 avec ×2, 325 à 329 avec ×3, 350 à 354 avec ×5. Depuis zéro, 6 h : 200 à 203, 225 à 230, 230 à 235, 239 à 240, 245 à 250. Pas d'emballement.
- L'Éveil à la première défaite reste le meilleur (350 à 354 contre 335 à 339 avec deux défaites ; à égalité depuis zéro). L'ordre du plan conseillé n'a pas été recherché de nouveau.

### Casser le mur (v2.0, 31/12/2026)

- Retour de Bryan : « je ne peux plus acheter que 3-4 trucs quand j'éveille ». Accord pour A, B, C et D ; la E (armes, tenues et ombres débloquées trop vite) reste à discuter.
- **A, talents sans limite** : effet ×2 tous les 10 rangs (`PALIER_SF`, `multSF`), prix `2 + 0,35·r^1,4` au lieu de `5 + 2·r^1,3`. Le plan achète le moins cher des talents sans limite qui se suivent avec le même but (`groupe`). Étapes du conseil : 10, 50, 100, 200… jusqu'à 3200.
- **B, sceaux** (`T.sceaux`, `S.sceaux`) : un par Éveil fait à 75 % du record au moins (sinon on les enchaînerait au portail 20). Tous les 5 : attaque, vie et or ×2. Surprises à 10, 20 et 30 sceaux : Faveurs, constellations puis Vœux doublés (`SURPRISES_SCEAU`).
- **C, éclats de record** (`T.eclatsRecord`) : 10 % d'un Éveil à chaque portail record, tout de suite, sans compter les couronnes : avec elles, une seule vie s'emballait (portail 1360).
- **D, Couronnement** (`T.couronne`, `A.couronne`) : record 300, puis 450, 600… Attaque, vie et or ×1000, éclats +100 % par couronne (ils s'ajoutent). On donne la moitié des rangs sans limite et des éclats non placés. L'idée de départ (rendre tous les talents contre éclats ×2) laissait 20 vies sur 36 sans record ; ×3 s'emballait.
- Ancienne partie (`S.regles` absent) : un sceau par Éveil déjà fait, différence de prix rendue en éclats, fin du plan réécrite (`plan.migre`), une scène qui explique.
- **Toujours régler depuis zéro** (demande de Bryan), jamais sur sa partie. Le prix d'abord choisi laissait un creux à 6 achats entre 2 h et 4 h : prix plus doux au début, plus raide ensuite, et 8 éclats de plus par Éveil (`T.eveil.plus`) pour les tout premiers.
- Simulé depuis zéro (joueur parfait, 8 h, 4 graines) : portail 684 à 760, contre 295 à 302 avant. Couronnes vers 2 h 30, 4 h, 6 h et 8 h. Achats par Éveil : 2 à 12 pour les cinq premiers, 8 au moins ensuite, puis 18 à 28, 27 à 43, 37 à 54 après chaque couronne. Après un Couronnement, il faut 2 à 4 Éveils pour retrouver le record.
- Scènes : `recits.gloire`. Tests : `?sceaux=15&montre=gloire`, `?portail=305&montre=couronne` (ou `confirme`), `&sf=9`, `&couronnes=1`.

## Ombres mythiques (en cours, pas encore dans le jeu)

- Plan accepté par Bryan : 6 mythiques aux portails 200, 300, 400, 500, 600 et 700. Chacune a son combat ; la victoire la donne, sans tirage. Elle arrive au niveau de la meilleure ombre, frappe bien plus fort, a un pouvoir unique ; les 6 ensemble donnent un gros bonus. Trois expéditions de plus occupent les autres ombres (la faille, la forge perdue, le temple).
- Exigence de Bryan : « vraiment waouh », en puissance et en visuel.
- Les six dieux choisis par Bryan : Air (200, le Séraphin, frappe très vite), Terre (300, la Sylve, protège l’équipe), Eau (400, le Roi des abysses, sa vague touche tous les ennemis), Feu (500, le Brasier, brûle), Mort (600, la Faucheuse, achève les affaiblis), Vie (700, l’Aurore, renforce l’équipe). Images finales : `air-1`, `terre-1`, `eau-2`, `feu-1`, `mort-1`, `vie-1` (Bryan a repris les trois femmes du premier jet).
- Jamais de corps humain sculpté en code : Bryan l’a refusé. Chaque dieu est une illustration (Qwen-Image), textes et images dans `outils/mythes/`.
- Fait : le visuel des six (`ESP.seraphin`, `sylve`, `abysse`, `brasier`, `faucheuse`, `aurore`). `outils/mythes/decoupe-air.mjs` et `decoupe-dieux.mjs` détourent les images et séparent les bras armés, `masques.mjs` peint les zones qui bougent, `pantins-mythes.js` les anime dans la carte graphique (WebGL, une seule toile partagée ; image fixe si WebGL manque). Depuis, de vraies images animées : voir « Vraie animation ». `mythes.js` ajoute l’ambiance, le coup et l’entrée en scène de chacun. Une mythique garde ses couleurs et ne s’efface jamais derrière le héros. Demande de Bryan (31/12) : on doit quand même voir que c’est **notre ombre**. Dans l’équipe, le corps s’assombrit vers le bas, un contour violet (rouge en Élite, mauve clair en Général) le borde et ses pieds se perdent dans la fumée d’ombre ; gardien, il garde ses pleines couleurs. À l’arrivée, l’ombre le prend sous nos yeux. Le Séraphin frappe **à distance** : quatre lames de vent (`attaque: 'vent'`, `vent()` dans `attaques.js`).
- `ESP.seraphin` est hors de `ESPECES` : ni tirage, ni album. Rien ne la donne encore dans une vraie partie.
- Voir : `?test&portail=200&montre=mythe&quoi=sylve` (arrivée), `?test&portail=13&niv=40&mythe=sylve` (combat), ou `node games/roi-des-ombres/outils/mythes/apercu.mjs <dossier> sylve` (images et GIF, `coup` pour l’attaque image par image) ; `planche.mjs <sortie.png>` : les six, ombres et gardiens.
- **Combat** : au dernier combat de son portail, le dieu remplace le gardien s'il n'est pas encore à nous (`M.dieuDuPortail`, `R.ennemi.mythe`). Sa vie dure au moins `T.mythe.duree` secondes. Ni météo de cauchemar, ni jumeau, ni corruption. Pièges dans `PIEGES`. Portail déjà passé : on y revient par l'album.
- **Victoire** : `adopte(id)`, sans tirage, au niveau de la meilleure ombre. Un dieu ne passe jamais derrière une autre ombre (`xpOmbre`).
- **Pouvoirs** (seulement sorti) : `TUNING.mythe`. Séraphin 2,4 coups par seconde ; Sylve dégâts reçus ×0,25 ; Abysse les ennemis arrivent à la moitié de leur vie ; Brasier brûlure de deux fois ses dégâts ; Faucheuse achève sous 25 % ; Aurore ombres ×3 et soin. Les six ensemble : attaque, vie et or ×20 (« Le Panthéon »).
- **Écrans** : page Mythiques de l'album, huit cases par ligne dans l'onglet Ombres dès le portail 150, « Ce qui t'attend » montre toujours le prochain dieu à moins de 100 portails.
- **Lieux lointains** : deuxième page des expéditions, portail 100. Faille (éclats), forge perdue (étoiles de l'arme portée), temple (niveaux des dieux, dès le premier dieu). Images : `outils/lieux`, sculptées comme les autres.
- Simulé depuis zéro, joueur parfait, expéditions d'une heure (`EXPE=1 node outils/joueur.mjs 8 7`, 4 graines) : portails par heure 150, 270, 370, 460, 600, 630, 710, 920. Les dieux arrivent vers 1 h 20, 2 h 35, 3 h 25, 4 h 20, 5 h et 7 h, battus au premier ou au deuxième essai, en 9 à 70 s. Sans dieux ni expéditions (`SANS=1`, 9 h) : environ 755.
- Outils : `outils/mythes/gardien.mjs <dossier> <id> combat,ecrans,pouvoirs` (images), `outils/joueur.mjs` (rythme).
- **Mouvement** (retour de Bryan du 31/12 : « rigides ») : `plie()` dans `pantins-mythes.js` courbe, tasse et tourne tout le corps ; cheveux et tissu suivent en retard ; un geste lent toutes les 7 s au repos.
- **Attaques** : `coups-mythes.js`. Sylve `ronces`, Abysse `serpent` (demande de Bryan : c’est son propre dragon qui attaque, jamais un second ; il quitte son dos dans le film, `serpent()` le prolonge depuis le bord de l’image `sortie`, en fondu et avec les mêmes couleurs pour qu’on ne voie pas de coupure, avec sa tête et sa peau déroulée par `outils/mythes/peau.mjs`, puis il éclate en eau et se reforme derrière le roi), Brasier `sabres`, Faucheuse `faux`, Aurore `lumiere`, Séraphin `vent`.
- **Plusieurs dieux** : `placeDieux` (scene.js), plus petits, sur deux étages, derrière les autres ombres. Ils attaquent chacun leur tour (`majDieu`, action.js) et grandissent à ce moment. Leurs dégâts, eux, tombent toujours au même rythme.
- Outils : `outils/mythes/six.mjs`, `coups.mjs`, `film.mjs`.
- **Vraie animation (les six dieux)** : l’image pliée faisait « carton ». Chaque dieu a deux vidéos (attaque 41 images, repos 33) faites sur le PC de Bryan avec ComfyUI et Wan 2.2 (`C:/DEV/outils/comfyui`, à lancer puis à refermer après chaque série). Étapes : `marges.mjs` pose le dieu sur un fond uni avec de la place autour (`sources/large/`), `tournage.sh <coup|repos> <graine> [dieux]` tourne les vidéos (via `anime.mjs`), `planche-film.mjs <image>` retire le fond et range 25 images (8 de garde, 17 d’attaque) dans `assets/mythes/<image>-film.webp` (2048 × 2048). Dans `DIEUX.<id>.film` : `coup` dit quelle image montrer à quel moment, `bouts` où est la pointe de l’arme (l’effet en part). Un dieu filmé n’a que sa planche en mémoire graphique (environ 21 Mo). Sans WebGL ou dans l’album : l’image fixe. Mesuré avec 6 dieux, processeur ralenti 4 fois : 8 ms par image (12 ms avec 6 ombres ordinaires). Pas encore vu sur une vraie tablette.
- **Cartes des dieux** (`decors-dieux.js`) : chacun a son décor peint (ciel, forêt, abysses, volcan, lune, soleil), sa couleur et son titre (`FACES`), dans sa carte, l’album et « Comparer ». L’élément de jeu (Acier, Toile…) reste à droite. Reflets légers pour ne pas voiler le dieu.
- **Fresque du Panthéon** (`tableaux.pantheon`) : les six dieux en vitrail, à côté de la fresque de l’armée (bouton en bas). Un dieu pas encore battu est une silhouette avec son portail ; le toucher ouvre « Où le trouver ».
- **Sons des dieux** : une attaque par dieu (`dieuVent`, `dieuRonces`…, deux variantes, coup à 0,72 s comme le geste) et une arrivée chacun (`arriveSeraphin`…, éclat calé sur le film à 2,7 s, préparée d’avance). Avant, un dieu gardien poussait le cri du gobelin. Écoute d’une équipe de dieux : `outils/sons/partie.mjs dieux`.
- **Mémoire des dieux** (`compresse.js`) : chaque planche est rangée au format de la carte graphique au chargement, dans un travailleur à part (S3TC sur ordinateur, ETC2 sur tablette). 5,3 Mo par dieu au lieu de 21, soit 32 Mo pour les six au lieu de 128. Sans ce format, l’image normale est gardée.
- **Héros en vraie animation (huit tenues, en ligne en v2.2 le 31/12/2026)** : `heros-film.js`, `films-heros.js` (écrit par l’outil), `outils/heros/film`. `poses.mjs` tire du corps articulé les poses clés (repos, bras levé, armé, frappe), un bâton rose dans la **main droite** ; `tournage.sh` tourne la vidéo d’une pose à la suivante (l’arme ne peut plus changer de main) et la course en boucle ; `suivre.mjs` suit la main ; `planche.mjs <tenue>` efface le fond et le bâton et choisit les images. `roi.js` pose l’arme choisie dans la main, et garde l’arc de lumière d’avant. Le film se prépare en 4 secondes environ, l’ancien dessin sert en attendant. Format téléphone, processeur ralenti 4 fois : même mémoire et même temps par image. Suite (en ligne en v2.3 le 01/01/2027) : tout le héros est filmé. `planche.mjs 4d` : doubles dagues (bâton rose à droite, cyan à gauche) ; `4g` : grands écrans en 1200 px ; `appel` : la main ouverte de « Lève-toi », dans la série simple. Le rival reprend les films du héros, cheveux teints en argent (`argente`). Films du rival et des grands écrans libérés après 8 s sans être vus. Reste dessiné : le trône et le gros plan sur les yeux (`net`). Mesuré à la taille d’un S22 (360 × 780, ×3, processeur ralenti 4 fois) contre la v2.2 : 5 ms par image des deux côtés, 5 à 20 Mo de toiles en plus, à-coup le plus long de « Lève-toi » 98 ms avant, 59 ms après, mémoire stable sur 5 minutes. Jamais mesuré sur un vrai téléphone.
- **Début de partie fluide (01/01/2027, sur la branche, pas en ligne)** : le combat saccadait 4 à 5 s, le temps de fabriquer les images. Trois causes corrigées : `enOmbre` lit la planche sans passer par la carte graphique et recolore avec une table (`boss.js`) ; l’écran titre prépare déjà le héros et l’équipe (`chauffeRoi`, `chauffe`) ; les gestes calculés ne servent plus d’attente quand un film arrive, l’illustration suffit. Au format S22, processeur ralenti 4 fois, après l’appui sur Commencer : 78 images lentes avant, 4 après ; la pire passe de 400 à 216 ms.
- Limite connue : les nombres du jeu s'arrêtent à 1e308. Un joueur parfait est à 1e163 au portail 781 ; le mur viendrait vers le portail 1 400.
- Pas encore vérifié : fluidité sur un vrai téléphone.
- **Retour à « Reprendre » en pleine partie (iPhone, 2 janvier 2027)** : le code ne renvoie jamais seul à l’écran titre, c’est donc la page qui se recharge. Cause la plus probable : la mémoire, car `boss.js` gardait les images de chaque monstre croisé. Après les 19 monstres filmés : 910 Mo de toiles avant, environ 300 après (112 quand il ne reste que l’équipe). Une série d’images pas vue depuis 30 s est rendue, et la planche se ferme dès que tout est découpé. Filet (`reprise.js`) : si la page est coupée en plein jeu, on reprend sans l’écran titre ; deux coupures en moins d’une minute : écran titre. Le son revient au premier toucher. À confirmer sur l’iPhone.
