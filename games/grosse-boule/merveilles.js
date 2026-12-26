// Les grandes surprises des niveaux : ce qui se dresse au centre des spirales, les tunnels, et le monde sous-marin.
import { THREE } from '@kit/three.js';
import { fab, boite, cyl, cone, boule, caillou, bosseler } from './objets.js';
import { PEINT, METAL, VERRE, CREPI, BOIS, TERRE, MOUILLE, NEIGE, PLUME } from './modeles.js';
import { BRUIT } from './lumiere.js';
import { matFin, matSol, temps } from './matieres.js';
import { animer } from './vivant.js';
import { creerBete, faunePrete } from './faune.js';

const PI = Math.PI, O = [0, 0, 0];
const rond = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * PI * 2, i));
const tour = (pts, n = 26) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);

// ---------- Centres de spirale ---------- H = hauteur du départ de la spirale au-dessus du sol (y = 0) ; rayon libre : 9,5
export const CENTRES = {
  // arbre géant, avec une cabane
  arbre: (H, c) => fab([
    [bosseler(tour([[7.6, -4], [5.6, 1], [4.2, 5], [3.4, H * 0.4], [3, H * 0.8], [3.4, H + 4], [1.5, H + 12]], 30), 0.07), (x, y) => (Math.sin(Math.atan2(y * 0.02, x) * 9 + x * 3) > 0.2 ? c.tronc : '#5a3f2a'), O, O, 1, BOIS],
    ...rond(7, (a) => [bosseler(cone(1.7, 9, 9), 0.12), c.tronc, [Math.cos(a) * 5.6, 0.3, Math.sin(a) * 5.6], [Math.sin(a) * 1.1, 0, -Math.cos(a) * -1.1], 1, BOIS]),
    ...rond(9, (a, i) => [bosseler(new THREE.IcosahedronGeometry(6.4, 2), 0.22), i % 2 ? c.deco1 : c.deco2, [Math.cos(a) * 9.5, H + 14 + (i % 3) * 2.4, Math.sin(a) * 9.5], O, [1, 0.8, 1], PLUME]),
    [bosseler(new THREE.IcosahedronGeometry(9, 3), 0.2), c.deco2, [0, H + 21, 0], O, [1.2, 0.8, 1.2], PLUME],
    ...Array.from({ length: 12 }, (_, i) => [bosseler(new THREE.IcosahedronGeometry(1.5 + (i % 3) * 0.35, 1), 0.22), i % 2 ? c.deco1 : c.deco2, [Math.cos(i * 2.4) * 4.6, 6 + i * (H - 8) / 12, Math.sin(i * 2.4) * 4.6], O, [1, 0.75, 1], PLUME]),
    ...Array.from({ length: 12 }, (_, i) => [boule(0.5, 10), c.danger, [Math.cos(i * 2.4 + 0.3) * 6, 5.4 + i * (H - 8) / 12, Math.sin(i * 2.4 + 0.3) * 6], O, 1, PEINT]),
    [boite(3.4, 2.6, 3.4), '#b98a55', [4.6, H * 0.5, 0], O, 1, BOIS], [cone(3.2, 2.2, 4), c.danger, [4.6, H * 0.5 + 2.4, 0], [0, PI / 4, 0], 1, PEINT], [boite(0.2, 1.2, 1), '#ffe9a8', [6.32, H * 0.5, 0], O, 1, VERRE],
  ]),
  // immeuble en construction, une grue sur le toit
  immeuble: (H, c) => {
    const n = Math.floor((H - 1) / 4.2), L = [];
    for (let i = 0; i <= n; i++) {
      const y = 0.4 + i * 4.2;
      L.push([boite(12.4, 0.45, 12.4), '#a9a59c', [0, y, 0], O, 1, CREPI]);
      if (i === n) break;
      for (const x of [-5.4, 0, 5.4]) for (const z of [-5.4, 0, 5.4]) L.push([boite(0.8, 3.8, 0.8), '#96928a', [x, y + 2.1, z], O, 1, CREPI]);
      if (i < n - 2) for (const [x, z, r] of [[0, 5.9, 0], [0, -5.9, 0], [5.9, 0, 1], [-5.9, 0, 1]]) for (const k of [-3, 3]) {
        const m = (i + (k > 0) + r) % 3 === 0;
        L.push([boite(r ? 0.25 : 5, 3.7, r ? 5 : 0.25), m ? '#3c6480' : i % 2 ? c.deco1 : '#c9a27c', [r ? x : k, y + 2.1, r ? k : z], O, 1, m ? VERRE : CREPI]);
      } else for (const k of [-1, 1]) L.push([boite(12.4, 0.12, 0.1), c.piece, [0, y + 1.3, k * 6.1], O, 1, PEINT], [boite(0.1, 0.12, 12.4), c.piece, [k * 6.1, y + 1.3, 0], O, 1, PEINT]);
    }
    const t = 0.4 + n * 4.2;
    for (const x of [-0.7, 0.7]) for (const z of [-0.7, 0.7]) L.push([boite(0.22, 14, 0.22), c.piece, [x, t + 7, z], O, 1, PEINT]);
    for (let i = 0; i < 9; i++) L.push([boite(1.6, 0.14, 0.14), c.piece, [0, t + 1 + i * 1.5, i % 2 ? 0.7 : -0.7], [0, 0, i % 2 ? 0.7 : -0.7], 1, PEINT], [boite(0.14, 0.14, 1.6), c.piece, [i % 2 ? 0.7 : -0.7, t + 1 + i * 1.5, 0], [i % 2 ? 0.7 : -0.7, 0, 0], 1, PEINT]);
    for (const z of [-0.5, 0.5]) L.push([boite(27, 0.2, 0.2), c.piece, [7, t + 14.2, z], O, 1, PEINT]);
    L.push([boite(27, 0.2, 0.2), c.piece, [7, t + 15.4, 0], O, 1, PEINT], [boite(3, 2, 1.8), '#7d7a74', [-5, t + 13.6, 0], O, 1, CREPI], [boite(1.8, 2, 1.8), '#f4f2ec', [1.6, t + 13.2, 1.4], O, 1, PEINT]);
    for (let i = 0; i < 20; i++) L.push([boite(0.12, 1.6, 0.12), c.piece, [-5.5 + i * 1.32, t + 14.8, i % 2 ? 0.25 : -0.25], [0, 0, i % 2 ? 0.7 : -0.7], 1, PEINT]);
    return fab(L);
  },
};

// ---------- Planche à renverser ---------- charnière à l'origine, couchée vers -z ; `angle` la dresse
export function planche(L, l, c) {
  const P = [], n = 5, e = (l * 2) / n;
  for (let i = 0; i < n; i++) P.push([boite(e - 0.05, 0.24, L - (i % 2) * 0.12), i % 2 ? '#c08a52' : '#ad7842', [-l + e * (i + 0.5), -0.12, -L / 2], O, 1, BOIS]);
  for (const z of [0.7, L / 2, L - 0.7]) P.push([boite(l * 2, 0.16, 0.5), '#8a5a30', [0, -0.3, -z], O, 1, BOIS]);
  for (const k of [-1, 1]) P.push([boite(0.16, 0.22, L), c.bar1, [k * (l - 0.08), 0.06, -L / 2], O, 1, PEINT]);
  // flèches blanches : vers le haut quand elle est dressée, vers l'avant une fois couchée
  for (const z of [3.4, 5.4, 7.4]) for (const k of [-1, 1]) P.push([boite(1.3, 0.03, 0.4), '#ffffff', [k * 0.42, 0.01, -z], [0, k * -0.75, 0], 1, PEINT]);
  // le point à viser
  for (const [r, h, x] of [[1.15, 0.03, c.danger], [0.78, 0.05, '#ffffff'], [0.4, 0.07, c.danger]]) P.push([cyl(r, r, 0.03, 26), x, [0, h, -1.35], O, 1, PEINT]);
  P.push([cyl(0.16, 0.16, l * 2 + 0.3, 10), '#4a4d55', [0, -0.12, 0], [0, 0, PI / 2], 1, METAL]);
  return fab(P);
}
// Cible peinte au sol
export const cible = (r, c) => fab([[1, c.danger], [0.76, '#ffffff'], [0.52, c.danger], [0.27, c.piece]].map(([k, x], i) => [cyl(r * k, r * k, 0.02, 32), x, [0, 0.025 + i * 0.018, 0], O, 1, PEINT]));

// ---------- Tunnels ----------
// Un anneau qui suit la route : rayon(f, a) et hauteur du centre 1,6 m ; f = 0 à 1 le long du tunnel, a = angle
const MIX = new THREE.Color(), MIX2 = new THREE.Color();
function gaine(piste, t, pas, na, forme, couleur, mt, plat) {
  const n = Math.round((t.s1 - t.s0) / pas), v = new THREE.Vector3(), P = [], C = [], M = [], col = new THREE.Color(), G = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= na; j++) {
    const s = t.s0 + ((t.s1 - t.s0) * i) / n, a = (j / na) * PI * 2, [x, y] = forme(i / n, a, s);
    G.push(piste.pos(s, x, y, v).toArray());
  }
  const idx = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < na; j++) {
    const k = i * (na + 1) + j;
    idx.push([k, k + 1, k + na + 1, i, j], [k + 1, k + na + 2, k + na + 1, i, j]);
  }
  const g = new THREE.BufferGeometry();
  for (const [a, b, d, i, j] of idx) { col.set(couleur(i / n, (j / na) * PI * 2, t.s0 + ((t.s1 - t.s0) * i) / n)); for (const q of [a, b, d]) { P.push(...G[q]); C.push(col.r, col.g, col.b); M.push(...mt); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)).setAttribute('color', new THREE.Float32BufferAttribute(C, 3)).setAttribute('mt', new THREE.Float32BufferAttribute(M, 3));
  if (plat) { g.computeVertexNormals(); return g; }
  // normales lisses : du centre vers le point
  const N = [], c = new THREE.Vector3(), w = new THREE.Vector3();
  for (const [a, b, d, i] of idx) for (const q of [a, b, d]) { const ii = Math.floor(q / (na + 1)); piste.pos(t.s0 + ((t.s1 - t.s0) * ii) / n, 0, 1.6, c); w.fromArray(G[q]).sub(c).normalize(); N.push(w.x, w.y, w.z); }
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  return g;
}

export function creerTunnel({ genre, piste, t, c, ySol }) {
  const g = new THREE.Group(), R = piste.largeur((t.s0 + t.s1) / 2) / 2 + 1.7;
  const pose = (geo, mat, ombre = true) => { const o = new THREE.Mesh(geo, mat); o.castShadow = ombre; o.receiveShadow = true; g.add(o); return o; };
  const cercle = (r) => (f, a) => [Math.cos(a) * r, 1.6 + Math.sin(a) * r];
  if (genre === 'verre' || genre === 'bille') {
    // tube transparent : à peine visible de face, brillant sur les bords
    const verre = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 n, v; void main(){ vec4 m = viewMatrix * modelMatrix * vec4(position, 1.); n = normalMatrix * normal; v = -m.xyz; gl_Position = projectionMatrix * m; }',
      fragmentShader: 'varying vec3 n, v; void main(){ float f = 1. - abs(dot(normalize(n), normalize(v))); float r = smoothstep(.93, 1., abs(normalize(n).y * .7 + normalize(n).x * .7)); gl_FragColor = vec4(vec3(.8, .96, 1.), .05 + .34 * f * f * f + r * .16); }',
    });
    pose(gaine(piste, t, 2, 30, cercle(R), () => '#ffffff', PEINT), verre, false).renderOrder = 3;
    const L = [], v = new THREE.Vector3();
    for (let s = t.s0; s <= t.s1 + 0.1; s += (t.s1 - t.s0) / Math.round((t.s1 - t.s0) / 9)) { const bout = s < t.s0 + 1 || s > t.s1 - 1; L.push([new THREE.TorusGeometry(R + 0.05, bout ? 0.5 : 0.17, 7, 34), bout ? c.bar1 : '#e8eef2', piste.pos(s, 0, 1.6, v).toArray(), [0, -piste.cap(s), 0], 1, PEINT]); }
    pose(fab(L), matFin(0.12));
  } else if (genre === 'glace') {
    const br = (f, a) => Math.sin(a * 5 + f * 31) * 0.5 + Math.sin(a * 9 - f * 53) * 0.3 + Math.sin(a * 3 + f * 90) * 0.35;
    const dedans = (f, a) => { const r = R + 0.5 + br(f, a) * 0.55 + Math.sin(f * PI) * 1.6; return [Math.cos(a) * r, 1.6 + Math.sin(a) * r]; };
    pose(gaine(piste, t, 2.2, 22, dedans, (f, a) => {
      // bleu profond en bas, clair en haut, avec de longues veines et un petit écart d'une facette à l'autre
      const h = Math.sin(a * 91.7 + f * 417.3) * 43758.5, k = 0.36 + 0.24 * Math.sin(a) + 0.16 * Math.sin(a * 2 + f * 22) + 0.16 * (h - Math.floor(h) - 0.5);
      return MIX.set('#2f8fcb').lerp(MIX2.set('#c9f0fc'), Math.min(1, Math.max(0, k)));
    }, MOUILLE, true), matFin(0.3));
    const dehors = (f, a, s) => { const r = R + 2.2 + Math.sin(f * PI) ** 0.6 * (7 + 3 * br(f * 0.6, a)), h = Math.sin(a); return [Math.cos(a) * r * (h < 0 ? 1.12 : 1), 1.6 + (h < 0 ? h * (piste.y(s) - ySol + 3) : h * (r + 5 * Math.sin(f * PI) + 1.5 * br(f, a * 2)))]; };
    pose(gaine(piste, t, 5, 18, dehors, (f, a) => (Math.sin(a) > 0.55 ? '#ffffff' : Math.sin(a * 5 + f * 20) > 0 ? c.deco1 : c.bloc), MOUILLE, true), matFin(0));
    // façades : de la bouche au bord de l'iceberg
    for (const [f, s] of [[0, t.s0], [1, t.s1]]) pose(gaine(piste, { s0: 0, s1: 1 }, 0.5, 22, (k, a) => { const A = dedans(f, a, s), B = dehors(f, a, s); return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k]; }, (k, a) => (Math.sin(a * 5) > 0 ? '#ffffff' : '#bfe4f4'), MOUILLE, true).translate(0, 0, 0), matFin(0)).userData.bout = s;
    const L = [], v = new THREE.Vector3();
    for (let i = 0; i < 70; i++) { const f = 0.04 + 0.92 * ((i * 0.618) % 1), s = t.s0 + (t.s1 - t.s0) * f, a = PI * (0.12 + 0.76 * ((i * 0.377) % 1)), [x, y] = dedans(f, a), l = 0.8 + 1.8 * ((i * 0.71) % 1); L.push([cone(0.16 + l * 0.09, l, 6), '#e9fbff', piste.pos(s, x * 0.98, y - l * 0.42, v).toArray(), [PI, 0, 0], 1, MOUILLE]); }
    for (let i = 0; i < 26; i++) { const f = 0.05 + 0.9 * ((i * 0.618) % 1), s = t.s0 + (t.s1 - t.s0) * f, k = i % 2 ? 1 : -1; for (const d of [-0.5, 0, 0.5]) L.push([caillou(0.5, 0), ['#8ff6ff', '#c79bff', '#ff9ddf'][i % 3], piste.pos(s + d, k * (R + 0.1), 0.5 + Math.abs(d), v).toArray(), [d, i, k * (0.5 + d)], [0.5, 2 - Math.abs(d) * 2, 0.5], VERRE]); }
    pose(fab(L), matFin(0.55), false);
  } else {
    // gros tuyau vert
    pose(gaine(piste, t, 2, 34, cercle(R), (f, a, s) => (Math.floor(s / 3) % 2 ? '#1f8a35' : '#2fb344'), [0.35, 0, 0.03]), matFin(0.32));
    pose(gaine(piste, t, 2, 34, cercle(R + 0.45), (f, a) => (Math.sin(a) > 0.55 && Math.sin(a) < 0.8 && Math.cos(a) < 0 ? '#a6f08a' : c.bloc2), PEINT), matFin(0));
    for (const [d0, d1] of [[t.s0 - 0.4, t.s0 + 2.8], [t.s1 - 2.8, t.s1 + 0.4]]) {
      pose(gaine(piste, { s0: d0, s1: d1 }, 1, 34, cercle(R + 1.25), (f, a) => (Math.sin(a) > 0.55 && Math.sin(a) < 0.8 && Math.cos(a) < 0 ? '#a6f08a' : c.bloc2), PEINT), matFin(0));
      for (const s of [d0, d1]) pose(gaine(piste, { s0: 0, s1: 1 }, 1, 34, (k, a) => [Math.cos(a) * (R + 1.25 * k), 1.6 + Math.sin(a) * (R + 1.25 * k)], () => c.bloc2, PEINT, true), matFin(0)).userData.bout = s;
    }
  }
  // les anneaux plats ont été construits au départ de la route : on les amène à leur place
  const p0 = new THREE.Vector3(), p1 = new THREE.Vector3();
  g.children.forEach((o) => {
    if (o.userData.bout == null) return;
    const s = o.userData.bout, A = o.geometry.attributes.position;
    aplatir(A, piste, s, p0, p1);
    o.geometry.computeVertexNormals();
  });
  return g;
}
// Ramène un anneau construit entre s = 0 et s = 1 dans le plan vertical de la distance s
function aplatir(A, piste, s, p, w) {
  const c0 = piste.cap(0), c1 = piste.cap(s);
  piste.pos(0, 0, 0, p);
  piste.pos(s, 0, 0, w);
  for (let i = 0; i < A.count; i++) {
    const dx = A.getX(i) - p.x, dz = A.getZ(i) - p.z, u = dx * Math.cos(c0) + dz * Math.sin(c0);
    A.setXYZ(i, w.x + Math.cos(c1) * u, A.getY(i) - p.y + w.y, w.z + Math.sin(c1) * u);
  }
}

// ---------- Sous la mer ---------- visible seulement près du tube
export function creerFond({ piste, t, c, ySol, rng, ciel }) {
  const g = new THREE.Group(), v = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  let bas = Infinity, x = 0, z = 0, k = 0;
  for (let s = t.s0; s < t.s1; s += 4) { piste.pos(s, 0, 0, v); bas = Math.min(bas, v.y); x += v.x; z += v.z; k++; }
  x /= k; z /= k;
  const yF = bas - 7.5, relief = (a, b) => Math.sin(a * 0.07) * Math.cos(b * 0.06) * 1.6 + Math.sin(a * 0.19 + b * 0.13) * 0.6;
  const geo = new THREE.PlaneGeometry(420, 420, 60, 60).rotateX(-PI / 2), A = geo.attributes.position;
  for (let i = 0; i < A.count; i++) A.setY(i, relief(A.getX(i) + x, A.getZ(i) + z));
  geo.computeVertexNormals();
  const sol = new THREE.Mesh(geo, matSol('#c9b27e', 'terre', ciel));
  sol.position.set(x, yF, z);
  sol.receiveShadow = true;
  g.add(sol);
  // la surface vue d'en dessous, qui ondule
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(PI / 2), new THREE.ShaderMaterial({
    side: THREE.FrontSide, uniforms: { tps: temps },
    vertexShader: 'varying vec3 p; void main(){ vec4 w = modelMatrix * vec4(position, 1.); p = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float tps; varying vec3 p; ${BRUIT} void main(){ vec2 q = p.xz * .16; float a = abs(fb(q + tps * .11) - fb(q * 1.1 + vec2(4., -tps * .13))), l = smoothstep(.1, 0., a), d = length(p - cameraPosition);
      gl_FragColor = vec4(mix(mix(vec3(.16, .62, .74), vec3(.85, 1., 1.), l * .75), vec3(.075, .40, .53), smoothstep(12., 85., d)), 1.);\n#include <colorspace_fragment>\n }`,
  }));
  surf.position.set(x, ySol - 0.06, z);
  g.add(surf);
  const semer = (geom, mat, n, taille, ecart, hauteur) => {
    const im = new THREE.InstancedMesh(geom, mat, n);
    let i = 0;
    for (let essai = 0; essai < n * 8 && i < n; essai++) {
      const s = rng.range(t.s0, t.s1);
      piste.pos(s, rng.sign() * rng.range(ecart[0], ecart[1]), 0, v);
      let ok = true;
      for (let s2 = t.s0; s2 < t.s1 && ok; s2 += 4) { const j = Math.round(s2 * 2); ok = Math.hypot(piste.X[j] - v.x, piste.Z[j] - v.z) > ecart[0] - 0.5; }
      if (!ok) continue;
      v.y = hauteur ? piste.y(s) + rng.range(hauteur[0], hauteur[1]) : yF + relief(v.x, v.z) - 0.15;
      if (hauteur && v.y > ySol - 2.2) continue;
      im.setColorAt(i, new THREE.Color().setScalar(rng.range(0.85, 1.15)));
      im.setMatrixAt(i++, m.compose(v, q.setFromAxisAngle(UP, rng.range(0, 6.28)), e.setScalar(rng.range(taille[0], taille[1]))));
    }
    im.count = i;
    im.frustumCulled = false;
    g.add(im);
  };
  const vie = (geom, nom, l = 0) => { geom.computeBoundingBox(); return animer(matFin(l), nom, geom.boundingBox.max.y); };
  const corail = (a, b) => fab([[caillou(0.6, 1), '#8d7f6e', [0, 0.1, 0], O, [1.4, 0.5, 1.2], TERRE], ...rond(7, (an, i) => [cyl(0.09, 0.22, 1.6 + (i % 3) * 0.6, 7), i % 2 ? a : b, [Math.cos(an) * 0.4, 0.9, Math.sin(an) * 0.4], [Math.sin(an) * 0.5, 0, -Math.cos(an) * 0.5], 1, PLUME]), ...rond(7, (an, i) => [boule(0.2, 7), a, [Math.cos(an) * (0.85 + (i % 3) * 0.14), 1.65 + (i % 3) * 0.26, Math.sin(an) * (0.85 + (i % 3) * 0.14)], O, 1, PLUME])]);
  const boules = (a) => fab([[bosseler(boule(1, 14), 0.12), a, [0, 0.3, 0], O, [1, 0.75, 1], PLUME], [bosseler(boule(0.6, 12), 0.12), a, [1, 0.2, 0.3], O, 1, PLUME]]);
  const algue = fab(rond(5, (an, i) => [new THREE.CylinderGeometry(0.03, 0.16, 5 + (i % 3) * 1.4, 4, 8), i % 2 ? '#3f8f4a' : '#6fae3e', [Math.cos(an) * 0.45, 2.5 + (i % 3) * 0.7, Math.sin(an) * 0.45], [0, an, 0], [1, 1, 0.35], PLUME]));
  const poisson = (a, b) => fab([[boule(0.34, 12), (px, py, pz) => (Math.sin(pz * 9) > 0.35 ? b : a), O, O, [0.42, 0.95, 1.5], MOUILLE], [cone(0.34, 0.5, 4), a, [0, 0, -0.62], [PI / 2, 0, 0], [0.18, 1, 1], MOUILLE], [cone(0.2, 0.4, 4), b, [0, 0.34, -0.05], [-0.5, 0, 0], [0.2, 1, 1], MOUILLE], ...[-1, 1].map((s) => [boule(0.06, 6), '#12141a', [s * 0.12, 0.08, 0.34], O, 1, MOUILLE])]);
  semer(corail('#ff6f91', '#ff9d6b'), matFin(0.12), 40, [1.2, 2.8], [6.5, 38]);
  semer(corail('#b06bff', '#ff7fd0'), matFin(0.12), 32, [1.2, 2.8], [6.5, 38]);
  semer(boules('#ffb347'), matFin(0.1), 36, [0.8, 2.2], [6.5, 40]);
  semer(algue, vie(algue, 'vent'), 90, [0.9, 1.7], [7, 42]);
  for (const [a, b] of [['#ffb01f', '#ffffff'], ['#2f7bff', '#ffe04a'], ['#ff5a5a', '#ffffff']]) { const f = poisson(a, b); semer(f, vie(f, 'poisson', 0.12), 50, [1, 2.4], [10, 24], [-3.5, 8]); }
  const bulle = fab([[boule(0.12, 7), '#e8fbff', O, O, 1, VERRE]]);
  semer(bulle, vie(bulle, 'monte', 0.4), 120, [0.6, 1.8], [6.5, 20], [-6, 0]);
  // grands nageurs
  const betes = [];
  if (faunePrete('plage')) for (const [cle, taille, R, w, h, f] of [['baleine', 15, 24, 0.12, 2, 0.45], ['tortue', 3.4, 11.5, -0.3, 1.5, 0.35], ['tortue', 3, 13, 0.27, 3, 0.62], ['tortue', 3.8, 14, -0.24, 0.5, 0.75]]) {
    const b = creerBete(cle, taille);
    b.jouer('');
    piste.pos(t.s0 + (t.s1 - t.s0) * f, 0, 0, v);
    const cap = piste.cap(t.s0 + (t.s1 - t.s0) * f), d = R + (cle === 'baleine' ? 9 : 7), k2 = cle === 'baleine' ? -1 : w < 0 ? 1 : -1;
    g.add(b.racine);
    betes.push({ b, w, R: cle === 'baleine' ? R * 0.55 : 4.5, h, x: v.x + Math.cos(cap) * k2 * d * 0.8, y: Math.min(v.y + h, ySol - taille * 0.3), z: v.z + Math.sin(cap) * k2 * d * 0.8 });
  }
  let avant = 0;
  return {
    groupe: g,
    dessine(tp, joueur) {
      const dt = Math.min(0.1, Math.max(0, tp - avant));
      avant = tp;
      g.visible = joueur > t.s0 - 60 && joueur < t.s1 + 30;
      if (!g.visible) return;
      for (const o of betes) {
        const a = tp * o.w;
        o.b.racine.position.set(o.x + Math.sin(a) * o.R, o.y + Math.sin(tp * 0.6 + o.x) * 0.5, o.z + Math.cos(a) * o.R);
        o.b.racine.rotation.y = a + (o.w > 0 ? PI / 2 : -PI / 2);
        o.b.mixer.update(dt);
      }
    },
  };
}
