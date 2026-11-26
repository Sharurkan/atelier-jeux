# Faire un bon jeu avec Claude : bonnes pratiques

Synthèse de recherches (novembre 2026) : blogs de devs, Hacker News, itch.io, forums three.js, guides de "game feel".
Note : Reddit bloque les robots, il n'a pas pu être lu directement.

---

## 1. La règle n°1 : donner des yeux à Claude

C'est le conseil qui revient le plus. Un dev sur Hacker News l'a résumé :
les jeux se sont **nettement améliorés** non pas avec de meilleurs prompts,
mais quand Claude a pu faire des captures d'écran, tester ses niveaux et vérifier ses fichiers.

- Sans retour visuel, Claude "devine" le rendu. Il code puis passe à la suite.
- Solution : Playwright (MCP ou script) ou le navigateur intégré de l'app.
  Claude ouvre `localhost`, fait une capture, critique, corrige.
- Pour les jeux : ajouter un **mode test déterministe**.
  - Un hook `window.__step(n)` qui avance le jeu de n frames.
  - Un `window.__state()` qui renvoie l'état (position joueur, score...).
  - Une graine aléatoire fixe (`?seed=42`) pour rejouer la même partie.
- Récupérer les erreurs console automatiquement (Claude ne les voit pas sinon).
- Godot : les fichiers `.tscn` sont du texte, Claude peut les lire. Il existe des MCP Godot.

## 2. Méthode de travail

- **Boucle de jeu d'abord** : 30 secondes de gameplay fun avec des cubes gris.
  Pas de menus, pas de boutique, pas de niveaux. Le reste vient après.
- **Une demande = un changement**, puis on joue. "Saut 20 % plus haut", pas "améliore le saut".
- **Planifier avant de coder** sur les grosses features (mode plan).
- **Git souvent** : un commit à chaque étape qui marche. C'est ton bouton "annuler".
- **Nouvelle session** à chaque grosse phase. Le contexte long dégrade la qualité.
  Plusieurs devs disent que la compaction du contexte fait baisser la qualité du code.
- **Nommer les fichiers** dans les prompts : "dans `src/player.js`" plutôt que "le code du joueur".
- Au-delà de quelques milliers de lignes, on ne "vibe code" plus : on gère l'architecture.
  Claude a tendance à dupliquer du code et à oublier l'archi d'origine.

## 3. Le fichier CLAUDE.md

Court, relu souvent, mis à jour à chaque erreur répétée par Claude.

À mettre dedans :
- Moteur / lib et version (ex : three.js r17x, pas de framework).
- Architecture : un fichier = un rôle (`input.js`, `physics.js`, `render.js`, `game.js`).
- Une seule boucle `requestAnimationFrame`.
- Constantes réglables en haut d'un fichier (`SPEED`, `GRAVITY`, `SPAWN_RATE`).
- Règles de perf (voir section 5).
- Direction artistique (voir section 4).
- "À NE PAS faire" : ex. pas de `new THREE.Mesh` dans la boucle, pas de lib sans demander.
- Comment lancer et tester le jeu.

## 4. Graphisme

### Claude ne dessine pas, mais il code très bien la 3D
- Three.js est le choix le plus cité : Claude le connaît par cœur, déploiement en un fichier.
- Claude sait construire des modèles 3D "en code" (formes simples assemblées) qui rendent bien.
- Pour des assets plus riches : générateurs 3D (Meshy, Tripo3D) en export **GLB**, chargés avec `GLTFLoader`.
  Attention : topologie souvent sale, prévoir du nettoyage.
- Assets gratuits de qualité : Kenney (kenney.nl), Quaternius, OpenGameArt. Vérifier les licences.

### Éviter le look "généré par IA"
Le look générique vient de prompts génériques. Il faut une **bible artistique** courte :
- **Palette verrouillée** : 4 à 6 couleurs en hexa, données à Claude. Rien d'autre.
  Conseil itch.io : 2-3 couleurs désaturées qui s'opposent.
- **Style cohérent** : même niveau de détail partout. Un objet très détaillé dans un monde low poly jure.
- **Silhouettes** lisibles plutôt que du détail en surface.
- Viser le **stylisé**, pas le photoréaliste (le "presque réaliste" met mal à l'aise).
- Mots d'ambiance, angle de caméra, éléments interdits.

### Ce qui donne vite un rendu "pro" en three.js
- Lumière : une directionnelle + une hémisphérique, ombres douces sur peu d'objets.
- Brouillard (`scene.fog`) couleur du ciel : profondeur gratuite.
- Tone mapping ACES + `outputColorSpace = SRGBColorSpace`.
- Post-processing léger : bloom discret, vignette. À couper sur mobile.
- Matériaux `flatShading` + palette = low poly propre.

## 5. Performances

### Mesurer d'abord
- Demander à Claude de **profiler avant et après** chaque optimisation.
- Afficher les FPS (stats.js) et `renderer.info.render.calls`.
- Au-dessus de ~200 draw calls : il faut agir. Viser moins de 100 sur mobile.

### Les draw calls, pas les polygones
- Le nombre de polygones tue rarement les perfs. Les draw calls, souvent.
- **InstancedMesh** pour les objets répétés (arbres, pièces, cônes).
  Un dev rapporte 19 000 draw calls ramenés à 2.
- **Fusion de géométries** (ou `BatchedMesh`) pour le décor statique.
- Partager matériaux et géométries au lieu d'en créer un par objet.
- InstancedMesh étalé sur une grande zone : le découper en groupes (culling).

### Mémoire et saccades
- **Object pooling** : créer les projectiles/particules une fois, les cacher, les réutiliser.
  Créer et détruire en boucle déclenche le garbage collector = saccades.
- Pas d'allocation dans la boucle (`new Vector3()` à chaque frame = mauvais). Réutiliser des variables.
- `dispose()` sur géométries, matériaux, textures retirés : le GPU ne se vide pas tout seul.

### Boucle de jeu
- **Pas de temps fixe** pour la physique (ex : 60 Hz), rendu à fréquence libre.
- Limiter le delta (ex : 0,25 s max) pour éviter un bond au retour d'un onglet.
- Interpoler entre deux états physiques pour un mouvement fluide.
- Sur mobile : 30 Hz de physique peut suffire.

### Mobile
- `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))` : les écrans 3x coûtent très cher.
- Ombres et post-processing en option, ou désactivés.
- Textures compressées et de taille raisonnable.

## 6. Game feel ("juice")

Un jeu aux mécaniques moyennes mais bien "juteux" bat souvent un bon jeu sans retours.
Le juice ne change pas les règles, il change les sensations.

- **Screen shake** proportionnel à l'impact. Sur la caméra, pas sur l'interface.
- **Particules** pour récompenser (pièce ramassée, victoire).
- **Easing** partout : déplacements, apparition d'UI, compteur de score qui défile.
- **Squash & stretch** sur les sauts et atterrissages.
- **Hit stop** : figer 50-100 ms sur un gros impact.
- **Sur-communiquer** chaque action : son + animation + effet.
- Rester cohérent : un effet hors sujet n'aide pas.
- Mettre une option pour réduire les secousses (accessibilité).

Prompt utile : "Ajoute du juice à [action] : son, particules, léger shake, easing. Rends les valeurs réglables."

## 7. Son

- **jsfxr** / sfxr.me : sons rétro générés en code, zéro fichier. Claude peut écrire les presets.
- Web Audio API pour jouer plusieurs sons précis en même temps.
- Démarrer l'audio après un clic (les navigateurs bloquent sinon).
- Varier légèrement la hauteur (pitch) de chaque son répété : beaucoup moins lassant.

## 8. Outils prêts à l'emploi

- Skills Claude Code pour three.js et Phaser (ex : `vibejam-starter-pack`, `threejs-game-skills`).
- Skills "web game dev loop" basées sur Playwright avec pas de temps virtuel.
- MCP Godot (plusieurs projets) si tu passes sur Godot.
- Unity/Unreal : Claude est bon sur le code (C#, C++, shaders), pas sur les Blueprints ni les assets binaires.

## 9. Checklist de démarrage

1. Écrire un CLAUDE.md (archi, palette, règles perf, interdits).
2. Prototype de la boucle de jeu avec des formes simples.
3. Ajouter le mode test (`__step`, `__state`, seed) + captures Playwright.
4. Itérer : une demande, on joue, on commit.
5. Fixer la direction artistique, puis remplacer les formes.
6. Ajouter le juice et le son.
7. Profiler, optimiser draw calls et allocations.
8. Tester sur mobile.

---

## Sources

- [Claude Code for Game Development (Medium)](https://chierhu.medium.com/claude-code-for-game-development-7a88fcd19992)
- [Claude Code for Game Developers: Setup Guide (StraySpark)](https://www.strayspark.studio/blog/claude-code-game-developers-setup-guide)
- [How to Make a Game with Claude Code (StraySpark)](https://www.strayspark.studio/blog/make-a-game-with-claude-code)
- [The October inflection point for vibe game development (Simon Willison)](https://simonwillison.net/2026/Oct/28/vibe-game-development/)
- [vibejam-starter-pack (GitHub)](https://github.com/chongdashu/vibejam-starter-pack)
- [threejs-game-skills (GitHub)](https://github.com/majidmanzarpour/threejs-game-skills)
- [How to Vibe Code a Game (GameDevAIHub)](https://gamedevaihub.com/how-to-vibe-code-a-game-the-step-by-step-guide-2026/)
- [40+ Vibe Coding Prompts for Games](https://gamedevaihub.com/best-prompts-for-vibe-coding-games-40-copy-paste-prompts-2026/)
- [HN : I'm helping my dog vibe code games](https://news.ycombinator.com/item?id=47139675)
- [HN : open world game with Claude Code](https://news.ycombinator.com/item?id=43515707)
- [HN : Vibe coding a bookshelf with Claude Code](https://news.ycombinator.com/item?id=46420453)
- [HN : 6 weeks of Claude Code](https://news.ycombinator.com/item?id=44746621)
- [Mormon Trail RPG devlog (itch.io)](https://russperry.itch.io/the-mormon-trail-rpg/devlog/1133249/dec-26-devlog)
- [Giving Claude Code Eyes (Medium)](https://medium.com/@rotbart/giving-claude-code-eyes-round-trip-screenshot-testing-ce52f7dcc563)
- [Playwright CLI visual feedback](https://azukiazusa.dev/en/blog/playwright-cli-ai-agent-visual-feedback)
- [100 Three.js Tips (Utsubo)](https://www.utsubo.com/blog/threejs-best-practices-100-tips)
- [Building Efficient Three.js Scenes (Codrops)](https://tympanus.net/codrops/2025/02/11/building-efficient-three-js-scenes-optimize-performance-while-maintaining-quality/)
- [Three.js performance and instancing](https://jvinhit.github.io/blog/threejs-08-performance-and-instancing/)
- [R3F gallery drops to 5 FPS (DEV)](https://dev.to/alanwest/why-your-react-three-fiber-gallery-drops-to-5-fps-and-how-to-fix-it-4661)
- [PlayCanvas optimization guidelines](https://developer.playcanvas.com/user-manual/optimization/guidelines/)
- [Making a game feel juicy (itch.io)](https://itch.io/blog/1059831/making-a-game-feel-juicy-with-simple-effects)
- [Squeezing more juice (GameAnalytics)](https://www.gameanalytics.com/blog/squeezing-more-juice-out-of-your-game-design)
- [How to make your HTML5 games awesome (PlayCanvas)](https://blog.playcanvas.com/how-to-make-your-html5-games-awesome)
- [How to avoid AI slop in game art (Seeles)](https://www.seeles.ai/resources/blogs/how-to-avoid-ai-slop-in-game-art)
- [Unified color palette across AI assets (Playgama)](https://playgama.com/blog/business-faqs/how-to-enforce-a-unified-color-palette-across-ai-generated-g/)
- [Finding a visual style (Unity)](https://unity.com/blog/game-art-styles-guide)
- [Professional game loop in TypeScript (DEV)](https://dev.to/stormsidali2001/building-a-professional-game-loop-in-typescript-from-basic-to-advanced-implementation-eo8)
- [jsfxr (GitHub)](https://www.Github.com/chr15m/jsfxr)
- [Web Audio for games (web.dev)](https://web.dev/articles/webaudio-games)
- [Godot MCP (GitHub)](https://github.com/hybridindie/godot-mcp)
