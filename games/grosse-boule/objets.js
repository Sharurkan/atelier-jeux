// Formes du jeu, tout en code : une géométrie fusionnée par objet, couleurs par sommet.
// Repère local : -z = vers l'avant de la piste, +x = droite, y = haut.
import { robot, autoFace } from './briques.js';
import { formesCubes } from './cubes.js';
import { formesHeros } from './heros.js';
import { formesConcert } from './concert.js';
import { THREE } from '@kit/three.js';
import * as FIN from './modeles.js';
import * as DINO from './dinos.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();

// fab([[geo, couleur, [x,y,z], [rx,ry,rz], [sx,sy,sz] | n], ...]) -> géométrie fusionnée
// selonY(y) : couleur choisie par sommet selon sa hauteur (neige au sommet...)
export function fab(parts, selonY) {
  const list = parts.map(([geo, hex, p = [0, 0, 0], r = [0, 0, 0], s = 1, mt = [0.7, 0, 0.1]]) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute('uv');
    const n = g.attributes.position.count, a = new Float32Array(n * 3), b = new Float32Array(n * 3);
    if (typeof s === 'number') S.setScalar(s); else S.set(...s);
    g.applyMatrix4(M.compose(P.set(...p), Q.setFromEuler(E.set(r[0], r[1], r[2], r[3] || 'XYZ')), S));
    const f = selonY ? (x, y) => selonY(y) : typeof hex === 'function' ? hex : null, q = g.attributes.position;
    if (!f) C.set(hex);
    // une couleur par facette (carré pour les formes tournées, sinon triangle), prise en son centre : des bords nets
    const pas = geo.type === 'LatheGeometry' ? 6 : 3;
    for (let i = 0; i < n; i += pas) {
      if (f) {
        let x = 0, y = 0, z = 0;
        for (let k = i; k < i + pas; k++) { x += q.getX(k); y += q.getY(k); z += q.getZ(k); }
        C.set(f(x / pas, y / pas, z / pas));
      }
      for (let k = i; k < i + pas; k++) { a.set([C.r, C.g, C.b], k * 3); b.set(mt, k * 3); }
    }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.setAttribute('mt', new THREE.BufferAttribute(b, 3));
    return g;
  });
  return mergeGeometries(list);
}

export const boite = (x = 1, y = 1, z = 1, a = 1, b = 1, c = 1) => new THREE.BoxGeometry(x, y, z, a, b, c);
export const cyl = (a = 1, b = a, h = 1, n = 14, e = 1) => new THREE.CylinderGeometry(a, b, h, n, e);
export const cone = (r = 1, h = 1, n = 8) => new THREE.ConeGeometry(r, h, n);
export const boule = (r = 1, n = 14) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
export const caillou = (r = 1, d = 0) => new THREE.IcosahedronGeometry(r, d);

// Déforme une géométrie au hasard (toujours pareil pour un même point) : feuillage, rocher, montagne
export function bosseler(geo, force = 0.18, facettes = false) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 3.1 + v.y * 1.7) * Math.cos(v.z * 2.7 - v.y * 2.3), k = Math.sin(Math.round(v.x * 50) * 12.9 + Math.round(v.y * 50) * 78.2 + Math.round(v.z * 50) * 37.7) * 43758.5;
    v.multiplyScalar(1 + force * (n * 0.6 + (k - Math.floor(k) - 0.5)));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  if (!facettes) return geo;
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  return g;
}
const feuilles = (r) => bosseler(new THREE.IcosahedronGeometry(r, 2), 0.2);
const roche = (r, d = 1) => bosseler(new THREE.IcosahedronGeometry(r, d), 0.3, true);

const BLANC = '#ffffff', NOIR = '#2b2438';
const yeux = (y, z, e = 0.2, r = 0.15) => [
  [boule(r, 10), BLANC, [-e, y, z]], [boule(r, 10), BLANC, [e, y, z]],
  [boule(r * 0.5, 8), NOIR, [-e, y, z + r * 0.75]], [boule(r * 0.5, 8), NOIR, [e, y, z + r * 0.75]],
];

// Blocs fixes : dans une boîte de 2 x 1,3 x 2 (mise à l'échelle par demi-largeur / demi-profondeur)
const BLOCS = {
  plage: (c) => fab([
    [boite(1.7, 0.8, 1.7), c.bloc, [0, 0.4, 0]],
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([x, z]) => [
      [cyl(0.32, 0.36, 1.2, 10), c.bloc2, [x * 0.68, 0.6, z * 0.68]], [cone(0.4, 0.5, 10), c.fleur, [x * 0.68, 1.45, z * 0.68]]]),
    [cyl(0.4, 0.45, 1.5, 10), c.bloc, [0, 0.9, 0]], [cyl(0.03, 0.03, 0.9, 5), BLANC, [0, 2, 0]], [boite(0.45, 0.28, 0.04), c.danger, [0.24, 2.3, 0]],
  ].map(([a, b, p, r = [0, 0, 0], s = 1]) => [a, b, p, r, s, [1, 0, 0.75]])),
  aimants: (c) => fab([ // cube de tuiles : cadre blanc, faces de couleur
    [boite(1.86, 1.3, 1.86), '#eef3f8', [0, 0.65, 0], [0, 0, 0], 1, FIN.PEINT],
    ...[0, 1, 2, 3].flatMap((i) => { const a = i * Math.PI / 2; return [[boite(1.6, 1.04, 0.1), [c.bar1, c.bloc, c.deco2, c.deco1][i], [Math.sin(a) * 0.92, 0.65, Math.cos(a) * 0.92], [0, a, 0], 1, FIN.VERRE], [cone(0.62, 0.3, 4), [c.bar1, c.bloc, c.deco2, c.deco1][i], [Math.sin(a) * 1.02, 0.65, Math.cos(a) * 1.02], [Math.PI / 2, 0, a, 'YXZ'], [1, 0.5, 1], FIN.VERRE]]; }).map((x) => (x[3][3] ? [x[0], x[1], x[2], [Math.PI / 2, x[3][2], 0, 'YXZ'], x[4], x[5]] : x)),
    [boite(1.6, 0.1, 1.6), c.bloc2, [0, 1.3, 0], [0, 0, 0], 1, FIN.VERRE],
  ]),
  briques: (c) => fab([[boite(1.98, 0.62, 1.98), c.bloc2, [0, 0.31, 0], [0, 0, 0], 1, FIN.PEINT], [boite(1.98, 0.62, 1.98), c.piece, [0, 0.96, 0], [0, 0, 0], 1, FIN.PEINT], ...[-0.5, 0.5].flatMap((x) => [-0.5, 0.5].map((z) => [cyl(0.3, 0.3, 0.16, 12), c.piece, [x, 1.34, z], [0, 0, 0], 1, FIN.PEINT]))]),
  tuyaux: (c) => fab([ // mur de briques, bloc étoile au milieu
    [boite(1.96, 1.2, 1.96), '#fff3d6', [0, 0.6, 0]],
    ...[0, 1, 2].flatMap((r) => [-1, 0, 1].map((i) => [boite(i && r % 2 ? 0.36 : 0.62, 0.36, 2), c.bloc, [i * (r % 2 ? 0.55 : 0.67) + (r % 2 ? Math.sign(i) * 0.26 : 0), 0.2 + r * 0.4, 0]])),
    [boite(0.62, 1.25, 2.1), c.piece, [0, 0.63, 0]], [caillou(0.2, 0), BLANC, [0, 0.65, 1], [0, 0, 0], [1, 1.2, 0.9]],
  ]),
  espace: (c) => fab([[boite(2, 1.2, 2), c.bloc, [0, 0.6, 0]], [boite(2.05, 0.18, 2.05), c.piece, [0, 0.9, 0]]]),
};


// Bêtes et engins qui vont et viennent (rayon 0,85), tournés vers le joueur (+z)
const MOBILES = {
  briques: (c) => robot(c),
  aimants: (c) => fab([ // aimant en fer à cheval, debout, avec des yeux
    [new THREE.TorusGeometry(0.62, 0.26, 14, 26, Math.PI), c.bar1, [0, 0.95, 0], [0, 0, Math.PI], 1, FIN.PEINT],
    ...[-1, 1].flatMap((k) => [[cyl(0.26, 0.26, 0.34, 16), c.bar1, [k * 0.62, 1.1, 0], [0, 0, 0], 1, FIN.PEINT], [cyl(0.27, 0.27, 0.36, 16), '#dfe4ea', [k * 0.62, 1.44, 0], [0, 0, 0], 1, FIN.METAL]]),
    ...yeux(0.62, 0.28, 0.2, 0.16),
  ]),
  espace: (c) => fab([ // soucoupe
    [boule(0.95), c.danger, [0, 0.55, 0], [0, 0, 0], [1, 0.32, 1]], [boule(0.5), c.bloc2, [0, 0.8, 0]],
    ...[0, 1, 2, 3, 4, 5].map((i) => [boule(0.1, 6), c.piece, [Math.cos(i * 1.047) * 0.85, 0.5, Math.sin(i * 1.047) * 0.85]]),
    ...yeux(0.95, 0.42, 0.17, 0.13),
  ]),
};

const ROULES = {
  briques: () => autoFace(),
  tuyaux: (c) => fab([[boule(1.1, 20), NOIR], [new THREE.TorusGeometry(1.06, 0.12, 6, 24), c.danger], ...[0, 1, 2, 3].map((i) => [boule(0.2, 7), c.piece, [Math.cos(i * 1.57) * 0.75, Math.sin(i * 1.57) * 0.75, 0.75]])]),
  banquise: (c) => fab([[caillou(1.1, 2), BLANC], ...[0, 1, 2, 3, 4].map((i) => [boule(0.3, 7), c.bloc, [Math.cos(i * 1.26) * 0.88, Math.sin(i * 1.26) * 0.88, (i % 2) * 0.3]])]),
  espace: (c) => fab([[caillou(1.1, 1), c.danger], ...[0, 1, 2, 3, 4].map((i) => [boule(0.28, 7), NOIR, [Math.cos(i * 1.26) * 0.85, Math.sin(i * 1.26) * 0.85, (i % 2) * 0.3]])]),
};

export function creerFormes(theme, c) {
  return {
    bloc: !['dino', 'cubes', 'heros', 'concert'].includes(theme) && (FIN.BLOCS_FINS[theme] || BLOCS[theme])(c),
    tuyau: fab(FIN.tuyauFin(c)),
    mob: !['dino', 'cubes', 'heros', 'concert'].includes(theme) && (FIN.BETES[theme] || MOBILES[theme])(c),
    roule: (ROULES[theme] || ROULES.banquise)(c),
    ...FIN.piecesFines(theme, c),
    // canon : la boule entre par l'arrière (z = 2), le tube pointe vers l'avant et le haut
    canon: fab([
      [new THREE.LatheGeometry([[1.25, -2.4], [1.55, -2.4], [1.75, -1.6], [1.6, 0], [1.45, 2.6], [1.42, 4], [1.72, 4.1], [1.72, 4.7], [1.2, 4.7], [1.2, 3.8], [1.2, -2.4]].map(([x, y]) => new THREE.Vector2(x, y)), 30), '#3c4048', [0, 1.7, -0.8], [-0.95, 0, 0], 1, FIN.METAL],
      ...[-1.1, 0.6, 2.2].map((y) => [new THREE.TorusGeometry(1.66 - y * 0.06, 0.13, 8, 28), c.piece, [0, 1.7 + y * 0.58, -0.8 - y * 0.813], [Math.PI / 2 - 0.95, 0, 0], 1, FIN.OR]),
      ...[-1, 1].flatMap((k) => [[boite(0.45, 1.5, 4), c.tronc, [k * 2, 0.75, -0.3], [0.12, 0, 0], 1, FIN.BOIS], [new THREE.TorusGeometry(1.05, 0.2, 8, 24), c.tronc, [k * 2.4, 1.05, -0.6], [0, Math.PI / 2, 0], 1, FIN.BOIS], [cyl(0.28, 0.28, 0.5, 12), '#8b919c', [k * 2.4, 1.05, -0.6], [0, 0, Math.PI / 2], 1, FIN.METAL], ...[0, 0.785, 1.571, 2.356].map((a) => [boite(0.14, 2, 0.16), c.tronc, [k * 2.4, 1.05, -0.6], [a, 0, 0], 1, FIN.BOIS])]),
    ]),
    saut: fab([[cyl(1.5, 1.6, 0.2, 22), c.bloc2, [0, 0.1, 0]], [cyl(1.25, 1.25, 0.24, 22), c.fleur, [0, 0.12, 0]], [cyl(0.7, 0.7, 0.27, 18), BLANC, [0, 0.13, 0]]]),
    boost: fab([0, 1, 2].flatMap((i) => [-1, 1].map((k) => [boite(1.25, 0.06, 0.42), i === 1 ? BLANC : c.piece, [k * 0.5, 0.04, 0.9 - i * 0.9], [0, k * -0.7, 0]]))),
    pont: fab([[boite(2, 0.5, 2), c.piste1, [0, -0.26, 0]], [boite(0.12, 0.54, 2), c.piece, [-0.94, -0.25, 0]], [boite(0.12, 0.54, 2), c.piece, [0.94, -0.25, 0]]]),
    arrivee: fab([
      [cyl(0.25, 0.3, 5.4, 12), BLANC, [-5.6, 2.2, 0]], [cyl(0.25, 0.3, 5.4, 12), BLANC, [5.6, 2.2, 0]],
      ...Array.from({ length: 24 }, (_, i) => [boite(0.94, 0.55, 0.3), (i + Math.floor(i / 12)) % 2 ? NOIR : BLANC, [-5.17 + (i % 12) * 0.94, 4.4 + Math.floor(i / 12) * 0.55, 0]]),
      ...Array.from({ length: 22 }, (_, i) => [boite(0.9, 0.04, 0.5), (i + Math.floor(i / 11)) % 2 ? NOIR : BLANC, [-4.5 + (i % 11) * 0.9, 0.02, Math.floor(i / 11) * 0.5]]),
    ]),
    ...(theme === 'dino' && DINO.FORMES_DINO(c)),
    ...(theme === 'cubes' && formesCubes(c)),
    ...(theme === 'heros' && formesHeros(c)),
    ...(theme === 'concert' && formesConcert()),
  };
}

// Décor posé au sol (ou flottant) autour de la piste : [géométrie, nombre, rayon, échelle min, max, hauteur, lumineux, matières fines, ligne d'eau]
export function creerDecor(theme, c) {
  const D = {
    jardin: () => [
      [fab([[cyl(0.26, 0.5, 2.6, 9), c.tronc, [0, 1.3, 0]], [cyl(0.1, 0.18, 1.4, 6), c.tronc, [0.5, 2.3, 0], [0, 0, -0.8]], [feuilles(1.5), c.deco1, [0, 3.5, 0]], [feuilles(1.1), c.deco2, [0.9, 4, 0.4]], [feuilles(1), c.deco1, [-0.9, 3.7, -0.3]], [feuilles(0.95), c.deco2, [-0.1, 4.6, 0.1]]]), 60, 2, 1.6, 3, null, 0, 0, 0, 'vent'],
      [fab([[cyl(0.1, 0.1, 3, 6), c.deco1, [0, 1.5, 0]], ...[0, 1, 2, 3, 4, 5].map((i) => [boule(0.42, 8), c.fleur, [Math.cos(i * 1.047) * 0.62, 3 + Math.sin(i * 1.047) * 0.62, 0]]), [boule(0.42, 8), c.piece, [0, 3, 0.12]]]), 45, 1, 1.5, 2.6, null, 0, 0, 0, 'danse'],
      [fab([[feuilles(1.5), c.deco1, [0, 0.5, 0]], [feuilles(1.2), c.deco2, [1.5, 0.4, 0.5]], [feuilles(1.1), c.deco1, [-1.4, 0.3, 0.3]]]), 40, 3.4, 1, 2.2],
    ],
    plage: () => [
      [FIN.palmier(c), 36, 4.6, 1.2, 2, null, 0, 1, 0, 'vent'],
      [FIN.parasol(c), 22, 4.2, 1.2, 2, null, 0, 1],
      [FIN.voilier(c), 18, 9, 1.2, 1.8, null, 0, 1, 0.26, 'navigue'],
    ],
    chantier: () => [
      [FIN.echafaudage(c), 26, 3.4, 1.2, 2, null, 0, 1],
      [FIN.grue(c), 11, 10, 1.1, 1.6, null, 0, 1, 0, 'grue'],
      [fab([[bosseler(cone(2.6, 2.2, 18), 0.2, true), c.sable, [0, 1, 0]], [bosseler(cone(1.5, 1.4, 16), 0.2, true), c.sable, [2, 0.6, 0.6]]]), 34, 3.2, 1, 2],
    ],
    banquise: () => [
      [fab([[roche(2.4, 2), c.deco1, [0, 1.2, 0], [0.3, 0.5, 0], [1, 1.5, 1]], [roche(1.6, 1), BLANC, [1.6, 0.6, 0.6], [0.8, 0, 0.3]], [cyl(3.8, 4.2, 0.5, 9), BLANC]]), 46, 4.2, 1, 2.4],
      [fab([[cyl(3, 3.3, 0.5, 9), BLANC], [cyl(0.25, 0.3, 1.2, 6), c.tronc, [0, 0.7, 0]], ...[0, 1, 2, 3].flatMap((i) => [[bosseler(cone(1.5 - i * 0.3, 1.5, 11), 0.13), c.deco2, [0, 1.7 + i * 0.8, 0], [0, i, 0]], [bosseler(cone(1.2 - i * 0.25, 1.05, 11), 0.13), BLANC, [0, 2 + i * 0.8, 0], [0, i, 0]]])]), 40, 3.3, 1.3, 2.2, null, 0, 0, 0, 'vent'],
      [FIN.igloo(), 14, 3.4, 1.2, 2, null, 0, 1],
    ],
    aimants: () => [], // tout vient de tuiles.js, par decor.js
    concert: () => [], // tout vient de concert.js, par decor.js
    heros: () => [], // tout vient de heros.js, par decor.js
    cubes: () => [], // tout vient de cubes.js, par decor.js
    briques: () => [], // tout vient de briques.js, par decor.js
    dino: () => [], // tout vient de faune.js (modèles) et de decor.js
    tuyaux: () => [
      [fab([[boule(3, 16), c.deco1, [0, 0, 0], [0, 0, 0], [1, 1.5, 1]], [boule(2, 14), c.deco2, [2.8, 0, 0.8], [0, 0, 0], [1, 1.3, 1]], ...[-0.55, 0.55].map((x) => [boule(0.28, 8), NOIR, [x, 2.4, 2.35], [0, 0, 0], [0.7, 1.6, 0.6]])]), 34, 4.8, 1, 2, null, 0, 0, 0, 'rebond'],
      [fab(FIN.tuyauFin(c, 5)), 26, 1, 1.4, 2.4, null, 0, 1],
      [FIN.champignon(c), 28, 1.8, 1.4, 2.6, null, 0, 1, 0, 'rebond'],
      [fab([[boule(1.5), BLANC], [boule(1.1), BLANC, [1.6, -0.2, 0]], [boule(1.1), BLANC, [-1.6, -0.2, 0]]]), 26, 2.7, 1, 2, [8, 20], 1, 0, 0, 'derive'],
      [fab([-2, -1, 0, 1, 2].map((i) => [boite(0.96, 0.96, 0.96), i % 2 ? c.piece : c.bloc, [i, 0, 0]])), 20, 2.5, 1.2, 1.8, [1, 9], 0, 0, 0, 'bulle'],
    ],
    espace: () => [
      [fab([[caillou(1.4, 0), c.deco1], [caillou(0.7, 0), c.deco2, [1.1, 0.4, 0]]]), 70, 2, 0.6, 2, [-14, 12], 0, 0, 0, 'culbute'],
      [fab([[boule(2.6, 22), c.fleur], [new THREE.TorusGeometry(4.2, 0.35, 4, 36), c.piece, [0, 0, 0], [1.2, 0.3, 0], [1, 1, 0.25]]]), 7, 9, 1.6, 3.4, [-16, 14], 0, 0, 0, 'toupie'],
      [fab([[boule(2.6, 20), c.deco2], ...[0, 1, 2, 3].map((i) => [boule(0.7, 8), c.deco1, [Math.cos(i * 1.7) * 2.1, Math.sin(i * 1.7) * 2.1, 0.5]])]), 7, 7, 1.2, 3, [-18, 12], 0, 0, 0, 'toupie'],
    ],
  };
  return D[theme]();
}
