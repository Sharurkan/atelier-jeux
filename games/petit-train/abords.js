// Abords réels de la ligne (OpenStreetMap, assets/abords.json) : rues et ponts routiers partout ; près des 12 gares, aussi
// parkings, vélos, éclairage, haies, murs, arrêts de bus, commerces. Un groupe fixe par gare et par tronçon de 1 km ;
// véhicules en instances, qui roulent sur les vraies rues et s'arrêtent aux passages à niveau, aux feux et derrière les autres.
// Tout est visuel : aléatoire local à graine fixe, l'état du jeu n'en dépend pas.
import { THREE } from '@kit/three.js';
import { createPassages, DALLE } from './passages.js';
import { lampe, lumineux, flaques, usure } from './ambiance.js';
import { box, cyl, merge } from './decor.js';
import { souterrains } from './acces.js';
import { MODELES, LONG, voiture, velo, teinte, matiereVehicule } from './vehicules.js';
import { ORDRE } from './quais.js';
import { noter } from './tags.js';
import { hash2 } from './sol.js';

const UP = new THREE.Vector3(0, 1, 0);
// hauteurs au-dessus du terrain : le dessus cache le dessous aux croisements
const H = { trottoir: 0.17, place: 0.04, parking: 0.055, rue: 0.07, marque: 0.095 }; // trottoir : 10 cm au-dessus de la chaussée
const TYPE = ['trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service', 'pedestrian', 'motorway'];
const VIDE = { places: [], zebres: [], cedez: [], feux: [], parkings: [], cases: [], lampes: [], bancs: [], bus: [], haies: [], arbres: [], velos: [] };

export function graine(s) {
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Texture de sol : grain, puis joints de dalles ou fissures
function grain(base, alea, joints) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const r = graine(7);
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${alea * r()})` : `rgba(255,255,255,${alea * 0.8 * r()})`;
    g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2);
  }
  if (joints) {
    g.strokeStyle = 'rgba(40,38,34,0.45)';
    g.lineWidth = 1.2;
    for (let i = 0; i < 256; i += joints) {
      const d = (i / joints) % 2 ? joints / 2 : 0;
      g.beginPath();
      g.moveTo(0, i);
      g.lineTo(256, i);
      for (let j = 0; j < 256; j += joints) { g.moveTo(j + d, i); g.lineTo(j + d, i + joints); }
      g.stroke();
    }
  } else {
    g.strokeStyle = 'rgba(20,20,20,0.35)';
    for (let i = 0; i < 5; i++) {
      let x = r() * 256;
      let y = r() * 256;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 8; k++) g.lineTo((x += (r() - 0.5) * 50), (y += (r() - 0.5) * 50));
      g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export function createAbords({ ambiance, scene, track, line, data, sol, voies, decor, creux, pieds = [], privees = new Map(), dansBat = () => -1, low = false }) {
  const { fe, fn } = line.rot;
  const O = line.origin;
  const KX = Math.cos((O.lat * Math.PI) / 180) * 111320;
  const L = {};
  const reel = { faits: [] };
  const groupes = [];
  // Chaussées et trottoirs, par cases de 20 m : [ax, az, bx, bz, demi-largeur, trottoir, rue]
  const troncs = new Map(), dallage = new Set(); // dallage : carrés d'un mètre à hauteur de trottoir
  const tronc = (a, b, h, tr, r) => { const s = [a[0], a[1], b[0], b[1], h, tr, r], m = h + tr + 3; for (let i = Math.floor((Math.min(a[0], b[0]) - m) / 20); i <= Math.floor((Math.max(a[0], b[0]) + m) / 20); i++) for (let j = Math.floor((Math.min(a[1], b[1]) - m) / 20); j <= Math.floor((Math.max(a[1], b[1]) + m) / 20); j++) { const k = i * 100003 + j; if (!troncs.has(k)) troncs.set(k, []); troncs.get(k).push(s); } };
  // distance au bord de la chaussée la plus proche (négative dessus), sans compter la rue « sauf » ; trottoirs compris si tr
  const auBord = (x, z, sauf = null, tr = false) => {
    let m = 3;
    for (const s of troncs.get(Math.floor(x / 20) * 100003 + Math.floor(z / 20)) || []) {
      if (s[6] === sauf) continue;
      const X = s[2] - s[0], Z = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * X + (z - s[1]) * Z) / (X * X + Z * Z || 1)));
      m = Math.min(m, Math.hypot(s[0] + X * t - x, s[1] + Z * t - z) - s[4] - (tr ? s[5] : 0));
    }
    return m;
  };
  const daller = (a, b, c) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.7), m = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.7); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) dallage.add(Math.round(a[0] + ((b[0] - a[0]) * i) / n + ((c[0] - b[0]) * j) / m) * 200003 + Math.round(a[1] + ((b[1] - a[1]) * i) / n + ((c[1] - b[1]) * j) / m)); };
  const pave = (x, z) => (dallage.has(Math.round(x) * 200003 + Math.round(z)) ? H.trottoir : 0);
  const B = line.arr.buildings;
  const plat = (o, k) => new THREE.MeshStandardMaterial({ roughness: 0.94, polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k, ...o });
  const M = {
    trottoir: usure(flaques(plat({ map: grain('#86837b', 0.12, 32) }, 2)), 2),
    parking: usure(flaques(plat({ map: grain('#646360', 0.2) }, 3)), 1),
    rue: usure(flaques(plat({ map: grain('#5b5a58', 0.16) }, 4)), 1),
    marque: plat({ color: '#e9e8e2', roughness: 0.7 }, 6),
    objets: usure(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.05 }), 4),
    voiture: matiereVehicule(),
  };

  // sur une voie ou un quai : rien n'y est dessiné
  function pris(x, z, marge) {
    track.locate(x, z, L);
    const { u, lat: l } = L;
    if (Math.abs(l) > 70 + marge) return sol.distVoie(x, z) < marge + 2.2; // voies d'autres lignes et dépôts
    if (voies.coupe(u).some((v) => Math.abs(v - l) < marge + 1.7)) return true;
    for (const q of line.quais) {
      const P = q.pts;
      if (u < P[0][0] - 2 || u > P[P.length - 1][0] + 2) continue;
      const p = P.reduce((m, k) => (Math.abs(k[0] - u) < Math.abs(m[0] - u) ? k : m));
      if (l > p[1] - marge && l < p[2] + marge) return true;
    }
    return false;
  }
  // une voiture garée là, dans cet axe, toucherait une maison
  const placeLibre = (x, z, c) => ![-2, 0, 2].some((t) => dansBat(x + Math.cos(c) * t, z - Math.sin(c) * t, 1) >= 0);
  // sous un bâtiment voyageurs
  const batsGare = line.stations.flatMap((s) => [s.bat, ...(s.annexes || [])]).filter(Boolean);
  function surBat(x, z, m = 0) {
    if (dansBat(x, z, Math.min(m, 1.5) * 0.6) >= 0) return true;
    for (const bat of batsGare) {
      if (Math.abs(bat.x - x) > 90 || Math.abs(bat.z - z) > 90) continue;
      const c = Math.cos(bat.ang), k = Math.sin(bat.ang), dx = x - bat.x, dz = z - bat.z;
      if (Math.abs(dx * c + dz * k) < bat.w / 2 + m && Math.abs(-dx * k + dz * c) < bat.d / 2 + m) return true;
    }
    return false;
  }

  // Triangles posés sur le terrain (découpés pour suivre le relief)
  class Nappe {
    constructor() { this.p = []; this.t = []; }
    tri(a, b, c, h, n = 0) {
      const P = [a, b, c];
      let k = 0, m = 0;
      for (let i = 0; i < 3; i++) { const q = P[i], r = P[(i + 1) % 3]; const e = Math.hypot(q[0] - r[0], q[1] - r[1]); if (e > m) { m = e; k = i; } }
      if (m > 7 && n < 8) {
        const q = P[k], r = P[(k + 1) % 3], s = P[(k + 2) % 3], v = [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2];
        this.tri(q, v, s, h, n + 1);
        this.tri(v, r, s, h, n + 1);
        return;
      }
      const haut = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0;
      for (const p of haut ? [a, b, c] : [a, c, b]) { this.p.push(p[0], sol.hauteur(p[0], p[1]) + h, p[1]); this.t.push(p[0] / 4, p[1] / 4); }
    }
    // quadrilatère à hauteurs imposées (rampes, ponts)
    libre(P, Y) {
      const [a, b, c] = P;
      const haut = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0;
      for (const i of haut ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { this.p.push(P[i][0], Y[i], P[i][1]); this.t.push(P[i][0] / 4, P[i][1] / 4); }
    }
    // polygone convexe à hauteurs imposées
    eventail(P, Y) {
      const [a, b, c] = P, k = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0;
      for (let i = 2; i < P.length; i++) for (const j of k ? [0, i - 1, i] : [0, i, i - 1]) { this.p.push(P[j][0], Y[j], P[j][1]); this.t.push(P[j][0] / 4, P[j][1] / 4); }
    }
    quad(a, b, c, d, h) { this.tri(a, b, c, h); this.tri(a, c, d, h); }
    poly(P, h) {
      const v = P.map((p) => new THREE.Vector2(p[0], p[1]));
      if (v.length > 3 && v[0].distanceTo(v[v.length - 1]) < 0.2) v.pop();
      for (const t of THREE.ShapeUtils.triangulateShape(v, [])) this.tri(...t.map((i) => [v[i].x, v[i].y]), h);
    }
    maille(m) {
      if (!this.p.length) return null;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2));
      g.computeVertexNormals();
      const o = new THREE.Mesh(g, m);
      o.receiveShadow = true;
      return o;
    }
  }

  const m4 = new THREE.Matrix4();
  const d4 = new THREE.Matrix4();
  const q4 = new THREE.Quaternion();
  const e4 = new THREE.Euler();
  const p3 = new THREE.Vector3();
  const UN = new THREE.Vector3(1, 1, 1);
  const pose = (x, y, z, cap) => m4.compose(p3.set(x, y, z), q4.setFromAxisAngle(UP, cap), UN);
  const beton = usure(new THREE.MeshStandardMaterial({ color: '#85827a', roughness: 0.92, side: THREE.DoubleSide }), 3);
  const pierre = new THREE.MeshStandardMaterial({ color: '#b3b3ad', roughness: 0.9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
  const talusM = Object.assign(decor.talus.clone(), { side: THREE.DoubleSide, defines: { ...decor.talus.defines }, onBeforeCompile: decor.talus.onBeforeCompile, customProgramCacheKey: decor.talus.customProgramCacheKey });
  const bois = '#7c5836', fer = '#3a3f44', verre = '#66737a', mat = '#4d5459';
  const G = {
    lampe: merge([cyl(0.06, 0.1, 6.2, 0, 3.1, 0, mat, 5), box(1.5, 0.07, 0.07, 0.7, 6.2, 0, mat), box(0.62, 0.1, 0.24, 1.5, 6.17, 0, '#b9bec0'), box(0.5, 0.02, 0.18, 1.5, 6.11, 0, '#fff7d8')]),
    banc: merge([box(1.8, 0.06, 0.45, 0, 0.45, 0, bois), box(1.8, 0.35, 0.05, 0, 0.72, -0.22, bois), box(0.06, 0.45, 0.4, -0.7, 0.22, 0, fer), box(0.06, 0.45, 0.4, 0.7, 0.22, 0, fer)]),
    arceau: merge([box(0.05, 0.8, 0.05, -0.35, 0.4, 0, '#a9afb3'), box(0.05, 0.8, 0.05, 0.35, 0.4, 0, '#a9afb3'), box(0.75, 0.05, 0.05, 0, 0.8, 0, '#a9afb3')]),
    bus: merge([cyl(0.04, 0.04, 2.7, 0, 1.35, 0, '#50565b', 5), box(0.5, 0.55, 0.05, 0, 2.5, 0, '#f2c300'), box(0.36, 0.2, 0.06, 0, 2.56, 0, '#22262b'), box(0.4, 0.6, 0.04, 0, 1.4, 0.04, '#e9ecee')]),
    abri: merge([box(3.6, 0.1, 1.5, 0, 2.4, 0, mat), box(0.08, 2.4, 0.08, -1.7, 1.2, -0.65, mat), box(0.08, 2.4, 0.08, 1.7, 1.2, -0.65, mat), box(3.4, 1.7, 0.04, 0, 1.35, -0.66, verre), box(0.04, 1.7, 1.2, -1.7, 1.35, 0, verre), box(2.4, 0.06, 0.4, 0, 0.5, -0.4, bois)]),
    poubelle: merge([cyl(0.2, 0.18, 0.75, 0, 0.6, 0, '#3f5248', 8), cyl(0.22, 0.22, 0.05, 0, 1, 0, '#23282b', 8), cyl(0.04, 0.04, 0.4, 0, 0.15, 0, fer, 5)]),
    bac: merge([box(1.1, 0.5, 1.1, 0, 0.25, 0, '#6b655c'), cyl(0.5, 0.42, 0.45, 0, 0.7, 0, '#4b6b33', 7), ...[[-0.25, 0.2, '#c9435a'], [0.2, 0.28, '#e8c53a'], [0.1, -0.28, '#d9d9e6'], [-0.2, -0.2, '#c9435a']].map(([x, z, c]) => cyl(0.14, 0.1, 0.16, x, 0.95, z, c, 5))]),
    borne: merge([cyl(0.07, 0.08, 0.95, 0, 0.47, 0, '#3a3f44', 6), cyl(0.075, 0.075, 0.08, 0, 0.8, 0, '#e9ecee', 6)]),
    poste: merge([box(0.45, 0.6, 0.32, 0, 1.15, 0, '#c8201f'), cyl(0.05, 0.05, 0.9, 0, 0.45, 0, fer, 5), box(0.3, 0.03, 0.02, 0, 1.3, 0.17, '#2b0a0a')]), // boîte aux lettres rouge
    bulle: merge([cyl(0.75, 0.8, 1.35, 0, 0.7, 0, '#2f6b3c', 9), cyl(0.3, 0.75, 0.35, 0, 1.55, 0, '#2a5f36', 9), cyl(0.16, 0.16, 0.05, 0.62, 1.25, 0, '#16191b', 6)]),
    armoire: merge([box(1.1, 1.25, 0.4, 0, 0.62, 0, '#a8aba4'), box(0.02, 1.1, 0.02, 0, 0.62, 0.21, '#70746e'), box(1.2, 0.06, 0.48, 0, 1.28, 0, '#8e918a')]),
    // panneaux belges, face vers +x : priorité à céder, passage piéton, zone 30, stationnement
    cedez: panneau([[3, 0.5, '#c4161c', Math.PI / 6 + Math.PI], [3, 0.33, '#f4f4f0', Math.PI / 6 + Math.PI]]),
    pieton: panneau([[4, 0.42, '#1f55a5', Math.PI / 4], [3, 0.27, '#f4f4f0', Math.PI / 2], [4, 0.07, '#15171a', 0]]),
    trente: panneau([[18, 0.33, '#c4161c', 0], [18, 0.245, '#f4f4f0', 0]], [[-0.07, 0.11], [0.07, 0.11]]),
    parc: panneau([[4, 0.42, '#1f55a5', Math.PI / 4]], [[-0.05, 0.05]], '#f4f4f0'),
    feu: merge([cyl(0.06, 0.06, 2.5, 0, 1.25, 0, '#3b4045', 6), box(0.3, 0.9, 0.25, 0, 2.75, 0, '#15171a')]),
  };
  // couches : [côtés, rayon, couleur, angle] ; traits : barres verticales (chiffres stylisés)
  function panneau(couches, traits = [], teinte = '#15171a') {
    const P = [cyl(0.03, 0.03, 2.6, -0.04, 1.3, 0, '#9aa0a4', 5)];
    couches.forEach(([n, r, c, a], i) => { const g = cyl(r, r, i ? 0.012 : 0.03, 0, 0, 0, c, n); g.rotateY(a); g.rotateX(Math.PI / 2); g.rotateY(Math.PI / 2); P.push(g.translate(0.012 * i, 2.35, 0)); });
    for (const [z, w] of traits) P.push(box(0.01, 0.26, w, 0.012 * couches.length + 0.01, 2.35, z, teinte));
    return merge(P);
  }
  const HAIE = (t, l, r) => (t === 0 ? box(l, 1.5, 0.8, 0, 0.7, 0, r < 0.35 ? '#5b4b3a' : r < 0.7 ? '#3f4c2c' : '#4a5233')
    : t === 1 ? merge([box(l, 1.9, 0.24, 0, 0.8, 0, '#9a6a52'), box(l, 0.07, 0.32, 0, 1.78, 0, '#85827a')])
      : merge([...[0.15, 0.75, 1.4].map((y) => box(l, 0.05, 0.04, 0, y, 0, '#59615c')), box(0.06, 1.5, 0.06, 0, 0.75, 0, '#59615c')]));

  function construire(st, si) {
    if (!data[st.name]) return;
    const D = { ...VIDE, ...data[st.name] };
    const libre = !!data[st.name].u; // tronçon de pleine voie
    const habite = (x, z) => { if (!libre) return true; track.locate(x, z, L); return track.landAt(L.u, L.lat) === line.classes.residential; };
    const habitee = (r) => r.g.filter((p) => habite(p[0], p[1])).length * 3 >= r.g.length; // rue en zone habitée sur un tiers au moins
    const ce = (D.o[1] - O.lon) * KX - O.e;
    const cn = (D.o[0] - O.lat) * 110540 - O.n;
    const rnd = graine(900 + si * 17);
    const W = (a, b) => { const e = ce + a / 10, n = cn + b / 10; return [e * fn - n * fe, -(e * fe + n * fn)]; };
    const milieu = libre ? track.locate(...W(0, 0), L).u : 0, moitie = libre ? (D.u[1] - D.u[0]) / 2 : 0; // valable dans les deux sens
    const suite = (A) => { const o = []; for (let i = 0; i < A.length; i += 2) o.push(W(A[i], A[i + 1])); return o; };
    // angle autour de y (x local vers la direction donnée)
    const cap = (a) => { const e = Math.cos(a / 100), n = Math.sin(a / 100); return Math.atan2(e * fe + n * fn, e * fn - n * fe); };
    const repere = (x, z, c) => { const ux = Math.cos(c), uz = -Math.sin(c); return (a, b) => [x + ux * a - uz * b, z + uz * a + ux * b]; }; // a : le long, b : à droite
    const g = new THREE.Group();
    const rue = new Nappe(), park = new Nappe(), trot = new Nappe(), marq = new Nappe();
    const bordure = new Nappe();
    const objets = [], garees = [], velos = [], arbres = [], feux = [];
    const cases = new Set(); // cases de 4 m occupées : pas d'arbre inventé dessus
    const reverbere = (x, z, c) => { add(G.lampe, x, z, c); lampe(x + Math.cos(c) * 1.5, haut(x, z) + 6.05, z - Math.sin(c) * 1.5, { rayon: 17 }); };
    const add = (geo, x, z, c = 0) => { if (low && geo !== G.lampe && sol.distVoie(x, z) > 40) return; objets.push(geo.clone().applyMatrix4(pose(x, haut(x, z) + pave(x, z), z, c))); }; // tablette : petits objets près de la voie seulement
    const pleins = new Set(); // idem, sans les rues : places, parkings, accès
    const note = (x, z, r = 3, c = pleins) => { for (let i = -r; i <= r; i += 3) for (let j = -r; j <= r; j += 3) { const k = `${Math.round((x + i) / 4)},${Math.round((z + j) / 4)}`; cases.add(k); c?.add(k); } };

    for (const p of D.places) {
      const P = suite(p);
      if (P.some(([x, z]) => pris(x, z, 1))) continue;
      trot.poly(P, H.place);
      for (const [x, z] of P) note(x, z);
    }

    // --- Rues : ruban, coupé aux voies ferrées et aux quais
    const rues = D.rues.map(([t, w, f, sens, X, pts, dp, ds]) => ({ t: TYPE[t], w: w / 10, pont: f & 1, rail: f & 8, sens, x: X, g: suite(pts), dp: dp || null, ds }));
    const dur = new Nappe(), talus = new Nappe(); // béton des ponts, herbe des remblais
    // hauteur d'une rampe à d mètres du pont : départ arrondi, puis 5,5 %
    const rampe = (d) => decor.hautPont - (d < 20 ? (0.055 * d * d) / 40 : 0.055 * (d - 10));
    const trous = []; // tronçons de rue creusés sous les rails
    const leves = []; // tronçons surélevés ou creusés : x, z, hauteur aux deux bouts, demi-largeur, cadre, creusé
    const haut = (x, z) => {
      let m = 1e9, y = null, sous = false;
      for (const s of leves) {
        if (x < s[7] || x > s[8] || z < s[9] || z > s[10]) continue;
        const X = s[3] - s[0], Z = s[4] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * X + (z - s[1]) * Z) / (X * X + Z * Z || 1)));
        const d = Math.hypot(s[0] + X * t - x, s[1] + Z * t - z);
        if (d < s[6] && d < m) { m = d; y = s[2] + (s[5] - s[2]) * t; sous = s[11]; }
      }
      const g = sol.hauteur(x, z);
      if (y === null && PN.proche(x, z)) { const p = PN.haut(x, z); return p === null ? g : Math.max(p, g); }
      return y === null ? g : sous ? y : Math.max(y, g);
    };
    { // peinture au sol posée sur les rampes
      const q0 = marq.quad.bind(marq), t0 = marq.tri.bind(marq);
      const leve = (P) => P.some((p) => haut(p[0], p[1]) > sol.hauteur(p[0], p[1]) + 0.03);
      marq.quad = (a, b, c, d, y) => (leaves(a, b, c, d) ? marq.libre([a, b, c, d], [a, b, c, d].map((p) => haut(p[0], p[1]) + y)) : q0(a, b, c, d, y));
      const leaves = (...P) => leves.length > 0 && leve(P);
      marq.tri = (a, b, c, y, n = 0) => (!n && leaves(a, b, c) ? marq.libre([a, b, c, c], [a, b, c, c].map((p) => haut(p[0], p[1]) + y)) : t0(a, b, c, y, n));
    }
    // béton et talus : ce qui entrerait dans le gabarit d'une voie est découpé, par petits morceaux
    for (const n of [dur, talus]) {
      const l0 = n.libre.bind(n);
      const dedans = (p, y) => y > 0.75 && y < 5.6 && pris(p[0], p[1], 0.35);
      n.libre = (Q, H4) => {
        const at = (s, t) => { const k = [(1 - s) * (1 - t), s * (1 - t), s * t, (1 - s) * t]; return [[0, 1].map((d) => Q[0][d] * k[0] + Q[1][d] * k[1] + Q[2][d] * k[2] + Q[3][d] * k[3]), H4[0] * k[0] + H4[1] * k[1] + H4[2] * k[2] + H4[3] * k[3]]; };
        if (Math.max(...H4) < 0.75 || Math.min(...H4) > 5.6) return l0(Q, H4);
        const N = 8, G = [];
        let mal = false;
        for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const c = at(i / N, j / N), d = dedans(...c); G.push([c, d]); mal = mal || d; }
        if (!mal) return l0(Q, H4);
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const C = [G[i * (N + 1) + j], G[(i + 1) * (N + 1) + j], G[(i + 1) * (N + 1) + j + 1], G[i * (N + 1) + j + 1]]; if (!C.some((c) => c[1])) l0(C.map((c) => c[0][0]), C.map((c) => c[0][1])); }
      };
    }
    const mur = (n, p, q, ya, yb, yc, yd) => {
      if (Math.min(ya, yb, yc, yd) < 5.6 && Math.max(ya, yb, yc, yd) > 0.75) for (let k = 0; k <= 12; k++) if (pris(p[0] + ((q[0] - p[0]) * k) / 12, p[1] + ((q[1] - p[1]) * k) / 12, 0.35)) return;
 n.p.push(p[0], ya, p[1], q[0], yb, q[1], q[0], yc, q[1], p[0], ya, p[1], q[0], yc, q[1], p[0], yd, p[1]); for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) n.t.push(u, v); };
    const noeuds = new Map();
    const larges = (r) => (/primary|secondary|tertiary|residential|unclassified/.test(r.t) && habitee(r) && r.w > 4 ? (r.t === 'residential' ? 1.6 : 2) : 0); // trottoir
    for (const r of rues) { r.tr = larges(r); for (let i = 1; i < r.g.length; i++) tronc(r.g[i - 1], r.g[i], r.w / 2, r.tr, r); }
    for (const r of rues) if (!r.pont && !r.ds && !r.dp && r.t !== 'service' && r.t !== 'pedestrian') PN.croiser(r);
    // passage sans rue dans le relevé : c'est un chemin de champs, étroit, qui serpente un peu
    if (libre) for (const u of PN.u0) if (Math.abs(u - milieu) < moitie && !PN.liste.some((c) => c.u === u)) {
      const f = {}, r = { t: 'chemin', w: 3.4, pont: 0, rail: 0, sens: 0, x: [], g: [], dp: null, ds: null, tr: 0 };
      track.frame(u, f);
      for (let l = -150; l <= 150; l += 15) { const e = Math.max(0, Math.abs(l) - 30) ** 1.5 * 0.018 * Math.sin(l * 0.035 + u); r.g.push([f.x + f.rx * l + f.fx * e, f.z + f.rz * l + f.fz * e]); }
      for (let i = 1; i < r.g.length; i++) tronc(r.g[i - 1], r.g[i], r.w / 2, 0, r);
      rues.push(r); PN.croiser(r);
    }
    PN.finir(rues);
    const cle = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
    for (const r of rues) {
      if (r.pont && !r.dp && r.g.length > 1 && r.g.some((p) => sol.hauteur(p[0], p[1]) < -30)) continue;
      if (r.ds) { // couloir d'une gare : dessiné par gares.js
        const i = r.ds.indexOf(Math.min(...r.ds)); track.locate(...r.g[i], L);
        if (Math.abs(L.lat) < 14 && couloirs.some((u) => Math.abs(u - L.u) < 12)) continue;
      }
      const croix = r.x.map((i) => r.g[i]);
      const E = []; // points tous les 5 m au plus : x, z, distance
      const Y = []; // hauteur imposée (pont, rampe, passage à niveau) ou null
      const T = []; // hauteur de la rue creusée sous les rails ou null
      const pn = []; // point sur un passage à niveau
      let s = 0;
      for (let i = 1; i < r.g.length; i++) {
        const [ax, az] = r.g[i - 1], [bx, bz] = r.g[i];
        const d = Math.hypot(bx - ax, bz - az);
        const coupes = [0]; // un point tous les 5 m, tous les 1,2 m près d'un passage à niveau
        for (let t = 0; t < d - 0.01;) { t = Math.min(d, t + (r.t !== 'service' && PN.proche(ax + ((bx - ax) * t) / d, az + ((bz - az) * t) / d, 32) ? 1.2 : 5)); if (d - t < 0.4) t = d; coupes.push(t); }
        const n = d || 1;
        for (const k of i === 1 ? coupes : coupes.slice(1)) {
          const q = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n, s + k];
          E.push(q);
          let y = null, creuse = null, passe = false;
          const gh = sol.hauteur(q[0], q[1]);
          if (r.dp) {
            const D2 = r.rail ? 0 : Math.min(r.dp[i - 1] / 10 + k, r.dp[i] / 10 + d - k);
            const v = rampe(D2);
            if (v > gh + 0.03) y = v;
          }
          if (r.ds) { // sous les rails : 4,3 m libres, puis rampe de 7 %
            const e = Math.min(r.ds[i - 1] / 10 + k, r.ds[i] / 10 + d - k);
            const v = e < 12 ? -5.9 + 0.0029 * e * e : -5.48 + 0.07 * (e - 12);
            if (v < gh - 0.05) creuse = v;
          }
          if (y === null && creuse === null && r.t !== 'service' && r.t !== 'pedestrian') {
            const v = PN.proche(q[0], q[1]) ? PN.haut(q[0], q[1]) : null;
            if (v !== null) { y = Math.max(v, gh); passe = true; }
          }
          Y.push(y); T.push(creuse); pn.push(passe);
        }
        s += d;
      }
      const N = E.map((p, i) => { const a = E[Math.max(0, i - 1)], b = E[Math.min(E.length - 1, i + 1)]; const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; });
      const libreSol = E.map((p, i) => T[i] === null && !pris(p[0], p[1], r.w / 2 + 0.4) && !surBat(p[0], p[1], 1.5));
      const ok = E.map((p, i) => T[i] === null && (libreSol[i] || (Y[i] !== null && (Y[i] > 5.6 || !r.dp))));
      const auto = E.map((p, i) => libreSol[i] || T[i] !== null || pn[i] || (Y[i] !== null && Y[i] > 5.6)); // où les voitures peuvent rouler
      const route = /primary|secondary|tertiary|residential|unclassified|motorway|trunk/.test(r.t), rapide = /motorway|trunk/.test(r.t);
      const bati = habitee(r);
      const pieton = r.t === 'pedestrian';
      const tr = r.tr;
      const h = r.w / 2;
      const bord = (i, a) => [E[i][0] + N[i][0] * a, E[i][1] + N[i][1] * a];
      const bande = (nappe, i, a, b, y) => {
        const P = [bord(i - 1, a), bord(i, a), bord(i, b), bord(i - 1, b)];
        if (Y[i] === null && Y[i - 1] === null) nappe.quad(...P, y);
        else if (pn[i] || pn[i - 1]) { // près des rails : chaque coin à sa hauteur, dalles entre les rails
          const c = PN.liste.find((q) => q.rs.includes(r)), sur = (p) => Math.max(PN.haut(p[0], p[1]) ?? -1e9, sol.hauteur(p[0], p[1])) + y;
          if (c) PN.decouper(c, P, (q) => nappe.eventail(q, q.map(sur)), (q) => dur.eventail(q, q.map(() => DALLE))); else nappe.libre(P, P.map(sur));
        } else nappe.libre(P, [i - 1, i, i, i - 1].map((j, k) => (Y[j] ?? sol.hauteur(P[k][0], P[k][1])) + y));
      };
      if (r.rail) { const m = E.map((p) => { track.locate(p[0], p[1], L); return [Math.abs(L.lat), L.u]; }).sort((a, b) => a[0] - b[0])[0]; if (m[0] < 10) reel.faits.push(m[1]); }
      let pile = 0;
      if (T.some((y) => y !== null)) { // rue creusée : dessinée par creux.js
        const R = h + tr + 0.35, sec = (i) => ({ g: bord(i, -R), d: bord(i, R), y: T[i] ?? sol.hauteur(E[i][0], E[i][1]) + 0.03 });
        for (let i = 1; i < E.length; i++) if (T[i] !== null || T[i - 1] !== null) {
          const A = E[i - 1], Z = E[i], a = sec(i - 1), b = sec(i);
          leves.push([A[0], A[1], a.y - H.rue, Z[0], Z[1], b.y - H.rue, R, Math.min(A[0], Z[0]) - 8, Math.max(A[0], Z[0]) + 8, Math.min(A[1], Z[1]) - 8, Math.max(A[1], Z[1]) + 8, true]);
          trous.push({ r, A, Z, a, b, R });
        }
      }
      if (r.pont && !r.dp && !r.ds) for (let i = 1; i < E.length; i++) { // petit pont sur l'eau : parapets
        for (const k of [-1, 1]) for (const e of [0, 0.22]) {
          const p = bord(i - 1, k * (h + tr + e)), q = bord(i, k * (h + tr + e)), a = sol.hauteur(...p), b = sol.hauteur(...q);
          if (pris(...p, 1) || pris(...q, 1)) continue;
          mur(dur, p, q, a + 0.95, b + 0.95, b - 0.9, a - 0.9);
          if (!e) { const p2 = bord(i - 1, k * (h + tr + 0.22)), q2 = bord(i, k * (h + tr + 0.22)); dur.libre([p, q, q2, p2], [a + 0.95, b + 0.95, b + 0.95, a + 0.95]); }
        }
      }
      // appui parallèle aux voies (pile ou culée), jamais à moins de 2,6 m de l'axe d'une voie ; null s'il n'y a pas la place
      const appui = (j, R) => {
        const [x, z] = E[j], F = {};
        track.locate(x, z, L);
        track.frame(L.u, F);
        const c = N[j][0] * F.fx + N[j][1] * F.fz, long = Math.abs(c) > 0.4 && Math.abs(L.lat) < 60;
        const d = long ? [F.fx / c, F.fz / c] : N[j], l = R - 0.35, pts = [];
        for (let k = 0; k <= 8; k++) { const s = (k / 4 - 1) * l; pts.push([x + d[0] * s, z + d[1] * s]); }
        return pts.some((p) => pris(p[0], p[1], 0.9)) ? null : pts;
      };
      let avant = false;
      for (let i = 1; i < E.length; i++) { // ponts et remblais
        const y0 = Y[i - 1], y1 = Y[i];
        if (!r.dp || (y0 === null && y1 === null)) continue;
        const A = E[i - 1], Z = E[i], R = h + tr + 0.5, sy = (j) => Y[j] ?? sol.hauteur(E[j][0], E[j][1]);
        const a = sy(i - 1), b = sy(i);
        leves.push([A[0], A[1], a, Z[0], Z[1], b, R + 0.4, Math.min(A[0], Z[0]) - 8, Math.max(A[0], Z[0]) + 8, Math.min(A[1], Z[1]) - 8, Math.max(A[1], Z[1]) + 8]);
        // un remblai qui toucherait une voie devient tablier
        const pont = r.pont || (Math.min(a, b) > 6.2 && [-R, -R / 2, 0, R / 2, R].some((k) => pris(...bord(i - 1, k), 1.6) || pris(...bord(i, k), 1.6)));
        if (pont) {
          for (const k of [-R, R]) {
            const p = bord(i - 1, k), q = bord(i, k), k2 = k - Math.sign(k) * 0.25, p2 = bord(i - 1, k2), q2 = bord(i, k2);
            mur(dur, p, q, a + 1, b + 1, b - 1.05, a - 1.05); mur(dur, p2, q2, a + 1, b + 1, b, a);
            dur.libre([p, q, q2, p2], [a + 1, b + 1, b + 1, a + 1]);
          }
          dur.libre([bord(i - 1, -R), bord(i, -R), bord(i, R), bord(i - 1, R)], [a - 1.05, b - 1.05, b - 1.05, a - 1.05]);
          dur.libre([bord(i - 1, -R), bord(i, -R), bord(i, R), bord(i - 1, R)], [a + 0.03, b + 0.03, b + 0.03, a + 0.03]);
          // culée à chaque bout, pile là où aucune voie ne passe
          pile += Math.hypot(Z[0] - A[0], Z[1] - A[1]);
          const culees = [(r.pont ? i === 1 : !avant) ? i - 1 : -1, r.pont && i === E.length - 1 ? i : -1].filter((j) => j >= 0);
          for (const j of culees) {
            const p = appui(j, R);
            if (!p) continue;
            pile = 0;
            const g0 = sol.hauteur(E[j][0], E[j][1]) - 1.5, l = Math.hypot(p[8][0] - p[0][0], p[8][1] - p[0][1]) || 1, e = [(-(p[8][1] - p[0][1]) / l) * 0.4, ((p[8][0] - p[0][0]) / l) * 0.4];
            const C = [p[0], p[8]].flatMap((q) => [[q[0] + e[0], q[1] + e[1]], [q[0] - e[0], q[1] - e[1]]]);
            for (const [m, n] of [[0, 2], [1, 3], [0, 1], [2, 3]]) mur(dur, C[m], C[n], sy(j) - 1, sy(j) - 1, g0, g0);
            { // tags sur la face tournée vers la voie
              const s = sol.distVoie((C[0][0] + C[2][0]) / 2, (C[0][1] + C[2][1]) / 2) < sol.distVoie((C[1][0] + C[3][0]) / 2, (C[1][1] + C[3][1]) / 2) ? 0 : 1, a0 = C[s], b0 = C[s + 2], nx = (e[0] / 0.4) * (s ? -1 : 1), nz = (e[1] / 0.4) * (s ? -1 : 1);
              for (let t = 0.4 + hash2(Math.round(a0[0]), 3) * 2, q = 0; t < l - 2.5; q++) {
                const h = hash2(Math.round(a0[0] + t * 7), Math.round(a0[1])), w = 1.7 + h * 2.6;
                if (h > 0.3 && t + w < l) { const g = (t + w / 2) / l; noter('c' + Math.round(a0[0]) + ',' + Math.round(a0[1]) + ',' + q, { x: a0[0] + (b0[0] - a0[0]) * g, y: g0 + 1.75 + h * 0.4, z: a0[1] + (b0[1] - a0[1]) * g, nx, nz, w, h: w * 0.8, k: Math.floor(h * 997) }); }
                t += w + 0.3 + h * 2.5;
              }
            }
          }
          const p = !culees.length && pile > 13 && E[E.length - 1][2] - Z[2] > 8 ? appui(i, R) : null;
          if (p) { // pile : fûts ronds et chevêtre
            pile = 0;
            const l = Math.hypot(p[8][0] - p[0][0], p[8][1] - p[0][1]), g0 = sol.hauteur(E[i][0], E[i][1]) - 0.6, y = sy(i) - 1.05, n = Math.max(2, Math.round(l / 5) + 1);
            for (let k = 0; k < n; k++) { const t = 0.08 + (0.84 * k) / (n - 1), c = [p[0][0] + (p[8][0] - p[0][0]) * t, p[0][1] + (p[8][1] - p[0][1]) * t]; if (pris(c[0], c[1], 0.7)) continue; objets.push(cyl(0.45, 0.45, y - g0, 0, 0, 0, '#9b978d', 10).translate(c[0], (y + g0) / 2, c[1])); }
            objets.push(box(l, 0.75, 1.05, 0, 0, 0, '#a39f95').applyMatrix4(pose((p[0][0] + p[8][0]) / 2, y - 0.37, (p[0][1] + p[8][1]) / 2, Math.atan2(-(p[8][1] - p[0][1]), p[8][0] - p[0][0]))));
          }
        } else {
          const pied = (j, k) => { const y = sy(j); let e = (y - sol.hauteur(...bord(j, k * R))) * 1.5; for (let t = 0.4; t < e + 0.8; t += 0.5) if (dansBat(...bord(j, k * (R + t)), 0.3) >= 0) { e = t - 0.9; break; } const f = bord(j, k * (R + Math.max(0.2, e))); return pris(f[0], f[1], 0.6) ? bord(j, k * (R + 0.2)) : f; };
          // bout du remblai contre le pont : mur en aile
          for (const j of [i === 1 || avant ? i - 1 : -1, i === E.length - 1 ? i : -1]) if (j >= 0 && sy(j) > 3.5) { const g = pied(j, -1), d = pied(j, 1); dur.libre([bord(j, -R), bord(j, R), d, g], [sy(j), sy(j), sol.hauteur(...d) - 0.3, sol.hauteur(...g) - 0.3]); }
          for (const k of [-1, 1]) {
          const p = bord(i - 1, k * R), q = bord(i, k * R);
          const f0 = pied(i - 1, k), f1 = pied(i, k);
          // pied bloqué par une voie : mur de soutènement au lieu d'un talus vertical
          const raide = Math.hypot(f0[0] - p[0], f0[1] - p[1]) < (a - sol.hauteur(...f0)) * 0.6 && a > 1.5;
          (raide ? dur : talus).libre([p, q, f1, f0], [a + 0.02, b + 0.02, sol.hauteur(...f1) - 0.3, sol.hauteur(...f0) - 0.3]);
          talus.libre([bord(i - 1, k * (h + tr - 0.1)), bord(i, k * (h + tr - 0.1)), q, p], [a + 0.04, b + 0.04, b + 0.02, a + 0.02]);
          note(...f0); note(...f1); note(...p);
          }
        }
        if (!r.pont && avant && !pont) { // fin du tablier prolongé : culée
          const p = appui(i - 1, R);
          if (p) { const g0 = sol.hauteur(...A) - 1.5; mur(dur, p[0], p[8], a - 1, a - 1, g0, g0); }
        }
        avant = pont;
      }
      // flancs de la rue près des rails : bordure de béton contre le ballast, talus d'herbe ensuite
      const croise = PN.liste.find((c) => c.rs.includes(r));
      if (croise) {
        const R = h + tr, base = (p) => Math.max(PN.haut(p[0], p[1]) ?? -1e9, sol.hauteur(p[0], p[1])) + H.rue;
        for (let i = 1; i < E.length; i++) if ((pn[i] || pn[i - 1]) && ok[i] && ok[i - 1]) for (const k of [-1, 1]) {
          const p = bord(i - 1, k * R), q = bord(i, k * R), a = base(p), b = base(q), l = PN.lat(bord(i, k * R));
          if (l > croise.g0 - 4.5 && l < croise.g1 + 4.5) { mur(dur, p, q, a, b, b - 0.75, a - 0.75); continue; }
          const pied = (j, y) => { const g = sol.hauteur(...bord(j, k * R)), e = Math.max(0.05, (y - g) * 1.6); return bord(j, k * (R + e)); }, f0 = pied(i - 1, a), f1 = pied(i, b);
          if (a - sol.hauteur(...p) > 0.1 || b - sol.hauteur(...q) > 0.1) talus.libre([p, q, f1, f0], [a - 0.01, b - 0.01, sol.hauteur(...f1) - 0.08, sol.hauteur(...f0) - 0.08]);
        }
        // ligne d'arrêt devant chaque barrière
        for (const q of croise.cotes) {
          const c = croise, O = q.o, D = [O[1], -O[0]], P = (t, e) => [q.x + O[0] * t + D[0] * e, q.z + O[1] * t + D[1] * e], t = 2.1;
          const Y = (p) => { // hauteur de la chaussée telle qu'elle est dessinée, d'un bord à l'autre
            let m = 1e9, y = 0;
            for (let i = 1; i < E.length; i++) {
              const X = E[i][0] - E[i - 1][0], Z = E[i][1] - E[i - 1][1], w = Math.max(0, Math.min(1, ((p[0] - E[i - 1][0]) * X + (p[1] - E[i - 1][1]) * Z) / (X * X + Z * Z || 1))), x = p[0] - E[i - 1][0] - X * w, z = p[1] - E[i - 1][1] - Z * w, d = Math.hypot(x, z);
              if (d >= m) continue;
              const e = Math.max(-1, Math.min(1, (x * N[i][0] + z * N[i][1]) / h)), cote = (j) => ((1 - e) * base(bord(j, -h)) + (1 + e) * base(bord(j, h))) / 2;
              m = d; y = cote(i - 1) * (1 - w) + cote(i) * w;
            }
            return y + 0.035;
          };
          const e0 = q.dedans > 0 ? 0.1 : 0.1 - c.h, n = Math.ceil((c.h - 0.15 - e0) / 0.5), pas = (c.h - 0.15 - e0) / n;
          if (PN.distAxe({ axe: E }, ...P(t + 0.15, 0)) < 0.4) for (let i = 0; i < n; i++) { const C = [P(t, e0 + i * pas), P(t + 0.3, e0 + i * pas), P(t + 0.3, e0 + (i + 1) * pas), P(t, e0 + (i + 1) * pas)]; marq.libre(C, C.map(Y)); }
        }
      }
      // trottoirs relevés, bordure de pierre, abaissés aux croisements
      if (tr) for (const k of [-1, 1]) {
        const S = [];
        for (let i = 1; i < E.length; i++) {
          if (!ok[i] || !ok[i - 1]) { S.push(null); continue; }
          const n = Math.max(1, Math.round((E[i][2] - E[i - 1][2]) / (low ? 4 : 1.7))), plat = Y[i] !== null || Y[i - 1] !== null;
          for (let j = 0; j < n; j++) {
            const P = (t, e) => { const a = bord(i - 1, k * e), b = bord(i, k * e); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }, t0 = j / n, t1 = (j + 1) / n, c = P((t0 + t1) / 2, h + tr / 2);
            S.push({ P, t0, t1, i, plat, haut: !plat && auBord(...c, r) > tr / 2 + 0.2 && !croix.some((q) => Math.hypot(q[0] - c[0], q[1] - c[1]) < h + tr / 2 + 0.7) });
          }
        }
        S.forEach((s, j) => {
          if (!s) return;
          if (s.plat) { if (!s.t0) { const mord = [0, 0.5, 1].some((t) => [h, h + tr / 2, h + tr].some((e) => auBord(...s.P(t * s.t1, e), r) < 0)); bande(trot, s.i, k * (h - 0.1), k * (h + tr), H.rue + (mord ? -0.04 : 0.02)); } return; } // sous la chaussée d'une autre rue qui se détache là
          const y = (v) => (s.haut && v?.haut ? H.trottoir : H.rue + 0.012), y0 = y(S[j - 1]), y1 = y(S[j + 1]), q = [h, h + 0.14, h + tr].map((e) => [s.P(s.t0, e), s.P(s.t1, e)]);
          if (!s.haut && auBord(...s.P((s.t0 + s.t1) / 2, h + tr / 2), r) < 0) return; // chaussée d'une autre rue
          const Y4 = (A, C, d = 0) => [A[0], A[1], C[1], C[0]].map((p, m) => sol.hauteur(p[0], p[1]) + (m === 0 || m === 3 ? y0 : y1) + d);
          trot.libre([q[1][0], q[1][1], q[2][1], q[2][0]], Y4(q[1], q[2]));
          bordure.libre([q[0][0], q[0][1], q[1][1], q[1][0]], Y4(q[0], q[1], 0.005));
          const g0 = sol.hauteur(...q[0][0]), g1 = sol.hauteur(...q[0][1]);
          mur(bordure, q[0][0], q[0][1], g0, g1, g1 + y1 + 0.005, g0 + y0 + 0.005);
          if (s.haut && !low) mur(bordure, q[2][0], q[2][1], g0 - 0.1, g1 - 0.1, sol.hauteur(...q[2][1]) + y1, sol.hauteur(...q[2][0]) + y0);
          if (s.haut) daller(q[0][0], q[0][1], q[2][1]);
        });
      }
      const loin = (x, z, d) => croix.every((c) => Math.hypot(c[0] - x, c[1] - z) > d);
      let f = 14, cote = 1;
      for (let i = 1; i < E.length; i++) {
        if (!ok[i] || !ok[i - 1]) continue;
        bande(pieton ? trot : rue, i, -h, h, pieton ? H.place : H.rue);
        note(E[i][0], E[i][1], h + tr > 3 ? 6 : 3, null);
        // ligne axiale en tirets, interrompue aux croisements
        const p = E[i - 1], q = E[i], d = q[2] - p[2];
        if (rapide) for (const k of [-1, 1]) { const y = H.marque, e = k * (h - 0.35), P = [bord(i - 1, e - 0.08), bord(i, e - 0.08), bord(i, e + 0.08), bord(i - 1, e + 0.08)]; marq.quad(...P, y); }
        if (route && r.w >= 6 && (!r.sens || rapide) && d > 1 && Math.floor(p[2] / 5) % 2 === 0 && loin(p[0], p[1], 9) && !(pn[i] && (pris(p[0], p[1], 1) || pris(q[0], q[1], 1)))) {
          const t = Math.min(1, 3 / d), n = N[i], b = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], e = 0.06;
          marq.quad([p[0] + n[0] * e, p[1] + n[1] * e], [b[0] + n[0] * e, b[1] + n[1] * e], [b[0] - n[0] * e, b[1] - n[1] * e], [p[0] - n[0] * e, p[1] - n[1] * e], H.marque);
        }
        // lampadaires : positions réelles si OpenStreetMap les donne, sinon un tous les 32 m en alternance
        if (route && bati && !rapide && D.lampes.length < 12 && q[2] > f) {
          f += 32;
          cote = -cote;
          const [x, z] = bord(i, (h + 0.6) * cote);
          if (loin(x, z, 7) && !PN.proche(x, z, 18) && !pris(x, z, 1.5) && !surBat(x, z, 1)) reverbere(x, z, Math.atan2(N[i][1] * cote, -N[i][0] * cote));
        }
        // trottoirs habités : voitures garées à cheval, poubelles, bacs, armoires techniques
        if (tr && Y[i] === null && Y[i - 1] === null && loin(q[0], q[1], 13) && q[2] - p[2] > 2) {
          const v = rnd(), c = Math.atan2(-(q[1] - p[1]), q[0] - p[0]), [x, z] = bord(i, (h + 0.25) * (r.coteGare ||= rnd() < 0.5 ? 1 : -1)), [a, b] = bord(i, (h + tr - 0.45) * -r.coteGare);
          if (v < 0.34 && r.w > 4.5 && q[2] - (r.garee || 0) > 6 && !pris(x, z, 3.5) && !surBat(x, z, 3) && placeLibre(x, z, c)) { r.garee = q[2]; garees.push([x, z, c + (r.coteGare > 0 ? 0 : Math.PI), rnd(), rnd(), H.trottoir - 0.04]); }
          if (!pris(a, b, 1.5) && !surBat(a, b, 1) && auBord(a, b, r) > 0.8) { const w = rnd(); if (w < 0.035) add(G.poubelle, a, b, c); else if (w < 0.055) add(G.armoire, a, b, c + (r.coteGare > 0 ? 0 : Math.PI)); else if (w < 0.08 && r.t !== 'residential') add(G.bac, a, b, c); }
        }
      }
      // disque aux croisements et aux virages serrés : les rues se raccordent sans trou
      const virages = r.g.filter((p, i) => { if (!i || i === r.g.length - 1) return false; const a = r.g[i - 1], b = r.g[i + 1]; return Math.cos(Math.atan2(p[1] - a[1], p[0] - a[0]) - Math.atan2(b[1] - p[1], b[0] - p[0])) < 0.93; });
      if (!pieton) for (const p of [...croix, ...virages]) if (T.every((y) => y === null) && !pris(p[0], p[1], h + 0.6) || haut(p[0], p[1]) > 5.6) for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.2832, b = ((i + 1) / 8) * 6.2832, R = h + 0.5;
        const A = [p[0] + Math.cos(a) * R, p[1] + Math.sin(a) * R], C = [p[0] + Math.cos(b) * R, p[1] + Math.sin(b) * R], y = haut(p[0], p[1]);
        if (y > sol.hauteur(p[0], p[1]) + 0.03) rue.libre([p, A, C, C], [p, A, C, C].map((v) => (PN.proche(v[0], v[1]) ? haut(v[0], v[1]) : y) + H.rue + 0.004)); else rue.tri(p, A, C, H.rue + 0.004);
      }
      // panneaux : zone 30 à l'entrée des rues résidentielles, stationnement
      if (tr && E.length > 8 && !r.dp) for (const [i, k] of [[2, 1], [E.length - 3, -1]]) {
        const [x, z] = bord(i, (h + tr - 0.3) * k * -1), v = rnd();
        if (v < 0.45 && loin(x, z, 6) && !pris(x, z, 1.5) && !surBat(x, z, 1)) add(r.t === 'residential' && v < 0.3 ? G.trente : G.parc, x, z, Math.atan2(N[i][0] * -k, -N[i][1] * -k) + Math.PI);
      }
      // graphe de circulation : tronçons entre croisements
      if (!route) continue;
      const C = [0, ...r.x.filter((i) => i && i < r.g.length - 1), r.g.length - 1];
      for (let k = 1; k < C.length; k++) {
        const P = r.g.slice(C[k - 1], C[k] + 1);
        let l = 0;
        const S = P.map((p, i) => (i ? (l += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1])) : 0));
        if (l < 0.3 || E.some((p, i) => !auto[i] && P.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 12))) continue;
        const e = { P, S, l, tr, sens: r.sens, w: r.w, v: rapide ? 30 : r.t === 'residential' ? 8 : bati ? 12.5 : 19, pn: [], a: cle(P[0]), b: cle(P[P.length - 1]) };
        const q = [0, 0, 0]; // passages à niveau franchis : [début, fin, abscisse de la ligne]
        if (pn.some(Boolean)) for (let s = 0; s <= l; s += 1) {
          point(e, s, q);
          const c = PN.proche(q[0], q[1]), u = c?.u;
          if (!c || (([t, l]) => t > l + 1)(((t) => [Math.abs(t), c.cotes[t > 0 ? 0 : 1].recul])(PN.long(c, q[0], q[1]))) || PN.distAxe(c, q[0], q[1]) > c.h) continue; // entre les barrières
          const m = e.pn.find((v) => v[2] === u);
          if (m) m[1] = s; else e.pn.push([s, s, u]);
        }
        for (const n of [e.a, e.b]) { if (!noeuds.has(n)) noeuds.set(n, []); noeuds.get(n).push(e); }
      }
    }
    for (const t of trous) { // murs, ouverts là où une autre rue creusée rejoint celle-ci
      const ouvert = (k) => { const p = [(t.a[k][0] + t.b[k][0]) / 2, (t.a[k][1] + t.b[k][1]) / 2]; return trous.some((o) => { if (o.r === t.r) return false; const X = o.Z[0] - o.A[0], Z = o.Z[1] - o.A[1], s = Math.max(0, Math.min(1, ((p[0] - o.A[0]) * X + (p[1] - o.A[1]) * Z) / (X * X + Z * Z || 1))); return Math.hypot(o.A[0] + X * s - p[0], o.A[1] + Z * s - p[1]) < o.R - 0.15; }); };
      track.locate(t.A[0], t.A[1], L);
      creux.rue(L.u, t.a, t.b, !ouvert('g'), !ouvert('d'));
    }
    // point de rue le plus proche : [x, z, cap, largeur]
    function rueProche(x, z, max, circulee = false) {
      let m = max, o = null;
      for (const r of rues) if (r.t !== 'service' && !(circulee && r.t === 'pedestrian')) for (let i = 1; i < r.g.length; i++) {
        const a = r.g[i - 1], b = r.g[i], X = b[0] - a[0], Z = b[1] - a[1];
        const t = Math.max(0, Math.min(1, ((x - a[0]) * X + (z - a[1]) * Z) / (X * X + Z * Z || 1)));
        const px = a[0] + X * t, pz = a[1] + Z * t, e = Math.hypot(px - x, pz - z);
        if (e < m && Math.abs(haut(px, pz) - sol.hauteur(px, pz)) < 0.5) { m = e; o = [px, pz, Math.atan2(-Z, X), r.w, r.tr]; }
      }
      return o;
    }


    // --- Parvis pavé entre le bâtiment voyageurs et la rue
    if (st.bat) {
      const { x, z, w, d, ang } = st.bat;
      const R = rueProche(x, z, 75, true);
      if (R) {
        const f = face(x, z, w, d, ang, R), k = Math.min(48, (R[0] - f.fx) * f.nx + (R[1] - f.fz) * f.nz);
        const n = Math.ceil(f.l / 6), m = Math.ceil(k / 6);
        const P = (i, j) => [f.fx - f.nz * f.l * (i / n - 0.5) + (f.nx * k * j) / m, f.fz + f.nx * f.l * (i / n - 0.5) + (f.nz * k * j) / m];
        if (k > 3 && f.v > 0.3) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const c = P(i + 0.5, j + 0.5); if (!pris(...c, 2)) { trot.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), H.trottoir - 0.02); note(...c); } }
      }
    }

    // --- Chemins pavés entre la rue et les accès aux quais
    if (!libre) {
      const R = pieds[si], F = {}, dep = [];
      if (R) { for (const q of R.quais) for (const r of q.rampes) dep.push([r.pied, r.l]); for (const s of R.sorties) dep.push([s.u - s.dir * 3, s.l]); if (R.passage) dep.push([R.passage.u, R.passage.l0]); }
      for (const [u, l] of dep) {
        track.frame(u, F);
        const a = [F.x + F.rx * l, F.z + F.rz * l], b = rueProche(a[0], a[1], 70, false);
        if (!b) continue;
        const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / d) * 1.1, ((b[0] - a[0]) / d) * 1.1], k = Math.ceil(d / 4);
        const p = (i) => [a[0] + ((b[0] - a[0]) * i) / k, a[1] + ((b[1] - a[1]) * i) / k];
        if (Array.from({ length: k + 1 }, (_, i) => p(i)).some((c) => pris(c[0], c[1], 0.4))) continue;
        for (let i = 0; i < k; i++) { const c = p(i), e = p(i + 1); trot.quad([c[0] + n[0], c[1] + n[1]], [e[0] + n[0], e[1] + n[1]], [e[0] - n[0], e[1] - n[1]], [c[0] - n[0], c[1] - n[1]], H.trottoir - 0.015); note(...c); }
      }
    }

    // --- Trottoir entre la rue et les façades proches
    for (let i = 0; i < B.length; i += 8) {
      if (!B[i + 6] || (libre ? Math.abs(B[i] - milieu) > moitie : Math.abs(B[i] - st.u) > 380)) continue;
      const [bx, bz, w, d, an] = [B[i + 1], B[i + 2], B[i + 3], B[i + 4], B[i + 5]];
      const R = rueProche(bx, bz, 8 + Math.max(w, d) / 2 + 6);
      if (!R) continue;
      const f = face(bx, bz, w, d, an, R);
      const recul = (R[0] - f.fx) * f.nx + (R[1] - f.fz) * f.nz;
      if (f.v < 0.8 || recul < 1 || recul > 11.5) continue;
      const bout = (s, k) => [f.fx - f.nz * s * (f.l / 2 + 0.3) + f.nx * k, f.fz + f.nx * s * (f.l / 2 + 0.3) + f.nz * k];
      const k = recul - R[3] / 2 - (R[4] ? R[4] - 0.7 : 0);
      if (libre && (!R[4] || k > 3)) continue; // au-delà, c'est un jardinet
      if (k > 0.5 && ![-1, 1].some((s) => pris(...bout(s, k), 1) || pris(...bout(s, 0), 1))) { trot.quad(bout(-1, -0.2), bout(1, -0.2), bout(1, k), bout(-1, k), H.trottoir - 0.012); for (const s of [-1, 1]) if (auBord(...bout(s, k / 2), null, true) > 0.1) { const p = bout(s, 0), q = bout(s, k); mur(bordure, p, q, sol.hauteur(...p), sol.hauteur(...q), sol.hauteur(...q) + H.trottoir, sol.hauteur(...p) + H.trottoir); } if (!R[4]) { const p = bout(-1, k), q = bout(1, k); mur(bordure, p, q, sol.hauteur(...p), sol.hauteur(...q), sol.hauteur(...q) + H.trottoir, sol.hauteur(...p) + H.trottoir); } daller(bout(-1, 0.2), bout(1, 0.2), bout(1, k)); }
    }

    // --- Passages piétons, « cédez le passage », feux
    for (let i = 0; i < D.zebres.length; i += 4) {
      const [x, z] = W(D.zebres[i], D.zebres[i + 1]);
      if (pris(x, z, 3)) continue;
      const P = repere(x, z, cap(D.zebres[i + 2])), w = D.zebres[i + 3] / 20;
      for (const s of [1, -1]) { const p = P(-2.2 * s, (w + 0.7) * s); if (!pris(...p, 1) && !surBat(...p, 1)) add(G.pieton, ...p, cap(D.zebres[i + 2]) + (s > 0 ? Math.PI : 0)); }
      for (let b = -w + 0.4; b < w - 0.3; b += 1) marq.quad(P(-1.6, b), P(1.6, b), P(1.6, b + 0.5), P(-1.6, b + 0.5), H.marque);
    }
    for (let i = 0; i < D.cedez.length; i += 4) {
      const [x, z] = W(D.cedez[i], D.cedez[i + 1]);
      if (pris(x, z, 3)) continue;
      const P = repere(x, z, cap(D.cedez[i + 2])), w = D.cedez[i + 3] / 20;
      { const p = P(0, w + 0.7); if (!pris(...p, 1) && !surBat(...p, 1)) add(G.cedez, ...p, cap(D.cedez[i + 2]) + Math.PI); }
      for (let b = 0.4; b < w - 0.3; b += 0.75) marq.tri(P(0, b), P(0, b + 0.5), P(-0.65, b + 0.25), H.marque);
    }
    for (let i = 0; i < D.feux.length; i += 4) {
      const [x, z] = W(D.feux[i], D.feux[i + 1]);
      const c = cap(D.feux[i + 2]), P = repere(x, z, c), w = D.feux[i + 3] / 20 + 0.7;
      for (const s of [1, -1]) {
        const p = P(-2.5 * s, w * s);
        if (pris(...p, 1)) continue;
        const a = c + (s > 0 ? Math.PI : 0); // x local vers les voitures qui arrivent
        add(G.feu, ...p, a);
        feux.push([...p, a]);
      }
    }

    // --- Parkings : sol, emplacements, voitures
    for (const p of D.parkings) {
      const P = suite(p);
      if (P.filter(([x, z]) => pris(x, z, -0.3)).length > P.length / 3) continue;
      park.poly(P, H.parking);
      for (const [x, z] of P) note(x, z);
    }
    for (let i = 0; i < D.cases.length; i += 5) {
      const [x, z] = W(D.cases[i], D.cases[i + 1]);
      const c = cap(D.cases[i + 2]), l = D.cases[i + 3] / 20, w = D.cases[i + 4] / 20;
      if (pris(x, z, l * 0.8) || surBat(x, z, 3) || !placeLibre(x, z, c) || haut(x, z) > sol.hauteur(x, z) + 0.3) continue;
      note(x, z);
      const P = repere(x, z, c);
      park.quad(P(-l, -w), P(l, -w), P(l, w), P(-l, w), H.parking + 0.005);
      for (const s of [-1, 1]) marq.quad(P(-l, w * s - 0.05), P(l, w * s - 0.05), P(l, w * s + 0.05), P(-l, w * s + 0.05), H.marque - 0.01);
      if (rnd() < 0.68) garees.push([x + (rnd() - 0.5) * 0.3, z + (rnd() - 0.5) * 0.3, c + (rnd() < 0.5 ? Math.PI : 0) + (rnd() - 0.5) * 0.05, rnd(), rnd()]);
    }

    // --- Mobilier de rue
    for (let i = 0; i < D.lampes.length; i += 2) {
      const [x, z] = W(D.lampes[i], D.lampes[i + 1]);
      const d = rueProche(x, z, 25);
      if (!pris(x, z, 1)) reverbere(x, z, d ? Math.atan2(-(d[1] - z), d[0] - x) : 0);
    }
    for (let i = 0; i < D.bancs.length; i += 2) {
      const [x, z] = W(D.bancs[i], D.bancs[i + 1]);
      const d = rueProche(x, z, 25);
      if (!pris(x, z, 1)) add(G.banc, x, z, d ? d[2] : 0);
    }
    for (let i = 0; i < (D.mob || []).length; i += 3) { // poubelles, boîtes aux lettres, bulles à verre réelles
      const [x, z] = W(D.mob[i + 1], D.mob[i + 2]), d = rueProche(x, z, 20);
      if (!pris(x, z, 1) && !surBat(x, z, 1) && auBord(x, z) > 0.2) add([G.poubelle, G.poste, G.bulle][D.mob[i]], x, z, d ? d[2] : 0);
    }
    for (let i = 0; i < D.bus.length; i += 3) {
      const [x, z] = W(D.bus[i], D.bus[i + 1]);
      const d = rueProche(x, z, 14);
      if (!d || pris(x, z, 1.5) || surBat(x, z, 7)) continue;
      const k = Math.hypot(x - d[0], z - d[1]);
      const n = k > 0.3 ? [(x - d[0]) / k, (z - d[1]) / k] : [Math.sin(d[2]), Math.cos(d[2])];
      const e = Math.max(d[3] / 2 + 1.1, k), X = d[0] + n[0] * e, Z = d[1] + n[1] * e;
      add(G.bus, X, Z, d[2]);
      if (D.bus[i + 2]) add(G.abri, X + n[0] * 1.2 + Math.cos(d[2]) * 3, Z + n[1] * 1.2 - Math.sin(d[2]) * 3, Math.atan2(-n[0], -n[1]));
    }
    for (const [t, ...p] of D.haies) {
      const P = suite(p);
      for (let i = 1; i < P.length; i++) {
        const a = P[i - 1], b = P[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const n = Math.max(1, Math.ceil(d / 6)), c = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
        for (let k = 0; k < n; k++) {
          const s = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * s, z = a[1] + (b[1] - a[1]) * s;
          track.locate(x, z, L);
          if (couloirs.some((u) => Math.abs(u - L.u) < 32) && Math.abs(L.lat) < 60) continue; // garde-corps des accès : gares.js
          if (!pris(x, z, 1.5) && !surBat(x, z, 2)) {
            add(HAIE(t, d / n + 0.1, rnd()), x, z, c);
            if (t === 1 && d / n > 3 && hash2(Math.round(x), Math.round(z)) < 0.3) { // tag côté voie
              let nx = Math.sin(c), nz = Math.cos(c);
              if (sol.distVoie(x + nx, z + nz) > sol.distVoie(x - nx, z - nz)) { nx = -nx; nz = -nz; }
              if (sol.distVoie(x, z) < 40) noter('m' + Math.round(x) + ',' + Math.round(z), { x: x + nx * 0.13, y: sol.hauteur(x, z) + 0.1, z: z + nz * 0.13, nx, nz, w: 2.1, h: 1.6, k: Math.abs(Math.round(x * 7 + z)) });
            }
          }
        }
      }
    }
    for (let i = 0; i < D.arbres.length; i += 2) {
      const [x, z] = W(D.arbres[i], D.arbres[i + 1]);
      if (!pris(x, z, 3) && !surBat(x, z, 2) && haut(x, z) < sol.hauteur(x, z) + 0.3) arbres.push(x, z);
    }

    // --- Vélos
    for (const [a, b, an, lg, nb, couvert] of D.velos) {
      const [x, z] = W(a, b);
      if (surBat(x, z, 1) || pris(x, z, 1.4)) continue;
      const F = {};
      track.locate(x, z, L);
      track.frame(L.u, F);
      const c = an === 999 ? Math.atan2(-F.fz, F.fx) : cap(an);
      const long = Math.max(lg / 10, Math.min(24, nb * 0.42)), n = Math.min(Math.floor(long / 0.8), Math.ceil(nb / 2));
      const P = repere(x, z, c);
      note(x, z, 6);
      for (let i = 0; i < n; i++) {
        const t = -long / 2 + (i + 0.5) * (long / n);
        add(G.arceau, ...P(t, 0), c + Math.PI / 2);
        for (const s of [-0.16, 0.16]) if (rnd() < 0.62) velos.push([...P(t + s, 0), c + Math.PI / 2 + (rnd() < 0.5 ? Math.PI : 0), rnd()]);
      }
      if (couvert) add(merge([box(long + 0.6, 0.08, 2.6, 0, 2.5, 0, '#59656c', 0.06), ...[-1, 0, 1].map((k) => box(0.09, 2.5, 0.09, (k * long) / 2, 1.25, 1, '#3f474d')), ...[0.45, 0.8, 1.15, 1.5, 1.85].map((y) => box(long, 0.16, 0.03, 0, y, 1.05, '#4c555b'))]), x, z, c);
    }

    for (const [nappe, m] of [[trot, M.trottoir], [park, M.parking], [rue, M.rue], [marq, M.marque], [bordure, pierre], [dur, beton], [talus, talusM]]) { const o = nappe.maille(m); if (o) g.add(o); }
    if (objets.length) {
      const o = new THREE.Mesh(merge(objets), M.objets);
      o.castShadow = !low;
      o.receiveShadow = true;
      g.add(o);
    }
    g.traverse((o) => { o.matrixAutoUpdate = false; });
    g.visible = false;
    scene.add(g);
    // les plus proches de la voie d'abord (le nombre d'instances est limité)
    for (const l of [garees, velos]) {
      const d = new Map(l.map((a) => { track.locate(a[0], a[1], L); return [a, Math.abs(L.lat)]; }));
      l.sort((a, b) => d.get(a) - d.get(b));
      for (const a of l) a.ecart = d.get(a);
    }
    // feux d'un même carrefour : une rue après l'autre
    for (const f of feux) { const o = feux.find((q) => Math.hypot(q[0] - f[0], q[1] - f[1]) < 45); f[3] = Math.abs(Math.cos(f[2] - o[2])) > 0.7 ? 0 : 20; }
    groupes.push({ g, si, u0: libre ? milieu - moitie : st.u - 560, u1: libre ? milieu + moitie : st.u + 330, nom: st.name, garees, velos, cases, pleins, arbres, noeuds, haut: leves.length || PN.liste.some((c) => rues.some((r) => r.g.some((p) => Math.abs(p[0] - c.x) < 200 && Math.abs(p[1] - c.z) < 200))) ? haut : null, aretes: [...new Set([...noeuds.values()].flat())], feux });
  }

  // Face d'un bâtiment tournée vers le point de rue R
  function face(bx, bz, w, d, an, R) {
    const c = Math.cos(an), n = Math.sin(an);
    let best = null;
    for (const [nx, nz, h, l] of [[c, n, w / 2, d], [-c, -n, w / 2, d], [-n, c, d / 2, w], [n, -c, d / 2, w]]) {
      const fx = bx + nx * h, fz = bz + nz * h;
      const v = ((R[0] - fx) * nx + (R[1] - fz) * nz) / (Math.hypot(R[0] - fx, R[1] - fz) || 1);
      if (!best || v > best.v) best = { v, nx, nz, fx, fz, l };
    }
    return best;
  }
  // passages à niveau tout près des gares : la vraie rue franchit les rails
  const couloirs = souterrains(line, track);
  const PN = createPassages({ track, line, sol, voies, rue: H.rue });
  line.stations.forEach(construire);
  Object.keys(data).filter((k) => /^t\d+$/.test(k)).forEach((name, i) => construire({ name, u: (data[name].u[0] + data[name].u[1]) / 2 }, 20 + i));
  decor.reels({ croisements: PN.liste, faits: reel.faits });

  // ---------- Véhicules et vélos en instances ----------
  const couleur = new THREE.Color();
  const MAXG = low ? 48 : 420, MAXR = low ? 12 : 44, MAXV = low ? 12 : 110; // garés, en route, vélos
  const inst = (geo, n) => {
    const m = new THREE.InstancedMesh(geo, M.voiture, n);
    geo.setAttribute('tour', new THREE.InstancedBufferAttribute(new Float32Array(n), 1));
    m.frustumCulled = false;
    m.count = 0;
    m.visible = false;
    m.receiveShadow = true;
    m.userData.roulant = true;
    m.renderOrder = ORDRE.gens; // avant le couvercle des creux : visibles dans les rues sous les rails
    m.setColorAt(0, couleur.set('#fff'));
    scene.add(m);
    return m;
  };
  const parc = MODELES.map((m, i) => inst(voiture(m, low), i < 6 ? MAXG : 10)); // garés d'abord, puis ceux qui roulent
  const bicy = inst(velo(), MAXV);
  const lueur = (geo, n, c) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: c }), n); m.frustumCulled = false; m.count = 0; m.setColorAt(0, couleur.set('#fff')); m.renderOrder = ORDRE.gens; m.userData.roulant = true; scene.add(m); return m; };
  const lampeFeu = lueur(new THREE.CircleGeometry(0.1, 10).rotateY(Math.PI / 2), 60, '#ffffff');
  const stops = lueur(merge([-0.62, 0.62].map((z) => box(0.03, 0.12, 0.3, 0, 0, z, '#fff'))), MAXR, '#ff2416');
  // tache de lumière des phares sur la route
  const taches = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 128, 64); g.globalCompositeOperation = 'lighter';
    for (const y of [24, 40]) { g.save(); g.translate(0, y); g.scale(1, 0.32); const d = g.createRadialGradient(34, 0, 2, 52, 0, 72); d.addColorStop(0, '#fff4d8'); d.addColorStop(0.4, '#6d6656'); d.addColorStop(1, '#000'); g.fillStyle = d; g.fillRect(0, -100, 128, 200); g.restore(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(12, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }), MAXR);
    m.frustumCulled = false; m.count = 0; m.visible = false; m.userData.roulant = true; scene.add(m);
    return m;
  })();
  const poser = (m, x, y, z, c, h, tour = 0) => {
    if (m.count >= m.instanceMatrix.count) return;
    if (m.geometry.attributes.tour) m.geometry.attributes.tour.array[m.count] = tour;
    m.setMatrixAt(m.count, pose(x, y, z, c));
    m.setColorAt(m.count++, couleur.set(h));
  };
  const fini = (m) => { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; if (m.geometry.attributes.tour) m.geometry.attributes.tour.needsUpdate = true; };
  const VELOS = ['#2b3a55', '#7b1f22', '#202225', '#3f6b4a', '#c9c9c4', '#b8862b'];
  const GARE = [0, 0, 1, 1, 1, 2, 3, 3, 4, 4, 5]; // citadine, compacte, berline, break, SUV, fourgon
  const ROULE = [...GARE, 5, 6, 7]; // et camion, bus
  const roule = [];
  let alea = graine(5);
  const un = (l) => l[Math.floor(alea() * l.length)];
  const fixes = parc.map(() => 0);

  // garés des groupes visibles, les plus proches de la voie d'abord
  function garer(G) {
    for (const m of [...parc, bicy]) m.count = 0;
    let n = 0;
    const proches = G.flatMap((g) => g.garees).sort((a, b) => a.ecart - b.ecart).slice(0, Math.floor(MAXG * 0.85)), allees = [...privees.values()].slice(-Math.floor(MAXG * 0.15)); // allées des maisons (batiments.js)
    for (const [x, z, c, a, b, dy = H.parking] of [...allees, ...proches]) { if (n++ >= MAXG) break; const k = GARE[Math.floor(a * GARE.length)]; poser(parc[k], x, sol.hauteur(x, z) + dy, z, c, teinte(k, b)); }
    for (const g of G) for (const [x, z, c, a] of g.velos) poser(bicy, x, sol.hauteur(x, z) + 0.06, z, c, VELOS[Math.floor(a * 6)]);
    parc.forEach((m, i) => { fixes[i] = m.count; fini(m); });
    fini(bicy);
  }
  const surVoies = (e, dir, s) => e.pn.some(([a, b]) => { const q = dir > 0 ? s : e.l - s; return q > a - 6 && q < b + 6; }); // entre les barrières d'un passage à niveau
  function peupler(g, n) {
    alea = graine(40 + g.si);
    for (let i = 0; i < n; i++) {
      let e, dir, s; // jamais deux véhicules l'un dans l'autre au départ
      for (let k = 0; k < 8; k++) {
        e = un(g.aretes); dir = e.sens || (alea() < 0.5 ? 1 : -1); s = alea() * e.l;
        if (!roule.some((v) => v.e === e && v.dir === dir && Math.abs(v.s - s) < 18) && !surVoies(e, dir, s)) break;
      }
      const lourd = e.w < 5.4 || e.v < 10;
      let m = un(ROULE);
      if (m > 5 && (lourd || roule.some((v) => v.g === g && v.m === m))) m = 1; // un bus et un camion au plus par quartier
      roule.push({ g, e, dir, s, v: e.v * 0.8, m, c: teinte(m, alea()), cap: null, x: 0, z: 0, bloque: 0, tour: 0, frein: 0 });
    }
  }
  // tronçon suivant au croisement ; sans issue, la voiture repart ailleurs
  function suivant(v) {
    const n = v.dir > 0 ? v.e.b : v.e.a;
    const choix = v.g.noeuds.get(n).filter((e) => e !== v.e && (!e.sens || (e.sens > 0 ? e.a === n : e.b === n)) && (v.m < 6 || e.w > 5));
    const trop = v.s - v.e.l;
    if (choix.length) { v.e = un(choix); v.dir = v.e.a === n && !(v.e.b === n && alea() < 0.5) ? 1 : -1; if (v.e.sens) v.dir = v.e.sens; v.s = Math.min(trop, v.e.l - 0.1); } else { for (let k = 0; k < 12; k++) { v.e = un(v.g.aretes); v.dir = v.e.sens || 1; if (!surVoies(v.e, v.dir, 0)) break; } v.s = 0; v.cap = null; v.v = v.e.v * 0.6; }
  }
  const P0 = [0, 0, 0];
  let temps = 0;
  const phase = (f) => { const k = (temps + f[3]) % 40; return k < 16 ? 2 : k < 19 ? 1 : 0; }; // vert, orange, rouge
  function circuler(dt, G) {
    temps += dt;
    parc.forEach((m, i) => { m.count = fixes[i]; });
    stops.count = 0;
    taches.count = 0;
    taches.material.opacity = 0.5 * ambiance.lampes;
    for (const v of roule) {
      const dem = LONG[v.m] / 2;
      // ralentit avant un croisement ou un virage, s'arrête au passage à niveau fermé, au feu rouge, derrière une autre voiture
      const reste = v.e.l - v.s;
      const droit = v.e.v > 25;
      let cible = reste < 30 && !droit ? Math.min(v.e.v, 4 + reste * 0.32) : v.e.v;
      let arret = 1e9;
      for (const [a, b, u] of v.e.pn) {
        const s = (v.dir > 0 ? a : v.e.l - b) - 2.5 - dem;
        if (v.s < s + 1) { if (s - v.s < 40) cible = Math.min(cible, 9); if (decor.ferme(u) > 0) arret = Math.min(arret, s - v.s); }
      }
      if (v.cap !== null) {
        const c = Math.cos(v.cap), n = Math.sin(v.cap);
        for (const f of v.g.feux) {
          if (phase(f) === 2) continue;
          const dx = f[0] - v.x, dz = f[1] - v.z, a = dx * c - dz * n - dem, b = dx * n + dz * c;
          if (a > 0.5 && a < 30 && b > 0 && b < 7 && Math.cos(v.cap - f[2]) < -0.8) arret = Math.min(arret, a - 0.8);
        }
        for (const w of roule) {
          if (w === v || w.cap === null) continue;
          const dx = w.x - v.x, dz = w.z - v.z, a = dx * c - dz * n;
          if (a <= 0 || a > 40) continue;
          const b = Math.abs(dx * n + dz * c);
          if (b < 1.7 && (a < 14 || Math.cos(w.cap - v.cap) > 0.7)) cible = Math.min(cible, Math.max(0, (a - dem - LONG[w.m] / 2 - 2) * 0.9));
        }
      }
      if (arret < 60) cible = Math.min(cible, arret < 0.4 ? 0 : Math.sqrt(3.4 * arret));
      v.bloque = cible < 0.4 && arret > 60 ? v.bloque + dt : 0;
      if (v.bloque > 7) cible = 2; // dénoue un face à face
      const dv = Math.max(-5 * dt, Math.min(1.8 * dt, cible - v.v));
      v.frein = dv < -0.6 * dt || v.v < 0.2 ? 0.25 : v.frein - dt;
      v.v += dv;
      v.s += v.v * dt;
      v.tour = (v.tour + (v.v * dt) / 0.33) % 6.28319;
      if (v.s >= v.e.l) suivant(v);
      point(v.e, v.dir > 0 ? v.s : v.e.l - v.s, P0);
      const c = P0[2] + (v.dir > 0 ? 0 : Math.PI);
      const o = v.e.sens && v.e.w < 6 ? 0 : v.e.sens ? v.e.w / 4 : Math.min(1.75, v.e.w / 4); // circulation à droite
      const tx = P0[0] + Math.sin(c) * o, tz = P0[1] + Math.cos(c) * o;
      if (v.cap === null) { v.cap = c; v.x = tx; v.z = tz; } else {
        let d = (c - v.cap) % 6.28319;
        if (d > Math.PI) d -= 6.28319;
        if (d < -Math.PI) d += 6.28319;
        v.cap += d * Math.min(1, dt * Math.min(5, 1 + v.v * 0.6));
        const k = Math.min(1, dt * (7 + v.v * 0.5));
        v.x += (tx - v.x) * k;
        v.z += (tz - v.z) * k;
      }
      // assiette : avant et arrière posés sur la route
      const h = v.g.haut || sol.hauteur, cx = Math.cos(v.cap), cz = -Math.sin(v.cap), q = dem * 0.6;
      const ya = h(v.x + cx * q, v.z + cz * q), yb = h(v.x - cx * q, v.z - cz * q), y = (ya + yb) / 2 + H.rue, m = parc[v.m];
      if (m.count >= m.instanceMatrix.count) continue;
      m4.compose(p3.set(v.x, y, v.z), q4.setFromEuler(e4.set(0, v.cap, Math.atan2(ya - yb, 2 * q), 'YXZ')), UN);
      m.geometry.attributes.tour.array[m.count] = v.tour;
      m.setMatrixAt(m.count, m4);
      m.setColorAt(m.count++, couleur.set(v.c));
      if (ambiance.lampes > 0.05) { // feux vus de loin et tache des phares sur la route
        const co = Math.cos(v.cap), si = -Math.sin(v.cap);
        const gx = cam.x - v.x, gz = cam.z - v.z, gd = Math.hypot(gx, gz) || 1, f = (gx * co + gz * si) / gd, l = v.m > 5 ? 0.9 : 0.62;
        if (f > 0.05) for (const s of [-l, l]) ambiance.mobile(v.x + co * dem - si * s, y + (v.m > 4 ? 0.85 : 0.65), v.z + si * dem + co * s, 1, 0.95, 0.85, 0.35 + 1.1 * f ** 6);
        else if (f < -0.05) for (const s of [-l, l]) ambiance.mobile(v.x - co * dem - si * s, y + 0.85, v.z - si * dem + co * s, v.frein > 0 ? 1 : 0.55, 0.05, 0.03, v.frein > 0 ? 0.55 : 0.35);
        if (taches.count < taches.instanceMatrix.count) { taches.setMatrixAt(taches.count++, m4.clone().multiply(d4.makeTranslation(dem + 6.3, 0.07, 0))); }
      }
      if (v.frein > 0 && v.m < 6) { stops.setMatrixAt(stops.count, m4.multiply(d4.makeTranslation(-dem - 0.045, [0.82, 0.82, 0.82, 0.82, 0.98, 1.05][v.m], 0))); stops.setColorAt(stops.count++, couleur.set('#fff')); }
    }
    for (const m of [...parc, stops]) fini(m);
    taches.visible = taches.count > 0;
    taches.instanceMatrix.needsUpdate = true;
    lampeFeu.count = 0;
    for (const g of G) for (const f of g.feux) { const [x, z, a] = f, n = phase(f); poser(lampeFeu, x + Math.cos(a) * 0.17, (g.haut || sol.hauteur)(x, z) + 3.03 - n * 0.28, z - Math.sin(a) * 0.17, a, ['#ff3322', '#ffb020', '#2bea6a'][n]); }
    fini(lampeFeu);
  }

  let actifs = [], plante = [];
  const cam = { x: 0, z: 0 };
  let vues = 0;
  function update(dt, camU, portee = 900) {
    track.frame(camU, cam);
    const G = groupes.filter((g) => camU > g.u0 - portee * (low ? 0.42 : 1) && camU < g.u1 + 60);
    if (G.length !== actifs.length || G.some((g, i) => g !== actifs[i])) {
      for (const g of actifs) if (!G.includes(g)) g.g.visible = false;
      for (let i = roule.length - 1; i >= 0; i--) if (!G.includes(roule[i].g)) roule.splice(i, 1);
      for (const g of G) if (!actifs.includes(g)) { g.g.visible = true; if (g.aretes.length) peupler(g, Math.min(MAXR - roule.length, low ? 4 : 14, Math.ceil(g.aretes.reduce((s, e) => s + e.l, 0) / 110))); }
      actifs = G;
      plante = G.flatMap((g) => g.arbres);
      garer(G);
    }
    if (privees.size !== vues) { vues = privees.size; garer(actifs); }
    if (G.length) circuler(Math.min(dt, 0.1), G);
  }
  const occupe = (x, z) => { const k = `${Math.round(x / 4)},${Math.round(z / 4)}`; return actifs.some((g) => g.cases.has(k)); };
  // pour les jardins et devantures : chaussée, trottoir, place ou parking
  const bloque = (x, z) => auBord(x, z, null, true) < 0.1 || ((k) => actifs.some((g) => g.pleins.has(k)))(`${Math.round(x / 4)},${Math.round(z / 4)}`);
  // voitures garées trop près d'une voie (outils/defauts.js)
  const places = () => [...privees.values(), ...groupes.flatMap((g) => g.garees)].flatMap(([x, z]) => { track.locate(x, z, L); return Math.abs(L.lat) < 60 && voies.coupe(L.u).some((v) => Math.abs(v - L.lat) < 5) ? [L.u] : []; });
  return { update, places, passages: PN, occupe, bloque, pave, groupes, actifs: () => actifs, matiere: M.voiture, talus: talusM, arbres: () => plante, roule };
}

// point à la distance s le long d'une rue : x, z, cap
export { point as pointRue };
function point(e, s, o) {
  let i = 1;
  while (i < e.S.length - 1 && e.S[i] < s) i++;
  const t = Math.max(0, Math.min(1, (s - e.S[i - 1]) / (e.S[i] - e.S[i - 1] || 1)));
  const a = e.P[i - 1], b = e.P[i];
  o[0] = a[0] + (b[0] - a[0]) * t;
  o[1] = a[1] + (b[1] - a[1]) * t;
  o[2] = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
}
