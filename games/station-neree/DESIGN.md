# La Station Nérée

> Fiche de jeu. Demande de Bryan (14 déc. 2026) : un point and click **assez compliqué** (pour quelqu'un qui adore ça), avec de l'argent à gagner et une base à faire évoluer. Très beau, **optimisé téléphone**, pieuvres toutes mignonnes, dessin animé sombre façon vieux mystère.

## Pitch
Tu te réveilles dans une station sous-marine abandonnée. Répare-la, adopte des pieuvres et découvre où est passé l'équipage.

## Boucle de 30 secondes
Plonger, fouiller, résoudre une énigme, rapporter des trouvailles, les réparer, les vendre, améliorer une pièce. Une pièce améliorée ouvre un nouveau lieu.

## Contrôles
- Tactile / souris : toucher. Objet du sac : le toucher, puis toucher l'endroit. Grotte : la lampe suit le doigt.
- Clavier : flèches pour choisir une zone, Espace pour toucher, X pour revenir, Échap pour fermer ou régler, M pour le son.
- Loupe : montre tout ce qui se touche. Indice : 3 niveaux par énigme (0, 10, 25 perles).

## Règles
- Score : perles et pourcentage de restauration. Pas de défaite, pas de chrono.
- Les codes sont tirés au sort à chaque partie. Sauvegarde automatique ; gains hors ligne à 50 %, 2 h au plus.

## La langue des pieuvres (fil rouge)
La **couleur** dit de quoi on parle, le **motif** est un nombre : uni 0, points 1, rayures 2, anneaux 3, vagues 4, étoiles 5. Jamais expliqué directement : le carnet de Maren permet de le déduire.

## Énigmes
| # | Lieu | Énigme | Où est la réponse |
|---|---|---|---|
| 1 | Sas | 4 vannes | Peau d'Iris + carnet de Maren |
| 2 | Épave, pont | 5 signes dans l'ordre | Poème de la statue (logique, solution unique garantie) |
| 3 | Épave, cabine | Coffre à 5 chiffres | Horloge arrêtée + bras comptés sur le portrait |
| 4 | Atelier | Assembler la pince | Manche, ressort, lames (2 objets pièges) |
| 5 | Grotte, entrée | Mélodie du masque | À rejouer à l'envers (pierre gravée) |
| 6 | Grotte, salle | 7 méduses à allumer | Chacune change ses deux voisines |
| 7 | Module 7, couloir | Calcul du Professeur | Déduire 3 opérations : plus, moins, plus grand |
| 8 | Module 7, contrôle | Fréquence radio | Cloche, fresque, équipage, Iris |
| + | Atelier | Réparer un objet | Réseau de tuyaux tiré au sort, sans fin |

## Pièces (3 niveaux)
Atelier (réparer, vendre plus cher), Serre (revenu), Labo (lampe, scaphandre, sonar), Aquarium (places pour les pieuvres), Chambre (bonus de revenu).

## Pieuvres
Iris (guide), Boulon (répare tout seul), Lichen (double la serre), Professeur Encre (indices gratuits).

## Mystère
L'équipage n'a pas disparu : les pieuvres l'ont invité dans leur ville, tout en bas. L'acheteur mystère du tube, c'est lui.

## Direction artistique
- Style en 3 mots : sombre, rond, mystérieux.
- Look retenu : `mystere` (seul look, demandé par Bryan, pas de planche de choix).
- Palette : `LOOKS.mystere` dans `main.js`. Encre épaisse presque noire, décors peints en violet et bleu-vert, personnages en couleurs vives.
- Décors tordus, yeux qui clignent dans le noir, brume, volet rond entre deux écrans.

## Moments de juice
| Moment | Effet |
|---|---|
| Trouvaille ramassée | saute, vole vers le sac, étincelles, son |
| Énigme réussie | arpège, flash vert, pluie de perles |
| Erreur | secousse, flash rouge, son grave, phrase drôle |
| Travaux | marteau, éclats de bois, pièce repeinte |
| Changement d'écran | volet rond et plouf |

## Technique
- Portrait 540 de large, hauteur 960 à 1180 selon l'écran. Aucun fichier image ni son : tout est dessiné et synthétisé.
- Décor fixe peint une fois dans un calque, repeint seulement quand il change.
- Fichiers : `partie.js` (état, économie, énigmes, textes), `dessin.js` (formes, pieuvres, icônes), `base.js` (station), `lieux.js` (6 écrans), `zooms.js` (fenêtres), `main.js` (réglages, actions, interface).
- Tests : `node games/station-neree/outils/partie.mjs 1,2,3` joue la partie entière ; `outils/planche.mjs` met plusieurs écrans côte à côte (`?etape=0..4&vue=...&zoom=...`).

## Hors périmètre (v1)
- Chapitre 2 (la ville des pieuvres, retour de l'équipage), décoration libre, musique.

## Assets externes
Aucun.

## Avancement
> Coché au fur et à mesure. `/suite` (ou « on en est où ? ») lit cette liste et propose l'étape suivante.

- [x] 1. Fiche remplie (pitch, boucle, contrôles, règles)
- [x] 2. Boucle de jeu jouable (formes simples), vérifiée par captures
- [x] 3. Style choisi (demandé directement par Bryan)
- [x] 4. Juice + sons
- [x] 5. Habillage : titre, fin de partie, record, consignes
- [x] 6. Mobile / tablette vérifié (`--mobile`)
- [x] 7. Assets externes crédités et optimisés (aucun)
- [x] 8. Vignette + description (`game.json`)
- [ ] 9. Test en famille (`/retours`)
- [x] 10. Publié (`/publier`) : 14 décembre 2026, demande de Bryan

## Retours de test
| Date | Testeur | Retour | Décision |
|---|---|---|---|
