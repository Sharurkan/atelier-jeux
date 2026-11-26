# Game feel ("juice")

Le juice ne change pas les règles. Il change les sensations.
Un jeu moyen bien "juteux" bat souvent un bon jeu sans retours.

## Règle d'or

Chaque action du joueur = **son + effet visuel**, proportionnel à son importance.

| Moment | Effets conseillés (kit) |
|---|---|
| Bouger | accélération douce (pas de vitesse instantanée), légère inclinaison/squash |
| Sauter | `sfx.jump()`, `juice.punch(p, 'scaleY', 0.3)` étirement, poussière `fx2d.burst` au sol |
| Atterrir | squash, petite poussière |
| Ramasser | `sfx.coin()`, `fx2d.burst` couleur de l'objet, `fx2d.text('+1')`, punch du score |
| Toucher un ennemi | `juice.hitstop(0.05)`, `juice.shake(0.3)`, flash blanc de l'ennemi, `sfx.hit()` |
| Prendre un coup | `juice.flash(danger)`, `juice.shake(0.6)`, `juice.hitstop(0.08)`, `sfx.hit()` |
| Mourir / perdre | grosse explosion de particules, ralenti (`loop.timeScale = 0.3` puis retour), `sfx.lose()` |
| Gagner / record | pluie de particules, texte qui pop (`outBack`), `sfx.powerup()` |
| UI | boutons qui grossissent au survol, apparition en `outBack`, compteur de score qui défile |

## Bonnes pratiques

- **Shake** sur la caméra / le monde, jamais sur le HUD. Petit pour les petits événements.
- **Easing partout** : `outCubic` pour les déplacements, `outBack` pour les apparitions, `outElastic` pour les "punch".
- **Hit stop** très court (40 à 100 ms). Plus long = sensation de lag.
- **Varier le pitch** des sons répétés (déjà fait par `tone`, option `vary`).
- **Anticipation** : un ennemi clignote ou recule avant d'attaquer. Le joueur doit pouvoir lire le danger.
- **Cohérence** : un effet hors sujet n'aide pas. Mieux vaut 5 effets bien réglés que 20 au hasard.
- **Accessibilité** : `juice` réduit déjà shake et flash si `prefers-reduced-motion`.
- Rendre chaque intensité réglable dans `TUNING`.

## Sensations de contrôle

- **Coyote time** : on peut encore sauter ~0,1 s après avoir quitté une plateforme.
- **Jump buffer** : un appui saut ~0,1 s avant l'atterrissage est gardé.
- **Saut variable** : relâcher tôt = saut plus court.
- Hitbox du joueur un peu **plus petite** que son dessin, celle des bonus un peu **plus grande**.
- Les contrôles doivent répondre à la frame près. Pas d'animation qui bloque l'input.
