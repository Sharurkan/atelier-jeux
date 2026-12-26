// Le concert géant, la nuit : musique, foule, chanteuses et petits démons. Tout est inventé pour ce jeu.
import { tone } from '@kit/index.js';
import { THREE } from '@kit/three.js';
import { BRUIT } from './lumiere.js';
import { temps, BPS } from './matieres.js';
import { fab, boite, cyl, cone, boule } from './objets.js';
import { PEINT, METAL, OR } from './modeles.js';
import { animer } from './vivant.js';

const PI = Math.PI, O = [0, 0, 0], UP = new THREE.Vector3(0, 1, 0), NOIR = '#171226', PEAU = ['#ffd3a6', '#b9794e', '#f0b98a'];
export const NEONS = ['#ff3fa4', '#35e6ff', '#ffd83a', '#9a5bff'];

// ---------- Musique ---------- notre petite chanson, jouée note par note (16 pas par mesure, 8 mesures)
const note = (n) => 440 * 2 ** (n / 12);
const BASSE = [-24, -28, -21, -26], ACCORDS = [[0, 3, 7], [-4, 0, 3], [-9, -5, 0], [-2, 2, 5]];
const AIR = ['7..7..5.3...0...', '3..3..5.7.......', '8..7..5.3...7...', '5.....3.2.......', '7..7..a.c...a...', '7..8..7.3.......', '3.5.7...a..7.5..', '3...2...0.......'];
export function jouerPas(n) {
  const pas = n % 16, mes = Math.floor(n / 16) % 8, k = mes % 4;
  if (pas % 4 === 0) tone({ type: 'sine', freq: 150, to: 42, dur: 0.2, vol: 0.42, vary: 0 });
  if (pas % 8 === 4) tone({ noise: true, freq: 3800, to: 900, dur: 0.13, vol: 0.16 });
  if (pas % 4 === 2) tone({ noise: true, freq: 9000, to: 6000, dur: 0.04, vol: 0.06 });
  if ([0, 3, 6, 10, 12].includes(pas)) tone({ type: 'triangle', freq: note(BASSE[k]), dur: 0.2, vol: 0.26, vary: 0 });
  if (pas % 8 === 2 || pas % 8 === 5) for (const a of ACCORDS[k]) tone({ type: 'sawtooth', freq: note(a), dur: 0.12, vol: 0.022, vary: 0 });
  const c = AIR[mes][pas];
  if (c !== '.') tone({ type: 'square', freq: note(parseInt(c, 16)), dur: 0.22, vol: 0.055, vary: 0.004 });
}
const GAMME = [0, 3, 5, 7, 10, 12, 15, 17];
export const jouerDalle = (i) => { const f = note(GAMME[i % 8]); tone({ type: 'triangle', freq: f, dur: 0.35, vol: 0.32, vary: 0 }); tone({ type: 'sine', freq: f * 2, dur: 0.5, vol: 0.14, vary: 0 }); };

// ---------- Matières lumineuses ----------
// Néon qui bat avec la musique ; chaque objet un peu décalé
export function matNeon() {
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.tps = temps;
    sh.vertexShader = `uniform float tps; varying float vB;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      float dec = 0.;
      #ifdef USE_INSTANCING
        dec = fract(instanceMatrix[3].x * .031 + instanceMatrix[3].z * .047) * .5;
      #endif
      vB = .42 + .75 * exp(-3.2 * fract(tps * ${BPS.toFixed(1)} + dec));`);
    sh.fragmentShader = `varying float vB;\n${sh.fragmentShader}`.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= vB;');
  };
  mat.customProgramCacheKey = () => 'neon-battement';
  return mat;
}
// Écran géant : barres de musique, coeurs et étoiles qui défilent
export function matEcran() {
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.tps = temps;
    sh.vertexShader = `varying vec3 vL;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vL = position;');
    sh.fragmentShader = `uniform float tps; varying vec3 vL; ${BRUIT}\n${sh.fragmentShader}`.replace('#include <color_fragment>', `#include <color_fragment>
      if (vColor.r > .95 && vColor.b > .95) {
        vec2 p = floor(vL.xy * 5.) / 5.; float bt = tps * ${BPS.toFixed(1)}, c = floor(p.x / .8), h = .8 + 3.4 * hz(vec2(c, floor(bt * 2.))) * (.5 + .5 * exp(-2. * fract(bt * 2.)));
        vec3 f = mix(vec3(.1, .02, .22), vec3(.32, .04, .36), .5 + .5 * sin(p.x * .7 + p.y + tps * 2.));
        float barre = step(fract(vL.x / .8), .78) * step(p.y, h) * step(fract(vL.y * 2.5), .75);
        vec3 k = mix(vec3(.2, .9, 1.), vec3(1., .2, .65), clamp(p.y / 4., 0., 1.));
        // coeur qui bat au-dessus
        vec2 q = vec2(mod(vL.x + 4., 8.) - 4., vL.y - 5.6) / (1.35 + .3 * exp(-4. * fract(bt))); q.y -= .1; float e = q.x * q.x + q.y * q.y - .55, co = e * e * e - q.x * q.x * q.y * q.y * q.y;
        diffuseColor.rgb = mix(mix(f, k, barre), vec3(1., .25, .55), step(co, 0.));
      }`);
  };
  mat.customProgramCacheKey = () => 'ecran-concert';
  return mat;
}
export const matRayon = () => animer(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), 'phare', 60);

// ---------- Public ----------
// Un fan, tourné vers -z (la scène est devant), un ou deux bras levés avec un bâton lumineux
const tige = (r, h) => new THREE.CylinderGeometry(r, r, h, 5, 1, true);
export const fan = (habit, neon, peau = 0, deux = false) => fab([
  [cone(0.44, 1.9, 7), habit, [0, 0.95, 0], O, 1, PEINT], [boule(0.3, 7), PEAU[peau], [0, 1.6, 0], O, 1, PEINT], [boule(0.325, 7), ['#3a2418', '#1c1622', '#c9793a'][peau], [0, 1.68, 0.06], O, [1, 0.95, 1], PEINT],
  ...(deux ? [-1, 1] : [1]).flatMap((k) => [[tige(0.08, 0.95), PEAU[peau], [k * 0.36, 1.62, -0.08], [0, 0, -k * 0.22], 1, PEINT], ...(deux ? [[new THREE.IcosahedronGeometry(0.14, 0), PEAU[peau], [k * 0.47, 2.12, -0.08], O, 1, PEINT]] : [[tige(0.075, 0.8), neon, [k * 0.5, 2.4, -0.08], [0, 0, -k * 0.12], 1, [0.4, 0, 0]]])]),
]);

// ---------- Chanteuses ---------- clin d'oeil à un trio de chanteuses chasseuses de démons, dans notre style : longs cheveux roses, tresse violette, chignons noirs
export function chanteuse(i) {
  const [cheveux, haut, bas, bottes] = [['#ff5f9e', '#231c33', '#e8e4f4', '#231c33'], ['#7b3fd0', '#ffc93c', '#231c33', '#f4f1ff'], ['#1d1a2b', '#35c9e6', '#f4f1ff', '#ff5fa8']][i], P = PEAU[0];
  return fab([
    ...[-1, 1].flatMap((k) => [[cyl(0.1, 0.09, 0.6, 9), i === 1 ? bas : P, [k * 0.15, 0.55, 0], O, 1, PEINT], [cyl(0.125, 0.14, 0.44, 10), bottes, [k * 0.15, 0.24, 0.02], O, 1, PEINT], [boite(0.25, 0.1, 0.36), bottes, [k * 0.15, 0.05, 0.06], O, 1, PEINT]]),
    i === 1 ? [cyl(0.24, 0.27, 0.24, 14), bas, [0, 0.9, 0], O, [1, 1, 0.8], PEINT] : [cone(0.42, 0.46, 16), bas, [0, 0.95, 0], O, 1, PEINT],
    [cyl(0.25, 0.2, 0.5, 14), haut, [0, 1.2, 0], O, [1, 1, 0.8], PEINT], [cyl(0.22, 0.22, 0.08, 14), '#ffcf3a', [0, 1, 0], O, 1, OR], [boule(0.06, 8), '#ffcf3a', [0, 1.28, 0.2], O, 1, OR],
    [boule(0.42, 16), P, [0, 1.78, 0], O, [1, 0.95, 0.95], PEINT], [boule(0.45, 15), cheveux, [0, 1.86, -0.08], O, [1.02, 0.97, 0.98], PEINT],
    ...[-1, 1].flatMap((k) => [[boule(0.075, 12), '#241a33', [k * 0.16, 1.76, 0.37], O, [0.8, 1.25, 0.5], PEINT], [boule(0.025, 6), '#ffffff', [k * 0.16 + 0.02, 1.8, 0.41], O, 1, PEINT], [boule(0.06, 8), '#ff8fa8', [k * 0.27, 1.65, 0.31], O, [1, 0.6, 0.4], PEINT], [boule(0.05, 7), '#ffcf3a', [k * 0.42, 1.62, 0.04], O, 1, OR]]),
    [boule(0.06, 8), '#c2304a', [0, 1.6, 0.38], O, [1.3, 0.9, 0.4], PEINT],
    ...(i === 0 ? [ // très longs cheveux lâchés, raie au milieu
      [boite(0.78, 1.5, 0.2), cheveux, [0, 1.2, -0.34], O, 1, PEINT], ...[-1, 1].flatMap((k) => [[boite(0.13, 1.15, 0.16), cheveux, [k * 0.4, 1.4, 0.08], [0, 0, k * 0.05], 1, PEINT], [boite(0.36, 0.13, 0.12), cheveux, [k * 0.19, 2.04, 0.32], [0.35, 0, -k * 0.35], 1, PEINT]])]
      : i === 1 ? [ // une grosse tresse, ramenée sur l'épaule, qui descend jusqu'aux genoux
        [boite(0.6, 0.15, 0.12), cheveux, [0.04, 2.04, 0.33], [0.35, 0, 0.14], 1, PEINT], [boule(0.2, 10), cheveux, [0, 2.14, -0.4], O, 1, PEINT], [cyl(0.16, 0.16, 0.08, 10), '#ffcf3a', [0.43, 1.88, -0.12], O, 1, OR],
        ...[0, 1, 2, 3, 4, 5, 6, 7].map((n) => [boule(0.175 - n * 0.011, 9), n % 2 ? '#8f55e2' : cheveux, [0.42 + Math.sin(n / 2.6) * 0.1 + (n % 2 ? 0.045 : -0.045), 1.78 - n * 0.185, -0.12 + Math.min(1, n / 2) * 0.42], O, [1.15, 0.85, 1], PEINT]), [cone(0.1, 0.24, 8), cheveux, [0.45, 0.28, 0.3], [PI, 0, 0], 1, PEINT]]
        : [ // deux chignons, frange droite, deux longues mèches
          ...[-1, 1].flatMap((k) => [[boule(0.21, 12), cheveux, [k * 0.31, 2.25, -0.06], O, 1, PEINT], [new THREE.TorusGeometry(0.14, 0.04, 6, 14), '#ff5fa8', [k * 0.25, 2.14, -0.04], [PI / 2, k * 0.6, 0], 1, PEINT], [boite(0.1, 0.62, 0.1), cheveux, [k * 0.41, 1.62, 0.14], O, 1, PEINT]]),
          [boite(0.66, 0.2, 0.12), cheveux, [0, 2, 0.34], [0.2, 0, 0], 1, PEINT]]),
    // bras : un micro, un bras en l'air
    [cyl(0.075, 0.07, 0.5, 8), i === 2 ? P : haut, [0.33, 1.32, 0.18], [-0.7, 0, 0.35], 1, PEINT], [cyl(0.035, 0.05, 0.26, 8), NOIR, [0.27, 1.5, 0.42], [-0.5, 0, 0.2], 1, METAL], [boule(0.075, 10), '#dfe4ff', [0.25, 1.64, 0.46], O, 1, METAL],
    [cyl(0.075, 0.07, 0.62, 8), i === 2 ? P : haut, [-0.42, 1.62, 0], [0, 0, 0.55], 1, PEINT], [boule(0.09, 8), P, [-0.6, 1.92, 0], O, 1, PEINT],
  ]);
}
// Le gros chat-tigre bleu, assis : grand sourire et yeux tout ronds
export const chat = () => {
  const B = '#3f86d8', R = '#1c3f86', J = '#ffd23a', rayures = (x, y) => (Math.sin(y * 9 + Math.abs(x) * 3) > 0.55 ? R : B);
  return fab([
    [new THREE.SphereGeometry(1, 22, 18), rayures, [0, 0.95, -0.25], O, [0.95, 1.05, 0.95], PEINT], [boule(0.62, 14), '#e4f1ff', [0, 0.85, 0.28], O, [0.95, 1.15, 0.7], PEINT],
    [new THREE.SphereGeometry(0.92, 24, 18), (x, y) => (y > 2.3 && Math.sin(Math.abs(x) * 13) > 0.3 ? R : B), [0, 2.12, 0.12], O, [1.18, 0.88, 0.9], PEINT], [boule(0.5, 14), '#e4f1ff', [0, 1.82, 0.62], O, [1.35, 0.72, 0.72], PEINT],
    ...[-1, 1].flatMap((k) => [
      [cone(0.3, 0.5, 10), B, [k * 0.68, 2.92, 0.05], [0, 0, -k * 0.35], [1, 1, 0.6], PEINT], [cone(0.17, 0.32, 8), '#ff9ec4', [k * 0.67, 2.87, 0.17], [0, 0, -k * 0.35], [1, 1, 0.4], PEINT],
      [boule(0.27, 16), J, [k * 0.4, 2.3, 0.8], O, [1, 1.08, 0.55], PEINT], [boule(0.1, 10), '#14122a', [k * 0.36, 2.3, 0.94], O, [1, 1.2, 0.5], PEINT],
      [boite(0.34, 0.09, 0.1), R, [k * 0.44, 2.68, 0.76], [0, 0, k * 0.25], 1, PEINT],
      [boule(0.27, 12), B, [k * 0.45, 0.2, 0.62], O, [1, 0.75, 1.35], PEINT], [cyl(0.2, 0.22, 0.95, 10), rayures, [k * 0.42, 0.65, 0.5], O, 1, PEINT],
      ...[-1, 0, 1].map((n) => [boite(0.55, 0.025, 0.025), '#ffffff', [k * 1.0, 1.86 + n * 0.1, 0.78], [0, k * 0.3, k * n * 0.18], 1, PEINT]),
    ]),
    // le grand sourire : une bouche large, pleine de dents
    [new THREE.TorusGeometry(0.47, 0.12, 8, 22, PI), '#5a1430', [0, 1.92, 0.9], [0.12, 0, PI], [1, 0.62, 0.7], PEINT], ...[-3, -2, -1, 0, 1, 2, 3].map((n) => [boite(0.115, 0.12, 0.05), '#ffffff', [n * 0.125, 1.64 + n * n * 0.021, 1.0 - n * n * 0.008], [0, 0, n * 0.12], 1, PEINT]),
    [boule(0.1, 8), '#ff7fae', [0, 2.02, 1.03], O, [1.3, 0.8, 0.6], PEINT],
    ...[0, 1, 2, 3, 4, 5, 6].map((n) => [boule(0.2, 9), n % 2 ? R : B, [0.7 + Math.sin(n * 0.5) * 0.62, 0.35 + n * 0.27, -0.95], O, 1, PEINT]),
  ]);
};

// ---------- Obstacles et pièces ----------
// Petit démon rigolo : cornes, crocs, queue en flèche
const demon = () => fab([
  [boule(0.7, 20), '#7a35d6', [0, 0.82, 0], O, [1, 1.05, 0.92], PEINT], [boule(0.46, 16), '#c79bff', [0, 0.62, 0.36], O, [1, 0.9, 0.6], PEINT],
  ...[-1, 1].flatMap((k) => [
    [cone(0.15, 0.5, 10), '#ff3b6b', [k * 0.38, 1.62, 0], [0, 0, -k * 0.35], 1, PEINT], [boule(0.2, 14), '#ffffff', [k * 0.24, 1.1, 0.5], O, [1, 1.15, 0.6], PEINT], [boule(0.095, 10), '#1c1230', [k * 0.2, 1.08, 0.62], O, [1, 1.2, 0.5], PEINT],
    [boite(0.3, 0.07, 0.08), '#3c1470', [k * 0.25, 1.36, 0.52], [0, 0, k * 0.4], 1, PEINT], [cone(0.055, 0.15, 6), '#ffffff', [k * 0.12, 0.68, 0.66], [PI, 0, 0], 1, PEINT],
    [boule(0.19, 10), '#5a1fb0', [k * 0.3, 0.13, 0.12], O, [1, 0.7, 1.4], PEINT], [cone(0.34, 0.5, 3), '#ff3b6b', [k * 0.82, 1.05, -0.2], [0, 0, k * -1.15], [1, 1, 0.2], PEINT],
  ]),
  [boite(0.42, 0.09, 0.06), '#2a0d4f', [0, 0.78, 0.64], O, 1, PEINT], [cyl(0.05, 0.05, 0.7, 6), '#5a1fb0', [0, 0.6, -0.8], [-1, 0, 0], 1, PEINT], [cone(0.14, 0.26, 4), '#ff3b6b', [0, 0.86, -1.08], [-0.5, 0, 0], 1, PEINT],
]);
export const formesConcert = () => ({
  mob: demon(),
  bloc: fab([ // enceinte
    [boite(1.92, 1.3, 1.92), '#2b2342', [0, 0.65, 0], O, 1, PEINT], ...[0, PI].flatMap((a) => [[-0.45, 0.42, 0.4], [0.45, 0.42, 0.4], [0, 0.98, 0.24]].flatMap(([x, y, r]) => [[new THREE.TorusGeometry(r, 0.055, 8, 22), '#35e6ff', [x * Math.cos(a), y, 0.97 * Math.cos(a)], O, 1, PEINT], [boule(r * 0.7, 14), '#5a4c86', [x, y, 0.93 * Math.cos(a)], O, [1, 1, 0.3], PEINT]])),
    [boite(1.98, 0.08, 1.98), '#ff3fa4', [0, 1.28, 0], O, 1, PEINT],
  ]),
  // boule à facettes
  roule: fab([[new THREE.SphereGeometry(1.08, 18, 12).toNonIndexed(), (x, y, z) => ['#e9ecff', '#b9c4ff', '#ff9ed2', '#8ff0ff', '#ffffff'][Math.abs(Math.floor(x * 13.7 + y * 31.3 + z * 7.9)) % 5], O, O, 1, [0.12, 0.85, 0]]]),
  // bâton lumineux géant qui tourne
  barre: fab([[cyl(0.22, 0.22, 1.7, 14), '#ff3fa4', [0.15, 0.6, 0], [0, 0, PI / 2], 1, PEINT], [cyl(0.25, 0.25, 0.3, 14), '#ffffff', [-0.85, 0.6, 0], [0, 0, PI / 2], 1, PEINT], [boule(0.24, 12), '#ff9ed2', [0.98, 0.6, 0], O, [0.3, 1, 1], PEINT]]),
});
export const poutreScene = () => fab([[boite(2, 0.3, 2), '#3b3160', [0, -0.16, 0], O, 1, PEINT], ...[-0.94, 0.94].map((x) => [boite(0.12, 0.32, 2), '#35e6ff', [x, -0.15, 0], O, 1, PEINT])]);
const dalleGeo = () => fab([[cyl(1.15, 1.25, 0.14, 26), '#ffffff', [0, 0.05, 0], O, 1, PEINT], [new THREE.TorusGeometry(1.2, 0.08, 6, 28), '#ffffff', [0, 0.1, 0], [PI / 2, 0, 0], 1, PEINT],
  // une note de musique au milieu
  [boule(0.26, 12), NOIR, [-0.14, 0.13, 0.32], O, [1.2, 0.2, 0.9], PEINT], [boite(0.1, 0.06, 0.95), NOIR, [0.12, 0.15, -0.1], O, 1, PEINT], [boite(0.45, 0.06, 0.16), NOIR, [0.3, 0.15, -0.5], [0, -0.5, 0], 1, PEINT]]);

// ---------- Décor ----------
export const chatEnVol = () => fusion([chat().scale(1.25, 1.25, 1.25), plateau(1)]);
export const plateau = (i) => fab([[cyl(3.2, 2.6, 0.7, 26), '#241b40', [0, -0.4, 0], O, 1, PEINT], [new THREE.TorusGeometry(3.15, 0.12, 8, 40), NEONS[i], [0, -0.05, 0], [PI / 2, 0, 0], 1, PEINT], [cyl(0.5, 1.4, 1.6, 14), '#33285a', [0, -1.5, 0], O, 1, PEINT]]);
export const chanteuseEnVol = (i) => { const g = chanteuse(i).scale(2, 2, 2), p = plateau(i); return fusion([g, p]); };
const fusion = (L) => { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color', 'mt']) { const t = L.map((x) => x.attributes[k].array), a = new Float32Array(t.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of t) { a.set(x, i); i += x.length; } g.setAttribute(k, new THREE.BufferAttribute(a, 3)); } return g; };
export const ecran = () => fab([[boite(9, 8, 0.3), '#241b40', [0, 4, -0.2], O, 1, PEINT], [boite(8.4, 7.4, 0.1), '#ffffff', [0, 4, 0], O, 1, PEINT], [boite(0.5, 14, 0.5), '#33285a', [-3, -7, -0.3], O, 1, PEINT], [boite(0.5, 14, 0.5), '#33285a', [3, -7, -0.3], O, 1, PEINT]]);
export const enceintes = () => fab([0, 1, 2, 3].flatMap((i) => [[boite(3, 2.3, 2.4), i % 2 ? '#2b2342' : '#33294e', [0, 1.2 + i * 2.35, 0], O, 1, PEINT], [new THREE.TorusGeometry(0.8, 0.08, 6, 22), NEONS[i], [0, 1.2 + i * 2.35, 1.22], O, 1, PEINT], [boule(0.6, 12), '#5a4c86', [0, 1.2 + i * 2.35, 1.16], O, [1, 1, 0.3], PEINT]]));
const forme = (pts) => { const s = new THREE.Shape(); pts(s); return new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 1, curveSegments: 5 }).translate(0, 0, -0.17); };
export const coeurNeon = () => fab([[forme((s) => { s.moveTo(0, -1); s.bezierCurveTo(-1.6, 0.1, -1.1, 1.25, 0, 0.55); s.bezierCurveTo(1.1, 1.25, 1.6, 0.1, 0, -1); }), '#ff3fa4', O]]);
export const etoileNeon = () => fab([[forme((s) => { for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.48 : 1.1, a = (i * PI) / 5 + PI / 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); }), '#ffd83a', O]]);
export const rayon = (c) => fab([[new THREE.CylinderGeometry(4, 0.35, 60, 16, 1, true), c, [0, 30, 0]]]);

// Tout ce qui suit la route : arches au néon, foule qui porte la boule, dalles à musique, grande scène au bout
export function creerConcert({ piste, matFin, instances, maille, dalles, ySol, rng }) {
  const v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Vector3(1, 1, 1), M = new THREE.Matrix4(), col = new THREE.Color(), neon = matNeon();
  const pose = (im, i, s, u, h, a = 0, k = 1) => im.setMatrixAt(i, M.compose(piste.pos(s, u, h, v), q.setFromAxisAngle(UP, -piste.cap(s) + a), e.setScalar(k)));
  // arches
  const S = [];
  for (let s = 26; s < piste.total - 44; s += 22) if (!piste.fouleA(s)) S.push(s);
  const arche = instances(fab([[new THREE.TorusGeometry(5.6, 0.13, 8, 40, PI), '#ffffff', [0, 0, 0]], ...[-1, 1].map((k) => [cyl(0.13, 0.13, 1.4, 8), '#ffffff', [k * 5.6, -0.7, 0]])]), neon, S.length, false);
  S.forEach((s, i) => { pose(arche, i, s, 0, 0.4); arche.setColorAt(i, col.set(NEONS[i % 4])); });
  // la foule sous la boule : bras levés, mains à la hauteur de la route
  const podium = [], groupes = [], mFans = [0, 1, 2].map(() => animer(matFin(0.3), 'fan', 2.3)), gFans = [0, 1, 2].map((t) => fan(['#ff3fa4', '#2f7dff', '#ffd83a'][t], '#fff', t, true));
  for (const [s0, s1] of piste.foules) {
    const F = [];
    for (let s = s0 + 0.6; s < s1 - 0.3; s += 1.35) { const w = piste.largeur(s) / 2 + 1.6; for (let u = -w; u <= w; u += 1.3) F.push([s + rng.range(-0.25, 0.25), u + rng.range(-0.2, 0.2), rng.range(-0.12, 0.08)]); }
    for (let s = s0 + 1; s < s1; s += 2) podium.push([s, piste.largeur(s) + 5]);
    for (let t = 0; t < 3; t++) {
      const L = F.filter((_, i) => i % 3 === t), im = instances(gFans[t], mFans[t], L.length, false);
      L.forEach(([s, u, h], i) => { pose(im, i, s, u, -2.32 + h, rng.range(-0.4, 0.4)); im.setColorAt(i, col.setScalar(rng.range(0.8, 1.1))); });
      groupes.push({ s0, s1, im });
    }
  }
  if (podium.length) {
    const im = instances(fab([[boite(1, 0.5, 2.1), '#2b2148', [0, -0.25, 0], O, 1, PEINT]]), matFin(0.2), podium.length, false);
    podium.forEach(([s, l], i) => { im.setMatrixAt(i, M.compose(piste.pos(s, 0, -2.35, v), q.setFromAxisAngle(UP, -piste.cap(s)), e.set(l, 1, 1))); });
    e.setScalar(1);
  }
  // dalles à musique
  const mD = dalles.length ? instances(dalleGeo(), neon, dalles.length, false) : null;
  dalles.forEach((o, i) => mD.setColorAt(i, col.set(NEONS[i % 4])));
  // la grande scène
  const fin = piste.total + 20, scene = new THREE.Group();
  const met = (geo, mat, x, y, z, k = 1, ry = 0) => { const o = maille(geo, mat, false); o.position.set(x, y, z); o.scale.setScalar(k); o.rotation.y = ry; scene.add(o); return o; };
  piste.pos(fin, 0, 0, scene.position);
  scene.scale.setScalar(1.5);
  scene.rotation.y = -piste.cap(piste.total);
  const fixe = matFin(0.3), danse = [0, 1, 2].map(() => animer(matFin(0.42), 'choree', 2.4));
  met(fab([[boite(46, 1.6, 16), '#2b2148', [0, -0.6, -6], O, 1, PEINT], [boite(46.4, 0.25, 16.4), '#ff3fa4', [0, 0.1, -6], O, 1, PEINT], [boite(45, 0.3, 15.4), '#3a2d63', [0, 0.2, -6], O, 1, PEINT], [boite(44, 40, 14), '#1a1430', [0, -21, -6], O, 1, PEINT]]), fixe, 0, 0, 0);
  const mE = matEcran();
  met(ecran(), mE, 0, 1.5, -13, 2.1);
  for (const k of [-1, 1]) { met(ecran(), mE, k * 17, 1, -10, 1.3, -k * 0.35); met(enceintes(), fixe, k * 10.5, 0.3, -4, 1.1, -k * 0.2); }
  for (const i of [0, 1, 2]) { const o = new THREE.InstancedMesh(chanteuse(i), danse[i], 1); o.frustumCulled = false; o.setMatrixAt(0, M.compose(v.set([-5.5, 0, 5.5][i], 0.4, [-2.5, 0, -2.5][i]), q.identity(), e.setScalar(3.6))); scene.add(o); }
  { const o = new THREE.InstancedMesh(chat(), animer(matFin(0.42), 'salue', 3), 1); o.frustumCulled = false; o.setMatrixAt(0, M.compose(v.set(11.5, 0.4, 0.5), q.setFromAxisAngle(UP, -0.3), e.setScalar(2.5))); scene.add(o); }
  e.setScalar(1);
  return {
    scene,
    dessine(joueur) {
      // une foule loin devant ou derrière n'est pas dessinée
      for (const o of groupes) o.im.visible = joueur > o.s0 - 130 && joueur < o.s1 + 16;
      dalles.forEach((o, i) => pose(mD, i, o.s, o.u, -0.02 + 0.1 * o.k, 0, 1 + 0.3 * o.k));
      if (mD) mD.instanceMatrix.needsUpdate = true;
    },
  };
}
