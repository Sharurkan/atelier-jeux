// Boîte à dessin : encre épaisse, aplats ombrés, coups de pinceau, pieuvres, icônes.
// Tout passe par `c` (contexte courant) : l'écran, ou le calque du décor fixe.
import { createRng } from '@kit/index.js';

export let P; // palette
let c;
export const initDessin = (ctx, pal) => { c = ctx; P = pal; };
export const ctx = () => c;
export function surCalque(autre, fn) {
  const avant = c;
  c = autre;
  try { fn(); } finally { c = avant; }
}
export const POLICE = '"Comic Sans MS", "Chalkboard SE", "Comic Neue", "Trebuchet MS", system-ui, sans-serif';
export const GROSSE = '"Arial Black", "Arial-Black", "sans-serif-black", "Roboto Black", system-ui, sans-serif';
const TAU = Math.PI * 2;

// ---------- Formes ----------
export const trace = (fn) => { const p = new Path2D(); fn(p); return p; };
// Remplit avec ombre douce en bas, puis trait d'encre.
export function forme(p, col, { lw = 4, encre = P.encre, vers = null, y0 = 0, y1 = 0 } = {}) {
  if (vers) {
    const g = c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, col);
    g.addColorStop(1, vers);
    c.fillStyle = g;
  } else c.fillStyle = col;
  c.fill(p);
  if (lw) {
    c.lineWidth = lw;
    c.lineJoin = 'round';
    c.strokeStyle = encre;
    c.stroke(p);
  }
}
export const rr = (x, y, w, h, r, col, o) => forme(trace((p) => p.roundRect(x, y, w, h, r)), col, o);
export const rond = (x, y, r, col, o) => forme(trace((p) => p.arc(x, y, r, 0, TAU)), col, o);
export const ovale = (x, y, rx, ry, col, o, rot = 0) => forme(trace((p) => p.ellipse(x, y, rx, ry, rot, 0, TAU)), col, o);
export const poly = (pts, col, o) => forme(trace((p) => { pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); }), col, o);
export function ligne(pts, col, w = 4, fin = 'round') {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.lineWidth = w;
  c.lineCap = fin;
  c.lineJoin = 'round';
  c.strokeStyle = col;
  c.stroke();
}
export function courbe(pts, col, w = 4) { // [départ, contrôle, fin, contrôle, fin...]
  c.beginPath();
  c.moveTo(...pts[0]);
  for (let i = 1; i < pts.length - 1; i += 2) c.quadraticCurveTo(...pts[i], ...pts[i + 1]);
  c.lineWidth = w;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = col;
  c.stroke();
}
// Rectangle tordu, façon décor de dessin animé.
export function bancal(x, y, w, h, k = 6, graine = 1) {
  const r = createRng(graine * 977 + 13);
  const j = () => r.range(-k, k);
  const q = [[x + j(), y + j()], [x + w + j(), y + j()], [x + w + j(), y + h + j()], [x + j(), y + h + j()]];
  return trace((p) => {
    p.moveTo(...q[0]);
    for (let i = 0; i < 4; i++) {
      const a = q[i];
      const b = q[(i + 1) % 4];
      p.quadraticCurveTo((a[0] + b[0]) / 2 + j() * 0.7, (a[1] + b[1]) / 2 + j() * 0.7, ...b);
    }
    p.closePath();
  });
}
// Coups de pinceau dans une forme (décor fixe seulement).
export function brosse(p, [x, y, w, h], cols, n, graine = 1, { alpha = 0.16, angle = 0, long = 0.4, ep = 14 } = {}) {
  const r = createRng(graine * 131 + 7);
  c.save();
  c.clip(p);
  for (let i = 0; i < n; i++) {
    const cx = r.range(x, x + w);
    const cy = r.range(y, y + h);
    const a = angle + r.range(-0.25, 0.25);
    const l = Math.max(w, h) * long * r.range(0.3, 1) * 0.5;
    c.globalAlpha = alpha * r.range(0.4, 1);
    c.fillStyle = r.pick(cols);
    const e = ep * r.range(0.4, 1.3);
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    const b = r.range(-0.5, 0.5) * e;
    c.beginPath();
    c.moveTo(cx - ca * l, cy - sa * l);
    c.quadraticCurveTo(cx - sa * (e + b), cy + ca * (e + b), cx + ca * l, cy + sa * l);
    c.quadraticCurveTo(cx + sa * (e - b), cy - ca * (e - b), cx - ca * l, cy - sa * l);
    c.fill();
  }
  c.restore();
}

// ---------- Halos (images préparées une fois) ----------
const halos = new Map();
export function halo(x, y, r, col, alpha = 1, add = true) {
  let s = halos.get(col);
  if (!s) {
    s = document.createElement('canvas');
    s.width = s.height = 128;
    const k = s.getContext('2d');
    const g = k.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, col);
    g.addColorStop(0.35, `${col}88`);
    g.addColorStop(1, `${col}00`);
    k.fillStyle = g;
    k.fillRect(0, 0, 128, 128);
    halos.set(col, s);
  }
  const a0 = c.globalAlpha;
  const g0 = c.globalCompositeOperation;
  c.globalAlpha = a0 * alpha;
  if (add) c.globalCompositeOperation = 'screen';
  c.drawImage(s, x - r, y - r, r * 2, r * 2);
  c.globalAlpha = a0;
  c.globalCompositeOperation = g0;
}

// ---------- Texte ----------
export function txt(s, x, y, { t = 20, col = P.fg, al = 'left', gras = true, police = POLICE, bord = 0, colBord = P.encre } = {}) {
  c.font = `${gras ? 'bold ' : ''}${t}px ${police}`;
  c.textAlign = al;
  c.textBaseline = 'middle';
  if (bord) {
    c.lineJoin = 'round';
    c.lineWidth = bord;
    c.strokeStyle = colBord;
    c.strokeText(s, x, y);
  }
  c.fillStyle = col;
  c.fillText(s, x, y);
}
const coupes = new Map();
export function couper(s, w, t, gras = false) {
  const cle = `${t}|${w}|${gras}|${s}`;
  let L = coupes.get(cle);
  if (L) return L;
  c.font = `${gras ? 'bold ' : ''}${t}px ${POLICE}`;
  L = [];
  for (const para of s.split('\n')) {
    let l = '';
    for (const m of para.split(' ')) {
      const e = l ? `${l} ${m}` : m;
      if (l && c.measureText(e).width > w) { L.push(l); l = m; } else l = e;
    }
    L.push(l);
  }
  if (coupes.size > 200) coupes.clear();
  coupes.set(cle, L);
  return L;
}
export function bloc(s, x, y, w, { t = 20, lh = 1.35, gras = false, ...o } = {}) {
  const L = couper(s, w, t, gras);
  let yy = y;
  for (const l of L) { if (l) txt(l, x, yy, { t, gras, ...o }); yy += t * lh * (l ? 1 : 0.55); }
  return yy - y;
}
// Titre de dessin animé : lettres qui dansent.
export function titre(s, x, y, t, col, temps = 0, col2 = P.encre) {
  c.font = `900 ${t}px ${GROSSE}`;
  const ws = [...s].map((l) => c.measureText(l).width * 0.96);
  let xx = x - ws.reduce((a, b) => a + b, 0) / 2;
  const tour = (k) => {
    let q = xx;
    [...s].forEach((l, i) => {
      c.save();
      c.translate(q + ws[i] / 2, y + Math.sin(i * 1.7) * t * 0.07 + Math.sin(temps * 2 + i * 0.7) * t * 0.03);
      c.rotate(Math.sin(i * 2.4) * 0.09);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineJoin = 'round';
      if (!k) { c.lineWidth = t * 0.26; c.strokeStyle = col2; c.strokeText(l, 0, t * 0.06); } else { c.fillStyle = col; c.fillText(l, 0, 0); }
      c.restore();
      q += ws[i];
    });
  };
  tour(0);
  tour(1);
}

// ---------- Motifs de la langue des pieuvres (0 à 5) ----------
export function etoile(x, y, r, col, o, n = 5, creux = 0.48) {
  forme(trace((p) => {
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * TAU - Math.PI / 2;
      const q = i % 2 ? r * creux : r;
      p[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
    p.closePath();
  }), col, o);
}
export function motif(n, x, y, rx, ry, col) {
  if (!n) return;
  const u = rx / 40;
  if (n === 1) for (const [a, b, r] of [[-0.5, -0.3, 7], [0.05, -0.6, 8], [0.55, -0.25, 7], [-0.2, 0.05, 8], [0.35, 0.3, 7], [-0.6, 0.35, 6], [-0.05, 0.62, 7], [-0.85, 0, 5], [0.85, 0.1, 5]]) rond(x + a * rx, y + b * ry, r * u, col, { lw: 0 });
  if (n === 2) for (let i = -3; i <= 3; i++) ligne([[x + i * rx * 0.34 - 8 * u, y - ry], [x + i * rx * 0.34 + 8 * u, y + ry]], col, 7 * u, 'butt');
  if (n === 3) for (const [a, b, r] of [[-0.42, -0.28, 11], [0.42, -0.38, 10], [0.06, 0.34, 12], [-0.75, 0.42, 8], [0.78, 0.3, 8]]) {
    c.beginPath();
    c.arc(x + a * rx, y + b * ry, r * u, 0, TAU);
    c.lineWidth = 5 * u;
    c.strokeStyle = col;
    c.stroke();
  }
  if (n === 4) for (let j = -2; j <= 2; j++) {
    c.beginPath();
    for (let i = 0; i <= 24; i++) {
      const px = x - rx + (i / 24) * rx * 2;
      const py = y + j * ry * 0.4 + Math.sin((i / 24) * TAU * 2.5) * 5 * u;
      c[i ? 'lineTo' : 'moveTo'](px, py);
    }
    c.lineWidth = 5.5 * u;
    c.strokeStyle = col;
    c.stroke();
  }
  if (n === 5) for (const [a, b, r] of [[-0.45, -0.3, 11], [0.35, -0.5, 10], [0.5, 0.25, 12], [-0.1, 0.35, 10], [-0.72, 0.42, 8], [0, -0.05, 6]]) etoile(x + a * rx, y + b * ry, r * u, col, { lw: 0 });
}
// Pastille « signe de pieuvre » : une couleur + un motif.
export function signe(coul, n, x, y, r, { contour = P.encre, lw = 4 } = {}) {
  rond(x, y, r, coul, { lw: 0 });
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.clip();
  motif(n, x, y, r, r, P.creme);
  c.restore();
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.lineWidth = lw;
  c.strokeStyle = contour;
  c.stroke();
}

// ---------- Pieuvre ----------
// s : échelle (1 = tête de 80 px de large). bras : cachés s'ils sont < 8 (portrait).
export function pieuvre(x, y, s, { col = P.primary, n = 0, colMotif = P.creme, t = 0, regard = [0, 0], humeur = 'content', chapeau = null, bras = 6, ecart = 1, dort = false, fige = false, parle = 0 } = {}) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const respire = fige ? 0 : Math.sin(t * 2.2);
  // Bras : un trait d'encre, puis la couleur, puis les ventouses.
  const B = [];
  for (let i = 0; i < bras; i++) {
    const k = bras > 1 ? (i / (bras - 1)) * 2 - 1 : 0;
    const o = fige ? 0 : Math.sin(t * 1.7 + i * 1.3) * 5;
    const x0 = k * 26;
    const x1 = k * 46 * ecart + o * 0.4;
    const y1 = 52 + (1 - Math.abs(k)) * 10;
    const sens = k >= 0 ? 1 : -1;
    const x2 = k * 62 * ecart + sens * 8 + o;
    const y2 = 60 + (1 - Math.abs(k)) * 16 - (fige ? 0 : Math.abs(o) * 0.6);
    B.push([[x0, 20], [x1, y1], [x2, y2], [x2 + sens * 13, y2 + 1], [x2 + sens * 12, y2 - 12]]);
  }
  for (const b of B) courbe(b, P.encre, 21);
  for (const b of B) courbe(b, col, 14);
  for (const b of B) { c.globalAlpha = 0.45; courbe([b[2], b[3], b[4]], P.creme, 4); c.globalAlpha = 1; }
  // Tête en poire, grosse et molle.
  c.save();
  c.scale(1 + respire * 0.018, 1 - respire * 0.025);
  const tete = trace((p) => {
    p.moveTo(-29, 35);
    p.bezierCurveTo(-50, 25, -61, -4, -55, -29);
    p.bezierCurveTo(-45, -81, 45, -81, 55, -29);
    p.bezierCurveTo(61, -4, 50, 25, 29, 35);
    p.bezierCurveTo(16, 42, -16, 42, -29, 35);
    p.closePath();
  });
  forme(tete, col, { lw: 0 });
  c.save();
  c.clip(tete);
  if (n) { c.globalAlpha = 0.95; motif(n, 0, -36, 56, 31, colMotif); c.globalAlpha = 1; }
  c.fillStyle = 'rgba(20,8,50,0.2)'; // ombre de cellulo, à droite
  c.beginPath();
  c.ellipse(62, -2, 30, 74, 0.12, 0, TAU);
  c.fill();
  c.restore();
  forme(tete, 'rgba(0,0,0,0)', { lw: 4.5 });
  ovale(-28, -49, 10, 5.5, 'rgba(255,255,255,0.6)', { lw: 0 }, -0.6);
  // Visage
  const clin = !fige && (t % 4.1) < 0.13;
  for (const sx of [-1, 1]) {
    const ex = sx * 19;
    if (dort || clin) courbe([[ex - 10, 3], [ex, dort ? 12 : 8], [ex + 10, 3]], P.encre, 4);
    else {
      ovale(ex, 2, 13.5, 16, '#ffffff', { lw: 3.5 });
      const gx = ex + regard[0] * 4.5;
      const gy = 4 + regard[1] * 5;
      ovale(gx, gy, 8, 10.5, P.encre, { lw: 0 });
      rond(gx - 2.6, gy - 4.2, 3.3, '#ffffff', { lw: 0 });
      rond(gx + 2.8, gy + 3.6, 1.6, '#ffffff', { lw: 0 });
    }
    ovale(sx * 34, 18, 7, 4.5, P.joue, { lw: 0 });
  }
  if (parle > 0.5) ovale(0, 24, 5, 6.5, P.encre, { lw: 0 });
  else if (humeur === 'triste') courbe([[-6, 27], [0, 20], [6, 27]], P.encre, 3.5);
  else courbe([[-7, 21], [0, 29], [7, 21]], P.encre, 3.5);
  if (humeur === 'triste' && !dort) for (const sx of [-1, 1]) courbe([[sx * 10, -20], [sx * 18, -20], [sx * 28, -14]], P.encre, 3.5);
  CHAPEAUX[chapeau]?.();
  c.restore();
  c.restore();
}
export const CHAPEAUX = {
  noeud() {
    for (const k of [-1, 1]) poly([[25, -58], [25 + k * 19, -71], [25 + k * 19, -46]], P.secondary, { lw: 3.5 });
    rond(25, -58, 6, P.orange, { lw: 3.5 });
  },
  casque() {
    forme(trace((p) => { p.arc(0, -42, 42, Math.PI, 0); p.closePath(); }), P.secondary, { lw: 4 });
    rr(-51, -47, 102, 11, 5, P.secondary, { lw: 4 });
    rond(0, -64, 10, P.creme, { lw: 3.5 });
  },
  feuille() {
    ligne([[0, -62], [3, -78]], P.encre, 5);
    for (const k of [-1, 1]) forme(trace((p) => { p.moveTo(3, -76); p.quadraticCurveTo(3 + k * 10, -102, 3 + k * 32, -92); p.quadraticCurveTo(3 + k * 24, -70, 3, -76); }), P.lueur, { lw: 3.5 });
  },
  lunettes() {
    c.lineWidth = 4;
    c.strokeStyle = P.secondary;
    for (const k of [-1, 1]) { c.beginPath(); c.arc(k * 19, 2, 18, 0, TAU); c.stroke(); }
    ligne([[-3, 0], [3, 0]], P.secondary, 4);
    forme(trace((p) => { p.moveTo(-30, -62); p.lineTo(0, -78); p.lineTo(30, -62); p.lineTo(0, -48); p.closePath(); }), P.metal2, { lw: 3.5 });
    ligne([[24, -62], [30, -45]], P.secondary, 3);
  },
};
export const TENUES = { iris: 'noeud', boulon: 'casque', lichen: 'feuille', encre: 'lunettes' };

// Yeux dans le noir, qui clignent (ambiance).
export function yeux(x, y, s, t, col = P.secondary) {
  const k = (t * 0.35 + x * 0.013) % 1;
  if (k > 0.72) return;
  const ouvert = k < 0.04 || k > 0.68 ? 0.2 : (k > 0.34 && k < 0.36 ? 0.1 : 1);
  const r = Math.sin(t * 0.8 + x) * 2.2 * s;
  for (const sx of [-1, 1]) {
    ovale(x + sx * 9 * s, y, 7.5 * s, 8.5 * s * ouvert, col, { lw: 0 });
    if (ouvert > 0.5) ovale(x + sx * 9 * s + r, y, 2.4 * s, 4.5 * s, P.encre, { lw: 0 });
  }
}

// ---------- Icônes (boîte de 40 x 40, centrée) ----------
const O = { lw: 3 };
export const ICONES = {
  perle() { rond(0, 0, 14, P.creme, O); ovale(-5, -5, 5, 3, '#ffffff', { lw: 0 }, -0.6); ovale(4, 6, 7, 3.5, 'rgba(120,90,170,0.35)', { lw: 0 }, -0.5); },
  coquille() { forme(trace((p) => { p.moveTo(0, 15); p.quadraticCurveTo(-22, 2, -15, -10); p.quadraticCurveTo(0, -20, 15, -10); p.quadraticCurveTo(22, 2, 0, 15); }), P.joue, O); for (const k of [-9, 0, 9]) ligne([[0, 14], [k, -12]], P.encre, 2); },
  piece() { rond(0, 0, 15, P.secondary, O); rond(0, 0, 9.5, P.orange, { lw: 2 }); etoile(0, 0, 6, P.secondary, { lw: 0 }); },
  perleN() { ICONES.perle(); },
  hublot() { rond(0, 0, 16, P.orange, O); rond(0, 0, 9, P.eau1, O); for (let i = 0; i < 6; i++) rond(Math.cos(i * 1.047) * 12.6, Math.sin(i * 1.047) * 12.6, 1.5, P.encre, { lw: 0 }); },
  montre() { rr(-4, -20, 8, 7, 2, P.secondary, O); rond(0, 2, 15, P.secondary, O); rond(0, 2, 10, P.creme, { lw: 2 }); ligne([[0, -4], [0, 2], [5, 5]], P.encre, 2.5); },
  lampe() { rr(-9, -10, 18, 20, 4, P.lueur, O); rr(-12, 8, 24, 8, 3, P.danger, O); rr(-9, -15, 18, 7, 3, P.danger, O); courbe([[-8, -14], [0, -27], [8, -14]], P.encre, 3); },
  boite() { poly([[-16, -4], [16, -4], [14, 15], [-14, 15]], P.violet, O); poly([[-16, -5], [-11, -18], [20, -15], [16, -4]], P.mauve, O); etoile(0, 5, 6, P.secondary, { lw: 2 }); ligne([[16, 5], [21, 5], [21, 0]], P.encre, 3); },
  sextant() { forme(trace((p) => { p.moveTo(0, -17); p.lineTo(17, 10); p.quadraticCurveTo(0, 22, -17, 10); p.closePath(); }), P.secondary, O); forme(trace((p) => { p.moveTo(0, -6); p.lineTo(8, 8); p.quadraticCurveTo(0, 12, -8, 8); p.closePath(); }), P.metal2, { lw: 2.5 }); ligne([[0, -15], [7, 15]], P.danger, 3.5); },
  manche() { c.rotate(0.7); rr(-5, -19, 10, 38, 4, P.bois, O); ligne([[0, -12], [0, 8]], P.encre, 2); },
  lame() { c.rotate(-0.4); for (const k of [-1, 1]) forme(trace((p) => { p.moveTo(k * 2, 14); p.quadraticCurveTo(k * 18, 0, k * 4, -18); p.quadraticCurveTo(k * 7, -2, k * 2, 14); }), P.metal, O); },
  ressort() { c.beginPath(); for (let i = 0; i <= 40; i++) c[i ? 'lineTo' : 'moveTo'](Math.cos(i * 0.78) * 10, -15 + i * 0.75); c.lineWidth = 7; c.strokeStyle = P.encre; c.lineJoin = 'round'; c.stroke(); c.lineWidth = 3; c.strokeStyle = P.creme; c.stroke(); },
  cuillere() { c.rotate(0.6); ligne([[0, 0], [0, 17]], P.encre, 8); ligne([[0, 0], [0, 17]], P.creme, 3); ovale(0, -8, 8, 11, P.creme, O); },
  bouchon() { c.rotate(0.3); poly([[-11, -13], [11, -13], [8, 14], [-8, 14]], P.bois, O); rond(-2, 0, 1.6, P.encre, { lw: 0 }); rond(4, 6, 1.6, P.encre, { lw: 0 }); },
  pince() { c.rotate(0.5); for (const k of [-1, 1]) { courbe([[0, 0], [k * 10, 8], [k * 7, 20]], P.encre, 10); courbe([[0, 0], [k * 10, 8], [k * 7, 20]], P.danger, 5); forme(trace((p) => { p.moveTo(k * 1, 2); p.quadraticCurveTo(k * 16, -8, k * 2, -20); p.quadraticCurveTo(k * 5, -8, k * 1, 2); }), P.metal, O); } rond(0, 1, 4, P.secondary, { lw: 2.5 }); },
  badge() { c.rotate(-0.12); rr(-17, -12, 34, 25, 4, P.creme, O); rr(-17, -12, 34, 8, 3, P.danger, O); pieuvre(-7, 4, 0.11, { fige: true }); ligne([[4, 2], [13, 2]], P.encre, 2.5); ligne([[4, 8], [10, 8]], P.encre, 2.5); },
  cristal() { poly([[0, -19], [10, -5], [6, 17], [-7, 17], [-11, -4]], P.glace, O); ligne([[0, -18], [-2, 16]], '#ffffff', 2.5); ligne([[-10, -4], [9, -5]], P.encre, 2); },
  ancre() { ligne([[0, -10], [0, 16]], P.creme, 5); courbe([[-15, 4], [-12, 17], [0, 17], [12, 17], [15, 4]], P.creme, 5); ligne([[-8, -5], [8, -5]], P.creme, 5); c.beginPath(); c.arc(0, -14, 4.5, 0, TAU); c.lineWidth = 4; c.strokeStyle = P.creme; c.stroke(); },
  etoile() { etoile(0, 1, 18, P.secondary, O); },
  poisson() { poly([[8, 0], [19, -10], [19, 10]], P.orange, O); ovale(-3, 0, 15, 10, P.orange, O); rond(-10, -2, 2.4, P.encre, { lw: 0 }); courbe([[0, -7], [5, 0], [0, 7]], P.encre, 2.5); },
  crabe() { for (const k of [-1, 1]) { courbe([[k * 10, 4], [k * 20, 2], [k * 16, -9]], P.encre, 4); rond(k * 15, -11, 5.5, P.danger, O); ligne([[k * 9, 8], [k * 17, 14]], P.encre, 3.5); ligne([[k * 5, 10], [k * 9, 17]], P.encre, 3.5); } ovale(0, 4, 14, 9, P.danger, O); for (const k of [-5, 5]) { rond(k, -5, 4, '#ffffff', { lw: 2 }); rond(k, -5, 1.6, P.encre, { lw: 0 }); } },
  coquillage() { c.beginPath(); for (let i = 0; i <= 46; i++) { const a = i * 0.27; const r = 2 + i * 0.33; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } c.lineWidth = 9; c.strokeStyle = P.encre; c.lineJoin = 'round'; c.stroke(); c.lineWidth = 5; c.strokeStyle = P.joue; c.stroke(); },
  carnet() { rr(-14, -17, 28, 34, 4, P.danger, O); rr(-8, -11, 18, 22, 2, P.creme, { lw: 2 }); for (const k of [-5, 0, 5]) ligne([[-4, k], [6, k]], P.encre, 2); },
  loupe() { ligne([[6, 6], [16, 17]], P.encre, 10); ligne([[6, 6], [16, 17]], P.bois, 5); rond(-3, -3, 12, P.glace, { lw: 4.5 }); courbe([[-9, -4], [-8, -10], [-2, -10]], '#ffffff', 3); },
  ampoule() { rond(0, -5, 13, P.secondary, O); rr(-6, 7, 12, 10, 3, P.metal, O); courbe([[-4, -2], [0, -10], [4, -2]], P.encre, 2.5); },
  plonger() { // petit sous-marin
    rr(-3, -18, 9, 12, 3, P.secondary, O); ovale(0, 3, 19, 12, P.secondary, O); rond(-8, 1, 5, P.glace, { lw: 2.5 }); rond(5, 1, 4, P.glace, { lw: 2.5 }); poly([[17, 0], [23, -6], [23, 11], [17, 6]], P.orange, { lw: 2.5 });
  },
  maison() { poly([[-18, -1], [0, -18], [18, -1]], P.danger, O); rr(-12, -1, 24, 18, 2, P.creme, O); rr(-4, 5, 8, 12, 2, P.violet, { lw: 2.5 }); },
  clef() { c.rotate(0.6); ligne([[0, 0], [0, 17]], P.encre, 11); ligne([[0, 0], [0, 17]], P.metal, 6); rond(0, -7, 10, P.metal, O); poly([[-4, -20], [4, -20], [3, -6], [-3, -6]], P.encre, { lw: 0 }); },
  croix() { ligne([[-8, -8], [8, 8]], P.creme, 6); ligne([[8, -8], [-8, 8]], P.creme, 6); },
  retour() { ligne([[10, 0], [-8, 0]], P.creme, 6); ligne([[-1, -9], [-10, 0], [-1, 9]], P.creme, 6); },
};
export function icone(id, x, y, s = 1) {
  const casse = id.endsWith('*');
  const base = casse ? id.slice(0, -1) : id;
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.save();
  if (casse) c.rotate(-0.16);
  if (base === 'perle' && id === 'perle') { ICONES.perle(); } else ICONES[base]?.();
  c.restore();
  if (casse) { ligne([[-3, -18], [3, -8], [-5, -1], [4, 8], [-1, 17]], P.encre, 4.5); ligne([[-3, -18], [3, -8], [-5, -1], [4, 8], [-1, 17]], P.creme, 1.6); }
  c.restore();
}
export function perleNoire(x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  rond(0, 0, 14, P.violet, O); ovale(-5, -5, 5, 3, P.creme, { lw: 0 }, -0.6);
  c.restore();
}
// Un objet du butin (la perle noire a un dessin à part : « perle » est la monnaie).
export const objet = (id, x, y, s) => (id === 'perle' ? perleNoire(x, y, s) : icone(id, x, y, s));

// ---------- Interface ----------
export function bouton(x, y, w, h, s, { col = P.orange, actif = true, t = 21, ico = null, appui = false } = {}) {
  const d = appui ? 4 : 0;
  rr(x, y + 5, w, h, 16, P.encre, { lw: 4 });
  rr(x, y + d, w, h, 16, actif ? col : P.metal2, { lw: 4 });
  c.globalAlpha = actif ? 0.3 : 0.08;
  rr(x + 7, y + 5 + d, w - 14, 7, 4, '#ffffff', { lw: 0 });
  c.globalAlpha = 1;
  const cx = x + w / 2;
  if (ico) icone(ico, x + 30, y + h / 2 + d, 0.85);
  txt(s, cx + (ico ? 16 : 0), y + h / 2 + 1 + d, { t, al: 'center', col: actif ? P.encre : P.fg });
}
export function panneau(x, y, w, h, col = P.panneau) {
  const p = bancal(x, y, w, h, 5, Math.round(w + h));
  c.fillStyle = 'rgba(0,0,0,0.45)';
  c.save(); c.translate(5, 9); c.fill(p); c.restore();
  forme(p, col, { lw: 6 });
  c.save();
  c.globalAlpha = 0.5;
  forme(bancal(x + 9, y + 9, w - 18, h - 18, 3, 5), 'rgba(0,0,0,0)', { lw: 2.5, encre: P.mauve });
  c.restore();
}
