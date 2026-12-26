// Le monde des cubes : tout est en blocs carrés aux couleurs en gros pixels. Bêtes et objets à nous.
import { THREE } from '@kit/three.js';
import { BRUIT } from './lumiere.js';
import { fab, boite } from './objets.js';

const PI = Math.PI, O = [0, 0, 0], UP = new THREE.Vector3(0, 1, 0);
export const HERBE = '#5fae3a', TERRE = '#8a5d3b', PIERRE = '#868a90', BOIS = '#7a5533', PLANCHE = '#b98d55', OR = '#ffd23a';
const ROCHES = ['#6d7178', '#7b7f86', '#62666e', '#70695f'], CRISTAUX = ['#12b9e8', '#9a35f0', '#1fd05a', '#f02f8c'];

// Pixels : chaque face est découpée en petits carrés plus ou moins clairs (pas = pixels par mètre)
export function matCube(lueur = 0, pas = 5) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = `varying vec3 vL, vNl;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vL = position; vNl = normal;\n #ifdef USE_INSTANCING\n vL *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));\n #endif');
    sh.fragmentShader = `varying vec3 vL, vNl; ${BRUIT}\n${sh.fragmentShader}`
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 nA = abs(vNl); vec2 qP = nA.y > .7 ? vL.xz : nA.x > .7 ? vL.zy : vL.xy; qP = floor(qP * ${pas.toFixed(1)} + .01);
        float net = smoothstep(90., 25., length(vViewPosition));
        diffuseColor.rgb *= 1. + net * (.34 * floor(hz(qP + floor(vNl.xy * 3.) * 17.) * 4.) / 3. - .17);`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += vColor.rgb * ${lueur.toFixed(2)};`);
  };
  mat.customProgramCacheKey = () => `cube${lueur}-${pas}`;
  return mat;
}
const b = (l, h, p, c, pos, rot = O) => [boite(l, h, p), c, pos, rot];
// bloc d'herbe : dessus vert, côtés en terre avec un liseré vert
const herbe = (l, h, p, [x, y, z]) => [b(l, h - 0.4, p, TERRE, [x, y + (h - 0.4) / 2, z]), b(l + 0.02, 0.4, p + 0.02, HERBE, [x, y + h - 0.2, z])];

// ---------- Pièces du jeu ----------
export const formesCubes = (c) => ({
  bloc: fab([b(1.98, 1.3, 1.98, PIERRE, [0, 0.65, 0]), ...[[-0.5, 0.3, 1], [0.4, 0.9, 1], [0.6, 0.35, 1], [-0.3, 0.95, 1]].map(([x, y, z]) => b(0.4, 0.2, 0.06, OR, [x, y, z]))]),
  // gelée carrée qui sautille
  mob: fab([b(1.5, 1.3, 1.5, '#6fdc5a', [0, 0.66, 0]), b(1.56, 0.3, 1.56, '#4fb83f', [0, 0.16, 0]), ...[-0.38, 0.38].flatMap((x) => [b(0.36, 0.36, 0.1, '#ffffff', [x, 0.86, 0.76]), b(0.18, 0.2, 0.1, '#20242c', [x, 0.83, 0.8])]), b(0.55, 0.14, 0.1, '#20242c', [0, 0.42, 0.76])]),
  roule: fab([b(1.7, 1.7, 1.7, '#70747b', O), b(1.76, 0.5, 0.5, '#5a5e66', O), b(0.5, 1.76, 0.5, '#5a5e66', O), b(0.5, 0.5, 1.76, '#5a5e66', O)]),
  piece: fab([b(0.72, 0.72, 0.16, OR, O), b(0.4, 0.4, 0.2, '#fff0a0', O)]),
  quille: fab([b(0.42, 0.62, 0.42, '#f6f3ea', [0, 0.31, 0]), b(0.3, 0.2, 0.3, c.danger, [0, 0.72, 0]), b(0.36, 0.42, 0.36, '#f6f3ea', [0, 1.02, 0]), b(0.08, 0.08, 0.04, '#20242c', [-0.09, 1.06, 0.19]), b(0.08, 0.08, 0.04, '#20242c', [0.09, 1.06, 0.19])]),
  drapeau: fab([b(0.14, 2.6, 0.14, BOIS, [0, 1.3, 0]), b(0.9, 0.6, 0.08, c.danger, [0.5, 2.2, 0]), b(0.3, 0.3, 0.1, '#ffffff', [0.5, 2.2, 0])]),
});
export const poutreCube = () => fab([b(2, 0.5, 2, PLANCHE, [0, -0.26, 0]), b(0.5, 0.3, 2, BOIS, [0, -0.6, 0])]);

// ---------- Décor ----------
export const arbreCube = (a, d) => fab([b(1, 4, 1, BOIS, [0, 2, 0]), b(5, 2, 5, a, [0, 4.4, 0]), b(3.6, 1.2, 3.6, d, [0, 6, 0]), b(1.8, 0.9, 1.8, a, [0, 7, 0]), b(1, 1, 1, d, [2.6, 3.8, 1]), b(1, 1, 1, d, [-1.4, 3.9, -2.6])]);
export const bouleauCube = () => fab([b(0.9, 6, 0.9, '#e8e4d8', [0, 3, 0]), ...[1, 2.4, 3.6, 4.5].map((y, i) => b(0.94, 0.25, 0.94, '#3c3a36', [i % 2 ? 0.02 : -0.02, y, 0])), b(4, 3, 4, '#9ccc4a', [0, 6.6, 0]), b(2.4, 1.2, 2.4, '#b4dc5e', [0, 8.6, 0])]);
export const collineCube = () => fab([...herbe(9, 3, 8, [0, 0, 0]), ...herbe(6, 2, 5, [0.8, 3, -0.6]), ...herbe(3, 2, 3, [1.4, 5, -0.8]), ...herbe(3, 1.6, 3, [-5, 0, 2.5]), b(1.4, 1.4, 1.4, PIERRE, [4.8, 0.6, 3.4])]);
export const montagneCube = () => fab([[42, 0, 10], [34, 10, 8], [25, 18, 8], [16, 26, 7], [8, 33, 6]].flatMap(([l, y, h], i) => [b(l, h, l * 0.85, i > 2 ? '#f2f6fa' : i > 1 ? PIERRE : i ? '#7b8a5c' : '#5d9440', [i * 1.6, y + h / 2, i * -1.2])]));
export const maisonCube = () => fab([b(7, 4, 6, PLANCHE, [0, 2, 0]), ...[-3.3, 3.3].flatMap((x) => [-2.8, 2.8].map((z) => b(0.8, 4.2, 0.8, BOIS, [x, 2.1, z]))), ...[0, 1, 2, 3].map((i) => b(8.4 - i * 2, 0.9, 7.4, i % 2 ? '#a8483c' : '#94392f', [0, 4.4 + i * 0.9, 0])), b(1.3, 2.4, 0.2, '#5b3d22', [0, 1.2, 3.05]), ...[-2, 2].map((x) => b(1.2, 1.2, 0.2, '#ffe28a', [x, 2.3, 3.05])), b(1, 2.4, 1, PIERRE, [2.2, 7, -1.5])]);
const pattes = (x, z, h, c) => [-1, 1].flatMap((i) => [-1, 1].map((j) => b(0.36, h, 0.36, c, [i * x, h / 2, j * z])));
export const mouton = () => fab([b(1.5, 1.2, 2, '#f3f1ea', [0, 1.25, 0]), b(0.8, 0.8, 0.7, '#e2c9a8', [0, 1.7, 1.2]), b(0.86, 0.34, 0.6, '#f3f1ea', [0, 2.1, 1.1]), ...[-0.26, 0.26].map((x) => b(0.14, 0.14, 0.06, '#20242c', [x, 1.76, 1.56])), ...pattes(0.45, 0.65, 0.7, '#d8bf9e')]);
export const cochon = () => fab([b(1.4, 1.1, 2, '#f2a0a8', [0, 1.05, 0]), b(1, 1, 0.8, '#f4adb4', [0, 1.4, 1.2]), b(0.5, 0.32, 0.2, '#d97f8a', [0, 1.26, 1.66]), ...[-0.32, 0.32].map((x) => b(0.16, 0.16, 0.06, '#20242c', [x, 1.6, 1.61])), b(0.2, 0.2, 0.3, '#d97f8a', [0, 1.4, -1.1]), ...pattes(0.45, 0.65, 0.5, '#e08d97')]);
export const poule = () => fab([b(0.7, 0.7, 0.9, '#ffffff', [0, 0.75, 0]), b(0.44, 0.7, 0.4, '#ffffff', [0, 1.3, 0.5]), b(0.44, 0.16, 0.24, '#f7a828', [0, 1.3, 0.8]), b(0.16, 0.2, 0.14, '#e23b32', [0, 1.1, 0.75]), b(0.14, 0.16, 0.3, '#e23b32', [0, 1.72, 0.5]), ...[-0.2, 0.2].flatMap((x) => [b(0.08, 0.1, 0.06, '#20242c', [x, 1.44, 0.69]), b(0.12, 0.4, 0.12, '#f7a828', [x, 0.2, 0])])]);
export const fleurCube = (c) => fab([b(0.14, 0.8, 0.14, '#3f8f2c', [0, 0.4, 0]), b(0.5, 0.3, 0.5, c, [0, 0.95, 0]), b(0.2, 0.34, 0.2, OR, [0, 0.97, 0])]);
export const mareCube = () => fab([b(9, 0.3, 7, '#3b86e0', [0, 0.18, 0]), b(5, 0.3, 4, '#3b86e0', [5, 0.17, 3]), b(1.2, 0.1, 1.2, '#4f9a35', [1, 0.38, 1]), b(0.9, 0.1, 0.9, '#4f9a35', [-2, 0.38, -1.6])]);
export const nuageCube = () => fab([b(7, 1.2, 4, '#ffffff', O), b(4, 1.2, 3, '#ffffff', [2, 1, 0.5]), b(3, 1.2, 3, '#ffffff', [-4, 0.1, 1])]);

// ---------- La mine ---------- couloir carré creusé dans la roche, cristaux et torches
export function creerMine({ piste, t, ySol, rng }) {
  const g = new THREE.Group(), v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Vector3(), m = new THREE.Matrix4(), col = new THREE.Color();
  const poser = (L, mat, ombre) => {
    const im = new THREE.InstancedMesh(fab([b(1, 1, 1, '#ffffff', O)]), mat, L.length);
    L.forEach(([s, u, h, x, y, z, c, a = 0], i) => { im.setMatrixAt(i, m.compose(piste.pos(s, u, h, v), q.setFromAxisAngle(UP, -piste.cap(s) + a), e.set(x, y, z))); im.setColorAt(i, col.set(c)); });
    im.castShadow = ombre;
    im.receiveShadow = true;
    im.frustumCulled = false;
    g.add(im);
  };
  const M = [], lum = [], bois = [], D = 5.4, HT = 10.5, pas = 2.6;
  const roc = () => rng.pick(ROCHES);
  for (let s = t.s0 + 1.3; s < t.s1; s += pas) {
    for (let h = -2.6; h < HT; h += pas) for (const k of [-1, 1]) M.push([s, k * (D + 1.3 + rng.range(-0.5, 0.7)), h + 1.3, pas + 0.05, pas + 0.05, pas + 0.25, roc()]);
    for (let u = -D; u <= D + 0.1; u += pas) { M.push([s, u, HT + 1 + rng.range(-0.7, 0.8), pas + 0.05, pas + 0.05, pas + 0.25, roc()]); if (rng.chance(0.3)) lum.push([s, u, -3.4, pas + 0.05, 2, pas + 0.25, rng.chance(0.5) ? '#ff7a1c' : '#ff9d2e']); else M.push([s, u, -3 + rng.range(-0.4, 0.5), pas + 0.05, 2, pas + 0.25, rng.chance(0.2) ? TERRE : roc()]); }
  }
  // le pied, sous l'entrée et la sortie
  for (const s of [t.s0 + 1.5, t.s1 - 1.5]) { const H = piste.y(s) - ySol - 3.6; if (H > 0) M.push([s, 0, -3.6 - H / 2, D * 2 + 4, H, 2.6, ROCHES[0]]); }
  // la butte ne déborde pas sur une route voisine
  const libre = (s, u) => { piste.pos(s, u, 0, v); for (let i = 0; i < piste.n; i += 6) if ((i / 2 < t.s0 - 1 || i / 2 > t.s1 + 1) && Math.hypot(piste.X[i] - v.x, piste.Z[i] - v.z) < 12) return false; return true; };
  // le dehors : une grosse butte de blocs, l'herbe sur le dessus
  for (let s = t.s0 + 3; s < t.s1 - 1; s += 5) {
    const f = Math.sin(((s - t.s0) / (t.s1 - t.s0)) * PI) ** 0.5, y = piste.y(s) - ySol;
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const u = k * (D + 5.5 + i * 5.2); if (i > 1 && !libre(s, u)) continue; const H = i > 1 ? y * 0.62 + rng.range(-3, 2) : y + (i ? 5 : 11) * (0.5 + 0.5 * f) + rng.range(-1.5, 1.5); M.push([s, u, H / 2 - y, 5.4, H, 5.8, i ? TERRE : roc()]); M.push([s, u, H - y + 0.4, 5.5, 1, 5.9, HERBE]); }
    const H = 3 + 4 * f + rng.range(0, 2);
    M.push([s, rng.range(-1, 1), HT + 2 + H / 2, 12.5, H, 5.8, roc()], [s, 0, HT + 2.4 + H, 12.7, 1, 5.9, HERBE]);
  }
  for (let s = t.s0 + 5, i = 0; s < t.s1 - 3; s += 5.5, i++) {
    // cristaux : au mur, en grappe
    const k = i % 2 ? 1 : -1, c = CRISTAUX[i % 4], h = rng.range(0.6, 6);
    for (let j = 0; j < 4; j++) lum.push([s + rng.range(-1, 1), k * (D - 0.2 - rng.range(0, 0.7)), h + rng.range(-0.9, 1.3), 0.6, rng.range(0.7, 1.7), 0.6, c, rng.range(0, 1)]);
    // étais en bois et torches
    if (i % 2 === 0) { for (const j of [-1, 1]) { bois.push([s, j * (D - 0.35), 4, 0.7, 13, 0.7, BOIS]); lum.push([s - 0.1, j * (D - 1), 4.1, 0.3, 0.45, 0.3, '#ffb43a']); bois.push([s - 0.1, j * (D - 0.95), 3.5, 0.2, 0.9, 0.2, PLANCHE]); } bois.push([s, 0, HT - 1, D * 2, 0.8, 0.8, BOIS]); }
  }
  poser(M, matCube(0, 6), true);
  poser(bois, matCube(0.05, 6), true);
  poser(lum, matCube(0.55, 6), false);
  return g;
}

// ---------- Le wagonnet ----------
export const wagonnet = () => fab([
  b(2.3, 0.24, 2.9, '#4a4f58', [0, 0.5, 0]), ...[-1, 1].flatMap((k) => [b(0.22, 1.1, 2.9, '#7d838d', [k * 1.08, 1.05, 0]), b(2.3, 1.1, 0.22, '#7d838d', [0, 1.05, k * 1.36]), b(0.3, 0.2, 3, OR, [k * 1.08, 1.68, 0]), b(2.4, 0.2, 0.3, OR, [0, 1.68, k * 1.36]), ...[-0.85, 0.85].map((z) => b(0.24, 0.62, 0.62, '#2b2f36', [k * 0.9, 0.32, z]))]),
]);
// Rails et traverses, à la place de la route
export function creerRails({ piste, zones }) {
  const L = [], v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Vector3(), m = new THREE.Matrix4(), col = new THREE.Color(), E = new THREE.Euler();
  for (const [s0, s1] of zones) for (let s = s0; s < s1; s++) { L.push([s, 0, -0.28, 3.4, 0.26, 0.5, BOIS]); for (const k of [-1, 1]) L.push([s + 0.5, k * 0.9, -0.05, 0.2, 0.24, 1.08, '#aab2bd']); if (Math.floor(s) % 4 === 0) L.push([s, 0, -0.75, 1, 0.7, 1, '#5d3f25']); }
  const im = new THREE.InstancedMesh(fab([b(1, 1, 1, '#ffffff', O)]), matCube(0.04), L.length);
  L.forEach(([s, u, h, x, y, z, c], i) => {
    const pente = Math.atan2(piste.y(s + 0.5) - piste.y(s - 0.5), 1);
    im.setMatrixAt(i, m.compose(piste.pos(s, u, h, v), q.setFromEuler(E.set(pente, -piste.cap(s), 0, 'YXZ')), e.set(x, y, z / Math.cos(pente))));
    im.setColorAt(i, col.set(c));
  });
  im.receiveShadow = im.castShadow = true;
  im.frustumCulled = false;
  return im;
}

// ---------- La route qui s'effondre ---------- les blocs tremblent, puis tombent derrière la boule
const TREMBLE = 0.25;
export function routeFragile({ piste, zones, rng }) {
  const L = [], v = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Vector3(), m = new THREE.Matrix4(), col = new THREE.Color();
  for (const [s0, s1] of zones) {
    const n = Math.round((s1 - s0) / 2), nc = Math.max(2, Math.round(piste.largeur((s0 + s1) / 2) / 2));
    for (let i = 0; i < n; i++) for (let j = 0; j < nc; j++) { const s = s0 + ((i + 0.5) * (s1 - s0)) / n, l = piste.largeur(s) / nc; L.push({ s, u: (j + 0.5 - nc / 2) * l, l, h: 0, d: 0.9, t: -1, retard: rng.range(0, 0.1), a: rng.range(-2, 2), c: (i + j) % 2 ? '#e0c27a' : '#cfae63' }); }
    // de la vieille pierre des deux côtés, un peu plus bas : elle s'écroule avant que la boule arrive
    for (let i = 0; i < n; i++) for (const k of [-1, 1]) for (let j = 0; j < 2; j++) { const s = s0 + ((i + 0.5) * (s1 - s0)) / n; L.push({ s, u: k * (piste.largeur(s) / 2 + 1.4 + j * 2), l: 2, h: -0.35 - j * 0.4 - rng.range(0, 0.2), d: -rng.range(7, 20), t: -1, retard: rng.range(0, 0.2), a: rng.range(-2, 2), c: rng.pick(ROCHES) }); }
  }
  const im = new THREE.InstancedMesh(fab([b(1, 1, 1, '#ffffff', O)]), matCube(0.05, 6), L.length);
  L.forEach((o, i) => im.setColorAt(i, col.set(o.c)));
  im.castShadow = im.receiveShadow = true;
  im.frustumCulled = false;
  return {
    mesh: im,
    // vrai quand un bloc vient de tomber (pour le bruit)
    maj(joueur, dt) {
      let chute = false;
      for (const o of L) {
        if (joueur < o.s + o.d - 0.4) o.t = -1; // la boule est revenue : la route se répare
        else if (o.t >= 0) { const a = o.t; o.t += dt; if (a < TREMBLE && o.t >= TREMBLE) chute = true; } else if (joueur > o.s + o.d) o.t = 0;
      }
      return chute;
    },
    dessine(temps) {
      L.forEach((o, i) => {
        const tb = Math.max(0, o.t - (o.d < 0 ? TREMBLE : 0) - o.retard), dt = o.t > 0 && tb === 0 ? Math.sin(temps * 60 + i) * 0.05 : 0;
        q.setFromAxisAngle(UP, -piste.cap(o.s));
        if (tb) q.multiply(q2.setFromAxisAngle(e.set(1, 0, o.a).normalize(), o.a * tb * 1.6));
        im.setMatrixAt(i, m.compose(piste.pos(o.s, o.u + dt, o.h - 0.5 + dt - 13 * tb * tb, v), q, e.set(tb > 1.8 ? 0 : o.l * 0.98, tb > 1.8 ? 0 : 1, tb > 1.8 ? 0 : 1.98)));
      });
      im.instanceMatrix.needsUpdate = true;
    },
  };
}
