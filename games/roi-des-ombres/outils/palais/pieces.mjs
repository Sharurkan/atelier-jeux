// Composition de la salle et des meubles du palais. Unité : 100 pixels du jeu.
let g = 1; const r = (a = 0, b = 1) => { g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return a + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (b - a); };
const roche = (x, h, w, f, z = 0) => [[x, -0.3, z, r(1, 90)], [w, h + 0.3, w * r(0.7, 1), f]];
const F = (genre, x, y, z, w, h, d, a = 0, b = 0) => [[x, y, z, r(1, 90)], [w, h, d, 0], [genre, a, b, 0]];
export const STYLES = [
  { Cs: '#5a4c92', C3: '#7433e0', C4: '#1a1430', Cb: '#5a48a8', Cl: '#b78cff', Ck: '#d6c8ff', Cn: '#241c4a' }, // nuit
  { Cs: '#c08a34', C3: '#a81f38', C4: '#4a221c', Cb: '#8a4a2a', Cl: '#ffb24a', Ck: '#ffe9b0', Cn: '#3a1a20' }, // royal
  { Cs: '#6a9cc4', C3: '#1c7f9e', C4: '#12304a', Cb: '#3aa0c0', Cl: '#8ff5ff', Ck: '#efffff', Cn: '#143048' }, // cristal
];
// meuble : genre, taille de l'image (unités), taille de la forme
export const MEUBLES = {
  trone: [21, 2.7, 3.9, [1, 3, 0.5]], statues: [22, 1.8, 3.2, [0.8, 3, 0.5]], lustre: [23, 2.4, 2.2, [1, 2.1, 1]], tentures: [24, 1.7, 3.5, [0.6, 3.3, 0.2]],
  cheminee: [25, 2.7, 3.5, [1.05, 3.4, 0.5]], coussin: [26, 3, 1.15, [1.25, 0.6, 0.6]], armes: [27, 2.5, 2.5, [1, 2.1, 0.3]], bibliotheque: [28, 2.3, 3.5, [0.9, 2.8, 0.3]],
  table: [29, 2.7, 1.9, [1.1, 1, 0.5]], fontaine: [30, 2.7, 2.5, [1.15, 2.2, 1]],
};
g = 7;
export const SALLE = {
  'mur-ruine': { larg: 14.4, haut: 5.2, roches: [F(20, 7.2, 0, 0, 20, 5, 1, 1)], coul: { Cs: '#3d3764', C3: '#54497c', Cb: '#40427c', Cl: '#8a5cff', Ck: '#9c94d0', Cn: '#262250' }, brume: 0.05, bh: 1.4, opt: { facettes: 0.16 }, trv: 0.6 },
  mur: { larg: 14.4, haut: 5.2, roches: [F(20, 7.2, 0, 0, 20, 5, 1, 0)], coul: { Cs: '#4d437c', C3: '#c99a48', Cb: '#5a4aa0', Cl: '#ffb45a', Ck: '#cbbcff', Cn: '#2c245c' }, brume: 0.03, bh: 1, opt: { facettes: 0.05 }, trv: 0.6 },
  'sol-ruine': { larg: 14.4, haut: 2.08, sol: true, roches: Array.from({ length: 22 }, () => { const w = r(0.07, 0.17); const a = roche(r(0, 14.4), w, w, 0.5, r(-3.5, -0.6)); a[0][1] = -0.08; a[1][1] = w + 0.1; return a; }), coul: { Cs: '#2c2850', C3: '#38325e', Cb: '#40427c', Cl: '#8a5cff', Ck: '#8c82c4', Cn: '#2c2858' }, brume: 0.3, opt: { gs: 0 }, trv: 0.6 },
  sol: { larg: 14.4, haut: 2.08, sol: true, roches: [], coul: { Cs: '#231d46', C3: '#433876', Cb: '#5a4aa0', Cl: '#ffb45a', Ck: '#b9a8f0', Cn: '#3a2f70' }, brume: 0.3, opt: { gs: 4 }, trv: 0.6 },
  gravats: { larg: 2.4, haut: 1.3, roches: [roche(0.75, 0.42, 0.34, 0.5), roche(1.2, 0.62, 0.42, 0.4, -0.2), roche(1.66, 0.36, 0.32, 0.55, 0.1), roche(1.0, 0.24, 0.24, 0.6, 0.3), roche(1.45, 0.2, 0.2, 0.6, 0.35), F(7, 1.75, -0.3, -0.5, 0.17, 1.1, 0.17)], coul: { Cs: '#433b70', Cb: '#40427c', Cl: '#8a5cff', Ck: '#a69cdc', Cn: '#262250' }, brume: 0, opt: { facettes: 0.5 }, trv: 0.6 },
};
// Jambes du héros assis, une par tenue : métal, doublure, tissu, lueur
export const JAMBES = [['#4a4035', '#544838', '#3a3128', '#8a7a60'], ['#3e5044', '#24482f', '#1c2c22', '#4fae72'], ['#34506a', '#1f4468', '#1c2c3e', '#3fb0ff'], ['#4c5e7c', '#203a70', '#1a2540', '#8fc4ff'], ['#352c52', '#40207a', '#151024', '#a44dff'], ['#5c4a54', '#7a1424', '#470c18', '#ff3f5f'], ['#3c3048', '#351a6c', '#100c18', '#9a4dff'], ['#3a2c26', '#5c1014', '#100c0f', '#ff3226']];
