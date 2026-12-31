// Les grosses attaques des monstres, en aplats : souffle, vague de lave, toile, pics de roche ou de glace, âmes.
// u : -1..0 élan, 0 les dégâts tombent, 0..1 le retour. Le fond (jet, lave…) se dessine derrière la cible, devant() par-dessus elle.
import { melange } from './decor.js';
import { halo, ligne, doux as forme, TAU } from './trait.js';

export const doux = (k) => k * k * (3 - 2 * k);
export const borne = (k) => Math.max(0, Math.min(1, k));
export const hasard = (i) => { const v = Math.sin(i * 127.1) * 43758.5; return v - Math.floor(v); }; // 0..1, toujours pareil pour un même i

// ---- Souffle des dragons : un jet de flammes en aplats, du bord sombre au cœur blanc ----
const braises = new Map();
export function braise(coul) { // [bord, flamme, clair, cœur]
  let r = braises.get(coul);
  if (!r) { r = [melange(coul, '#1c0636', 0.62), coul, melange(coul, '#ffe9a8', 0.5), '#fffdf2']; braises.set(coul, r); }
  return r;
}
const LANCE = 0.56; // part de l'élan où le feu part
const CRANS = 11;
const contour = new Array((CRANS * 2 + 1) * 2).fill(0);
const feuille = new Array(12).fill(0);
/** Langue de feu : pied (x, y), hauteur h vers (dx, dy) unitaire, largeur l, courbure s. */
export function langueFeu(c, x, y, dx, dy, h, l, s, coul) {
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
export function jet(c, u, x1, y1, x2, y2, coul, t, k) {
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
function embrase(c, u, x, sol, coul, t, k = 1) {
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

// ---- Roche ou glace, selon la couleur du monstre ----
const matieres = new Map();
export const froid = (coul) => { const n = parseInt(coul.slice(1), 16); const b = n & 255; return b > (n >> 16) && b >= ((n >> 8) & 255) * 0.9; };
export function matiere(coul) { // [contour, ombre, face, arête, lueur]
  let r = matieres.get(coul);
  if (!r) {
    r = froid(coul) ? [melange(coul, '#08123a', 0.86), melange(coul, '#1c4f9e', 0.62), melange(coul, '#58b8f0', 0.4), melange(coul, '#ffffff', 0.72), coul]
      : ['#140c18', '#2f2230', '#5b4550', melange('#a58a86', coul, 0.35), coul];
    matieres.set(coul, r);
  }
  return r;
}
/** Un pic : pied (x, y), hauteur h, demi-largeur l, pen : décalage de la pointe. */
export function pic(c, x, y, h, l, pen, M) {
  if (h < 3) return;
  c.beginPath();
  c.moveTo(x - l, y); c.lineTo(x + pen - l * 0.32, y - h * 0.8); c.lineTo(x + pen, y - h); c.lineTo(x + pen + l * 0.34, y - h * 0.68); c.lineTo(x + l, y); c.closePath();
  c.fillStyle = M[2]; c.fill();
  c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = M[0]; c.stroke();
  c.beginPath();
  c.moveTo(x + pen, y - h); c.lineTo(x + pen + l * 0.34, y - h * 0.68); c.lineTo(x + l, y); c.lineTo(x + l * 0.1, y); c.closePath();
  c.fillStyle = M[1]; c.fill();
  c.beginPath();
  c.moveTo(x - l, y); c.lineTo(x + pen - l * 0.32, y - h * 0.8); c.lineTo(x + pen, y - h); c.lineTo(x - l * 0.45, y); c.closePath();
  c.fillStyle = M[3]; c.fill();
}
/** Éclats qui volent : ils partent de (x, y), montent et retombent. q : 0..1. */
export function debris(c, x, y, q, n, k, M) {
  if (q <= 0 || q >= 1) return;
  for (let i = 0; i < n; i++) {
    const vx = (hasard(i + 3) - 0.5) * 300 * k;
    const vy = (150 + 210 * hasard(i + 9)) * k;
    const px = x + vx * q;
    const py = y - vy * q + 330 * k * q * q;
    if (py > y + 8) continue;
    const r = (4 + 7 * hasard(i + 17)) * k * (1 - q * 0.5);
    const b = i + q * (6 + i % 5);
    c.beginPath();
    c.moveTo(px + Math.cos(b) * r, py + Math.sin(b) * r); c.lineTo(px + Math.cos(b + 2) * r, py + Math.sin(b + 2) * r); c.lineTo(px + Math.cos(b + 4) * r * 1.3, py + Math.sin(b + 4) * r * 1.3); c.closePath();
    c.fillStyle = M[1 + (i % 3)]; c.fill();
    c.lineWidth = 1.6; c.strokeStyle = M[0]; c.stroke();
  }
}
export const pousse = (u, retard, tenue) => { const q = borne((u - retard) / 0.09); return q * (1.12 - 0.12 * q) * (1 - doux(borne((u - tenue) / 0.26))); }; // un pic jaillit d'un coup, tient, rentre

// ---- Golems : le sol explose en vague jusqu'à la cible ----
export function eruption(c, u, x1, x2, s1, s2, coul, t, k) {
  const M = matiere(coul);
  const a0 = c.globalAlpha;
  const dx = x2 - x1;
  const s = Math.sign(dx) || 1;
  if (u < 0) { // le sol gronde : fissures qui s'allument, cailloux qui lévitent
    const q = borne((u + 0.7) / 0.7);
    if (q <= 0) return;
    halo(c, x1 + dx * 0.2, s1, 150 * k * q, coul, 0.8 * q, 26 * k);
    for (let i = 0; i < 9; i++) {
      const g = hasard(i);
      const y = s1 - q * (14 + 44 * hasard(i + 5)) * k - 4 * Math.sin(t * 9 + i);
      const r = (2.5 + 4 * hasard(i + 8)) * k;
      c.fillStyle = M[1 + (i % 3)];
      c.fillRect(x1 + dx * g * 0.9 - r, y - r, r * 2, r * 1.7);
    }
    return;
  }
  if (u > 0.82) return;
  const vif = 1 - borne((u - 0.5) / 0.32);
  for (let i = 0; i < 6; i++) { // la faille
    const g = i / 6;
    if (g > u * 7) break;
    const xa = x1 + dx * g; const xb = x1 + dx * (g + 1 / 6);
    const ya = s1 + (s2 - s1) * g + (i % 2 ? 5 : -4); const yb = s1 + (s2 - s1) * (g + 1 / 6) + (i % 2 ? -4 : 5);
    c.globalAlpha = a0 * vif;
    ligne(c, M[0], 13 * k, xa, ya, xb, yb);
    ligne(c, coul, 6 * k, xa, ya, xb, yb);
    ligne(c, '#ffffff', 2.2 * k, xa, ya, xb, yb);
    halo(c, xa, ya, 62 * k, coul, 0.7, 34 * k);
  }
  c.globalAlpha = a0;
  for (let i = 0; i < 11; i++) {
    const g = (i + 0.6) / 11;
    const v = hasard(i + 2);
    const h = (34 + 78 * g + 34 * v) * k * pousse(u, g * 0.11, 0.42 + g * 0.08);
    pic(c, x1 + dx * g * 1.06 + (v - 0.5) * 22, s1 + (s2 - s1) * g + (i % 3) * 6 - 6, h, (9 + 11 * v) * k, s * h * (0.2 + 0.25 * v), M);
  }
  debris(c, x1 + dx * 0.55, s1 + (s2 - s1) * 0.55, (u - 0.04) / 0.62, 12, k, M);
}

// ---- Démons : une vague de lave roule jusqu'à la cible ----
function deferle(c, x, y, s, h, R, t, alpha) {
  const a0 = c.globalAlpha;
  c.save();
  c.translate(x, y);
  c.scale(s, 1);
  halo(c, 0, -h * 0.4, h * 1.5, R[1], 0.8 * alpha);
  c.globalAlpha = a0 * alpha;
  for (let n = 0; n < 4; n++) {
    const e = [1.1, 1, 0.72, 0.42][n] * h;
    const o = Math.sin(t * 17 + n) * h * 0.04;
    const d = n * h * 0.05;
    c.beginPath();
    c.moveTo(-h * 2.1 + d * 6, 5);
    c.quadraticCurveTo(-h * 1.25, -e * 0.1 + o, -h * 0.75, -e * 0.42 - o);
    c.quadraticCurveTo(-h * 0.45, -e * 0.95, h * 0.12, -e + o);
    c.bezierCurveTo(h * 0.62 - d, -e * 1.04, h * 0.95 - d, -e * 0.72, h * 0.8 - d, -e * 0.4 + o); // la crête s'enroule
    c.bezierCurveTo(h * 0.72 - d, -e * 0.62, h * 0.38, -e * 0.66, h * 0.3, -e * 0.4);
    c.quadraticCurveTo(h * 0.3, -e * 0.12, h * 0.72 - d * 2, 5);
    c.closePath();
    c.fillStyle = R[n];
    c.fill();
  }
  for (let i = 0; i < 9; i++) { // langues arrachées à la crête, gouttes
    const g = (t * 1.8 + i * 0.37) % 1;
    langueFeu(c, -h * 1.1 + i * h * 0.19, -h * (0.28 + 0.075 * i) * (i > 6 ? 0.95 : 1), -0.5, -0.86, h * 0.42 * Math.sin(g * Math.PI), h * 0.085, h * 0.08, i % 2 ? R[1] : R[2]);
    c.fillStyle = R[2 + (i % 2)];
    c.beginPath(); c.arc(h * (0.5 + g * 0.7), -h * (0.85 - g * g * 0.8) - (i % 3) * 5, h * 0.045 * (1.3 - g), 0, TAU); c.fill();
  }
  c.restore();
}
/** La même vague vue de face, en duel : un mur de feu qui avance vers nous. */
export function mur(c, x, y, h, R, t) {
  halo(c, x, y - h * 0.4, h * 1.5, R[1], 0.8);
  for (let n = 0; n < 4; n++) {
    const e = [1.1, 1, 0.68, 0.36][n];
    c.fillStyle = R[n];
    c.beginPath(); c.ellipse(x, y, h * 1.02 * e, h * 0.24 * e, 0, 0, TAU); c.fill();
    for (let i = 0; i < 9; i++) {
      const b = (i - 4) / 4;
      const g = 0.75 + 0.25 * Math.sin(t * 13 + i * 2.1);
      langueFeu(c, x + b * h * 0.86 * e, y + h * 0.1 * e * (1 - b * b), b * 0.25, -0.97, h * e * g * (1.05 - 0.5 * b * b), h * 0.19 * e, Math.sin(t * 8 + i) * h * 0.1, R[n]);
    }
  }
}
export function lave(c, u, x1, y1, x2, s1, s2, coul, t, k) {
  const R = braise(coul);
  const p = 1 + u;
  const dx = x2 - x1;
  if (p < 0.5) { const q = borne(p * 2.2); halo(c, x1, y1, 74 * k * q, coul, 0.9); halo(c, x1, y1, 26 * k * q, '#ffffff', q); halo(c, x1, s1, 120 * k * q, coul, 0.7 * q, 24 * k); return; }
  if (u > 0.5) return;
  const face = s2 - s1 > 60;
  if (face && u > 0.05) return; // devant() prend la suite
  const g = u < 0 ? borne((p - 0.5) / 0.5) ** 1.25 : 1 + u * 0.55; // elle arrive avec les dégâts, puis déborde la cible
  const h = (44 + 92 * Math.min(1, g)) * k * (1 - 0.75 * doux(borne(u / 0.5)));
  const a0 = c.globalAlpha;
  c.globalAlpha = a0 * (1 - borne((u - 0.25) / 0.25));
  for (let i = 0; i < 6; i++) halo(c, x1 + dx * g * (i / 6), s1 + (s2 - s1) * g * (i / 6), 52 * k, coul, 0.8, 18 * k); // le sol fond derrière elle
  if (face) mur(c, x1 + dx * g, s1 + (s2 - s1) * Math.min(1, g), h * 0.9, R, t);
  else deferle(c, x1 + dx * g, s1 + (s2 - s1) * Math.min(1, g), Math.sign(dx) || 1, h, R, t, 1);
  c.globalAlpha = a0;
}

// ---- Araignées : une toile lancée, qui se colle à la cible ----
const RAIS = 11;
export function filet(c, x, y, rx, ry, tour, coul, alpha, dechire = 0) {
  const a0 = c.globalAlpha;
  for (let passe = 0; passe < 2; passe++) {
    c.globalAlpha = a0 * alpha * (passe ? 1 : 0.5);
    c.strokeStyle = passe ? '#ffffff' : coul;
    c.lineWidth = passe ? 2.4 : 6.5;
    c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i < RAIS; i++) {
      const a = tour + (i / RAIS) * TAU;
      const b = tour + ((i + 1) / RAIS) * TAU;
      const l = 0.86 + 0.24 * hasard(i);
      const l2 = 0.86 + 0.24 * hasard((i + 1) % RAIS);
      const e = dechire * (30 + 70 * hasard(i + 4)); // chaque quartier s'envole de son côté
      const ox = Math.cos(a) * e;
      const oy = Math.sin(a) * e + dechire * dechire * 60;
      c.moveTo(x + ox + Math.cos(a) * rx * dechire * 0.4, y + oy + Math.sin(a) * ry * dechire * 0.4);
      c.lineTo(x + ox + Math.cos(a) * rx * l, y + oy + Math.sin(a) * ry * l);
      for (let n = 1; n < 5; n++) {
        const d = n / 4.6;
        const m = (a + b) / 2;
        c.moveTo(x + ox + Math.cos(a) * rx * l * d, y + oy + Math.sin(a) * ry * l * d);
        c.quadraticCurveTo(x + ox + Math.cos(m) * rx * d * 0.74, y + oy + Math.sin(m) * ry * d * 0.74, x + ox + Math.cos(b) * rx * l2 * d, y + oy + Math.sin(b) * ry * l2 * d);
      }
    }
    c.stroke();
  }
  c.globalAlpha = a0;
}
export function toile(c, u, x1, y1, x2, y2, coul, t, k) {
  const p = 1 + u;
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (p < 0.5) { // la soie s'enroule en boule
    const q = p * 2;
    halo(c, x1, y1, 64 * k * q, coul, 0.9 * q);
    for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(x1, y1, 17 * k * q, 6 * k * q, t * 7 + i * 1.05, 0, TAU); c.lineWidth = 2.4; c.strokeStyle = '#ffffff'; c.stroke(); }
    return;
  }
  if (u > 0.62) return;
  const g = borne((p - 0.5) / 0.46);
  const x = x1 + dx * g;
  const y = y1 + dy * g - Math.sin(g * Math.PI) * 24 * k;
  const a0 = c.globalAlpha;
  c.globalAlpha = a0 * (1 - borne((u - 0.35) / 0.27));
  for (let i = 0; i < 5; i++) { // les câbles qui la relient à l'araignée
    const e = (i - 2) * 26 * k * g;
    for (let n = 0; n < 2; n++) {
      c.beginPath();
      c.moveTo(x1, y1);
      c.quadraticCurveTo((x1 + x) / 2, (y1 + y) / 2 + e * 0.3 + (18 + Math.sin(t * 19 + i) * 5) * (u > 0 ? 0.3 : 1), x, y + e);
      c.lineWidth = n ? 2.4 : 6.5; c.strokeStyle = n ? '#ffffff' : coul; c.lineCap = 'round'; c.stroke();
    }
  }
  halo(c, x, y, 110 * k * g, coul, 0.7);
  if (u < 0.03 || dx > 0) filet(c, x, y, (14 + 62 * g) * k, (18 + 78 * g) * k, t * (u < 0 ? 3 : 0) + 0.2, coul, 1); // sur le héros, devant() prend la suite
  c.globalAlpha = a0;
}

// ---- Spectres : la glace enferme la cible, ou des âmes l'encerclent ----
export function hantise(c, u, x1, y1, x2, s2, coul, t, k) {
  if (u < -0.55 || u > 0.6) return;
  const f = u < 0 ? borne((u + 0.55) / 0.4) : 1 - borne((u - 0.3) / 0.3);
  halo(c, x1, y1, 130 * k, coul, 0.7 * f);
  halo(c, x2, s2, 150 * k, coul, 0.8 * f, 36 * k);
  if (!froid(coul)) return ames(c, u, x2, s2, coul, t, k, false);
  const M = matiere(coul);
  if (u < 0) for (let i = 0; i < 16; i++) { // le givre converge
    const g = (t * 2.1 + i * 0.29) % 1;
    const a = i * 2.4;
    const r = (150 * (1 - g) + 12) * k;
    ligne(c, i % 2 ? M[3] : coul, 3 * f, x2 + Math.cos(a) * r, s2 - 80 * k + Math.sin(a) * r * 0.7, x2 + Math.cos(a) * r * 0.86, s2 - 80 * k + Math.sin(a) * r * 0.6);
  } else for (let i = 0; i < 6; i++) { // les grands cristaux du fond
    const v = hasard(i + 11);
    const h = (105 + 60 * v) * k * pousse(u, i * 0.012, 0.5);
    pic(c, x2 + (i - 2.5) * 27 * k, s2 - 8, h, (13 + 7 * v) * k, (i - 2.5) * h * 0.13, M);
  }
}
export function ames(c, u, x, sol, coul, t, k, avant) { // chacune passe derrière la cible, puis devant
  const f = u < 0 ? borne((u + 0.5) / 0.4) : 1 - doux(borne((u - 0.35) / 0.35));
  if (f <= 0) return;
  const R = braise(coul);
  const serre = u < 0 ? 1.5 - 0.5 * f : 1 - 0.35 * borne(u * 4) + 1.4 * borne((u - 0.35) / 0.35);
  const a0 = c.globalAlpha;
  c.globalAlpha = a0 * f * 0.86;
  for (let i = 0; i < 7; i++) {
    const a = t * 6.5 + (i / 7) * TAU;
    if (Math.sin(a) > 0 !== avant) continue;
    const px = x + Math.cos(a) * 82 * k * serre;
    const py = sol - (34 + i * 21) * k + Math.sin(a) * 15 * k;
    const s = Math.sin(a) > 0 ? -1 : 1; // sens de la course à l'écran
    halo(c, px, py, 40 * k, coul, 0.9);
    for (let n = 0; n < 3; n++) { // une traîne qui ondule derrière un crâne
      const r = [17, 14, 7][n] * k;
      const lg = [104, 92, 56][n] * k;
      c.beginPath();
      c.moveTo(px, py - r);
      for (let j = 1; j < 6; j++) c.lineTo(px - s * lg * (j / 5), py - r * (1 - j / 5) + Math.sin(t * 15 + i * 2 - j * 0.9) * j * 2.6 * k);
      for (let j = 4; j > 0; j--) c.lineTo(px - s * lg * (j / 5) * 0.86, py + r * (1 - j / 5) * 0.8 + Math.sin(t * 15 + i * 2 - j * 0.9) * j * 2.6 * k);
      c.quadraticCurveTo(px - s * r * 0.3, py + r * 1.2, px + s * r * 0.45, py + r * 1.1); // la mâchoire
      c.bezierCurveTo(px + s * r * 1.25, py + r * 0.6, px + s * r * 1.35, py - r, px, py - r);
      c.fillStyle = R[n];
      c.fill();
    }
    c.fillStyle = R[0]; // orbites et bouche ouverte
    c.beginPath(); c.ellipse(px + s * 8 * k, py - 4 * k, 3 * k, 4 * k, 0, 0, TAU); c.ellipse(px - s * 1 * k, py - 4 * k, 3.6 * k, 4.4 * k, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(px + s * 4 * k, py + 7 * k, 3 * k, 5 * k, 0, 0, TAU); c.fill();
  }
  c.globalAlpha = a0;
}

/** Ce qui passe par-dessus la cible au moment du coup. (x, sol) : ses pieds. */
export function devant(c, type, u, x, sol, coul, t, k = 1) {
  if (u === null || u < -0.5) return;
  const a0 = c.globalAlpha;
  if (type === 'souffle') embrase(c, u, x, sol, coul, t, k);
  else if (type === 'feu') {
    const R = braise(coul);
    const h = 128 * k * doux(borne((u + 0.16) / 0.2)) * (1 - 0.6 * doux(borne((u - 0.1) / 0.4))); // la vague passe sur lui, puis s'effondre
    if (h > 4 && u < 0.5) deferle(c, x + (30 - 95 * borne((u + 0.16) / 0.6)) * k, sol + 12, -1, h, R, t, 0.94 * (1 - doux(borne((u - 0.26) / 0.24))));
    if (u > 0.05) embrase(c, u, x, sol, coul, t, k * 1.05);
    const q = borne((u + 0.04) / 0.75);
    if (q > 0 && q < 1) for (let i = 0; i < 18; i++) { // la lave éclabousse : gouttes étirées dans leur course
      const vx = (hasard(i) - 0.5) * 480 * k;
      const vy = (210 + 230 * hasard(i + 6)) * k;
      const py = sol - 40 * k - vy * q + 470 * k * q * q;
      if (py > sol + 6) continue;
      const r = (2.6 + 3.4 * hasard(i + 12)) * k * (1 - q * 0.4);
      ligne(c, R[1 + (i % 3)], r * 2, x + vx * q, py, x + vx * (q - 0.03), py + (vy - 940 * k * q) * 0.03);
    }
  } else if (type === 'fil') {
    if (u < -0.04 || u > 0.95) return;
    const d = borne((u - 0.56) / 0.36); // il la déchire
    const tr = Math.sin(t * 46) * 2.4 * (1 - d);
    const y = sol - 92 * k;
    if (d <= 0) for (let i = 0; i < 4; i++) { // ancrée au sol
      const cote = i % 2 ? 1 : -1;
      const ax = x + cote * (70 + 26 * (i >> 1)) * k;
      const ay = sol + 6;
      ligne(c, coul, 6, x + cote * 38 * k + tr, y + 40 * k, ax, ay);
      ligne(c, '#ffffff', 2.4, x + cote * 38 * k + tr, y + 40 * k, ax, ay);
    }
    filet(c, x + tr, y, 66 * k, 94 * k, 0.2, coul, 1 - d, d);
  } else if (type === 'seisme') {
    if (u < 0 || u > 0.9) return;
    const M = matiere(coul);
    for (let i = 0; i < 6; i++) {
      const v = hasard(i + 21);
      const h = (30 + 42 * v) * k * pousse(u, 0.09 + i * 0.01, 0.5);
      pic(c, x + (i - 2.5) * 30 * k, sol + 8 + (i % 2) * 6, h, (10 + 6 * v) * k, (i - 2.5) * h * 0.16, M);
    }
    debris(c, x, sol, (u - 0.1) / 0.7, 14, k * 1.1, M);
    const q = borne((u - 0.08) / 0.6);
    c.globalAlpha = a0 * 0.8 * (1 - q) * (q > 0 ? 1 : 0);
    c.fillStyle = M[3];
    for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1; c.beginPath(); c.arc(x + s * (26 + 95 * q + i * 6) * k, sol + 4 - (i % 3) * 9 * k, (10 + 15 * q) * k, 0, TAU); c.fill(); }
  } else if (type === 'spectre') {
    if (!froid(coul)) { ames(c, u, x, sol, coul, t, k, true); return; }
    if (u < 0 || u > 0.95) return;
    const M = matiere(coul);
    const tient = 1 - borne((u - 0.5) / 0.1);
    if (tient > 0) for (let i = 0; i < 6; i++) {
      const v = hasard(i + 31);
      const cote = i % 2 ? 1 : -1;
      const h = (56 + 46 * v - (i >> 1) * 12) * k * borne(u / 0.07);
      c.globalAlpha = a0 * 0.9 * tient;
      pic(c, x + cote * (30 + 19 * (i >> 1)) * k, sol + 6 + (i >> 1) * 5, h, (14 + 5 * v) * k, cote * h * 0.3, M);
    }
    c.globalAlpha = a0;
    debris(c, x, sol - 40 * k, (u - 0.48) / 0.46, 20, k * 1.1, M); // la glace vole en éclats
  }
  c.globalAlpha = a0;
}

const lamesVent = new Map();
/** Une lame de vent : un croissant pâle, bordé de la couleur de l'ombre, peint une fois. */
function lameVent(coul) {
  let m = lamesVent.get(coul); if (m) return m;
  lamesVent.set(coul, m = document.createElement('canvas')); m.width = m.height = 256;
  const g = m.getContext('2d'), d = g.createRadialGradient(128, 128, 60, 128, 128, 126);
  d.addColorStop(0, '#2a7fd000'); d.addColorStop(0.3, '#2a7fd0a0'); d.addColorStop(0.56, '#6fe0ff'); d.addColorStop(0.72, '#ffffff'); d.addColorStop(0.86, '#ffffff'); d.addColorStop(0.9, coul); d.addColorStop(0.96, '#1b1246'); d.addColorStop(1, '#1b124600'); // un bord sombre : on la voit aussi sur la neige
  g.fillStyle = d; g.fillRect(0, 0, 256, 256);
  g.globalCompositeOperation = 'destination-out'; const q = g.createRadialGradient(94, 128, 114, 94, 128, 134); q.addColorStop(0, '#000'); q.addColorStop(1, '#0000'); g.fillStyle = q; g.fillRect(0, 0, 256, 256);
  return m;
}
/** Quatre lames de vent se suivent très vite jusqu'à l'ennemi, et le tranchent. La première touche à u = 0. */
export function vent(c, u, x1, y1, x2, y2, coul, t, k = 1) {
  const m = lameVent(coul), a0 = c.globalAlpha, ang = Math.atan2(y2 - y1, x2 - x1), px = -Math.sin(ang), py = Math.cos(ang);
  c.save(); c.lineCap = 'round';
  if (u > -0.7 && u < 0.3) halo(c, x1, y1, 58 * k, '#8fe6ff', Math.min(1, (u + 0.7) * 3) * 0.7, 10); // l'air se ramasse au bout de la lance
  for (let i = 0; i < 4; i++) {
    const q = (u + 0.42 - i * 0.13) / 0.42; if (q < 0 || q > 1.7) continue;
    const vol = Math.min(1, q), ecart = Math.sin(vol * Math.PI) * [-34, 26, -14, 40][i], r = k * (46 + 40 * vol), penche = [-0.35, 0.3, 0.1, -0.2][i];
    if (q <= 1) for (let j = 3; j >= 0; j--) { // la lame et son sillage
      const w = Math.max(0, vol - j * 0.07), e = Math.sin(w * Math.PI) * [-34, 26, -14, 40][i];
      c.save(); c.translate(x1 + (x2 - x1) * w + px * e, y1 + (y2 - y1) * w + py * e); c.rotate(ang + penche); c.scale(0.72, 1.15); c.globalAlpha = a0 * Math.min(1, q * 5) * (j ? 0.4 / j : 1); c.drawImage(m, -r, -r, 2 * r, 2 * r); c.restore();
    }
    if (q <= 1) for (let j = 0; j < 4; j++) { // des filets d'air
      const l = (46 + 22 * j) * k * vol, d = (j - 1.5) * 19 * k, X = x1 + (x2 - x1) * vol + px * (ecart + d) - Math.cos(ang) * 16, Y = y1 + (y2 - y1) * vol + py * (ecart + d) - Math.sin(ang) * 16;
      c.globalAlpha = a0 * 0.8 * vol; c.lineWidth = 2.4; c.strokeStyle = '#d6f8ff'; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X - Math.cos(ang) * l * 0.5 + px * 7 * Math.sin(t * 20 + j), Y - Math.sin(ang) * l * 0.5 + py * 7 * Math.sin(t * 20 + j), X - Math.cos(ang) * l, Y - Math.sin(ang) * l); c.stroke();
    }
    if (q > 0.92) { // l'entaille reste un instant sur l'ennemi
      const f = 1 - (q - 0.92) / 0.78, L = 92 * k * (0.7 + 0.3 * (1 - f)), w = 9 * k * f;
      c.save(); c.translate(x2 + [0, 14, -12, 8][i], y2 + [-8, 14, 4, -18][i]); c.rotate([0.7, -0.75, 0.15, -1.2][i]); c.globalAlpha = a0 * f; c.beginPath(); c.moveTo(-L, 0); c.quadraticCurveTo(0, -w, L, 0); c.quadraticCurveTo(0, w, -L, 0); c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#2f8fe0'; c.stroke(); c.restore();
    }
  }
  c.restore(); c.globalAlpha = a0;
}
