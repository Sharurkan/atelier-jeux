# Les tenues du héros

- `node detourer.mjs <0..6>` : refait `assets/tenues/<n>-*.webp`. La console donne `prise`, `poing` (et `second`) à recopier dans `COUPE` de `roi.js` si la pose change.
- `node assis.mjs [n…]` : refait les jambes assises du palais (0 à 7).
- `sources/2.webp` : la seule illustration du personnage. `descriptions.md` : textes donnés à Qwen-Image.
- `tenues.mjs` : posture, teintes et petits détails. La fin du fichier remplace les anciens vêtements dessinés en aplats.
- `pieces.mjs` : pièces peintes découpées dans l'illustration du roi, couleurs par tenue, ombre portée.
- `assembler.mjs` : pose les pièces sur le corps, tenue par tenue.

Règle : jamais de vêtement dessiné en formes plates, il jure avec le roi. Reprendre de vrais pixels peints.
