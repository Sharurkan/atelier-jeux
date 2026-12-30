// La marque que chaque arme laisse sur l'ennemi : entaille, brûlure, givre, foudre, griffes, toile ou sceau.
// Une image par arme, peinte une fois, posée sur le monstre et qui s'efface. Rien ne dure plus longtemps qu'un coup : le combat ne ralentit pas.
import { fxRng } from '@kit/index.js';
import { TAU, dur } from './trait.js';

const TYPES = { rouille: 'entaille', service: 'entaille', croc: 'griffes', jumelles: 'griffes', brume: 'entaille', soie: 'toile', givre: 'givre', orage: 'foudre', serment: 'entaille', veuve: 'toile', braise: 'brulure', tyran: 'griffes', eclipse: 'ame', nuits: 'griffes', aube: 'brulure', dernier: 'sceau' };
const DUREE = 0.95;
const file = Array.from({ length: 6 }, () => ({ id: null, coul: '', t0: -9, x: 0, y: 0, a: 0, k: 1 }));
let n = 0;
const images = new Map();
const R = 64; // demi-taille de l'image

/** Coupure : fente noire, bord vif, plus fine aux bouts. */
function fente(g, x0, y0, x1, y1, l, coul) {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0, m = Math.hypot(dx, dy), u = -dy / m, v = dx / m;
  for (const [e, c] of [[l * 1.9, coul], [l * 1.25, '#ffffff'], [l, '#0a0410']]) { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx + u * e, my + v * e, x1, y1); g.quadraticCurveTo(mx - u * e * 0.7, my - v * e * 0.7, x0, y0); g.fillStyle = c; g.fill(); }
}
const PEINTRES = {
  entaille(g, c) { fente(g, -56, -22, 56, 22, 8, c); fente(g, -26, 14, 34, 34, 3, c); },
  griffes(g, c) { for (const i of [-1, 0, 1]) fente(g, -44 + i * 8, -34 + i * 20, 42 + i * 8, 8 + i * 20, i ? 5 : 7, c); },
  brulure(g, c) {
    for (const [r, f] of [[46, c], [39, '#ffd9a0'], [35, '#12060a']]) { g.beginPath(); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, q = r * (0.72 + 0.28 * Math.abs(Math.sin(i * 2.3 + 1))); g.lineTo(Math.cos(a) * q * 1.15, Math.sin(a) * q * 0.85); } g.closePath(); g.fillStyle = f; g.fill(); }
    g.strokeStyle = c; g.lineWidth = 3; g.lineJoin = 'round';
    for (const l of [[-24, -8, -8, 2, -14, 16], [-8, 2, 10, -6, 26, 4], [10, -6, 14, -20], [6, 8, 16, 20]]) { g.beginPath(); for (let i = 0; i < l.length; i += 2) g.lineTo(l[i], l[i + 1]); g.stroke(); }
  },
  givre(g, c) {
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * TAU + 0.2, l = 34 + (i * 37 % 24), w = 8, X = Math.cos(a), Y = Math.sin(a);
      dur(g, [-Y * w, X * w, X * l * 0.5 - Y * w * 0.8, Y * l * 0.5 + X * w * 0.8, X * l, Y * l, X * l * 0.4 + Y * w, Y * l * 0.4 - X * w]); g.fillStyle = i % 2 ? '#eaf6ff' : c; g.fill(); g.lineWidth = 2; g.strokeStyle = '#12204a'; g.stroke();
    }
  },
  foudre(g, c) {
    for (const [l, q] of [[9, c], [3, '#ffffff']]) {
      g.lineWidth = l; g.strokeStyle = q; g.lineJoin = 'bevel';
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; g.beginPath(); g.moveTo(0, 0); for (let j = 1; j < 5; j++) { const b = a + (j % 2 ? 0.34 : -0.3) * (1 + i % 3 * 0.3), r = j * 13; g.lineTo(Math.cos(b) * r, Math.sin(b) * r); } g.stroke(); }
    }
  },
  toile(g, c) {
    fente(g, -48, 18, 48, -18, 6, c);
    g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.globalAlpha = 0.85;
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 54, Math.sin(a) * 54); g.stroke(); }
    for (const r of [18, 34, 50]) { g.beginPath(); for (let i = 0; i <= 8; i++) { const a = i / 8 * TAU, b = (i - 0.5) / 8 * TAU; if (i) g.quadraticCurveTo(Math.cos(b) * r * 0.78, Math.sin(b) * r * 0.78, Math.cos(a) * r, Math.sin(a) * r); else g.moveTo(r, 0); } g.stroke(); }
  },
  ame(g, c) { // une plaie d'où un visage regarde
    fente(g, -58, 12, 58, -12, 17, c);
    g.fillStyle = c;
    for (const s of [-1, 1]) { dur(g, [s * 6, 3, s * 20, -7, s * 17, 5]); g.fill(); }
  },
  sceau(g, c) { // la griffe du seigneur démon : une croix qui brûle dans un cercle
    g.lineWidth = 7; g.strokeStyle = '#0a0410'; g.beginPath(); g.arc(0, 0, 44, 0, TAU); g.stroke();
    g.lineWidth = 3; g.strokeStyle = c; g.stroke();
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.26; dur(g, [Math.cos(a - 0.1) * 44, Math.sin(a - 0.1) * 44, Math.cos(a) * 60, Math.sin(a) * 60, Math.cos(a + 0.1) * 44, Math.sin(a + 0.1) * 44]); g.fillStyle = c; g.fill(); }
    fente(g, -50, -36, 50, 36, 9, c); fente(g, -46, 38, 46, -38, 7, c);
  },
};
function image(id, coul) {
  const cle = `${id}${coul}`;
  let m = images.get(cle);
  if (!m) {
    m = document.createElement('canvas'); m.width = m.height = 192;
    const g = m.getContext('2d'); g.scale(1.5, 1.5); g.translate(R, R);
    g.shadowColor = coul; g.shadowBlur = 12;
    PEINTRES[TYPES[id] ?? 'entaille'](g, coul);
    images.set(cle, m);
  }
  return m;
}
/** Un coup du héros vient de porter. x, y : par rapport au monstre. */
export function plaie(id, coul, t, angle, fort) {
  const m = file[n = (n + 1) % file.length];
  m.id = id; m.coul = coul; m.t0 = t; m.x = fxRng.range(-22, 18); m.y = fxRng.range(-26, 26); m.a = angle + fxRng.range(-0.2, 0.2); m.k = fort ? 1.45 : 0.95;
}
/** Il tombe, ou un autre arrive. */
export function effacePlaies() { for (const m of file) m.id = null; }
/** x, y : milieu du monstre. k : sa taille. */
export function dessinePlaies(c, x, y, k, t) {
  const alpha = c.globalAlpha;
  for (const m of file) {
    const v = (t - m.t0) / DUREE;
    if (!m.id || v < 0 || v >= 1) continue;
    const s = m.k * k * (v < 0.08 ? 1.35 - v * 4.4 : 1);
    c.save(); c.translate(x + m.x * k, y + m.y * k); c.rotate(m.a);
    c.globalAlpha = alpha * Math.min(1, (1 - v) * 1.8);
    c.drawImage(image(m.id, m.coul), -R * s, -R * s, R * 2 * s, R * 2 * s);
    c.restore();
  }
  c.globalAlpha = alpha;
}
