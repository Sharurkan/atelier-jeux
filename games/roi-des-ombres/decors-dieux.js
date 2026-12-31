// Le décor des cartes des six dieux : ciel, forêt, abysses, brasier, lune et soleil. Peint une fois, puis gardé.
import { halo, TAU } from './trait.js';

const L = 440, H = 471, Z = 1.5; // la taille du décor sur une carte, et sa finesse
export const FACES = {
  seraphin: { titre: 'Dieu de l’air', coul: '#9fd8ff', ciel: ['#0f2450', '#2f6aa6', '#6fa9d2'] },
  sylve: { titre: 'Déesse de la terre', coul: '#6dff9a', ciel: ['#071a14', '#12472c', '#4f8f4a'] },
  abysse: { titre: 'Dieu des eaux', coul: '#5fd4ff', ciel: ['#0d5c86', '#07355f', '#03122e'] },
  brasier: { titre: 'Dieu du feu', coul: '#ff8a3c', ciel: ['#1c0509', '#6a1510', '#e0571c'] },
  faucheuse: { titre: 'Déesse de la mort', coul: '#b078ff', ciel: ['#07050f', '#1c1038', '#4b2a78'] },
  aurore: { titre: 'Déesse de la vie', coul: '#ffd766', ciel: ['#1a1c4e', '#4a2f66', '#a8603c'] },
};
const hasard = (i, k = 1) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

function rayons(g, x, y, r, n, coul, a, tour = 0) {
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const b = tour + i / n * TAU, l = (0.05 + 0.07 * hasard(i, 3)) * 14 / n, R = r * (0.7 + 0.3 * hasard(i, 4)), d = g.createRadialGradient(x, y, 0, x, y, R);
    d.addColorStop(0, coul); d.addColorStop(1, coul + '00'); g.globalAlpha = a; g.fillStyle = d;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b - l) * R, y + Math.sin(b - l) * R); g.lineTo(x + Math.cos(b + l) * R, y + Math.sin(b + l) * R); g.fill();
  }
  g.restore();
}
/** Un nuage en boules, à fond plat : clair en haut, il se perd vers le bas. */
function nuage(g, x, y, l, haut, bas, a, i) {
  g.save(); g.globalAlpha = a; const d = g.createLinearGradient(0, y - l * 0.32, 0, y + l * 0.14); d.addColorStop(0, haut); d.addColorStop(1, bas); g.fillStyle = d; g.beginPath();
  for (let k = 0; k < 7; k++) { const u = k / 6 * 2 - 1, r = l * (0.1 + 0.12 * (1 - u * u) + 0.05 * hasard(k, i)); g.moveTo(x + u * l * 0.5 + r, y - r * 0.6); g.arc(x + u * l * 0.5, y - r * 0.6, r, 0, TAU); }
  g.fill(); g.restore();
}
function vagues(g, y, haut, coul, k, ph) { g.fillStyle = coul; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= L; x += 8) g.lineTo(x, y + Math.sin(x * k + ph) * haut + Math.sin(x * k * 2.3 + ph * 2) * haut * 0.4); g.lineTo(L, H); g.fill(); }
function flamme(g, x, y, l, h, coul) { g.fillStyle = coul; g.beginPath(); g.moveTo(x - l, y); g.quadraticCurveTo(x - l * 1.1, y - h * 0.4, x - l * 0.15, y - h * 0.62); g.quadraticCurveTo(x + l * 0.1, y - h * 0.8, x + l * 0.05, y - h); g.quadraticCurveTo(x + l * 1.25, y - h * 0.5, x + l, y); g.fill(); }

const SCENES = {
  seraphin(g) {
    halo(g, 220, 120, 230, '#eaf8ff', 0.75); rayons(g, 220, 120, 420, 16, '#dff3ff', 0.3);
    for (const [x, y, l, a] of [[70, 150, 190, 0.35], [390, 190, 210, 0.4], [40, 330, 260, 0.6], [410, 360, 280, 0.65], [220, 440, 460, 0.8]]) nuage(g, x, y, l, '#cfe6f7', '#3f78ac00', a * 0.85, x);
    g.strokeStyle = '#ffffff'; g.lineCap = 'round'; // les courants de vent
    for (let i = 0; i < 6; i++) { const y = 70 + i * 62, x = hasard(i, 7) * 200; g.globalAlpha = 0.35; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 90, y - 26, x + 150, y + 22, x + 230, y - 8); g.arc(x + 230, y - 22, 14, 1.5, -2.2, true); g.stroke(); }
    g.globalAlpha = 1;
  },
  sylve(g) {
    halo(g, 220, 150, 220, '#d8ff9a', 0.7); rayons(g, 250, -40, 560, 18, '#e6ffb0', 0.28);
    for (let p = 0; p < 3; p++) for (let i = 0; i < 7; i++) { // les troncs, du plus loin au plus proche
      const x = i / 6 * 520 - 40 + 40 * hasard(i, p + 1), l = 10 + p * 9 + 8 * hasard(i, p + 5); if (p === 2 && x > 90 && x < 350) continue;
      g.fillStyle = ['#2f6a3c', '#1b4a2c', '#0a2418'][p]; g.beginPath(); g.moveTo(x - l * 1.7, H); g.quadraticCurveTo(x - l * 0.6, H * 0.6, x - l * 0.7, 0); g.lineTo(x + l * 0.7, 0); g.quadraticCurveTo(x + l * 0.6, H * 0.6, x + l * 1.7, H); g.fill();
    }
    for (let i = 0; i < 90; i++) { const x = hasard(i, 11) * L, haut = i % 3, y = haut ? hasard(i, 12) * 74 - 8 : H - hasard(i, 12) * 90, r = 14 + 18 * hasard(i, 13); g.save(); g.translate(x, y); g.rotate(hasard(i, 14) * TAU); g.fillStyle = ['#0d2f1c', '#1c5a30', '#3b8a44'][i % 3]; g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(0, -r * 0.7, r, 0); g.quadraticCurveTo(0, r * 0.7, -r, 0); g.fill(); g.restore(); }
    for (let i = 0; i < 22; i++) halo(g, hasard(i, 15) * L, 60 + hasard(i, 16) * 380, 9, '#d8ff8a', 0.9); // les lucioles
  },
  abysse(g) {
    halo(g, 220, 0, 300, '#9ff2ff', 0.7); rayons(g, 220, -60, 520, 20, '#a8f4ff', 0.3);
    vagues(g, 350, 14, '#0a4a7acc', 0.018, 1); vagues(g, 390, 12, '#073561e0', 0.024, 3); vagues(g, 430, 9, '#04204a', 0.03, 5);
    for (const s of [0, 1]) for (let i = 0; i < 5; i++) { // les algues
      const x = s ? L - 14 - i * 20 : 14 + i * 20, h = 210 - i * 34; g.strokeStyle = i % 2 ? '#0f6a78' : '#0a4a62'; g.lineCap = 'round'; g.lineWidth = 11 - i; g.beginPath(); g.moveTo(x, H); g.bezierCurveTo(x - 26, H - h * 0.35, x + 26, H - h * 0.65, x - 6, H - h); g.stroke();
    }
    for (let i = 0; i < 34; i++) { const x = hasard(i, 21) * L, y = hasard(i, 22) * 420, r = 2 + 9 * hasard(i, 23) ** 2; g.globalAlpha = 0.65; g.lineWidth = 1.6; g.strokeStyle = '#c8f8ff'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - r * 0.35, y - r * 0.35, r * 0.22, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  },
  brasier(g) {
    halo(g, 220, 330, 330, '#ff8a2c', 0.8);
    g.fillStyle = '#2a0a0c'; g.beginPath(); g.moveTo(0, 330); g.lineTo(70, 200); g.lineTo(120, 262); g.lineTo(210, 118); g.lineTo(250, 118); g.lineTo(330, 252); g.lineTo(380, 190); g.lineTo(L, 310); g.lineTo(L, H); g.lineTo(0, H); g.fill(); // le volcan
    halo(g, 230, 112, 120, '#ffb04a', 0.95); g.strokeStyle = '#ff8a2c'; g.lineWidth = 6; g.lineJoin = 'round'; for (const p of [[230, 118, 218, 170, 240, 214, 222, 270, 246, 330], [236, 118, 268, 180, 262, 226, 300, 290]]) { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); }
    for (const [n, h, c] of [[9, 230, '#8a1c10'], [10, 170, '#e0501a'], [11, 112, '#ffb03a']]) for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * L + 16 * (hasard(i, h) - 0.5), bord = Math.abs(x / L - 0.5) * 1.3 + 0.45; flamme(g, x, H + 4, L / n * 0.75, h * bord * (0.75 + 0.5 * hasard(i, h + 1)), c); }
    for (let i = 0; i < 44; i++) { const r = 1.4 + 2.6 * hasard(i, 33); g.fillStyle = i % 3 ? '#ffb04a' : '#ffe9a8'; g.beginPath(); g.arc(hasard(i, 31) * L, hasard(i, 32) * 400, r, 0, TAU); g.fill(); }
  },
  faucheuse(g) {
    for (let i = 0; i < 60; i++) { g.globalAlpha = 0.3 + 0.7 * hasard(i, 43); g.fillStyle = '#e6d8ff'; g.beginPath(); g.arc(hasard(i, 41) * L, hasard(i, 42) * 300, 0.8 + 1.3 * hasard(i, 44), 0, TAU); g.fill(); } g.globalAlpha = 1;
    halo(g, 220, 150, 250, '#b078ff', 0.75); const d = g.createRadialGradient(190, 120, 20, 220, 150, 118); d.addColorStop(0, '#f6eeff'); d.addColorStop(0.7, '#cbb0f0'); d.addColorStop(1, '#8a62c8'); g.fillStyle = d; g.beginPath(); g.arc(220, 150, 116, 0, TAU); g.fill();
    g.fillStyle = '#9a7ad060'; for (const [x, y, r] of [[170, 110, 20], [262, 96, 13], [280, 170, 24], [206, 210, 15], [150, 176, 11]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    g.strokeStyle = '#0a0616'; g.lineCap = 'round'; for (const s of [0, 1]) { const b = (x, y, a, l, w) => { if (w < 1.2) return; const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); b(X, Y, a + 0.42, l * 0.76, w * 0.66); b(X, Y, a - 0.36, l * 0.8, w * 0.66); }; b(s ? L + 4 : -4, 470, s ? -1.75 : -1.4, 110, 20); } // les arbres morts
    g.fillStyle = '#0d0820'; g.beginPath(); g.moveTo(0, 400); g.quadraticCurveTo(120, 372, 220, 398); g.quadraticCurveTo(330, 424, L, 384); g.lineTo(L, H); g.lineTo(0, H); g.fill();
    for (const [x, y, k] of [[74, 408, 1], [356, 412, 1.15], [128, 420, 0.8]]) { g.fillStyle = '#1d1438'; g.beginPath(); g.moveTo(x - 17 * k, y); g.lineTo(x - 17 * k, y - 34 * k); g.arc(x, y - 34 * k, 17 * k, Math.PI, 0); g.lineTo(x + 17 * k, y); g.fill(); g.lineWidth = 2; g.strokeStyle = '#6a48a8'; g.stroke(); }
  },
  aurore(g) {
    halo(g, 220, 200, 260, '#ffc65c', 0.5); rayons(g, 220, 190, 460, 26, '#ffd98a', 0.26);
    g.strokeStyle = '#ffe9a0'; for (const [r, w, a] of [[132, 3, 0.75], [148, 1.5, 0.6], [196, 2, 0.35]]) { g.globalAlpha = a; g.lineWidth = w; g.beginPath(); g.arc(220, 190, r, 0, TAU); g.stroke(); } g.globalAlpha = 1;
    for (const [x, y, l, a] of [[50, 350, 260, 0.75], [400, 370, 270, 0.75], [220, 445, 460, 0.9], [30, 90, 150, 0.35], [410, 70, 170, 0.35]]) nuage(g, x, y, l, '#f0b878', '#a8603c00', a * 0.8, x);
  },
};
const peints = new Map();
/** Le décor d'un dieu, en 440 x 471 (à dessiner à cette taille). Rien pour une autre ombre. */
export function decorDieu(id) {
  if (!SCENES[id]) return null;
  let c = peints.get(id);
  if (!c) {
    peints.set(id, c = document.createElement('canvas')); c.width = L * Z; c.height = H * Z; const g = c.getContext('2d'), F = FACES[id]; g.scale(Z, Z);
    const d = g.createLinearGradient(0, 0, 0, H); F.ciel.forEach((x, i) => d.addColorStop(i / 2, x)); g.fillStyle = d; g.fillRect(0, 0, L, H);
    SCENES[id](g);
    const v = g.createRadialGradient(220, 215, 150, 220, 235, 350); v.addColorStop(0, '#0000'); v.addColorStop(1, '#05030cb0'); g.fillStyle = v; g.fillRect(0, 0, L, H); // les bords plus sombres : le regard va au dieu
  }
  return c;
}
