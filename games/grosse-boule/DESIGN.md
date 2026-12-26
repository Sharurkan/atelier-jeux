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
| # | Monde | Style | Obstacles |
|---|---|---|---|
| 26/12/2026 | Bryan | « Vraiment pas mal » : plus rapide, décors plus fournis, plus d'obstacles, routes très fines, poutres | fait |
| 26/12/2026 | Bryan | Décors plus réalistes, jouer avec la lumière, puis pareil pour camions, baleines, etc. | fait |
| 1 | Le jardin | naturel | haies, coccinelles, champignons à rebond, quilles, troncs, plots |
| 2 | La plage | naturel | crabes, vagues, châteaux de sable, tremplins, passerelle, route fine en virage |
| 3 | Le chantier | naturel | marteaux, barre tournante, pilons, poutres en zigzag, nacelle mobile, engins |
| 4 | La banquise | naturel | sol glissant, pingouins, boules de neige, pont de glace, plots |
| 5 | L'espace | néon | faible gravité, plateformes mobiles, météores, poutres, pilons, grand saut |
| 6 | Les tuyaux | jouet | briques, tuyaux, boulets, boules à piquants, îles, pilons, poutres de brique |

Le niveau 6 est un clin d'œil aux jeux de plateforme : formes à nous, aucun personnage, logo ni musique existants.

## Fichiers
`main.js` (physique, règles, écrans), `niveaux.js` (parcours), `piste.js` (courbe et maillage), `objets.js` (formes), `monde.js` (assemblage), `looks.js` (palettes et styles), `lumiere.js` (soleil, ciel, brume, reflets, ombres), `matieres.js` (bois, béton, glace, herbe, eau, matières des objets), `modeles.js` (modèles détaillés), `decor.js` (décor autour), `pilote.js` (pilote automatique : démo du menu et tests).
Tests : `--query "niv=3&barrieres=1&pilote=1"`.

## Direction artistique
- Style : un style par niveau (choix de Bryan) : naturel, jouet ou néon. `?look=neon` force le même partout.
- Palette : une par monde dans `looks.js`. Partout : boule bleue ou cyan, danger rouge, bonus jaune.

- Réalisme (demande de Bryan) : la lumière d'abord. Soleil bas, ombres longues, brume dorée vers le soleil, reflets du ciel. Aucune image : tout est calculé.
- Tablette : si l'image tombe sous 48 par seconde, la finesse baisse toute seule, puis les ombres du décor. Seul le décor proche est dessiné.

## Moments de juice
| Moment | Effet |
|---|---|
| Pièce | note qui monte, éclats |
| Choc | arrêt bref, secousse, écrasement, particules |
| Turbo | souffle, champ de vision qui s'ouvre, traînée |
| Champignon, atterrissage | étirement ou écrasement, poussière |
| Strike | ralenti, flash, gerbe, fanfare |

## Hors périmètre (v1)
Musique, choix de la boule, deux joueurs, éditeur de niveaux.

## Assets externes
Aucun.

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
- [ ] 10. Publié (`/publier`)

## Retours de test
| Date | Testeur | Retour | Décision |
|---|---|---|---|
| 26/12/2026 | Bryan | « Vraiment pas mal » : plus rapide, décors plus fournis, plus d'obstacles, routes très fines, poutres | fait |
| 26/12/2026 | Bryan | Décors plus réalistes, jouer avec la lumière, puis pareil pour camions, baleines, etc. | fait |
