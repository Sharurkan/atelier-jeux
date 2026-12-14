// Quais au style de chaque gare, d'après photos (Wikimedia Commons, vues mais non reprises) : sol, bordure, marquises,
// escaliers vers le souterrain ou la passerelle, ascenseurs, mobilier. Couleurs de sommets : un seul matériau par gare.
import { THREE } from '@kit/three.js';
import { flaques } from './ambiance.js';
import { box, cyl, merge } from './decor.js';

// sol : texture du quai ; bande : largeur de la bordure (m)
export const STYLES = {
  Mons: { sol: 'gris', bord: 'granit', bande: 1.1, marquise: 'mons', acier: '#e9e9e5', rampe: '#c9ced1', banc: 'bois' },
  'Saint-Ghislain': { sol: 'paves', bord: 'jaune', bande: 1.0, marquise: 'ghislain', acier: '#2c2524', rampe: '#2c2a2b', banc: 'coque' },
  Tournai: { sol: 'paves', bord: 'blanche', bande: 1.0, marquise: 'tournai', acier: '#74828a', rampe: '#5d6a72', banc: 'rouge' },
  Blaton: { sol: 'klinkers', bord: 'jaune', bande: 0.8, marquise: null, abri: 'voute', cloture: 'blanche', acier: '#d9dad6', rampe: '#e3e4e0', banc: 'rouge' },
  // petites gares, d'après photos : quais de gravier ou de pavés, bordure de pierre, abris et clôtures de chacune ; min = nom en minuscules
  Jemappes: { sol: 'gres', bord: 'pierreJ', bande: 0.8, marquise: null, abri: 'beton', cloture: 'palis', acier: '#3b4046', rampe: '#8d9399', banc: 'rouge' },
  Quaregnon: { sol: 'gravier', bord: 'pierreJ', bande: 0.8, marquise: null, abri: 'blanc', cloture: 'blanche', acier: '#3b4046', rampe: '#8d9399', banc: 'rouge' },
  'Ville-Pommeroeul': { sol: 'gravier', bord: 'pierre', bande: 0.8, marquise: null, abri: 'beton', cloture: null, min: true, acier: '#3b4046', rampe: '#8d9399', banc: 'rouge' },
  Harchies: { sol: 'gravier', bord: 'pierre', bande: 0.8, marquise: null, abri: 'blanc', cloture: 'bornes', min: true, acier: '#3b4046', rampe: '#8d9399', banc: 'rouge' },
  Péruwelz: { sol: 'terre', bord: 'pierre', bande: 0.8, marquise: null, abri: 'voute', cloture: 'verte', acier: '#3b4046', rampe: '#8d9399', banc: 'rouge' },
  Callenelle: { sol: 'gravier', bord: 'pierre', bande: 0.8, marquise: null, abri: 'blanc', cloture: 'blanche', min: true, acier: '#3b4046', rampe: '#8d9399', banc: 'rouge' },
  Maubray: { sol: 'gravier', bord: 'pierreJ', bande: 0.8, marquise: null, abri: 'blanc', cloture: 'brune', min: true, acier: '#3b4046', rampe: '#6a3a34', banc: 'rouge' },
  Antoing: { sol: 'klinkers', bord: 'jaune', bande: 0.8, marquise: null, abri: 'vouteR', cloture: 'brune', acier: '#3b4046', rampe: '#6a3a34', banc: 'rouge' },
  defaut: { sol: 'beton', bord: 'jaune', bande: 0.8, marquise: null, acier: '#3b4046', rampe: '#8d9399', banc: 'rouge' },
};
export const styleDe = (nom) => STYLES[nom] || STYLES.defaut;

function seeded(s) { return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const toile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const texture = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const gris = (v, k = 1) => `rgb(${v * k | 0},${v * (0.97 * k) | 0},${v * (0.92 * k) | 0})`;

// taches, coulures, chewing-gums : l'usure
function salir(g, r, w, h, n, fort = 1) {
  for (let i = 0; i < n; i++) {
    const x = r() * w; const y = r() * h; const s = 6 + r() * 46;
    const d = g.createRadialGradient(x, y, 0, x, y, s);
    const c = r() < 0.7 ? '20,17,14' : '235,230,215';
    d.addColorStop(0, `rgba(${c},${(0.05 + r() * 0.11) * fort})`); d.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = d; g.fillRect(x - s, y - s, s * 2, s * 2);
  }
  for (let i = 0; i < n * 4; i++) { g.fillStyle = `rgba(25,22,20,${0.12 + r() * 0.25})`; g.beginPath(); g.arc(r() * w, r() * h, 0.8 + r() * 1.6, 0, 7); g.fill(); }
}
function paver(g, r, x0, w, h, lw, lh, base, ecart, joint) { // dalles en quinconce
  g.fillStyle = joint; g.fillRect(x0, 0, w, h);
  for (let y = 0, k = 0; y < h; y += lh, k++) for (let x = -lw; x < w + lw; x += lw) {
    const v = (r() - 0.5) * ecart; const a = x + (k % 2 ? lw / 2 : 0);
    g.fillStyle = `rgb(${base[0] + v | 0},${base[1] + v | 0},${base[2] + v * 0.9 | 0})`;
    const X = Math.max(x0, x0 + a + 1); const X2 = Math.min(x0 + w, x0 + a + lw - 1);
    if (X2 > X) g.fillRect(X, y + 1, X2 - X, lh - 2);
  }
}
const SOLS = { // 4 m x 4 m
  gris: (g, r) => { paver(g, r, 0, 512, 512, 128, 64, [92, 93, 97], 12, '#4c4d51'); salir(g, r, 512, 512, 26); },
  paves: (g, r) => { paver(g, r, 0, 512, 512, 51.2, 32, [112, 101, 90], 24, '#4f473e'); salir(g, r, 512, 512, 40, 1.3); },
  gravier: (g, r) => semer(g, r, '#77726a', [['#8f8a80', 5200, 1.6], ['#5c574f', 4200, 1.5], ['#a39d90', 1500, 1.8]], 60),
  terre: (g, r) => semer(g, r, '#8d806b', [['#a3967d', 3800, 1.7], ['#75695a', 3200, 1.5], ['#b5a98f', 900, 2]], 45),
  gres: (g, r) => { // pavés de grès usés, posés en lignes
    g.fillStyle = '#4d463b'; g.fillRect(0, 0, 512, 512);
    for (let y = 0, k = 0; y < 512; y += 17.07, k++) for (let x = k % 2 ? -11 : 0; x < 512; x += 22.26) { const v = 112 + r() * 46; g.fillStyle = `rgb(${v | 0},${v * 0.94 | 0},${v * 0.84 | 0})`; g.beginPath(); g.roundRect(x + 1.2 + r(), y + 1 + r(), 19 + r() * 1.6, 14 + r() * 1.4, 4); g.fill(); g.fillStyle = 'rgba(255,250,235,0.10)'; g.fillRect(x + 5, y + 4, 9, 4); }
    mousse(g, r, 512, 512, 90); salir(g, r, 512, 512, 34, 1.2);
  },
  klinkers: (g, r) => { paver(g, r, 0, 512, 512, 25.6, 12.8, [146, 137, 122], 20, '#6b6456'); salir(g, r, 512, 512, 44, 1.3); for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(84,92,52,${0.2 + r() * 0.3})`; g.fillRect(r() * 512, Math.floor(r() * 40) * 12.8, 3 + r() * 14, 2); } },
  beton: (g, r) => { paver(g, r, 0, 512, 512, 64, 64, [158, 152, 142], 22, '#7c766c'); salir(g, r, 512, 512, 34, 1.1); },
};
function mousse(g, r, w, h, n) { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, s = 3 + r() * 22; const d = g.createRadialGradient(x, y, 0, x, y, s); d.addColorStop(0, `rgba(78,88,44,${0.18 + r() * 0.4})`); d.addColorStop(1, 'rgba(78,88,44,0)'); g.fillStyle = d; g.fillRect(x - s, y - s, s * 2, s * 2); } }
function semer(g, r, fond, grains, vert, w = 512, h = 512) { // gravier tassé : grains clairs et foncés, plaques d'usure, mousse
  g.fillStyle = fond; g.fillRect(0, 0, w, h);
  for (const [c, n, t] of grains) { g.fillStyle = c; for (let i = 0, N = (n * w * h) / 262144; i < N; i++) { const s = 0.6 + r() * t; g.globalAlpha = 0.35 + r() * 0.5; g.fillRect(r() * w, r() * h, s, s * (0.7 + r() * 0.6)); } }
  g.globalAlpha = 1; salir(g, r, w, h, (30 * w) / 512 + 8, 1.5); mousse(g, r, w, h, (vert * w) / 512);
}
// nez de quai en pierre ou en béton noirci, puis gravier et herbe
function bordPierre(g, r, jaune) {
  semer(g, r, '#77726a', [['#8f8a80', 5200, 1.6], ['#5c574f', 4200, 1.5]], 220, 128, 512);
  for (let y = 0; y < 512; y += 128) { const v = 104 + r() * 30; g.fillStyle = gris(v); g.fillRect(0, y + 1, 46, 126); }
  g.fillStyle = '#39352e'; for (let y = 0; y < 512; y += 128) g.fillRect(0, y, 46, 3); g.fillRect(45, 0, 4, 512);
  if (jaune) { g.fillStyle = '#b9a03a'; g.fillRect(74, 0, 9, 512); for (let i = 0; i < 620; i++) { g.fillStyle = `rgba(112,106,96,${0.3 + r() * 0.6})`; g.fillRect(72 + r() * 11, r() * 512, 1 + r() * 5, 1 + r() * 7); } }
  mousse(g, r, 60, 512, 46); salir(g, r, 128, 512, 18, 1.5);
}
const BORDS = {
  pierre: (g, r) => bordPierre(g, r, false),
  pierreJ: (g, r) => bordPierre(g, r, true), // 128 px = largeur de la bande, 512 px = 4 m ; x = 0 côté voie
  granit: (g, r) => {
    for (let y = 0; y < 512; y += 128) { const v = 205 + r() * 14; g.fillStyle = gris(v); g.fillRect(0, y + 1, 128, 126); }
    g.fillStyle = 'rgba(60,60,60,0.5)'; for (let y = 0; y < 512; y += 128) g.fillRect(0, y, 128, 2);
    for (let y = 6; y < 512; y += 9) for (let x = 70; x < 122; x += 8) { g.fillStyle = 'rgba(70,70,68,0.55)'; g.fillRect(x, y, 4, 4); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x, y, 3, 2); }
    salir(g, r, 128, 512, 12);
  },
  jaune: (g, r) => bordPave(g, r, '#c9a441', 62, 9),
  blanche: (g, r) => bordPave(g, r, '#d9d5c8', 92, 7, true),
};
function bordPave(g, r, ligne, x, l, jauneBord) { // pierre de rive, pavés, ligne peinte usée
  paver(g, r, 0, 128, 512, 51.2, 32, [112, 101, 90], 24, '#4f473e');
  for (let y = 0; y < 512; y += 128) { const v = 150 + r() * 24; g.fillStyle = gris(v); g.fillRect(0, y + 1, 42, 126); }
  g.fillStyle = '#4e483f'; for (let y = 0; y < 512; y += 128) g.fillRect(0, y, 42, 2); g.fillRect(42, 0, 2, 512);
  if (jauneBord) { g.fillStyle = 'rgba(196,148,44,0.75)'; g.fillRect(30, 0, 8, 512); }
  g.fillStyle = ligne; g.fillRect(x, 0, l, 512);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(110,98,86,${0.3 + r() * 0.5})`; g.fillRect(x - 1 + r() * l, r() * 512, 1 + r() * 4, 1 + r() * 6); }
  salir(g, r, 128, 512, 16, 1.2);
}
const matCache = new Map();
export function materiauxQuai(s) {
  const fait = (nom, f, w) => { if (!matCache.has(nom)) { const [c, g] = toile(w, 512); f(g, seeded(77 + nom.length * 13)); matCache.set(nom, flaques(new THREE.MeshStandardMaterial({ map: texture(c), roughness: 0.9, side: THREE.DoubleSide }))); } return matCache.get(nom); };
  return { sol: fait('sol-' + s.sol, SOLS[s.sol], 512), bord: fait('bord-' + s.bord, BORDS[s.bord], 128) };
}

// barre carrée entre deux points
export function barre(a, b, e, couleur, e2 = e) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = d.length();
  const g = box(e, L, e2, 0, 0, 0, couleur);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new THREE.Vector3(1, 1, 1)));
}
const vitre = (w, h, d, x, y, z, rz = 0) => new THREE.BoxGeometry(w, h, d).rotateZ(rz).translate(x, y, z);

// ---------- Marquises : une travée (x = latéral, z = le long du quai, y = 0 au sol) ----------
// rend { plein, verre, long } ; w = largeur, low = version légère
export const TRAVEES = {
  mons(w, low) { // ailes blanches à nervures, toit vitré, pied en Y, banc de bois
    const L = 16; const B = '#ecece8'; const O = '#d3d4d2'; const h = w / 2; const P = []; const V = [];
    P.push(box(0.8, 0.34, L, 0, 3.75, 0, B));
    for (const s of [-1, 1]) {
      P.push(barre([0, 0.3, s * 0.35], [0, 1.7, s * 0.75], 0.62, B, 0.85), barre([0, 1.6, s * 0.7], [0, 3.65, s * 5.6], 0.5, B, 0.62));
      P.push(box(0.16, 0.4, L, s * h, 4.32, 0, O), box(0.07, 0.04, L, s * (h - 0.14), 4.14, 0, '#fffdf2'));
      V.push(vitre(h - 0.5, 0.03, L, s * (h / 2 + 0.2), 4.2, 0, s * Math.atan(0.55 / h)));
      for (let z = -L / 2 + (low ? 1.6 : 0.8); z < L / 2; z += low ? 3.2 : 1.6) P.push(barre([s * 0.3, 3.78, z], [s * h, 4.26, z], 0.13, B, 0.26));
    }
    P.push(box(1.2, 0.42, 1.9, 0, 0.21, 0, '#4d5054'));
    for (const s of [-1, 1]) P.push(box(1.5, 0.3, 2.5, 0, 0.18, s * 2.35, '#54575b'), box(1.6, 0.16, 2.6, 0, 0.4, s * 2.35, '#b88d57'));
    return { plein: merge(P), verre: merge(V), long: L };
  },
  ghislain(w, low) { // poteaux d'acier brun à bras courbes, dessous de tôle beige nervurée
    const L = 8; const A = '#2c2524'; const h = w / 2; const P = [];
    for (const s of [-1, 1]) {
      P.push(box(h, 0.06, L, s * h / 2, 3.62 + 0.1, 0, '#8f8a80', 0, 0, s * 0.05), box(h, 0.03, L, s * h / 2, 3.655, 0, '#cdb27c', 0, 0, s * 0.05));
      if (!low) for (let x = 0.4; x < h; x += 0.42) P.push(box(0.1, 0.035, L, s * x, 3.632 + x * 0.05, 0, '#b89c66', 0, 0, s * 0.05));
      P.push(box(0.1, 0.26, L, s * h, 3.82, 0, A), box(0.08, 0.1, L, s * h * 0.5, 3.6, 0, A));
      P.push(box(0.09, 0.07, 1.5, s * h * 0.36, 3.58, 1.9, '#f7f5e6'));
      P.push(barre([0, 3.3, 0], [s * h * 0.96, 3.66, 0], 0.16, A, 0.2), barre([0, 2.5, 0], [s * 0.75, 3.4, 0], 0.16, A, 0.22));
    }
    P.push(box(0.36, 3.5, 0.3, 0, 1.75, 0, A), box(0.42, 0.22, 0.36, 0, 0.11, 0, '#57504c'));
    return { plein: merge(P), verre: null, long: L };
  },
  tournai(w, low) { // charpente de bois, poteaux d'acier gris-bleu, coupe-vent vitré et bancs rouges
    const L = 9; const A = '#74828a'; const D = '#56626a'; const h = w / 2; const P = []; const V = [];
    const BOIS = ['#835d3c', '#7d583a', '#876140', '#7f5a3a'];
    for (const s of [-1, 1]) {
      const n = low ? 1 : 6;
      for (let k = 0; k < n; k++) P.push(box(h / n, 0.05, L, s * (h * (k + 0.5)) / n, 3.5 + ((k + 0.5) / n) * 0.42, 0, BOIS[k % 4], 0, 0, s * Math.atan(0.42 / h)));
      P.push(box(h, 0.05, L, (s * h) / 2, 3.79, 0, '#8d8f8c', 0, 0, s * Math.atan(0.42 / h)), box(0.07, 0.34, L, s * h, 3.96, 0, '#6d4a2f'));
      for (const z of [-3, 0, 3]) P.push(barre([0.1 * s, 3.36, z], [s * h * 0.97, 3.82, z], 0.1, z ? '#6d4a2f' : A, 0.16));
      P.push(barre([0, 2.55, 0], [s * 0.45, 3.1, 0], 0.16, A, 0.24), barre([s * 0.42, 3.06, 0], [s * 1.2, 3.46, 0], 0.16, A, 0.24));
    }
    P.push(box(0.3, 3.5, 0.3, 0, 1.75, 0, A), box(0.36, 0.5, 0.36, 0, 0.25, 0, D));
    return { plein: merge(P), verre: V.length ? merge(V) : null, long: L };
  },
};
// coupe-vent vitré de Tournai, banc rouge des deux côtés (6 m de long)
export function coupeVent() {
  const A = '#74828a'; const P = []; const L = 6.2;
  P.push(box(0.1, 0.5, L, 0, 0.25, 0, '#8f8a80'));
  for (let z = -L / 2; z <= L / 2 + 0.01; z += L / 5) P.push(box(0.1, 2.5, 0.1, 0, 1.25, z, A));
  for (const y of [1.0, 1.5, 2.0, 2.5]) P.push(box(0.07, 0.05, L, 0, y, 0, A));
  for (let z = -L / 2 + L / 10; z < L / 2; z += L / 5) P.push(box(0.05, 1.5, 0.04, 0, 1.75, z, A));
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) P.push(box(0.12, 0.035, L - 0.4, s * (0.2 + k * 0.14), 0.47, 0, '#a5271f'), box(0.035, 0.12, L - 0.4, s * (0.1 + 0.02 * (2 - k)), 0.62 + k * 0.15, 0, '#b02c23'));
    for (const z of [-2.2, 0, 2.2]) P.push(box(0.4, 0.06, 0.08, s * 0.3, 0.42, z, A), barre([s * 0.08, 0.1, z], [s * 0.45, 0.42, z], 0.06, A));
  }
  return { plein: merge(P), verre: vitre(0.02, 1.5, L, 0, 1.75, 0) };
}

// ---------- Escaliers ----------
export const DEMI = 1.05; // demi-largeur d'une volée
// Trémie réelle : l'origine est la première marche, on descend vers -z. run = longueur du trou (m).
export function tremieReelle(run, pente, st) {
  const P = []; const W = DEMI; const M = '#b3ada0'; const R = st.rampe;
  for (const s of [-1, 1]) {
    P.push(box(0.2, 0.16, run + 0.2, s * (W + 0.12), 0.08, -run / 2, M));
    P.push(barre([s * (W - 0.08), 0.95, 0.1], [s * (W - 0.08), 0.95 - pente * 4, -3.9], 0.05, '#9aa0a4'));
    for (const y of [0.55, 1.08]) P.push(box(0.05, 0.05, run + 0.2, s * (W + 0.12), y, -run / 2, R));
    for (let z = 0.05; z > -run - 0.05; z -= st.marquise === 'ghislain' ? 0.28 : 0.45) P.push(box(0.025, 0.95, 0.025, s * (W + 0.12), 0.6, z, R));
  }
  P.push(box(W * 2 + 0.44, 0.16, 0.2, 0, 0.08, -run - 0.1, M));
  for (const y of [0.55, 1.08]) P.push(box(W * 2 + 0.24, 0.05, 0.05, 0, y, -run - 0.1, R));
  for (let x = -W; x <= W + 0.01; x += 0.3) P.push(box(0.025, 0.95, 0.025, x, 0.6, -run - 0.1, R));
  return merge(P);
}

// ---------- Escalier profond et couloir éclairé ----------
// Le sol naturel passe juste sous les quais : la fosse est dessinée AVANT le terrain, puis un couvercle
// invisible (profondeur seule) posé sur la trémie empêche le terrain de la recouvrir.
export const ORDRE = { fosse: -3, gens: -2, couvercle: -1 };
let _fosse = null;
export function materiauFosse() {
  if (_fosse) return _fosse;
  const [c, g] = toile(128, 128); // carrelage blanc, joints gris
  g.fillStyle = '#a9aca8'; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) { const v = 236 + ((x * 7 + y * 5) % 4) * 5; g.fillStyle = `rgb(${v},${v},${v - 6})`; g.fillRect(x * 64 + (y % 2 ? 32 : 0) + 1.5, y * 32 + 1.5, 61, 29); if (y % 2) g.fillRect(-32 + 1.5, y * 32 + 1.5, 61, 29); }
  _fosse = { mat: new THREE.MeshBasicMaterial({ map: texture(c), vertexColors: true, side: THREE.DoubleSide }), cache: new THREE.MeshBasicMaterial({ colorWrite: false }) };
  return _fosse;
}
const UNI = [0.25, 0.14]; // point de la texture sans joint : surfaces unies
// de (0,0,0) au quai jusqu'à (0,-H,-run) ; trou = longueur ouverte ; face = un autre escalier arrive en face
export function fosse(run, H, trou, face, large = 7) { // large : demi-largeur du couloir vu au pied
  const p = []; const uv = []; const col = []; const W = DEMI + 0.01;
  const C = new THREE.Color();
  const jour = (y, z) => Math.max(0, 1 + y / 2.6) * Math.max(0, Math.min(1, (z + trou + 1.2) / 2.4)); // lumière du ciel
  const neon = (y, z) => 0.2 + 0.62 * Math.max(0, Math.min(1, (-z - trou + 2.4) / 3.2)); // lumière du couloir
  // a + i·e1 + j·e2, découpé en n × m, teinte et carrelage (m par motif) ou uni
  const pan = (a, e1, e2, n, m, teinte, carreau = 0, k = 1, fixe = 0) => {
    C.set(teinte);
    const L1 = Math.hypot(...e1); const L2 = Math.hypot(...e2);
    const sommet = (i, j) => {
      const q = [0, 1, 2].map((d) => a[d] + (e1[d] * i) / n + (e2[d] * j) / m);
      p.push(...q);
      uv.push(...(carreau ? [(L1 * i) / n / carreau, (L2 * j) / m / carreau] : UNI));
      const l = fixe || Math.min(1, Math.max(jour(q[1], q[2]), neon(q[1], q[2]))) * k;
      col.push(C.r * l, C.g * l, C.b * l);
    };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) sommet(i + x, j + y);
  };
  const n = Math.round(run / 0.31); const pas = run / n; const dy = H / n;
  for (let i = 0; i < n; i++) {
    const z = -i * pas; const y = -(i + 1) * dy;
    pan([-W, y, z], [2 * W, 0, 0], [0, dy, 0], 1, 1, '#b9b4a8', 0, 0.62);
    pan([-W, y, z], [2 * W, 0, 0], [0, 0, -pas], 1, 1, '#c6c1b5', 0, 0.86);
    pan([-W, y + 0.004, z - pas + 0.005], [2 * W, 0, 0], [0, 0, 0.045], 1, 1, '#e0b52c', 0, 0.95); // nez de marche
  }
  for (const s of [-1, 1]) {
    pan([s * W, 0, 0.02], [0, 0, -run - 0.02], [0, -H, 0], 10, 5, '#f1efe6', 0.6, s > 0 ? 0.9 : 0.78);
    pan([s * (W - 0.005), -0.02, 0.02], [0, 0, -trou], [0, -0.3, 0], 6, 1, '#8f8a7f'); // rive du quai
    const x = s * (W - 0.09); const b = 0.9; // main courante jusqu'en bas
    pan([x, b, 0.1], [0, -H, -run], [0, -0.06, 0], 8, 1, '#8f969b'); pan([x - 0.03, b, 0.1], [0, -H, -run], [0.06, 0, 0], 8, 1, '#c3c9cc');
  }
  // dalle du quai vue par en dessous, puis plafond incliné
  const yC = -H + 2.45;
  pan([-W, 0, -trou], [2 * W, 0, 0], [0, -0.42, 0], 1, 1, '#9b968b', 0, 0.9);
  pan([-W, -0.42, -trou], [2 * W, 0, 0], [0, yC + 0.42, trou - run], 1, 4, '#d9d7cf', 0, 0.75);
  pan([-0.09, yC + 0.1, -run + 0.5], [0.18, 0, 0], [0, 0, 0.9], 1, 1, '#ffffff', 0, 1, 1);
  const prof = face ? 0.55 : 3; const X = large; const zf = -run - prof;
  pan([-X, -H, -run], [2 * X, 0, 0], [0, 0, -prof], 8, 1, '#a8a59c', 0, 0.9);
  pan([-X, yC, -run], [2 * X, 0, 0], [0, 0, -prof], 8, 1, '#d9d7cf', 0, 0.8);
  pan([-X, -H, zf], [2 * X, 0, 0], [0, yC + H, 0], 8, 2, '#f4f3ec', 0.6, 1);
  pan([-X, -H + 1.05, zf + 0.01], [2 * X, 0, 0], [0, 0.3, 0], 1, 1, '#2f5aa6', 0, 0.95); // bandeau bleu
  pan([-X, yC - 0.02, zf + prof * 0.45], [2 * X, 0, 0], [0, 0, 0.14], 1, 1, '#ffffff', 0, 1, 1); // rampe de néons
  for (const s of [-1, 1]) pan([s * W, -H, -run], [s * (X - W), 0, 0], [0, yC + H, 0], 2, 1, '#eceae2', 0.6, 0.9);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const c = new THREE.PlaneGeometry(2 * DEMI, trou).rotateX(-Math.PI / 2).translate(0, -0.015, -trou / 2);
  return { plein: g, couvercle: c };
}
// Auvent de verre au-dessus d'un escalier qui descend depuis la rue : repère de la trémie (ouverte vers -z)
export function auvent(long, S) {
  const P = [], W = DEMI + 0.32, L = long + 2.2, A = S.acier;
  for (const x of [-W, W]) for (const z of [0.7, -long / 2 + 0.3, -long - 0.6]) P.push(box(0.1, 2.75, 0.1, x, 1.37, z, A));
  for (const x of [-W, W]) P.push(box(0.12, 0.14, L, x, 2.8, -long / 2 + 0.1, A));
  for (let i = 0; i <= 5; i++) P.push(box(2 * W, 0.08, 0.07, 0, 2.86, 0.9 - (i * (L - 0.1)) / 5, A));
  P.push(box(2 * W + 2.4, 0.16, L + 2.6, 0, -0.1, -long / 2 + 0.9, '#8f8a80').translate(0, -0.02, 0)); // dalle : le couvercle invisible de la fosse la perce
  const t = new THREE.BoxGeometry(2 * W + 0.3, 0.03, L).translate(0, 2.92, -long / 2 + 0.1);
  const v = [-1, 1].map((s) => new THREE.BoxGeometry(0.03, 1.6, long + 0.9).translate(s * W, 1.7, -long / 2 - 0.1));
  return { plein: merge(P), verre: merge([t, ...v]) };
}
// Sol du passage qui traverse le bâtiment et ses marches vers la place (côté -x) ; murs et voûte : blender/tournai.py
export function passage(long, dy) {
  const P = [box(long + 0.8, 0.5, 4.16, 0, -0.245, 0, '#8d877b')];
  for (let x = -long / 2 - 0.1; x < long / 2; x += 1.2) P.push(box(0.03, 0.01, 4.1, x, 0.006, 0, '#6f6a60')); // joints des dalles
  const n = Math.max(1, Math.round(Math.abs(dy) / 0.16));
  for (let i = 0; i < n; i++) P.push(box(0.36, 1.6, 5.9, -long / 2 - 0.55 - i * 0.34, -0.8 - (i * dy) / n, 0, i % 2 ? '#a29c90' : '#989286'));
  return { plein: merge(P) };
}
// Escalier fixe ou mécanique vers la passerelle : de (0,0,0) au quai à (0, H, -run)
export function escalierHaut(run, H, meca, low) {
  const P = []; const W = meca ? 0.95 : DEMI; const V = [];
  const pas = low ? 0.6 : 0.3; const n = Math.round(run / pas); const dy = H / n;
  for (let i = 0; i < n; i++) P.push(box(W * 2, 0.06, pas * 1.02, 0, (i + 1) * dy - 0.03, -(i + 0.5) * pas, meca ? '#4b5054' : '#8b8d8e'), box(W * 2, dy, 0.03, 0, (i + 0.5) * dy, -i * pas, meca ? '#33373a' : '#6f7274'));
  const a = Math.atan2(H, run); const L = Math.hypot(H, run);
  for (const s of [-1, 1]) {
    const x = s * (W + 0.1);
    P.push(barre([x, -0.1, 0.1], [x, H - 0.1, -run], 0.14, '#dfe0dd', 0.5), barre([x, 0.98, 0.2], [x, H + 0.98, -run], 0.09, meca ? '#17191b' : '#c9ced1', 0.07));
    V.push(new THREE.BoxGeometry(0.03, 0.75, L).rotateX(a).translate(x, H / 2 + 0.55, -run / 2));
  }
  // sous-face fermée, posée sur deux béquilles
  P.push(box(W * 2, 0.08, L, 0, 0, 0, '#cfd1cf').applyMatrix4(new THREE.Matrix4().makeRotationX(a).setPosition(0, H / 2 - 0.28, -run / 2)));
  for (const t of [0.55, 0.9]) P.push(barre([0, 0, -run * t], [0, H * t - 0.3, -run * t], 0.35, '#e9e9e5', 0.35));
  if (meca) for (const s of [-1, 1]) P.push(box(0.14, 1, 1, s * (W + 0.1), 0.5, 0.5, '#54595d'));
  return { plein: merge(P), verre: merge(V) };
}
export function ascenseur(H, st) { // cage vitrée, cabine en bas
  const P = []; const A = st.acier; const e = 1.05;
  for (const x of [-e, e]) for (const z of [-e, e]) P.push(box(0.14, H, 0.14, x, H / 2, z, A));
  for (const y of [2.5, H - 0.1]) P.push(box(2.3, 0.2, 2.3, 0, y, 0, A));
  P.push(box(1.7, 2.2, 1.7, 0, 1.15, 0, '#6b7276'), box(0.9, 2, 0.04, 0, 1.02, e + 0.02, '#a9afb2'), box(0.02, 2, 0.06, 0, 1.02, e + 0.03, '#3a3f42'), box(0.14, 0.22, 0.03, 0.75, 1.15, e + 0.04, '#2454a0'));
  return { plein: merge(P), verre: vitre(2.1, H, 2.1, 0, H / 2, 0) };
}

// ---------- Mobilier ----------
export const mobilier = {
  tri: () => { // corbeille de tri grise à trois ouvertures, sacs bleu et rose visibles (Saint-Ghislain)
    const P = [box(1.25, 0.85, 0.5, 0, 0.5, 0, '#c8cac8'), box(1.35, 0.08, 0.58, 0, 0.97, 0, '#eceeec'), box(1.2, 0.08, 0.46, 0, 0.05, 0, '#5a5d5f')];
    ['#3f6fb0', '#c9596f', '#8a8f52'].forEach((c, i) => P.push(box(0.3, 0.5, 0.52, -0.4 + i * 0.4, 0.55, 0, c), box(0.24, 0.03, 0.2, -0.4 + i * 0.4, 1.015, 0, '#1d1f20')));
    return merge(P);
  },
  rouge: () => { // banc d'acier rouge à lattes
    const P = [];
    for (let k = 0; k < 4; k++) P.push(box(0.1, 0.03, 1.9, -0.18 + k * 0.12, 0.45, 0, '#86251f'));
    for (let k = 0; k < 3; k++) P.push(box(0.03, 0.1, 1.9, 0.27, 0.6 + k * 0.14, 0, '#8e2a23'));
    for (const z of [-0.75, 0.75]) P.push(box(0.46, 0.05, 0.06, 0, 0.41, z, '#3b4046'), box(0.05, 0.42, 0.06, -0.16, 0.21, z, '#3b4046'), box(0.05, 0.92, 0.06, 0.25, 0.46, z, '#3b4046'));
    return merge(P);
  },
  coque: () => { // quatre coques grises sur poutre
    const P = [box(0.08, 0.08, 2.3, 0, 0.34, 0, '#3b4046')];
    for (const z of [-0.9, 0.9]) P.push(box(0.4, 0.04, 0.08, 0, 0.02, z, '#3b4046'), box(0.07, 0.34, 0.07, 0, 0.17, z, '#3b4046'));
    for (let k = 0; k < 4; k++) { const z = -0.87 + k * 0.58; P.push(box(0.44, 0.06, 0.48, 0, 0.43, z, '#a9b4b8'), box(0.05, 0.42, 0.48, 0.22, 0.64, z, '#b5bfc3', 0, 0, -0.14)); }
    return merge(P);
  },
  bois: () => merge([box(0.5, 0.32, 1.9, 0, 0.18, 0, '#54575b'), box(0.62, 0.12, 2.1, 0, 0.4, 0, '#b88d57')]),
  billets: () => merge([ // distributeur de billets générique
    box(0.75, 1.9, 0.55, 0, 0.95, 0, '#c9cdcf'), box(0.77, 0.34, 0.57, 0, 1.75, 0, '#1b2f55'), box(0.48, 0.36, 0.02, -0.06, 1.35, 0.29, '#0f1a2b'), box(0.42, 0.3, 0.01, -0.06, 1.35, 0.303, '#3f7fb5'),
    box(0.12, 0.2, 0.03, 0.28, 1.3, 0.29, '#2c3033'), box(0.3, 0.05, 0.03, -0.06, 1.05, 0.29, '#2c3033'), box(0.4, 0.16, 0.04, 0, 0.7, 0.28, '#2c3033'), box(0.78, 0.1, 0.58, 0, 0.05, 0, '#4d5255'),
  ]),
  affiche: () => merge([box(0.1, 1.9, 1.3, 0, 1.35, 0, '#70777b'), box(0.12, 1.6, 1.1, 0, 1.4, 0, '#e9ebe9'), box(0.125, 0.3, 1.1, 0, 2.05, 0, '#1b2f55'), box(0.125, 0.03, 0.9, 0, 1.75, 0, '#51565a'), ...[0, 1, 2, 3, 4, 5].map((k) => box(0.125, 0.04, 0.9 - (k % 3) * 0.12, 0, 1.6 - k * 0.14, 0, '#8d9296')), box(0.08, 0.5, 0.08, 0, 0.25, -0.55, '#70777b'), box(0.08, 0.5, 0.08, 0, 0.25, 0.55, '#70777b')]),
  lampe: (c = '#8d9399') => merge([cyl(0.05, 0.08, 5.4, 0, 2.7, 0, c, 6), box(1.5, 0.07, 0.08, 0, 5.4, 0, c), box(0.6, 0.09, 0.26, -0.8, 5.36, 0, '#4a4f53'), box(0.6, 0.09, 0.26, 0.8, 5.36, 0, '#4a4f53'), box(0.5, 0.02, 0.2, -0.8, 5.31, 0, '#fffbe8'), box(0.5, 0.02, 0.2, 0.8, 5.31, 0, '#fffbe8')]),
};
