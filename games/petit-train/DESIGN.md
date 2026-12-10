# Conducteur de train (slug `petit-train`)

> Fiche de jeu. Refaite le 2026-12-06 : Bryan veut un jeu **pour adultes, très réaliste, vu de l'intérieur de la cabine**.
> La première version (enfants, petit train à vapeur) est dans l'historique git.

## Pitch
Simulation de conduite d'un train régional électrique moderne (style belge) vue de la cabine : on respecte la signalisation, les limitations et l'horaire, on s'arrête au repère du quai, on gagne de l'argent par voyageur et on améliore la rame au dépôt.

## Vue
3D, vue intérieure de cabine réaliste : pare-brise avec cadre, montants, reflets et saletés, essuie-glaces animés, pupitre (manipulateur traction/frein à crans, tachymètre à aiguille, manomètres CG/CF, ampèremètre, voyants, écran d'information). Légers mouvements de tête et vibrations. Regard libre en glissant à la souris ou au doigt.

## Boucle de 30 secondes
Monter les crans de traction, surveiller le tachymètre et la limite, lire le signal suivant (vert / jaune / rouge),
anticiper le freinage (le frein met du temps à serrer, une rame lourde freine sur des centaines de mètres),
s'arrêter au repère d'arrêt (±2 m), ouvrir les portes, attendre la fermeture, repartir quand le signal de sortie passe au vert.

## Contrôles
- Clavier : ↑ / Z = cran de traction en plus, ↓ / S = vers le freinage (crans F1 à F6 puis urgence), Espace = acquitter la veille (VA) / ouvrir les portes à l'arrêt, X ou H = avertisseur, E = essuie-glaces, ← → = regarder autour.
- Souris / doigt : glisser sur l'écran pour regarder autour.
- Tactile : boutons Traction + / Frein − (gauche), VA-Portes, Avertisseur, Essuie-glaces (droite).

## Règles
- Argent : prix du billet par voyageur déposé ; bonus de ponctualité (à l'heure ±30 s) et de précision d'arrêt (±0,5 m) ; pénalités : excès de vitesse, arrêt hors tolérance, retard.
- Signal rouge franchi : freinage d'urgence et grosse pénalité. Deux fois dans un service : fin de service.
- Veille automatique (VA) : sans action pendant 55 s, voyant + bip ; 5 s sans acquitter = freinage d'urgence.
- Portes : la traction est coupée tant que les portes sont ouvertes.
- Un service = une ligne de 6 gares avec horaire. À la fin : bilan, puis le dépôt.
- Difficulté : gares plus espacées, horaires plus serrés, plus de signaux fermés au fil des services.

## Dépôt (améliorations, sauvegarde `store`)
- Moteur : plus de puissance.
- Freins : serrage plus rapide, freinage plus fort.
- Voiture supplémentaire : plus de places, mais rame plus lourde.
- Pupitre : finition de la cabine (cosmétique).

## Direction artistique
- Style en 3 mots : réaliste, sobre, lumineux
- Rendu : matériaux PBR, ciel physique (Sky de three.js), brouillard atmosphérique, ombres, tone mapping ACES.
- Textures procédurales en canvas (ballast, béton, cadrans, panneaux) : aucun téléchargement.
- Palette du HUD : sombre et discrète, accent jaune signalisation.

## Moments de juice (sobres, réalistes)
| Moment | Effet |
|---|---|
| Traction | sifflement du moteur électrique qui monte avec la vitesse, aiguille de l'ampèremètre |
| Roulement | bruit de roulement, joints de rail, vibrations de la cabine |
| Freinage | souffle d'air, crissement à basse vitesse, aiguille du CF qui monte |
| Arrivée en gare | gong d'annonce, bip des portes |
| Avertisseur | son grave à deux tons |
| Signal rouge franchi | freinage d'urgence, alarme, secousse |

## Hors périmètre (v1)
- Aiguillages, plusieurs lignes, nuit et météo, voyageurs détaillés, vue extérieure.

## Assets externes
Aucun (tout est procédural).

## Avancement
> Coché au fur et à mesure. `/suite` (ou « on en est où ? ») lit cette liste et propose l'étape suivante.

- [x] 1. Fiche remplie (pitch, boucle, contrôles, règles)
- [x] 2. Boucle de jeu jouable (formes simples), vérifiée par captures
- [ ] 3. Style choisi sur la planche
- [ ] 4. Juice + sons
- [ ] 5. Habillage : titre, fin de partie, record, consignes
- [ ] 6. Mobile / tablette vérifié (`--mobile`)
- [ ] 7. Assets externes crédités et optimisés (`npm run poids`)
- [ ] 8. Vignette + description (`game.json`)
- [ ] 9. Test en famille (`/retours`)
- [ ] 10. Publié (`/publier`)

## Retours de test
| Date | Testeur | Retour | Décision |
|---|---|---|---|
| 2026-12-06 | Bryan | Jeu pour adultes, très réaliste, vraie vue cabine (pare-brise...) | Refonte complète : simulation de train électrique |
| 2026-12-10 | Bryan | Reprendre le vrai décor et le vrai tracé de Mons – Tournai | Tracé, gares, relief, bâtiments, eau et bois réels (OpenStreetMap, SRTM) ; qualité haute sur PC |
| 2026-12-10 | Bryan | Toutes les voies des gares, la vraie voie d'arrêt, choisir ses arrêts | Voies et quais OSM numérotés, voie d'arrêt la plus fréquente (iRail), circulation à gauche, aiguillages à 40, écran de choix des arrêts (P, L, IC, perso) |
| 2026-12-10 | Bryan | Sens Tournai → Mons | Choix du sens au départ : autre voie, quais réels de ce sens (iRail), données refaites dans ce sens |
