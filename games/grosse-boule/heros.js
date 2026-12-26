// La ville des super-héros, la nuit : immeubles, toiles, héros masqués. Personnages à nous, aucun logo.
import { THREE } from '@kit/three.js';
import { BRUIT } from './lumiere.js';
import { temps } from './matieres.js';
import { fab, boite, cyl, cone, boule } from './objets.js';
import { PEINT, METAL } from './modeles.js';
import { animer } from './vivant.js';

const PI = Math.PI, O = [0, 0, 0], UP = new THREE.Vector3(0, 1, 0), NOIR = '#1b1f30', FIL = '#f2f6ff';
export const PATE = 26; // un pâté de maisons, rues comprises

// ---------- Toiles ----------
// Fil tendu de a à b
const fil = (a, b, r = 0.035, c = FIL) => {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  return [new THREE.CylinderGeometry(r, r, L, 5, 1, true), c, A.addScaledVector(d, L / 2).toArray(), [e.x, e.y, e.z], 1, PEINT];
};
// Toile ronde à plat : rayons, et anneaux qui pendent un peu vers le centre
const toile = (R, rayons, anneaux, r, h = 0) => {
  const L = [], pt = (a, d) => [Math.cos(a) * d, h, Math.sin(a) * d];
  for (let i = 0; i < rayons; i++) {
    const a = (i / rayons) * 2 * PI, b = ((i + 1) / rayons) * 2 * PI;
    L.push(fil([0, h, 0], pt(a, R), r));
    for (let j = 1; j <= anneaux; j++) { const d = (R * j) / anneaux, m = pt((a + b) / 2, d * Math.cos(PI / rayons) * 0.88); L.push(fil(pt(a, d), m, r * 0.8), fil(m, pt(b, d), r * 0.8)); }
  }
  return L;
};
export const toileSaut = () => fab([[new THREE.TorusGeometry(1.5, 0.11, 8, 28), '#ff3148', [0, 0.16, 0], [PI / 2, 0, 0], 1, PEINT], [cyl(1.45, 1.45, 0.05, 24), '#2b57d9', [0, 0.06, 0], O, 1, PEINT], ...toile(1.5, 8, 4, 0.045, 0.17)]);
export const toileGeante = () => fab(toile(6, 12, 6, 0.07)).rotateX(PI / 2);
// Pont de toile : fils en long et en travers, tenus par deux gros câbles
export function pontDeToile(piste, [s0, s1]) {
  const L = [], v = new THREE.Vector3(), P = (s, u, h) => piste.pos(s, u, h, v).toArray(), creux = (u, w) => -0.32 * (1 - (u / w) ** 2);
  for (let s = s0; s < s1; s += 2) {
    const w = piste.largeur(s) / 2, w2 = piste.largeur(s + 2) / 2;
    for (let i = -4; i <= 4; i++) { const k = i / 4, bord = Math.abs(i) === 4; L.push(fil(P(s, k * w, creux(k * w, w)), P(s + 2, k * w2, creux(k * w2, w2)), bord ? 0.11 : 0.045, bord ? '#ff3148' : FIL)); }
    for (let i = -4; i < 4; i++) for (const d of [0, 1]) { const a = (i / 4) * w, b = ((i + 1) / 4) * w, z = 0.35 * (d ? -1 : 1); L.push(fil(P(s + d, a, creux(a, w)), P(s + d + z, (a + b) / 2, creux((a + b) / 2, w)), 0.04), fil(P(s + d + z, (a + b) / 2, creux((a + b) / 2, w)), P(s + d, b, creux(b, w)), 0.04)); }
  }
  return fab(L);
}

// ---------- Héros ---------- debout, tournés vers +z ; en vol, vivant.js les couche en avant
const heros = (c, d, cape, bras) => [
  [cyl(0.34, 0.24, 0.95, 12), c, [0, 1.35, 0], O, [1, 1, 0.7], PEINT], [boule(0.36, 14), c, [0, 1.76, 0], O, [1.12, 0.6, 0.75], PEINT], [cyl(0.27, 0.27, 0.14, 12), d, [0, 0.92, 0], O, [1, 1, 0.8], PEINT],
  [boule(0.3, 16), c, [0, 2.22, 0], O, [0.92, 1.08, 0.95], PEINT], ...[-1, 1].flatMap((k) => [
    [boule(0.12, 10), '#ffffff', [k * 0.12, 2.26, 0.225], [0, 0, k * 0.5], [1.05, 0.7, 0.5], PEINT],
    [cyl(0.15, 0.1, 0.9, 9), k > 0 ? c : d, [k * 0.17, 0.48, 0], [0, 0, k * 0.08], 1, PEINT], [boule(0.14, 9), d, [k * 0.21, 0.05, 0.06], O, [1, 0.9, 1.5], PEINT],
  ]),
  ...bras.flatMap(([k, x, y]) => [fil([k * 0.36, 1.78, 0], [k * x, y, 0], 0.1, c), [boule(0.14, 9), d, [k * x, y, 0], O, 1, PEINT]]),
  [boule(0.13, 8), d, [0, 1.6, 0.24], O, [1.2, 1.2, 0.4], PEINT],
  ...(cape ? [[new THREE.BoxGeometry(0.95, 1.7, 0.05, 6, 6, 1).translate(0, -0.85, 0), cape, [0, 1.95, -0.26], [0.28, 0, 0], 1, PEINT]] : []),
];
export const herosVolant = (c, d, cape) => fab(heros(c, d, cape, [[1, 0.42, 2.75], [-1, 0.6, 1.1]]));
// Pendu à son fil, qui monte à 15 m
export const herosPendu = (c, d) => fab([...heros(c, d, null, [[1, 0.12, 2.85], [-1, 0.75, 1.35]]), fil([0.12, 2.7, 0], [0.12, 15, 0], 0.04)]);
// Celui qui tient le fil de la boule : bras vers le bas, en vol au-dessus de la rue
export const herosAide = () => fab(heros('#7a35e0', '#ffd21f', '#12c2a8', [[1, 0.2, 0.75], [-1, 0.2, 0.75]]));

// ---------- Obstacles ----------
export const formesHeros = (c) => ({
  bloc: fab([ // climatisation sur le toit
    [boite(1.96, 1.2, 1.96), '#8d97b5', [0, 0.62, 0], O, 1, METAL], [cyl(0.72, 0.72, 0.1, 22), NOIR, [0, 1.25, 0], O, 1, PEINT], ...[0, 1, 2, 3].map((i) => [boite(1.3, 0.05, 0.2), '#c9d2ea', [0, 1.31, 0], [0.2, (i * PI) / 4, 0], 1, METAL]),
    ...[0.35, 0.6, 0.85].map((y) => [boite(1.5, 0.1, 0.06), NOIR, [0, y, 0.98], O, 1, PEINT]), [boite(2, 0.12, 2), '#ffcf33', [0, 0.08, 0], O, 1, PEINT],
  ]),
  mob: fab([ // robot du vilain
    [boule(0.72, 20), '#4a2f86', [0, 0.92, 0], O, [1, 0.92, 1], PEINT], [new THREE.TorusGeometry(0.74, 0.1, 8, 26), '#39f0b0', [0, 0.88, 0], [PI / 2, 0, 0], 1, PEINT], [boule(0.36, 16), '#ffffff', [0, 1.06, 0.5], O, [1, 1, 0.6], PEINT], [boule(0.18, 12), '#ff2440', [0, 1.06, 0.68], O, [1, 1, 0.6], PEINT],
    [boite(0.85, 0.12, 0.16), NOIR, [0, 1.42, 0.52], [0.3, 0, 0.12], 1, PEINT], ...[-1, 1].flatMap((k) => [[cone(0.13, 0.5, 8), '#39f0b0', [k * 0.45, 1.66, 0], [0, 0, -k * 0.45], 1, PEINT], [cyl(0.2, 0.28, 0.24, 10), NOIR, [k * 0.38, 0.16, 0], O, 1, PEINT]]),
  ]),
  roule: fab([[boule(1, 20), '#33246b', O, O, 1, PEINT], ...[[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].flatMap(([x, y, z]) => [[cyl(0.34, 0.4, 0.2, 14), '#39f0b0', [x, y, z], [z ? PI / 2 : 0, 0, x ? PI / 2 : 0], 1, PEINT], [boule(0.2, 10), '#ff2440', [x * 1.08, y * 1.08, z * 1.08], O, 1, PEINT]])]),
  saut: toileSaut(),
});
export const poutreToit = (c) => fab([[boite(2, 0.3, 2), '#8791b0', [0, -0.16, 0], O, 1, METAL], ...[-0.9, 0.9].map((x) => [boite(0.2, 0.34, 2), c.danger, [x, -0.16, 0], O, 1, PEINT])]);

// ---------- Décor en l'air ----------
export const dirigeable = () => fab([[boule(3, 26), (x) => (Math.floor((x + 40) / 1.6) % 2 ? '#ff3b55' : '#f3f5ff'), O, O, [2.3, 1, 1], PEINT], [boite(2.6, 0.9, 1.2), '#2b57d9', [0, -3.2, 0], O, 1, PEINT], [boite(2, 0.35, 1.3), '#ffe58a', [0, -3.1, 0], O, 1, PEINT], ...[0, 1, 2, 3].map((i) => [boite(1.6, 0.12, 1.8), '#2b57d9', [-6.1, Math.sin((i * PI) / 2) * 1.5, Math.cos((i * PI) / 2) * 1.5], [(-i * PI) / 2 , 0, 0], 1, PEINT])]);
// Faisceau de projecteur, du sol vers le ciel
export const faisceau = () => fab([[new THREE.CylinderGeometry(5.5, 0.6, 90, 18, 1, true), '#8fb4ff', [0, 45, 0]]]);
export const matFaisceau = () => {
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  return animer(mat, 'phare', 90);
};

// ---------- Immeubles ---------- une boîte de 1 m, étirée ; fenêtres dessinées à la vraie taille
export function matImmeuble() {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.tps = temps;
    sh.vertexShader = `varying vec3 vL, vNl, vT; varying vec2 vId;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      vT = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vL = position * vT; vNl = normal; vId = floor(instanceMatrix[3].xz);`);
    sh.fragmentShader = `uniform float tps; varying vec3 vL, vNl, vT; varying vec2 vId; ${BRUIT}\n${sh.fragmentShader}`
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 lum = vec3(0.); vec2 nI = floor(vId + .5); float id = hz(nI * .37), haut = step(.5, abs(vNl.y));
        float x = (abs(vNl.x) > .5 ? vL.z + vT.z * .5 : vL.x + vT.x * .5), L = abs(vNl.x) > .5 ? vT.z : vT.x, y = vL.y;
        float n = max(2., floor(L / 1.9)); vec2 q = vec2(x / L * n, y / 2.6), c = floor(q), f = fract(q);
        // trois styles : fenêtres, bandes vitrées, colonnes
        vec2 m = id < .4 ? vec2(.24, .24) : id < .7 ? vec2(.05, .3) : vec2(.28, .08);
        float net = smoothstep(170., 45., length(vViewPosition)), bord = mix(.2, .04, net);
        float v = smoothstep(m.x - bord, m.x + bord, min(f.x, 1. - f.x)) * smoothstep(m.y - bord, m.y + bord, min(f.y, 1. - f.y)) * step(1., c.y) * step(y, vT.y - 1.6);
        float h = hz(c + mod(nI, 97.) * 1.7 + floor(vNl.xz * 2. + .5) * 31.), on = step(.52, h) * (.55 + .45 * step(.02, fract(h * 91. + tps * .02)));
        vec3 t = h > .93 ? vec3(.45, .95, 1.) : h > .87 ? vec3(1., .5, .85) : vec3(1., .78, .42);
        float murs = 1. - haut;
        diffuseColor.rgb *= mix(1., .35, v * murs) * (.8 + .35 * smoothstep(0., vT.y, y));
        lum = murs * v * (on * t * (.55 + .5 * fract(h * 57.)) + (1. - on) * vec3(.03, .05, .12));
        // liseré au néon sur le haut de certains immeubles
        lum += murs * step(.55, id) * smoothstep(.45, .0, abs(y - vT.y + .7)) * (id > .85 ? vec3(1., .2, .35) : id > .7 ? vec3(.2, .7, 1.) : vec3(.75, .3, 1.)) * .9;`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += lum;');
  };
  mat.customProgramCacheKey = () => 'immeuble';
  return mat;
}
const TONS = ['#39406b', '#4a3f72', '#2f4a74', '#53456a', '#3d3a5e', '#5b4a63'];
// Pose la ville : un immeuble par case, plus ceux qui portent la route
export function creerVille({ piste, ySol, rng, passe }) {
  const L = [], v = new THREE.Vector3(), pris = [];
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < piste.n; i += 8) { x0 = Math.min(x0, piste.X[i]); x1 = Math.max(x1, piste.X[i]); z0 = Math.min(z0, piste.Z[i]); z1 = Math.max(z1, piste.Z[i]); }
  for (let i = Math.floor((x0 - 150) / PATE); i <= (x1 + 150) / PATE; i++) for (let j = Math.floor((z0 - 150) / PATE); j <= (z1 + 150) / PATE; j++) {
    const x = (i + 0.5) * PATE, z = (j + 0.5) * PATE, l = rng.range(12, 19), p = rng.range(12, 19);
    let d = Infinity, k = 0;
    for (let n = 0; n < piste.n; n += 4) { const e = Math.hypot(piste.X[n] - x, piste.Z[n] - z); if (e < d) { d = e; k = n; } }
    if (d > 175 || d < Math.max(l, p) * 0.71 + 7) continue;
    const H = piste.Y[k] - ySol, h = Math.max(9, d < 32 ? H + rng.range(-16, 5) : d < 60 ? H + rng.range(-14, 24) : H * 0.5 + rng.range(0, 62));
    L.push([x, z, 0, l, h, p]);
    pris.push([x, z, Math.max(l, p) * 0.6, ySol + h]);
    // étage plus étroit au-dessus
    if (h > 30 && rng.chance(0.55)) L.push([x, z, 0, l * 0.6, h + rng.range(5, 12), p * 0.6]);
  }
  // les immeubles sous la route, coupés tous les 20 m environ
  const plein = (s) => s >= 0 && s < piste.total && !piste.estTrou(s) && !piste.boucleA(s) && !piste.toileA(s) && !piste.trous.some(([a, b]) => s > a - 0.5 && s < b + 0.5);
  for (let s = 0; s < piste.total;) {
    if (!plein(s)) { s += 0.5; continue; }
    let e = s, bas = Infinity;
    while (e - s < (Math.abs(piste.courbure(e)) > 0.004 ? 6 : 20) && plein(e)) { bas = Math.min(bas, piste.y(e)); e += 0.5; }
    const m = (s + e) / 2;
    if (e - s > 3 && passe(m)) { piste.pos(m, 0, 0, v); L.push([v.x, v.z, -piste.cap(m), piste.largeur(m) - 0.3, bas - 0.75 - ySol, e - s + 0.4]); }
    s = e;
  }
  const im = new THREE.InstancedMesh(fab([[boite(1, 1, 1), '#ffffff', [0, 0.5, 0]]]), matImmeuble(), L.length), q = new THREE.Quaternion(), e = new THREE.Vector3(), M = new THREE.Matrix4(), col = new THREE.Color();
  L.forEach(([x, z, a, l, h, p], i) => { im.setMatrixAt(i, M.compose(v.set(x, ySol, z), q.setFromAxisAngle(UP, a), e.set(l, h, p))); im.setColorAt(i, col.set(rng.pick(TONS))); });
  im.receiveShadow = true;
  im.frustumCulled = false;
  return { mesh: im, occupe: (x, z, r, y) => pris.some(([a, b, d, h]) => h > y && Math.hypot(a - x, b - z) < d + r) };
}

// ---------- Le grand balancier ---------- un héros tient le fil au-dessus du vide
export function creerFils({ piste, mat }) {
  const g = new THREE.Group(), A = new THREE.Vector3(), B = new THREE.Vector3(), d = new THREE.Vector3(), L = [];
  for (const { s0, s1, fil: f } of piste.boucles) if (f) {
    const m = (s0 + s1) / 2, h = new THREE.Mesh(herosAide(), mat), corde = new THREE.Mesh(fab([[new THREE.CylinderGeometry(0.07, 0.07, 1, 6, 1, true), FIL, [0, 0.5, 0], O, 1, PEINT]]), mat);
    piste.pos(m, 0, 23 - piste.arc(m), h.position);
    h.scale.setScalar(2.6);
    h.rotation.y = -piste.cap(m) + PI;
    g.add(h, corde);
    L.push({ s0, s1, h, corde, y: h.position.y });
  }
  return {
    groupe: g,
    dessine(t, joueur, boulePos) {
      for (const o of L) {
        o.h.position.y = o.y + Math.sin(t * 1.6) * 0.35;
        o.h.rotation.z = Math.sin(t * 1.1) * 0.06;
        A.copy(o.h.position).y += 1.9;
        // le fil attend au bord du toit, puis suit la boule
        if (joueur > o.s0 && joueur < o.s1) B.copy(boulePos).y += 0.5; else piste.pos(joueur <= o.s0 ? o.s0 + 2 : o.s1 - 2, 0, 2.2, B);
        d.subVectors(A, B);
        o.corde.position.copy(B);
        o.corde.scale.y = d.length();
        o.corde.quaternion.setFromUnitVectors(UP, d.normalize());
      }
    },
  };
}

// ---------- La boule rouge et bleue ---------- fils de toile dessinés sur le rouge
export function dessinerToile(x, l, h) {
  x.fillStyle = '#e0182d'; x.fillRect(0, 0, l, h);
  x.fillStyle = '#1d3fc4'; x.fillRect(0, h * 0.4, l, h * 0.2);
  x.strokeStyle = '#ffffff'; x.lineWidth = 5; x.beginPath();
  for (const y of [0.4, 0.6]) { x.moveTo(0, h * y); x.lineTo(l, h * y); }
  x.stroke();
  x.strokeStyle = '#1a0a18'; x.lineWidth = 2.6; x.beginPath();
  const n = 12, p = l / n;
  for (let i = 0; i <= n; i++) for (const [a, b] of [[0, 0.39], [0.61, 1]]) { x.moveTo(i * p, a * h); x.lineTo(i * p, b * h); }
  for (let i = 0; i < n; i++) for (const y of [0.09, 0.17, 0.25, 0.33]) for (const k of [0, 1]) { const Y = (k ? 1 - y : y) * h; x.moveTo(i * p, Y); x.quadraticCurveTo((i + 0.5) * p, Y + (k ? 9 : -9), (i + 1) * p, Y); }
  x.stroke();
}
