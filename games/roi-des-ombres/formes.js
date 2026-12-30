// Skins des ombres : 0 Ombre, 1 Élite (rouge sombre, cristaux), 2 Général (argent, couronne, cape de fumée). Les mêmes pour toutes les ombres.
import { halo, dur, ligne } from './trait.js';
import { FICHES_MONSTRES } from './fiches.js';

// p : [clair, base, ombre, détail], comme dans monstres.js. rampe : même chose pour les illustrations (creux → lumières).
export const FORMES_OMBRE = [
  { aura: '#7a3dff', oeil: '#d9a8ff', p: ['#5b3fa8', '#2a1c5c', '#150c34', '#a36bff'], rampe: [[7, 4, 18], [30, 18, 66], [92, 58, 190], [214, 176, 255]] },
  { aura: '#ff1f38', oeil: '#ffb8a8', p: ['#8c1a2e', '#30080f', '#120308', '#ff3a4a'], rampe: [[8, 2, 5], [40, 6, 16], [158, 18, 38], [255, 120, 104]] },
  { aura: '#eceaff', oeil: '#ffffff', p: ['#9694be', '#2e2c48', '#0a0914', '#eceaff'], rampe: [[10, 9, 20], [46, 44, 72], [150, 148, 190], [255, 255, 255]] },
];
// 3 à 5 : les mêmes, corrompues. Le corps garde la couleur de son niveau, c'est le sceau d'or qui le dit.
FORMES_OMBRE.push(...FORMES_OMBRE);
/** La couleur de la corruption, partout dans le jeu. */
export const CORROMPU = { vif: '#ffc02e', clair: '#ffe07a' };

const sceaux = {};
/** Le sceau de la corruption, peint une fois. simple : sans les graduations, pour la médaille. */
function sceau(simple) {
  if (sceaux[simple]) return sceaux[simple];
  const m = document.createElement('canvas'); m.width = m.height = simple ? 96 : 384;
  const c = m.getContext('2d');
  c.translate(m.width / 2, m.width / 2);
  c.scale(m.width / 2.3, m.width / 2.3); // l'unité : le rayon du grand cercle
  c.lineJoin = 'round';
  for (const [l, coul] of simple ? [[0.24, '#1a0b02'], [0.12, CORROMPU.vif]] : [[0.1, '#1a0b02d0'], [0.05, CORROMPU.vif], [0.016, '#fff6cc']]) {
    c.lineWidth = l; c.strokeStyle = coul;
    for (const r of simple ? [0.98] : [1, 0.8]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }
    c.beginPath();
    for (let i = 0; i < 5; i++) { const a = i * 2.513 - 1.571; const r = simple ? 0.86 : 0.8; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath(); c.stroke();
    if (!simple) for (let i = 0; i < 14; i++) { const a = i * 0.449; c.beginPath(); c.moveTo(Math.cos(a) * 0.86, Math.sin(a) * 0.86); c.lineTo(Math.cos(a + 0.1) * 0.95, Math.sin(a + 0.1) * 0.95); c.stroke(); }
  }
  return (sceaux[simple] = m);
}
/** Sous les pattes d'une ombre corrompue, avant le corps. l : demi-largeur. */
export function sceauSol(c, l, t, force = 1) {
  const a = c.globalAlpha;
  c.globalAlpha = a * force;
  halo(c, 0, 0, l * 1.2, CORROMPU.vif, 0.55 + 0.12 * Math.sin(t * 2.4), l * 0.35);
  c.save();
  c.translate(0, 2); c.scale(1, 0.24); c.rotate(t * 0.35);
  c.drawImage(sceau(false), -l * 1.15, -l * 1.15, l * 2.3, l * 2.3);
  c.restore();
  c.globalAlpha = a;
}
/** Le sceau se trace en traits de feu. p : 0 (rien) à 1 (complet, il ressemble alors à sceauSol). */
export function graveSceau(c, l, t, p) {
  if (p <= 0) return;
  halo(c, 0, 0, l * 1.2, '#ff8a1a', 0.7 * p, l * 0.35);
  c.save();
  c.translate(0, 2); c.scale(1, 0.24); c.rotate(t * 0.35);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const a1 = Math.min(1, p / 0.55) * 6.2832;
  const a2 = Math.max(0, Math.min(1, (p - 0.15) / 0.5)) * 6.2832;
  const n = Math.max(0, Math.min(1, (p - 0.4) / 0.6)) * 5; // les cinq branches, l'une après l'autre
  let px = 0; let py = -l * 0.8;
  for (let k = 0; k < 3; k++) {
    c.lineWidth = l * (k === 0 ? 0.16 : k === 1 ? 0.07 : 0.025);
    c.strokeStyle = k === 0 ? '#ff5a1080' : k === 1 ? CORROMPU.vif : '#fffbe0';
    c.beginPath(); c.arc(0, 0, l, -1.571, -1.571 + a1); c.stroke();
    if (a2) { c.beginPath(); c.arc(0, 0, l * 0.8, -1.571 - a2, -1.571); c.stroke(); }
    if (!n) continue;
    c.beginPath(); c.moveTo(0, -l * 0.8);
    for (let i = 0; i < 5 && i < n; i++) {
      const u = Math.min(1, n - i);
      const b = i * 2.513 - 1.571;
      px = (Math.cos(b) * (1 - u) + Math.cos(b + 2.513) * u) * l * 0.8;
      py = (Math.sin(b) * (1 - u) + Math.sin(b + 2.513) * u) * l * 0.8;
      c.lineTo(px, py);
    }
    c.stroke();
  }
  if (p < 1) { // la pointe de feu qui trace
    if (a1 < 6.28) halo(c, Math.cos(a1 - 1.571) * l, Math.sin(a1 - 1.571) * l, l * 0.4, '#fff0b0', 1);
    if (n) halo(c, px, py, l * 0.4, '#fff0b0', 1);
  }
  c.restore();
}
/** Les étincelles qui montent du sceau, devant le corps. */
export function etincelles(c, l, t, force = 1) {
  const a = c.globalAlpha;
  c.fillStyle = CORROMPU.clair;
  for (let i = 0; i < 9; i++) {
    const u = (t * (0.22 + (i % 3) * 0.05) + i * 0.381) % 1;
    const x = Math.sin(i * 2.4 + 1) * l * 0.95 + Math.sin(t * 1.4 + i) * 5;
    const y = 4 - u * l * 1.05;
    const r = 2 + (i % 3) * 0.9;
    c.globalAlpha = a * force * Math.min(1, u * 8) * (1 - u);
    c.beginPath(); c.moveTo(x, y - r * 1.9); c.lineTo(x + r, y); c.lineTo(x, y + r * 1.9); c.lineTo(x - r, y); c.fill();
  }
  c.globalAlpha = a;
}
/** La même marque en petit, sur un portrait. */
export function medaille(c, x, y, r) {
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = '#1a0b02'; c.fill();
  const q = r * 0.98;
  c.drawImage(sceau(true), x - q, y - q, q * 2, q * 2);
}

// Repères par corps : t sommet de la tête [x, y, demi-largeur, inclinaison], d dos (cape), e pointes [x, y, angle, taille], v centre du torse.
const REPERES = {
  gobelin: { t: [-6, 122, 21, 0], d: [16, 78], e: [[24, 76, 0.7, 24], [30, 62, 1.1, 18], [-26, 78, -0.7, 16]], v: [0, 60, 20] },
  loup: { t: [-46, 94, 15, -0.12], d: [6, 88], e: [[-8, 90, -0.1, 32], [14, 88, 0.2, 30], [36, 82, 0.5, 26]], v: [4, 60, 30] },
  araignee: { t: [-18, 80, 17, 0], d: [40, 100], e: [[34, 98, -0.2, 28], [52, 100, 0.15, 32], [70, 92, 0.5, 26]], v: [52, 68, 24] },
  spectre: { t: [0, 153, 24, 0], d: [22, 104], e: [[30, 108, 0.7, 28], [-30, 108, -0.7, 24], [36, 92, 1.1, 20]], v: [4, 62, 22] },
  golem: { t: [-4, 154, 19, 0], d: [30, 112], e: [[46, 112, 0.35, 34], [62, 104, 0.7, 26], [-46, 112, -0.35, 28]], v: [0, 86, 34] },
  chevalier: { t: [0, 166, 17, 0], d: [28, 128], e: [[36, 134, 0.4, 32], [44, 124, 0.8, 24], [-26, 130, -0.6, 20]], v: [4, 96, 22] },
  neant: { t: [-50, 181, 14, -0.1], tA: [-74, 158, 14, -0.02], d: [4, 104], e: [], v: [-40, 92, 20] }, // tA : tête pendant l'attaque
  demon: { t: [-6, 150, 16, 0], d: [24, 110], e: [[30, 112, 0.6, 28], [-26, 114, -0.6, 24], [36, 100, 1, 20]], v: [0, 84, 20] },
  dragon: { t: [-32, 146, 17, -0.05], d: [22, 118], e: [[4, 116, -0.2, 30], [22, 108, 0.2, 32], [40, 98, 0.6, 26]], v: [6, 72, 28] },
};
export const rep = (e) => FICHES_MONSTRES[e.id]?.rep ?? REPERES[REPERES[e.id] ? e.id : e.corps];

let fum;
/** Fumée noire au sol. */
export function fumee(c, t, l, alpha) {
  if (!fum) {
    fum = document.createElement('canvas');
    fum.width = fum.height = 96;
    const g = fum.getContext('2d');
    const d = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    d.addColorStop(0, '#07030fee');
    d.addColorStop(0.5, '#0d0620a0');
    d.addColorStop(1, '#0d062000');
    g.fillStyle = d;
    g.fillRect(0, 0, 96, 96);
  }
  const a = c.globalAlpha;
  c.globalAlpha = a * alpha;
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * l * 0.4 + Math.sin(t * 0.9 + i * 2) * l * 0.12;
    const r = l * (0.42 + 0.06 * Math.sin(t * 1.3 + i));
    c.drawImage(fum, x - r, -r * 0.42, r * 2, r * 0.8);
  }
  c.globalAlpha = a;
}

function pointe(c, x, y, a, h, clair, sombre) {
  c.save();
  c.translate(x, -y);
  c.rotate(a);
  dur(c, [-h * 0.26, h * 0.2, 0, -h, h * 0.26, h * 0.2]);
  c.fillStyle = sombre; c.fill();
  c.lineWidth = 2; c.strokeStyle = '#05030c'; c.stroke();
  dur(c, [-h * 0.13, h * 0.1, 0, -h * 0.86, h * 0.03, h * 0.12]);
  c.fillStyle = clair; c.fill();
  c.restore();
}

/** Derrière le corps : cape de fumée (Général), pointes. */
export function derriere(c, e, t, forme) {
  if (!forme) return;
  const r = rep(e);
  const [, , , det] = FORMES_OMBRE[forme].p;
  const general = forme % 3 === 2;
  if (general) {
    const [x, y] = r.d;
    const w = (k) => Math.sin(t * 2.3 + k) * 7;
    const bas = Math.max(8, y * 0.12);
    c.beginPath();
    c.moveTo(x - 16, -y - 4);
    c.quadraticCurveTo(x + 34, -y - 2 + w(0), x + 62 + w(1), -y * 0.62);
    c.quadraticCurveTo(x + 74 + w(2), -y * 0.36, x + 92 + w(3), -bas);
    c.lineTo(x + 70 + w(2), -bas - 16);
    c.lineTo(x + 58 + w(4), -bas + 6);
    c.lineTo(x + 40 + w(3), -bas - 14);
    c.lineTo(x + 22 + w(5), -bas + 6);
    c.lineTo(x - 6, -bas - 10);
    c.closePath();
    c.fillStyle = '#0b0612e6'; c.fill();
    c.lineWidth = 2.4; c.strokeStyle = `${FORMES_OMBRE[forme].aura}b0`; c.stroke();
  }
  for (const [x, y, a, h] of r.e) pointe(c, x, y - 2, a, h * (general ? 1.12 : 1), det, FORMES_OMBRE[forme].p[1]);
}

/** Devant le corps : veines lumineuses, couronne. */
export function devant(c, e, t, forme, attaque, calme, film) {
  if (!forme) return;
  const r = rep(e);
  const F = FORMES_OMBRE[forme];
  const vx = r.v[0] + (film ? film[2][0] : 0);
  const vy = r.v[1] + (film ? film[2][1] : 0);
  const vr = r.v[2];
  const a = c.globalAlpha;
  c.globalAlpha = a * (calme ? 0.35 : 1) * (0.65 + 0.3 * Math.sin(t * 3.2));
  for (let i = 0; i < 3; i++) {
    const s = i - 1;
    ligne(c, F.p[3], 2.4, vx + s * vr * 0.2, -vy + vr * 0.1, vx + s * vr * 0.65, -vy - vr * (0.35 - i * 0.1), vx + s * vr * 0.5 + 5, -vy - vr * 0.7, vx + s * vr, -vy - vr * 0.95);
  }
  c.globalAlpha = a;
  halo(c, vx, -vy, vr * 1.3, F.aura, (0.5 + 0.2 * Math.sin(t * 3.2)) * (calme ? 0.25 : 1));
  if (forme % 3 < 2) return;
  const [x, y, l, inc] = (attaque && r.tA) || r.t;
  c.save();
  if (film) { c.translate(film[1][0], -film[1][1]); c.rotate(0.08 + film[1][2]); } else { c.translate(x, -y); c.rotate(inc); }
  const L = Math.min(l, TETE[e.id] ?? 18) * 0.84;
  c.drawImage(couronne(F.aura), -L * 1.5, -L * 2.2, L * 3, L * 3);
  halo(c, 0, -L * 0.8, L * 1.2, F.aura, calme ? 0.12 : 0.36);
  c.restore();
}

const TETE = { colosse: 17, seigneur: 15, neant: 13 }; // demi-largeur de la couronne, quand le front est plus étroit que la tête
const couronnes = new Map();
/** La couronne d'un Général : un cercle de fer noir, cinq pointes, des pierres et un liseré à la couleur de l'ombre. Peinte une fois. */
function couronne(coul) {
  let m = couronnes.get(coul);
  if (m) return m;
  m = document.createElement('canvas'); m.width = m.height = 192;
  const c = m.getContext('2d');
  c.translate(96, 140.8); c.scale(64, 64); // l'unité : la demi-largeur du front
  c.lineJoin = 'round';
  const encre = '#1a0b08';
  const or = (x0, x1, a, b, d) => { const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, a); g.addColorStop(0.45, b); g.addColorStop(1, d); return g; };
  const trace = (P, coulF, l = 0.09) => { c.beginPath(); P(); c.closePath(); c.fillStyle = coulF; c.fill(); if (l) { c.lineWidth = l; c.strokeStyle = encre; c.stroke(); } };
  // l'arrière du cercle et ses pointes, dans l'ombre
  trace(() => { c.moveTo(-0.92, -0.3); c.lineTo(-0.55, -1.12); c.lineTo(-0.28, -0.52); c.lineTo(0, -1.2); c.lineTo(0.28, -0.52); c.lineTo(0.55, -1.12); c.lineTo(0.92, -0.3); c.ellipse(0, -0.3, 0.92, 0.2, 0, 0, Math.PI, true); }, '#120a1c');
  // les pointes de devant : une arête sépare la face claire de la face sombre
  const pointes = [[-0.98, -0.2, -1.2, -1.32, -0.52, -0.02], [-0.5, -0.02, -0.02, -1.72, 0.5, -0.02], [0.52, -0.02, 1.2, -1.32, 0.98, -0.2]];
  for (const [x0, y0, x, y, x1, y1] of pointes) {
    trace(() => { c.moveTo(x0 - 0.02, y0); c.quadraticCurveTo((x0 + x) / 2 + 0.1 * Math.sign(x + 0.1), (y0 + y) / 2 + 0.12, x, y); c.quadraticCurveTo((x1 + x) / 2 - 0.1 * Math.sign(x + 0.1), (y1 + y) / 2 + 0.12, x1 + 0.02, y1); c.lineTo(x1, y1 + 0.2); c.lineTo(x0, y0 + 0.2); }, or(x0, x1, '#7d6e98', '#453a60', '#1c1430'));
    trace(() => { c.moveTo(x, y + 0.14); c.quadraticCurveTo((x1 + x) / 2 - 0.06, (y1 + y) / 2 + 0.14, x1 - 0.04, y1); c.lineTo((x0 + x1) / 2 + 0.06, y1); }, '#0b0614b0', 0);
    c.beginPath(); c.arc(x, y - 0.02, 0.1, 0, 7); c.fillStyle = coul; c.fill(); c.lineWidth = 0.06; c.strokeStyle = encre; c.stroke();
  }
  // le bandeau, bombé
  trace(() => { c.moveTo(-1, -0.28); c.quadraticCurveTo(0, 0.12, 1, -0.28); c.lineTo(0.96, 0.08); c.quadraticCurveTo(0, 0.52, -0.96, 0.08); }, or(-1, 1, '#6d5f86', '#3a2f52', '#170f26'));
  c.lineWidth = 0.045; c.strokeStyle = coul;
  c.beginPath(); c.moveTo(-0.9, -0.17); c.quadraticCurveTo(0, 0.21, 0.9, -0.17); c.stroke();
  c.strokeStyle = '#0b0614';
  c.beginPath(); c.moveTo(-0.9, 0); c.quadraticCurveTo(0, 0.42, 0.9, 0); c.stroke();
  // les pierres
  for (const [x, y, r] of [[0, 0.1, 0.19], [-0.6, -0.02, 0.1], [0.6, -0.02, 0.1]]) {
    trace(() => { c.moveTo(x, y - r * 1.25); c.lineTo(x + r, y); c.lineTo(x, y + r * 1.25); c.lineTo(x - r, y); }, coul, 0.06);
    trace(() => { c.moveTo(x, y - r * 0.95); c.lineTo(x - r * 0.7, y); c.lineTo(x - r * 0.05, y); }, '#ffffffc0', 0);
  }
  couronnes.set(coul, m);
  return m;
}
