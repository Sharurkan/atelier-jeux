# Créer un jeu de A à Z

Chaque étape marche de deux façons :
- **Claude Code** : taper la commande (`/nouveau-jeu …`).
- **Projet ou autre interface sans commandes** : le dire en français (« crée un jeu où… »). `CLAUDE.md` indique à Claude quel process suivre.

À tout moment : **`/suite <jeu>`** (ou « on en est où ? ») fait le point et lance l'étape suivante. L'avancement est coché dans `games/<jeu>/DESIGN.md`, donc on peut reprendre dans une autre session.

## 0. Préparer (avant de lancer Claude)

| À préparer | Pourquoi |
|---|---|
| **Pour qui** : âge, nombre de joueurs, tablette ou PC | règle la difficulté, les contrôles et la taille des boutons |
| **L'envie en une phrase** : « une course de karts avec des dinos » | c'est le point de départ de la fiche |
| **Ce qui rend le jeu spécial** : les pilotes de la famille, un thème adoré | c'est ce qui en fait *ton* jeu |
| **Des images ou dessins** (facultatif) : dessins des enfants, photos | Claude peut s'en servir pour le style ou les personnages |
| **Ce qu'on ne veut pas** : trop dur, violent, du texte à lire | c'est ce qui va dans « hors périmètre » |

Pas d'idée ? → **`/idees <thème>`** : 6 propositions, tu choisis.

## 1. Créer le jeu : `/nouveau-jeu <idée>`

Claude enchaîne seul :
1. **La fiche** (`DESIGN.md`) : pitch, boucle de 30 s, contrôles, règles, 2D ou 3D selon l'idée. Il pose au plus une question.
2. **La boucle de jeu** avec des formes simples, vérifiée par captures.
3. **La planche de 3 styles** : **c'est toi qui choisis**.
4. **Juice et sons**, habillage (titre, fin, record), vérification mobile, vignette.

Ce qui sort : un jeu jouable sur http://localhost:5173/games/<jeu>/ (`npm run dev`).

## 2. Jouer et ajuster

Joue toi-même 5 minutes, puis selon ce que tu ressens :

| Ressenti | Commande |
|---|---|
| « C'est plat, mou » | `/juice <jeu>` |
| « Je n'aime pas le look » | `/style <jeu> [envie]` |
| « Ça bugue », « c'est bizarre » | `/verifier <jeu>` |
| « Ça rame », « c'est long à charger » | `/perf <jeu>` puis `npm run poids` |
| « Il faudrait un vrai dino, un vrai camion… » | `/modele-3d <jeu> <besoin>` (facultatif : en code d'abord, modèle externe si nécessaire) |
| Une modif précise | la décrire simplement : « le saut est trop court » |

Conseil : **une demande à la fois**, puis tester. Plus le retour est concret (« au virage du pont, je tombe toujours »), meilleur est le résultat.

## 3. Tester en famille : `/retours <jeu> <ce qu'ils ont dit>`

1. Fais jouer sur la tablette **sans rien expliquer**, et regarde.
2. Note ce qui coince : où ils hésitent, ce qu'ils ratent, ce qui les fait rire, ce qu'ils redemandent.
3. Donne tout en vrac à `/retours`. Claude trie (bug / réglage / idée), corrige et garde une trace dans `DESIGN.md`.
4. Recommence jusqu'à ce que ça plaise.

## 4. Publier : `/publier <jeu>`

Contrôles finaux (erreurs, mobile, poids, perf, crédits, vignette), build, puis pull request vers `main`. Une fois fusionné, le jeu est en ligne sur GitHub Pages. Sur la tablette : Chrome → ⋮ → **Ajouter à l'écran d'accueil**.

## 5. Faire vivre le jeu

- Nouvelles idées → `/suite <jeu>` puis les décrire. Claude les note en v2 dans `DESIGN.md`.
- Un jeu par dossier : ce qui sert à tous (contrôles, effets) va dans `kit/`, et Claude le signale.

## Résumé

```
préparer → /idees (facultatif) → /nouveau-jeu → jouer
   → /juice /style /verifier /perf /modele-3d (au besoin)
   → test en famille → /retours (en boucle)
   → /publier → tablette
/suite à tout moment pour reprendre
```
