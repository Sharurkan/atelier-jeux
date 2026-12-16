// Vie des champs : clôtures des prairies, vaches, moutons et chevaux, balles enrubannées, tas de betteraves et de fumier,
// silos couverts de pneus. Tout est placé dans les vraies parcelles (champs.js), toujours au même endroit.
import { THREE } from '@kit/three.js';
import { merge } from './decor.js';
import { hash2 } from './sol.js';
import { ETAT } from './champs.js';

const C = new THREE.Color();
function teindre(g, c) { // couleur par sommet : fixe, ou fonction (x, y, z)
  if (g.index) g = g.toNonIndexed();
  const P = g.attributes.position, A = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { C.set(typeof c === 'function' ? c(P.getX(i), P.getY(i), P.getZ(i)) : c); A.set([C.r, C.g, C.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(A, 3));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  return g;
}
const boule = (x, y, z, rx, ry, rz, c, n = 10) => teindre(new THREE.SphereGeometry(1, n, Math.ceil(n * 0.7)).scale(rx, ry, rz).translate(x, y, z), c);
function membre(a, b, r0, r1, c, n = 6) { // tronc de cône entre deux points
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  return teindre(new THREE.CylinderGeometry(r1, r0, L, n, 1, true).translate(0, L / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...a), c);
}
// robe tachetée : bruit simple sur la position
const taches = (a, b, s) => (x, y, z) => (Math.sin(x * 4.1 + s) + Math.sin(z * 3.3 + s * 2.1) + Math.sin(y * 4.7 + s * 0.7 + x * 2) > 0.25 ? a : b);

// animal : tête vers -z. T : taille au garrot ; tete : 0 broute, 1 levée
function quadrupede({ H, L, W, robe, jambe, museau, cou, tete, laine = 0, corne, queue = robe }) {
  const y = H * 0.68, G = [];
  G.push(boule(0, y, L * 0.02, W * 0.5, H * 0.27, L * 0.36, robe, 12), boule(0, y + H * 0.02, -L * 0.24, W * 0.43, H * 0.265, L * 0.2, robe), boule(0, y + H * 0.03, L * 0.27, W * 0.46, H * 0.25, L * 0.19, robe));
  for (const s of [-1, 1]) for (const [z, k] of [[-L * 0.28, 0], [L * 0.32, 1]]) {
    const x = s * W * 0.3;
    G.push(membre([x, y - H * 0.08, z], [x, H * 0.33, z + (k ? 0.05 : 0)], H * 0.095, H * 0.055, robe), membre([x, H * 0.35, z + (k ? 0.05 : 0)], [x, 0, z], H * 0.05, H * 0.035, jambe));
  }
  const b = [0, y + H * 0.1, -L * 0.36], t = tete ? [0, H * (0.98 + cou * 0.3), -L * (0.56 + cou * 0.06)] : [0, H * 0.2, -L * 0.66];
  G.push(membre(b, t, H * (laine ? 0.17 : 0.17), H * 0.1, robe, 8));
  const m = tete ? [0, t[1] - H * 0.12, t[2] - H * 0.24] : [0, 0.05, t[2] - H * 0.06];
  G.push(membre(t, m, H * 0.115, H * 0.07, museau, 8), boule(...t, H * 0.11, H * 0.115, H * 0.12, museau, 8), boule(...m, H * 0.072, H * 0.07, H * 0.08, museau, 7));
  for (const s of [-1, 1]) G.push(boule(s * H * 0.15, t[1] + H * 0.05, t[2] + 0.02, H * 0.075, H * 0.025, H * 0.04, museau, 6));
  G.push(membre([0, y + H * 0.18, L * 0.44], [0, H * 0.36, L * 0.49], H * 0.03, H * 0.018, queue, 5));
  if (laine) G.push(boule(0, y + 0.03, 0, W * 0.6, H * 0.34, L * 0.44, robe, 12));
  return merge(G);
}
const BLANC = '#b9b4a6', NOIR = '#1f1d1c', BLEU = '#7d848b', ROUX = '#6a3f28';
const vache = (o) => quadrupede({ H: 1.42, L: 2.3, W: 0.78, jambe: BLANC, museau: BLANC, cou: 0.1, tete: 0, ...o });
const cheval = (o) => quadrupede({ H: 1.6, L: 2.2, W: 0.62, jambe: '#2b211b', museau: '#4a3022', robe: '#4f3323', queue: '#1d1714', cou: 1, tete: 0, ...o });
const mouton = (o) => quadrupede({ H: 0.78, L: 1.15, W: 0.5, jambe: '#3a342e', museau: '#3a342e', robe: '#a89f88', cou: 0.2, tete: 0, laine: 1, ...o });

export function createCampagne({ scene, champs, sol, track, libre, low }) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, envMapIntensity: 0.5 });
  const lot = (geo, max, ombre = true) => { const m = new THREE.InstancedMesh(geo, mat, max); m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = ombre && !low; m.receiveShadow = true; scene.add(m); return m; };
  const noir = '#1c1d1f';
  const K = {
    v0: lot(vache({ robe: taches(BLANC, BLEU, 1.7) }), 70), v1: lot(vache({ robe: taches(NOIR, BLANC, 4.2), museau: NOIR }), 70), v2: lot(vache({ robe: taches(BLANC, BLEU, 5.5), tete: 1 }), 40), v3: lot(vache({ robe: ROUX, museau: '#8a5b40', jambe: ROUX, tete: 1 }), 30),
    c0: lot(cheval({}), 16), c1: lot(cheval({ tete: 1, robe: (x, y, z) => (y > 0.75 && Math.abs(z) < 0.85 ? '#2f4468' : '#5a3a26') }), 16), // couverture d'hiver
    m0: lot(mouton({}), 90), m1: lot(mouton({ tete: 1 }), 40),
    // balles enrubannées, tas de betteraves, fumier, silo
    balle: lot(merge([teindre(new THREE.CylinderGeometry(0.62, 0.62, 1.2, 14).rotateZ(Math.PI / 2).translate(0, 0.6, 0), (x, y) => (Math.abs(x) > 0.5 ? '#8f9a8e' : y > 1 ? '#a5aea2' : '#7f8b7e'))]), 160),
    tas: lot((() => { const g = new THREE.SphereGeometry(1, 26, 8, 0, Math.PI * 2, 0, Math.PI / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const k = 0.88 + hash2(i % 27, Math.floor(i / 27)) * 0.2; P.setXYZ(i, P.getX(i) * 3.2 * k, Math.max(0, P.getY(i) * 2 * k - 0.1), P.getZ(i) * 13 * k); } g.computeVertexNormals(); return merge([teindre(g, (x, y, z) => ['#8b7a5e', '#7a6a50', '#97866a', '#6b5a43'][Math.floor(Math.abs(Math.sin(x * 12.9 + z * 78.2) * 43758) % 4)])]); })(), 6),
    fumier: lot((() => { const g = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const k = 0.8 + hash2(i % 15, 7 + Math.floor(i / 15)) * 0.35; P.setXYZ(i, P.getX(i) * 2.4 * k, Math.max(0, P.getY(i) * 1.5 * k - 0.08), P.getZ(i) * 5 * k); } g.computeVertexNormals(); return merge([teindre(g, (x, y) => (y > 0.9 ? '#5a4630' : '#43321f'))]); })(), 8),
    silo: lot(merge([teindre(new THREE.CylinderGeometry(4.2, 5, 24, 12, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.42, 1), noir), ...Array.from({ length: 26 }, (_, i) => teindre(new THREE.TorusGeometry(0.32, 0.12, 5, 9).rotateX(Math.PI / 2).translate(((i % 4) - 1.5) * 1.3, 1.85 - Math.abs((i % 4) - 1.5) * 0.16, (Math.floor(i / 4) - 3) * 3), '#34363a'))]), 4),
    piquet: lot(merge([teindre(new THREE.CylinderGeometry(0.045, 0.055, 1.25, 5).translate(0, 0.6, 0), '#6b5f4e'), ...[0.5, 0.85, 1.12].map((y) => teindre(new THREE.BoxGeometry(0.014, 0.014, 4).translate(0, y, -2), '#7b7d7c'))]), low ? 350 : 1400, false),
    portail: lot(merge([...[0.35, 0.6, 0.85, 1.1].map((y) => teindre(new THREE.BoxGeometry(0.04, 0.04, 4).translate(0, y, 0), '#8a9095')), ...[-2, 0, 2].map((z) => teindre(new THREE.BoxGeometry(0.05, 1, 0.05).translate(0, 0.65, z), '#8a9095'))]), 24),
  };
  const N = {}, m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), LOC = { u: 0, lat: 0, d: 0 };
  const ajout = (k, x, z, tour, e = 1, ey = e) => { const m = K[k], n = N[k] || 0; if (n >= m.instanceMatrix.count) return; m.setMatrixAt(n, m4.compose(p3.set(x, sol.hauteur(x, z), z), q4.setFromAxisAngle(UP, tour), s3.set(e, ey, e))); N[k] = n + 1; };

  // contenu d'une parcelle, préparé une fois
  function preparer(q) {
    const O = [], h = (i) => hash2(Math.round(q.h * 1e6) + i * 17, i), p = q.p, n = p.length / 2;
    const put = (k, x, z, t, e) => { if (libre(x, z)) O.push([k, x, z, t, e]); };
    const L = [];
    let per = 0;
    for (let i = 0; i < n; i++) { const a = [p[i * 2], p[i * 2 + 1]], b = [p[((i + 1) % n) * 2], p[((i + 1) % n) * 2 + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); L.push([a, b, l]); per += l; }
    const long = L.reduce((s, e) => (e[2] > s[2] ? e : s));
    const sens = (() => { let s = 0; for (const [a, b] of L) s += a[0] * b[1] - b[0] * a[1]; return Math.sign(s); })();
    const surf = Math.abs(L.reduce((s, [a, b]) => s + a[0] * b[1] - b[0] * a[1], 0) / 2);
    // clôture : en retrait de 1 m
    if (q.e === ETAT.pre && surf > 1500 && h(1) < 0.72) {
      let porte = false;
      for (const [a, b, l] of L) {
        const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, nx = -uz * sens, nz = ux * sens, t = Math.atan2(-ux, -uz);
        for (let d = 2; d + 2 < l; d += 4) {
          const x = a[0] + ux * d + nx, z = a[1] + uz * d + nz;
          if (!porte && l > 40 && d > l * 0.4) { porte = true; put('portail', x + ux * 2, z + uz * 2, t, 1); continue; }
          put('piquet', x, z, t, 1);
        }
      }
    }
    const dans = (r) => { for (let i = 0; i < 12; i++) { const x = q.x0 + h(r * 31 + i * 3 + 5) * (q.x1 - q.x0), z = q.z0 + h(r * 37 + i * 7 + 9) * (q.z1 - q.z0); if (champs.en(x, z) === q) return [x, z]; } return null; };
    if (q.e === ETAT.pre && surf > 4000 && h(2) < 0.34) {
      const g = h(3), c = dans(1), esp = g < 0.62 ? (h(4) < 0.5 ? ['v0', 'v0', 'v2'] : h(4) < 0.8 ? ['v1', 'v1', 'v1'] : ['v3', 'v3']) : g < 0.82 ? ['m0', 'm0', 'm1'] : ['c0', 'c1'];
      const nb = esp[0][0] === 'c' ? 2 + Math.floor(h(5) * 2) : esp[0][0] === 'm' ? 8 + Math.floor(h(5) * 16) : 5 + Math.floor(h(5) * 11), vent = h(6) * 6.28;
      if (c) for (let i = 0; i < nb; i++) { const R = 6 + Math.sqrt(h(40 + i)) * (esp[0][0] === 'm' ? 22 : 38), w = h(80 + i) * 6.28, x = c[0] + Math.cos(w) * R, z = c[1] + Math.sin(w) * R; if (champs.en(x, z) === q) put(esp[Math.floor(h(120 + i) * esp.length)], x, z, vent + (h(160 + i) - 0.5) * 3, 0.92 + h(200 + i) * 0.14); }
    }
    // au bord : balles, betteraves, fumier
    const [a, b, l] = long, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, nx = -uz * sens, nz = ux * sens, t = Math.atan2(-ux, -uz), e = h(7);
    if (l > 70) {
      const d = l * (0.2 + h(8) * 0.5), X = a[0] + ux * d + nx * 7, Z = a[1] + uz * d + nz * 7;
      if (q.e === ETAT.pre && e < 0.13) { const nb = 6 + Math.floor(h(9) * 16); for (let i = 0; i < nb; i++) put('balle', X + ux * Math.floor(i / 2) * 1.28 + nx * (i % 2) * 1.35, Z + uz * Math.floor(i / 2) * 1.28 + nz * (i % 2) * 1.35, t + Math.PI / 2, 1); }
      else if ((q.e === ETAT.labour || q.e === ETAT.terre || q.e === ETAT.ble) && e < 0.05) put('tas', X, Z, t, 0.8 + h(9) * 0.5);
      else if ((q.e === ETAT.chaume || q.e === ETAT.labour || q.e === ETAT.couvert) && e < 0.12) put('fumier', X, Z, t, 0.7 + h(9) * 0.6);
      else if (q.e === ETAT.pre && e > 0.975) put('silo', X, Z, t, 0.8);
    }
    q.objets = O;
  }
  const PORTEE = { piquet: low ? 110 : 300, portail: 350, balle: 700, tas: 900, fumier: 900, silo: 900 };
  function update(x, z) {
    for (const k of Object.keys(K)) N[k] = 0;
    const R = low ? 450 : 900, vus = [];
    for (const q of champs.parcelles) {
      const dx = Math.max(q.x0 - x, 0, x - q.x1), dz = Math.max(q.z0 - z, 0, z - q.z1), d = Math.hypot(dx, dz);
      if (d < R) vus.push([d, q]);
    }
    vus.sort((a, b) => a[0] - b[0]);
    for (const [, q] of vus) {
      if (!q.objets) preparer(q);
      for (const [k, X, Z, t, e] of q.objets) if (Math.hypot(X - x, Z - z) < (PORTEE[k] || 600) * (low ? 0.6 : 1)) ajout(k, X, Z, t, e);
    }
    for (const k of Object.keys(K)) { const m = K[k]; m.count = N[k]; m.visible = N[k] > 0; m.instanceMatrix.needsUpdate = true; }
  }
  return { update };
}
