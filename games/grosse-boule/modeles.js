// Modèles détaillés, tout en code. Chaque pièce : [géométrie, couleur, position, rotation, échelle, matière].
import { THREE } from '@kit/three.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { fab, boite, cyl, cone, boule, bosseler } from './objets.js';

// Matière : [rugosité, métal, grain]
export const PEINT = [0.24, 0, 0.05], METAL = [0.3, 0.85, 0.08], ROUILLE = [0.7, 0.35, 0.5], VERRE = [0.05, 0.3, 0], GOMME = [0.88, 0, 0.12],
  TISSU = [0.95, 0, 0.14], MOUILLE = [0.13, 0, 0.12], PLUME = [0.72, 0, 0.18], CREPI = [0.95, 0, 0.3], BOIS = [0.75, 0, 0.45], TERRE = [1, 0, 0.8], OR = [0.22, 0.75, 0], NEIGE = [0.8, 0, 0.12], GLACE = [0.07, 0, 0.12];

const BLANC = '#f4f2ec', NOIR = '#24222b', ACIER = '#aeb4bd', VITRE = '#1f3442', PNEU = '#26262a', PI = Math.PI;
const rb = (x, y, z, r = 0.12, n = 2) => new RoundedBoxGeometry(x, y, z, n, r);
const tore = (r, e, a = 8, b = 18) => new THREE.TorusGeometry(r, e, a, b);
const tour = (pts, n = 18) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
const cercle = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * PI * 2, i));
const O = [0, 0, 0];

// Roue debout, axe sur z
const roue = (x, y, z, r = 0.55, e = 0.36) => [
  [tour([[r * 0.55, -e / 2], [r * 0.93, -e / 2], [r, -e * 0.3], [r, e * 0.3], [r * 0.93, e / 2], [r * 0.55, e / 2]], 16), PNEU, [x, y, z], [PI / 2, 0, 0], 1, GOMME],
  [cyl(r * 0.56, r * 0.56, e * 0.8, 14), ACIER, [x, y, z], [PI / 2, 0, 0], 1, METAL],
  [cyl(r * 0.2, r * 0.2, e * 1.06, 8), NOIR, [x, y, z], [PI / 2, 0, 0], 1, METAL],
];
const oeil = (x, y, z, r, reg = 0.72) => [[boule(r, 12), '#ffffff', [x, y, z], O, 1, MOUILLE], [boule(r * 0.58, 10), '#17131c', [x, y, z + r * reg * 0.72], O, 1, MOUILLE], [boule(r * 0.18, 6), '#ffffff', [x + r * 0.2, y + r * 0.25, z + r * 1.05], O, 1, MOUILLE]];
export const yeuxFins = (y, z, e, r) => [...oeil(-e, y, z, r), ...oeil(e, y, z, r)];

export const camion = (c) => fab([
  [boite(6, 0.28, 1.1), NOIR, [0, 0.85, 0], O, 1, METAL],
  [rb(1.75, 1.75, 2.1, 0.18), c.piece, [2.15, 1.85, 0], O, 1, PEINT], [rb(0.75, 0.95, 1.95, 0.14), c.piece, [3.15, 1.4, 0], O, 1, PEINT],
  [boite(0.08, 0.72, 1.7), VITRE, [3.03, 2.22, 0], [0, 0, 0.1], 1, VERRE], [boite(0.85, 0.62, 2.14), VITRE, [2.25, 2.2, 0], O, 1, VERRE],
  [boite(0.08, 0.5, 1.1), NOIR, [3.53, 1.42, 0], O, 1, METAL], ...[-0.15, 0, 0.15].map((y) => [boite(0.1, 0.05, 1.05), ACIER, [3.55, 1.42 + y, 0], O, 1, METAL]),
  ...[-0.78, 0.78].flatMap((z) => [[cyl(0.16, 0.16, 0.1, 12), '#fff6d8', [3.53, 1.4, z], [0, 0, PI / 2], 1, VERRE], [boite(0.1, 0.4, 0.22), NOIR, [2.95, 2.2, z * 1.55], O, 1, PEINT], [cyl(0.07, 0.07, 1.6, 8), ACIER, [1.15, 2.6, z], O, 1, METAL]]),
  [boite(0.24, 0.26, 2.2), ACIER, [3.6, 0.85, 0], O, 1, METAL],
  // benne
  [boite(3.7, 0.16, 2.2), c.bloc2, [-1.05, 1.25, 0], [0, 0, -0.04], 1, ROUILLE], [boite(3.8, 1.15, 0.13), c.piece, [-1.05, 1.8, 1.08], O, 1, PEINT], [boite(3.8, 1.15, 0.13), c.piece, [-1.05, 1.8, -1.08], O, 1, PEINT],
  [boite(0.14, 1.5, 2.2), c.piece, [0.85, 1.95, 0], O, 1, PEINT], [boite(0.14, 0.95, 2.2), c.piece, [-2.95, 1.7, 0], [0, 0, 0.12], 1, PEINT], [boite(0.9, 0.12, 2.2), c.piece, [1.2, 2.72, 0], O, 1, PEINT],
  ...[-2.4, -1.5, -0.6, 0.3].flatMap((x) => [-1.18, 1.18].map((z) => [boite(0.16, 1.1, 0.12), c.bar1, [x, 1.78, z], O, 1, PEINT])),
  [bosseler(boule(1, 14), 0.25, true), c.sable, [-1.1, 2, 0], O, [1.75, 0.75, 1], TERRE],
  ...[-2.1, -0.85, 2.45].flatMap((x) => [-0.98, 0.98].flatMap((z) => roue(x, 0.6, z, 0.6, 0.42))),
]);

export const conteneurs = (c) => {
  const un = (x, y, z, hex, a = 0) => {
    const ca = Math.cos(a), sa = Math.sin(a), P = (px, py, pz) => [x + px * ca + pz * sa, y + py, z - px * sa + pz * ca];
    return [[boite(5, 2.1, 2.1), hex, P(0, 1.1, 0), [0, a, 0], 1, ROUILLE], ...Array.from({ length: 11 }, (_, i) => [boite(0.2, 1.8, 2.26), hex, P(-2.2 + i * 0.44, 1.1, 0), [0, a, 0], 1, [0.45, 0.2, 0.35]]),
      ...[0.1, 2.12].map((h) => [boite(5.1, 0.16, 2.3), hex, P(0, h, 0), [0, a, 0], 1, [0.4, 0.3, 0.2]]), ...[-0.45, 0.45].map((k) => [cyl(0.05, 0.05, 1.9, 6), ACIER, P(2.58, 1.1, k), O, 1, METAL])];
  };
  return fab([...un(0, 0, 0, '#3f6f94'), ...un(0.5, 2.25, 0.1, '#b5552f', 0.12), ...un(-0.4, 0, 2.6, '#6f7f4c', -0.05)]);
};

export const immeuble = (c) => fab([
  [boite(9, 26, 9), c.deco2, [0, 13, 0], O, 1, CREPI], [boite(6, 16, 6), '#9d8f80', [9, 8, 2], O, 1, CREPI],
  ...Array.from({ length: 9 }, (_, i) => [boite(9.12, 1.5, 7.6), VITRE, [0, 2.4 + i * 2.7, 0], O, 1, VERRE]), ...Array.from({ length: 9 }, (_, i) => [boite(7.6, 1.5, 9.12), VITRE, [0, 2.4 + i * 2.7, 0], O, 1, VERRE]),
  ...Array.from({ length: 5 }, (_, i) => [boite(6.12, 1.4, 5), VITRE, [9, 2.4 + i * 2.8, 2], O, 1, VERRE]), ...Array.from({ length: 5 }, (_, i) => [boite(5, 1.4, 6.12), VITRE, [9, 2.4 + i * 2.8, 2], O, 1, VERRE]),
  ...[-2.6, 0, 2.6].flatMap((k) => [[boite(9.3, 25, 0.35), c.deco2, [0, 12.6, k], O, 1, CREPI], [boite(0.35, 25, 9.3), c.deco2, [k, 12.6, 0], O, 1, CREPI]]),
  [boite(2.4, 1.4, 2), ACIER, [1.5, 26.7, 1], O, 1, ROUILLE], [cyl(0.08, 0.08, 5, 5), ACIER, [-2, 28.4, -2], O, 1, METAL],
]);

const treillis = (n, pas, l, hex, place) => Array.from({ length: n }, (_, i) => i).flatMap((i) => [0, 1, 2, 3].map((k) => {
  const s = i % 2 ? 1 : -1, d = Math.hypot(pas, l), a = Math.atan2(l, pas) * s, [p, r] = place(i, k, a);
  return [boite(0.09, d, 0.09), hex, p, r, 1, PEINT];
}));
export const grue = (c) => fab([
  ...[-1, 1].flatMap((x) => [-1, 1].map((z) => [boite(0.14, 14, 0.14), c.piece, [x * 0.45, 7, z * 0.45], O, 1, PEINT])),
  ...treillis(13, 1.05, 0.9, c.piece, (i, k, a) => [[k < 2 ? 0 : k === 2 ? 0.45 : -0.45, 0.6 + i * 1.05, k < 2 ? (k ? 0.45 : -0.45) : 0], k < 2 ? [0, 0, a] : [a, 0, 0]]),
  [boite(2.4, 0.5, 2.4), '#8f8c86', [0, 0.2, 0], O, 1, CREPI],
  ...[[0, 0.5], [-0.35, -0.3], [0.35, -0.3]].map(([z, y]) => [boite(12, 0.11, 0.11), c.piece, [3.2, 14 + y, z], O, 1, PEINT]),
  ...Array.from({ length: 13 }, (_, i) => [boite(0.07, 1, 0.07), c.piece, [-2.4 + i * 0.93, 14.1, (i % 2 ? 1 : -1) * 0.17], [i % 2 ? 0.4 : -0.4, 0, i % 2 ? 0.7 : -0.7], 1, PEINT]),
  [boite(1.5, 1.1, 1.2), '#7d7a74', [-2.4, 13.4, 0], O, 1, CREPI], [rb(1, 1.2, 1, 0.12), BLANC, [0.75, 13, 0.75], O, 1, PEINT], [boite(1.03, 0.6, 0.8), VITRE, [0.78, 13.2, 0.8], O, 1, VERRE],
  [boite(0.12, 3, 0.12), c.piece, [0, 15.4, 0], O, 1, PEINT], [cyl(0.03, 0.03, 8.4, 4), NOIR, [4, 15.65, 0], [0, 0, PI / 2 - 0.29], 1, METAL], [cyl(0.03, 0.03, 4.4, 4), NOIR, [7.4, 11.5, 0], O, 1, METAL],
  [tore(0.22, 0.07, 6, 12), ACIER, [7.4, 9.2, 0], O, 1, METAL], [rb(1.3, 0.9, 1.3, 0.08), c.danger, [7.4, 8.5, 0], O, 1, PEINT],
]);

export const echafaudage = (c) => fab([
  ...[-1, 1].flatMap((x) => [-1, 1].map((z) => [cyl(0.1, 0.1, 9.4, 8), ACIER, [x * 1.9, 4.7, z * 1.5], O, 1, METAL])),
  ...[0, 1, 2, 3].flatMap((i) => [
    ...[-0.9, -0.3, 0.3, 0.9].map((z) => [boite(4.3, 0.12, 0.54), i % 2 ? '#a97b4c' : '#94683d', [0, i * 2.4 + 1.2, z], O, 1, BOIS]),
    ...[-1.5, 1.5].flatMap((z) => [[cyl(0.06, 0.06, 3.8, 6), c.deco1, [0, i * 2.4 + 2.1, z], [0, 0, PI / 2], 1, PEINT], [cyl(0.05, 0.05, 4.4, 6), ACIER, [0, i * 2.4 + 0.1, z], [0, 0, (i % 2 ? 1 : -1) * 1.03], 1, METAL]]),
  ]),
]);
export const tuyauxBeton = () => fab([0, 1, 2].flatMap((r) => Array.from({ length: 3 - r }, (_, i) => [tour([[0.36, -2], [0.52, -2], [0.52, 2], [0.36, 2], [0.36, -2]], 16), r % 2 ? '#a5a29b' : '#b5b2aa', [(i - (2 - r) / 2) * 1.06, 0.52 + r * 0.91, 0], [PI / 2, 0, 0], 1, CREPI])));
export const plot = (c) => fab([[tour([[0.42, 0.08], [0.09, 1.2], [0, 1.22]], 16), c.fleur, O, O, 1, [0.5, 0, 0.1]], [cyl(0.215, 0.29, 0.26, 16), '#f3f3f3', [0, 0.72, 0], O, 1.03, [0.3, 0, 0]], [rb(0.95, 0.1, 0.95, 0.04, 1), NOIR, [0, 0.05, 0], O, 1, GOMME]]);

// Écume autour d'un flotteur, posée à la ligne d'eau (y) : anneau irrégulier de demi-axes a et b
const ecume = (a, b, y, z = 0) => {
  const g = new THREE.RingGeometry(0.9, 1.16, 40, 1).rotateX(-PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), v = p.getZ(i), t = Math.atan2(v, x), k = Math.hypot(x, v) > 1 ? 1 + 0.07 * Math.sin(t * 7) + 0.05 * Math.sin(t * 13 + 1) : 1; p.setXYZ(i, x * a * k, 0, v * b * k); }
  return [g, '#e6f4f8', [0, y + 0.05, z], O, 1, [0.9, 0, 0.3]];
};

// Baleine : dos ardoise, ventre clair, nageoires, queue relevée, souffle
export const baleine = () => {
  const corps = tour([[0.02, -4.4], [0.28, -3.8], [0.62, -2.8], [1.15, -1.5], [1.55, 0], [1.62, 1.2], [1.4, 2.4], [0.95, 3.2], [0.4, 3.65], [0, 3.75]], 26);
  corps.rotateX(PI / 2);
  const p = corps.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), t = Math.max(0, -z - 1.2); p.setY(i, p.getY(i) * 0.82 + t * t * 0.13); }
  corps.computeVertexNormals();
  const dos = (x, y, z) => (y < 0.05 + Math.max(0, -z - 1) * 0.35 && z > -2.6 ? (Math.abs(Math.sin(x * 9)) < 0.22 && z > 0.6 ? '#9fb0ba' : '#dfe7ea') : '#35526b');
  return fab([
    [corps, dos, [0, 0.35, 0], O, 1, MOUILLE], ecume(1.55, 3.3, 0.8, 0.4),
    ...[-1, 1].flatMap((k) => [[boule(1, 14), '#35526b', [k * 0.95, 1.95, -4.75], [0.35, k * 0.5, k * 0.12], [1.15, 0.13, 0.5], MOUILLE], [boule(1, 12), '#2f4a61', [k * 1.95, -0.1, 0.9], [0, k * -0.5, k * -0.45], [1.2, 0.12, 0.42], MOUILLE],
      [boule(0.13, 10), '#101418', [k * 1.36, 0.5, 2.15], O, 1, MOUILLE], [tore(0.16, 0.03, 5, 12), '#dfe7ea', [k * 1.38, 0.5, 2.15], [0, PI / 2, 0], 1, MOUILLE]]),
    [boule(0.5, 10), '#35526b', [0, 1.55, -1.7], [0.5, 0, 0], [0.16, 0.6, 0.8], MOUILLE],
    ...cercle(9, (a, i) => [boule(0.13, 6), '#f3fbff', [Math.cos(a) * (0.15 + (i % 3) * 0.22), 2.4 + (i % 4) * 0.42, 1.3 + Math.sin(a) * (0.15 + (i % 3) * 0.22)], O, [1, 1.5, 1], MOUILLE]),
  ]);
};

// Voile gonflée : triangle bombé
function voile(l, h, creux, k = 1) {
  const g = new THREE.PlaneGeometry(1, 1, 7, 9), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = p.getY(i) + 0.5, u = (p.getX(i) + 0.5) * (1 - v); p.setXYZ(i, Math.sin(PI * Math.min(1, u * 1.2)) * creux * (1 - v * 0.6), v * h, k * u * l); }
  g.computeVertexNormals();
  return g;
}
export const voilier = (c) => {
  const coque = new THREE.SphereGeometry(1, 20, 14), p = coque.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = Math.min(p.getY(i), 0.12), z = p.getZ(i); p.setXYZ(i, p.getX(i) * 0.95, y * 0.95 + Math.max(0, z) ** 2 * 0.32, z * 2.7); }
  coque.computeVertexNormals();
  return fab([
    ecume(0.92, 2.5, 0.26, 0.1), [coque, (x, y) => (y < 0.28 ? '#8e2f33' : y < 0.42 ? '#f4f2ec' : c.danger), [0, 0.6, 0], O, 1, PEINT], [boule(1, 16), '#b98a55', [0, 0.74, -0.1], O, [0.84, 0.07, 2.4], BOIS],
    [rb(0.8, 0.5, 1.3, 0.14), BLANC, [0, 1, 0.1], O, 1, PEINT], [boite(0.84, 0.2, 0.9), VITRE, [0, 1.08, 0.1], O, 1, VERRE],
    [cyl(0.05, 0.075, 5.4, 8), '#c9a06a', [0, 3.3, 0.55], O, 1, BOIS], [cyl(0.05, 0.05, 2.7, 6), '#c9a06a', [0, 1.45, -0.75], [PI / 2, 0, 0], 1, BOIS],
    [voile(2.6, 4.3, 0.42, -1), '#f6f1e4', [0.03, 1.55, 0.45], O, 1, TISSU], [voile(1.9, 3.6, 0.36), '#efe6d2', [0.03, 1.35, 0.7], O, 1, TISSU], [boite(0.02, 0.24, 0.5), c.fleur, [0, 5.9, 0.3], O, 1, TISSU],
  ]);
};
export const phare = (c) => fab([
  [bosseler(cyl(3.4, 4.8, 1.8, 16, 2), 0.14, true), '#7c7368', [0, 0.3, 0], O, 1, TERRE],
  [tour([[1.75, 1], [1.62, 3], [1.62, 3], [1.4, 5], [1.4, 5], [1.3, 7], [1.3, 7], [1.2, 9], [1.2, 9], [1.15, 11]], 26), (x, y) => (Math.floor((y + 0.001) / 2) % 2 ? '#f2efe8' : c.danger), O, O, 1, CREPI],
  [cyl(1.65, 1.5, 0.22, 24), NOIR, [0, 11.1, 0], O, 1, METAL], ...cercle(12, (a) => [cyl(0.03, 0.03, 0.8, 4), NOIR, [Math.cos(a) * 1.55, 11.6, Math.sin(a) * 1.55], O, 1, METAL]), [tore(1.55, 0.04, 5, 26), NOIR, [0, 12, 0], [PI / 2, 0, 0], 1, METAL],
  [cyl(0.8, 0.8, 1.3, 14), '#ffe9a8', [0, 11.9, 0], O, 1, VERRE], ...cercle(7, (a) => [boite(0.06, 1.3, 0.06), NOIR, [Math.cos(a) * 0.82, 11.9, Math.sin(a) * 0.82], O, 1, METAL]),
  [tour([[1.1, 12.55], [0.9, 12.9], [0.35, 13.4], [0.1, 13.6], [0, 14]], 20), c.danger, O, O, 1, PEINT], [boite(0.8, 1.5, 0.2), '#5e4028', [0, 1.9, 1.64], O, 1, BOIS], ...[4.5, 7.2].map((y) => [boite(0.45, 0.7, 0.2), VITRE, [0, y, 1.4 - (y - 4.5) * 0.06], O, 1, VERRE]),
]);
export const bouee = (c) => fab([ecume(0.95, 0.95, 0.08), [tour([[0, -0.4], [0.7, -0.3], [0.92, 0.05], [0.8, 0.4], [0.45, 0.55], [0.3, 1.5], [0, 1.52]], 18), (x, y) => (y > 0.75 && y < 1.15 ? '#f4f2ec' : c.danger), O, O, 1, PEINT], [tore(0.86, 0.09, 6, 20), NOIR, [0, 0.05, 0], [PI / 2, 0, 0], 1, GOMME], [cyl(0.03, 0.03, 0.5, 5), ACIER, [0, 1.7, 0], O, 1, METAL], [boule(0.16, 10), '#ffe08a', [0, 2, 0], O, 1, VERRE]]);
export const palmier = (c) => {
  const palme = () => { const g = new THREE.PlaneGeometry(0.9, 3, 2, 7), p = g.attributes.position; g.rotateX(-PI / 2); for (let i = 0; i < p.count; i++) { const z = 1.5 - p.getZ(i), l = Math.sin(PI * Math.min(1, z / 3 * 0.92 + 0.08)); p.setXYZ(i, p.getX(i) * l * (1 + 0.25 * Math.sin(z * 9)), 0.55 * z - 0.33 * z * z - Math.abs(p.getX(i)) * 0.5, -z); } g.computeVertexNormals(); return g; };
  return fab([
    [bosseler(tour([[4.6, -0.6], [4.1, 0.05], [3.2, 0.42], [1.6, 0.68], [0, 0.72]], 26), 0.05), (x, y) => (y < 0.1 ? '#b99b68' : c.sable), O, O, 1, TERRE],
    ...Array.from({ length: 11 }, (_, i) => [cyl(0.19 - i * 0.006, 0.25 - i * 0.006, 0.5, 9), i % 2 ? c.tronc : '#947250', [i * i * 0.0085, 0.8 + i * 0.43, 0], [0, 0, -i * 0.018], 1, BOIS]),
    ...cercle(9, (a, i) => [palme(), i % 2 ? c.deco1 : c.deco2, [0.95, 5.5, 0], [0, a, 0], 1 - (i % 3) * 0.1, PLUME]), ...cercle(3, (a) => [boule(0.2, 8), '#5d4027', [0.95 + Math.cos(a) * 0.25, 5.25, Math.sin(a) * 0.25], O, 1, BOIS]),
    ...[[2.2, 1.4], [-2, 1.2], [-0.6, -2.4]].map(([x, z], i) => [bosseler(boule(0.4 + i * 0.12, 8), 0.3, true), '#8d857a', [x, 0.5, z], O, 1, TERRE]),
  ]);
};
export const parasol = (c) => fab([
  [bosseler(tour([[4.2, -0.6], [3.7, 0.05], [2.6, 0.4], [0, 0.55]], 24), 0.05), (x, y) => (y < 0.1 ? '#b99b68' : c.sable), O, O, 1, TERRE], [cyl(0.05, 0.05, 3, 8), BLANC, [0, 1.9, 0], [0, 0, 0.1], 1, METAL],
  ...cercle(10, (a, i) => { const g = new THREE.SphereGeometry(1.9, 4, 5, a, PI / 5, 0, PI * 0.34); return [g, i % 2 ? '#f6f1e6' : '#e0563f', [-0.13, 1.75, 0], [0, 0, 0.1], 1, TISSU]; }),
  [rb(0.85, 0.08, 2, 0.03, 1), '#3f8fb5', [1.7, 0.62, 0.3], O, 1, TISSU], [boule(0.3, 12), (x, y, z) => (Math.floor(Math.atan2(z - 1.7, x + 1.5) * 1.6) % 2 ? '#e0563f' : '#f6f1e6'), [-1.5, 0.78, 1.7], O, 1, PEINT],
]);

export const maison = (c) => fab([
  [boite(4.4, 0.3, 3.6), '#8d867b', [0, 0.1, 0], O, 1, CREPI], [boite(4, 2.7, 3.2), '#f0e4cb', [0, 1.55, 0], O, 1, CREPI],
  [new THREE.CylinderGeometry(1.87, 1.87, 3.9, 3, 1).rotateZ(PI / 2).rotateX(PI / 2 * 2).scale(1, 0.5, 0.97), '#e6d7ba', [0, 3.22, 0], O, 1, CREPI],
  ...[-1, 1].flatMap((k) => Array.from({ length: 6 }, (_, i) => [boite(4.6, 0.1, 0.52), i % 2 ? '#a8432f' : '#b94e37', [0, 4.62 - i * 0.29, k * (0.18 + i * 0.365)], [k * 0.67, 0, 0], 1, CREPI])), [cyl(0.12, 0.12, 4.65, 8), '#8f3827', [0, 4.8, 0], [0, 0, PI / 2], 1, CREPI],
  [boite(0.55, 1.5, 0.55), '#a65a44', [1.3, 4.7, -0.5], O, 1, CREPI], [boite(0.7, 0.14, 0.7), '#8d867b', [1.3, 5.45, -0.5], O, 1, CREPI],
  [boite(0.95, 1.75, 0.14), '#5b7f4a', [0, 1.1, 1.62], O, 1, BOIS], [boule(0.06, 6), '#d8b04a', [0.32, 1.1, 1.72], O, 1, METAL], [boite(1.4, 0.16, 0.6), '#8d867b', [0, 0.2, 1.9], O, 1, CREPI],
  ...[-1.3, 1.3].flatMap((x) => [[boite(0.85, 0.95, 0.1), VITRE, [x, 1.75, 1.6], O, 1, VERRE], [boite(1, 0.09, 0.18), BLANC, [x, 1.24, 1.64], O, 1, BOIS], [boite(1, 0.09, 0.16), BLANC, [x, 2.26, 1.63], O, 1, BOIS], [boite(0.06, 0.95, 0.14), BLANC, [x, 1.75, 1.63], O, 1, BOIS], [boite(0.85, 0.06, 0.14), BLANC, [x, 1.75, 1.63], O, 1, BOIS],
    ...[-1, 1].map((k) => [boite(0.28, 1, 0.08), '#5b7f4a', [x + k * 0.6, 1.75, 1.65], O, 1, BOIS]), ...[-0.3, 0, 0.3].map((d) => [boule(0.14, 7), d ? '#e4688f' : '#f2d04a', [x + d, 1.36, 1.8], O, 1, PLUME])]),
]);
export const ballon = (c) => fab([
  [tour([[0.45, 1.3], [0.9, 1.9], [1.75, 3], [2.25, 4.2], [2.2, 5.2], [1.6, 6.2], [0.7, 6.75], [0, 6.85]], 24), (x, y, z) => { const k = Math.floor(((Math.atan2(z, x) + PI) / (PI * 2)) * 12 + 0.01) % 3; return y > 4 && y < 4.6 ? '#f4ead2' : k === 0 ? c.danger : k === 1 ? '#f0b63c' : '#f4ead2'; }, O, O, 1, TISSU],
  [rb(0.95, 0.7, 0.95, 0.1), '#8a5f38', [0, 0.1, 0], O, 1, BOIS], [tore(0.62, 0.07, 6, 16), '#5f3f24', [0, 0.45, 0], [PI / 2, PI / 4, 0], [0.8, 0.8, 1], BOIS], ...[-1, 1].flatMap((x) => [-1, 1].map((z) => [cyl(0.02, 0.02, 1.1, 4), NOIR, [x * 0.42, 0.95, z * 0.42], O, 1, GOMME])),
]);

const pingouin = (x, z, k = 1) => [
  [tour([[0, 0], [0.42, 0.05], [0.56, 0.35], [0.55, 0.75], [0.4, 1.12], [0.34, 1.35], [0.3, 1.6], [0.15, 1.78], [0, 1.82]], 18), (px, py, pz) => (pz - z * 1 > 0.26 * k && py < 1.28 * k ? '#f5f1e8' : py > 1.12 * k && py < 1.42 * k && Math.abs(px - x) > 0.24 * k ? '#f0b445' : '#20232c'), [x, 0.06, z], O, k, PLUME],
  ...[-1, 1].flatMap((s) => [[boule(0.36, 10), '#20232c', [x + s * 0.56 * k, 0.8 * k, z], [0, 0, s * 0.3], [0.22 * k, 1.05 * k, 0.6 * k], PLUME], [boule(0.2, 8), '#e08a2c', [x + s * 0.22 * k, 0.07, z + 0.3 * k], O, [k, 0.35 * k, 1.5 * k], MOUILLE], [boule(0.06, 8), '#ffffff', [x + s * 0.13 * k, 1.57 * k, z + 0.29 * k], O, k, MOUILLE], [boule(0.035, 6), '#000000', [x + s * 0.13 * k, 1.57 * k, z + 0.34 * k], O, k, MOUILLE]]),
  [cone(0.08, 0.34, 8), '#e08a2c', [x, 1.45 * k, z + 0.42 * k], [PI / 2, 0, 0], k, MOUILLE],
];
const plaque = (r) => bosseler(cyl(r, r * 0.92, 0.5, 14), 0.1);
export const colonie = () => fab([[plaque(3.5), '#eef5f9', O, O, 1, NEIGE], ...[[-1, 0.2, 1], [0.5, 0.9, 0.85], [1.4, -0.6, 1.05]].flatMap(([x, z, k]) => pingouin(x, z, k).map((q) => { q[2] = [q[2][0], q[2][1] + 0.22, q[2][2]]; if (typeof q[1] === 'function') { const f = q[1]; q[1] = (a, b, d) => f(a, b - 0.22, d); } return q; }))]);
export const bonhomme = (c) => fab([[plaque(3.1), '#eef5f9', O, O, 1, NEIGE], ...[[0.95, 0.95], [0.7, 2.1], [0.5, 3]].map(([r, y]) => [bosseler(boule(r, 18), 0.05), '#f7fafc', [0, y, 0], O, 1, NEIGE]), [cone(0.09, 0.7, 9), '#e0762c', [0, 3, 0.75], [PI / 2, 0, 0], 1, BOIS],
  ...[-0.17, 0.17].map((x) => [boule(0.06, 7), NOIR, [x, 3.14, 0.45], O, 1, GOMME]), ...[1.8, 2.1, 2.4].map((y) => [boule(0.07, 7), NOIR, [0, y, 0.68 - Math.abs(y - 2.1) * 0.25], O, 1, GOMME]), ...[-1, 1].map((k) => [cyl(0.03, 0.05, 1.3, 5), '#5f4632', [k * 1.15, 2.35, 0], [0, 0, k * -1.05], 1, BOIS]),
  [cyl(0.62, 0.62, 0.07, 18), NOIR, [0, 3.38, 0], O, 1, TISSU], [cyl(0.38, 0.36, 0.62, 18), NOIR, [0, 3.7, 0], O, 1, TISSU], [cyl(0.385, 0.375, 0.13, 18), c.danger, [0, 3.48, 0], O, 1, TISSU], [tore(0.5, 0.13, 7, 18), c.danger, [0, 2.62, 0], [PI / 2, 0, 0], 1, TISSU], [rb(0.24, 0.85, 0.1, 0.04, 1), c.danger, [0.3, 2.2, 0.62], [-0.15, 0, 0.15], 1, TISSU]]);
export const igloo = () => fab([[plaque(3.2), '#eef5f9', O, O, 1, NEIGE], ...[0, 1, 2, 3, 4].flatMap((r) => cercle(12 - r * 2, (a) => { const f = r * 0.29 + 0.1, R = 1.6; return [rb((2 * PI * R * Math.cos(f)) / (12 - r * 2) * 0.94, 0.44, 0.34, 0.07, 1), r % 2 ? '#e2eff6' : '#f3f9fc', [Math.sin(a + r * 0.3) * R * Math.cos(f), 0.4 + Math.sin(f) * R, Math.cos(a + r * 0.3) * R * Math.cos(f)], [-f, a + r * 0.3, 0, 'YXZ'], 1, NEIGE]; })), [boule(1.45, 16), '#e8f2f8', [0, 0.3, 0], O, 1, NEIGE], [tore(0.6, 0.2, 8, 14), '#f3f9fc', [0, 0.35, 1.75], O, 1, NEIGE], [cyl(0.55, 0.55, 0.5, 14), '#22384a', [0, 0.35, 1.5], [PI / 2, 0, 0], 1, GOMME]]);

export const fusee = (c) => fab([[tour([[0, -1.7], [0.7, -1.7], [0.95, -0.6], [1, 0.6], [0.8, 1.9], [0.4, 2.9], [0, 3.4]], 22), (x, y) => (y > 1.75 ? c.danger : y < -1.1 ? '#8b93a3' : '#f1f1f4'), O, O, 1, PEINT], [tore(0.42, 0.09, 8, 18), ACIER, [0, 0.8, 0.9], [-0.05, 0, 0], 1, METAL], [boule(0.4, 14), '#7fe3ff', [0, 0.8, 0.72], O, [1, 1, 0.6], VERRE],
  ...cercle(3, (a) => [rb(0.14, 1.7, 1.1, 0.06, 1), c.danger, [Math.sin(a) * 1.15, -1.4, Math.cos(a) * 1.15], [0, a, 0], 1, PEINT]), [tour([[0.35, 0], [0.62, -0.6]], 16), '#5b6170', [0, -1.65, 0], O, 1, METAL], [cone(0.5, 2, 12), c.piece, [0, -3.1, 0], [PI, 0, 0], 1, TISSU]]);
export const satellite = () => fab([[boite(1.1, 1.3, 1.5), '#d8b04a', O, O, 1, OR], ...[-1, 1].flatMap((k) => [[cyl(0.05, 0.05, 0.9, 6), ACIER, [k * 0.9, 0, 0], [0, 0, PI / 2], 1, METAL], ...[0, 1, 2].map((i) => [boite(0.92, 0.05, 1.5), '#2a4f9c', [k * (1.75 + i * 0.98), 0, 0], [0.3, 0, 0], 1, VERRE]), ...[0, 1, 2].map((i) => [boite(0.98, 0.03, 1.56), ACIER, [k * (1.75 + i * 0.98), -0.02, 0], [0.3, 0, 0], 1, METAL])]), [tour([[0, 0], [0.4, 0.08], [0.75, 0.35]], 18), '#f1f1f4', [0, 0.85, 0], O, 1, PEINT], [cyl(0.02, 0.02, 0.7, 4), ACIER, [0, 1.2, 0], O, 1, METAL]]);
export const champignon = (c) => fab([[tour([[0, 0], [0.75, 0], [0.62, 0.5], [0.5, 1.4], [0.62, 2.4], [0, 2.4]], 18), '#efe0c0', O, O, 1, PLUME], [tour([[0.5, 2.25], [1.5, 2.2], [1.75, 2.4], [1.62, 2.9], [1.15, 3.45], [0.5, 3.75], [0, 3.8]], 26), c.fleur, O, O, 1, MOUILLE], ...cercle(14, (a) => [boite(0.03, 0.12, 0.95), '#d9c5a0', [Math.cos(a) * 1.05, 2.2, Math.sin(a) * 1.05], [0, -a + PI / 2, 0], 1, PLUME]),
  ...cercle(6, (a, i) => [boule(0.36 - (i % 2) * 0.1, 10), '#fbf3df', [Math.cos(a) * (i % 2 ? 1.5 : 1.05), i % 2 ? 2.85 : 3.38, Math.sin(a) * (i % 2 ? 1.5 : 1.05)], O, [1, 0.6, 1], PLUME]), [boule(0.36, 10), '#fbf3df', [0, 3.7, 0], O, [1, 0.45, 1], PLUME]]);
export const chateau = (c) => {
  const assises = (x, y, z) => (Math.floor(y * 1.6) % 2 ? '#cf9a72' : '#c08a62');
  return fab([[boite(8, 6, 6, 1, 10, 1), assises, [0, 3, 0], O, 1, CREPI], ...[-1, 1].flatMap((x) => [-1, 1].flatMap((z) => [[new THREE.CylinderGeometry(1.3, 1.5, 9, 18, 14), assises, [x * 4, 4.5, z * 3], O, 1, CREPI], [cyl(1.6, 1.4, 0.6, 18), '#b07c55', [x * 4, 9, z * 3], O, 1, CREPI], [tour([[1.85, 9.2], [1.2, 10.3], [0.6, 11.7], [0, 13]], 18), c.sable, [x * 4, 0, z * 3], O, 1, PEINT], [boule(0.16, 8), c.piece, [x * 4, 13.1, z * 3], O, 1, OR], [boite(0.4, 0.95, 0.3), VITRE, [x * 4, 6.4, z * 3 + 1.36], O, 1, VERRE]])),
    ...[-3, -1.5, 0, 1.5, 3].flatMap((x) => [-1, 1].map((k) => [boite(0.85, 0.9, 0.6), '#c08a62', [x, 6.4, k * 2.8], O, 1, CREPI])), [cyl(1.15, 1.15, 0.3, 20), '#5b3d26', [0, 2, 3], [PI / 2, 0, 0], 1, BOIS], [boite(2.3, 2, 0.3), '#5b3d26', [0, 1, 3], O, 1, BOIS], ...[-0.7, 0, 0.7].map((x) => [boite(0.07, 3, 0.36), NOIR, [x, 1.5, 3.02], O, 1, METAL]), [cyl(0.07, 0.07, 4, 6), ACIER, [0, 8, 0], O, 1, METAL], [voile(1.9, 1.3, 0.2), c.piece, [0, 8.9, 0], O, 1, TISSU]]);
};
export const tuyauFin = (c, h = 1.5) => [[tour([[0.68, h + 0.1], [0.68, 0.1], [0.8, 0], [0.8, h - 0.32], [1, h - 0.32], [1.02, h - 0.28], [1.02, h + 0.1], [0.98, h + 0.14], [0.74, h + 0.14], [0.68, h + 0.1]], 28), c.bloc2, O, O, 1, [0.2, 0.15, 0.04]], [cyl(0.72, 0.72, 0.05, 20), '#0c1a10', [0, h - 0.25, 0], O, 1, GOMME]];

// ---------- Obstacles ----------
export const BETES = {
  jardin: (c) => fab([ // coccinelle
    [boule(0.86, 24), (x, y, z) => (Math.abs(x) < 0.045 ? '#1a1518' : c.danger), [0, 0.3, -0.05], O, [1, 0.92, 1.05], MOUILLE], [boule(0.8, 16), '#1a1518', [0, 0.24, 0], O, [1, 0.4, 1.1], GOMME], [boule(0.46, 18), '#1a1518', [0, 0.45, 0.78], O, 1, MOUILLE],
    ...[[-0.45, 0.93, 0.25, 0.17], [0.45, 0.93, 0.25, 0.17], [-0.5, 0.86, -0.42, 0.2], [0.5, 0.86, -0.42, 0.2], [-0.76, 0.5, -0.02, 0.15], [0.76, 0.5, -0.02, 0.15]].map(([x, y, z, r]) => [boule(r, 10), '#1a1518', [x, y - 0.03, z], O, [1, 0.6, 1], MOUILLE]),
    ...[-1, 1].flatMap((k) => [...[-0.45, 0.05, 0.5].map((z) => [cyl(0.05, 0.04, 0.55, 6), '#1a1518', [k * 0.92, 0.14, z], [0, 0, k * 0.9], 1, GOMME]), [cyl(0.025, 0.025, 0.5, 5), '#1a1518', [k * 0.2, 1.02, 0.95], [0.5, 0, k * -0.4], 1, GOMME], [boule(0.06, 7), '#1a1518', [k * 0.29, 1.24, 1.07], O, 1, MOUILLE]]), ...yeuxFins(0.6, 1.1, 0.2, 0.15),
  ]),
  plage: (c) => fab([ // crabe
    [bosseler(boule(0.78, 22), 0.05), (x, y) => (y < 0.42 ? '#f0b48c' : c.danger), [0, 0.58, 0], O, [1.2, 0.62, 0.9], MOUILLE],
    ...[-0.5, -0.2, 0.15, 0.45].map((x, i) => [boule(0.09, 7), '#ff8d72', [x, 1.02 - Math.abs(x) * 0.2, -0.1 + (i % 2) * 0.25], O, [1, 0.5, 1], MOUILLE]),
    ...[-1, 1].flatMap((k) => [...[-0.4, -0.08, 0.24].flatMap((z) => [[cyl(0.075, 0.09, 0.62, 8), c.danger, [k * 0.98, 0.6, z], [0, 0, k * -1.05], 1, MOUILLE], [cone(0.075, 0.8, 8), '#b52636', [k * 1.31, 0.37, z], [PI, 0, k * -0.2], 1, MOUILLE]]),
      [cyl(0.1, 0.12, 0.6, 8), c.danger, [k * 0.82, 0.72, 0.62], [1, 0, k * -0.7], 1, MOUILLE], [boule(0.3, 14), c.danger, [k * 1.02, 0.85, 0.95], [0, 0, k * -0.2], [0.85, 1.05, 0.7], MOUILLE], [cone(0.15, 0.5, 10), c.danger, [k * 0.88, 1.24, 1], [0, 0, k * 0.25], [1, 1, 0.7], MOUILLE], [cone(0.12, 0.42, 10), '#ffb59c', [k * 1.16, 1.2, 1], [0, 0, k * -0.25], [1, 1, 0.7], MOUILLE],
      [cyl(0.05, 0.06, 0.4, 7), c.danger, [k * 0.24, 1.1, 0.42], O, 1, MOUILLE]]), ...yeuxFins(1.36, 0.44, 0.24, 0.17),
  ]),
  chantier: (c) => fab([ // petit rouleau compresseur
    [rb(1.35, 0.6, 0.95, 0.14), c.danger, [0, 0.85, -0.05], O, 1, PEINT], [boite(0.9, 0.08, 1), NOIR, [0, 1.95, -0.1], O, 1, PEINT], ...[-0.38, 0.38].flatMap((x) => [-0.5, 0.3].map((z) => [cyl(0.035, 0.035, 0.85, 6), ACIER, [x, 1.55, z], O, 1, METAL])), [rb(0.5, 0.4, 0.4, 0.08), NOIR, [0, 1.25, -0.3], O, 1, GOMME],
    ...[-0.62, 0.62].flatMap((x) => [[cyl(0.36, 0.36, 1.05, 20), ACIER, [x, 0.36, 0], [PI / 2, 0, 0], 1, METAL], [cyl(0.14, 0.14, 1.12, 10), NOIR, [x, 0.36, 0], [PI / 2, 0, 0], 1, METAL]]), [cyl(0.05, 0.05, 0.5, 6), ACIER, [0.45, 1.35, -0.4], O, 1, METAL], [boule(0.12, 10), '#ffb02e', [0, 2.06, -0.1], O, 1, VERRE], ...yeuxFins(0.92, 0.46, 0.27, 0.17), [boite(0.5, 0.05, 0.04), NOIR, [0, 0.66, 0.44], O, 1, GOMME],
  ]),
  banquise: (c) => fab([...pingouin(0, 0, 1), [tour([[0.35, 1.55], [0.37, 1.72], [0.25, 1.95], [0, 2.05]], 16), c.danger, [0, 0.2, 0], O, 1, TISSU], [tore(0.33, 0.075, 7, 18), '#f5f1e8', [0, 1.77, 0], [PI / 2, 0, 0], 1, TISSU], [boule(0.13, 9), '#f5f1e8', [0, 2.27, 0], O, 1, TISSU], [tore(0.4, 0.1, 7, 18), c.danger, [0, 1.2, 0], [PI / 2, 0, 0], 1, TISSU], [rb(0.2, 0.55, 0.09, 0.03, 1), c.danger, [0.24, 0.92, 0.52], [-0.1, 0, 0.15], 1, TISSU]]),
  tuyaux: (c) => fab([ // boule à piquants
    [boule(0.72, 24), c.sable, [0, 0.74, 0], O, 1, MOUILLE], [boule(0.6, 16), '#c7a5ec', [0, 0.62, 0.2], O, [0.9, 0.8, 0.95], PLUME],
    ...[[0, 1.5, 0, 0, 0], [-0.55, 1.32, 0.05, 0, 0.75], [0.55, 1.32, 0.05, 0, -0.75], [0, 1.3, -0.55, -0.8, 0], [-0.82, 0.78, -0.05, 0, 1.5], [0.82, 0.78, -0.05, 0, -1.5], [-0.45, 1.05, -0.62, -1.1, 0.6], [0.45, 1.05, -0.62, -1.1, -0.6], [0, 0.72, -0.85, -1.57, 0]].map(([x, y, z, a, b]) => [cone(0.17, 0.5, 12), '#f3e3c0', [x, y, z], [a, 0, b], 1, MOUILLE]),
    ...[-0.32, 0.32].map((x) => [boule(0.28, 12), c.danger, [x, 0.12, 0.2], O, [1, 0.5, 1.4], PEINT]), ...yeuxFins(0.94, 0.6, 0.24, 0.19), ...[-1, 1].map((k) => [boite(0.32, 0.07, 0.08), NOIR, [k * 0.25, 1.18, 0.68], [0, 0, k * 0.35], 1, GOMME]),
  ]),
};
const L = 3.9;
export const piecesFines = (theme, c) => ({
  portique: fab([-1, 1].flatMap((k) => [[boite(0.12, 7, 0.55), '#59616f', [k * (L + 0.4), 2.9, 0], O, 1, PEINT], [boite(0.5, 7, 0.12), '#59616f', [k * (L + 0.4), 2.9, 0.24], O, 1, PEINT], [boite(0.5, 7, 0.12), '#59616f', [k * (L + 0.4), 2.9, -0.24], O, 1, PEINT], [boite(0.8, 0.12, 0.9), ACIER, [k * (L + 0.4), 0.06, 0], O, 1, METAL]]).concat([
    [boite(2 * L + 1.6, 0.12, 0.6), c.piece, [0, 6.62, 0], O, 1, PEINT], [boite(2 * L + 1.6, 0.12, 0.6), c.piece, [0, 6.14, 0], O, 1, PEINT], [boite(2 * L + 1.6, 0.5, 0.14), c.piece, [0, 6.38, 0], O, 1, PEINT], [cyl(0.3, 0.3, 0.95, 18), ACIER, [0, 6.1, 0], [PI / 2, 0, 0], 1, METAL]])),
  marteau: fab([[cyl(0.1, 0.1, 4.7, 12), ACIER, [0, -2.4, 0], O, 1, METAL], [rb(0.5, 0.6, 0.5, 0.08), NOIR, [0, -4.2, 0], O, 1, METAL], [tour([[0, -0.78], [0.78, -0.78], [0.86, -0.7], [0.86, -0.42], [0.76, -0.36], [0.76, 0.36], [0.86, 0.42], [0.86, 0.7], [0.78, 0.78], [0, 0.78]], 26), (x) => (Math.abs(x) < 0.4 ? '#f4f2ec' : c.danger), [0, -5.1, 0], [0, 0, PI / 2], 1, PEINT],
    ...[-1, 1].flatMap((k) => cercle(6, (a) => [cyl(0.07, 0.07, 0.06, 6), ACIER, [k * 0.8, -5.1 + Math.cos(a) * 0.55, Math.sin(a) * 0.55], [0, 0, PI / 2], 1, METAL]))]),
  barre: fab([[cyl(0.24, 0.24, 2, 16, 1), '#f4f2ec', [0, 0.6, 0], [0, 0, PI / 2], 1, PEINT], ...[-0.875, -0.625, -0.375, -0.125, 0.125, 0.375, 0.625, 0.875].filter((_, i) => i % 2 === 0).map((x) => [cyl(0.262, 0.262, 0.125, 16), c.danger, [x, 0.6, 0], [0, 0, PI / 2], [1, 2, 1], PEINT]), ...[-1, 1].map((k) => [cyl(0.27, 0.27, 0.03, 16), ACIER, [k * 0.99, 0.6, 0], [0, 0, PI / 2], 1, METAL])]),
  axe: fab([[tour([[0.62, 0], [0.62, 0.12], [0.42, 0.2], [0.36, 0.9], [0.46, 0.95], [0.46, 1.1], [0, 1.15]], 22), '#7d8592', O, O, 1, METAL], [boule(0.26, 14), '#ffb02e', [0, 1.2, 0], O, 1, VERRE], ...cercle(6, (a) => [cyl(0.05, 0.05, 0.06, 6), ACIER, [Math.cos(a) * 0.53, 0.15, Math.sin(a) * 0.53], O, 1, METAL])]),
  bumper: fab([[tour([[1, 0], [1, 0.12], [0.8, 0.2], [0.72, 0.62], [0.95, 0.7], [1, 0.85], [0.92, 1], [0.6, 1.06], [0, 1.08]], 26), (x, y) => (y > 0.66 && y < 1.04 ? c.danger : y > 1.04 ? '#f4f2ec' : '#8a93a2'), O, O, 1, PEINT], [boule(0.5, 18), c.piece, [0, 1.06, 0], O, [1, 0.55, 1], VERRE], [tore(0.62, 0.06, 7, 24), ACIER, [0, 1.07, 0], [PI / 2, 0, 0], 1, METAL], [tore(0.76, 0.07, 7, 24), NOIR, [0, 0.42, 0], [PI / 2, 0, 0], 1, GOMME]]),
  pilon: fab([[rb(2, 1.3, 2, 0.12), '#6b7482', [0, 1.05, 0], O, 1, METAL], [boite(2.04, 0.34, 2.04), c.piece, [0, 0.2, 0], O, 1, PEINT], ...[-0.75, -0.25, 0.25, 0.75].map((x) => [boite(0.2, 0.42, 2.06), NOIR, [x, 0.2, 0], [0, 0, 0.5], 1, PEINT]), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => [cyl(0.09, 0.09, 0.1, 6), ACIER, [x * 0.8, 1.72, z * 0.8], O, 1, METAL])), [cyl(0.26, 0.26, 3, 16), '#d5dae1', [0, 3.1, 0], O, 1, METAL], [cyl(0.42, 0.42, 3.4, 16), c.danger, [0, 6, 0], O, 1, PEINT], ...yeuxFins(1.15, 0.98, 0.36, 0.23)]),
  quille: fab([[tour([[0, 0], [0.2, 0], [0.25, 0.08], [0.3, 0.32], [0.285, 0.5], [0.2, 0.72], [0.135, 0.86], [0.13, 0.94], [0.17, 1.08], [0.155, 1.2], [0.08, 1.27], [0, 1.28]], 22), (x, y) => ((y > 0.76 && y < 0.84) || (y > 0.88 && y < 0.93) ? c.danger : '#f8f5ee'), O, O, 1, [0.12, 0, 0]], [cyl(0.168, 0.182, 0.06, 20), c.danger, [0, 0.79, 0], O, 1, PEINT], [cyl(0.142, 0.145, 0.05, 20), c.danger, [0, 0.9, 0], O, 1, PEINT]]),
  piece: fab([[tour([[0.3, -0.05], [0.33, -0.08], [0.43, -0.08], [0.45, -0.05], [0.45, 0.05], [0.43, 0.08], [0.33, 0.08], [0.3, 0.05]], 26), c.piece, O, [PI / 2, 0, 0], 1, OR], [cyl(0.32, 0.32, 0.07, 24), '#f7bb2a', O, [PI / 2, 0, 0], 1, OR], ...cercle(5, (a) => [cone(0.075, 0.2, 4), '#ffe27a', [Math.sin(a) * 0.1, Math.cos(a) * 0.1, 0], [0, 0, -a], [1, 1, 0.75], OR])]),
  drapeau: fab([[cyl(0.05, 0.06, 2.6, 8), ACIER, [0, 1.3, 0], O, 1, METAL], [boule(0.09, 8), c.piece, [0, 2.62, 0], O, 1, OR], [voile(1.1, 0.9, 0.16), c.fleur, [0, 1.7, 0], [0, PI / 2, 0], 1, TISSU]]),
});
export const BLOCS_FINS = {
  jardin: (c) => fab([[boite(1.96, 1.1, 1.96), '#2f5c26', [0, 0.6, 0], O, 1, TERRE], ...Array.from({ length: 34 }, (_, i) => [bosseler(new THREE.IcosahedronGeometry(0.3, 1), 0.35), i % 3 ? c.bloc : c.bloc2, [-0.85 + ((i * 0.618) % 1) * 1.7, 0.25 + ((i * 0.37) % 1) * 1, i % 5 < 2 ? -0.88 : i % 5 < 4 ? 0.88 : 0], O, [0.8, 1, 1], PLUME]), ...Array.from({ length: 14 }, (_, i) => [bosseler(new THREE.IcosahedronGeometry(0.32, 1), 0.35), i % 2 ? c.bloc2 : c.bloc, [-0.85 + (i % 7) * 0.28, 1.12, i < 7 ? -0.45 : 0.45], O, 1, PLUME]), ...[[-0.6, 0.75], [0.1, 0.5], [0.65, 0.85], [-0.2, 1], [0.4, 0.3]].map(([x, y], i) => [boule(0.1, 8), i % 2 ? '#f6e3ea' : '#ea6f9c', [x, y, 1.16], O, 1, PLUME])]),
  chantier: (c) => fab([[boite(2, 0.35, 2), '#a9a69f', [0, 0.18, 0], O, 1, CREPI], [boite(1.96, 0.9, 1.1), '#b3b0a8', [0, 0.78, 0], O, 1, CREPI], ...[-0.75, -0.25, 0.25, 0.75].flatMap((x, i) => [-1, 1].map((k) => [boite(0.36, 0.34, 0.04), i % 2 ? NOIR : c.piece, [x, 0.85, k * 0.57], [0, 0, 0.35], 1, PEINT])), ...[-0.7, 0.7].map((x) => [tore(0.13, 0.035, 6, 12), ACIER, [x, 1.26, 0], O, 1, METAL])]),
  banquise: (c) => fab([[bosseler(new THREE.BoxGeometry(2, 1.25, 2, 5, 4, 5), 0.07, true), (x, y) => (y > 1.02 ? '#f6fafc' : y > 0.5 ? '#9fd4ec' : '#6db6d9'), [0, 0.65, 0], O, 1, GLACE], [bosseler(rb(2.02, 0.24, 2.02, 0.1), 0.05), '#f8fbfd', [0, 1.27, 0], O, 1, NEIGE]]),
};
