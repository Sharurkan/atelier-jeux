# Les petits jeux des loulous

Les petits jeux de « Décrocher la lune », sans l'arbre ni les lueurs, pour Viggo et Harry.

- Menu : 5 onglets, une vignette par jeu (vraie image du jeu), bouton « Surprise ! » (un jeu jamais fait d'abord).
- Avant chaque jeu : « Qui joue ? », Viggo ou Harry. Le choix est le héros : il joue à la place de Pipoute, sa tête est en haut à gauche, les bravos disent son nom. Dans tous les jeux, le loulou choisi et Pipoute échangent leur place, leurs répliques et leur voix : il cherche, elle se cache avec l'autre. Exception, `ACTEUR` (polochons, spectacle, Spitolet) : le choisi fait l'action lui-même. Règle : le loulou choisi est celui qui agit, on le voit, et il est dans les câlins de fin.
- Une étoile par jeu réussi. Pas de chrono, pas de défaite.
- Contrôles : le doigt ou la souris ; flèches pour changer de page.
- Sauvegarde à part (`vus`, `faits`) : rien n'est partagé avec la partie de Pipoute.

## Fichiers
- Les jeux vivent dans `games/pipoute/` et sont importés : une correction là-bas vaut ici. `e.loulous` enlève le gros câlin ; `HEROS` (personnages.js) remplace Pipoute et les phrases dites à Maman (`MOTS` dans `liste.js`).
- `liste.js` : les onglets, les phrases de fin, et `HORS`, les jeux retirés. Un nouveau petit jeu de Pipoute doit être rangé dans un onglet ou dans `HORS` (`oublies()` le vérifie).
- `main.js` : menu, vignettes, déroulé d'un jeu. Tests : `?test&jeu=bulles`, `?test&onglet=2&page=1`.

## Retours
| Date | Qui | Demande | Fait |
|---|---|---|---|
| 2026-12-17 | Bryan | Sortir les mini-jeux dans un jeu à part pour les loulous, sauf quelques-uns | Jeu créé |
| 2026-12-17 | Bryan | Retirer les aventures, Respirer avec Pipou, Boutique de Couac, Procès, Cabane sous la pluie, Fenêtre allumée | `HORS` |
| 2026-12-17 | Bryan | Retirer aussi musée, météo, queue, jardin des loulous, brosser, harpe, machine à bulles, jardin de sable | 51 jeux |
| 2026-12-17 | Bryan | On choisit Harry ou Viggo, le héros n'est plus Maman, mais Pipoute reste | `HEROS`, `FAMILLE`, `MOTS` |
| 2026-12-17 | Bryan | « Si tu choisis Viggo tu dois chercher Viggo quand même » : le choisi joue, les autres se cachent | Échange dans tous les jeux (`HEROS.qui`, `TAILLES`) ; version 1.1 |
| 2026-12-17 | Bryan | Polochons : le choisi doit lancer et être dans le lit, en mode câlin | Il lance, tout le monde au lit ; magicien au spectacle, tireur au Spitolet ; `COINS` ; version 1.2 |

## Avancement
- [x] Boucle, menu, sauvegarde, tactile
- [x] Liste des jeux (51)
- [x] Choix du héros
- [ ] Testé par les loulous
