// Mise en scène des combats : profondeur du sol, élan et attaque de chaque type de monstre, effets.
// u : -1..0 élan avant le coup, 0 l'impact, 0..1 le retour. null : au repos.
import { SOL } from './decor.js';
import { halo, ligne, TAU } from './trait.js';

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
  } else if (type === 'seisme') {
    if (u < 0) { m.h = Math.sin(borne(p) ** 1.4 * Math.PI) * 44; m.a = 0.16 * p; m.rot = p < 0.7 ? -0.1 * p : 0.12; m.pose = p > 0.25 ? 1 : 0; } else { const s = 1 - borne(q * 3); m.sy = 1 - 0.12 * s; m.sx = 1 + 0.08 * s; m.a = 0.16 * (1 - doux(q)); m.rot = 0.12 * (1 - q); }
  } else if (type === 'spectre') {
    if (u < 0) { if (p < 0.38) m.alpha = 1 - p / 0.38; else { m.a = 1; m.alpha = borne((p - 0.45) / 0.3); m.pose = 1; m.rot = 0.12; m.h = 14; } } else if (q < 0.45) { m.a = 1; m.pose = q < 0.3 ? 1 : 0; m.alpha = 1 - borne((q - 0.2) / 0.25); m.rot = 0.12; m.h = 14; } else m.alpha = borne((q - 0.55) / 0.4);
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

/** Projectiles et souffles, de (x1, y1) à (x2, y2). k : taille. */
export function effet(c, type, u, x1, y1, x2, y2, coul, t, k = 1) {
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
  } else if (type === 'souffle' && p > 0.52 && u < 0.5) {
    const av = borne((p - 0.52) / 0.4);
    const fin = borne(u / 0.5);
    for (let i = 0; i < 13; i++) {
      const g = (i / 13 + t * 2.6) % 1;
      if (g > av || g < fin) continue;
      const o = Math.sin(t * 23 + i * 2.1) * 13 * g * k;
      halo(c, x1 + dx * g, y1 + dy * g + o, (13 + 44 * g) * k, i % 3 ? coul : '#ffffff', i % 3 ? 0.95 : 0.6);
    }
    halo(c, x1, y1, 30 * k, '#ffffff', 0.9 * (1 - fin));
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
      const y = PIED - 6 + v * 16;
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
