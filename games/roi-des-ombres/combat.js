// Mise en scène des combats : profondeur du sol, élan et attaque de chaque type de monstre, effets.
// u : -1..0 élan avant le coup, 0 l'impact, 0..1 le retour. null : au repos.
import { SOL, melange } from './decor.js';
import { halo, ligne, doux as forme, TAU } from './trait.js';

export const PIED = SOL + 14; // là où se battent le héros et l'ennemi
const TYPES = { loup: 'bond', gobelin: 'bond', chevalier: 'charge', demon: 'feu', dragon: 'souffle', araignee: 'fil', golem: 'seisme', spectre: 'spectre' };
export const typeDe = (e) => TYPES[e.corps] ?? 'charge';
/** Un tireur reste à sa place, les autres vont au contact. */
export const deLoin = (type) => type === 'feu' || type === 'souffle' || type === 'fil' || type === 'seisme';

// Profondeur z : 0 la ligne de combat, 1 le fond, négatif devant le héros.
export const solY = (z) => PIED - z * (z > 0 ? 80 : 70);
export const solK = (z) => 1 - 0.14 * z;

const doux = (k) => k * k * (3 - 2 * k);
const borne = (k) => Math.max(0, Math.min(1, k));

const m = { a: 0, h: 0, rot: 0, sx: 1, sy: 1, alpha: 1, pose: 0 };
/** Renvoie toujours le même objet : a (0 place, 1 au contact), h hauteur, rot penché vers la cible, écrasement, alpha, pose d'attaque. */
export function mouvement(type, u, film) {
  m.a = m.h = m.rot = m.pose = 0;
  m.sx = m.sy = m.alpha = 1;
  m.u = u;
  if (u === null) return m;
  const p = 1 + u; // élan 0..1
  const q = u; // retour 0..1
  if (type === 'bond') {
    if (u < 0) {
      if (p < 0.38) { const s = doux(p / 0.38); m.sy = 1 - 0.13 * s; m.sx = 1 + 0.07 * s; m.a = -0.07 * s; } else { const k = (p - 0.38) / 0.62; m.a = -0.07 + 1.07 * k; m.h = Math.sin(k * Math.PI * 0.86) * 66; m.rot = 0.28 - 0.42 * k; m.sx = 1.06; m.pose = 1; }
    } else { m.a = 1 - doux(q); m.h = Math.sin(q * Math.PI) * 40 + 28 * (1 - borne(q * 4)); m.rot = 0.14 * (1 - q); m.pose = q < 0.3 ? 1 : 0; }
    if (film) { m.sx = m.sy = 1; m.rot *= 0.2; } // son corps bouge déjà dans les images
  } else if (type === 'charge') {
    if (u < 0) {
      if (p < 0.45) { const s = doux(p / 0.45); m.a = -0.1 * s; m.rot = -0.1 * s; } else { const k = (p - 0.45) / 0.55; m.a = -0.1 + 1.1 * k * k; m.rot = -0.1 + 0.26 * k; m.pose = 1; }
    } else { const k = borne((q - 0.22) / 0.78); m.a = 1 - doux(k); m.rot = 0.16 * (1 - k); m.pose = q < 0.35 ? 1 : 0; }
    if (film) m.rot *= 0.2;
  } else if (type === 'seisme') {
    if (u < 0) { m.h = Math.sin(borne(p) ** 1.4 * Math.PI) * 44; m.a = 0.16 * p; m.rot = p < 0.7 ? -0.1 * p : 0.12; m.pose = p > 0.25 ? 1 : 0; } else { const s = 1 - borne(q * 3); m.sy = 1 - 0.12 * s; m.sx = 1 + 0.08 * s; m.a = 0.16 * (1 - doux(q)); m.rot = 0.12 * (1 - q); }
    if (film) { m.sx = m.sy = 1; m.rot *= 0.2; m.h *= 0.45; }
  } else if (type === 'spectre') {
    if (u < 0) { if (p < 0.38) m.alpha = 1 - p / 0.38; else { m.a = 1; m.alpha = borne((p - 0.45) / 0.3); m.pose = 1; m.rot = 0.12; m.h = 14; } } else if (q < 0.45) { m.a = 1; m.pose = q < 0.3 ? 1 : 0; m.alpha = 1 - borne((q - 0.2) / 0.25); m.rot = 0.12; m.h = 14; } else m.alpha = borne((q - 0.55) / 0.4);
    if (film) m.rot *= 0.2;
  } else { // à distance : on se cabre, puis on lâche
    if (u < 0) { m.rot = p < 0.5 ? -0.14 * doux(p * 2) : -0.14 + 0.24 * borne((p - 0.5) * 5); m.a = p < 0.5 ? -0.03 * p : 0.04; m.pose = p > 0.48 ? 1 : 0; } else { m.rot = 0.1 * (1 - doux(q)); m.a = 0.04 * (1 - q); m.pose = q < 0.45 ? 1 : 0; }
    if (film) m.rot *= 0.2;
  }
  return m;
}

let noir;
/** Ombre portée : une tache nette sous les pieds, une plus large et plus douce que la lune pousse vers la gauche. */
export function ombreSol(c, x, y, l, alpha = 1, h = 0) {
  if (!noir) {
    noir = document.createElement('canvas');
    noir.width = noir.height = 64;
    const g = noir.getContext('2d');
    const d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    d.addColorStop(0, '#04020cff'); d.addColorStop(0.55, '#04020cb0'); d.addColorStop(1, '#04020c00');
    g.fillStyle = d; g.fillRect(0, 0, 64, 64);
  }
  const a = c.globalAlpha;
  const s = 1 / (1 + h * 0.012); // en l'air, l'ombre se resserre et pâlit
  c.globalAlpha = a * alpha * 0.7 * s;
  c.drawImage(noir, x - l * 1.5 * s, y - l * 0.17 * s, l * 2.5 * s, l * 0.42 * s);
  c.globalAlpha = a * alpha * 0.95 * s;
  c.drawImage(noir, x - l * 0.85 * s, y - l * 0.13 * s, l * 1.7 * s, l * 0.27 * s);
  c.globalAlpha = a;
}

/** Volutes noires qui montent d'un corps vaincu. k : 0..1, l : largeur du corps. */
export function dissipe(c, x, k, l) {
  if (k <= 0 || !noir) return;
  const a = c.globalAlpha;
  for (let i = 0; i < 14; i++) {
    const v = Math.sin(i * 7.3) * 0.5 + 0.5;
    const q = borne(k * 1.25 - v * 0.25);
    const s = Math.sin(q * Math.PI);
    if (s <= 0) continue;
    const px = x + Math.sin(i * 2.4) * l * 0.62 + Math.sin(q * 5 + i) * 10;
    const py = PIED - 8 - q * l * (0.9 + 1.5 * v);
    const r = l * (0.24 + 0.4 * q);
    halo(c, px, py, r * 1.25, '#6a3dff', 0.3 * s);
    c.globalAlpha = a * s * 0.8;
    c.drawImage(noir, px - r, py - r, r * 2, r * 2);
    c.globalAlpha = a;
  }
}

// ---- Souffle des dragons : un jet de flammes en aplats, du bord sombre au cœur blanc ----
const braises = new Map();
function braise(coul) { // [bord, flamme, clair, cœur]
  let r = braises.get(coul);
  if (!r) { r = [melange(coul, '#1c0636', 0.62), coul, melange(coul, '#ffe9a8', 0.5), '#fffdf2']; braises.set(coul, r); }
  return r;
}
const LANCE = 0.56; // part de l'élan où le feu part
const CRANS = 11;
const contour = new Array((CRANS * 2 + 1) * 2).fill(0);
const feuille = new Array(12).fill(0);
/** Langue de feu : pied (x, y), hauteur h vers (dx, dy) unitaire, largeur l, courbure s. */
function langueFeu(c, x, y, dx, dy, h, l, s, coul) {
  const nx = -dy;
  const f = feuille;
  f[0] = x - nx * l; f[1] = y - dx * l;
  f[2] = x - nx * l * 0.9 + dx * h * 0.4; f[3] = y - dx * l * 0.9 + dy * h * 0.4;
  f[4] = x + dx * h + nx * s; f[5] = y + dy * h + dx * s;
  f[6] = x + dx * h * 1.04 + nx * s; f[7] = y + dy * h * 1.04 + dx * s;
  f[8] = x + nx * l + dx * h * 0.35; f[9] = y + dx * l + dy * h * 0.35;
  f[10] = x + nx * l * 0.8 - dx * l * 0.5; f[11] = y + dx * l * 0.8 - dy * l * 0.5;
  forme(c, f);
  c.fillStyle = coul;
  c.fill();
}
function jet(c, u, x1, y1, x2, y2, coul, t, k) {
  const p = 1 + u;
  const R = braise(coul);
  const a0 = c.globalAlpha;
  if (p < LANCE) { // il aspire l'air : les étincelles filent vers sa gueule
    const q = borne((p - 0.12) / (LANCE - 0.12));
    if (q <= 0) return;
    for (let i = 0; i < 12; i++) {
      const g = 1 - ((t * 2.6 + i * 0.381) % 1);
      const b = i * 2.4 + t;
      const r = (12 + 78 * g) * k;
      ligne(c, i % 2 ? R[1] : R[2], (1 + 2.4 * (1 - g)) * q, x1 + Math.cos(b) * r, y1 + Math.sin(b) * r, x1 + Math.cos(b) * r * 0.72, y1 + Math.sin(b) * r * 0.72);
    }
    halo(c, x1, y1, 80 * k * q, coul, 0.9 * q);
    halo(c, x1, y1, (26 + 5 * Math.sin(t * 40)) * k * q, '#ffffff', q);
    return;
  }
  const av = doux(borne((p - LANCE) / 0.3)); // le bout du jet
  const fin = u > 0.42 ? doux(borne((u - 0.42) / 0.36)) : 0; // il se détache de la gueule et s'éteint
  if (fin >= 1) return;
  const D = Math.hypot(x2 - x1, y2 - y1) || 1;
  const L = Math.max(D + 105 * k, 215 * k); // il dépasse sa cible
  c.save();
  c.translate(x1, y1);
  c.rotate(Math.atan2(y2 - y1, x2 - x1));
  for (let i = 1; i < 5; i++) { const g = i / 4; if (g <= av + 0.2 && g > fin) halo(c, L * g * av, 0, (60 + 80 * g) * k, coul, 0.55 * (1 - fin)); }
  c.globalAlpha = a0 * (1 - fin * fin);
  for (let n = 0; n < 4; n++) {
    const lg = [1, 0.95, 0.83, 0.62][n] * L * av; // longueur et largeur de chaque couche
    const lr = [1.2, 1, 0.66, 0.34][n] * k * (1 - 0.55 * fin);
    const d0 = lg * fin * 0.8;
    for (let i = 0; i <= CRANS; i++) {
      const g = i / CRANS;
      const bout = borne((1 - g) / 0.45); // la pointe se perd dans les volutes
      const w = (7 + 40 * g ** 0.75) * lr * bout;
      const x = d0 + (lg - d0) * g;
      const v = (Math.sin(g * 11 - t * 31 + n) * 0.6 + Math.sin(g * 23 - t * 47 + n * 2) * 0.4) * (4 + 15 * g) * k * (0.4 + 0.6 * lr / k);
      const v2 = (Math.sin(g * 12 - t * 29 + 2 + n) * 0.6 + Math.sin(g * 21 - t * 43 + n) * 0.4) * (4 + 15 * g) * k * (0.4 + 0.6 * lr / k);
      contour[i * 2] = x; contour[i * 2 + 1] = -w - v * bout;
      const j = CRANS * 2 + 1 - i;
      if (i < CRANS) { contour[j * 2] = x; contour[j * 2 + 1] = w + v2 * bout; }
    }
    contour[CRANS * 2 + 2] = lg * 1.03 + 6 * Math.sin(t * 37) * k; contour[CRANS * 2 + 3] = 6 * Math.sin(t * 23) * k;
    forme(c, contour);
    c.fillStyle = R[n];
    c.fill();
    c.beginPath(); // volutes : elles roulent vers la cible en gonflant
    for (let i = 0; i < 17; i++) {
      const g = (t * 1.7 + i / 17) % 1;
      const q = Math.sin(i * 7.9);
      const r = (5 + 33 * g ** 0.8) * lr * (0.72 + 0.28 * Math.sin(i * 3.7)) * Math.min(1, (1.06 - g) * 5);
      const x = d0 + (lg - d0) * g;
      const y = q * (4 + 26 * g) * lr - g * g * 14 * k * ((x2 - x1) / D);
      c.moveTo(x + r, y);
      c.arc(x, y, r, 0, TAU);
    }
    c.fill();
    if (n === 1) for (let i = 0; i < 8; i++) { // des langues s'arrachent des bords
      const g = (t * 1.9 + i * 0.327) % 1;
      const s = i % 2 ? 1 : -1;
      const x = d0 + (lg - d0) * (0.2 + 0.75 * g);
      const w = (7 + 40 * g ** 0.75) * lr;
      const h = (18 + (i % 3) * 10) * k * av * Math.sin(g * Math.PI);
      langueFeu(c, x, s * w * 0.8, 0.9, s * 0.44, h * 1.5, 11 * k * av * Math.sin(g * Math.PI), -s * 9 * k, i % 3 ? R[1] : R[2]);
    }
  }
  for (let i = 0; i < 14; i++) { // braises projetées
    const g = (t * 2.3 + i * 0.283) % 1;
    if (g > av || g < fin) continue;
    const y = Math.sin(i * 5.1) * (14 + 66 * g) * k;
    ligne(c, i % 2 ? R[2] : R[3], (2.6 - 1.6 * g) * k, L * g * 1.12, y, L * g * 1.12 + 13 * k, y * 1.08);
  }
  c.restore();
  halo(c, x1, y1, 44 * k * (1 - fin), '#ffffff', 0.9 * (1 - fin));
}
/** Le feu qui lèche la cible, dessiné par-dessus elle. (x, sol) : ses pieds. */
export function embrase(c, u, x, sol, coul, t, k = 1) {
  if (u === null || u < -0.16 || u > 0.95) return;
  const R = braise(coul);
  const f = borne((u + 0.16) / 0.2) * (1 - borne((u - 0.5) / 0.45));
  const a0 = c.globalAlpha;
  halo(c, x, sol - 40 * k, 150 * k, coul, 0.75 * f);
  halo(c, x, sol, 130 * k, R[2], 0.8 * f, 34 * k);
  c.globalAlpha = a0 * Math.min(1, f * 1.6);
  for (let n = 1; n < 4; n++) for (let i = 0; i < 9; i++) {
    const g = (t * 1.7 + i * 0.391) % 1; // chaque langue grandit, puis retombe
    const h = (30 + ((i * 37) % 46)) * k * f * (0.45 + 0.55 * Math.sin(g * Math.PI)) * [0, 1, 0.68, 0.38][n];
    const px = x + (i - 4) * 17 * k + Math.sin(i * 4.7) * 6 * k;
    langueFeu(c, px, sol + 4 + (i % 3) * 4, 0, -1, h, (19 - n * 4) * k * f, Math.sin(t * 9 + i * 2) * 15 * k * f, R[n]);
  }
  for (let i = 0; i < 10; i++) {
    const g = (t * 1.3 + i * 0.317) % 1;
    c.globalAlpha = a0 * f * (1 - g);
    c.fillStyle = R[2 + (i % 2)];
    c.beginPath();
    c.arc(x + Math.sin(i * 3.3 + g * 4) * 74 * k, sol - g * 150 * k, (3.4 - 2 * g) * k, 0, TAU);
    c.fill();
  }
  c.globalAlpha = a0;
}

/** Projectiles et souffles, de (x1, y1) à (x2, y2). k : taille. s1, s2 : le sol au départ et à l'arrivée (vague de pierres). */
export function effet(c, type, u, x1, y1, x2, y2, coul, t, k = 1, s1 = PIED, s2 = s1) {
  if (u === null) return;
  const p = 1 + u;
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (type === 'feu' && u < 0) {
    if (p < 0.5) { halo(c, x1, y1, 46 * k * p * 2, coul, 0.9); return; }
    const f = (p - 0.5) / 0.5;
    for (let i = 5; i >= 0; i--) {
      const g = Math.max(0, f - i * 0.07);
      const x = x1 + dx * g;
      const y = y1 + dy * g - Math.sin(g * Math.PI) * 26;
      halo(c, x, y, (34 - i * 4) * k, coul, 1 - i * 0.14);
      if (!i) { halo(c, x, y, 17 * k, '#ffffff', 1); halo(c, x, y, 13 * k, '#fff0b8', 1); }
    }
  } else if (type === 'souffle') { jet(c, u, x1, y1, x2, y2, coul, t, k);
  } else if (type === 'fil' && p > 0.45 && u < 0.45) {
    const f = borne((p - 0.45) / 0.5);
    const a = c.globalAlpha;
    c.globalAlpha = a * (1 - borne(u / 0.45));
    c.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const e = (i - 1.5) * 17;
      c.beginPath();
      c.moveTo(x1, y1);
      c.quadraticCurveTo(x1 + dx * f * 0.5, y1 + dy * f * 0.5 + e * 0.4 + 16 + Math.sin(t * 19 + i) * 4, x1 + dx * f, y1 + dy * f + e * f);
      c.lineWidth = 4.5; c.strokeStyle = `${coul}66`; c.stroke();
      c.lineWidth = 1.7; c.strokeStyle = '#ffffff'; c.stroke();
    }
    if (u > -0.1) for (let i = 0; i < 6; i++) { const b = (i / 6) * TAU; ligne(c, '#ffffffd0', 1.7, x2, y2, x2 + Math.cos(b) * 36 * k, y2 + Math.sin(b) * 40 * k); }
    c.globalAlpha = a;
  } else if (type === 'seisme' && u >= 0 && u < 0.75) {
    // la terre se soulève en vague jusqu'à la cible
    const a = c.globalAlpha;
    c.globalAlpha = a * (1 - u / 0.75);
    for (let i = 0; i < 13; i++) {
      const g = (i + 1) / 13;
      const v = Math.sin(i * 12.9) * 0.5 + 0.5; // irrégulier, mais toujours pareil
      const mont = Math.sin(borne(u * 3.2 - g * 0.5) * Math.PI) * (12 + 34 * g * (0.4 + v)) * k;
      if (mont < 1) continue;
      const x = x1 + dx * g + (v - 0.5) * 14;
      const y = s1 + (s2 - s1) * g - 6 + v * 16;
      const l = (5 + 6 * v) * k;
      const pen = Math.sign(dx) * mont * (0.25 + 0.3 * v);
      halo(c, x, y, 15 * k, coul, 0.55, 7);
      c.beginPath();
      c.moveTo(x - l, y); c.lineTo(x + pen - l * 0.3, y - mont * 0.9); c.lineTo(x + pen + l * 0.15, y - mont); c.lineTo(x + l * 0.7, y - mont * 0.35); c.lineTo(x + l, y);
      c.closePath();
      c.fillStyle = '#191327'; c.fill();
      c.beginPath();
      c.moveTo(x - l * 0.7, y); c.lineTo(x + pen - l * 0.2, y - mont * 0.88); c.lineTo(x - l * 0.1, y - mont * 0.2); c.closePath();
      c.fillStyle = '#51476c'; c.fill();
    }
    c.globalAlpha = a;
  } else if (type === 'charge' && p > 0.5 && u < 0.15) {
    for (let i = 0; i < 6; i++) { const y = y1 - 46 + i * 21; const s = Math.sign(dx) || 1; ligne(c, `${coul}${i % 2 ? '90' : '50'}`, 2.4, x1 - s * (34 + i * 7 % 23), y, x1 - s * (92 + (i * 37) % 52), y); }
  } else if (type === 'spectre' && u < 0.5) halo(c, x1, y1, 78 * k, coul, 0.5 * (1 - Math.abs(u)));
}
