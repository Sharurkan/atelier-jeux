---
description: Transforme les retours d'un test en famille en corrections et améliorations
argument-hint: <slug> <ce qu'ont dit / fait les testeurs>
---

Jeu et retours : $ARGUMENTS

1. Lis `games/<slug>/DESIGN.md` et la section « Retours de test ».
2. Reformule chaque retour en problème concret (« trop dur au virage 2 » → l'IA va trop vite ou le virage est trop serré). Les enfants disent rarement *pourquoi* : déduis-le, et vérifie avec `npm run snap` si possible.
3. Classe en tableau : **à corriger** (bug, injuste, illisible), **à régler** (valeur de `TUNING`), **idée** (nouvelle fonction → hors périmètre ou v2). Pose UNE question si un retour est ambigu.
4. Note les retours et décisions dans « Retours de test » de `DESIGN.md` (date, testeur, retour, décision).
5. Applique d'abord les « à corriger » et « à régler », puis vérifie (process de `.claude/commands/verifier.md`).
6. Résume : changé / pas changé et pourquoi / à re-tester avec la famille. Coche « Test en famille » s'il ne reste rien de bloquant.
