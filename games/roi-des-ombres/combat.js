// Mise en scène des combats : profondeur du sol, élan et attaque de chaque type de monstre, effets.
// u : -1..0 élan avant le coup, 0 l'impact, 0..1 le retour. null : au repos.
import { SOL } from './decor.js';
import { halo, ligne, TAU } from './trait.js';
import { COUPS_DIEUX, coupDieu } from './coups-mythes.js';
import { jet, lave, toile, eruption, hantise, vent } from './attaques.js';

export const PIED = SOL + 14; // là où se battent le héros et l'ennemi
const TYPES = { loup: 'bond', gobelin: 'bond', chevalier: 'charge', demon: 'feu', dragon: 'souffle', araignee: 'fil', golem: 'seisme', spectre: 'spectre' };
export const typeDe = (e) => e.attaque ?? TYPES[e.corps] ?? 'charge';
/** Un tireur reste à sa place, les autres vont au contact. */
export const deLoin = (type) => type === 'feu' || type === 'souffle' || type === 'fil' || type === 'seisme' || type === 'vent' || type === 'ronces' || type === 'serpent' || type === 'lumiere';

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
  } else if (type === 'sabres') { // il se ramasse, bondit, frappe deux fois, puis recule d'un saut
    m.pose = 1;
    if (u < 0) { if (p < 0.42) { const s = doux(p / 0.42); m.a = -0.08 * s; m.sy = 1 - 0.05 * s; } else { const k = (p - 0.42) / 0.58; m.a = -0.08 + 1.08 * doux(k); m.h = Math.sin(k * Math.PI) * 60; } } else { const k = borne((q - 0.4) / 0.6); m.a = 1 - doux(k); m.h = Math.sin(k * Math.PI) * 38; }
    if (m.a > 0) m.a *= 0.82; // un pas avant le héros : ses sabres ne se perdent pas derrière lui
  } else if (type === 'faux') { // elle se dissout, reparaît contre l'ennemi, fauche, et s'efface
    m.pose = 1; m.h = 12;
    if (u < 0) { m.a = p < 0.36 ? 0 : 1; m.alpha = p < 0.36 ? 1 - doux(borne(p / 0.32)) : doux(borne((p - 0.4) / 0.22)); } else { m.a = q < 0.72 ? 1 : 0; m.alpha = q < 0.72 ? 1 - doux(borne((q - 0.48) / 0.22)) : doux(borne((q - 0.74) / 0.24)); }
    m.alpha = borne(m.alpha); if (m.a) { m.a = 0.76; m.h = 52; } // un peu plus haut et un pas avant le héros, sinon il la cache
  } else if (type === 'ronces' || type === 'serpent' || type === 'lumiere') { // les pieds au même endroit : c'est leur corps qui bouge
    m.pose = 1; m.a = type === 'serpent' ? 0.07 * (u < 0 ? doux(p) : 1 - doux(q)) : 0;
  } else if (type === 'vent') { // il s'élève, puis tranche l'air sans quitter sa place
    m.h = 34 * (u < 0 ? doux(p) : 1 - doux(q)); m.pose = 1;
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

/** Projectiles et souffles, de (x1, y1) à (x2, y2). k : taille. s1, s2 : le sol au départ et à l'arrivée (vague de pierres). */
export function effet(c, type, u, x1, y1, x2, y2, coul, t, k = 1, s1 = PIED, s2 = s1) {
  if (u === null) return;
  const p = 1 + u;
  const dx = x2 - x1;
  if (type === 'souffle') jet(c, u, x1, y1, x2, y2, coul, t, k);
  else if (type === 'feu') lave(c, u, x1, y1, x2, s1, s2, coul, t, k);
  else if (COUPS_DIEUX.has(type)) coupDieu(c, type, u, x1, y1, x2, y2, t, k, s2);
  else if (type === 'vent') vent(c, u, x1, y1, x2, y2, coul, t, k);
  else if (type === 'fil') toile(c, u, x1, y1, x2, y2, coul, t, k);
  else if (type === 'seisme') eruption(c, u, x1, x2, s1, s2, coul, t, k);
  else if (type === 'spectre') hantise(c, u, x1, y1, x2, s2, coul, t, k);
  else if (type === 'charge' && p > 0.5 && u < 0.15) {
    for (let i = 0; i < 6; i++) { const y = y1 - 46 + i * 21; const s = Math.sign(dx) || 1; ligne(c, `${coul}${i % 2 ? '90' : '50'}`, 2.4, x1 - s * (34 + i * 7 % 23), y, x1 - s * (92 + (i * 37) % 52), y); }
  }
}
