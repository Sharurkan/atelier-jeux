# Les tenues du héros

- `for n in 0 1 2 3 4 5; do node detourer.mjs $n; done; node membres.mjs` : refait tout, toujours dans cet ordre et en entier (`membres.mjs` ajoute la main droite et déplace l'épée : une seule fois par détourage). La console donne `main`, `poing`, `coude`, `epaule` à recopier dans `COUPE` (`roi.js`) et `OS` (`articule.js`) si la pose change.
- Pièces : `<n>-corps` (au repos), `<n>-tronc` (sans les bras), `<n>-membre` (bras droit), `<n>-loin` (bras gauche), `<n>-epee`, `4-dague`.
- `node assis.mjs [n…]` : refait les jambes assises du palais (0 à 7).
- `node cape.mjs` : bord déchiré de la cape du roi (déjà fait, à relancer seulement si `roi-corps.webp` change).
- `sources/2.webp` : la seule illustration du personnage. `descriptions.md` : textes donnés à Qwen-Image.
- `tenues.mjs` : posture, teintes et petits détails. La fin du fichier remplace les anciens vêtements dessinés en aplats.
- `pieces.mjs` : pièces peintes découpées dans l'illustration du roi, couleurs par tenue, ombre portée.
- `assembler.mjs` : pose les pièces sur le corps, tenue par tenue.

Règle : jamais de vêtement dessiné en formes plates, il jure avec le roi. Reprendre de vrais pixels peints.
