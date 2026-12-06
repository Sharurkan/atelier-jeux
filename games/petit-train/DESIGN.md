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
- Score : pièces (2 par passager qui descend, +5 si arrêt PILE à moins de 1 m du panneau, moitié si on a dû reculer).
- Record : plus longue série d'arrêts PILE d'affilée (`store` : `bestPile`), affiché au titre et en pause.
- Défaite : aucune, pas d'écran de fin : la progression est sauvegardée, on reprend au titre. Arrêt trop loin : on recule. Gare dépassée de beaucoup : les passagers attendront, pas de pièces.
- Difficulté qui monte : gares plus espacées, plus de passagers sur le quai. (Plus tard : limites de vitesse dans les virages.)
- Places : 4 par wagon (1 wagon au départ). Sauvegarde (`store`) : pièces, wagons, moteur, gares servies.

## Direction artistique
- Style en 3 mots : rétro, chaleureux, contrasté
- Look retenu (LOOKS dans main.js) : `vapeur`, choisi par Bryan sur la planche le 2026-12-06 (contre « bois pastel » et « neige moderne »)
- Palette : bg #2a1a12 · fg #fff1d6 · primary/danger #c1272d · secondary #e8b04a · accent #f6e27a · muted #6b4a32 ; ciel doré #f2b45a, loco noire #1c1716 à filets rouges

## Moments de juice
| Moment | Effet |
|---|---|
| Démarrage | bouffées de vapeur à la cheminée, plus fortes en accélérant |
| Passager qui descend | pièce qui vole vers le compteur, son de pièce |
| Arrêt parfait | « PILE ! » en gros, étincelles, petit jingle |
| Freinage fort | petit shake de la cabine |
| Klaxon | tchou-tchou, grosse bouffée de vapeur |
| En roulant | « tchff » de vapeur au rythme de la vitesse, ta-tam des rails, cabine qui se balance |
| Gare en vue (60 m) | cloche ding-ding, conseil pour les 2 premières gares |
| Arrivée en gare | ding-dong (ou jingle + flash doré si PILE, série « N d'affilée ») |
| Freinage | crissement, étincelles aux roues |
| Départ | sifflet + bouffée de vapeur |
| Garage | flash doré, carte qui rebondit, jingle |

## Hors périmètre (v1)
- Aiguillages, plusieurs lignes, horaires, virages.

## Tests
- `?garage=40` : la 1re gare a un garage et on part avec 40 pièces.
- Arrêt en gare 1 : `--actions "right*522,left*150,wait*400"`.
- Arrêt PILE en gare 1 : `--actions "right*519,left*170"` (écart 0,56 m).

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
- [x] 7. Assets externes crédités et optimisés (`npm run poids`)
- [x] 8. Vignette + description (`game.json`)
- [ ] 9. Test en famille (`/retours`)
- [ ] 10. Publié (`/publier`)

## Retours de test
| Date | Testeur | Retour | Décision |
|---|---|---|---|
