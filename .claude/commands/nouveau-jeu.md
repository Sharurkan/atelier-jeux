---
description: Crée un nouveau petit jeu à partir d'une idée
argument-hint: <idée du jeu>
---

Idée de jeu : $ARGUMENTS

Suis ces étapes dans l'ordre. Lis d'abord `CLAUDE.md` si ce n'est pas fait.

## 1. Fiche de jeu
Transforme l'idée en fiche courte (elle ira dans `games/<slug>/DESIGN.md` à l'étape 2) :
- Pitch en une phrase
- Boucle de 30 secondes : ce que le joueur fait, encore et encore
- Contrôles clavier ET tactile
- Score, défaite, difficulté qui monte
- 2D ou 3D, avec la raison en une phrase. Pas de choix par défaut, c'est l'idée qui décide :
  - **3D** si la profondeur, la caméra ou le volume font partie du plaisir : conduire, piloter, explorer un lieu, viser, empiler, faire rouler.
  - **2D** si tout se joue sur un plan : puzzle, cartes, dessin, plateforme de côté, histoire à toucher.
  - Si les deux conviennent : la version la plus simple à contrôler au doigt sur tablette.
  - Si l'utilisateur a précisé 2D ou 3D, c'est lui qui décide.
- Format d'écran (paysage 960x540, portrait 540x960...)
- 3 à 5 moments de juice
- Hors périmètre de la v1

Si l'idée est vraiment floue sur un point qui change tout le jeu, pose UNE question (AskUserQuestion, 2-4 options). Sinon, décide toi-même et avance. Résume la fiche en 5 lignes à l'utilisateur.

## 2. Créer le jeu
`npm run new -- <slug> <2d|3d> "<Titre>"`, puis remplis `DESIGN.md`.
Le gabarit contient un jeu démo : remplace sa logique, garde la structure (TUNING, LOOKS, game.mode, startGame, state()).

## 3. Boucle de jeu
Le cœur fun seulement, avec des formes simples. Pas encore de déco poussée.
En 3D, tout est construit en code (formes three.js assemblées). Pas de modèle externe à cette étape.
Expose dans `state()` tout ce qui permet de vérifier que ça marche (score, positions, vies...).

## 4. Vérifier
`npm run snap -- <slug> --actions "..." --shots 3` avec des actions qui jouent vraiment.
Ouvre chaque PNG (Read) et lis l'état. Corrige jusqu'à : zéro erreur, rendu lisible, l'état évolue comme prévu.

## 5. Choix du style (avec l'utilisateur)
- Définis 3 looks vraiment différents dans `LOOKS` (palette + forme/style), selon `docs/direction-artistique.md`.
- `npm run snap -- <slug> --variants "a,b,c" --frames 90` puis regarde `planche.png`.
- Montre la planche à l'utilisateur (SendUserFile si dispo, sinon donne le chemin complet).
- Demande-lui de choisir (AskUserQuestion, une option par look, description en quelques mots).
- Mets le look choisi en premier dans `LOOKS` et supprime les autres.

## 6. Juice + son
Selon la fiche et `docs/game-feel.md`. Chaque action du joueur = son + effet visuel.

## 7. Habillage
Écran titre, fin de partie, record, consignes. Finitions visuelles du look choisi.
En 3D, affine d'abord les objets en code. Modèle externe seulement si un objet important reste raté ou peu reconnaissable sur les captures : suis alors la partie B de `.claude/commands/modele-3d.md`. Un jeu sans aucun modèle externe est un jeu complet.

## 8. Mobile
`npm run snap -- <slug> --mobile` (+ `--title`). Vérifie la lisibilité et les contrôles tactiles.

## 9. Vignette
`npm run snap -- <slug> --cover --frames 200 --actions "..."` : une capture en pleine action pour la galerie.
Remplis `description` dans `game.json` (une phrase).

## 10. Résumé
Coche dans la section « Avancement » de `DESIGN.md` les étapes faites (1 à 8 si tout est passé).
- Lien : http://localhost:5173/games/<slug>/ (lancer `npm run dev` s'il ne tourne pas)
- Contrôles
- Ce qui est fait, ce qui n'a pas pu être vérifié
- 3 idées pour la suite
- Proposer un commit
- Prochaine étape : le faire tester en famille, puis `/retours` avec ce qu'ils ont dit
