// Monde dinosaure : nids et obstacles codés (les bêtes et les plantes sont dans faune.js). Même format de pièces que modeles.js. Avant = +z.
import { THREE } from '@kit/three.js';
import { fab, boite, cyl, cone, boule, bosseler } from './objets.js';
import { yeuxFins, MOUILLE, PLUME, BOIS, TERRE, CREPI } from './modeles.js';

const PI = Math.PI, O = [0, 0, 0], ECAILLE = [0.48, 0, 0.5], OS = [0.6, 0, 0.35];
const IVOIRE = '#e9dfc6', NOIR = '#1c1a18';
const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);

// Tube organique : points [x, y, z, rayon, largeur relative] ; plan = axe perpendiculaire à la courbe
function tube(pts, m = 12, n = pts.length * 3, plan = X) {
  const V = (f) => new THREE.CatmullRomCurve3(pts.map(f), false, 'catmullrom', 0.5);
  const C = V((a) => new THREE.Vector3(a[0], a[1], a[2])), R = V((a) => new THREE.Vector3(a[3], a[4] || 1, 0));
  const pos = [], idx = [], c = new THREE.Vector3(), r = new THREE.Vector3(), up = new THREE.Vector3(), cote = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    C.getPoint(i / n, c); R.getPoint(i / n, r);
    const t = C.getTangent(i / n);
    up.crossVectors(t, plan).normalize(); cote.crossVectors(up, t).normalize();
    for (let j = 0; j < m; j++) {
      const a = (j / m) * PI * 2, x = Math.cos(a) * Math.max(0.005, r.x) * r.y, y = Math.sin(a) * Math.max(0.005, r.x);
      pos.push(c.x + cote.x * x + up.x * y, c.y + cote.y * x + up.y * y, c.z + cote.z * x + up.z * y);
      if (i < n) { const p = i * m + j, q = i * m + ((j + 1) % m); idx.push(p, q, p + m, q, q + m, p + m); }
    }
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const miroir = (f) => [-1, 1].flatMap(f);
// Ventre clair : le même corps, un peu plus bas et plus fin
const ventre = (pts, k = 0.93, d = 0.12) => pts.map(([x, y, z, r, l]) => [x, y - r * d, z, r * k, (l || 1) * 0.96]);
const raye = (a, b, f, l = 0.45) => (x, y, z) => (Math.sin(z * f + Math.sin(y * 3 + x) * 0.9) > l ? b : a);
const griffes = (x, z, y, r, e, hex = '#2b2620') => [-1, 0, 1].map((k) => [cone(r, r * 3.2, 7), hex, [x + k * e, y, z - Math.abs(k) * r], [PI / 2 + 0.25, 0, -k * 0.25], 1, MOUILLE]);
const patte = (x, z, h, r, hex, sombre) => [
  [tube([[x * 0.8, h + r * 0.6, z, r * 0.9], [x, h * 0.62, z + 0.04, r * 0.95], [x, h * 0.3, z - 0.04, r * 0.7], [x, 0.08, z, r * 0.82], [x, 0, z, r * 0.8]], 10, 9), hex, O, O, 1, ECAILLE],
  ...[-1, 0, 1].map((k) => [boule(r * 0.24, 6), sombre, [x + k * r * 0.46, r * 0.16, z + r * (0.76 - Math.abs(k) * 0.16)], O, 1, MOUILLE]),
];
const oeilDino = (x, y, z, r, hex = '#f2b632') => miroir((k) => [[boule(r, 9), hex, [k * x, y, z], O, 1, MOUILLE], [boule(r * 0.62, 7), '#0d0b0a', [k * (x + r * 0.42), y, z + r * 0.28], O, 1, MOUILLE]]);

const oeuf = (hex, tache) => (x, y, z) => (Math.sin(x * 7 + y * 3) * Math.sin(y * 8 + z * 2) * Math.sin(z * 7 - x) > 0.18 ? tache : hex);
const nid = (r) => Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * PI * 2; return [cyl(0.07, 0.05, r * 0.95, 5), i % 3 ? '#7a5a36' : '#9a7a4a', [Math.cos(a) * r * 0.86, 0.14 + (i % 3) * 0.12, Math.sin(a) * r * 0.86], [PI / 2 + (i % 2 ? 0.14 : -0.1), 0, a + (i % 2 ? 0.3 : -0.25), 'ZYX'].slice(0, 3), 1, BOIS]; });
export const nidOeufs = () => fab([[new THREE.TorusGeometry(1.2, 0.36, 7, 20), '#7d6039', [0, 0.25, 0], [PI / 2, 0, 0], 1, TERRE], [cyl(1.2, 1.2, 0.2, 14), '#5f4629', [0, 0.12, 0], O, 1, TERRE],
  ...[[-0.45, 0.2, '#efe3c4', '#a5794a'], [0.45, 0.3, '#cfe0d2', '#5d8a78'], [0, -0.5, '#ecd2bd', '#b8644a']].map(([x, z, a, b], i) => [boule(0.46, 14), oeuf(a, b), [x, 0.68, z], [0.2 * (i - 1), 0, 0.25 * (1 - i)], [1, 1.35, 1], MOUILLE])]);

// ---------- Obstacles et pièces de la route ----------
const os = (x0, x1, r) => [[tube([[x0, 0, 0, r], [x0 * 0.5, 0, 0, r * 0.7], [x1 * 0.5, 0, 0, r * 0.7], [x1, 0, 0, r]], 10, 8, Z), IVOIRE, [0, 0.6, 0], O, 1, OS], ...[x0, x1].flatMap((x) => miroir((k) => [[boule(r * 1.45, 10), IVOIRE, [x, 0.6, k * r * 0.95], O, [0.4, 1, 1], OS]]))];
const G1 = '#7c7a66', G2 = '#595a4c', GV = '#bcb596';
export const FORMES_DINO = (c) => ({
  bloc: fab([[tube([[-1, 0.62, 0, 0.62], [-0.3, 0.66, 0.04, 0.6], [0.4, 0.62, -0.04, 0.64], [1, 0.62, 0, 0.6]], 14, 8, Z), (x, y) => (y > 1.05 ? c.deco2 : c.tronc), O, O, 1, BOIS], ...miroir((k) => [[cyl(0.56, 0.56, 0.04, 14), '#b08a5a', [k, 0.62, 0], [0, 0, PI / 2], 1, BOIS], [cyl(0.3, 0.3, 0.05, 12), '#8f6b42', [k * 1.003, 0.62, 0], [0, 0, PI / 2], 1, BOIS]]),
    ...[[-0.6, 0.25], [0.1, -0.2], [0.65, 0.2]].map(([x, z]) => [bosseler(boule(0.34, 8), 0.3), c.deco1, [x, 1.16, z], O, [1, 0.45, 1], PLUME]), [boite(1.7, 0.4, 1.7), '#5c4a35', [0, 0.1, 0], O, 1, TERRE]]),
  mob: fab([ // bébé tricératops
    [boule(0.72, 18), (x, y) => (y < 0.42 ? '#f0dcae' : '#5fa08a'), [0, 0.66, -0.3], O, [1, 0.85, 1.1], ECAILLE], [tube([[0, 0.7, -0.9, 0.3], [0, 0.6, -1.3, 0.15], [0, 0.75, -1.6, 0.02]], 8, 6), '#5fa08a', O, O, 1, ECAILLE],
    [boule(0.86, 18), (x, y) => (Math.hypot(x, y - 1.25) > 0.66 ? '#e8743f' : '#f0b45c'), [0, 1.25, 0.12], [-0.3, 0, 0], [1, 0.9, 0.16], ECAILLE], ...Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * PI; return [cone(0.09, 0.22, 6), '#fff3d6', [Math.cos(a) * 0.88, 1.25 + Math.sin(a) * 0.76, 0.12 - Math.sin(a) * 0.24], [-0.3, 0, a - PI / 2], 1, OS]; }),
    [boule(0.56, 18), '#5fa08a', [0, 0.95, 0.52], O, [1, 0.9, 1], ECAILLE], [boule(0.3, 12), '#f0dcae', [0, 0.76, 0.96], O, [1.05, 0.7, 0.8], ECAILLE], ...miroir((k) => [[cone(0.1, 0.5, 9), '#fff3d6', [k * 0.27, 1.52, 0.75], [0.45, 0, k * -0.15], 1, OS], ...[0.25, -0.7].map((z) => [cyl(0.2, 0.23, 0.42, 10), '#4f8a76', [k * 0.45, 0.2, z], O, 1, ECAILLE])]), [cone(0.08, 0.24, 8), '#fff3d6', [0, 1.02, 1.12], [0.5, 0, 0], 1, OS], ...yeuxFins(1.08, 0.94, 0.24, 0.16),
  ]),
  roule: fab([[boule(1.05, 40), oeuf('#efe3c4', '#a8663c'), O, O, [1.22, 1, 1], MOUILLE]]),
  // Patte de géant : 2 x 2 au sol, le haut disparaît dans le ventre
  pilon: fab([[tube([[0, 9.2, 0, 1], [0, 6, 0, 0.98], [0, 3, 0, 0.78], [0, 1, 0, 0.82], [0, 0.25, 0, 0.98], [0, 0, 0, 0.95]], 18, 16), (x, y) => (Math.sin(y * 4 + x * 2) > 0.82 ? G2 : G1), O, O, 1, ECAILLE], [cyl(0.95, 0.95, 0.04, 18), GV, [0, 0.02, 0], O, 1, ECAILLE], ...[-0.8, -0.27, 0.27, 0.8].map((a) => [boule(0.24, 9), IVOIRE, [Math.sin(a) * 0.9, 0.2, Math.cos(a) * 0.9], O, [1, 0.95, 0.8], OS])]),
  portique: fab([...miroir((k) => [[tube([[k * 4.6, -0.8, 0, 0.5], [k * 4.3, 2.5, 0, 0.34], [k * 4.4, 6.7, 0, 0.27]], 9, 9), c.tronc, O, O, 1, BOIS], [bosseler(boule(0.7, 9), 0.25), c.deco1, [k * 4.4, 6.9, 0], O, [1, 0.6, 1], PLUME]]), [tube([[-5.2, 6.4, 0, 0.24], [0, 6.2, 0, 0.32], [5.2, 6.5, 0, 0.24]], 9, 10, Z), c.tronc, O, O, 1, BOIS], ...[-3, -1.4, 1.8, 3.2].map((x, i) => [cyl(0.05, 0.03, 1 + (i % 2) * 0.7, 5), c.deco2, [x, 5.7 - (i % 2) * 0.3, 0], O, 1, PLUME])]),
  marteau: fab([[cyl(0.09, 0.09, 4.5, 8), '#7d8a3f', [0, -2.2, 0], O, 1, BOIS], [bosseler(new THREE.IcosahedronGeometry(0.92, 2), 0.14, true), '#7a7064', [0, -5.1, 0], O, 1, TERRE], ...[0, 1.05, 2.1].map((a) => [new THREE.TorusGeometry(0.93, 0.06, 5, 20), '#7d8a3f', [0, -5.1, 0], [0, a, 0], 1, BOIS])]),
  barre: fab(os(-0.94, 0.94, 0.24)),
  axe: fab([[bosseler(cyl(0.5, 0.75, 0.5, 12, 2), 0.1, true), '#6d655a', [0, 0.2, 0], O, 1, TERRE], [bosseler(cyl(0.36, 0.45, 0.5, 10, 2), 0.08, true), '#7d7467', [0, 0.65, 0], O, 1, TERRE], [boule(0.3, 12), IVOIRE, [0, 1, 0], O, 1, OS]]),
  bumper: fab([[new THREE.TorusGeometry(0.76, 0.24, 8, 24), '#7d6039', [0, 0.22, 0], [PI / 2, 0, 0], 1, TERRE], ...nid(0.95), [boule(0.62, 20), oeuf('#d7e6dc', '#3f8f86'), [0, 0.92, 0], O, [1, 1.3, 1], MOUILLE]]),
  poutre: fab([[boite(1.7, 0.34, 2), IVOIRE, [0, -0.17, 0], O, 1, OS], ...Array.from({ length: 9 }, (_, i) => { const z = -0.89 + i * 0.2225; return [[boite(2, 0.42, 0.13), i % 2 ? IVOIRE : '#d9cba8', [0, -0.215, z], O, 1, OS], ...miroir((k) => [[cone(0.045, 1.5, 5), IVOIRE, [k * 1.25, -0.7, z], [PI, 0, k * 0.55], [2.2, 1, 1], OS]])]; }).flat()]),
  pont: fab([[bosseler(new THREE.BoxGeometry(2, 0.5, 2, 4, 1, 4), 0.02), '#7d7467', [0, -0.26, 0], O, 1, TERRE]]),
});
