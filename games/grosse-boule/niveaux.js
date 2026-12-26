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
//     ['pont', s, demiLongueur, demiLargeur, amplitude, vitesse, phase]   plateforme mobile sur un trou
const T = (len, o = {}, objs = []) => ({ len, ...o, objs });

export const NIVEAUX = [
  {
    nom: 'Le jardin', theme: 'jardin', look: 'jouet', w: 9, gravite: 24, grip: 6,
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
      T(30, { turn: -30, rise: -2, cp: 1 }, [['mob', 18, 0, 2.6, 1.1, 0], ['p', 6, 0, 3]]),
      T(24, {}, [['q', 14, -2, 2], ['q', 14, 2, 2]]),
    ],
  },
  {
    nom: 'La plage', theme: 'plage', look: 'papier', w: 8, gravite: 24, grip: 6,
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
      T(18, { cp: 1, w: 8 }, [['boost', 11, 0]]),
      T(8, { rise: 1.8, rampe: 1 }),
      T(9, { trou: 1, rise: -1.8 }, [['p', 2, 0, 3, 0, 2]]),
      T(34, {}, [['q', 24, 0, 3]]),
    ],
  },
  {
    nom: 'Le chantier', theme: 'chantier', look: 'jouet', w: 7.5, gravite: 24, grip: 6,
    troncons: [
      T(28, {}, [['p', 16, 0, 4]]),
      T(28, {}, [['pend', 10, 1.5, 0], ['pend', 21, 1.5, 1.6], ['p', 13, 0, 3]]),
      T(30, { turn: 45 }, [['p', 6, 1, 6]]),
      T(28, { cp: 1 }, [['barre', 14, 0, 2.9, 1.3, 0], ['p', 5, -2.6, 2], ['p', 20, 2.6, 2]]),
      T(10, { rise: 1.5 }), T(26, { w: 3.6 }, [['p', 4, 0, 7]]),
      T(28, { turn: -50, cp: 1, rise: -1.5 }, [['p', 6, -1, 5]]),
      T(38, {}, [['bloc', 8, -1.9, 1.7, 0.8], ['pend', 17, 1.7, 0], ['bloc', 26, 1.9, 1.7, 0.8], ['p', 6, 2, 3], ['p', 24, -2, 3]]),
      T(16, { cp: 1 }),
      T(12, { trou: 1 }, [['pont', 6, 6, 1.8, 2, 0.9, 0], ['p', 3, 0, 2]]),
      T(28, {}, [['p', 8, 0, 4]]),
      T(32, { turn: 40 }, [['mob', 16, 0, 2.4, 1.6, 0], ['p', 21, 0, 3]]),
      T(40, { cp: 1 }, [['barre', 10, 0, 2.9, 1.6, 0], ['pend', 21, 1.9, 0], ['pend', 29, 1.9, 1.6], ['p', 14, 0, 2], ['p', 24, 0, 2]]),
    ],
  },
  {
    nom: 'La banquise', theme: 'banquise', look: 'papier', w: 9, gravite: 24, grip: 1.9,
    troncons: [
      T(30, {}, [['p', 16, 0, 4]]),
      T(36, { turn: 40 }, [['p', 8, 1, 6, 2]]),
      T(34, { cp: 1 }, [['mob', 12, 0, 3, 1, 0], ['mob', 24, 0, 3, 1.1, 2], ['p', 16, 0, 3]]),
      T(56, { rise: 5 }, [['roule', 6, 48, -2.4, 7, 0], ['roule', 6, 48, 2.4, 7, 0.5], ['p', 10, 0, 6, 0]]),
      T(36, { turn: -50, cp: 1 }, [['p', 8, -1, 6, -2]]),
      T(40, {}, [['bloc', 10, -2.7, 1.6, 0.9], ['bloc', 21, 2.2, 1.6, 0.9], ['bloc', 32, -2.2, 1.6, 0.9], ['p', 9, 2, 2], ['p', 20, -2.2, 2], ['p', 31, 2, 2]]),
      T(36, { rise: -5 }, [['boost', 5, 0], ['p', 12, 0, 6]]),
      T(30, { cp: 1 }, [['q', 18, 0, 4]]),
      T(38, { turn: 55, w: 7 }, [['p', 8, 1, 7, 1]]),
      T(42, { cp: 1, rise: 3 }, [['roule', 4, 36, 0, 6, 0], ['p', 8, -2.4, 4], ['p', 24, 2.4, 4]]),
      T(20, { rise: -1 }, [['boost', 13, 0]]),
      T(8, { rise: 1.6, rampe: 1 }),
      T(8, { trou: 1, rise: -2 }, [['p', 1, 0, 3, 0, 2]]),
      T(32, { w: 9 }, [['p', 16, 0, 4]]),
    ],
  },
  {
    nom: "L'espace", theme: 'espace', look: 'neon', w: 7, gravite: 14, grip: 5,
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
      T(34, { turn: 70, w: 5 }, [['p', 6, 1, 7]]),
      T(20, { cp: 1, w: 7 }, [['boost', 13, 0]]),
      T(8, { rise: 2, rampe: 1 }),
      T(17, { trou: 1, rise: -2 }, [['p', 3, 0, 5, 0, 3]]),
      T(46, {}, [['p', 28, 0, 4]]),
      T(30, { turn: -40, w: 3.8 }, [['p', 4, 0, 8]]),
      T(40, { cp: 1, w: 7 }, [['barre', 9, 0, 2.8, 2, 0], ['mob', 18, 0, 2.2, 1.8, 0], ['barre', 28, 0, 2.8, -2, 0], ['p', 12, 0, 2], ['p', 21, 0, 2]]),
    ],
  },
  {
    // Clin d'œil aux jeux de plateforme : formes à nous, aucun personnage ni logo existant
    nom: 'Les tuyaux', theme: 'tuyaux', look: 'jouet', w: 8, gravite: 24, grip: 6,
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
      T(20, { cp: 1 }, [['boost', 13, 0]]),
      T(8, { rise: 1.6, rampe: 1 }),
      T(8, { trou: 1, rise: -1.6 }, [['p', 2, 0, 3, 0, 2]]),
      T(36, {}, [['p', 18, 0, 4]]),
    ],
  },
];
