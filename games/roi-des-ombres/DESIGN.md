# Le Roi des ombres

> Fiche de jeu, à tenir à jour.

## Pitch
Un chasseur sans grade se bat tout seul, devient roi, et transforme les gardiens vaincus en ombres qui combattent pour lui.

## Boucle de 30 secondes
Le héros enchaîne 8 monstres puis un gardien. On dépense l'or en stats, on équipe l'arme trouvée, on choisit quoi faire de l'âme du gardien (en faire une ombre, la nourrir, ou l'absorber), et on passe au portail suivant.

## Contrôles
- Clavier : flèches pour choisir, Espace pour valider, X pour la technique.
- Tactile : boutons du bas, taper le combat pour frapper, tenir « Améliorer » pour enchaîner.

## Règles
- Progression : portails sans fin, 6 mondes de 5 portails, puis cauchemar.
- Défaite : repli sans perte, on se renforce et on défie le boss à nouveau.
- Difficulté : vie et attaque des monstres multipliées à chaque portail.
- Ombres : XP seulement quand elles sont sorties, Élite au niveau 10, Général au 25. 1 à 6 places selon le niveau du héros. Pas de vie : seul le héros est attaqué.
- Raretés (classement seulement) : 6 rares, 6 épiques, 6 légendaires (les gardiens).
- Éveil : dès le portail 20, recommencer au portail 1 contre des éclats (3 au portail 20, 9 au 30, 17 au 40). Restent les ombres, les tenues et les 12 talents (3 voies dans `donnees.js`).
- Pièges : chaque gardien a le sien (`PIEGES`) : loups à chasser, cocon, armure de glace à briser avec la Technique, duel sans ombres, explosion à arrêter, ombre volée. Sans rien toucher, on peut quand même gagner.
- Affinités : un élément par monde, chaque monde en craint un autre (dégâts des ombres ×1,4). Seulement un bonus, jamais un malus : on ne change d'équipe que tous les 5 portails, si on veut.
- Duos : 8 paires d'ombres avec un bonus (`DUOS`). 4 équipes enregistrées, rappelées d'un toucher.
- Portails surprises dès le portail 4, environ un portail sur trois : portail rouge, coffre ou Mimique, marchand, rival. Sans réponse en 20 s, le jeu continue seul. Perdre ne coûte rien.
- Expéditions : 3 lieux, 1, 4 ou 8 h, avec les ombres au repos (`LIEUX`), même jeu fermé.
- La Tour : dès le portail 8, 100 étages, un combat et une règle par étage (`REGLES_TOUR`), 45 s. Un gardien tous les 10 étages donne une relique permanente (`RELIQUES`). Perdre ne coûte rien, l'Éveil la garde.
- Cauchemars : après le portail 30, une malédiction par tour de 30 portails (`MALEDICTIONS`). Leurs boss sont parfois corrompus : l'ombre levée ou corrompue fait ×1,5 dégâts, pour toujours.
- Absence : or et XP des ombres, 8 h au plus.

## Direction artistique
- Style en 3 mots : anime, sombre, lumineux.
- Look retenu : nocturne.
- Référence : l'illustration du roi (noir et or, yeux rouges, épée de lave).

## Tests
- `?test&portail=30&onglet=2&equipe=croc:27,loup:12&montre=choix|boss|tenue|stats|absence|eveil|confirme|reveil|equipes|expe&evt=rouge|coffre|marchand|rival&piege=1&tour=12&monte=1&corrompues=croc&eclats=9&talents=lame:4,serment:2&talent=cour`
- `?or=infini` (serveur de dev seulement) : or sans limite, sur une copie de la partie.
- `node games/roi-des-ombres/outils/equilibre.mjs 3` : simulation du rythme ; `6 25,30,35` ajoute des Éveils à ces portails.

## Assets externes
Illustrations générées par IA (Qwen-Image, Apache 2.0), voir `assets/CREDITS.txt`. Tenues 0 à 6 dérivées du roi par `outils/tenues.mjs`, provisoires.

## Reste à faire
- Vraies illustrations : tenues, 5 gardiens, petits monstres, décors.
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
- [x] 10. Publié (`/publier`), galerie Pipoute, première version de test

## Retours de test
| Date | Testeur | Retour | Décision |
|---|---|---|---|
