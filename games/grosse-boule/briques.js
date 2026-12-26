// Le monde des briques : tout est fait de briques à plots. Formes à nous, sans marque ni personnage existant.
import { THREE } from '@kit/three.js';
import { fab, boite, cyl, cone, boule } from './objets.js';
import { PEINT, VERRE } from './modeles.js';

export const COULEURS = ['#e23b32', '#f7c325', '#2f7fd8', '#3fae49', '#f4f1ea', '#f28a2b'];
const PI = Math.PI, O = [0, 0, 0], NOIR = '#23252e';
const plot = (r = 0.3, h = 0.18, n = 12) => new THREE.CylinderGeometry(r, r, h, n);
// Brique de l x h x p posée à (x, y, z), avec ses plots tous les mètres. nu = sans plots
const brique = (l, h, p, c, [x, y, z], nu = false) => [
  [boite(l - 0.04, h - 0.03, p - 0.04), c, [x, y + h / 2, z], O, 1, PEINT],
  ...(nu ? [] : Array.from({ length: Math.round(l) * Math.round(p) }, (_, i) => [plot(), c, [x - l / 2 + 0.5 + (i % Math.round(l)), y + h + 0.07, z - p / 2 + 0.5 + Math.floor(i / Math.round(l))], O, 1, PEINT])),
];
// Mur de l x n rangées, briques décalées une rangée sur deux ; seule la dernière a des plots
const rangees = (l, n, p, c, [x, y, z], h = 1) => Array.from({ length: n }, (_, r) => {
  const L = [], d = r % 2 ? 1 : 2;
  for (let a = 0; a < l;) { const e = Math.min(a === 0 ? d : 2, l - a); L.push(...brique(e, h, p, Array.isArray(c) ? c[(r + Math.round(a)) % c.length] : c, [x - l / 2 + a + e / 2, y + r * h, z], r < n - 1)); a += e; }
  return L;
}).flat();

// ---------- Pièces du jeu ----------
export const briqueSeule = () => fab([[boite(1.96, 0.97, 0.96), '#ffffff', [0, 0, 0], O, 1, PEINT], ...[-0.5, 0.5].map((x) => [plot(), '#ffffff', [x, 0.56, 0], O, 1, PEINT])]);
export const plotSeul = () => fab([[plot(0.3, 0.16, 12), '#ffffff', [0, 0.07, 0], O, 1, PEINT]]);
const roue = (x, y, z, r = 0.42) => [[cyl(r, r, 0.32, 16), NOIR, [x, y, z], [PI / 2, 0, 0], 1, [0.8, 0, 0.1]], [cyl(r * 0.5, r * 0.5, 0.36, 12), '#e9edf2', [x, y, z], [PI / 2, 0, 0], 1, PEINT]];
// Voiture tournée vers +x
const voiture = (c) => [
  ...brique(4, 0.6, 2, c, [0, 0.42, 0], true), ...brique(1, 0.4, 2, c, [1.5, 1, 0]), ...brique(1, 0.4, 2, c, [-1.5, 1, 0]),
  [boite(1.7, 0.75, 1.8), '#9fd8f2', [-0.1, 1.4, 0], O, 1, VERRE], ...brique(2, 0.3, 2, '#f4f1ea', [-0.1, 1.76, 0]),
  ...[-0.6, 0.6].flatMap((z) => [[cyl(0.18, 0.18, 0.12, 12), '#ffe58a', [2.02, 0.78, z], [0, 0, PI / 2], 1, VERRE], [cyl(0.15, 0.15, 0.1, 10), '#c22', [-2.02, 0.78, z], [0, 0, PI / 2], 1, VERRE]]),
  ...[-1.2, 1.2].flatMap((x) => [-1, 1].flatMap((z) => roue(x, 0.42, z))),
];
export const auto = (c) => fab(voiture(c));
// La même en face de la boule : tournée vers le joueur (+z), centre à 1,1 m du sol
export const autoFace = () => fab(voiture('#e23b32')).rotateY(-PI / 2).scale(0.95, 0.95, 0.95).translate(0, -1.1, 0);
// Petit robot en briques qui va et vient
export const robot = (c) => fab([...brique(2, 0.35, 1, '#8d949f', [0, 0, 0], true), ...brique(1.4, 0.6, 1, c.bloc, [0, 0.35, 0], true), [boite(1.1, 0.6, 0.9), c.piece, [0, 1.27, 0], O, 1, PEINT], [plot(0.22, 0.16), c.piece, [0, 1.64, 0], O, 1, PEINT],
  ...[-0.25, 0.25].flatMap((x) => [[cyl(0.16, 0.16, 0.06, 14), '#ffffff', [x, 1.34, 0.47], [PI / 2, 0, 0], 1, PEINT], [cyl(0.08, 0.08, 0.08, 10), NOIR, [x, 1.34, 0.49], [PI / 2, 0, 0], 1, PEINT]]), [boite(0.5, 0.07, 0.04), NOIR, [0, 1.09, 0.46], O, 1, PEINT], ...[-1, 1].map((k) => [boite(0.22, 0.7, 0.3), '#8d949f', [k * 0.83, 0.75, 0.1], [0.4, 0, 0], 1, PEINT])]);
export const poutreBrique = (c) => fab([[boite(2, 0.5, 2), c.piece, [0, -0.26, 0], O, 1, PEINT], [boite(2.04, 0.5, 0.5), c.danger, [0, -0.27, 0], O, 1, PEINT]]);

// ---------- Décor ----------
export const maisonBriques = (mur, toit) => fab([
  ...rangees(6, 4, 1, mur, [0, 0, 2.5]), ...rangees(6, 4, 1, mur, [0, 0, -2.5]), [boite(0.96, 3.96, 4), mur, [-2.5, 2, 0], O, 1, PEINT], [boite(0.96, 3.96, 4), mur, [2.5, 2, 0], O, 1, PEINT],
  ...[0, 1, 2, 3].flatMap((i) => brique(8 - i * 2, 0.8, 7 - i * 1, toit, [0, 4 + i * 0.8, 0], i < 3)),
  [boite(1.4, 2.6, 0.2), '#7a4b2c', [0, 1.3, 3.02], O, 1, PEINT], [boule(0.12, 8), '#f7c325', [0.45, 1.3, 3.16], O, 1, PEINT],
  ...[-1.9, 1.9].flatMap((x) => [[boite(1.3, 1.3, 0.14), '#ffffff', [x, 2.3, 3.02], O, 1, PEINT], [boite(1.05, 1.05, 0.18), '#8fd3f4', [x, 2.3, 3.03], O, 1, VERRE]]),
  ...brique(1, 2, 1, '#9aa1ab', [2, 5.4, -1.5]),
]);
export const tourBriques = () => fab([
  ...Array.from({ length: 9 }, (_, i) => brique(4, 1.4, 4, i % 2 ? '#b9bfc8' : '#a4abb6', [0, i * 1.4, 0], true)).flat(),
  ...[[-2, -2], [2, -2], [2, 2], [-2, 2], [0, -2], [0, 2], [-2, 0], [2, 0]].flatMap(([x, z]) => brique(1, 1.2, 1, '#e23b32', [x, 12.6, z])), [boite(5, 0.4, 5), '#8d949f', [0, 12.5, 0], O, 1, PEINT],
  [cyl(0.1, 0.1, 5, 8), '#e9edf2', [0, 15, 0], O, 1, PEINT], [boite(2.2, 1.2, 0.1), '#f7c325', [1.1, 16.8, 0], O, 1, PEINT],
  ...[0, 1, 2, 3].flatMap((i) => [[boite(0.7, 1.4, 0.1), NOIR, [Math.sin(i * PI / 2) * 2, 6 + (i % 2) * 3, Math.cos(i * PI / 2) * 2], [0, i * PI / 2, 0], 1, PEINT]]),
]);
export const arbreBriques = (a, b) => fab([...[0, 1, 2].flatMap((i) => brique(1, 1, 1, '#8a5a34', [0, i, 0], true)), ...[[4, 3], [5, 4], [4, 5], [2, 6]].flatMap(([l, y], i) => brique(l, 1, l, i % 2 ? b : a, [0, y, 0], false))]);
export const sapinBriques = (a) => fab([...brique(1, 1.2, 1, '#8a5a34', [0, 0, 0], true), ...[5, 4, 3, 2, 1].flatMap((l, i) => brique(l, 1.1, l, a, [0, 1.2 + i * 1.1, 0]))]);
export const fleurBrique = (c) => fab([[cyl(0.08, 0.08, 1.2, 6), '#3fae49', [0, 0.6, 0], O, 1, PEINT], ...[0, 1, 2, 3].map((i) => [plot(0.28, 0.16, 10), c, [Math.cos(i * PI / 2) * 0.32, 1.25, Math.sin(i * PI / 2) * 0.32], O, 1, PEINT]), [plot(0.24, 0.28, 10), '#f7c325', [0, 1.28, 0], O, 1, PEINT]]);
// Petit bonhomme à nous : corps en quille, tête ronde, chapeau, un bras qui salue
export const bonhomme = (c, chapeau) => fab([
  ...brique(2, 0.35, 2, '#3fae49', [0, 0, 0]),
  [cone(0.75, 1.9, 18), c, [0, 1.3, 0], O, 1, PEINT], [boule(0.52, 18), '#ffd3a6', [0, 2.35, 0], O, 1, PEINT],
  ...[-0.18, 0.18].map((x) => [boule(0.07, 8), NOIR, [x, 2.42, 0.48], O, 1, PEINT]), [new THREE.TorusGeometry(0.17, 0.035, 6, 12, PI), '#b5443a', [0, 2.27, 0.48], [0, 0, PI], 1, PEINT],
  ...(chapeau === 'casque' ? [[new THREE.SphereGeometry(0.58, 18, 8, 0, PI * 2, 0, PI / 2), '#f7c325', [0, 2.44, 0], O, 1, PEINT], [cyl(0.7, 0.7, 0.07, 18), '#f7c325', [0, 2.46, 0.08], O, 1, PEINT]] : [[cone(0.45, 0.9, 14), '#9a45e8', [0, 3.15, 0], O, 1, PEINT], [boule(0.13, 8), '#ffffff', [0, 3.62, 0], O, 1, PEINT]]),
  ...[-1, 1].flatMap((k) => { const h = k > 0 ? 2.3 : 1.35; return [[cyl(0.13, 0.13, 0.85, 8), c, [k * 0.68, (1.75 + h) / 2, 0], [0, 0, k > 0 ? -0.75 : -0.75], 1, PEINT], [boule(0.19, 10), '#ffd3a6', [k * 1, h, 0], O, 1, PEINT]]; }),
]);
export const collineBriques = (a, b) => fab([[34, 0], [27, 5], [19, 10], [10, 15]].flatMap(([l, y], i) => [[boite(l, 5, l * 0.8), i % 2 ? a : b, [i * 1.2, y + 2.5, i * 0.8], O, 1, PEINT], [boite(l * 0.98, 0.5, l * 0.78), i % 2 ? b : a, [i * 1.2, y + 5, i * 0.8], O, 1, PEINT]]));
export const nuageBriques = () => fab([...brique(4, 1, 2, '#ffffff', [0, 0, 0]), ...brique(2, 1, 2, '#ffffff', [0.5, 1, 0]), ...brique(2, 1, 2, '#f1f5fa', [-2.6, 0.2, 0.4]), ...brique(2, 1, 1, '#f1f5fa', [2.6, 0.2, -0.5])]);

// ---------- Murs à casser ----------
// Une brique : place dans la route (s, u, h), vitesses, et rotation ; bougee = le mur a été percuté
export function creerMurs(murs, piste) {
  const L = [], liste = [];
  for (const [s, rang, type] of murs) {
    const w = Math.floor(piste.largeur(s) / 2) * 2, mur = { s, casse: false, n: 0 };
    liste.push(mur);
    for (let r = 0; r < rang; r++) for (let a = r % 2 ? -1 : 0; a < w; a += 2) {
      const u = -w / 2 + a + 1;
      if (Math.abs(u) > w / 2) continue;
      // un point jaune au milieu, à la hauteur de la boule : c'est là qu'on tape
      const c = type ? ((r + (a >> 1)) % 2 ? '#a4abb6' : '#b9bfc8') : COULEURS[(r * 2 + (a >> 1) + 6) % 6];
      L.push({ mur, s, u, h: r + 0.5, vs: 0, vu: 0, vh: 0, a: 0, va: 0, x: 0, y: 0, z: 0, k: 1, c, fini: false });
      mur.n++;
    }
  }
  return { liste, briques: L };
}
