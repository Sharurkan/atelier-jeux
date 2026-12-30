// La grande salle de la guilde, peinte une fois : le mur, les trois tables, les chaises, la porte. Placement et règles dans hall.js.
import { halo, dur, rond, ligne, TAU } from './trait.js';

const E = 2; // finesse des toiles
const ENCRE = '#120a18';
const BOIS = ['#a9703c', '#7a4a28', '#4a2a1c', '#d9a35e']; // clair, base, ombre, lisière
const OR = ['#ffe08a', '#d9a23e', '#8a5a1e'];
export const TABLE = 98; // hauteur du bord de la table dans une place

function toile(w, h, f) {
  const m = document.createElement('canvas');
  m.width = w * E; m.height = h * E;
  const g = m.getContext('2d');
  g.scale(E, E); g.lineJoin = 'round';
  f(g);
  return m;
}
const trait = (g, coul, l = 2.4) => { g.lineWidth = l; g.strokeStyle = coul; g.stroke(); };
function vertical(g, y0, y1, ...c) { const d = g.createLinearGradient(0, y0, 0, y1); c.forEach((x, i) => d.addColorStop(i / (c.length - 1), x)); return d; }
function horizontal(g, x0, x1, ...c) { const d = g.createLinearGradient(x0, 0, x1, 0); c.forEach((x, i) => d.addColorStop(i / (c.length - 1), x)); return d; }

/** Le dossier : une ogive de w de large, pointe en y0. */
function ogive(g, cx, y0, w, y1) {
  g.beginPath();
  g.moveTo(cx - w / 2, y1);
  g.lineTo(cx - w / 2, y0 + w * 0.42);
  g.quadraticCurveTo(cx - w / 2, y0 + w * 0.12, cx, y0);
  g.quadraticCurveTo(cx + w / 2, y0 + w * 0.12, cx + w / 2, y0 + w * 0.42);
  g.lineTo(cx + w / 2, y1);
  g.closePath();
}
/** Chaise à haut dossier, vue de face, coupée par la table. */
const chaise = () => toile(120, TABLE, (g) => {
  for (const s of [-1, 1]) { // les montants et leurs pommeaux
    const x = 60 + s * 45;
    g.beginPath(); g.rect(x - 5, 32, 10, TABLE); g.fillStyle = horizontal(g, x - 5, x + 5, BOIS[0], BOIS[1], BOIS[2]); g.fill(); trait(g, ENCRE);
    rond(g, x, 28, 7); g.fillStyle = OR[1]; g.fill(); trait(g, ENCRE, 2); rond(g, x - 2, 25.5, 2.2); g.fillStyle = OR[0]; g.fill();
  }
  ogive(g, 60, 5, 82, TABLE + 4); g.fillStyle = horizontal(g, 19, 101, BOIS[0], BOIS[1], BOIS[2]); g.fill(); trait(g, ENCRE, 2.8);
  ogive(g, 60, 9.5, 74, TABLE + 4); trait(g, `${BOIS[3]}90`, 1.4);
  ogive(g, 60, 15, 62, TABLE + 4); g.fillStyle = vertical(g, 15, TABLE, '#b0263c', '#7c1730', '#4a0f26'); g.fill(); trait(g, OR[1], 2.6); // le velours
  g.save(); g.clip();
  g.fillStyle = '#ffffff16'; dur(g, [29, 98, 29, 40, 60, 12, 46, 98]); g.fill();
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - (i ? 0 : 2); j++) { const x = i ? 42 + j * 18 : 60; const y = 38 + i * 22; ligne(g, '#3c0a1e90', 1.4, x - 9, y - 11, x, y, x + 9, y - 11); rond(g, x, y, 2.3); g.fillStyle = OR[1]; g.fill(); }
  g.restore();
  dur(g, [60, 0, 66, 7, 60, 15, 54, 7]); g.fillStyle = OR[0]; g.fill(); trait(g, ENCRE, 2);
});
/** La même sous son drap : elle attend le niveau suivant. */
const drap = () => toile(120, TABLE, (g) => {
  g.beginPath();
  g.moveTo(8, TABLE + 4); g.quadraticCurveTo(15, 62, 14, 34); g.quadraticCurveTo(16, 21, 28, 24); g.quadraticCurveTo(42, 12, 60, 8);
  g.quadraticCurveTo(78, 12, 92, 24); g.quadraticCurveTo(104, 21, 106, 34); g.quadraticCurveTo(105, 62, 112, TABLE + 4); g.closePath();
  g.fillStyle = vertical(g, 8, TABLE, '#6d668f', '#4b4570', '#2c2748'); g.fill(); trait(g, ENCRE, 2.8);
  g.save(); g.clip();
  for (const [x0, x1, l, c] of [[26, 17, 9, '#1d183870'], [44, 38, 6, '#1d183850'], [78, 84, 7, '#1d183860'], [94, 104, 9, '#1d183880'], [34, 27, 3, '#b3abd640'], [70, 74, 3, '#b3abd630']]) { g.beginPath(); g.moveTo(x0, 22); g.quadraticCurveTo((x0 + x1) / 2 + 3, 60, x1, TABLE + 4); trait(g, c, l); }
  g.beginPath(); g.moveTo(16, 33); g.quadraticCurveTo(28, 27, 60, 12); g.quadraticCurveTo(80, 15, 92, 27); trait(g, '#c9c2ea80', 2);
  g.restore();
});
/** Une bougie dans son bougeoir ; la flamme est dessinée à part. Pied en (20, 46). */
const bougie = () => toile(40, 50, (g) => {
  rond(g, 20, 44, 14, 4.6); g.fillStyle = OR[1]; g.fill(); trait(g, ENCRE, 2); rond(g, 20, 42.6, 9, 2.4); g.fillStyle = OR[2]; g.fill();
  g.beginPath(); g.roundRect(15.5, 18, 9, 25, 2); g.fillStyle = horizontal(g, 15, 25, '#fff3d6', '#efd2a0', '#b98a5c'); g.fill(); trait(g, ENCRE, 1.8);
  g.beginPath(); g.moveTo(16, 20); g.lineTo(16, 29); g.quadraticCurveTo(18, 32, 19, 26); g.lineTo(20, 20); g.fillStyle = '#fffaf0'; g.fill();
  ligne(g, '#3a2018', 1.6, 20, 18, 20, 14);
});
const flamme = () => toile(20, 30, (g) => {
  g.beginPath(); g.moveTo(10, 1); g.quadraticCurveTo(19, 15, 15, 23); g.quadraticCurveTo(10, 30, 5, 23); g.quadraticCurveTo(1, 15, 10, 1); g.fillStyle = vertical(g, 0, 28, '#ff8a2a', '#ffc24a', '#ffe9a0'); g.fill();
  g.beginPath(); g.moveTo(10, 10); g.quadraticCurveTo(14, 18, 12.5, 23); g.quadraticCurveTo(10, 27, 7.5, 23); g.quadraticCurveTo(6, 18, 10, 10); g.fillStyle = '#fffbe6'; g.fill();
});
function chope(g, x, y) {
  g.beginPath(); g.ellipse(x + 8, y - 8, 5, 5.5, 0, 0, TAU); trait(g, ENCRE, 5); trait(g, OR[1], 2.4);
  g.beginPath(); g.roundRect(x - 7, y - 17, 14, 17, 2.5); g.fillStyle = horizontal(g, x - 7, x + 7, BOIS[3], BOIS[1], BOIS[2]); g.fill(); trait(g, ENCRE, 1.8);
  g.fillStyle = OR[1]; g.fillRect(x - 6, y - 13, 12, 2.4); g.fillRect(x - 6, y - 5, 12, 2.4);
  for (const [d, r] of [[-4.5, 3.6], [0, 4.4], [4.6, 3.6]]) { rond(g, x + d, y - 17, r); g.fillStyle = '#fff4dc'; g.fill(); }
}
function miche(g, x, y) { rond(g, x, y - 3, 13, 3.6); g.fillStyle = '#8d8fb0'; g.fill(); trait(g, ENCRE, 1.8); rond(g, x, y - 8, 10, 6); g.fillStyle = vertical(g, y - 3, y - 2, '#e8b060', '#a8642c'); g.fill(); trait(g, ENCRE, 1.8); for (const d of [-4, 1, 6]) ligne(g, '#fbe0a8', 1.5, x + d - 2, y - 11, x + d + 1, y - 6); }
function table(g, x, y, w) {
  g.fillStyle = '#05030c90'; g.beginPath(); g.ellipse(x + w / 2, y + 40, w * 0.52, 9, 0, 0, TAU); g.fill();
  g.beginPath(); g.rect(x + 6, y + 10, w - 12, 29); g.fillStyle = vertical(g, y + 10, y + 39, '#5c3421', '#6d4027', '#3a2017'); g.fill(); trait(g, ENCRE, 2.6);
  for (let i = 0; i * 41 < w - 40; i++) ligne(g, '#2a161280', 1.4, x + 28 + i * 41, y + 13, x + 28 + i * 41, y + 38);
  dur(g, [x + 7, y, x + w - 7, y, x + w, y + 11, x, y + 11]); g.fillStyle = vertical(g, y, y + 11, '#c08848', '#96602f'); g.fill(); trait(g, ENCRE, 2.6);
  ligne(g, '#ffd99a90', 1.6, x + 4, y + 9.4, x + w - 4, y + 9.4);
  for (let i = 0; i < w / 34; i++) ligne(g, '#6a3f2060', 1.2, x + 16 + i * 34, y + 4 + (i % 3) * 1.6, x + 36 + i * 34, y + 4 + (i % 3) * 1.6);
}
/** Plaque de laiton vissée sur la table : le nom s'écrit dessus. */
function plaque(g, x, y) {
  dur(g, [x + 13, y, x + 107, y, x + 113, y + 10, x + 107, y + 20, x + 13, y + 20, x + 7, y + 10]);
  g.fillStyle = '#1a0f1e'; g.fill(); trait(g, ENCRE, 3.6); trait(g, OR[2], 1.6);
}
export const PORTE = { x: 398, y: 400, w: 132, h: 146 };
function porte(g) { // un pan de mur, une arche d'or, deux vantaux cloutés
  const { x, y, w, h } = PORTE;
  const cx = x + w / 2;
  g.save(); g.beginPath(); g.rect(x - 4, y - 3, w + 18, h + 7); g.clip();
  g.fillStyle = vertical(g, y - 3, y + h, '#4a3a5e', '#2c2242'); g.fillRect(x - 4, y - 3, w + 18, h + 7);
  for (let r = 0; r < 10; r++) for (let i = -1; i < 6; i++) { g.beginPath(); g.rect(x - 4 + i * 32 + (r % 2) * 16, y - 3 + r * 17, 32, 17); g.fillStyle = `rgba(255,190,140,${0.03 + ((r * 7 + i * 5) % 5) * 0.018})`; g.fill(); trait(g, '#1b1230', 1.6); }
  g.fillStyle = '#7d6590'; g.fillRect(x - 4, y - 3, w + 18, 7); g.fillStyle = '#0c0618'; g.fillRect(x - 4, y + 4, w + 18, 3);
  g.restore();
  ligne(g, ENCRE, 3, x - 4, y - 3, x - 4, y + h);
  ogive(g, cx, y + 2, 104, y + h); g.fillStyle = OR[1]; g.fill(); trait(g, ENCRE, 3);
  ogive(g, cx, y + 5, 98, y + h); trait(g, `${OR[0]}c0`, 1.4);
  ogive(g, cx, y + 12, 86, y + h); g.fillStyle = horizontal(g, cx - 43, cx + 43, '#8a5530', '#6a3d24', '#472717'); g.fill(); trait(g, ENCRE, 2.6);
  g.save(); g.clip();
  for (const d of [-28, -14, 14, 28]) ligne(g, '#2a1512a0', 1.6, cx + d, y, cx + d, y + h);
  ligne(g, ENCRE, 3, cx, y, cx, y + h);
  for (const v of [48, 112]) { g.fillStyle = '#2b2436'; g.fillRect(cx - 44, y + v, 88, 9); g.fillStyle = '#6b6284'; g.fillRect(cx - 44, y + v, 88, 2); for (const d of [-34, -20, -8, 8, 20, 34]) { rond(g, cx + d, y + v + 5, 2.2); g.fillStyle = OR[1]; g.fill(); } }
  g.restore();
  for (const s of [-1, 1]) { rond(g, cx + s * 10, y + 84, 5.5); trait(g, ENCRE, 4.4); trait(g, OR[0], 2.2); }
}

/** Le fond de l'écran, de y0 à y1. L : la première place de chaque table et sa largeur. */
const salle = (W, y0, y1, L, mur, sol) => toile(W, y1 - y0, (g) => {
  g.translate(0, -y0);
  const base = L[0][1] + 92;
  g.fillStyle = '#1a1230'; g.fillRect(0, y0, W, y1 - y0);
  if (sol) g.drawImage(sol, 300, 0, 820, sol.height * 0.7, 0, base - 6, W, y1 - base + 6);
  if (mur) g.drawImage(mur, 1040, 40, 1080, 700, 0, y0 - 80, W, base - y0 + 84);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = vertical(g, y0, y1, '#c08a86', '#a87a86', '#6d5a80'); g.fillRect(0, y0, W, y1 - y0);
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = vertical(g, base - 6, base + 26, '#0a0614c0', '#0a061400'); g.fillRect(0, base - 6, W, 32);
  for (const [x, y, r, a] of [[0, 190, 210, 0.42], [W, 190, 210, 0.42], [W / 2, 330, 330, 0.2]]) halo(g, x, y, r, '#ff9a4a', a);
  const v = g.createRadialGradient(W / 2, 300, 150, W / 2, 310, 420); v.addColorStop(0, '#0c081800'); v.addColorStop(1, '#0c0818b8'); g.fillStyle = v; g.fillRect(0, y0, W, y1 - y0);
  g.fillStyle = vertical(g, y0, y0 + 26, '#0c0818', '#0c081800'); g.fillRect(0, y0, W, 26);
  g.fillStyle = vertical(g, y1 - 14, y1, '#0c081800', '#0c0818'); g.fillRect(0, y1 - 14, W, 14);
  porte(g);
  L.forEach(([x, y, n, pas], l) => {
    table(g, x - 12, y + TABLE, pas * n - 4 + 24);
    for (let i = 0; i < n; i++) plaque(g, x + i * pas, y + 110);
    for (let i = 1; i < n; i++) (i + l) % 2 ? chope(g, x + i * pas - 2, y + TABLE + 7) : miche(g, x + i * pas - 2, y + TABLE + 8);
  });
});

/** Le portrait sans son fond uni : le chasseur s'assoit pour de vrai. On n'efface que ce qui touche les bords. */
export function detoure(img) {
  const n = 256;
  const m = document.createElement('canvas'); m.width = m.height = n;
  const g = m.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, n, n);
  const d = g.getImageData(0, 0, n, n); const p = d.data;
  // Tous les fonds sont du même bleu nuit, plus ou moins clair : on compare la teinte, pas la clarté, pour ne pas manger les cheveux noirs.
  const ecart = (i) => { const b = p[i * 4 + 2]; return Math.abs(p[i * 4 + 1] - 0.46 * b) + Math.max(0, p[i * 4] - 0.16 * b) + Math.max(0, 60 - b) * 1.5; };
  const vu = new Uint8Array(n * n); const pile = [];
  for (let i = 0; i < n; i++) pile.push(i, i * n, i * n + n - 1);
  while (pile.length) {
    const i = pile.pop();
    if (vu[i]) continue;
    vu[i] = 1;
    const e = ecart(i);
    if (e > 15) { p[i * 4 + 3] = Math.min(255, 255 * (e - 8) / 34); continue; } // le bord, adouci
    p[i * 4 + 3] = 0;
    const x = i % n;
    if (x) pile.push(i - 1); if (x < n - 1) pile.push(i + 1); if (i >= n) pile.push(i - n); if (i < n * (n - 1)) pile.push(i + n);
  }
  for (let i = 0; i < n * n; i++) { const x = Math.min(i % n, n - 1 - (i % n)); if (x < 16) p[i * 4 + 3] *= x / 16; } // une épaule coupée par le cadre s'efface en douceur
  g.putImageData(d, 0, 0);
  return m;
}

export function creeDecor(W, y0, y1, L) {
  const s = {};
  let fond = null; let pret = -1;
  return {
    y0,
    objet(nom) { return s[nom] ??= { chaise, drap, bougie, flamme }[nom](); },
    /** Peinte à la première visite, puis une seconde fois si les textures arrivent après. */
    fond(mur, sol) { const k = +!!mur + +!!sol; if (k !== pret) { pret = k; fond = salle(W, y0, y1, L, mur, sol); } return fond; },
  };
}
