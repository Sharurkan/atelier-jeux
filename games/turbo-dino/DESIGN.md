# Turbo Dino

> Ma version de « Super Kart Famille » (`C:\DEV\mon-jeu-kart`), refaite sur le socle de l'atelier.

## Pitch
Course de karts sur une île à dinosaures : on ramasse des bonbons qui remplissent le turbo, et on le déclenche au bon moment pour doubler.

## Boucle de 30 secondes
Un tour de circuit : tenir les virages (un virage tenu fait des étincelles puis un mini-turbo),
passer sur les flèches et les tremplins, ramasser les rangées de bonbons, lâcher le turbo dans une ligne droite pour doubler.

## Contrôles
- Le kart accélère tout seul (comme le « mode auto » de l'original, mais pour tout le monde).
- Clavier : ← → pour tourner, Espace (ou ↑) pour le turbo.
- Tactile : deux gros boutons ◀ ▶ à gauche, un gros bouton TURBO à droite.
- Aide au volant : sans appui, le kart se remet doucement dans le sens de la piste.

## Règles
- Avant la course : on choisit son pilote (la famille : Viggo, Harry, Maman, Bryan, Mamy) puis son kart (fusée, dino, pompiers, licorne, baignoire, classique), le kart tourne en 3D derrière ; choix mémorisé. Les 4 adversaires prennent les autres pilotes et karts. Repris de l'original (`karts.js`, `picker.js`).
- Score : place à l'arrivée (5 karts), temps total, record du meilleur temps.
- Défaite : aucune. On finit toujours la course. 5e = « Encore une ! ».
- Difficulté qui monte : tour 1 calme, tour 2 des rochers tombent du volcan sur la piste, tour 3 les adversaires roulent au maximum.
- Élastique : les adversaires rattrapent si on est loin devant, attendent si on est loin derrière.

## Ce que je change par rapport à l'original
| Original | Turbo Dino | Pourquoi |
|---|---|---|
| Gaz + frein + direction, ou mode auto | Gaz auto pour tous, 1 bouton d'action (turbo) | Un choix à faire (quand lâcher le turbo) au lieu d'un bouton à tenir |
| Inclinaison de la tablette (~400 lignes de gestion d'écran et capteurs) | Boutons seuls | Fragile selon les tablettes, et le jeu doit marcher partout |
| Bonbons = monnaie de boutique | Bonbons = carburant du turbo | Ramasser a un effet tout de suite sur la course |
| 7 grandes scènes animées (raptors, T-rex, aquarium...) ~8 000 lignes | Volcan qui crache des rochers (gameplay), meute de raptors qui court à côté du kart, T-rex qui rugit | Peu de code par scène, et la scène du volcan change le jeu |
| Ombres et résolution adaptative pour tenir 45 i/s | Ombres « pastille », décor répété en InstancedMesh, 30 à 55 draw calls | Fluide sans réglage automatique |

## Direction artistique
- Style en 3 mots : chaud, low poly, jungle (dinos réalistes texturés, à la demande).
- Look retenu (LOOKS dans main.js) : `jurassique` (choisi contre `jouet` pastel et `nuit` volcanique).
- Palette : fond `#2a1e17`, texte `#fff6e5`, joueur `#ff5d3a`, bonus `#ffd23f`, effets `#5ad1e8`, décor `#6f8f3a`. Ciel : horizon `#ffcf8a` (= brouillard), bande crème `#ffe2b0`, zénith `#3f8fc8`, soleil `#fff1c9`, nuages `#fff6e5` / `#e9a97c`.
- Ciel (`sky.js`) : dôme qui suit la caméra, 1 draw call, shader sans texture. Dégradé horizon -> crème -> bleu, soleil bas à l'est-nord-est (halo + disque), nuages qui dérivent et voile de cirrus (bruit dans le shader). L'horizon est le même objet couleur que le brouillard : le lointain se fond dans le ciel. Monde en lave : zénith brun-noir, nuages de cendre, soleil rouge voilé. Sous l'eau et dans le ventre du T-rex : le ciel prend la couleur du brouillard.

## Circuit et décor
- Tracé en 8 (~1 090 m) : la ligne droite de départ passe sous un pont à 7 m, avec talus et piliers.
- Traversée du lac : la ligne droite du haut s'arrête sur un tremplin au bord de l'eau ; un ptéranodon attrape chaque kart et le porte de l'autre côté (9 m de haut). Pendant la traversée du joueur, le mégalodon jaillit à la verticale, gueule ouverte, et ses mâchoires claquent juste sous le kart. La caméra recule et passe sous les ailes.
- Pont en tronc d'arbre géant (« Mossy old tree log », Julian Malik, CC-BY) : on monte sur le tronc depuis le sol (désert) et on roule sur son écorce tout le long du pont, à 12 m au-dessus de la ligne droite de départ.
- Route pavée (texture dessinée en code). Plus de montagnes en cônes à l'horizon.
- Volcan réaliste de l'original (380 m de large, 140 m de haut) à l'est, dans les terres, hors du circuit : roche volcanique sombre et cendres plaquées sur le modèle, lave qui pulse dans le cratère, 7 coulées de lave qui suivent la vraie pente et défilent vers le bas, fumée.
- Météorite : elle brille au loin pendant le 1er tour, tombe sur le volcan au 2e tour (boule de feu, flash, secousse, rochers sur la piste) ; au 3e tour une vague part du volcan et le monde passe en lave (sol en roche craquelée, mares de lave, arbres calcinés avec braises, ciel rouge, cendres).
- Départ : la grille est juste après la ligne ; pendant le compte à rebours, la meute de raptors traverse devant les karts et « Partez ! » attend que la route soit libre.
- Nids de dinos sur la ligne droite après le départ (clairière) : 6 nids de 4 œufs ; à l'approche, les œufs tremblent, la coquille saute et un bébé dino coloré jaillit avec un rebond, piaille et suit le kart du regard : T-rex orange, raptors bleus, tricératops violets près de la maman (modèles Quaternius CC0 en pose « bébé » avec de gros yeux). Une maman tricératops monte la garde et rugit. Un œuf d'or au milieu de la route (un par tour) donne un segment de turbo.
- Désert du virage est (du virage jusqu'au volcan) : sable et cendres, dunes douces, aucune végétation. Ossements : cage thoracique géante en arches au-dessus de la route, crânes de T-rex et de tricératops, colonnes vertébrales à moitié enterrées, fémurs épars (4 draw calls).
- Ailerons de requins qui tournent dans le lac, avec leur écume.
- Tentacules géants dans le lac : pendant la traversée, trois tentacules jaillissent autour du kart et s'enroulent vers lui ; au repos, un bout de tentacule ondule de temps en temps.
- Aquarium : vitres aux deux bouts (on voit le bassin avant d'entrer), méduses qui pulsent, pieuvres sur le fond, raies manta ; le mosasaure nage sur un circuit fermé dans la cuve (jamais de marche arrière), se cale devant le joueur et fait son demi-tour juste devant lui à la fin.
- Dernier tremplin (plus haut) juste avant l'arrivée : on saute au-dessus d'une meute de 7 raptors qui traverse la route, avec un court ralenti.
- Entrée et sortie du tuyau : tant qu'il dépasse de l'eau, il passe dans un chenal sec entre deux murets de sable (la surface de la mer est découpée au-dessus).
- Mer et tuyau transparent : tout l'ouest de l'île est la mer (rivage ondulé, plage de sable, pas de végétation, rien jusqu'à l'horizon). Après le pont, la route arrive sur la plage, le tuyau de verre plonge dans la mer (-10 m), fait tout le virage en U sous l'eau et remonte sur la plage avant la jungle (~300 m). On double comme ailleurs. Dedans : fond de sable, algues, coraux, poissons, méduses, pieuvres, raies, et le mosasaure géant qui nage à ~20 m, le long du tuyau.
- Faune et flore du Crétacé dans la mer (`cretace.js`, tout dessiné en code, low poly) : ammonites (coquille en spirale, bras qui traînent), bancs de bélemnites, Xiphactinus (grand poisson à gueule de bouledogue), requins Cretoxyrhina, plésiosaures au long cou, tortues géantes Archelon, ichtyosaures, bancs de petits Enchodus ; sur le fond, crinoïdes (lys de mer qui ondulent), éponges en vase, ammonites fossiles et inocérames (grands bivalves), oursins, étoiles de mer, aussi sous la route de verre. Les nageurs restent à plus de 26 m du tuyau (la spirale du mosasaure prend la place autour) et ne sont animés que près de la mer. 13 draw calls en tout (1 InstancedMesh par espèce), nage et battement des nageoires dans le shader.
- 2 tremplins, 4 flèches turbo, 9 rangées de bonbons, (plus de rochers qui tombent)
- Végétation réaliste reprise de l'original : jungle d'« imposteurs » (arbres Poly Haven photographiés sous 8 angles, 1 draw call pour toute la forêt), cycas, fougères et rochers scannés.
- Terrain vallonné à couleurs de sommets, lac avec nénuphars, volcan (coulées de lave, fumée), arche de côtes à l'arrivée.
- Scènes de dinos (reprises de l'original) : brachio géant debout au-dessus de la route juste après le départ, qui baisse le cou pour faire coucou ;  meute de 5 raptors qui court à côté du kart, foulée accordée à la vitesse ; T-rex géant au bord de la route qui rugit et se penche pour croquer le kart.
- Décor vivant : troupeau de sauropodes derrière le lac, tricératops et stégosaures qui marchent, parasaurolophus au lac, 4 ptéranodons autour du volcan.
- Les sauts du lac se déclenchent seulement quand le joueur regarde le lac (cône de vision + talus et pont qui cachent la vue).
- Versions « loin » (3 fois moins de triangles) pour les troupeaux éloignés.
- Fichiers : `track.js` (circuit), `world.js` (décor), `dinos.js` (dinos), `megalodon.js` (requin, modèle « Megalodon » de Sealife Fan 3), `aquarium.js` (vie du bassin, mosasaure géant), `meteorite.js`, `lava.js` (monde en lave), `sky.js` (ciel), `brachio.js` (porté de l'original), `tentacles.js`, `nests.js`, `bones.js`, `trunk.js`, `karts.js` (karts et pilotes de l'original), `picker.js` (écran de choix), `models.js` (bonbons, arbres), `cretace.js` (faune et flore du Crétacé dans la mer).
- Visite libre (`visit.js`) : touche V n'importe quand, ou bouton « Visite libre » (titre, fin de course), ou `?visite` (`&at=N` pour partir de l'échantillon N). La course s'arrête, le décor continue de vivre ; caméra volante (Z/S avancer, Q/D tourner, Espace/C monter/descendre, Maj vite, souris ou doigt pour regarder, N/B sauter de 40 m sur la piste). Les scènes réagissent à un visiteur posé sur la piste au plus près de la caméra. Le panneau affiche la position (mètres de piste, x, z) pour noter un endroit. En sortant, la course reprend.
- Contrôle : `?view=top` (vue de dessus), `?view=dino&i=N` (caméra sur un dino), `?view=mega` (caméra sur le mégalodon), `?view=cretace&i=N&r=1.6` (caméra sur une espèce du Crétacé : 0 ammonite, 1 bélemnite, 2 Xiphactinus, 3 requin, 4 plésiosaure, 5 Archelon, 6 ichtyosaure, 7 Enchodus) sur l'écran titre. Le tuyau va de l'échantillon `aqStart` à `aqEnd` (dans `state()`) : `--query "at=680"` fait partir dedans.

## Perf (mesurée)
- 105 à 120 draw calls, ~600 000 à 670 000 triangles : petites plantes peu nombreuses, grandes, regroupées en touffes avec des clairières entre elles.
- Tous les shaders sont préparés au chargement (renderer.compile) : aucun nouveau programme pendant la course (vérifié : 41 programmes du départ à l'arrivée).
- `snap --perf` : 0,9 ms par frame en moyenne (p95 1,1 ms) côté CPU, surtout l'animation des squelettes.
- Dinos animés seulement à moins de 280 m de la caméra.
- Dans le tuyau : ~370 draw calls (desktop), ~300 (mobile), surtout les animaux à squelette de `sealife.js`. La faune du Crétacé n'en ajoute que 9 et ne change pas le temps CPU (2,5 ms par frame avec ou sans).

## Sons (`sounds.js`)
Synthèse douce, aucun fichier : tout passe par un passe-bas (6,5 kHz) et un compresseur. Moteur continu (deux oscillateurs filtrés + grondement, hauteur selon la vitesse), cloches douces (bonbons, menus, compte à rebours), souffles de bruit filtré (turbo, sauts, plouf), rugissements = grondement grave modulé + « voyelles » de bruit filtré, cris de raptors rauques, cri de ptéranodon sifflé.

## Moments de juice
| Moment | Effet |
|---|---|
| Turbo | champ de vision qui s'ouvre, flammes, souffle |
| T-rex | rugissement grave + secousse quand on passe devant |
| Raptors | cris aigus quand la meute démarre à côté du kart |
| Brachio | « hou-hou » grave quand il baisse la tête |
| Mégalodon | sillage derrière l'aileron, saut gueule ouverte, grosse gerbe et plouf grave |
| Aquarium | « bloup » étouffé et petites bulles en entrant, tout devient bleu |
| Ptéranodon | cri aigu quand il attrape le kart, battements d'ailes rapides |
| CLAC du mégalodon | claquement + coup sourd, grosse secousse, flash blanc, micro-arrêt |
| Bonbon | pop + son montant, jauge qui rebondit |
| Virage tenu | étincelles bleues puis orange, mini-turbo en sortie |
| Tremplin | étirement au décollage, écrasement + poussière + petite secousse à l'atterrissage |
| Dépassement | « +1 » qui saute sur la place, petit son |
| Rocher / mur | secousse, toupie, son de choc |
| Arrivée | confettis, fanfare, ralenti |

## Avancement
> Coché au fur et à mesure. `/suite` (ou « on en est où ? ») lit cette liste et propose l'étape suivante.

- [x] 1. Fiche remplie (pitch, boucle, contrôles, règles)
- [x] 2. Boucle de jeu jouable (formes simples), vérifiée par captures
- [x] 3. Style choisi sur la planche (`jurassique`)
- [x] 4. Juice + sons
- [x] 5. Habillage : titre, fin de partie, record, consignes
- [x] 6. Mobile / tablette vérifié (`--mobile`)
- [x] 7. Assets externes crédités et optimisés (`npm run poids`) : 24,6 Mo pour un budget de 25 Mo (mégalodon sans les textures inutilisées + compression meshopt 3,2 → 0,8 Mo ; poissons en meshopt 3,9 → 2,3 Mo)
- [x] 8. Vignette + description (`game.json`)
- [ ] 9. Test en famille (`/retours`)
- [x] 10. Publié (en ligne sur GitHub Pages)

## Map « Abysses » (2e map, `abysses.js`)
Choix de Bryan (2026-12-02). Écran « Choisis ta map » en premier (`entry.js`, liste dans `maps.js`), puis pilote et kart. Chaque map est un module chargé à la demande : les fichiers de l'île ne sont pas téléchargés pour les Abysses. `?map=ile|abysses` saute l'écran ; en mode test, l'île par défaut. Bouton « Changer de map » sur le titre et l'écran de fin.
- **Départ** : ponton au soleil au sommet d'un mont sous-marin (route à 37 m, surface à 36 m, fond à 0). La route plonge en spirale (270°) autour du mont, la lumière s'éteint petit à petit.
- **Fond** : grande boucle en goutte dans le noir, tremplin, puis remontée en ligne droite vers le ponton (~1 180 m).
- **Lumière** : brouillard bleu puis noir selon la profondeur, phares du joueur (SpotLight), balises cyan et jaunes le long des murs, bulles derrière le kart.
- **Perles** à la place des bonbons (même rôle : 3 perles = 1 turbo). Record à part (`bestTime-abysses`).
- Course partagée avec l'île en copiant la logique de kart (`updateKart`, IA, HUD) : à garder alignée si on change la conduite.
- **À venir** : calmar géant (star : yeux qui brillent au loin au tour 1, approche au tour 2, s'enroule sur un rocher et frappe la route au tour 3 ; base possible : `tentacles.js`), poisson-lanterne géant, baleine au-dessus du circuit, forêt d'anguilles, épave à traverser, fumeurs noirs avec geysers de bulles qui font sauter, plancton bleu qui s'allume au passage. Tout dessiné en code (budget 25 Mo).
- [x] Écran de choix de la map
- [x] Circuit jouable (ponton, spirale, fond, remontée), 3 tours, vérifié (captures, mobile, 0 erreur)
- [x] Calmar géant (`squid.js`) : tour 1 il plane au loin, yeux qui brillent ; tour 2 il traverse au-dessus de la route juste devant le joueur ; tour 3 en haut d'un pic rocheux au bord de la route, deux coups de tentacule sur la route devant le joueur (en face, puis de son côté : un kart touché fait un bond et ralentit), nuage d'encre. Tests : `?lap=2|3&at=582` (départ 220 m avant lui), `?view=squid`.
- [x] Décor proche en vrais modèles 3D (`abyssdeco.js`, modèles déjà dans le jeu, 0 Mo de plus) : 120 coraux et 120 algues qui ondulent (1 draw call chacun), épave de 38 m, pieuvres, méduses, raies, tortues, bancs de poissons, mosasaure, mégalodon répartis le long de la route profonde. Animaux affichés à moins de 80 m, les plus proches d'abord, 10 draw calls au plus. Le lointain reste en code. Budget poids : 25 Mo **par map** (validé par Bryan).
- [x] Poisson-lanterne géant (`abyssbeasts.js`) : à l'extérieur d'un virage de la boucle, gueule vers les karts, lampe qui brille ; il mord (CLAC, secousse) quand on arrive à 38 m. Test : `?at=560`, `?view=angler`.
- [x] Baleine à bosse : grand cercle à 9 m sous la surface au-dessus de la boucle, elle se tourne vers le joueur pour passer au-dessus de lui, et chante. Test : `?view=whale&r=70`.
- [x] Forêt d'anguilles : 90 anguilles qui sortent du sable et ondulent (1 draw call), des points 13 à 15. Test : `?at=900`.
- [x] Mieux voir : brouillard allégé sur les créatures (`farSight`), apparition à 130 m (200 m pour poisson-lanterne et baleine), projecteurs sur le mur tournés vers l'extérieur (flaques de lumière + faisceaux).
- [x] Tunnel de verre (`abysstube.js`, `glass` dans track.js) : la boucle du fond est une route de verre dans un tube, suspendue au-dessus d'un gouffre de 140 m (plateau gardé pour le rocher du calmar), lueurs dans le gouffre. Test : `?view=cam&i=640&lat=55&y=6&j=700&yj=-6`.
- [x] Épave à traverser (`abysswreck.js`) : coque éventrée de 50 m sur la remontée, membrures au-dessus de la route, lanternes oranges. Test : `?at=1120`.
- [x] Fumeurs noirs et geysers (`abyssfx.js`) : deux cheminées qui montent du gouffre, fumée noire ; sur la route, un geyser de bulles jaillit toutes les 4 s et fait sauter les karts. Test : `?at=700`.
- [x] Plancton qui s'allume : 5000 points sur la spirale, allumés au passage du joueur avec une traînée (1 draw call).
- [x] Baleineau collé à sa mère, raies (8) et requins (4) qui tournent près de la route.
- [x] La vie autour (`abysslife.js`, 2,3 Mo de modèles) : dehors, mouettes sur les poteaux du ponton qui s'envolent quand on passe (cris), petits crabes qui dansent au bord de la route, oiseaux qui planent, bateau de pêche qui tangue ; dessous, trois orques qui tournent autour du mont (sifflements) et un sous-marin phares allumés au-dessus du gouffre (sonar). Tests : `?view=gull|crab|bird|boat|orca|sub`.
- [x] Vrille dans le tube (pour de faux) : sur 52 m, le kart fait un tour complet le long du verre, la caméra tourne avec lui ; hélices de lampes de couleur. La course ne change pas. Test : `?at=835`.
- [x] Retours de Bryan (2 déc.) : animaux à contour fluo (`glowSkin`), visibles de plus loin (220 m, 12 draw calls) ; pieuvres géantes (17 m) roses ; 340 coraux fluo en code sur le fond et les pentes du gouffre (1 draw call) ; route de verre allongée et gouffre jusqu'au bout du tube ; tremplin néon (`abyssneon.js`) ; la vrille a sa route lumineuse qui tourne, les karts roulent dessus.
- [x] Retours (2e série) : la pieuvre était minuscule (yeux du modèle mal accrochés qui faussaient sa taille), réparée (14 m) ; mode « esprit » plus fort, animaux vus à 320 m ; poisson-lanterne en esprit bleu-vert ; coraux jaune-vert et blanc ; `abysswow.js` : requin géant de 48 m qui tourne au-dessus du tube, pieuvre géante de 38 m sur le tube, champ de 140 méduses lumineuses sur la spirale, tornade de 600 poissons, squelette de baleine fluo. Tests : `?view=shark|octo|fish|bone|jelly`.
- [x] Retours (3e série) : tube de verre et route de verre sur **toute** la course, ponton compris (`glass: 'all'`, pas de talus sous le verre, le fond s'écarte de 4 m sous la route) ; le gouffre reste sous la boucle du fond ; méduses refaites (cloche douce au bord lumineux, cœur, filaments en rubans qui ondulent et s'effacent, bras frisés), toujours sous la surface.
- [x] Retours (4e série) : au 3e tour, le requin géant fonce sur nous dans le tube, gueule ouverte, et on passe au travers (son, secousse, flash bleuté ; `chargeI`, test : `?test&lap=3&at=930`) ; la pieuvre géante nage sur place, se balance et frappe le tube quand on approche ; orques et baleine viennent nager à côté du kart quand on passe près d'elles (`abyssescort.js`, 15 s, puis retour à leur ronde).
- [x] Kraken à la place du calmar (`squid.js`, même rôle aux 3 tours) : pieuvre géante rose-violet (poche bosselée, gros yeux à pupille fendue, taches et contour lumineux), 8 longs bras étalés et enroulés au bout ; ce sont les deux bras de devant qui frappent la route au tour 3.
- [x] Kraken en vedette : taille ×2,6 (bras de 44 m), toujours sous la surface ; au tour 1 il nage à côté du kart dans la boucle du fond, à l'extérieur du virage, les yeux tournés vers le joueur ; l'écran titre tourne autour de lui (puis le ponton) ; rocher plus bas et plus large. Baleine de 68 m (au lieu de 42), escorte plus large.
- Mobile (avant la 2e série) : 141 à 148 draw calls, 460 à 600 k triangles selon l'endroit (les animaux affichés plus loin coûtent des triangles), à surveiller sur la tablette. Après la 2e série : 152 draw calls, jusqu'à 680 k triangles.
- [ ] Test en famille

## Retours de test
> Rempli par `/retours`.

## Hors périmètre (v1)
- Choix du pilote et du kart, boutique, plusieurs circuits.
- Photos de la famille sur les pilotes (possible ensuite : les sprites de l'original sont réutilisables).
- Objets à lancer sur les adversaires.

## Assets externes
Repris de `mon-jeu-kart/public`, rangés dans `assets/` :
- Dinos, mosasaure, ptéranodon, mégalodon : modèles Sketchfab CC-BY 4.0 (auteurs et liens dans `assets/CREDITS.txt`, noms affichés sur l'écran titre).
- `jurassique.glb` (fougères, herbes, fleurs, champignons) : Quaternius, Stylized Nature MegaKit, CC0.
