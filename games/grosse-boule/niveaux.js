// Les 6 niveaux : une suite de tronçons de piste, avec leurs objets.
//
// T(longueur, options, objets)
//   options : turn (degrés, + = droite), rise (dénivelé), w (largeur), cp (point de passage),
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
//     ['pont', s, demiLongueur, demiLargeur, amplitude, vitesse, phase]   plateforme mobile sur un trou
const T = (len, o = {}, objs = []) => ({ len, ...o, objs });

export const NIVEAUX = [
  {
    nom: 'Le jardin', theme: 'jardin', look: 'naturel', w: 9, gravite: 30, grip: 7,
    troncons: [
      T(26, {}, [['p', 16, 0, 4]]),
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
      T(32, { cp: 1 }, [['mob', 8, 0, 2.7, 1.5, 0], ['mob', 16, 0, 2.7, 1.5, 1.6], ['mob', 24, 0, 2.7, 1.5, 3.2], ['p', 10, 0, 2], ['p', 18, 0, 2]]),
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
      T(28, {}, [['p', 16, 0, 4]]),
      T(28, {}, [['pend', 10, 1.5, 0], ['pend', 21, 1.5, 1.6], ['p', 13, 0, 3]]),
      T(30, { turn: 45 }, [['p', 6, 1, 6]]),
      T(28, { cp: 1 }, [['barre', 14, 0, 2.9, 1.3, 0], ['p', 5, -2.6, 2], ['p', 20, 2.6, 2]]),
      T(10, { rise: 1.5 }), T(28, { w: 2.2 }, [['p', 4, 0, 7]]),
      T(28, { turn: -50, cp: 1, rise: -1.5 }, [['p', 6, -1, 5]]),
      T(38, {}, [['bloc', 8, -1.9, 1.7, 0.8], ['pend', 17, 1.7, 0], ['bloc', 26, 1.9, 1.7, 0.8], ['p', 6, 2, 3], ['p', 24, -2, 3]]),
      T(16, { cp: 1 }),
      T(12, { trou: 1 }, [['pont', 6, 6, 1.8, 2, 0.9, 0], ['p', 3, 0, 2]]),
      T(28, {}, [['p', 8, 0, 4]]),
      T(40, { cp: 1 }, [['pilon', 11, -1.9, 1.7, 1, 1.9, 0], ['pilon', 11, 1.9, 1.7, 1, 1.9, Math.PI], ['pilon', 26, -1.9, 1.7, 1, 1.9, Math.PI], ['pilon', 26, 1.9, 1.7, 1, 1.9, 0], ['p', 15, 0, 4]]),
      T(14, { cp: 1 }),
      T(30, { trou: 1, w: 4 }, [['poutre', 5, 5, 0.65, 0], ['poutre', 15, 5, 0.65, 0.9], ['poutre', 25, 5, 0.65, 0], ['p', 2, 0, 3], ['p', 12, 0.9, 3], ['p', 22, 0, 3]]),
      T(24, { w: 7.5 }),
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
];
