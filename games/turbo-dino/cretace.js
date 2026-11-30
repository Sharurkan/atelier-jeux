// Faune et flore marines du Crétacé, pour remplir la mer autour du tuyau de verre :
// ammonites, bélemnites en bancs, Xiphactinus, requins Cretoxyrhina, plésiosaures, tortues Archelon,
// et sur le fond des crinoïdes (lys de mer), des éponges et des coquillages (ammonites fossiles, inocérames).
// Tout est dessiné en code (low poly, couleurs par sommet) : 1 InstancedMesh par espèce (9 draw calls),
// nage et ondulation dans le shader, trajets calculés sans allocation. Les nageurs ne sont mis à jour
// que quand la caméra est près de la mer.
import { THREE } from '@kit/three.js';
import { SPIRAL } from './mosaspiral.js';

export const CRETACE = {
  ammonite: 55, belemniteSchools: 10, belemnitePer: 9, xipha: 8, shark: 4, plesio: 5, archelon: 6,
  ichthyo: 8, enchodusSchools: 12, enchodusPer: 14,
  crinoid: 170, sponge: 100, shells: 100, urchin: 90, starfish: 70,
};

const C = new THREE.Color();
const SWIM_GLOW = '#1c2a2e'; // (un peu de lumière propre : la face à l'ombre ne devient pas noire)

// ---------- petit atelier de géométrie (triangles non indexés, couleur et « souplesse » par sommet) ----------
/** Géométrie en tranches le long d'un trajet : at(t) -> {x,y,z,r,sx,sy} ; color(t, a) -> couleur. */
function loft(n, radial, at, color, side = [1, 0, 0]) {
  const rings = [];
  const S = new THREE.Vector3(...side), T = new THREE.Vector3(), U = new THREE.Vector3(), Sx = new THREE.Vector3();
  for (let k = 0; k <= n; k++) {
    const t = k / n, p = at(t), q = at(Math.min(1, t + 1e-3)), o = at(Math.max(0, t - 1e-3));
    T.set(q.x - o.x, q.y - o.y, q.z - o.z).normalize();
    U.crossVectors(T, S).normalize();
    Sx.crossVectors(U, T).normalize();
    const ring = [];
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * Math.PI * 2, ca = Math.cos(a) * p.r * (p.sx ?? 1), sa = Math.sin(a) * p.r * (p.sy ?? 1);
      ring.push([p.x + Sx.x * ca + U.x * sa, p.y + Sx.y * ca + U.y * sa, p.z + Sx.z * ca + U.z * sa, color(t, a)]);
    }
    rings.push(ring);
  }
  const pos = [], col = [];
  const push = (v) => { pos.push(v[0], v[1], v[2]); C.set(v[3]); col.push(C.r, C.g, C.b); };
  for (let k = 0; k < n; k++) {
    for (let j = 0; j < radial; j++) {
      const a = rings[k][j], b = rings[k][(j + 1) % radial], c = rings[k + 1][(j + 1) % radial], d = rings[k + 1][j];
      push(a); push(c); push(b);
      push(a); push(d); push(c);
    }
  }
  return geoFrom(pos, col);
}
function geoFrom(pos, col) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
/** Géométrie three.js -> triangles colorés (une couleur). */
function solid(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  C.set(color);
  for (let i = 0; i < n; i++) { c[i * 3] = C.r; c[i * 3 + 1] = C.g; c[i * 3 + 2] = C.b; }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', g.attributes.position.clone());
  out.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return out;
}
/** Nageoire plate (triangles des deux faces) : liste de points [x,y,z]. */
function fin(pts, color) {
  const pos = [], col = [];
  C.set(color);
  for (let k = 1; k < pts.length - 1; k++) {
    for (const v of [pts[0], pts[k], pts[k + 1], pts[0], pts[k + 1], pts[k]]) { pos.push(...v); col.push(C.r, C.g, C.b); }
  }
  return geoFrom(pos, col);
}
/** Fusionne, calcule les normales (facettes) et la souplesse aB(x, y, z) -> [ondulation, battement]. */
function merge(list, bend = null) {
  let n = 0;
  for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), ab = new Float32Array(n * 2);
  let o = 0;
  for (const g of list) {
    pos.set(g.attributes.position.array, o * 3);
    col.set(g.attributes.color.array, o * 3);
    o += g.attributes.position.count;
    g.dispose();
  }
  if (bend) for (let i = 0; i < n; i++) {
    const r = bend(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    ab[i * 2] = r[0];
    ab[i * 2 + 1] = r[1];
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aB', new THREE.BufferAttribute(ab, 2));
  g.computeVertexNormals();
  return g;
}
/** Une pièce orientée de l'axe +y vers dir, la base en p. */
const QY = new THREE.Quaternion(), VY = new THREE.Vector3(0, 1, 0), VD = new THREE.Vector3();
function along(geo, p, dir) {
  QY.setFromUnitVectors(VY, VD.set(...dir).normalize());
  return geo.applyQuaternion(QY).translate(p[0], p[1], p[2]);
}
const lerp = (a, b, t) => a + (b - a) * t;
/** Profil par morceaux : [[t, v], ...] -> v(t). */
const profile = (pts) => (t) => {
  for (let k = 1; k < pts.length; k++) if (t <= pts[k][0]) return lerp(pts[k - 1][1], pts[k][1], (t - pts[k - 1][0]) / (pts[k][0] - pts[k - 1][0]));
  return pts[pts.length - 1][1];
};
/** Dos foncé, ventre clair (contre-ombrage des poissons). */
const counter = (top, belly) => (t, a) => (Math.sin(a) > -0.15 ? top : belly);

// ---------- les espèces (+z = tête, +y = dos, en mètres) ----------
function ammoniteShell(R, ribs = true, n = 90, radial = 7) {
  // spirale logarithmique dans le plan y-z, enroulée autour de l'axe x ; les tours se touchent
  const b = 0.18, th0 = -5 * Math.PI;
  const rOf = (th) => R * Math.exp(b * th);
  return loft(n, radial, (t) => {
    const th = lerp(th0, 0, t), r = rOf(th);
    return { x: 0, y: r * Math.sin(th), z: r * Math.cos(th), r: r * 0.5, sx: 0.62, sy: 1 };
  }, (t) => (ribs && Math.floor(t * n * 0.66) % 2 ? '#c9a26b' : t > 0.97 ? '#8a5a33' : '#efe0bd'));
}
function makeAmmonite() {
  const R = 0.5;
  const shell = ammoniteShell(R);
  // ouverture : en th = 0 (point (0,0,R)), tangente (0, R, bR) ; bras qui sortent de là
  const A = [0, 0, R], tdir = [0, 1, 0.18];
  const parts = [shell];
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2;
    const d = [Math.cos(a) * 0.2, 1, 0.18 + Math.sin(a) * 0.2];
    parts.push(solid(along(new THREE.ConeGeometry(0.06, 0.38, 4).translate(0, 0.19, 0), [A[0] + Math.cos(a) * 0.08, A[1], A[2] + Math.sin(a) * 0.08], d), '#d98c6a'));
  }
  for (const s of [1, -1]) parts.push(solid(new THREE.SphereGeometry(0.06, 6, 4).translate(s * 0.15, 0.04, R + 0.02), '#1a1410'));
  // on tourne tout pour que les bras traînent derrière (les ammonites nagent coquille devant)
  const ang = Math.atan2(tdir[1], tdir[2]) + Math.PI;
  for (const g of parts) g.rotateX(ang);
  const zA = new THREE.Vector3(...A).applyAxisAngle(new THREE.Vector3(1, 0, 0), ang).z;
  return merge(parts, (x, y, z) => [z < zA - 0.03 ? (zA - z) * 0.3 : 0, 0]);
}
function makeBelemnite() {
  const r = profile([[0, 0], [0.12, 0.05], [0.4, 0.13], [0.7, 0.16], [0.9, 0.13], [1, 0.1]]);
  const parts = [loft(16, 7, (t) => ({ x: 0, y: 0, z: lerp(-0.85, 0.55, t), r: r(t), sx: 0.9, sy: 1 }), counter('#8a5a4a', '#ead0bc'))];
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    parts.push(solid(along(new THREE.ConeGeometry(0.03, 0.5, 3).translate(0, 0.25, 0), [Math.cos(a) * 0.06, Math.sin(a) * 0.06, 0.53], [Math.cos(a) * 0.25, Math.sin(a) * 0.25, 1]), '#a8604c'));
  }
  for (const s of [1, -1]) {
    parts.push(fin([[0, 0, -0.1], [s * 0.32, 0, -0.38], [0, 0, -0.62]], '#b8604c'));
    parts.push(solid(new THREE.SphereGeometry(0.05, 6, 4).translate(s * 0.12, 0.04, 0.44), '#1a1410'));
  }
  return merge(parts, (x, y, z) => [z > 0.5 ? (z - 0.5) * 0.25 : 0, Math.abs(x) > 0.12 && z < -0.05 ? (Math.abs(x) - 0.12) * 0.5 : 0]);
}
function makeXiphactinus() {
  // grand poisson prédateur (5 m) : corps haut et aplati, mâchoire en « bouledogue » tournée vers le haut
  const L = 5, r = profile([[0, 0.07], [0.12, 0.12], [0.45, 0.5], [0.72, 0.56], [0.9, 0.44], [0.98, 0.26], [1, 0.12]]);
  const zOf = (t) => lerp(-L / 2, L / 2, t);
  const parts = [loft(20, 8, (t) => ({ x: 0, y: t > 0.85 ? (t - 0.85) * 0.9 : 0, z: zOf(t), r: r(t), sx: 0.55, sy: 1.25 }), counter('#2f4f66', '#dfe8ea'))];
  const zt = -L / 2;
  parts.push(fin([[0, 0, zt + 0.15], [0, 1.15, zt - 0.75], [0, 0.25, zt - 0.35], [0, -1.15, zt - 0.75]], '#2f4f66')); // queue en fourche
  parts.push(fin([[0, 0.6, -0.4], [0, 1.25, -1.0], [0, 0.35, -1.25]], '#2f4f66')); // dorsale
  parts.push(fin([[0, -0.55, -0.3], [0, -0.95, -0.9], [0, -0.3, -1.1]], '#5a7a8c')); // anale
  for (const s of [1, -1]) {
    parts.push(fin([[s * 0.25, -0.35, 1.2], [s * 1.25, -0.8, 0.2], [s * 0.25, -0.45, 0.55]], '#5a7a8c')); // pectorales longues
    parts.push(solid(new THREE.SphereGeometry(0.11, 6, 4).translate(s * 0.22, 0.3, 2.15), '#101820'));
  }
  parts.push(solid(new THREE.BoxGeometry(0.34, 0.05, 0.7).rotateX(0.5).translate(0, -0.05, 2.25), '#3a1418')); // gueule
  return merge(parts, (x, y, z) => { const u = Math.max(0, (0.6 - (z + L / 2) / L)); return [u * u * 0.9, 0]; });
}
function makeShark() {
  // requin Cretoxyrhina (6 m) : museau conique, grande nageoire dorsale, queue en croissant
  const L = 6, r = profile([[0, 0.06], [0.1, 0.12], [0.5, 0.62], [0.72, 0.64], [0.9, 0.42], [1, 0.03]]);
  const parts = [loft(20, 8, (t) => ({ x: 0, y: t > 0.85 ? -(t - 0.85) * 0.6 : 0, z: lerp(-L / 2, L / 2, t), r: r(t), sx: 0.85, sy: 0.95 }), counter('#56656f', '#e6ece9'))];
  const zt = -L / 2;
  parts.push(fin([[0, 0, zt + 0.25], [0, 1.6, zt - 0.7], [0, 0.2, zt - 0.1], [0, -0.9, zt - 0.45]], '#56656f'));
  parts.push(fin([[0, 0.55, 0.6], [0, 1.6, -0.2], [0, 0.5, -0.5]], '#56656f'));
  for (const s of [1, -1]) {
    parts.push(fin([[s * 0.45, -0.3, 1.1], [s * 1.6, -0.9, 0.0], [s * 0.45, -0.35, 0.3]], '#56656f'));
    parts.push(solid(new THREE.SphereGeometry(0.08, 6, 4).translate(s * 0.3, 0.12, 2.25), '#0c1014'));
    for (let k = 0; k < 4; k++) parts.push(solid(new THREE.BoxGeometry(0.02, 0.3, 0.04).translate(s * 0.52, 0, 1.45 - k * 0.14), '#2f3a42')); // ouïes
  }
  return merge(parts, (x, y, z) => { const u = Math.max(0, 0.62 - (z + L / 2) / L); return [u * u * 0.8, 0]; });
}
function makePlesio() {
  // élasmosaure : petit corps en goutte, très long cou, petite tête, quatre grandes palettes
  const parts = [];
  const body = profile([[0, 0.05], [0.18, 0.45], [0.5, 1.05], [0.8, 1.0], [1, 0.42]]);
  parts.push(loft(18, 9, (t) => ({ x: 0, y: 0, z: lerp(-2.8, 1.9, t), r: body(t), sx: 1.15, sy: 0.8 }), counter('#55665a', '#d6cdb6')));
  // cou : courbe douce en S, du corps à la tête
  const neck = (t) => ({ x: 0, y: Math.sin(t * Math.PI) * 0.5 + t * 0.6, z: lerp(1.6, 7.2, t), r: lerp(0.42, 0.17, t), sx: 1, sy: 1 });
  parts.push(loft(22, 7, neck, counter('#55665a', '#d6cdb6')));
  const hp = neck(1);
  parts.push(loft(8, 7, (t) => ({ x: 0, y: hp.y - t * 0.05, z: hp.z + t * 0.75, r: Math.sin(Math.max(0.15, t) * Math.PI * 0.85) * 0.24, sx: 1, sy: 0.75 }), counter('#55665a', '#d6cdb6')));
  for (const s of [1, -1]) {
    parts.push(solid(new THREE.SphereGeometry(0.05, 6, 4).translate(s * 0.15, hp.y + 0.08, hp.z + 0.3), '#101410'));
    // palettes (feuilles plates), avant plus longues
    parts.push(fin([[s * 0.95, -0.1, 0.95], [s * 2.4, -0.25, 0.55], [s * 3.2, -0.3, -0.25], [s * 2.2, -0.2, -0.05], [s * 0.95, -0.15, 0.4]], '#4a5a50'));
    parts.push(fin([[s * 0.95, -0.1, -1.1], [s * 2.2, -0.25, -1.45], [s * 2.8, -0.3, -2.2], [s * 1.9, -0.2, -2.0], [s * 0.95, -0.15, -1.6]], '#4a5a50'));
  }
  return merge(parts, (x, y, z) => {
    const flap = Math.abs(x) > 0.9 ? (Math.abs(x) - 0.9) * 0.32 * (z < -0.5 ? -1 : 1) : 0; // (palettes arrière en opposition)
    const sway = z > 1.6 ? (z - 1.6) * 0.09 : z < -2 ? (-2 - z) * 0.25 : 0;
    return [sway, flap];
  });
}
function makeArchelon() {
  // tortue géante (4,5 m) : carapace de cuir avec des crêtes, bec crochu, immenses palettes avant
  const parts = [];
  const shell = profile([[0, 0.1], [0.2, 0.9], [0.55, 1.15], [0.85, 0.85], [1, 0.25]]);
  parts.push(loft(14, 12, (t) => ({ x: 0, y: 0.1, z: lerp(-1.7, 1.5, t), r: shell(t), sx: 1.1, sy: 0.42 }), (t, a) => (Math.sin(a) > 0 ? (Math.floor((a / Math.PI) * 7) % 2 ? '#3f4436' : '#575c48') : '#cbbf9a')));
  for (const x of [-0.5, 0, 0.5]) { // crêtes qui suivent la carapace
    parts.push(loft(12, 4, (t) => { const tt = lerp(0.08, 0.95, t), r = shell(tt), e = Math.max(0, 1 - (x / (1.1 * r)) ** 2); return { x, y: 0.1 + 0.42 * r * Math.sqrt(e), z: lerp(-1.7, 1.5, tt), r: 0.07 * Math.sqrt(e), sx: 1, sy: 1 }; }, () => '#2f3329'));
  }
  parts.push(loft(8, 7, (t) => ({ x: 0, y: 0.15 - t * 0.12, z: lerp(1.3, 2.35, t), r: lerp(0.32, 0.18, t) * (t > 0.85 ? 0.6 : 1), sx: 1, sy: 0.85 }), counter('#575c48', '#cbbf9a')));
  parts.push(solid(new THREE.ConeGeometry(0.1, 0.3, 4).rotateX(Math.PI * 0.75).translate(0, -0.05, 2.4), '#2a2a22')); // bec
  for (const s of [1, -1]) {
    parts.push(solid(new THREE.SphereGeometry(0.06, 6, 4).translate(s * 0.2, 0.18, 2.05), '#101010'));
    parts.push(fin([[s * 0.9, 0, 0.9], [s * 2.6, -0.05, 0.25], [s * 3.1, -0.1, -0.5], [s * 2.0, -0.05, -0.1], [s * 0.9, 0, 0.3]], '#575c48'));
    parts.push(fin([[s * 0.8, 0, -1.0], [s * 1.6, -0.05, -1.5], [s * 1.5, -0.05, -1.9], [s * 0.7, 0, -1.4]], '#575c48'));
  }
  return merge(parts, (x, y, z) => [0, Math.abs(x) > 1.0 ? (Math.abs(x) - 1.0) * 0.45 * (z < -0.6 ? -0.4 : 1) : 0]);
}
function makeCrinoid() {
  // lys de mer : tige fine à anneaux, calice, dix bras plumeux qui s'ouvrent (hauteur 1)
  const parts = [loft(10, 5, (t) => ({ x: Math.sin(t * 2.2) * 0.03, y: t * 0.78, z: 0, r: 0.022, sx: 1, sy: 1 }), (t) => (Math.floor(t * 30) % 2 ? '#cbb89a' : '#e6d9bf'), [0, 0, 1])];
  const top = [Math.sin(2.2) * 0.03, 0.78, 0];
  parts.push(solid(new THREE.ConeGeometry(0.06, 0.1, 6).rotateX(Math.PI).translate(top[0], top[1] + 0.04, 0), '#ffffff'));
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    parts.push(loft(7, 3, (t) => {
      const rr = 0.04 + Math.sin(t * 2.3) * 0.2, h = 0.06 + t * 0.2 - t * t * 0.1;
      return { x: top[0] + ca * rr, y: top[1] + h, z: top[2] + sa * rr, r: lerp(0.03, 0.008, t), sx: 2.6, sy: 0.5 };
    }, () => '#ffffff', [ -sa, 0, ca ]));
  }
  return merge(parts, (x, y, z) => [y > 0.79 ? Math.hypot(x, z) : 0, 0]);
}
function makeSponge() {
  // trois éponges en vase (ouvertes en haut), de tailles différentes
  const prof = [[0.02, 0], [0.16, 0.02], [0.2, 0.3], [0.27, 0.7], [0.3, 1.0], [0.25, 1.0], [0.21, 0.72], [0.14, 0.32], [0.02, 0.26]].map(([x, y]) => new THREE.Vector2(x, y));
  const parts = [];
  for (const [x, z, s, c] of [[0, 0, 1, '#ffffff'], [0.42, 0.15, 0.62, '#eadfcf'], [-0.28, 0.35, 0.45, '#f4ecdc']]) {
    parts.push(solid(new THREE.LatheGeometry(prof, 7).scale(s, s, s).translate(x, 0, z), c));
  }
  return merge(parts);
}
function makeShells() {
  // coquillages sur le sable : ammonite fossile couchée, deux inocérames (grands bivalves) entrouverts, petites spirales
  const parts = [];
  parts.push(ammoniteShell(0.45, true, 48, 5).rotateZ(Math.PI / 2).translate(0, 0.12, 0));
  for (const [x, z, s, a] of [[1.1, 0.4, 0.55, 0.6], [-0.9, -0.6, 0.42, 2.2]]) {
    const valve = (open) => loft(5, 8, (t) => ({ x: 0, y: 0, z: lerp(-0.5, 0.5, t), r: Math.sin(Math.max(0.05, t) * Math.PI) * 0.5, sx: 1, sy: 0.22 }), (t, aa) => (Math.floor(((aa + Math.PI) / Math.PI) * 6) % 2 ? '#d8c7a4' : '#b8a27a'))
      .rotateX(open).scale(s, s, s);
    const g1 = valve(0).translate(0, s * 0.11, 0), g2 = valve(-0.35).translate(0, s * 0.18, -s * 0.08);
    for (const g of [g1, g2]) parts.push(g.rotateY(a).translate(x, 0, z));
  }
  for (const [x, z] of [[0.5, -0.9], [-0.4, 0.9]]) parts.push(ammoniteShell(0.14, false, 24, 4).rotateZ(Math.PI / 2).translate(x, 0.07, z));
  return merge(parts);
}

function makeIchthyo() {
  // ichtyosaure (Platypterygius, 5 m) : corps de dauphin, long rostre fin, gros œil, queue en croissant vertical
  const L = 5, r = profile([[0, 0.03], [0.1, 0.06], [0.2, 0.3], [0.45, 0.62], [0.65, 0.55], [0.85, 0.22], [1, 0.08]]);
  const zOf = (t) => lerp(-L / 2, L / 2, t);
  const parts = [loft(20, 8, (t) => ({ x: 0, y: 0, z: zOf(t), r: r(1 - t), sx: 0.8, sy: 1 }), counter('#3d5a73', '#e4ecef'))];
  // (le rostre est devant, en +z)
  const zt = -L / 2;
  parts.push(fin([[0, 0, zt + 0.35], [0, 1.1, zt - 0.45], [0, 0.1, zt - 0.05], [0, -1.1, zt - 0.45]], '#3d5a73')); // queue
  parts.push(fin([[0, 0.55, 0.1], [0, 1.15, -0.5], [0, 0.5, -0.75]], '#3d5a73')); // dorsale
  for (const s of [1, -1]) {
    parts.push(fin([[s * 0.4, -0.35, 1.0], [s * 1.3, -0.75, 0.55], [s * 1.1, -0.7, 0.25], [s * 0.4, -0.4, 0.55]], '#5a7a8c')); // palettes avant
    parts.push(fin([[s * 0.3, -0.3, -0.9], [s * 0.85, -0.55, -1.15], [s * 0.3, -0.35, -1.25]], '#5a7a8c'));
    parts.push(solid(new THREE.SphereGeometry(0.16, 8, 6).translate(s * 0.24, 0.12, 1.55), '#f2e4c6')); // gros œil
    parts.push(solid(new THREE.SphereGeometry(0.09, 6, 4).translate(s * 0.31, 0.12, 1.6), '#101820'));
  }
  return merge(parts, (x, y, z) => { const u = Math.max(0, 0.55 - (z + L / 2) / L); return [u * u * 1.1, Math.abs(x) > 0.45 ? (Math.abs(x) - 0.45) * 0.25 : 0]; });
}
function makeEnchodus() {
  // Enchodus (60 cm) : petit poisson argenté aux grands crocs, nage en bancs serrés
  const r = profile([[0, 0.02], [0.15, 0.07], [0.5, 0.11], [0.8, 0.08], [1, 0.03]]);
  const parts = [loft(10, 6, (t) => ({ x: 0, y: 0, z: lerp(-0.3, 0.3, t), r: r(t), sx: 0.55, sy: 1 }), counter('#7f97a8', '#f4f8f8'))];
  parts.push(fin([[0, 0, -0.27], [0, 0.13, -0.42], [0, -0.13, -0.42]], '#9fb4c2'));
  parts.push(fin([[0, 0.09, 0.02], [0, 0.17, -0.06], [0, 0.08, -0.12]], '#9fb4c2'));
  parts.push(solid(new THREE.ConeGeometry(0.015, 0.07, 3).rotateX(Math.PI).translate(0, -0.06, 0.25), '#ffffff')); // crocs
  for (const s of [1, -1]) parts.push(solid(new THREE.SphereGeometry(0.025, 5, 3).translate(s * 0.045, 0.03, 0.22), '#101418'));
  return merge(parts, (x, y, z) => [z < 0 ? -z * 0.35 : 0, 0]);
}
function makeUrchin() {
  // oursin : boule et piquants (hauteur ~0,5)
  const parts = [solid(new THREE.IcosahedronGeometry(0.22, 1).scale(1, 0.8, 1).translate(0, 0.16, 0), '#ffffff')];
  const v = new THREE.Vector3();
  const ico = new THREE.IcosahedronGeometry(1, 1), pa = ico.attributes.position;
  for (let k = 0; k < pa.count; k += 3) {
    v.fromBufferAttribute(pa, k).normalize();
    if (v.y < -0.3) continue;
    parts.push(solid(along(new THREE.ConeGeometry(0.018, 0.32, 3).translate(0, 0.16, 0), [v.x * 0.2, 0.16 + v.y * 0.16, v.z * 0.2], [v.x, v.y, v.z]), '#ffffff'));
  }
  ico.dispose();
  return merge(parts);
}
function makeStarfish() {
  // étoile de mer à cinq bras, posée à plat, bouts relevés
  const parts = [solid(new THREE.CylinderGeometry(0.16, 0.18, 0.08, 10).translate(0, 0.04, 0), '#ffffff')];
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    parts.push(loft(6, 5, (t) => ({ x: Math.cos(a) * t * 0.5, y: 0.04 + t * t * 0.06, z: Math.sin(a) * t * 0.5, r: lerp(0.1, 0.025, t), sx: 1, sy: 0.45 }), () => '#ffffff', [0, 1, 0]));
    for (let q = 1; q < 4; q++) parts.push(solid(new THREE.SphereGeometry(0.02, 4, 3).translate(Math.cos(a) * q * 0.12, 0.09 + q * 0.008, Math.sin(a) * q * 0.12), '#f2e4c6')); // petites bosses
  }
  return merge(parts);
}
/** Matériau Lambert animé : ondulation latérale (aB.x) et battement vertical (aB.y). */
function animMat(uTime, { f = 3, k = 1, ff = 1.5, sway = 0, side = THREE.DoubleSide, glow = '#000000' } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side, emissive: glow });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nattribute vec2 aB;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float ph = instanceMatrix[3].x * 0.21 + instanceMatrix[3].z * 0.13;
        transformed.x += sin(uTime * ${f.toFixed(2)} - position.z * ${k.toFixed(2)} + ph) * aB.x;
        transformed.y += sin(uTime * ${ff.toFixed(2)} + ph) * aB.y;
        ${sway ? `transformed.x += sin(uTime * 1.1 + ph) * position.y * position.y * ${sway.toFixed(2)};
        transformed.z += cos(uTime * 0.9 + ph) * position.y * position.y * ${(sway * 0.6).toFixed(2)};` : ''}`);
  };
  m.customProgramCacheKey = () => `cretace-${f}-${k}-${ff}-${sway}`;
  return m;
}

export function createCretace({ scene, track, rng, heightAt, avoid = null }) {
  const aq = track.aquarium;
  if (!aq || track.aqStart < 0) return { update() {}, counts: {} };
  const N = track.N, sd = aq.side, len = (track.aqEnd - track.aqStart + N) % N, out = track.wallAt + 0.8;
  const SURF = aq.surface ?? -0.4;
  const uTime = { value: 0 };
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpE = new THREE.Euler();
  const P = (i, lat) => [track.cx[i] + track.nx[i] * lat * sd, track.cz[i] + track.nz[i] * lat * sd];
  const uOf = (i) => ((i - track.aqStart + N) % N) * track.step;
  const inZone = (i) => { const u = uOf(i); return avoid && u > avoid[0] && u < avoid[1]; };
  // au milieu de la zone, il ne fait que s'enrouler : il reste à moins de 25 m du centre du tuyau
  const inCoil = (i) => { const u = uOf(i); return avoid && u > avoid[0] + 55 && u < avoid[1] - 55; };
  const wetI = (margin = 12) => {
    for (let g = 0; g < 80; g++) {
      const i = (track.aqStart + margin + Math.floor(rng.next() * (len - 2 * margin))) % N;
      if (!track.dryTube[i]) return i;
    }
    return (track.aqStart + (len >> 1)) % N;
  };
  /** Le point est-il libre pour un animal de cette taille ? (dans l'eau, loin du tuyau, au-dessus du fond) */
  const freeAt = (x, z, y, size, under) => {
    if (track.seaDist(x, z) < 8) return false;
    const n = track.nearest(x, z);
    if (!track.aqua[n.i] && n.d < 30) return false; // (route sur la terre ferme)
    if (track.aqua[n.i]) {
      if (track.dryTube[n.i] && n.d < out + 8) return false;
      if (under) { if (n.d < out + 2 && y > track.hill[n.i] - 1.2 - size * 0.4) return false; }
      else if (n.d < out + size * 0.6 + 1.5) return false;
      // (là, le mosasaure s'enroule autour du tuyau : on reste au large, ou en bas, plus loin que sa spirale,
      // ou bien à l'intérieur de sa spirale, entre elle et le tuyau, sans toucher son corps : ~4 m d'épaisseur)
      const ia = SPIRAL.radiusLat - 4 - size * 0.5 - 1, ib = SPIRAL.radiusUp - 4 - size * 0.5 - 1, dy = y - track.hill[n.i] - SPIRAL.centerUp;
      const inside = ia > 0 && ib > 0 && (n.d / ia) ** 2 + (dy / ib) ** 2 < 1;
      if (inCoil(n.i)) { if (!inside && n.d - size * 0.5 < 26) return false; }
      else if (inZone(n.i) && !inside && n.d < 36 && !(n.d > 27 && y + size * 0.4 < track.hill[n.i] - 8)) return false;
    }
    if (heightAt(x, z) > y - size * 0.35) return false;
    return y + size * 0.25 < SURF - 1.2;
  };
  /** Trajet en ellipse autour de (cx, cz) ; vérifié en 24 points. */
  const pathOk = (p, size) => {
    for (let k = 0; k < 24; k++) {
      const th = (k / 24) * Math.PI * 2;
      const ca = Math.cos(th), sa = Math.sin(th);
      const x = p.cx + p.ux * ca * p.ra + p.vx * sa * p.rb, z = p.cz + p.uz * ca * p.ra + p.vz * sa * p.rb;
      if (!freeAt(x, z, p.y - p.bob, size, p.under) || !freeAt(x, z, p.y + p.bob, size, p.under)) return false;
    }
    return true;
  };
  /** Cherche un trajet : à côté du tuyau (au large) ou en travers, sous la route de verre. */
  const findPath = (size, { latMin, latMax, ra, rb, depth, speed, under = false, tries = 90, atRoad = null }) => {
    for (let g = 0; g < tries; g++) {
      const i = wetI(), outer = under || rng.next() < 0.72;
      const lat = under ? 0 : (outer ? 1 : -1) * rng.range(latMin, latMax);
      const [cx, cz] = P(i, lat);
      // grand axe le long du tuyau (ou en travers pour passer dessous)
      let ux = track.nz[i], uz = -track.nx[i];
      if (under) { ux = track.nx[i]; uz = track.nz[i]; }
      const p = {
        cx, cz, ux, uz, vx: -uz, vz: ux, ra: rng.range(ra[0], ra[1]), rb: rng.range(rb[0], rb[1]),
        y: 0, bob: 0.5, under, w: rng.range(speed[0], speed[1]) * (rng.next() < 0.5 ? -1 : 1), ph: rng.next() * 6.28,
      };
      let floor = -99;
      for (let q = 0; q < 8; q++) { const a = (q / 8) * 6.283; floor = Math.max(floor, heightAt(cx + ux * Math.cos(a) * p.ra + p.vx * Math.sin(a) * p.rb, cz + uz * Math.cos(a) * p.ra + p.vz * Math.sin(a) * p.rb)); }
      // (atRoad : à hauteur de la route, contre le tuyau ; under : sous la route de verre ; sinon : au-dessus du fond)
      p.y = under ? track.hill[i] - rng.range(depth[0], depth[1]) : atRoad ? track.hill[i] + rng.range(atRoad[0], atRoad[1]) : Math.min(SURF - 2 - size * 0.25, floor + rng.range(depth[0], depth[1]));
      if (pathOk(p, size)) return p;
    }
    return null;
  };

  const meshes = [], swimmers = [];
  const addMesh = (geo, mat, n, swim) => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n));
    m.count = n;
    if (swim) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
    scene.add(m);
    meshes.push({ m, swim });
    return m;
  };
  const counts = {};
  /** Un nageur : suit son ellipse ; offset (dans son repère) pour les bancs. */
  const addSwimmers = (key, geo, mat, n, size, opts, scale = [0.85, 1.15], school = 0) => {
    const list = [];
    for (let k = 0; k < n; k++) {
      const p = findPath(size * (school ? 2.5 : 1), typeof opts === 'function' ? opts(k) : opts);
      if (!p) continue;
      const members = school || 1;
      for (let q = 0; q < members; q++) {
        list.push({ p, s: rng.range(scale[0], scale[1]), ox: school ? rng.range(-1.6, 1.6) : 0, oy: school ? rng.range(-0.8, 0.8) : 0, oz: school ? rng.range(-2.2, 2.2) : 0, dph: rng.range(0, 6.28) });
      }
    }
    const m = addMesh(geo, mat, list.length, true);
    list.forEach((a, k) => swimmers.push({ m, k, key, sz: size, x: 0, y: 0, z: 0, yaw: 0, ...a }));
    counts[key] = list.length;
    return m;
  };

  // ---------- nageurs ----------
  // trois sortes de trajets : contre le tuyau (on les voit de près), sous la route de verre (en travers), ou au large
  const UNDER = (ra, rb, depth, speed) => ({ under: true, ra, rb, depth, speed, latMin: 0, latMax: 0, tries: 140 });
  const pick = (k, near, under, far) => (k % 3 === 0 ? under : k % 3 === 1 ? near : far);
  addSwimmers('ammonite', makeAmmonite(), animMat(uTime, { glow: SWIM_GLOW, f: 3, k: 6 }), CRETACE.ammonite, 2,
    (k) => pick(k, { latMin: 12.8, latMax: 13.6, ra: [6, 12], rb: [0.3, 0.7], depth: [0, 0], atRoad: [-0.5, 2.5], speed: [0.05, 0.08], tries: 140 },
      UNDER([6, 10], [2, 5], [2.3, 3.5], [0.04, 0.07]),
      { latMin: 29, latMax: 44, ra: [6, 14], rb: [1.5, 4], depth: [3, 9], speed: [0.05, 0.1] }), [1.1, 2.4]);
  addSwimmers('belemnite', makeBelemnite(), animMat(uTime, { glow: SWIM_GLOW, f: 4, k: 8, ff: 5 }), CRETACE.belemniteSchools, 1.6,
    (k) => pick(k, { latMin: 28.5, latMax: 31, ra: [10, 16], rb: [0.5, 1.5], depth: [2, 5], speed: [0.07, 0.1] },
      UNDER([5, 9], [2, 4], [2.6, 3.2], [0.06, 0.09]),
      { latMin: 33, latMax: 48, ra: [10, 18], rb: [2, 5], depth: [4, 9], speed: [0.08, 0.13] }), [0.9, 1.3], CRETACE.belemnitePer);
  addSwimmers('xiphactinus', makeXiphactinus(), animMat(uTime, { glow: SWIM_GLOW, f: 3.6, k: 1.3 }), CRETACE.xipha, 5,
    (k) => (k % 2 ? { latMin: 28.5, latMax: 31, ra: [14, 22], rb: [1, 2], depth: [3, 7], speed: [0.06, 0.09] }
      : { latMin: 36, latMax: 56, ra: [16, 26], rb: [3, 7], depth: [4, 9], speed: [0.06, 0.09] }));
  addSwimmers('cretoxyrhina', makeShark(), animMat(uTime, { glow: SWIM_GLOW, f: 2.2, k: 0.9 }), CRETACE.shark, 6,
    (k) => (k % 2 ? { latMin: 29, latMax: 32, ra: [18, 26], rb: [1, 2], depth: [4, 8], speed: [0.04, 0.06] }
      : { latMin: 42, latMax: 66, ra: [20, 30], rb: [5, 10], depth: [5, 10], speed: [0.04, 0.06] }));
  addSwimmers('plesiosaure', makePlesio(), animMat(uTime, { glow: SWIM_GLOW, f: 0.8, k: 0.35, ff: 1.1 }), CRETACE.plesio, 8,
    (k) => (k % 2 ? { latMin: 30, latMax: 33, ra: [20, 28], rb: [1, 2], depth: [4, 8], speed: [0.03, 0.045] }
      : { latMin: 44, latMax: 64, ra: [22, 30], rb: [5, 9], depth: [5, 10], speed: [0.03, 0.045] }), [0.9, 1.1]);
  addSwimmers('archelon', makeArchelon(), animMat(uTime, { glow: SWIM_GLOW, f: 1, k: 1, ff: 0.9 }), CRETACE.archelon, 5,
    (k) => pick(k, { latMin: 28.5, latMax: 31, ra: [12, 20], rb: [1, 2], depth: [3, 7], speed: [0.035, 0.05] },
      { latMin: 28.5, latMax: 31, ra: [12, 20], rb: [1, 2], depth: [1.5, 3], speed: [0.035, 0.05] }, // (trop grandes pour passer sous la route : au ras du fond)
      { latMin: 34, latMax: 50, ra: [14, 22], rb: [3, 6], depth: [4, 9], speed: [0.035, 0.05] }), [0.9, 1.1]);
  addSwimmers('ichthyosaure', makeIchthyo(), animMat(uTime, { glow: SWIM_GLOW, f: 3, k: 1.2, ff: 2 }), CRETACE.ichthyo, 5,
    (k) => pick(k, { latMin: 28.5, latMax: 31, ra: [14, 22], rb: [1, 2], depth: [3, 6], speed: [0.07, 0.1] },
      { latMin: 28.5, latMax: 31, ra: [14, 22], rb: [1, 2], depth: [1.5, 3], speed: [0.06, 0.09] },
      { latMin: 38, latMax: 58, ra: [16, 26], rb: [3, 7], depth: [4, 9], speed: [0.07, 0.1] }));
  addSwimmers('enchodus', makeEnchodus(), animMat(uTime, { glow: SWIM_GLOW, f: 7, k: 12 }), CRETACE.enchodusSchools, 0.6,
    (k) => pick(k, { latMin: 12.5, latMax: 13.5, ra: [8, 14], rb: [0.3, 0.7], depth: [0, 0], atRoad: [-0.5, 3], speed: [0.09, 0.13], tries: 140 },
      UNDER([6, 10], [2, 4], [2, 3.8], [0.08, 0.12]),
      { latMin: 32, latMax: 46, ra: [8, 16], rb: [2, 5], depth: [3, 8], speed: [0.1, 0.15] }), [0.8, 1.25], CRETACE.enchodusPer);

  // ---------- fond : crinoïdes, éponges, coquillages ----------
  /** Un point du fond : au large (le plus souvent), contre le tuyau, ou sous la route de verre. */
  const floorSpot = (kind) => {
    for (let g = 0; g < 40; g++) {
      const i = wetI(4);
      let lat;
      if (kind === 'under') lat = rng.range(-track.wallAt + 0.5, track.wallAt - 0.5);
      else if (kind === 'near') lat = rng.sign() * rng.range(out + 1.2, out + 9);
      else lat = (rng.next() < 0.7 ? 1 : -1) * rng.range(out + 6, aq.outer + 28);
      const [x, z] = P(i, lat), y = heightAt(x, z);
      if (track.seaDist(x, z) < 4 || y > SURF - 3) continue;
      const n = track.nearest(x, z);
      if (!track.aqua[n.i] && n.d < 25) continue;
      if (kind !== 'under' && track.aqua[n.i] && n.d < out + 0.8) continue;
      // (sous la route : plus bas que le ventre du mosasaure quand il passe dessous en spirale)
      return { i: n.i, x, z, y, d: n.d, room: kind === 'under' ? track.hill[i] - 15 - y : SURF - 2 - y };
    }
    return null;
  };
  const placeFloor = (key, geo, mat, n, sizes, cols, mix) => {
    const list = [];
    for (let k = 0; k < n; k++) {
      const kind = mix(k), p = floorSpot(kind);
      if (!p) continue;
      let s = rng.range(sizes[0], sizes[1]);
      if (kind === 'under') s = Math.min(s, p.room);
      // (près du tuyau : rien qui dépasse dans le verre)
      if (track.aqua[p.i] && kind !== 'under') s = Math.min(s, (p.d - out - 0.5) * 2.2, p.room);
      if (s < 0.25) continue;
      list.push({ ...p, s, c: cols[k % cols.length] });
    }
    const m = addMesh(geo, mat, list.length, false);
    const c = new THREE.Color();
    list.forEach((p, k) => {
      tmpQ.setFromEuler(tmpE.set(rng.range(-0.08, 0.08), rng.range(0, 6.28), rng.range(-0.08, 0.08)));
      m.setMatrixAt(k, tmpM.compose(tmpV.set(p.x, p.y - 0.15, p.z), tmpQ, tmpS.setScalar(p.s)));
      m.setColorAt(k, c.set(p.c));
    });
    m.computeBoundingSphere();
    counts[key] = list.length;
  };
  placeFloor('crinoide', makeCrinoid(), animMat(uTime, { f: 1.4, k: 3, sway: 0.08 }), CRETACE.crinoid, [1.8, 4.5],
    ['#e0708a', '#ffb347', '#c88bff', '#f2e4c6', '#ff7a5c', '#ffd23f'], (k) => (k % 3 === 0 ? 'under' : k % 3 === 1 ? 'near' : 'far'));
  placeFloor('eponge', makeSponge(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), CRETACE.sponge, [1, 2.8],
    ['#ffb347', '#f0c05a', '#c9a96b', '#e0708a', '#b06ad6'], (k) => (k % 3 === 0 ? 'under' : k % 3 === 1 ? 'near' : 'far'));
  placeFloor('coquillages', makeShells(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), CRETACE.shells, [0.7, 1.6],
    ['#ffffff', '#f2e4c6', '#e6cf98'], (k) => (k % 3 === 0 ? 'under' : k % 3 === 1 ? 'near' : 'far'));
  placeFloor('oursin', makeUrchin(), new THREE.MeshLambertMaterial({ vertexColors: true }), CRETACE.urchin, [1, 2],
    ['#6a3a8a', '#2a2238', '#b03a4a', '#3a5a8a'], (k) => (k % 3 === 0 ? 'under' : k % 3 === 1 ? 'near' : 'far'));
  placeFloor('etoile', makeStarfish(), new THREE.MeshLambertMaterial({ vertexColors: true }), CRETACE.starfish, [0.55, 1.1],
    ['#ff7a3a', '#ffb347', '#e0485a', '#c88bff', '#ffd23f'], (k) => (k % 3 === 0 ? 'under' : k % 3 === 1 ? 'near' : 'far'));

  // ---------- animation ----------
  const pose = (a, t) => {
    const p = a.p, th = p.ph + t * p.w;
    const ca = Math.cos(th), sa = Math.sin(th), sg = Math.sign(p.w);
    // vitesse : dérivée de l'ellipse, dans le sens de nage
    const vx = (-p.ux * sa * p.ra + p.vx * ca * p.rb) * sg, vz = (-p.uz * sa * p.ra + p.vz * ca * p.rb) * sg;
    const yaw = Math.atan2(vx, vz), cy = Math.cos(yaw), sy = Math.sin(yaw);
    const x = p.cx + p.ux * ca * p.ra + p.vx * sa * p.rb + a.ox * cy + a.oz * sy;
    const z = p.cz + p.uz * ca * p.ra + p.vz * sa * p.rb - a.ox * sy + a.oz * cy;
    const y = p.y + a.oy + Math.sin(t * 0.5 + a.dph) * p.bob;
    tmpQ.setFromEuler(tmpE.set(Math.sin(t * 0.5 + a.dph) * 0.06, yaw, Math.sin(th) * 0.12 * sg));
    a.x = x; a.y = y; a.z = z; a.yaw = yaw;
    a.m.setMatrixAt(a.k, tmpM.compose(tmpV.set(x, y, z), tmpQ, tmpS.setScalar(a.s)));
  };
  let t = 0, wasWet = true;
  for (const a of swimmers) pose(a, 0);
  for (const { m } of meshes) m.instanceMatrix.needsUpdate = true;
  return {
    counts,
    /** (contrôle) le n-ième nageur de chaque espèce, dans l'ordre : [x, y, z, lacet, taille] */
    focus(n) { const keys = Object.keys(counts).filter((k) => swimmers.some((a) => a.key === k)), a = swimmers.find((s) => s.key === keys[n % keys.length]); return a ? [a.x, a.y, a.z, a.yaw, a.s * a.sz, a.key] : null; },
    update(dt, cam) {
      t += dt;
      uTime.value = t;
      // seulement quand la caméra est dans le tuyau ou juste avant
      const near = track.nearest(cam.x, cam.z);
      const k = (near.i - track.aqStart + N) % N;
      const wet = (k < len + 15 || (track.aqStart - near.i + N) % N < 50) && track.seaDist(cam.x, cam.z) > -40;
      if (wet !== wasWet) {
        for (const { m, swim } of meshes) if (swim) m.visible = wet;
        wasWet = wet;
      }
      if (!wet) return;
      for (let q = 0; q < swimmers.length; q++) pose(swimmers[q], t);
      for (let q = 0; q < meshes.length; q++) if (meshes[q].swim) meshes[q].m.instanceMatrix.needsUpdate = true;
    },
  };
}
