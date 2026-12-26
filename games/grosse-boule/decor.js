// Décor en plus autour de la piste : premier plan fourni, grandes silhouettes au loin, ciel, sol vivant, ambiance.
import { THREE } from '@kit/three.js';
import { fab, boite, cyl, cone, boule, caillou, bosseler } from './objets.js';
import * as FIN from './modeles.js';
import * as DINO from './dinos.js';
import { temps } from './matieres.js';
import * as TUILE from './tuiles.js';
import * as BRIQUE from './briques.js';
import * as CUBE from './cubes.js';
import * as HEROS from './heros.js';
import * as CONCERT from './concert.js';

const BLANC = '#ffffff', NOIR = '#2b2438', TAU = Math.PI * 2;
const rond = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * TAU, i));
const nuage = () => fab([[boule(1.5, 10), BLANC], [boule(1.1, 9), BLANC, [1.6, -0.25, 0]], [boule(1.1, 9), BLANC, [-1.6, -0.25, 0]], [boule(0.8, 8), BLANC, [0.6, 0.5, 0.8]]]);
const nuages = (n = 26) => ({ geo: nuage(), n, r: 3, k: [1.4, 4], vol: [16, 42], clair: 1, zone: [20, 130], vie: 'derive' });
const pic = (r, h) => bosseler(new THREE.ConeGeometry(r, h, 16, 7), 0.16, true);
const mont = (c, neige) => fab([[pic(16, 26), c, [0, 11, 0]], [pic(11, 17), c, [12, 7, 4]]], neige && ((y) => (y > 11 ? neige : c)));

// { geo, n, r: rayon, k: [échelle min, max], vol: hauteur autour de la piste, clair, zone: distance de côté, marge: écart mini à la piste }
// Touffe d'herbe : 9 brins (1 triangle chacun), foncés en bas, clairs en haut
function herbe(bas, haut) {
  const p = [], c = [], A = new THREE.Color(bas).multiplyScalar(0.55), B = new THREE.Color(haut).multiplyScalar(1.15);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = 0.1 + (i % 3) * 0.16, x = Math.cos(a) * r, z = Math.sin(a) * r, dx = Math.sin(a) * 0.09, dz = -Math.cos(a) * 0.09, h = 0.6 + ((i * 7) % 5) * 0.13;
    p.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + Math.cos(a) * 0.28, h, z + Math.sin(a) * 0.28);
    c.push(A.r, A.g, A.b, A.r, A.g, A.b, B.r, B.g, B.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}
// Oiseau : corps fuselé vers +z, ailes le long de x (le mouvement est dans vivant.js)
const mouette = (blanc, gris) => fab([[boule(0.2, 10), blanc, [0, 0, 0], [0, 0, 0], [0.85, 0.8, 2.6]], [boule(0.15, 8), blanc, [0, 0.07, 0.5]], [cone(0.05, 0.2, 6), '#e8a33a', [0, 0.05, 0.7], [Math.PI / 2, 0, 0]], [cone(0.16, 0.4, 5), blanc, [0, 0, -0.6], [Math.PI / 2, 0, 0], [1.2, 1, 0.25]],
  ...[-1, 1].flatMap((k) => [[boule(0.5, 9), gris, [k * 0.5, 0.05, 0.05], [0, k * -0.12, 0], [1.1, 0.06, 0.36]], [boule(0.5, 9), gris, [k * 1.15, 0.05, -0.06], [0, k * 0.3, 0], [0.95, 0.05, 0.26]], [boule(0.2, 6), '#2a2c33', [k * 1.6, 0.05, -0.2], [0, k * 0.4, 0], [1, 0.1, 0.45]]])]);
const papillon = (a, b) => fab([[boule(0.05, 6), '#2b2438', [0, 0, 0], [0, 0, 0], [0.8, 0.8, 4]], ...[-1, 1].flatMap((k) => [[boule(0.2, 7), a, [k * 0.2, 0, 0.1], [0, k * 0.5, 0], [1.1, 0.05, 0.85]], [boule(0.15, 7), b, [k * 0.16, 0, -0.14], [0, k * -0.4, 0], [1, 0.05, 0.9]]])]);
const sapin = (c, neige) => fab([[cyl(0.18, 0.3, 1.6, 7), c.tronc, [0, 0.8, 0]], ...[0, 1, 2, 3, 4].flatMap((i) => [
  [bosseler(cone(1.5 - i * 0.26, 1.5, 11), 0.13), c.deco2, [0, 1.7 + i * 0.75, 0], [0, i, 0]],
  ...(neige ? [[bosseler(cone(1.2 - i * 0.22, 1.1, 11), 0.13), BLANC, [0, 1.98 + i * 0.75, 0], [0, i, 0]]] : [])])]);

export const PLUS = {
  jardin: (c) => [
    { geo: sapin(c), vie: 'vent', n: 46, r: 1.6, k: [1.8, 3.4], zone: [12, 75] },
    { geo: fab([[bosseler(boule(20, 26), 0.09), c.deco2, [0, 0, 0], [0, 0, 0], [1.4, 0.55, 1]]]), n: 26, r: 24, k: [0.8, 1.7], zone: [95, 190] },
    { geo: herbe(c.deco1, c.deco2), n: 1700, r: 0.5, k: [0.8, 1.9], zone: [0, 42], marge: 0, herbe: 1 },
    { geo: fab([[cyl(0.06, 0.06, 1.2, 5), c.deco1, [0, 0.6, 0]], [boule(0.42, 7), c.piece, [0, 1.3, 0], [0, 0, 0], [1, 0.7, 1]], [cyl(0.06, 0.06, 0.9, 5), c.deco1, [0.8, 0.45, 0.3]], [boule(0.36, 7), BLANC, [0.8, 1, 0.3], [0, 0, 0], [1, 0.7, 1]]]), vie: 'danse', n: 170, r: 1, k: [1, 1.9], zone: [0, 45], marge: 1 },
    { geo: papillon(c.fleur, c.piece), vie: 'papillon', n: 90, r: 1.6, k: [0.8, 1.5], vol: [0.5, 3.5], clair: 1, zone: [2, 26], marge: 2.5 },
    { geo: mouette('#5b6472', '#8c94a0'), vie: 'mouette', n: 22, r: 9, k: [0.7, 1.1], vol: [9, 20], fin: 1, zone: [5, 60], marge: 0 },
    { geo: FIN.maison(c), fin: 1, n: 14, r: 3.6, k: [1.4, 2.1], zone: [18, 60] },
    { geo: FIN.ballon(c), fin: 1, vie: 'derive', n: 9, r: 3, k: [1.2, 2.2], vol: [8, 26], zone: [16, 70] },
  ],
  plage: (c) => [
    { geo: fab([[bosseler(caillou(9, 2), 0.26, true), c.sable, [0, -2, 0], [0, 0, 0], [1.8, 0.8, 1.2]], [bosseler(caillou(7, 2), 0.26, true), c.deco1, [0, 2, 0], [0, 0, 0], [1.5, 1.1, 1]], [bosseler(caillou(4, 2), 0.26, true), c.deco2, [6, 1.5, 2]]]), n: 18, r: 17, k: [1, 2], zone: [90, 180] },
    { geo: FIN.phare(c), fin: 1, n: 5, r: 5, k: [1.1, 1.6], zone: [18, 55] },
    { geo: fab([[bosseler(caillou(1.5, 2), 0.26, true), c.cote, [0, 0.3, 0]], [bosseler(caillou(1, 2), 0.26, true), c.sable, [1.4, 0.1, 0.5]], [bosseler(caillou(0.7, 2), 0.26, true), c.cote, [-1.2, 0.1, 0.7]]]), n: 80, r: 2, k: [0.7, 1.8], zone: [0, 60], marge: 1 },
    { geo: FIN.bouee(c), fin: 1, vie: 'flotte', eauY: 0.08, n: 46, r: 1, k: [0.9, 1.5], zone: [0, 50], marge: 1 },
    { geo: mouette('#f6f7f8', '#aeb6c0'), vie: 'mouette', n: 46, r: 9, k: [0.8, 1.3], vol: [4, 15], fin: 1, zone: [2, 50], marge: 0 },
  ],
  chantier: (c) => [
    { geo: herbe(c.sable, c.tronc), n: 420, r: 0.5, k: [0.8, 1.6], zone: [0, 42], marge: 0, herbe: 1 },
    { geo: FIN.immeuble(c), fin: 1, n: 34, r: 13, k: [0.8, 1.8], zone: [85, 180] },
    { geo: FIN.plot(c), fin: 1, n: 150, r: 0.6, k: [1.2, 2.2], zone: [0, 45], marge: 0 },
    { geo: FIN.conteneurs(c), fin: 1, n: 34, r: 3, k: [0.9, 1.4], zone: [12, 55] },
    { geo: FIN.camion(c), fin: 1, n: 8, r: 4, k: [1, 1.6], zone: [10, 50] },
    { geo: FIN.camion(c), fin: 1, roule: 1, n: 11, r: 10, k: [1, 1.4], zone: [14, 45], marge: 3 },
    { geo: FIN.tuyauxBeton(), fin: 1, n: 30, r: 2.4, k: [0.9, 1.6], zone: [8, 50] },
  ],
  banquise: (c) => [
    { geo: fab([[cyl(3.6, 4, 0.5, 9), BLANC]]), n: 1, r: 4, k: [1, 1] },
    { geo: mont(c.deco1, BLANC), n: 26, r: 22, k: [0.9, 2], zone: [90, 180] },
    { geo: fab([[cyl(2.6, 2.9, 0.4, 7), BLANC], [cyl(1, 1.2, 0.36, 6), c.bord, [3, -0.02, 1.4]]]), vie: 'flotte', n: 130, r: 3, k: [0.5, 1.8], zone: [0, 65], marge: 0 },
    { geo: FIN.colonie(), fin: 1, vie: 'manchots', n: 26, r: 3.6, k: [1, 1.7], zone: [8, 45] },
    { geo: FIN.bonhomme(c), fin: 1, vie: 'salue', n: 16, r: 3.4, k: [1.2, 1.9], zone: [8, 45] },
  ],
  espace: (c) => [
    { geo: fab([[boule(20, 26), c.fleur], [new THREE.TorusGeometry(31, 2, 4, 60), c.piece, [0, 0, 0], [1.3, 0.25, 0], [1, 1, 0.2]], [new THREE.TorusGeometry(26, 1.4, 4, 60), c.bord, [0, 0, 0], [1.3, 0.25, 0], [1, 1, 0.2]]]), vie: 'toupie', n: 5, r: 34, k: [0.8, 1.6], vol: [-30, 34], zone: [110, 180] },
    { geo: FIN.fusee(c), fin: 1, vie: 'fusee', n: 12, r: 10, k: [0.8, 1.4], vol: [-3, 12], zone: [18, 55] },
    { geo: FIN.satellite(), fin: 1, vie: 'tourne', n: 14, r: 4, k: [0.8, 1.5], vol: [-8, 12], clair: 1, zone: [10, 50] },
    { geo: fab([[caillou(0.7, 0), c.bar1, [0, 0, 0], [0, 0, 0], [0.6, 2.2, 0.6]], [caillou(0.5, 0), c.bord, [0.6, -0.4, 0.2], [0, 0, 0.5], [0.6, 1.8, 0.6]], [caillou(0.5, 0), c.bloc2, [-0.6, -0.4, 0], [0, 0, -0.5], [0.6, 1.6, 0.6]]]), vie: 'tourne', n: 90, r: 1.4, k: [0.6, 1.8], vol: [-9, 7], clair: 1, zone: [6, 45], marge: 4 },
  ],
  dino: (c) => [
    { geo: fab([[bosseler(boule(20, 26), 0.12), '#4d5532', [0, 0, 0], [0, 0, 0], [1.4, 0.6, 1]]]), n: 22, r: 24, k: [0.8, 1.6], zone: [95, 190] },
    { geo: herbe(c.deco1, c.deco2), n: 1500, r: 0.5, k: [0.9, 2.2], zone: [0, 42], marge: 0, herbe: 1 },
    { geo: DINO.nidOeufs(), fin: 1, n: 16, r: 1.4, k: [1.2, 2], zone: [4, 35], marge: 2 },
  ],
  aimants: (c) => [
    ...[0, 3, 5].map((k) => ({ geo: TUILE.maisonTuiles(k), tuile: 1, n: 14, r: 2.4, k: [1, 1.7], zone: [6, 70], marge: 2.5 })),
    { geo: TUILE.chateauTuiles(), tuile: 1, n: 8, r: 8, k: [0.9, 1.3], zone: [16, 80], marge: 2 },
    { geo: TUILE.fuseeTuiles(), tuile: 1, n: 9, r: 4.6, k: [0.9, 1.5], zone: [10, 75], marge: 2 },
    { geo: TUILE.etoileTuiles(), tuile: 1, n: 26, r: 2.8, k: [0.8, 1.5], zone: [0, 70], marge: 0 },
    ...[0, 2, 4, 6].map((k) => ({ geo: TUILE.tuileSeule(k), tuile: 1, n: 26, r: 1.4, k: [1, 1.5], zone: [0, 70], marge: 0 })),
    // les autres jouets de la chambre : crayons, cubes en bois, billes
    ...[['#ff3b4e', '#ffd21f'], ['#3b62f0', '#2fc25b']].map(([a, b]) => ({ geo: fab([a, b].flatMap((x, i) => [[cyl(0.7, 0.7, 13, 6), x, [0, 0.62, i * 2.2 - 1.1], [0, 0, Math.PI / 2 + i * 0.001], 1, FIN.PEINT], [cone(0.7, 1.9, 6), '#efcf9e', [i ? -7.4 : 7.4, 0.62, i * 2.2 - 1.1], [0, 0, i ? Math.PI / 2 : -Math.PI / 2], 1, FIN.BOIS], [cone(0.26, 0.7, 6), x, [i ? -8.05 : 8.05, 0.62, i * 2.2 - 1.1], [0, 0, i ? Math.PI / 2 : -Math.PI / 2], 1, FIN.PEINT]])), fin: 1, n: 9, r: 8, k: [0.9, 1.4], zone: [12, 80], marge: 1 })),
    { geo: fab([[boite(3, 3, 3), '#e9b978', [0, 1.5, 0], [0, 0, 0], 1, FIN.BOIS], ...rond(4, (a, i) => [boite(2.3, 2.3, 0.08), [c.bar1, c.bloc, c.deco1, c.deco2][i], [Math.sin(a) * 1.5, 1.5, Math.cos(a) * 1.5], [0, a, 0], 1, FIN.PEINT]), [boite(2.3, 0.08, 2.3), c.bloc2, [0, 3, 0], [0, 0, 0], 1, FIN.PEINT]]), fin: 1, n: 24, r: 2.2, k: [0.9, 1.7], zone: [8, 80], marge: 1.5 },
    ...['#22b8e6', '#ff5fb0', '#2fc25b'].map((x) => ({ geo: fab([[boule(1, 20), x, [0, 1, 0], [0, 0, 0], 1, FIN.VERRE], [boule(0.62, 12), BLANC, [0, 1, 0], [0.4, 0, 0.6], [1.7, 0.16, 0.5], FIN.PEINT]]), fin: 1, n: 16, r: 1, k: [0.6, 1.3], zone: [0, 70], marge: 1 })),
    // au loin : très grands cubes de couleur
    { geo: fab([[boite(17, 17, 17), c.bloc, [0, 8.5, 0], [0, 0.3, 0], 1, FIN.PEINT], [boite(15, 15, 15), c.deco2, [15, 7.5, 5], [0, -0.2, 0], 1, FIN.PEINT], [boite(13, 13, 13), c.fleur, [5, 23.5, 2], [0, 0.6, 0], 1, FIN.PEINT]]), fin: 1, n: 16, r: 24, k: [0.9, 1.5], zone: [120, 200] },
  ],
  concert: () => [
    ...[['#5b2fc4', '#ff3fa4', 0], ['#1f58c9', '#35e6ff', 1], ['#c72e6d', '#ffd83a', 2]].map(([a, b, i]) => ({ geo: CONCERT.fan(a, b, i), fin: 1, vie: 'fan', n: 330, r: 0.7, k: [1.3, 1.8], zone: [0, 42], marge: 1 })),
    ...[0, 1, 2].map((i) => ({ geo: CONCERT.chanteuseEnVol(i), fin: 1, vie: 'choree', n: 5, r: 4, k: [1, 1.3], vol: [-3, 3], zone: [13, 26], marge: 3, face: 1 })),
    { geo: CONCERT.chatEnVol(), fin: 1, vie: 'choree', n: 6, r: 4, k: [1, 1.4], vol: [-3, 2], zone: [12, 22], marge: 3, face: 1 },
    { geo: CONCERT.ecran(), mat: CONCERT.matEcran(), clair: 1, n: 14, r: 5, k: [1, 1.5], vol: [2, 9], zone: [20, 55], marge: 4, face: 1 },
    { geo: CONCERT.enceintes(), fin: 1, vie: 'rebond', n: 16, r: 2.6, k: [1, 1.6], zone: [10, 50], marge: 2, face: 1 },
    { geo: CONCERT.coeurNeon(), mat: CONCERT.matNeon(), clair: 1, n: 24, r: 1.6, k: [0.8, 1.8], vol: [4, 16], zone: [9, 45], marge: 3, face: 1 },
    { geo: CONCERT.etoileNeon(), mat: CONCERT.matNeon(), clair: 1, n: 24, r: 1.6, k: [0.8, 1.8], vol: [4, 18], zone: [9, 45], marge: 3, face: 1 },
    ...CONCERT.NEONS.map((x) => ({ geo: CONCERT.rayon(x), mat: CONCERT.matRayon(), clair: 1, n: 9, r: 2, k: [1, 1.5], zone: [16, 80], marge: 6 })),
  ],
  heros: () => [
    ...[['#1fa3ff', '#ffffff', '#ffb01f'], ['#ff8a1f', '#5a1fb8', '#e8264a'], ['#18b86a', '#ffe14a', '#7a35e0']].map(([a, b, d]) => ({ geo: HEROS.herosVolant(a, b, d), fin: 1, vie: 'vole', n: 9, r: 13, k: [1.6, 2.4], vol: [3, 14], zone: [16, 48], marge: 2 })),
    ...[['#e8264a', '#ffffff'], ['#12c2a8', '#ffd21f']].map(([a, b]) => ({ geo: HEROS.herosPendu(a, b), fin: 1, vie: 'pendule', n: 10, r: 8, k: [1.5, 2], vol: [-6, 4], zone: [13, 38], marge: 2 })),
    { geo: HEROS.toileGeante(), clair: 1, n: 18, r: 6, k: [0.8, 1.5], vol: [-8, 8], zone: [13, 45], marge: 2 },
    { geo: HEROS.dirigeable(), fin: 1, vie: 'derive', n: 7, r: 9, k: [1, 1.5], vol: [16, 34], zone: [30, 90], marge: 4 },
    { geo: HEROS.faisceau(), mat: HEROS.matFaisceau(), clair: 1, n: 14, r: 3, k: [1, 1.5], zone: [40, 130], marge: 12 },
    ...['#ff5a4a', '#e9edf7'].map((x) => ({ geo: BRIQUE.auto(x), fin: 1, roule: 1, n: 5, r: 10, k: [1, 1.3], zone: [14, 45], marge: 3 })),
  ],
  cubes: (c) => [
    { geo: CUBE.arbreCube(c.deco1, c.deco2), fin: 1, n: 46, r: 3.4, k: [1, 1.7], zone: [8, 65], marge: 2 },
    { geo: CUBE.bouleauCube(), fin: 1, n: 26, r: 2.6, k: [1, 1.5], zone: [8, 65], marge: 2 },
    { geo: CUBE.collineCube(), fin: 1, n: 26, r: 7, k: [1, 1.9], zone: [12, 70], marge: 2 },
    { geo: CUBE.maisonCube(), fin: 1, n: 12, r: 5.5, k: [1, 1.5], zone: [12, 60], marge: 3 },
    { geo: CUBE.mareCube(), fin: 1, n: 10, r: 7, k: [1, 1.6], zone: [8, 60], marge: 2 },
    { geo: CUBE.mouton(), fin: 1, vie: 'salue', n: 26, r: 1.6, k: [1.2, 1.7], zone: [3, 40], marge: 2 },
    { geo: CUBE.cochon(), fin: 1, vie: 'salue', n: 20, r: 1.6, k: [1.2, 1.7], zone: [3, 40], marge: 2 },
    { geo: CUBE.poule(), fin: 1, vie: 'rebond', n: 26, r: 0.8, k: [1.3, 1.8], zone: [2, 35], marge: 1 },
    ...['#e23b32', '#f7e04a', '#7a8cff'].map((x) => ({ geo: CUBE.fleurCube(x), fin: 1, vie: 'danse', n: 50, r: 0.6, k: [1, 1.7], zone: [0, 45], marge: 1 })),
    { geo: CUBE.nuageCube(), clair: 1, n: 26, r: 6, k: [1.4, 3], vol: [22, 38], zone: [18, 110], vie: 'derive' },
    { geo: CUBE.montagneCube(), fin: 1, n: 18, r: 28, k: [0.8, 1.6], zone: [100, 190] },
  ],
  briques: (c) => [
    ...[['#f7c325', '#e23b32'], ['#f4f1ea', '#2f7fd8'], ['#f28a2b', '#7a4b2c']].map(([a, b]) => ({ geo: BRIQUE.maisonBriques(a, b), fin: 1, n: 9, r: 5, k: [1.1, 1.7], zone: [12, 65], marge: 3 })),
    { geo: BRIQUE.tourBriques(), fin: 1, n: 8, r: 3.6, k: [1, 1.5], zone: [14, 65], marge: 3 },
    { geo: BRIQUE.arbreBriques(c.deco1, c.deco2), fin: 1, n: 26, r: 3, k: [1, 1.7], zone: [8, 65], marge: 2 },
    { geo: BRIQUE.sapinBriques(c.deco1), fin: 1, n: 24, r: 3, k: [1, 1.8], zone: [8, 65], marge: 2 },
    ...['#e23b32', '#ffffff'].map((x) => ({ geo: BRIQUE.fleurBrique(x), fin: 1, vie: 'danse', n: 50, r: 0.7, k: [1, 1.8], zone: [0, 45], marge: 1 })),
    { geo: BRIQUE.bonhomme('#2f7fd8', 'casque'), fin: 1, vie: 'salue', n: 22, r: 1.6, k: [1.3, 2], zone: [3, 40], marge: 2 },
    { geo: BRIQUE.bonhomme('#f28a2b', 'pointu'), fin: 1, vie: 'salue', n: 22, r: 1.6, k: [1.3, 2], zone: [3, 40], marge: 2 },
    ...['#f7c325', '#2f7fd8'].map((x) => ({ geo: BRIQUE.auto(x), fin: 1, roule: 1, n: 7, r: 10, k: [1, 1.4], zone: [14, 45], marge: 3 })),
    { geo: BRIQUE.nuageBriques(), clair: 1, n: 24, r: 4, k: [1.4, 3.2], vol: [14, 34], zone: [18, 110], vie: 'derive' },
    { geo: BRIQUE.collineBriques(c.deco1, c.deco2), fin: 1, n: 20, r: 26, k: [0.8, 1.5], zone: [95, 185] },
  ],
  tuyaux: (c) => [
    { geo: herbe(c.deco1, c.deco2), n: 1100, r: 0.5, k: [0.8, 1.8], zone: [0, 42], marge: 0, herbe: 1 },
    nuages(14),
    { geo: fab([[boule(18, 16), c.deco1, [0, 0, 0], [0, 0, 0], [1, 1.2, 0.8]], [boule(12, 14), c.deco2, [16, 0, 4], [0, 0, 0], [1, 1.1, 0.8]]]), n: 24, r: 24, k: [0.8, 1.7], zone: [95, 185] },
    { geo: FIN.chateau(c), fin: 1, n: 5, r: 7, k: [1.2, 1.8], zone: [26, 70] },
    { geo: fab([[cyl(3, 1.2, 2, 9), c.cote, [0, -1, 0]], [cyl(3.1, 3.1, 0.5, 9), c.deco2, [0, 0.2, 0]], [cyl(0.25, 0.3, 1.4, 6), c.cote, [0.6, 1, 0]], [boule(1.1, 9), c.deco1, [0.6, 2.4, 0]]]), vie: 'bulle', n: 26, r: 3.2, k: [0.9, 1.9], vol: [-3, 12], zone: [9, 50] },
    { geo: fab([[cyl(0.09, 0.09, 1.5, 5), c.deco1, [0, 0.75, 0]], ...rond(6, (a) => [boule(0.27, 6), BLANC, [Math.cos(a) * 0.4, 1.6 + Math.sin(a) * 0.4, 0]]), [boule(0.28, 7), c.fleur, [0, 1.6, 0.08]]]), vie: 'danse', n: 150, r: 0.9, k: [1, 2], zone: [0, 45], marge: 1 },
    { geo: fab([[boule(1.1, 9), c.deco1, [0, 0.3, 0]], [boule(0.9, 9), c.deco2, [1.1, 0.2, 0.2]], [boule(0.8, 9), c.deco1, [-1.1, 0.2, 0.1]]]), vie: 'rebond', n: 90, r: 1.8, k: [0.9, 1.7], zone: [0, 50], marge: 1 },
  ],
};

// Pétales, neige, poussières... : un nuage de points qui entoure toujours la caméra (1 seul dessin)
const AMBIANCE = {
  jardin: ['#ffb3d1', 0.2, [0.8, -0.7, 0.3]], plage: ['#ffffff', 0.12, [1.2, 0.2, 0]], chantier: ['#ffe9c4', 0.14, [1.5, 0.3, 0.5]],
  banquise: ['#ffffff', 0.24, [0.9, -2.6, 0.4]], espace: ['#8ff6ff', 0.15, [0, 0.4, 0]], dino: ['#ffa042', 0.13, [0.7, 1.1, 0.3]], briques: ['#ffffff', 0.09, [0.4, 0.3, 0.2]], cubes: ['#fff6c8', 0.11, [0.4, 0.3, 0.2]], heros: ['#ffd9a0', 0.1, [0.4, 0.8, 0.2]], concert: ['#ffd0ff', 0.16, [0.4, -1.2, 0.3]], aimants: ['#ffffff', 0.1, [0.3, -0.2, 0.2]], tuyaux: ['#fff2a0', 0.17, [0.4, 0.7, 0]],
};
export function creerAmbiance(theme, rng) {
  const [couleur, taille, d] = AMBIANCE[theme], n = 320, a = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) a[i] = rng.range(0, 60);
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(a, 3));
  const pts = new THREE.Points(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { tps: temps, d: { value: new THREE.Vector3(...d) }, c: { value: new THREE.Color(couleur) }, taille: { value: taille } },
    vertexShader: `uniform float tps, taille; uniform vec3 d; varying float al;
      void main(){ vec3 p = mod(position + d * tps + vec3(sin(tps + position.y), 0., cos(tps + position.x)) * .5 - cameraPosition, 60.) - 30.;
        vec4 mv = viewMatrix * vec4(p + cameraPosition, 1.); al = smoothstep(30., 20., length(p)) * smoothstep(7., 14., -mv.z);
        gl_PointSize = taille * projectionMatrix[1][1] * 500. / max(1., -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: 'uniform vec3 c; varying float al; void main(){ if (length(gl_PointCoord - .5) > .5) discard; gl_FragColor = vec4(c, al * .85);\n#include <colorspace_fragment>\n}',
  }));
  pts.frustumCulled = false;
  return pts;
}

// Poutres : boîte de 2 x 2 (mise à l'échelle), dessus à y = 0
export const POUTRES = {
  jardin: (c) => fab([[new THREE.CylinderGeometry(1, 1, 2, 12), c.tronc, [0, -0.5, 0], [Math.PI / 2, 0, 0], [1, 1, 0.5]], [new THREE.CylinderGeometry(0.8, 0.8, 2.01, 12), c.sable, [0, -0.5, 0], [Math.PI / 2, 0, 0], [1, 1, 0.4]]]),
  plage: (c) => fab([...Array.from({ length: 10 }, (_, i) => [boite(2, 0.16, 0.17), i % 2 ? c.cote : c.bloc2, [0, -0.08, -0.9 + i * 0.2]]), [boite(0.2, 0.3, 2), c.tronc, [-0.7, -0.3, 0]], [boite(0.2, 0.3, 2), c.tronc, [0.7, -0.3, 0]]]),
  chantier: (c) => fab([[boite(2, 0.14, 2), c.fleur, [0, -0.07, 0]], [boite(0.4, 0.6, 2), c.deco1, [0, -0.44, 0]], [boite(2, 0.14, 2), c.deco1, [0, -0.8, 0]]]),
  banquise: (c) => fab([[boite(2, 0.7, 2), c.bloc, [0, -0.36, 0]], [boite(1.7, 0.1, 2), BLANC, [0, -0.05, 0]]]),
  espace: (c) => fab([[boite(2, 0.2, 2), c.piste1, [0, -0.11, 0]], [boite(0.25, 0.24, 2), c.bar1, [-0.88, -0.11, 0]], [boite(0.25, 0.24, 2), c.bar1, [0.88, -0.11, 0]]]),
  aimants: (c) => fab([[boite(2, 0.3, 2), c.bloc, [0, -0.16, 0]], [boite(0.2, 0.34, 2), BLANC, [-0.9, -0.16, 0]], [boite(0.2, 0.34, 2), BLANC, [0.9, -0.16, 0]]]),
  briques: (c) => BRIQUE.poutreBrique(c),
  cubes: () => CUBE.poutreCube(),
  heros: (c) => HEROS.poutreToit(c),
  concert: () => CONCERT.poutreScene(),
  tuyaux: (c) => fab([[boite(2, 0.7, 2), c.bloc, [0, -0.36, 0]], ...Array.from({ length: 8 }, (_, i) => [boite(2.02, 0.72, 0.03), '#fff3d6', [0, -0.355, -0.875 + i * 0.25]])]),
};
