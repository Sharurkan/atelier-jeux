---
description: Dit où en est un jeu et lance l'étape suivante
argument-hint: <slug> (optionnel s'il n'y a qu'un jeu en cours)
---

Jeu : $ARGUMENTS

1. Sans slug : liste les jeux de `games/` avec leur avancement (section « Avancement » de `DESIGN.md`) et demande lequel (AskUserQuestion).
2. Lis `games/<slug>/DESIGN.md` (avancement, retours de test, hors périmètre) et `git log --oneline -10 -- games/<slug>`.
   - Pas de section « Avancement » (ancien jeu) : ajoute-la depuis `templates/3d/DESIGN.md` et coche ce qui est déjà fait, vérifié dans le code et par `npm run snap`.
3. Fais un point en 3 lignes : fait / en cours / prochaine étape.
4. Propose de lancer la prochaine étape (process correspondant dans `docs/flow.md`). Si l'utilisateur dit oui, suis-le.
5. Après l'étape : coche la case dans `DESIGN.md`.
