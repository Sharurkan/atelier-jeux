// Les marques d'un compagnon : il garde ses couleurs de monstre, un ruban turquoise et une clochette disent qu'il est avec toi. 0 au départ, 1 et 2 évolué.
import { halo, dur } from './trait.js';
import { FICHES_MONSTRES } from './fiches.js';

// aura : la couleur de chaque forme dans tout le jeu. ruban : [clair, base, creux].
export const FORMES_OMBRE = [
  { aura: '#2fd6c4', ruban: ['#9ff5ea', '#1fb9a9', '#0c6a66'] },
  { aura: '#5cb4ff', ruban: ['#c4e6ff', '#3d8fe6', '#1b4c94'] },
  { aura: '#f0ecff', ruban: ['#ffffff', '#cfc8ea', '#7d74a6'] },
];
// 3 à 5 : les mêmes, de la lignée d'or. C'est le sceau qui le dit.
FORMES_OMBRE.push(...FORMES_OMBRE);
/** La couleur de la lignée d'or, partout dans le jeu. */
export const CORROMPU = { vif: '#ffc02e', clair: '#ffe07a' };

const sceaux = {};
/** Le sceau d'or, peint une fois. simple : sans les graduations, pour la médaille. */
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
    for (let i = 0; i < 7; i++) { const a = i * 2.693 - 1.571; const r = simple ? 0.86 : 0.8; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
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
  const n = Math.max(0, Math.min(1, (p - 0.4) / 0.6)) * 7; // les sept branches, l'une après l'autre
  let px = 0; let py = -l * 0.8;
  for (let k = 0; k < 3; k++) {
    c.lineWidth = l * (k === 0 ? 0.16 : k === 1 ? 0.07 : 0.025);
    c.strokeStyle = k === 0 ? '#ff5a1080' : k === 1 ? CORROMPU.vif : '#fffbe0';
    c.beginPath(); c.arc(0, 0, l, -1.571, -1.571 + a1); c.stroke();
    if (a2) { c.beginPath(); c.arc(0, 0, l * 0.8, -1.571 - a2, -1.571); c.stroke(); }
    if (!n) continue;
    c.beginPath(); c.moveTo(0, -l * 0.8);
    for (let i = 0; i < 7 && i < n; i++) {
      const u = Math.min(1, n - i);
      const b = i * 2.693 - 1.571;
      px = (Math.cos(b) * (1 - u) + Math.cos(b + 2.693) * u) * l * 0.8;
      py = (Math.sin(b) * (1 - u) + Math.sin(b + 2.693) * u) * l * 0.8;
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
/** Les étincelles qui montent du sol, devant le corps. */
export function etincelles(c, l, t, force = 1, coul = CORROMPU.clair) {
  const a = c.globalAlpha;
  c.fillStyle = coul;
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

/** Le ruban et sa clochette, au cou du compagnon. film : ses repères sur l'image montrée, pour suivre le corps. */
export function ruban(c, e, t, forme, attaque, film) {
  const r = rep(e), [clair, base, creux] = FORMES_OMBRE[forme].ruban;
  const [tx, ty, tl] = (attaque && r.tA) || r.t;
  const [hx, hy] = film ? film[1] : [tx, ty];
  const vx = r.v[0] + (film ? film[2][0] : 0), vy = r.v[1] + (film ? film[2][1] : 0);
  const d = Math.hypot(vx - hx, vy - hy) || 1, q = Math.min(0.62, (tl * 1.7) / d); // sous la tête, sans descendre plus bas que la poitrine
  const x = hx + (vx - hx) * q, y = -(hy + (vy - hy) * q), l = Math.max(9, Math.min(17, tl * 0.8)) * (1 + (forme % 3) * 0.1);
  const pan = (s, k) => { // un pan qui flotte
    const w = Math.sin(t * 3.1 + k) * 3;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(s * l * 0.5 + w, l * 0.7, s * l * 0.75 + w * 1.4, l * 1.7); c.lineTo(s * l * 0.35 + w * 1.2, l * 1.45); c.lineTo(s * l * 0.1 + w, l * 1.65); c.quadraticCurveTo(s * l * 0.1, l * 0.7, 0, 0); c.closePath();
    c.fillStyle = base; c.fill(); c.stroke();
  };
  c.save();
  c.translate(x, y); c.lineJoin = 'round'; c.lineWidth = 1.8; c.strokeStyle = '#0a1620';
  pan(1, 0); pan(-1, 1.6);
  for (const s of [-1, 1]) { // les deux boucles du nœud
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(s * l * 0.5, -l * 0.85, s * l * 1.35, -l * 0.75, s * l * 1.2, 0); c.bezierCurveTo(s * l * 1.25, l * 0.5, s * l * 0.5, l * 0.45, 0, 0); c.closePath();
    c.fillStyle = base; c.fill(); c.stroke();
    c.beginPath(); c.moveTo(s * l * 0.25, -l * 0.16); c.quadraticCurveTo(s * l * 0.7, -l * 0.55, s * l * 1.02, -l * 0.2); c.quadraticCurveTo(s * l * 0.65, -l * 0.28, s * l * 0.25, -l * 0.16); c.fillStyle = clair; c.fill();
    c.beginPath(); c.moveTo(s * l * 0.3, l * 0.08); c.quadraticCurveTo(s * l * 0.75, l * 0.3, s * l * 1.1, l * 0.06); c.quadraticCurveTo(s * l * 0.7, l * 0.1, s * l * 0.3, l * 0.08); c.fillStyle = creux; c.fill();
  }
  cloche(c, 0, l * 0.3, l * 0.46, Math.sin(t * 3.4) * 0.25);
  c.restore();
}
/** Une clochette dorée, pendue par le haut. r : demi-hauteur ; a : balancement. */
export function cloche(c, x, y, r, a = 0) {
  c.save();
  c.translate(x, y - r * 0.9); c.rotate(a); c.lineJoin = 'round'; c.lineWidth = Math.max(1.2, r * 0.16); c.strokeStyle = '#4a2a08';
  c.beginPath(); c.arc(0, r * 1.95, r * 0.3, 0, 7); c.fillStyle = '#a8651a'; c.fill(); c.stroke(); // le battant
  c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(r * 0.85, 0, r * 0.62, r * 1.05, r * 1.1, r * 1.62); c.quadraticCurveTo(0, r * 2.05, -r * 1.1, r * 1.62); c.bezierCurveTo(-r * 0.62, r * 1.05, -r * 0.85, 0, 0, 0); c.closePath();
  c.fillStyle = '#f2b632'; c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-r * 0.2, r * 0.2); c.bezierCurveTo(-r * 0.62, r * 0.5, -r * 0.42, r * 1, -r * 0.72, r * 1.45); c.quadraticCurveTo(-r * 0.2, r * 0.9, -r * 0.2, r * 0.2); c.fillStyle = '#fff2b8'; c.fill();
  c.restore();
}
