// Les niveaux : une suite de tronçons de piste, avec leurs objets.
// Une grande surprise par niveau, jamais la même partout :
//   jardin = spirale de l'arbre géant ; plage = tube sous la mer et sauts d'île en île ;
//   chantier = grande descente de l'immeuble et planches à renverser ;
//   banquise = grotte de glace ; espace = deux loopings ; tuyaux = gros tuyau ; dinosaures = canon et volcan ;
//   aimants = construction vue de loin, route de tuiles qui s'assemble devant la boule ;
//   briques = escaliers géants et murs à casser ; cubes = wagonnet dans la mine et routes qui s'effondrent ;
//   super-héros = balancier au bout d'un fil et ponts de toile ;
//   concert = la foule porte la boule, dalles qui jouent la mélodie.
//
// T(longueur, options, objets)
//   options : turn (degrés, + = droite), rise (dénivelé), w (largeur), cp (point de passage),
//             spirale (virage constant, plusieurs tours possibles), loop (rayon d'un looping, à la place de la longueur),
//             canon (hauteur du vol) : la boule est tirée jusqu'au tronçon suivant, `rise` plus haut
//             centre (dans une spirale : arbre), tunnel (verre, glace ou tuyau selon le monde), sous (passe sous l'eau)
//             aimant (les tuiles s'assemblent devant la boule)
//             canon négatif + fil : balancier, la boule pendue à un fil descend puis remonte ; toile (pont où elle rebondit)
//             foule (les fans portent la boule à bout de bras)
//             wagon (la boule voyage en wagonnet, à mettre dans un tunnel), fragile (route qui tombe derrière la boule)
//             marches (nombre de marches d'un escalier, monde des briques)
//             trou (vide, couvert par un pont en mode barrières), rampe (tremplin)
//   objets (s = distance depuis le début du tronçon, u = écart au centre, + = droite) :
//     ['p', s, u, n, u2, h]          n pièces en ligne, de u à u2, à la hauteur h
//     ['q', s, u, rangs]             triangle de quilles
//     ['bloc', s, u, demiLargeur, demiProfondeur, 1]   (1 = tuyau, monde des tuyaux seulement)
//     ['mob', s, u, amplitude, vitesse, phase]      va et vient de côté
//     ['pend', s, vitesse, phase]                   marteau qui se balance
//     ['barre', s, u, longueur, vitesse, phase]     barre qui tourne
//     ['roule', s, course, u, vitesse, phase]       grosse boule qui arrive en face
//     ['saut', s, u]  ['boost', s, u]
//     ['bumper', s, u]                                plot qui renvoie la boule
//     ['pilon', s, u, demiLargeur, demiProfondeur, vitesse, phase]   bloc qui s'écrase
//     ['poutre', s, demiLongueur, demiLargeur, u]   passage étroit sur un trou (w du trou = largeur du pont en mode barrières)
//     ['planche', s, L, demiLargeur]   planche dressée au bord d'un trou (`trou: 2` = trou aussi avec barrières) : on la percute, elle fait un pont
//     ['ile', s, demiLongueur, demiLargeur, u]   île où atterrir au milieu d'un trou   ['cible', s, u, rayon]   cible à viser
//     ['note', s, u]   dalle à musique (concert)
//     ['mur', s, rangées, 1]   mur de briques à casser (1 = gris, façon château)
//     ['centre', s, u, nom, plus]   grand décor à côté de la route (immeuble)
//     ['geant', s] ['volcan', s]   décor au-dessus de la route (monde dinosaure) : pattes = pilons à s - 8 et s + 8
//     ['pont', s, demiLongueur, demiLargeur, amplitude, vitesse, phase]   plateforme mobile sur un trou
const T = (len, o = {}, objs = []) => ({ len, ...o, objs });

export const NIVEAUX = [
  {
    nom: 'Le jardin', theme: 'jardin', look: 'naturel', w: 9, gravite: 30, grip: 7,
    troncons: [
      // tout en haut de l'arbre géant
      T(28, { w: 9.5 }, [['p', 16, 0, 4]]),
      T(210, { turn: 720, spirale: 1, rise: -26, w: 9, centre: 'arbre' }, [['p', 14, 0, 8, 1.6], ['p', 44, 1.6, 8, -1.4], ['p', 76, -1.4, 8, 1.4], ['p', 110, 1.4, 8, -1.4], ['p', 146, -1.4, 10, 0]]),
      T(18, { cp: 1 }),
      T(32, { turn: 35 }, [['p', 6, 0, 5, 2]]),
      T(30, { cp: 1 }, [['bloc', 9, -2.6, 1.7, 0.7], ['bloc', 20, 2.6, 1.7, 0.7], ['p', 7, 2, 3], ['p', 18, -2, 3]]),
      T(34, { turn: -55, rise: 2 }, [['p', 8, 0, 5, -2]]),
      T(28, {}, [['q', 15, 0, 3]]),
      T(32, { rise: -4 }, [['boost', 5, 0], ['p', 12, 0, 5]]),
      T(34, { cp: 1 }, [['saut', 12, 0], ['bloc', 19, 0, 2.3, 0.7], ['p', 15, 0, 4, 0, 2.6]]),
      T(32, { turn: 50, w: 7 }, [['p', 6, 1, 6, 1]]),
      T(42, {}, [['bloc', 8, -1.8, 1.7, 0.7], ['bloc', 19, 1.8, 1.7, 0.7], ['bloc', 30, -1.8, 1.7, 0.7], ['p', 7, 2.2, 2], ['p', 18, -2.2, 2], ['p', 29, 2.2, 2]]),
      T(14, { cp: 1 }),
      T(22, { trou: 1, w: 3.4 }, [['poutre', 11, 11, 0.85, 0], ['p', 3, 0, 7]]),
      T(34, { w: 9 }, [['bumper', 11, -2.2], ['bumper', 11, 2.2], ['bumper', 19, 0], ['p', 14, 0, 2], ['p', 24, 0, 3]]),
      T(32, { turn: 45, w: 4 }, [['p', 6, 0, 8]]),
      T(16, { cp: 1, w: 9 }),
      T(24, { trou: 1, w: 4.4 }, [['poutre', 6, 6, 0.8, -0.8], ['poutre', 18, 6, 0.8, 0.5], ['p', 2, -0.8, 4], ['p', 14, 0.5, 4]]),
      T(20, {}),
      T(30, { turn: -30, rise: -2, cp: 1 }, [['mob', 18, 0, 2.6, 1.1, 0], ['p', 6, 0, 3]]),
      T(24, {}, [['q', 14, -2, 2], ['q', 14, 2, 2]]),
    ],
  },
  {
    nom: 'La plage', theme: 'plage', look: 'naturel', w: 8, gravite: 30, grip: 7,
    troncons: [
      T(28, {}, [['p', 16, -1, 4, 1]]),
      T(30, { turn: -40 }, [['p', 8, -1, 5]]),
      T(30, {}, [['mob', 10, 0, 2.7, 1.2, 0], ['mob', 21, 0, 2.7, 1.2, 2], ['p', 13, 0, 3]]),
      T(16, { rise: 1.6 }), T(16, { rise: -1.6 }, [['p', 2, 0, 4]]), T(16, { rise: 1.6 }), T(16, { rise: -1.6 }, [['p', 2, 0, 4]]),
      T(18, { cp: 1 }, [['boost', 11, 0]]),
      T(8, { rise: 1.6, rampe: 1 }),
      T(7, { trou: 1, rise: -1.6 }, [['p', 1, 0, 3, 0, 1.8]]),
      T(28, {}, [['p', 14, 0, 4]]),
      T(34, { turn: 60 }, [['bloc', 12, 1.8, 1.2, 1.2], ['bloc', 23, -1.8, 1.2, 1.2], ['p', 11, -2, 2], ['p', 22, 2, 2]]),
      // d'île en île : trois sauts, trois cibles
      T(16, { cp: 1, w: 8 }, [['saut', 13.5, 0]]),
      T(37, { trou: 1, w: 8 }, [['ile', 10.5, 6.5, 2.4, 1.2], ['cible', 9.8, 1.2, 1.9], ['saut', 15, 1.2], ['ile', 26.5, 6.5, 2.4, -1.2], ['cible', 26, -1.2, 1.9], ['saut', 31, -1.2]]),
      T(26, { w: 8 }, [['cible', 6, 0, 2.6], ['p', 14, 0, 4]]),
      T(32, { cp: 1 }, [['mob', 8, 0, 2.7, 1.5, 0], ['mob', 16, 0, 2.7, 1.5, 1.6], ['mob', 24, 0, 2.7, 1.5, 3.2], ['p', 10, 0, 2], ['p', 18, 0, 2]]),
      // le tube de verre sous la mer
      T(14, { cp: 1, w: 7 }),
      T(66, { tunnel: 1, sous: 1, rise: -18, w: 7 }, [['p', 10, 0, 18]]),
      T(96, { tunnel: 1, sous: 1, turn: 75, w: 7 }, [['p', 6, -1, 12, 1.5], ['p', 48, 1.5, 14, -1]]),
      T(66, { tunnel: 1, sous: 1, rise: 18, w: 7 }, [['p', 10, 0, 18]]),
      T(18, { cp: 1 }),
      T(30, { turn: -35, w: 6 }, [['p', 6, 0, 6]]),
      T(14, { cp: 1, w: 8 }),
      T(24, { trou: 1, w: 3.4 }, [['poutre', 12, 12, 0.75, 0], ['p', 3, 0, 8]]),
      T(36, { w: 8 }, [['bumper', 10, 0], ['bumper', 18, -2.2], ['bumper', 18, 2.2], ['mob', 28, 0, 2.7, 1.6, 0], ['p', 14, 0, 3]]),
      T(36, { turn: 50, w: 2.8 }, [['p', 5, 0, 10]]),
      T(32, { w: 8, cp: 1 }, [['bloc', 10, -2.4, 1.2, 1.2], ['bloc', 10, 2.4, 1.2, 1.2], ['mob', 21, 0, 2.7, 1.5, 0], ['p', 9, 0, 2]]),
      T(18, { cp: 1, w: 8 }, [['boost', 11, 0]]),
      T(8, { rise: 1.8, rampe: 1 }),
      T(9, { trou: 1, rise: -1.8 }, [['p', 2, 0, 3, 0, 2]]),
      T(34, {}, [['q', 24, 0, 3]]),
    ],
  },
  {
    nom: 'Le chantier', theme: 'chantier', look: 'naturel', w: 7.5, gravite: 30, grip: 7,
    troncons: [
      // du toit de l'immeuble : la grande descente en trois marches
      T(28, { w: 9 }, [['p', 16, 0, 4], ['centre', 58, -15, 'immeuble', 11]]),
      T(38, { w: 9, rise: -12 }, [['p', 8, 0, 10]]),
      T(16, { w: 9 }, [['p', 3, -2, 5, 2]]),
      T(38, { w: 9, rise: -12 }, [['p', 8, 2, 10, -2]]),
      T(16, { w: 9 }, [['p', 3, -2, 5, 0]]),
      T(38, { w: 9, rise: -11 }, [['p', 8, 0, 10]]),
      T(20, { cp: 1 }),
      T(28, {}, [['pend', 10, 1.5, 0], ['pend', 21, 1.5, 1.6], ['p', 13, 0, 3]]),
      T(30, { turn: 45 }, [['p', 6, 1, 6]]),
      T(28, { cp: 1 }, [['barre', 14, 0, 2.9, 1.3, 0], ['p', 5, -2.6, 2], ['p', 20, 2.6, 2]]),
      T(10, { rise: 1.5 }), T(28, { w: 2.2 }, [['p', 4, 0, 7]]),
      T(28, { turn: -50, cp: 1, rise: -1.5 }, [['p', 6, -1, 5]]),
      T(38, {}, [['bloc', 8, -1.9, 1.7, 0.8], ['pend', 17, 1.7, 0], ['bloc', 26, 1.9, 1.7, 0.8], ['p', 6, 2, 3], ['p', 24, -2, 3]]),
      T(16, { cp: 1 }),
      T(12, { trou: 1 }, [['pont', 6, 6, 1.8, 2, 0.9, 0], ['p', 3, 0, 2]]),
      // la planche dressée : on la percute, elle devient un pont
      T(24, { cp: 1, w: 5.5 }, [['p', 6, 0, 4]]),
      T(11, { trou: 2, w: 5 }, [['planche', 0, 11, 2.3], ['p', 3, 0, 3]]),
      T(20, { w: 7.5 }),
      T(40, { cp: 1 }, [['pilon', 11, -1.9, 1.7, 1, 1.9, 0], ['pilon', 11, 1.9, 1.7, 1, 1.9, Math.PI], ['pilon', 26, -1.9, 1.7, 1, 1.9, Math.PI], ['pilon', 26, 1.9, 1.7, 1, 1.9, 0], ['p', 15, 0, 4]]),
      T(14, { cp: 1 }),
      T(30, { trou: 1, w: 4 }, [['poutre', 5, 5, 0.65, 0], ['poutre', 15, 5, 0.65, 0.9], ['poutre', 25, 5, 0.65, 0], ['p', 2, 0, 3], ['p', 12, 0.9, 3], ['p', 22, 0, 3]]),
      T(24, { cp: 1, w: 5.5 }),
      T(12, { trou: 2, w: 5 }, [['planche', 0, 12, 2.3], ['p', 3, 0, 3]]),
      T(9, { w: 5 }),
      T(12, { trou: 2, w: 5 }, [['planche', 0, 12, 2.3], ['p', 3, 0, 3]]),
      T(16, { w: 7.5 }),
      T(32, { turn: 40 }, [['mob', 16, 0, 2.4, 1.6, 0], ['p', 21, 0, 3]]),
      T(40, { cp: 1 }, [['barre', 10, 0, 2.9, 1.6, 0], ['pend', 21, 1.9, 0], ['pend', 29, 1.9, 1.6], ['p', 14, 0, 2], ['p', 24, 0, 2]]),
    ],
  },
  {
    nom: 'La banquise', theme: 'banquise', look: 'naturel', w: 9, gravite: 30, grip: 1.9,
    troncons: [
      T(30, {}, [['p', 16, 0, 4]]),
      T(36, { turn: 40 }, [['p', 8, 1, 6, 2]]),
      T(34, { cp: 1 }, [['mob', 12, 0, 3, 1, 0], ['mob', 24, 0, 3, 1.1, 2], ['p', 16, 0, 3]]),
      T(56, { rise: 5 }, [['roule', 6, 48, -2.4, 7, 0], ['roule', 6, 48, 2.4, 7, 0.5], ['p', 10, 0, 6, 0]]),
      T(36, { turn: -50, cp: 1 }, [['p', 8, -1, 6, -2]]),
      T(40, {}, [['bloc', 10, -2.7, 1.6, 0.9], ['bloc', 21, 2.2, 1.6, 0.9], ['bloc', 32, -2.2, 1.6, 0.9], ['p', 9, 2, 2], ['p', 20, -2.2, 2], ['p', 31, 2, 2]]),
      T(36, { rise: -5 }, [['boost', 5, 0], ['p', 12, 0, 6]]),
      T(30, { cp: 1 }, [['q', 18, 0, 4]]),
      // la grotte de glace
      T(16, { cp: 1, w: 8 }),
      T(110, { tunnel: 1, turn: -70, w: 8 }, [['p', 8, 0, 14, -1.5], ['p', 50, -1.5, 18, 1.5]]),
      T(18, { w: 9 }),
      T(14, { cp: 1 }),
      T(20, { trou: 1, w: 3.6 }, [['poutre', 10, 10, 1, 0], ['p', 3, 0, 6]]),
      T(36, { w: 9 }, [['bumper', 12, -2.6], ['bumper', 22, 2.6], ['p', 10, 1.5, 2], ['p', 20, -1.5, 2]]),
      T(30, { w: 3.4, cp: 1 }, [['p', 4, 0, 9]]),
      T(38, { turn: 55, w: 7.5, cp: 1 }, [['p', 8, 1, 7, 1]]),
      T(42, { cp: 1, rise: 3 }, [['roule', 4, 36, 0, 6, 0], ['p', 8, -2.4, 4], ['p', 24, 2.4, 4]]),
      T(20, { rise: -1 }, [['boost', 13, 0]]),
      T(8, { rise: 1.6, rampe: 1 }),
      T(8, { trou: 1, rise: -2 }, [['p', 1, 0, 3, 0, 2]]),
      T(32, { w: 9 }, [['p', 16, 0, 4]]),
    ],
  },
  {
    nom: "L'espace", theme: 'espace', look: 'neon', w: 7, gravite: 18, grip: 5,
    troncons: [
      T(28, {}, [['p', 16, 0, 4]]),
      T(32, { turn: -50, rise: 2 }, [['p', 6, -1, 6]]),
      T(28, { cp: 1 }, [['barre', 14, 0, 2.8, 1.7, 0], ['p', 5, 2.4, 2], ['p', 20, -2.4, 2]]),
      // deux loopings à la suite
      T(22, { cp: 1, w: 5.5 }, [['p', 6, 0, 4], ['boost', 18, 0]]),
      T(0, { loop: 8, w: 5.5 }, [['p', 4, 0, 18]]),
      T(16, { w: 5.5 }, [['p', 3, 0, 4]]),
      T(0, { loop: 10, w: 5.5 }, [['p', 5, 0, 22]]),
      T(20, { w: 5.5 }),
      T(14, { cp: 1 }),
      T(12, { trou: 1 }, [['pont', 6, 6, 1.7, 2, 0.9, 0], ['p', 3, 0, 2]]),
      T(12, {}, [['p', 4, 0, 2]]),
      T(12, { trou: 1 }, [['pont', 6, 6, 1.7, 2, 1.1, 1.5], ['p', 3, 0, 2]]),
      T(24, { rise: -2 }, [['p', 6, 0, 4]]),
      T(46, { cp: 1 }, [['roule', 4, 40, -1.9, 9, 0], ['roule', 4, 40, 1.9, 9, 0.5], ['p', 10, 0, 6]]),
      T(34, { cp: 1 }, [['bumper', 9, 0], ['bumper', 17, -1.9], ['bumper', 17, 1.9], ['pilon', 27, -1.7, 1.6, 1, 2, 0], ['pilon', 27, 1.7, 1.6, 1, 2, Math.PI], ['p', 13, 0, 3]]),
      T(14, { cp: 1 }),
      T(36, { trou: 1, w: 4 }, [['poutre', 6, 6, 0.6, 0], ['poutre', 18, 6, 0.6, -0.8], ['poutre', 30, 6, 0.6, 0], ['p', 2, 0, 4], ['p', 14, -0.8, 4], ['p', 26, 0, 4]]),
      T(20, { w: 7 }),
      T(34, { turn: 70, w: 5 }, [['p', 6, 1, 7]]),
      T(20, { cp: 1, w: 7 }, [['boost', 13, 0]]),
      T(8, { rise: 2, rampe: 1 }),
      T(17, { trou: 1, rise: -2 }, [['p', 3, 0, 5, 0, 3]]),
      T(46, {}, [['p', 28, 0, 4]]),
      T(30, { turn: -40, w: 2.6 }, [['p', 4, 0, 8]]),
      T(40, { cp: 1, w: 7 }, [['barre', 9, 0, 2.8, 2, 0], ['mob', 18, 0, 2.2, 1.8, 0], ['barre', 28, 0, 2.8, -2, 0], ['p', 12, 0, 2], ['p', 21, 0, 2]]),
    ],
  },
  {
    // Clin d'œil aux jeux de plateforme : formes à nous, aucun personnage ni logo existant
    nom: 'Les tuyaux', theme: 'tuyaux', look: 'jouet', w: 8, gravite: 30, grip: 7,
    troncons: [
      T(28, {}, [['p', 16, 0, 4]]),
      T(30, { turn: 30 }, [['p', 6, 0, 6, 2]]),
      T(36, { cp: 1 }, [['bloc', 9, -2.2, 1.7, 0.7], ['bloc', 20, 2.2, 1, 1, 1], ['bloc', 30, -2, 1, 1, 1], ['p', 8, 2, 2], ['p', 19, -2, 2], ['p', 29, 2, 2]]),
      T(16, { cp: 1 }, [['saut', 13.5, 0]]),
      T(5, { trou: 1 }, [['p', 0, 0, 3, 0, 2.2]]),
      T(28, {}, [['p', 14, 0, 4]]),
      // le gros tuyau vert
      T(14, { cp: 1, w: 7 }),
      T(96, { tunnel: 1, turn: 80, rise: -5, w: 7 }, [['p', 6, 0, 12, 1.5], ['p', 42, 1.5, 16, -1.5]]),
      T(18, { w: 8 }),
      T(34, { turn: -60 }, [['mob', 12, 0, 2.6, 1.2, 0], ['mob', 24, 0, 2.6, 1.3, 2], ['p', 15, 0, 3]]),
      T(16, { rise: 2 }), T(16, { rise: -2 }, [['p', 2, 0, 5]]),
      T(48, { cp: 1 }, [['roule', 4, 42, -2.2, 8, 0], ['roule', 4, 42, 2.2, 8, 0.5], ['p', 10, 0, 6]]),
      T(18, { cp: 1 }, [['saut', 15.5, 0]]),
      T(5, { trou: 1 }, [['p', 0, 0, 3, 0, 2.2]]),
      T(12, {}, [['saut', 9.5, 0]]),
      T(5, { trou: 1 }, [['p', 0, 0, 3, 0, 2.2]]),
      T(28, {}, [['q', 18, 0, 3]]),
      T(34, { turn: 50, w: 6, cp: 1 }, [['p', 6, 1, 7]]),
      T(38, { w: 8 }, [['bloc', 8, 0, 1, 1, 1], ['bloc', 19, -2.7, 1.2, 0.7], ['bloc', 19, 2.7, 1.2, 0.7], ['mob', 30, 0, 2.6, 1.5, 0], ['p', 16, 0, 3]]),
      T(36, { cp: 1 }, [['pilon', 10, -2, 1.8, 1, 1.9, 0], ['pilon', 10, 2, 1.8, 1, 1.9, Math.PI], ['pilon', 24, -2, 1.8, 1, 2.1, Math.PI], ['pilon', 24, 2, 1.8, 1, 2.1, 0], ['p', 14, 0, 3]]),
      T(14, { cp: 1 }),
      T(32, { trou: 1, w: 4 }, [['poutre', 8, 8, 0.7, 0.4], ['poutre', 24, 8, 0.7, -0.6], ['p', 2, 0.4, 6], ['p', 18, -0.6, 5]]),
      T(32, { w: 8 }, [['bumper', 10, -2.2], ['bumper', 10, 2.2], ['bumper', 18, 0], ['p', 12, 0, 2]]),
      T(32, { turn: -45, w: 3 }, [['p', 5, 0, 9]]),
      T(22, { cp: 1, w: 8 }, [['boost', 15, 0]]),
      T(8, { rise: 1.6, rampe: 1 }),
      T(8, { trou: 1, rise: -1.6 }, [['p', 2, 0, 3, 0, 2]]),
      T(36, {}, [['p', 18, 0, 4]]),
    ],
  },
  {
    nom: 'Les dinosaures', theme: 'dino', look: 'naturel', vite: 1.3, w: 8.5, gravite: 30, grip: 7,
    troncons: [
      // on part tout en haut, face au volcan
      T(36, { w: 10 }, [['p', 16, 0, 5]]),
      T(56, { turn: 40, rise: -10, w: 10 }, [['p', 8, 0, 9, 2]]),
      T(56, { turn: -60, rise: -10, w: 10 }, [['p', 6, 1, 9, -2]]),
      T(40, { turn: 20, rise: -6 }, [['boost', 8, 0], ['p', 14, 0, 6]]),
      T(34, { cp: 1 }, [['bloc', 10, -2.4, 1.7, 0.7], ['bloc', 22, 2.4, 1.7, 0.7], ['p', 8, 2, 3], ['p', 20, -2, 3]]),
      T(34, { turn: 30 }, [['mob', 12, 0, 2.6, 1.2, 0], ['mob', 24, 0, 2.6, 1.3, 2], ['p', 15, 0, 3]]),
      // sous le géant qui marche
      T(48, { cp: 1, w: 11 }, [['geant', 27], ['pilon', 19, -3.5, 1.5, 1.6, 1.5, 0.25], ['pilon', 19, 3.5, 1.5, 1.6, 1.5, 0.75], ['pilon', 35, -3.5, 1.5, 1.6, 1.5, 0], ['pilon', 35, 3.5, 1.5, 1.6, 1.5, 0.5], ['p', 17, 0, 5], ['p', 38, 0, 3]]),
      T(24, { cp: 1, w: 5.5 }, [['p', 8, 0, 4], ['boost', 21, 0]]),
      T(0, { loop: 8.5, w: 5.5 }, [['p', 5, 0, 18]]),
      T(18, { w: 5.5 }),
      T(34, { turn: -30, cp: 1, w: 8.5 }, [['p', 6, -1, 7, -1]]),
      T(50, {}, [['roule', 4, 42, -2.2, 7.5, 0], ['roule', 4, 42, 2.2, 7.5, 0.5], ['p', 10, 0, 7]]),
      // le canon tire la boule jusqu'à l'entrée du volcan, puis descente en spirale dans la cheminée
      T(16, { cp: 1, w: 7 }, [['p', 5, 0, 3]]),
      T(84, { canon: 16, rise: 27, w: 7 }, [['p', 12, 0, 26]]),
      T(38, { w: 9.5 }, [['p', 14, 0, 6]]),
      T(48, { cp: 1 }, [['p', 6, 0, 8]]),
      T(260, { turn: 720, spirale: 1, rise: -27, w: 9 }, [['volcan', 0], ['p', 12, 0, 9, 1.8], ['p', 46, 1.8, 9, -1.5], ['p', 84, -1.5, 9, 1.5], ['p', 126, 1.5, 9, -1.5], ['p', 166, -1.5, 9, 1.5], ['p', 208, 1.5, 12, 0]]),
      T(112, { cp: 1 }, [['p', 6, 0, 22]]),
      T(36, { cp: 1 }, [['pend', 11, 1.8, 0], ['pend', 23, 1.9, 1.6], ['p', 14, 0, 3]]),
      T(34, { turn: -50 }, [['p', 6, -1, 7, -1]]),
      T(8, { cp: 1 }),
      T(28, { trou: 1, w: 4 }, [['poutre', 7, 7, 0.8, 0.3], ['poutre', 21, 7, 0.8, -0.4], ['p', 2, 0.3, 5], ['p', 16, -0.4, 5]]),
      T(40, { cp: 1 }, [['barre', 11, 0, 3, 1.7, 0], ['mob', 22, 0, 2.6, 1.5, 0], ['bloc', 33, 0, 1.6, 0.7], ['p', 15, 0, 2], ['p', 26, 0, 2]]),
    ],
  },
  {
    // Tuiles magnétiques transparentes : une grande construction en zigzag, qu'on voit de loin au départ
    nom: 'Les aimants', theme: 'aimants', look: 'tuile', vue: 1, w: 8, gravite: 30, grip: 7,
    troncons: [
      T(28, {}, [['p', 16, 0, 4]]),
      T(38, { rise: -5 }, [['p', 6, 0, 11, 1.5]]),
      T(52, { turn: 180, spirale: 1, rise: -3 }, [['p', 8, 1, 14, 1]]),
      // les tuiles volent et se collent devant la boule
      T(18, { cp: 1, w: 7 }, [['p', 6, 0, 3]]),
      T(48, { aimant: 1, w: 7 }, [['p', 4, 0, 16]]),
      T(14, {}),
      T(52, { turn: -180, spirale: 1, rise: -4, cp: 1 }, [['p', 8, -1, 14, -1]]),
      // le tube transparent du circuit à billes
      T(10, { w: 7 }),
      T(56, { tunnel: 1, rise: -9, w: 7 }, [['p', 6, 0, 18]]),
      T(14, { cp: 1 }),
      T(52, { turn: 180, spirale: 1, rise: -3 }, [['p', 8, 1, 14, 1]]),
      T(76, { cp: 1 }, [['bloc', 10, -2, 1.3, 1.3], ['mob', 22, 0, 2.5, 1.2, 0], ['bloc', 34, 2, 1.3, 1.3], ['mob', 46, 0, 2.5, 1.4, 2], ['bloc', 58, -2.2, 1.3, 1.3], ['bloc', 58, 2.2, 1.3, 1.3], ['p', 9, 2, 2], ['p', 33, -2, 2], ['p', 56, 0, 4]]),
      T(52, { turn: -180, spirale: 1, rise: -4, cp: 1 }, [['p', 8, -1, 14, -1]]),
      // deuxième route aimantée, en pente et plus étroite
      T(14, { w: 5.5, cp: 1 }, [['boost', 9, 0]]),
      T(56, { aimant: 1, w: 5.5, rise: -5 }, [['p', 4, -1, 9, 1], ['p', 28, 1, 9, -1]]),
      T(12, {}),
      T(52, { turn: 180, spirale: 1, rise: -3, cp: 1 }, [['p', 8, 1, 14, 1]]),
      T(48, {}, [['bumper', 10, -2], ['bumper', 10, 2], ['bumper', 19, 0], ['barre', 32, 0, 2.9, 1.5, 0], ['p', 13, 0, 2], ['p', 38, 0, 3]]),
    ],
  },
  {
    // Briques à plots : escaliers géants et murs à casser, avec un très grand mur pour finir
    nom: 'Les briques', theme: 'briques', look: 'brique', w: 8, gravite: 30, grip: 7,
    troncons: [
      T(28, {}, [['p', 16, 0, 4]]),
      T(45, { marches: 9, rise: -9 }, [['p', 4, 0, 16]]),
      T(20, { cp: 1 }, [['p', 6, 0, 3]]),
      T(34, { turn: 50 }, [['p', 8, 1, 7, 1]]),
      T(40, { cp: 1 }, [['mur', 14, 4], ['mur', 31, 4], ['p', 4, 0, 3], ['p', 20, 0, 3]]),
      T(32, { turn: -60 }, [['p', 8, -1, 6, -1]]),
      T(56, { cp: 1 }, [['roule', 6, 48, -2, 8, 0], ['roule', 6, 48, 2, 8, 0.5], ['p', 10, 0, 6], ['p', 34, 0, 5]]),
      T(16, { cp: 1 }),
      T(40, { marches: 8, rise: -8, w: 7 }, [['p', 4, 0, 14]]),
      T(20, {}, [['mur', 12, 5]]),
      T(34, { turn: 65, cp: 1 }, [['p', 8, 1, 7, 1]]),
      T(44, {}, [['mob', 10, 0, 2.6, 1.3, 0], ['pilon', 22, -2, 1.8, 1, 1.9, 0], ['pilon', 22, 2, 1.8, 1, 1.9, Math.PI], ['mob', 34, 0, 2.6, 1.5, 1.5], ['p', 26, 0, 2]]),
      T(12, { cp: 1 }),
      T(24, { trou: 1, w: 4 }, [['poutre', 6, 6, 0.9, 0.6], ['poutre', 18, 6, 0.9, -0.6], ['p', 2, 0.6, 4], ['p', 14, -0.6, 4]]),
      T(28, { w: 8 }, [['mur', 16, 5]]),
      T(34, { turn: -50, w: 5 }, [['p', 6, -0.5, 9, -0.5]]),
      T(18, { cp: 1, w: 8 }, [['boost', 11, 0]]),
      T(8, { rise: 1.8, rampe: 1 }),
      T(9, { trou: 1, rise: -1.8 }, [['p', 2, 0, 3, 0, 2]]),
      T(30, {}, [['p', 14, 0, 4]]),
      T(30, { marches: 6, rise: -6, cp: 1 }, [['p', 4, 0, 10]]),
      // le grand final
      T(52, { cp: 1 }, [['mur', 12, 4], ['mur', 26, 5], ['boost', 34, 0], ['mur', 45, 8, 1], ['p', 16, 0, 3]]),
    ],
  },
  {
    // Tout en cubes : promenade en wagonnet dans une mine à cristaux, et routes qui s'effondrent derrière la boule
    nom: 'Les cubes', theme: 'cubes', look: 'cube', w: 8, gravite: 30, grip: 7,
    troncons: [
      T(30, {}, [['p', 14, 0, 5]]),
      T(40, { turn: 45 }, [['mob', 20, 0, 2.4, 1.2, 0], ['p', 6, 1, 4, 1], ['p', 28, -1, 4, -1]]),
      T(36, { cp: 1, fragile: 1, w: 6 }, [['p', 4, 0, 12]]),
      T(36, { turn: -50, rise: 4 }, [['bloc', 12, -2.4, 1, 1], ['bloc', 24, 2.4, 1, 1], ['p', 8, 1, 3], ['p', 20, -1, 3]]),
      T(46, { cp: 1 }, [['roule', 6, 38, -2, 7, 0], ['roule', 6, 38, 2, 7, 0.5], ['p', 12, 0, 8]]),
      T(16, { cp: 1 }, [['p', 4, 0, 4]]),
      // la mine
      T(44, { wagon: 1, tunnel: 1, rise: -11, w: 7 }, [['p', 12, 0, 12, 0, 0.6]]),
      T(48, { wagon: 1, tunnel: 1, turn: 75, rise: 3, w: 7 }, [['p', 6, 0, 14, 0, 0.6]]),
      T(40, { wagon: 1, tunnel: 1, rise: -13, w: 7 }, [['p', 6, 0, 12, 0, 0.6]]),
      T(56, { wagon: 1, tunnel: 1, turn: -100, rise: 5, w: 7 }, [['p', 6, 0, 16, 0, 0.6]]),
      T(40, { wagon: 1, tunnel: 1, rise: -8, w: 7 }, [['p', 6, 0, 10, 0, 0.6]]),
      T(28, { cp: 1 }, [['p', 12, 0, 4]]),
      T(40, { turn: 60, w: 6, fragile: 1 }, [['p', 4, 0.8, 13, 0.8]]),
      T(48, { cp: 1 }, [['mob', 12, -1.6, 1.4, 1.6, 0], ['mob', 24, 1.6, 1.4, 1.6, 1], ['mob', 36, 0, 2.4, 1.4, 2], ['p', 16, 1, 3], ['p', 28, -1, 3]]),
      T(24, { trou: 1, w: 4, cp: 1 }, [['poutre', 6, 6, 1, 0], ['poutre', 18, 6, 1, 0], ['p', 3, 0, 8]]),
      T(32, { turn: -45 }, [['bloc', 16, 0, 1.2, 1], ['p', 6, -1.5, 3, -2.2], ['p', 20, 2, 3, 1]]),
      // tout s'écroule : foncer !
      T(18, { cp: 1 }, [['boost', 10, 0]]),
      T(64, { fragile: 1, w: 7 }, [['p', 4, 0, 6], ['boost', 24, 0], ['p', 32, 0, 6, 1.5], ['boost', 50, 0]]),
      T(16, {}, [['p', 4, 0, 3]]),
    ],
  },
  {
    // Ville des super-héros, la nuit : de toit en toit au bout d'un fil de toile, et ponts de toile qui font rebondir
    nom: 'Les super-héros', theme: 'heros', look: 'heros', w: 8, gravite: 30, grip: 7,
    troncons: [
      T(30, {}, [['p', 14, 0, 5]]),
      T(36, { turn: 40 }, [['bloc', 14, -2.4, 1, 1], ['bloc', 26, 2.4, 1, 1], ['p', 10, 1, 3], ['p', 22, -1, 3]]),
      T(18, { cp: 1 }, [['p', 4, 0, 4]]),
      // premier balancier
      T(46, { canon: -7, fil: 1, rise: -3 }, [['p', 3, 0, 17]]),
      T(30, { cp: 1 }, [['mob', 18, 0, 2.4, 1.3, 0], ['p', 6, 0, 3]]),
      T(40, { toile: 1, w: 9 }, [['p', 3, 0, 15, 0, 1]]),
      T(38, { turn: -60, cp: 1 }, [['p', 8, -1, 9, -1]]),
      T(48, { cp: 1 }, [['roule', 6, 40, -2, 7, 0], ['roule', 6, 40, 2, 7, 0.5], ['p', 12, 0, 8]]),
      T(14, { cp: 1 }, [['saut', 11.5, 0]]),
      T(11, { trou: 1, rise: -2 }, [['p', 1, 0, 4, 0, 2.6]]),
      T(28, {}, [['bloc', 18, 0, 1.4, 1], ['p', 12, 2.6, 5, 2.6]]),
      T(52, { canon: -9, fil: 1, rise: -5 }, [['p', 3, 0, 19]]),
      T(24, { cp: 1 }),
      T(56, { toile: 1, w: 9, turn: 60 }, [['p', 3, 0, 22, 0, 1]]),
      T(44, { cp: 1 }, [['mob', 10, -1.6, 1.4, 1.6, 0], ['mob', 21, 1.6, 1.4, 1.6, 1], ['mob', 33, 0, 2.4, 1.4, 2], ['p', 14, 1, 3], ['p', 25, -1, 3]]),
      T(36, { turn: -50, w: 5 }, [['p', 6, -0.5, 10, -0.5]]),
      // le grand final : trois balanciers à la suite
      T(18, { cp: 1 }, [['p', 4, 0, 4]]),
      T(46, { canon: -7, fil: 1, rise: -3 }, [['p', 3, 0, 17]]),
      T(15, { cp: 1 }),
      T(50, { canon: -9, fil: 1, rise: -4 }, [['p', 3, 0, 18]]),
      T(15, { cp: 1 }),
      T(56, { canon: -11, fil: 1, rise: -5 }, [['p', 3, 0, 21]]),
      T(24, { cp: 1 }, [['p', 8, 0, 4]]),
    ],
  },
  {
    // Concert géant : la foule porte la boule, des dalles jouent la mélodie, la route bat en rythme
    nom: 'Le concert', theme: 'concert', look: 'concert', w: 8, gravite: 30, grip: 7,
    troncons: [
      T(30, {}, [['p', 14, 0, 5]]),
      T(46, { cp: 1 }, [['note', 6, 0], ['note', 11, 1.5], ['note', 16, 2.5], ['note', 21, 1], ['note', 26, -1], ['note', 31, -2.5], ['note', 36, -1.5], ['note', 41, 0]]),
      T(40, { turn: 45, cp: 1 }, [['mob', 14, -1.4, 1.5, 1.4, 0], ['mob', 28, 1.4, 1.5, 1.4, 1], ['p', 6, 1, 3], ['p', 18, -1, 3]]),
      // la foule
      T(46, { foule: 1, w: 9, cp: 1 }, [['p', 4, 0, 16, 0, 0.4]]),
      T(36, { turn: -60, cp: 1, rise: 3 }, [['p', 8, -1, 8, -1]]),
      T(48, { cp: 1 }, [['roule', 6, 40, -2, 7, 0], ['roule', 6, 40, 2, 7, 0.5], ['p', 12, 0, 8]]),
      T(46, { cp: 1 }, [['note', 6, -2], ['note', 11, -2], ['bloc', 13.5, 1.6, 1, 1], ['note', 17, 0], ['note', 22, 2], ['note', 27, 2], ['bloc', 29, -1.6, 1, 1], ['note', 32, 0], ['note', 37, -1.5], ['note', 42, 0]]),
      T(40, { turn: 50, rise: 5 }, [['barre', 20, 0, 2.8, 1.4, 0], ['p', 6, 1, 4, 1], ['p', 27, 0, 4]]),
      T(40, { rise: -10, cp: 1 }, [['p', 4, 0, 14]]),
      T(56, { foule: 1, w: 9, turn: -65, cp: 1 }, [['p', 4, 0, 20, 0, 0.4]]),
      T(48, { cp: 1 }, [['mob', 10, 0, 2.6, 1.5, 0], ['mob', 22, -1.6, 1.4, 1.7, 1], ['mob', 22, 1.8, 1.2, 1.7, 1], ['mob', 36, 0, 2.6, 1.6, 2], ['p', 14, 0, 2], ['p', 27, 0, 3]]),
      T(34, { turn: 40, w: 5, cp: 1 }, [['p', 6, 0.5, 9, 0.5]]),
      // vers la grande scène : seize notes et les feux d'artifice
      T(16, { cp: 1, w: 8 }, [['boost', 10, 0]]),
      T(72, {}, [0, 1.5, 2.5, 1.5, 0, -1.5, -2.5, -1.5, 0, 1.5, 2.5, 1.5, 0, -1.5, -1, 0].map((u, i) => ['note', 3 + i * 4.4, u])),
      T(30, { foule: 1, w: 9, cp: 1 }, [['p', 4, 0, 10, 0, 0.4]]),
      T(14, { cp: 1 }),
    ],
  },
];
