# Petit Train

> Fiche de jeu. À remplir avant de coder, à tenir à jour ensuite.

## Pitch
Dans la cabine d'un petit train à vapeur, tu conduis sur la ligne, tu t'arrêtes pile aux gares pour faire monter et descendre les passagers, tu gagnes des pièces et tu améliores ton train.

## Vue
3D, vue cabine du conducteur : on voit la chaudière et la voie devant, le tableau de bord en bas (levier, compteur de vitesse, cadran « distance de la gare »).
Voie droite (v1). Les gares apparaissent au loin : quai à droite, panneau STOP, zone d'arrêt peinte entre les rails (bande dorée = pile).

## Boucle de 30 secondes
Accélérer, voir la gare grandir au loin, freiner pour s'arrêter dans la zone (bonus si la cabine est pile au panneau STOP),
les passagers descendent (pièces) puis ceux du quai montent, on repart vers la gare suivante.
Toutes les 3 gares, la gare a un garage : on achète un wagon ou un meilleur moteur.

## Contrôles
- Clavier : → / ↑ ou Espace = avancer, ← / ↓ = freiner (à l'arrêt : reculer doucement), X = klaxon.
- Tactile : gros boutons Freiner (gauche), Tchou et Avancer (droite). Garage : toucher la carte.

## Règles
- Score : pièces (2 par passager qui descend, +5 si arrêt PILE, moitié si on a dû reculer).
- Défaite : aucune. Arrêt trop loin : on recule. Gare dépassée de beaucoup : les passagers attendront, pas de pièces.
- Difficulté qui monte : gares plus espacées, plus de passagers sur le quai. (Plus tard : limites de vitesse dans les virages.)
- Places : 4 par wagon (1 wagon au départ). Sauvegarde (`store`) : pièces, wagons, moteur, gares servies.

## Direction artistique
- Style en 3 mots :
- Look retenu (LOOKS dans main.js) :
- Palette :

## Moments de juice
| Moment | Effet |
|---|---|
| Démarrage | bouffées de vapeur à la cheminée, plus fortes en accélérant |
| Passager qui descend | pièce qui vole vers le compteur, son de pièce |
| Arrêt parfait | « PILE ! » en gros, étincelles, petit jingle |
| Freinage fort | petit shake de la cabine |
| Klaxon | tchou-tchou, grosse bouffée de vapeur |

## Hors périmètre (v1)
- Aiguillages, plusieurs lignes, horaires, virages.

## Tests
- `?garage=40` : la 1re gare a un garage et on part avec 40 pièces.
- Arrêt en gare 1 : `--actions "right*522,left*150,wait*400"`.

## Assets externes
Aucun.

## Avancement
> Coché au fur et à mesure. `/suite` (ou « on en est où ? ») lit cette liste et propose l'étape suivante.

- [x] 1. Fiche remplie (pitch, boucle, contrôles, règles)
- [x] 2. Boucle de jeu jouable (formes simples), vérifiée par captures
- [ ] 3. Style choisi sur la planche
- [ ] 4. Juice + sons
- [ ] 5. Habillage : titre, fin de partie, record, consignes
- [ ] 6. Mobile / tablette vérifié (`--mobile`)
- [ ] 7. Assets externes crédités et optimisés (`npm run poids`)
- [ ] 8. Vignette + description (`game.json`)
- [ ] 9. Test en famille (`/retours`)
- [ ] 10. Publié (`/publier`)

## Retours de test
| Date | Testeur | Retour | Décision |
|---|---|---|---|
