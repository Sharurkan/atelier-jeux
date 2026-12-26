// Formes du jeu, tout en code : une géométrie fusionnée par objet, couleurs par sommet.
// Repère local : -z = vers l'avant de la piste, +x = droite, y = haut.
import { THREE } from '@kit/three.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();

// fab([[geo, couleur, [x,y,z], [rx,ry,rz], [sx,sy,sz] | n], ...]) -> géométrie fusionnée
export function fab(parts) {
  const list = parts.map(([geo, hex, p = [0, 0, 0], r = [0, 0, 0], s = 1]) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute('uv');
    if (typeof s === 'number') S.setScalar(s); else S.set(...s);
    g.applyMatrix4(M.compose(P.set(...p), Q.setFromEuler(E.set(...r)), S));
    C.set(hex);
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return g;
  });
  return mergeGeometries(list);
}

export const boite = (x = 1, y = 1, z = 1) => new THREE.BoxGeometry(x, y, z);
export const cyl = (a = 1, b = a, h = 1, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
export const cone = (r = 1, h = 1, n = 8) => new THREE.ConeGeometry(r, h, n);
export const boule = (r = 1, n = 14) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
export const caillou = (r = 1, d = 0) => new THREE.IcosahedronGeometry(r, d);

const BLANC = '#ffffff', NOIR = '#2b2438';
const yeux = (y, z, e = 0.2, r = 0.15) => [
  [boule(r, 10), BLANC, [-e, y, z]], [boule(r, 10), BLANC, [e, y, z]],
  [boule(r * 0.5, 8), NOIR, [-e, y, z + r * 0.75]], [boule(r * 0.5, 8), NOIR, [e, y, z + r * 0.75]],
];

// Blocs fixes : dans une boîte de 2 x 1,3 x 2 (mise à l'échelle par demi-largeur / demi-profondeur)
const BLOCS = {
  jardin: (c) => fab([
    [boite(2, 1.1, 2), c.bloc, [0, 0.55, 0]], [boite(1.86, 0.2, 1.8), c.bloc2, [0, 1.2, 0]],
    [boule(0.12, 8), c.fleur, [-0.6, 0.7, 1]], [boule(0.12, 8), c.piece, [0.1, 0.45, 1]], [boule(0.12, 8), c.fleur, [0.65, 0.8, 1]],
  ]),
  plage: (c) => fab([
    [boite(1.7, 0.8, 1.7), c.bloc, [0, 0.4, 0]],
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([x, z]) => [
      [cyl(0.32, 0.36, 1.2, 10), c.bloc2, [x * 0.68, 0.6, z * 0.68]], [cone(0.4, 0.5, 10), c.fleur, [x * 0.68, 1.45, z * 0.68]]]),
    [cyl(0.4, 0.45, 1.5, 10), c.bloc, [0, 0.9, 0]], [cyl(0.03, 0.03, 0.9, 5), BLANC, [0, 2, 0]], [boite(0.45, 0.28, 0.04), c.danger, [0.24, 2.3, 0]],
  ]),
  chantier: (c) => fab([
    [boite(2, 1.2, 2), c.bloc, [0, 0.6, 0]],
    ...[-0.75, -0.25, 0.25, 0.75].map((x, i) => [boite(0.5, 0.35, 2.06), i % 2 ? NOIR : c.piece, [x, 0.95, 0]]),
  ]),
  banquise: (c) => fab([
    [boite(2, 1.3, 2), c.bloc, [0, 0.65, 0]], [boite(2.1, 0.22, 2.1), BLANC, [0, 1.3, 0]],
    [boite(0.5, 0.12, 2.04), BLANC, [-0.5, 0.8, 0], [0, 0, 0.5]], [boite(0.4, 0.1, 2.04), BLANC, [0.5, 0.45, 0], [0, 0, 0.5]],
  ]),
  tuyaux: (c) => fab([ // mur de briques, bloc étoile au milieu
    [boite(1.96, 1.2, 1.96), '#fff3d6', [0, 0.6, 0]],
    ...[0, 1, 2].flatMap((r) => [-1, 0, 1].map((i) => [boite(i && r % 2 ? 0.36 : 0.62, 0.36, 2), c.bloc, [i * (r % 2 ? 0.55 : 0.67) + (r % 2 ? Math.sign(i) * 0.26 : 0), 0.2 + r * 0.4, 0]])),
    [boite(0.62, 1.25, 2.1), c.piece, [0, 0.63, 0]], [caillou(0.2, 0), BLANC, [0, 0.65, 1], [0, 0, 0], [1, 1.2, 0.9]],
  ]),
  espace: (c) => fab([[boite(2, 1.2, 2), c.bloc, [0, 0.6, 0]], [boite(2.05, 0.18, 2.05), c.piece, [0, 0.9, 0]]]),
};

const tuyau = (c, h = 1.5) => [
  [cyl(0.8, 0.8, h, 18), c.bloc2, [0, h / 2, 0]], [cyl(1, 1, 0.45, 18), c.bloc2, [0, h - 0.1, 0]],
  [cyl(0.76, 0.76, 0.06, 18), NOIR, [0, h + 0.12, 0]], [boite(0.14, h - 0.35, 0.1), c.deco2, [-0.3, (h - 0.35) / 2, 0.74]],
];

// Bêtes et engins qui vont et viennent (rayon 0,85), tournés vers le joueur (+z)
const MOBILES = {
  jardin: (c) => fab([ // coccinelle
    [boule(0.85), c.danger, [0, 0.35, 0], [0, 0, 0], [1, 0.95, 1]], [boule(0.45), NOIR, [0, 0.45, 0.72]],
    [boite(0.05, 0.05, 1.5), NOIR, [0, 1.12, 0]],
    ...[[-0.45, 0.95, 0.2], [0.45, 0.95, 0.2], [-0.5, 0.85, -0.35], [0.5, 0.85, -0.35]].map((p) => [boule(0.17, 8), NOIR, p]),
    ...yeux(0.65, 1.05, 0.18, 0.13),
  ]),
  plage: (c) => fab([ // crabe
    [boule(0.7), c.danger, [0, 0.55, 0], [0, 0, 0], [1.15, 0.7, 0.85]],
    [boule(0.28, 10), c.danger, [-1, 0.75, 0.4], [0, 0, 0], [1, 1.2, 0.7]], [boule(0.28, 10), c.danger, [1, 0.75, 0.4], [0, 0, 0], [1, 1.2, 0.7]],
    ...[-1, 1].flatMap((k) => [-0.35, 0, 0.35].map((z) => [boite(0.55, 0.1, 0.1), c.danger, [k * 0.8, 0.25, z], [0, 0, k * -0.6]])),
    ...yeux(1.15, 0.35, 0.22, 0.17),
  ]),
  chantier: (c) => fab([ // petit rouleau de chantier
    [boite(1.3, 0.7, 0.9), c.danger, [0, 0.75, 0]], [boite(0.8, 0.6, 0.7), c.piece, [0, 1.35, -0.05]],
    [cyl(0.32, 0.32, 1, 12), NOIR, [-0.5, 0.32, 0], [Math.PI / 2, 0, 0]], [cyl(0.32, 0.32, 1, 12), NOIR, [0.5, 0.32, 0], [Math.PI / 2, 0, 0]],
    ...yeux(0.85, 0.47, 0.25, 0.17),
  ]),
  banquise: (c) => fab([ // pingouin
    [boule(0.7), NOIR, [0, 0.8, 0], [0, 0, 0], [1, 1.25, 0.95]], [boule(0.55), BLANC, [0, 0.7, 0.24], [0, 0, 0], [1, 1.2, 0.9]],
    [cone(0.14, 0.35, 6), c.piece, [0, 1.2, 0.8], [Math.PI / 2, 0, 0]],
    [boule(0.25, 8), c.piece, [-0.3, 0.08, 0.3], [0, 0, 0], [1, 0.4, 1.4]], [boule(0.25, 8), c.piece, [0.3, 0.08, 0.3], [0, 0, 0], [1, 0.4, 1.4]],
    [boule(0.35, 8), c.danger, [0, 1.62, 0], [0, 0, 0], [1, 0.7, 1]],
    ...yeux(1.38, 0.55, 0.2, 0.12),
  ]),
  tuyaux: (c) => fab([ // boule à piquants
    [boule(0.7), c.sable, [0, 0.72, 0]],
    ...[[0, 1.5, 0, 0, 0], [-0.62, 1.25, 0, 0, 0.8], [0.62, 1.25, 0, 0, -0.8], [0, 1.25, -0.6, -0.8, 0], [-0.8, 0.7, -0.1, 0, 1.57], [0.8, 0.7, -0.1, 0, -1.57]].map(([x, y, z, a, b]) => [cone(0.22, 0.45, 7), c.danger, [x, y, z], [a, 0, b]]),
    [boule(0.26, 8), c.danger, [-0.32, 0.1, 0.2], [0, 0, 0], [1, 0.5, 1.4]], [boule(0.26, 8), c.danger, [0.32, 0.1, 0.2], [0, 0, 0], [1, 0.5, 1.4]],
    ...yeux(0.9, 0.6, 0.23, 0.18),
  ]),
  espace: (c) => fab([ // soucoupe
    [boule(0.95), c.danger, [0, 0.55, 0], [0, 0, 0], [1, 0.32, 1]], [boule(0.5), c.bloc2, [0, 0.8, 0]],
    ...[0, 1, 2, 3, 4, 5].map((i) => [boule(0.1, 6), c.piece, [Math.cos(i * 1.047) * 0.85, 0.5, Math.sin(i * 1.047) * 0.85]]),
    ...yeux(0.95, 0.42, 0.17, 0.13),
  ]),
};

const ROULES = {
  tuyaux: (c) => fab([[boule(1.1, 20), NOIR], [new THREE.TorusGeometry(1.06, 0.12, 6, 24), c.danger], ...[0, 1, 2, 3].map((i) => [boule(0.2, 7), c.piece, [Math.cos(i * 1.57) * 0.75, Math.sin(i * 1.57) * 0.75, 0.75]])]),
  banquise: (c) => fab([[caillou(1.1, 2), BLANC], ...[0, 1, 2, 3, 4].map((i) => [boule(0.3, 7), c.bloc, [Math.cos(i * 1.26) * 0.88, Math.sin(i * 1.26) * 0.88, (i % 2) * 0.3]])]),
  espace: (c) => fab([[caillou(1.1, 1), c.danger], ...[0, 1, 2, 3, 4].map((i) => [boule(0.28, 7), NOIR, [Math.cos(i * 1.26) * 0.85, Math.sin(i * 1.26) * 0.85, (i % 2) * 0.3]])]),
};

export function creerFormes(theme, c) {
  const L = 3.9; // demi-écart des pieds du portique
  const profil = [[0, 0], [0.2, 0], [0.24, 0.12], [0.3, 0.35], [0.26, 0.58], [0.14, 0.8], [0.13, 0.9], [0.18, 1.05], [0.15, 1.2], [0, 1.27]].map(([x, y]) => new THREE.Vector2(x, y));
  return {
    bloc: BLOCS[theme](c),
    tuyau: fab(tuyau(c)),
    mob: MOBILES[theme](c),
    roule: (ROULES[theme] || ROULES.banquise)(c),
    piece: fab([[cyl(0.42, 0.42, 0.13, 20), c.piece, [0, 0, 0], [Math.PI / 2, 0, 0]], [cyl(0.27, 0.27, 0.17, 5), '#fff3b0', [0, 0, 0], [Math.PI / 2, 0, 0]]]),
    quille: fab([[new THREE.LatheGeometry(profil, 14), BLANC], [cyl(0.165, 0.175, 0.07, 14), c.danger, [0, 0.8, 0]], [cyl(0.15, 0.15, 0.06, 14), c.danger, [0, 0.93, 0]]]),
    portique: fab([[boite(0.4, 7, 0.4), c.bloc2, [-L - 0.5, 2.9, 0]], [boite(0.4, 7, 0.4), c.bloc2, [L + 0.5, 2.9, 0]], [boite(2 * L + 1.8, 0.5, 0.6), c.bloc2, [0, 6.4, 0]], [cyl(0.3, 0.3, 0.9, 12), NOIR, [0, 6.1, 0], [Math.PI / 2, 0, 0]]]),
    // pivot à l'origine, tête en bas
    marteau: fab([[cyl(0.12, 0.12, 4.6, 8), NOIR, [0, -2.4, 0]], [cyl(0.85, 0.85, 1.5, 18), c.danger, [0, -5.1, 0], [0, 0, Math.PI / 2]], [cyl(0.88, 0.88, 0.35, 18), BLANC, [0, -5.1, 0], [0, 0, Math.PI / 2]]]),
    // longueur 1 de chaque côté, étirée en x
    barre: fab([-0.875, -0.625, -0.375, -0.125, 0.125, 0.375, 0.625, 0.875].map((x, i) => [boite(0.25, 0.5, 0.5), i % 2 ? BLANC : c.danger, [x, 0.6, 0]])),
    axe: fab([[cyl(0.45, 0.6, 1, 14), c.bloc2, [0, 0.5, 0]], [boule(0.4, 12), c.piece, [0, 1.05, 0]]]),
    saut: fab([[cyl(1.5, 1.6, 0.2, 22), c.bloc2, [0, 0.1, 0]], [cyl(1.25, 1.25, 0.24, 22), c.fleur, [0, 0.12, 0]], [cyl(0.7, 0.7, 0.27, 18), BLANC, [0, 0.13, 0]]]),
    boost: fab([0, 1, 2].flatMap((i) => [-1, 1].map((k) => [boite(1.25, 0.06, 0.42), i === 1 ? BLANC : c.piece, [k * 0.5, 0.04, 0.9 - i * 0.9], [0, k * -0.7, 0]]))),
    pont: fab([[boite(2, 0.5, 2), c.piste1, [0, -0.26, 0]], [boite(0.12, 0.54, 2), c.piece, [-0.94, -0.25, 0]], [boite(0.12, 0.54, 2), c.piece, [0.94, -0.25, 0]]]),
    drapeau: fab([[cyl(0.08, 0.08, 2.6, 8), BLANC, [0, 1.3, 0]], [boite(0.9, 0.55, 0.06), c.fleur, [0.5, 2.25, 0]]]),
    arrivee: fab([
      [cyl(0.25, 0.3, 5.4, 12), BLANC, [-5.6, 2.2, 0]], [cyl(0.25, 0.3, 5.4, 12), BLANC, [5.6, 2.2, 0]],
      ...Array.from({ length: 24 }, (_, i) => [boite(0.94, 0.55, 0.3), (i + Math.floor(i / 12)) % 2 ? NOIR : BLANC, [-5.17 + (i % 12) * 0.94, 4.4 + Math.floor(i / 12) * 0.55, 0]]),
      ...Array.from({ length: 22 }, (_, i) => [boite(0.9, 0.04, 0.5), (i + Math.floor(i / 11)) % 2 ? NOIR : BLANC, [-4.5 + (i % 11) * 0.9, 0.02, Math.floor(i / 11) * 0.5]]),
    ]),
  };
}

// Décor posé au sol (ou flottant) autour de la piste : [géométrie, nombre, rayon, échelle min, max, hauteur, lumineux]
export function creerDecor(theme, c) {
  const D = {
    jardin: () => [
      [fab([[cyl(0.35, 0.5, 2.2, 7), c.tronc, [0, 1.1, 0]], [caillou(1.7, 1), c.deco1, [0, 3.3, 0]], [caillou(1.1, 1), c.deco2, [0.8, 4.2, 0.3]]]), 70, 2, 1.6, 3],
      [fab([[cyl(0.1, 0.1, 3, 6), c.deco1, [0, 1.5, 0]], ...[0, 1, 2, 3, 4, 5].map((i) => [boule(0.42, 8), c.fleur, [Math.cos(i * 1.047) * 0.62, 3 + Math.sin(i * 1.047) * 0.62, 0]]), [boule(0.42, 8), c.piece, [0, 3, 0.12]]]), 45, 1, 1.5, 2.6],
      [fab([[caillou(2.2, 1), c.deco2, [0, 0.4, 0], [0, 0, 0], [1.6, 0.8, 1.3]]]), 40, 3.4, 1, 2.2],
    ],
    plage: () => [
      [fab([[cyl(3.4, 4.4, 1, 12), c.sable, [0, 0, 0]], [cyl(0.2, 0.32, 4.4, 7), c.tronc, [0.3, 2.4, 0], [0, 0, -0.14]],
        ...[0, 1, 2, 3, 4, 5].map((i) => [boule(1, 8), c.deco1, [0.6 + Math.cos(i * 1.047) * 1, 4.5, Math.sin(i * 1.047) * 1], [0, -i * 1.047, -0.35], [1.25, 0.14, 0.38]]), [boule(0.22, 7), c.tronc, [0.6, 4.3, 0.2]]]), 36, 4.4, 1.2, 2],
      [fab([[cyl(3, 4, 0.8, 12), c.sable], [cyl(0.08, 0.08, 3, 6), BLANC, [0, 1.6, 0]], ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => [new THREE.ConeGeometry(1.8, 0.9, 2, 1, false, (i * Math.PI) / 4, Math.PI / 4), i % 2 ? BLANC : c.fleur, [0, 3.2, 0]])]), 22, 4, 1.2, 2],
      [fab([[boule(1.2, 10), c.danger, [0, 0.2, 0], [0, 0, 0], [0.9, 0.5, 2]], [cyl(0.07, 0.07, 3.6, 6), c.tronc, [0, 2, 0]], [cone(1.3, 2.8, 3), BLANC, [0, 2.4, -0.2], [0, 0, 0], [0.15, 1, 1]]]), 16, 2.6, 1.4, 2.2],
    ],
    chantier: () => [
      [fab([...[-1, 1].flatMap((x) => [-1, 1].map((z) => [boite(0.35, 9, 0.35), c.deco1, [x * 1.8, 4.5, z * 1.8]])), ...[0, 1, 2, 3].map((i) => [boite(4.4, 0.35, 4.4), c.deco2, [0, i * 2.6 + 0.8, 0]])]), 26, 3.4, 1.2, 2],
      [fab([[boite(0.6, 13, 0.6), c.piece, [0, 6.5, 0]], [boite(10, 0.5, 0.5), c.piece, [2.6, 12.6, 0]], [boite(1.4, 1, 1), NOIR, [-2, 12.2, 0]], [boite(0.08, 4, 0.08), NOIR, [6, 10.6, 0]], [boite(1.2, 0.9, 1.2), c.danger, [6, 8.4, 0]], [boite(1.1, 1.2, 1.1), BLANC, [0, 11.4, 0.6]]]), 9, 9, 1.1, 1.6],
      [fab([[cone(2.6, 2.2, 9), c.sable, [0, 1.1, 0]], [cone(1.5, 1.4, 8), c.sable, [2, 0.7, 0.6]]]), 34, 3.2, 1, 2],
    ],
    banquise: () => [
      [fab([[caillou(2.4, 0), c.deco1, [0, 1.2, 0], [0.3, 0.5, 0], [1, 1.5, 1]], [caillou(1.6, 0), BLANC, [1.6, 0.6, 0.6], [0.8, 0, 0.3]], [cyl(3.8, 4.2, 0.5, 9), BLANC]]), 46, 4.2, 1, 2.4],
      [fab([[cyl(3, 3.3, 0.5, 9), BLANC], [cyl(0.25, 0.3, 1.2, 6), c.tronc, [0, 0.7, 0]], [cone(1.5, 2, 8), c.deco2, [0, 2.1, 0]], [cone(1.15, 1.7, 8), BLANC, [0, 3.1, 0]], [cone(0.8, 1.4, 8), c.deco2, [0, 3.9, 0]]]), 40, 3.3, 1.3, 2.2],
      [fab([[boule(1.5, 14), BLANC, [0, 0.6, 0]], [cyl(3, 3.4, 0.4, 9), BLANC, [0, -0.1, 0]], [boite(1, 0.9, 0.8), c.deco1, [0, 0.5, 1.3]]]), 14, 3.4, 1.2, 2],
    ],
    tuyaux: () => [
      [fab([[boule(3, 16), c.deco1, [0, 0, 0], [0, 0, 0], [1, 1.5, 1]], [boule(2, 14), c.deco2, [2.8, 0, 0.8], [0, 0, 0], [1, 1.3, 1]], ...[-0.55, 0.55].map((x) => [boule(0.28, 8), NOIR, [x, 2.4, 2.35], [0, 0, 0], [0.7, 1.6, 0.6]])]), 34, 4.8, 1, 2],
      [fab(tuyau(c, 5)), 26, 1, 1.4, 2.4],
      [fab([[cyl(0.55, 0.75, 2.6, 12), c.tronc, [0, 1.3, 0]], [boule(1.7, 16), c.fleur, [0, 2.6, 0], [0, 0, 0], [1, 0.75, 1]], ...[0, 1, 2, 3, 4].map((i) => [boule(0.42, 8), '#fff3d6', [Math.cos(i * 1.257) * 1.3, 3.2, Math.sin(i * 1.257) * 1.3]])]), 28, 1.7, 1.4, 2.6],
      [fab([[boule(1.5), BLANC], [boule(1.1), BLANC, [1.6, -0.2, 0]], [boule(1.1), BLANC, [-1.6, -0.2, 0]]]), 26, 2.7, 1, 2, [8, 20], 1],
      [fab([-2, -1, 0, 1, 2].map((i) => [boite(0.96, 0.96, 0.96), i % 2 ? c.piece : c.bloc, [i, 0, 0]])), 20, 2.5, 1.2, 1.8, [1, 9]],
    ],
    espace: () => [
      [fab([[caillou(1.4, 0), c.deco1], [caillou(0.7, 0), c.deco2, [1.1, 0.4, 0]]]), 70, 2, 0.6, 2, [-14, 12]],
      [fab([[boule(2.6, 22), c.fleur], [new THREE.TorusGeometry(4.2, 0.35, 4, 36), c.piece, [0, 0, 0], [1.2, 0.3, 0], [1, 1, 0.25]]]), 7, 9, 1.6, 3.4, [-16, 14]],
      [fab([[boule(2.6, 20), c.deco2], ...[0, 1, 2, 3].map((i) => [boule(0.7, 8), c.deco1, [Math.cos(i * 1.7) * 2.1, Math.sin(i * 1.7) * 2.1, 0.5]])]), 7, 7, 1.2, 3, [-18, 12]],
    ],
  };
  return D[theme]();
}
