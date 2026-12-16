// Douze bêtes de plus, même style griffonné que betes.js (indices 6 à 17). Les outils de dessin viennent de betes.js.
// 6 Mollo (paresseux), 7 Octave (pieuvre), 8 Paprika (panda roux), 9 Biquette (chèvre naine), 10 Pâquerette (vache naine),
// 11 Crumble (petit poney), 12 Bandit (raton laveur), 13 Mirette (taupe), 14 Couac (canard), 15 Carlos (lama),
// 16 Pirouette (chauve-souris), 17 Turbo (escargot)
export function betesSuite({ rond, lisse, remplir, ligne, poil, yeux, patte, pied, pansement, couture, moustaches, NOIR, BLANC, LANGUE, OCRE }) {
  const bord = (c, p, k, w = 1.5) => { remplir(c, p, k); c.lineWidth = w; c.strokeStyle = NOIR; c.stroke(p); };
  const dent = (c, x, y, h = 7) => { c.fillStyle = BLANC; c.strokeStyle = NOIR; c.lineWidth = 1.1; c.beginPath(); c.roundRect(x, y, 4, h, 1); c.fill(); c.stroke(); };
  const sabot = (c, x, y) => remplir(c, lisse([[x - 4, y, 1], [x - 3, y - 6, 1], [x + 3, y - 6, 1], [x + 4, y, 1]]), NOIR);
  const jambes = (c, k, l) => { for (const [x, d] of l) { patte(c, [[x, -22], [x + d + 1, -12], [x + d, -2]], k, 3.4); sabot(c, x + d, 1); } };
  const PARESSE = ['#a3927a', '#665840', '#c9ba9e'], MAUVE = ['#b8687c', '#74384c', '#dc9ba8'], PANDA = ['#b24f2a', '#65281a', '#da8a4c'], CHEVRE = ['#e2d6c2', '#9c8c74', '#fbf4e6'],
    VACHE = ['#ece4d6', '#a0948a', '#ffffff'], PONEY = ['#bd8f62', '#7d5636', '#dbb488'], CRIN = ['#e58f9c', '#a85468', '#f7bcc2'], CENDRE = ['#8c8d94', '#54555e', '#b6b7bd'],
    TAUPE = ['#4c4552', '#2b2630', '#736a7c'], COLVERT = ['#4b7f62', '#2c5240', '#7cad88'], PLUME = ['#b09a7c', '#72604a', '#d4c2a4'], LAMA = ['#e4cda4', '#a88c60', '#f8e9cb'], NUIT = ['#6b5468', '#3f2e40', '#957c92'], LIMACE = ['#c4a86c', '#80683a', '#e2cc98'];
  const TETES = [
    (c) => { // paresseux : bandeau sombre, paupières lourdes, sourire de sieste
      poil(c, [[-24, 4], [-20, -12], [-4, -20], [14, -16], [22, 0], [15, 14], [-2, 19], [-18, 15]], PARESSE, 8, 101);
      poil(c, [[-22, 4], [-16, -9], [-2, -11], [8, -3], [4, 11], [-12, 14]], ['#e6d6b8', '#b5a07c', '#f5ead2'], 2.5, 102);
      for (const [x, a] of [[-15, 0.5], [4, -0.5]]) remplir(c, rond(x, -1, 8, 5, a), '#6b5740');
      yeux(c, -5, -3, 7, { p: [[-0.1, 0.5], [-0.1, 0.5]] });
      for (const [x, r] of [[-11.5, 7.6], [1.5, 6.6]]) { c.save(); c.beginPath(); c.rect(x - 9, -14, 18, 10.5); c.clip(); remplir(c, rond(x, -2.4, r, r), PARESSE[0]); c.restore(); ligne(c, [[x - r, -3.6], [x + r, -3.2]], NOIR, 1.6); }
      remplir(c, rond(-13, 6, 4.6, 3.2), NOIR); ligne(c, [[-21, 8], [-12, 12.5], [0, 8]], NOIR, 1.5);
      ligne(c, [[12, -18], [16, -27]], '#58803e', 1.6); remplir(c, rond(13, -25, 5, 2.6, 0.7), '#7da04e'); remplir(c, rond(20, -28, 5, 2.6, -0.5), '#7da04e');
    },
    (c) => { // pieuvre : front immense, monocle, bouche en rond
      poil(c, [[-21, 12], [-25, -6], [-14, -27], [6, -31], [22, -18], [21, 4], [14, 16], [-8, 18]], MAUVE, 0, 103, 1.5);
      for (const [x, y, r] of [[8, -22, 3], [15, -13, 2.2], [-8, -24, 2], [16, 0, 1.8]]) { remplir(c, rond(x, y, r), MAUVE[2]); c.lineWidth = 0.8; c.strokeStyle = MAUVE[1]; c.stroke(rond(x, y, r)); }
      yeux(c, -6, -5, 8.5, { p: [[-0.2, 0.2], [0.3, -0.1]] }); c.lineWidth = 2.2; c.strokeStyle = OCRE; c.stroke(rond(2, -4, 9.6)); ligne(c, [[10, 1], [15, 10], [12, 20]], OCRE, 1.2);
      bord(c, rond(-11, 11, 4, 3.4), '#5a2438');
    },
    (c) => { // panda roux : masque blanc, oreilles bordées, petite langue
      for (const p of [[[-15, -10], [-21, -27], [-5, -17]], [[6, -15], [18, -27], [19, -7]]]) { poil(c, p, ['#f0e2cc', '#b59c7c', '#ffffff'], 4, 104); }
      remplir(c, lisse([[-14, -12], [-17, -22], [-8, -15]]), PANDA[1]); remplir(c, lisse([[9, -13], [16, -22], [16, -9]]), PANDA[1]);
      poil(c, [[-26, 7], [-19, -9], [-5, -18], [10, -16], [22, -1], [16, 13], [-1, 18], [-18, 15]], PANDA, 5.5, 105);
      poil(c, [[-26, 8], [-17, 3], [-5, 5], [-3, 13], [-14, 16]], ['#f5e8d2', '#c9ae8a', '#ffffff'], 2, 106); poil(c, [[8, 3], [18, 1], [14, 12], [6, 12]], ['#f5e8d2', '#c9ae8a', '#ffffff'], 2.5, 107);
      for (const [x, a] of [[-14, 0.5], [5, -0.5]]) remplir(c, rond(x, -13, 4.5, 2.2, a), '#f5e8d2');
      remplir(c, rond(-25, 5, 4, 3), NOIR); ligne(c, [[-25, 9], [-16, 12], [-7, 9]], NOIR, 1.5); remplir(c, lisse([[-17, 11], [-12, 11], [-13, 17], [-16, 17]]), LANGUE);
      yeux(c, -4, -4, 8, { p: [[-0.35, 0.35], [-0.3, 0.1]] }); moustaches(c, -9, 10);
    },
    (c) => { // chèvre naine : pupilles en fente, barbiche, brin d'herbe
      for (const l of [[[0, -14], [2, -26], [11, -32]], [[10, -13], [15, -23], [24, -26]]]) { ligne(c, l, NOIR, 6); ligne(c, l, '#b59a70', 3.6); }
      poil(c, [[12, -9], [30, -6], [34, 4], [18, 1]], CHEVRE, 3, 108); poil(c, [[-14, 14], [-6, 15], [-7, 30], [-11, 25]], CHEVRE, 4, 109);
      poil(c, [[-31, 9], [-19, -1], [-9, -15], [8, -16], [19, -3], [13, 11], [-4, 16], [-22, 18]], CHEVRE, 3.5, 110); poil(c, [[2, -16], [12, -14], [17, -2], [8, -1]], ['#8a6a4c', '#5c4430', '#b08c68'], 3, 111);
      for (const x of [-28, -23]) remplir(c, rond(x, 7, 1.1, 1.5), NOIR); ligne(c, [[-29, 13], [-20, 14], [-9, 10]], NOIR, 1.5);
      for (const [x, r] of [[2, 7.2], [-12, 8.2]]) { bord(c, rond(x, -5, r), '#f0d98c', 1.7); c.fillStyle = NOIR; c.beginPath(); c.roundRect(x - r * 0.55, -5.5 + (x > 0 ? -1.5 : 1.5), r * 1.1, 2.6, 1.2); c.fill(); }
      ligne(c, [[-27, 14], [-36, 11], [-41, 15]], '#58803e', 1.8); bord(c, rond(-42, 15, 3.4), '#fbf6ea', 1); remplir(c, rond(-42, 15, 1.4), OCRE);
    },
    (c) => { // vache naine : gros mufle rose, une tache sur l'œil, marguerite
      for (const l of [[[-5, -15], [-12, -22], [-9, -28]], [[9, -15], [17, -21], [15, -28]]]) { ligne(c, l, NOIR, 6); ligne(c, l, '#d9c79c', 3.6); }
      poil(c, [[14, -11], [31, -13], [33, -3], [18, -2]], VACHE, 3, 112);
      poil(c, [[-24, 6], [-17, -10], [-5, -18], [10, -17], [20, -3], [15, 12], [-2, 17], [-18, 14]], VACHE, 3.5, 113); poil(c, [[-2, -13], [9, -15], [15, -4], [9, 5], [-2, 2]], ['#4b4046', '#2b2429', '#6f6269'], 2, 114);
      poil(c, [[-4, -17], [8, -17], [5, -8], [-2, -5]], ['#8a6a4c', '#5c4430', '#b08c68'], 5, 115);
      poil(c, [[-33, 9], [-24, 0], [-10, 2], [-6, 11], [-15, 19], [-28, 18]], ['#e3a3a0', '#a8686a', '#f5c6c0'], 0, 116); for (const x of [-27, -18]) remplir(c, rond(x, 7, 1.8, 2.4), NOIR); ligne(c, [[-29, 13], [-19, 15.5], [-10, 12]], NOIR, 1.5);
      yeux(c, -6, -6, 7.8, { p: [[0.3, 0.25], [-0.4, 0.1]] });
      for (let i = 0; i < 6; i++) bord(c, rond(17 + Math.cos(i * 1.05) * 4.4, -16 + Math.sin(i * 1.05) * 4.4, 2.6), BLANC, 0.8); remplir(c, rond(17, -16, 2.7), OCRE);
    },
    (c) => { // petit poney : mèche rose sur l'œil, long nez, grandes dents
      poil(c, [[0, -13], [2, -27], [9, -23], [11, -11]], PONEY, 3, 117); poil(c, [[8, -18], [22, -18], [32, 4], [26, 24], [18, 12], [12, -4]], CRIN, 8, 118);
      poil(c, [[-34, 10], [-21, -1], [-10, -15], [8, -16], [17, -2], [12, 12], [-4, 14], [-24, 20]], PONEY, 2.6, 119); remplir(c, lisse([[-33, 10], [-25, 3], [-18, 8], [-18, 17], [-27, 19]]), '#e6cba6');
      for (const x of [-30, -25]) remplir(c, rond(x, 8, 1.3, 1.8), NOIR); for (const x of [-29, -25]) dent(c, x, 13.5, 5.5); ligne(c, [[-32, 13], [-24, 14], [-13, 10]], NOIR, 1.5);
      yeux(c, -6, -4, 8.2, { p: [[-0.4, 0.1], [0.35, 0.3]] }); poil(c, [[-2, -20], [10, -19], [8, -4], [2, -2], [-5, -10]], CRIN, 6, 120);
    },
    (c) => { // raton laveur : masque de voleur, oreille percée d'un anneau
      for (const p of [[[-14, -10], [-18, -25], [-5, -16]], [[5, -15], [16, -26], [19, -8]]]) poil(c, p, CENDRE, 3.5, 121);
      poil(c, [[-27, 8], [-18, -8], [-5, -17], [10, -16], [22, -1], [16, 13], [-1, 17], [-18, 15]], CENDRE, 5, 122);
      poil(c, [[-23, 3], [-16, -9], [-2, -8], [12, -8], [17, 2], [4, 4], [-10, 4]], ['#3d3a44', '#232129', '#5f5b68'], 2.5, 123); remplir(c, lisse([[-28, 8], [-18, 5], [-6, 7], [-8, 14], [-20, 15]]), '#ece5da');
      remplir(c, rond(-27, 6, 4.2, 3.4), NOIR); ligne(c, [[-26, 11], [-16, 13], [-7, 8]], NOIR, 1.5); dent(c, -14, 12, 4);
      yeux(c, -4, -4, 8, { p: [[0.4, -0.1], [0.4, -0.1]] }); moustaches(c, -10, 10); c.lineWidth = 2; c.strokeStyle = OCRE; c.stroke(rond(20, -16, 3.4));
    },
    (c) => { // taupe : lunettes épaisses, nez en étoile rose, casque de chantier
      poil(c, [[-27, 7], [-17, -6], [-4, -14], [12, -13], [22, 1], [15, 14], [-2, 18], [-18, 15]], TAUPE, 3.5, 124);
      for (let i = 0; i < 7; i++) ligne(c, [[-29, 6], [-29 + Math.cos(i * 0.9) * 7, 6 + Math.sin(i * 0.9) * 7]], '#e391a0', 2.6); remplir(c, rond(-29, 6, 4), '#d9727e'); ligne(c, [[-20, 12], [-12, 13.5], [-4, 10]], NOIR, 1.6); ligne(c, [[-19, 11.6], [-12, 13], [-5, 10]], '#8d8592', 0.9);
      for (const [x, r] of [[3, 8], [-12, 9]]) { bord(c, rond(x, -2, r), '#cfe3e4', 2.6); remplir(c, rond(x - 1, -1, 1.5), NOIR); c.globalAlpha = 0.8; ligne(c, [[x - 4, -6], [x + 1, -8]], '#ffffff', 1.8); c.globalAlpha = 1; } ligne(c, [[11, -3], [20, -1]], NOIR, 2.2);
      bord(c, lisse([[-14, -12, 1], [-10, -25], [4, -30], [17, -23], [20, -10, 1]]), OCRE, 1.8); ligne(c, [[-19, -12], [3, -13], [24, -9]], NOIR, 5); ligne(c, [[-19, -12], [3, -13], [24, -9]], OCRE, 2.6); bord(c, rond(-6, -20, 4.2), '#fff3b8', 1.6);
    },
    (c) => { // canard : bec trop grand, tête verte, houppette
      poil(c, [[4, -18], [2, -31], [8, -27], [14, -31], [12, -16]], COLVERT, 4, 125);
      poil(c, [[-17, 6], [-17, -10], [-4, -20], [12, -17], [20, -2], [14, 13], [0, 18], [-12, 15]], COLVERT, 4, 126); ligne(c, [[-9, 17], [2, 19], [14, 14]], BLANC, 4);
      bord(c, lisse([[-12, 0], [-24, 2], [-38, 5], [-37, 11], [-22, 11], [-9, 9]]), OCRE, 1.7); bord(c, lisse([[-12, 9], [-32, 11], [-28, 17], [-12, 15]]), '#b9822c', 1.5); for (const x of [-25, -21]) remplir(c, rond(x, 5, 1), NOIR);
      yeux(c, -4, -7, 8.2, { p: [[-0.45, -0.2], [0.2, 0.4]] });
    },
    (c) => { // lama : cou droit, mèche sur les yeux, air vexé
      poil(c, [[-4, -14], [-7, -33], [0, -32], [4, -15]], LAMA, 3, 127); poil(c, [[8, -14], [12, -32], [18, -28], [15, -11]], LAMA, 3, 128);
      poil(c, [[-28, 8], [-18, -2], [-9, -14], [8, -16], [19, -2], [14, 14], [-2, 18], [-18, 16]], LAMA, 6, 129); remplir(c, lisse([[-29, 8], [-20, 2], [-11, 6], [-12, 14], [-23, 15]]), '#f5e6c8');
      remplir(c, lisse([[-30, 4, 1], [-21, 3, 1], [-25, 8, 1]]), NOIR); ligne(c, [[-25, 8], [-25, 11]], NOIR, 1.3); ligne(c, [[-29, 14], [-23, 11], [-14, 13], [-8, 11]], NOIR, 1.5);
      yeux(c, -5, -4, 8, { p: [[-0.4, 0.3], [-0.4, 0.3]] }); ligne(c, [[-20, -13], [-9, -8]], NOIR, 2.4); ligne(c, [[0, -9], [9, -14]], NOIR, 2.4); poil(c, [[-9, -19], [10, -20], [13, -12], [0, -11], [-8, -12]], LAMA, 7, 130);
      for (const [x, k] of [[8, '#d9727e'], [13, '#5fb2c6']]) bord(c, rond(x, -30 + (x - 8) * 0.4, 3.2), k, 1);
    },
    (c) => { // chauve-souris : oreilles énormes, petits crocs, tout sourire
      for (const p of [[[-13, -8], [-28, -31], [-3, -17]], [[4, -16], [25, -33], [19, -6]]]) poil(c, p, NUIT, 3, 131); remplir(c, lisse([[-13, -12], [-22, -25], [-7, -17]]), '#d09aa8'); remplir(c, lisse([[8, -16], [20, -27], [16, -11]]), '#d09aa8');
      poil(c, [[-23, 5], [-17, -10], [-3, -18], [12, -15], [21, 0], [14, 14], [-2, 18], [-17, 14]], NUIT, 4.5, 132);
      bord(c, lisse([[-20, 6], [-8, 9], [5, 5], [0, 14], [-12, 15]]), '#5a2438', 1.5); for (const x of [-15, -3]) { c.fillStyle = BLANC; c.beginPath(); c.moveTo(x - 2, 7.4); c.lineTo(x + 2.4, 7.4); c.lineTo(x, 12.5); c.fill(); }
      remplir(c, lisse([[-14, 1, 1], [-7, 1, 1], [-10.5, 5, 1]]), '#d09aa8'); yeux(c, -4, -7, 8, { p: [[-0.2, -0.3], [0.1, 0.3]] });
    },
    (c) => { // escargot : yeux au bout des cornes, casque de course
      poil(c, [[-22, 8], [-18, -6], [-4, -12], [12, -9], [20, 4], [13, 15], [-4, 18], [-17, 15]], LIMACE, 0, 133, 1.4);
      for (const [x, y, r, p] of [[8, -28, 7.4, [0.3, 0.2]], [-12, -26, 8.4, [-0.35, 0.25]]]) { ligne(c, [[x * 0.6, -8], [x * 0.75, -18], [x, y + r]], NOIR, 6); ligne(c, [[x * 0.6, -8], [x * 0.75, -18], [x, y + r]], LIMACE[0], 3.8); bord(c, rond(x, y, r), BLANC, 1.7); remplir(c, rond(x + p[0] * r, y + p[1] * r, 2.1), NOIR); }
      bord(c, lisse([[-13, -4, 1], [-8, -13], [6, -15], [17, -6], [19, 2, 1]]), '#c9503f', 1.8); ligne(c, [[-2, -13.5], [3, -2]], BLANC, 3.4); ligne(c, [[18, 2], [12, 12], [2, 16]], NOIR, 1.6);
      ligne(c, [[-20, 7], [-12, 12], [-2, 9]], NOIR, 1.7); remplir(c, rond(-17, 3, 2.6, 1.6), '#e0a08c');
    },
  ];
  const CORPS = [
    (c) => { // paresseux : bras sans fin, oreiller sous le coude
      for (const [x, d] of [[-6, -4], [6, 3]]) { patte(c, [[x, -20], [x + d, -10], [x + d, -1]], PARESSE[1], 3.6); for (const k of [-5, -2, 1]) ligne(c, [[x + d, -1], [x + d + k * 1.5, 1]], '#e6d6b8', 2); }
      bord(c, lisse([[12, -34], [34, -38], [38, -20], [16, -15]]), '#c9dfe0', 1.6); poil(c, [[-11, -52], [11, -52], [17, -28], [10, -12], [-10, -12], [-16, -28]], PARESSE, 8, 141);
      patte(c, [[-10, -46], [-24, -30], [-19, -8]], PARESSE[1], 4); patte(c, [[10, -46], [26, -42], [28, -28]], PARESSE[1], 4); for (const k of [-3, 0, 3]) { ligne(c, [[-19 + k, -9], [-20 + k * 1.2, -2]], '#e6d6b8', 2); }
    },
    (c) => { // pieuvre : huit bras, une tasse de thé, un nœud papillon
      for (const [a, b, d, y] of [[-12, -30, -38, -8], [-8, -22, -24, 0], [-4, -8, -10, 0], [4, 6, 12, 0], [8, 20, 26, -1], [12, 30, 37, -10]]) { const l = [[a, -38], [b, -20], [d * 0.8, -6], [d, y - 3]]; ligne(c, l, NOIR, 9); ligne(c, l, MAUVE[0], 6.6); for (const t of [0.4, 0.75]) remplir(c, rond(b + (d - b) * t, -20 + (y + 16) * t, 1.5), MAUVE[2]); }
      poil(c, [[-13, -54], [13, -54], [16, -36], [8, -26], [-8, -26], [-16, -36]], MAUVE, 0, 142, 1.4);
      for (const s of [-1, 1]) bord(c, lisse([[0, -42, 1], [s * 10, -48, 1], [s * 10, -36, 1]]), OCRE, 1.4); remplir(c, rond(0, -42, 2.6), NOIR);
      const l = [[-13, -44], [-28, -38], [-30, -50]]; ligne(c, l, NOIR, 8); ligne(c, l, MAUVE[0], 5.6); bord(c, lisse([[-37, -60, 1], [-24, -60, 1], [-26, -51], [-35, -51]]), BLANC, 1.5);
    },
    (c) => { // panda roux : queue annelée, petite écharpe verte
      const q = [[9, -14], [26, -14], [35, -32], [30, -54]]; ligne(c, q, PANDA[1], 17); ligne(c, q, PANDA[0], 14); for (const [x, y, a] of [[19, -13, 0.1], [31, -22, -1], [35, -36, -1.5], [32, -48, -1.8]]) ligne(c, [[x - Math.sin(a) * 7, y + Math.cos(a) * 7], [x + Math.sin(a) * 7, y - Math.cos(a) * 7]], '#e8b684', 4);
      for (const [x, d] of [[-6, -3], [6, 2]]) { patte(c, [[x, -22], [x + d, -11], [x + d, -1]], PANDA[1], 4); pied(c, x + d, 0, NOIR); }
      poil(c, [[-9, -51], [9, -51], [14, -28], [9, -14], [-9, -14], [-13, -28]], PANDA, 5.5, 143); poil(c, [[-8, -40], [4, -40], [6, -24], [-2, -16], [-10, -24]], ['#6b2c1c', '#43180f', '#8f4630'], 3, 144);
      patte(c, [[-8, -44], [-19, -50], [-24, -62]], PANDA[1], 3.4); patte(c, [[8, -44], [18, -36], [12, -26]], PANDA[1], 3.4); ligne(c, [[-11, -47], [0, -43], [11, -47]], '#4f7d5a', 5); ligne(c, [[6, -44], [10, -30]], '#4f7d5a', 5);
    },
    (c) => { // chèvre naine : ventre rond, clochette, bottes jaunes
      poil(c, [[10, -26], [20, -36], [23, -28], [13, -18]], CHEVRE, 4, 145); for (const [x, d] of [[-6, -3], [6, 2]]) { patte(c, [[x, -20], [x + d, -10], [x + d, -6]], CHEVRE[1], 3.2); bord(c, lisse([[x + d - 4, -10, 1], [x + d + 4, -10, 1], [x + d + 4, 1, 1], [x + d - 8, 1, 1], [x + d - 6, -4]]), '#e8bc3c', 1.4); }
      poil(c, [[-9, -50], [8, -50], [17, -28], [10, -13], [-10, -13], [-17, -28]], CHEVRE, 4.5, 146); poil(c, [[2, -36], [13, -34], [13, -20], [4, -20]], ['#8a6a4c', '#5c4430', '#b08c68'], 3, 147);
      patte(c, [[-9, -42], [-19, -32], [-15, -24]], CHEVRE[1], 2.8); patte(c, [[9, -42], [20, -38], [23, -48]], CHEVRE[1], 2.8); ligne(c, [[-9, -47], [0, -44], [9, -47]], '#a8473c', 3.4); bord(c, lisse([[-5, -35, 1], [-3, -43], [1, -43], [3, -35, 1]]), OCRE, 1.4);
    },
    (c) => { // vache naine : taches, pis discret, seau de lait
      ligne(c, [[11, -24], [24, -28], [26, -12]], NOIR, 4); ligne(c, [[11, -24], [24, -28], [26, -12]], VACHE[0], 2.2); poil(c, [[23, -13], [29, -13], [27, -4]], ['#4b4046', '#2b2429', '#6f6269'], 3, 148); jambes(c, VACHE[1], [[-7, -3], [7, 2]]);
      poil(c, [[-11, -51], [11, -51], [18, -30], [11, -13], [-11, -13], [-18, -30]], VACHE, 3.5, 149); for (const [p, g] of [[[[-14, -40], [-4, -44], [-3, -32], [-12, -28]], 150], [[[5, -30], [15, -34], [14, -20], [6, -18]], 151]]) poil(c, p, ['#4b4046', '#2b2429', '#6f6269'], 2, g);
      remplir(c, rond(-2, -15, 5.5, 3.6), '#e3a3a0'); patte(c, [[-11, -44], [-22, -34], [-25, -22]], VACHE[1], 3); patte(c, [[11, -44], [19, -36], [10, -28]], VACHE[1], 3); ligne(c, [[-31, -14], [-25, -23], [-19, -14]], NOIR, 1.4); bord(c, lisse([[-32, -14, 1], [-18, -14, 1], [-20, -2, 1], [-30, -2, 1]]), '#b7c3c9', 1.5); remplir(c, rond(-25, -14, 6.4, 1.8), BLANC);
    },
    (c) => { // petit poney : queue rose, cape de champion trop courte
      poil(c, [[8, -24], [20, -32], [32, -18], [30, -2], [22, -8], [18, -20]], CRIN, 8, 152); jambes(c, PONEY[1], [[-6, -3], [6, 2]]);
      poil(c, [[-9, -50], [9, -50], [14, -28], [9, -14], [-9, -14], [-13, -28]], PONEY, 2.6, 153); remplir(c, rond(-4, -28, 5.5, 10), '#e6cba6');
      bord(c, lisse([[4, -50, 1], [13, -50, 1], [24, -30, 1], [10, -27, 1]]), '#5fb2c6', 1.5); patte(c, [[-8, -43], [-19, -36], [-16, -26]], PONEY[1], 3); patte(c, [[8, -43], [16, -34], [7, -27]], PONEY[1], 3); bord(c, rond(-6, -40, 4.6), OCRE, 1.4); ligne(c, [[-8, -40], [-4, -40]], NOIR, 1);
    },
    (c) => { // raton laveur : queue rayée, sac de « trouvailles »
      const q = [[9, -16], [23, -12], [33, -24], [33, -44]]; ligne(c, q, CENDRE[1], 15); ligne(c, q, CENDRE[0], 12); for (const [x, y, a] of [[20, -12, 0.1], [30, -20, -0.9], [33.5, -32, -1.5], [33, -43, -1.6]]) ligne(c, [[x - Math.sin(a) * 6, y + Math.cos(a) * 6], [x + Math.sin(a) * 6, y - Math.cos(a) * 6]], '#3d3a44', 4);
      for (const [x, d] of [[-6, -3], [6, 2]]) { patte(c, [[x, -22], [x + d, -11], [x + d, -1]], CENDRE[1]); pied(c, x + d, 0, NOIR); } poil(c, [[-9, -51], [8, -51], [13, -28], [8, -14], [-8, -14], [-13, -28]], CENDRE, 5, 154); remplir(c, rond(-4, -29, 5.5, 11), '#c9c6c4');
      bord(c, lisse([[-30, -8], [-33, -24], [-23, -34, 1], [-14, -24], [-16, -8]]), '#a8835a', 1.6); ligne(c, [[-28, -31], [-18, -31]], '#6a4c2e', 2); couture(c, [[-28, -18], [-20, -14]]); patte(c, [[-8, -44], [-17, -42], [-22, -33]], CENDRE[1], 2.8); patte(c, [[8, -44], [15, -34], [6, -28]], CENDRE[1], 2.8);
    },
    (c) => { // taupe : mains en pelle, salopette
      for (const [x, d] of [[-6, -3], [6, 2]]) { patte(c, [[x, -18], [x + d, -9], [x + d, -1]], '#4f7f95', 4.4); pied(c, x + d, 0, NOIR); } poil(c, [[-11, -50], [11, -50], [17, -28], [10, -13], [-10, -13], [-17, -28]], TAUPE, 4, 155);
      bord(c, lisse([[-9, -36, 1], [7, -36, 1], [14, -26], [10, -13, 1], [-10, -13, 1], [-16, -26]]), '#5d8fa6', 1.5); for (const [a, b] of [[-8, -11], [6, 10]]) ligne(c, [[a, -36], [b, -49]], '#5d8fa6', 3.4); for (const x of [-7, 5]) remplir(c, rond(x, -33, 1.8), OCRE); ligne(c, [[-5, -27], [4, -27], [3, -20], [-4, -20], [-5, -27]], NOIR, 1);
      for (const [a, b, x, y] of [[-11, -20, -25, -32], [11, 21, 26, -33]]) { patte(c, [[a, -43], [b, -38], [x, y]], TAUPE[1], 3.6); bord(c, rond(x, y + 3, 6.4, 5.4), '#e391a0', 1.5); for (const k of [-1, 0, 1]) ligne(c, [[x + k * 3.6, y + 6], [x + k * 5, y + 12]], BLANC, 2); }
    },
    (c) => { // canard : bottines, bouée rayée
      for (const x of [-6, 6]) { patte(c, [[x, -16], [x - 1, -8], [x, -2]], OCRE, 2.8); bord(c, lisse([[x + 2, -3, 1], [x - 11, 1, 1], [x + 4, 1.5, 1]]), OCRE, 1.3); }
      poil(c, [[12, -28], [28, -38], [30, -26], [16, -18]], PLUME, 4, 156); poil(c, [[-10, -50], [9, -50], [18, -30], [10, -13], [-10, -13], [-16, -28]], PLUME, 5, 157); poil(c, [[9, -46], [21, -34], [19, -20], [10, -28]], COLVERT, 4, 158); poil(c, [[-10, -46], [-23, -50], [-27, -40], [-12, -32]], COLVERT, 4, 159);
      for (let i = 0; i < 2; i++) { const p = rond(0, -21, 22, 7.5); ligne(c, [[-20, -23], [-10, -16], [0, -14], [10, -16], [20, -23]], i ? '#f5eee0' : NOIR, i ? 8 : 11); if (!p) return; } for (const [x, y] of [[-17, -20.5], [-6, -15], [6, -15], [17, -20.5]]) ligne(c, [[x, y - 4], [x + 1, y + 4]], '#c9503f', 4.6);
    },
    (c) => { // lama : couverture à pompons
      poil(c, [[9, -22], [20, -24], [22, -14], [11, -13]], LAMA, 5, 160); jambes(c, LAMA[1], [[-7, -3], [7, 2]]); poil(c, [[-11, -54], [11, -54], [17, -30], [11, -13], [-11, -13], [-16, -30]], LAMA, 8, 161);
      const p = lisse([[-13, -38, 1], [13, -38, 1], [17, -19, 1], [-17, -19, 1]]); bord(c, p, '#c9503f', 1.5); for (const [y, k] of [[-33, OCRE], [-28, '#5fb2c6'], [-23, OCRE]]) ligne(c, [[-14, y], [-7, y - 2], [0, y], [7, y - 2], [14, y]], k, 1.8); for (let i = 0; i < 6; i++) bord(c, rond(-15 + i * 6, -17, 2.6), i % 2 ? OCRE : BLANC, 0.9);
      patte(c, [[-11, -46], [-21, -40], [-13, -32]], LAMA[1], 3); patte(c, [[11, -46], [21, -40], [13, -32]], LAMA[1], 3);
    },
    (c) => { // chauve-souris : grandes ailes ouvertes, chaussettes dépareillées
      for (const s of [-1, 1]) { const p = lisse([[s * 6, -46, 1], [s * 24, -58], [s * 42, -50, 1], [s * 37, -28, 1], [s * 28, -35], [s * 22, -20, 1], [s * 14, -28], [s * 7, -18, 1]]); bord(c, p, NUIT[0], 2); for (const q of [[s * 37, -29], [s * 22, -21]]) ligne(c, [[s * 12, -46], [s * 25, -48], q], NUIT[1], 1.3); }
      for (const [x, k] of [[-5, '#c9503f'], [5, '#5fb2c6']]) { patte(c, [[x, -18], [x, -10], [x, -5]], NUIT[1]); ligne(c, [[x, -8], [x, -1], [x - 5, 0]], NOIR, 6); ligne(c, [[x, -8], [x, -1], [x - 5, 0]], k, 4); ligne(c, [[x - 2, -5], [x + 2, -5]], BLANC, 1.4); }
      poil(c, [[-8, -51], [8, -51], [12, -32], [7, -14], [-7, -14], [-12, -32]], NUIT, 5, 162); poil(c, [[-6, -40], [4, -40], [5, -26], [-1, -20], [-7, -27]], ['#b79ab0', '#85687e', '#dcc6d6'], 2.5, 163);
    },
    (c) => { // escargot : coquille de course numéro 1
      poil(c, [[-13, -50], [8, -52], [13, -26], [24, -10], [40, -2], [34, 2], [-14, 2], [-20, -6], [-13, -22]], LIMACE, 0, 164, 1.3);
      bord(c, rond(19, -27, 19, 18), '#c98a5c', 2); const l = []; for (let i = 0; i < 24; i++) { const a = i * 0.5, r = 16 - i * 0.62; l.push([19 + Math.cos(a) * r, -27 + Math.sin(a) * r]); } ligne(c, l, '#7c4c2c', 2.4);
      bord(c, rond(30, -38, 6.5), BLANC, 1.4); ligne(c, [[28, -39], [31, -42], [31, -34]], NOIR, 1.8); ligne(c, [[-14, -46], [0, -42], [10, -47]], '#4f7d5a', 4.6); ligne(c, [[8, -45], [20, -52], [32, -49]], '#4f7d5a', 4.6); for (const y of [-8, -14]) ligne(c, [[46, y], [54, y]], 'rgba(42,32,36,0.45)', 1.8);
    },
  ];
  return { TETES, CORPS };
}
