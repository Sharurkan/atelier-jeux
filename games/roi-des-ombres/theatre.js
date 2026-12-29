// Entrées des gardiens et morts des monstres. Tout est visuel : pendant une entrée, main.js retient les règles.
// Entrée : q va de 0 à 1. Mort : on découpe une photo du monstre prise au moment du coup fatal.
import { PIED, dissipe, ombreSol } from './combat.js';
import { halo, ligne, dur, TAU } from './trait.js';
import { melange } from './decor.js';
import { doux, borne, hasard, froid, pousse, matiere, pic, debris, mur, filet, ames, braise, langueFeu } from './attaques.js';

// ---- Entrées ----
/** Par corps : l'instant où il touche terre (secousse, nom à l'écran) et le son. */
export const ENTREES = {
  loup: { choc: 0.44, son: [420, 80, 0.4, 190, 70] },
  araignee: { choc: 0.6, son: [2600, 500, 0.4, 330, 90] },
  golem: { choc: 0.14, son: [260, 50, 1, 58, 36] },
  chevalier: { choc: 0.36, son: [1400, 160, 0.7, 130, 55] },
  demon: { choc: 0.16, son: [900, 70, 1, 85, 40] },
  dragon: { choc: 0.42, son: [300, 40, 0.9, 72, 30] },
  spectre: { choc: 0.5, son: [4200, 700, 0.8, 520, 90] },
};
const P = { x: 0, h: 0, rot: 0, sx: 1, sy: 1, alpha: 1, sous: 0, u: null };
/** Où est le gardien à l'instant q. haut : sa taille à l'écran ; sous : caché sous le sol de tant de pixels. */
export function entree(corps, q, haut, t) {
  P.x = P.h = P.rot = P.sous = 0; P.sx = P.sy = P.alpha = 1;
  const { choc } = ENTREES[corps];
  const v = borne(q / choc); // avant le choc
  const a = borne((q - choc) / 0.16); // tassement juste après
  const tasse = q > choc ? Math.sin(a * Math.PI) * (1 - a * 0.5) : 0;
  if (corps === 'dragon') { P.h = 640 * (1 - v ** 2.4); P.sy = 1 - 0.2 * tasse + 0.1 * (1 - a) * (v < 1 ? 1 : 0); P.sx = 1 + 0.12 * tasse; P.rot = (1 - v) * 0.3; }
  else if (corps === 'loup') { P.x = 460 * (1 - v); P.h = Math.sin(v * Math.PI) * 170; P.rot = (v - 0.5) * 0.7 * (v < 1 ? 1 : 0); P.sy = 1 - 0.16 * tasse; P.sx = 1 + 0.1 * tasse; }
  else if (corps === 'araignee') { P.h = 760 * (1 - doux(v)); P.rot = Math.sin(t * 3.4) * 0.12 * (1 - v); P.sy = 1 - 0.14 * tasse; }
  else if (corps === 'golem' || corps === 'demon') {
    const m = borne((q - choc) / 0.5);
    P.sous = haut * 1.08 * (1 - m * (2 - m));
    P.x = m < 1 && q > choc ? Math.sin(t * 60) * 4 : 0;
  } else { // il se forme dans les flammes ou les âmes
    P.alpha = doux(borne((q - choc * 0.6) / 0.26));
    P.h = corps === 'spectre' ? 50 * (1 - doux(borne(q / 0.75))) : 0;
  }
  const cri = (q - 0.7) / 0.3; // il se dresse et rugit
  P.u = cri > 0 ? -1 + 0.62 * Math.sin(borne(cri) * Math.PI) : null;
  return P;
}
function nuage(c, x, y, q, k, coul, n = 14) {
  if (q <= 0 || q >= 1) return;
  const a0 = c.globalAlpha;
  c.globalAlpha = a0 * 0.75 * (1 - q) ** 1.4;
  c.fillStyle = coul;
  const e = 1 - (1 - q) ** 2;
  for (let i = 0; i < n; i++) {
    const s = i % 2 ? 1 : -1;
    c.beginPath();
    c.arc(x + s * (30 + 200 * e * (0.45 + 0.55 * hasard(i + 40))) * k, y + 4 - hasard(i + 50) * 44 * e * k, (12 + 22 * e * hasard(i + 60)) * k, 0, TAU);
    c.fill();
  }
  c.globalAlpha = a0;
}
/** Derrière le gardien. haut : sa taille, h : sa hauteur au-dessus du sol. */
export function entreeFond(c, corps, q, x, haut, h, coul, t) {
  const { choc } = ENTREES[corps];
  const a0 = c.globalAlpha;
  const fin = 1 - doux(borne((q - 0.74) / 0.26));
  if (corps === 'dragon') {
    if (q < choc) {
      halo(c, x, PIED, 200 * (q / choc), coul, 0.8, 40);
      for (let i = 0; i < 12; i++) { const px = x + (hasard(i) - 0.5) * 330; const y = PIED - h - haut * (0.5 + hasard(i + 5)); ligne(c, i % 2 ? '#ffffff' : coul, 3, px, y, px + 18, y - 190 * (0.4 + hasard(i + 9))); }
    } else {
      c.globalAlpha = a0 * fin;
      const g = borne((q - choc) / 0.12);
      for (let i = 0; i < 9; i++) { // le sol se fend en étoile
        const a = (i / 9) * TAU + 0.2;
        const l = (120 + 90 * hasard(i + 3)) * g;
        const mx = x + Math.cos(a + 0.14) * l * 0.55; const my = PIED + Math.sin(a + 0.14) * l * 0.12;
        const bx = x + Math.cos(a) * l; const by = PIED + Math.sin(a) * l * 0.22;
        ligne(c, '#0a0614', 11, x, PIED, mx, my, bx, by);
        ligne(c, coul, 4.5, x, PIED, mx, my, bx, by);
      }
      halo(c, x, PIED, 260, coul, 0.8, 50);
    }
  } else if (corps === 'araignee') {
    if (q < 0.86) { // son fil, qui se rompt après
      const y = PIED - h - haut * 0.86;
      const k = borne((q - 0.68) / 0.18);
      for (let n = 0; n < 2; n++) ligne(c, n ? '#ffffff' : coul, n ? 3 : 8, x + 40, y - k * 500, x + 40 + Math.sin(t * 3.4) * 26 * (1 - k), -500);
    }
  } else if (corps === 'golem') {
    const M = matiere(coul);
    halo(c, x, PIED, 270 * borne(q / 0.1) * fin, coul, 0.8, 46);
    for (let i = 0; i < 9; i++) { const v = hasard(i + 70); const e = (170 + 90 * v) * pousse(q, choc + i * 0.012, 0.62); pic(c, x + (i - 4) * 46, PIED - 4, e, 22 + 9 * v, (i - 4) * e * 0.1, M); }
  } else if (corps === 'demon') {
    const R = braise(coul);
    const g = borne(q / choc) * fin;
    halo(c, x, PIED, 320 * g, coul, 0.9, 60);
    mur(c, x, PIED + 4, 230 * g * (q > choc ? 1 : 0.35), R, t);
  } else if (corps === 'chevalier') {
    colonne(c, x, q, choc, haut, coul, t, false);
  } else if (corps === 'spectre') {
    halo(c, x, PIED - haut * 0.4, 260 * borne(q / 0.3) * fin, coul, 0.8);
    ames(c, q < choc ? -0.5 + (q / choc) * 0.5 : (q - choc) * 1.3, x, PIED, coul, t, 1.9, false);
  }
  c.globalAlpha = a0;
}
function colonne(c, x, q, choc, haut, coul, t, avant) { // un brasier tombe, il en sort
  const R = braise(coul);
  const h = haut * 1.35 * doux(borne(q / (choc * 0.7))) * (1 - doux(borne((q - choc * 0.9) / 0.4)));
  if (h < 5) return;
  if (!avant) halo(c, x, PIED - h * 0.4, h * 0.9, coul, 0.8);
  for (let n = 0; n < 3; n++) for (let i = 0; i < 7; i++) {
    const b = (i - 3) / 3;
    const l = h * (1.05 - n * 0.24) * (1 - 0.45 * b * b) * (0.82 + 0.18 * Math.sin(t * 15 + i * 2.3)) * (avant ? 0.62 : 1);
    langueFeu(c, x + b * (avant ? 96 : 78) * (1 - n * 0.14), PIED + (avant ? 10 : 0), b * 0.16, -0.98, l, 30 - n * 6, Math.sin(t * 9 + i) * 16, R[n]);
  }
}
/** Par-dessus le gardien. */
export function entreeDevant(c, corps, q, x, haut, coul, t) {
  const { choc } = ENTREES[corps];
  const a0 = c.globalAlpha;
  const s = (q - choc) / 0.5;
  if (corps === 'dragon' || corps === 'loup' || corps === 'araignee') {
    const k = corps === 'dragon' ? 1.35 : 0.8;
    nuage(c, x, PIED, s, k, '#d9d2ea', corps === 'dragon' ? 20 : 12);
    if (corps === 'dragon') debris(c, x, PIED, s, 18, 1.7, matiere('#ff9a5a'));
  } else if (corps === 'golem') {
    const M = matiere(coul);
    for (let i = 0; i < 8; i++) { const v = hasard(i + 80); const e = (60 + 60 * v) * pousse(q, choc + 0.03 + i * 0.01, 0.6); pic(c, x + (i - 3.5) * 50, PIED + 12 + (i % 2) * 6, e, 17 + 7 * v, (i - 3.5) * e * 0.14, M); }
    debris(c, x, PIED, s * 0.9, 24, 1.9, M);
    nuage(c, x, PIED + 6, (q - choc) / 0.7, 1.2, M[3]);
  } else if (corps === 'demon') {
    const R = braise(coul);
    const g = borne(q / choc) * (1 - doux(borne((q - 0.6) / 0.4)));
    for (let n = 0; n < 3; n++) for (let i = 0; i < 10; i++) langueFeu(c, x + (i - 4.5) * 34, PIED + 14, (i - 4.5) * 0.05, -0.98, (74 - n * 20) * g * (0.75 + 0.25 * Math.sin(t * 14 + i * 1.7)), 20 - n * 5, Math.sin(t * 9 + i) * 8, R[n]);
    debris(c, x, PIED, s, 14, 1.6, matiere('#ff8a3a'));
  } else if (corps === 'chevalier') colonne(c, x, q, choc, haut, coul, t, true);
  else if (corps === 'spectre') ames(c, q < choc ? -0.5 + (q / choc) * 0.5 : (q - choc) * 1.3, x, PIED, coul, t, 1.9, true);
  const cri = (q - 0.72) / 0.28; // l'onde du rugissement
  if (cri > 0) for (let i = 0; i < 3; i++) {
    const r = borne(cri * 1.5 - i * 0.22);
    if (r <= 0 || r >= 1) continue;
    c.globalAlpha = a0 * (1 - r) * 0.85;
    c.lineWidth = 9 * (1 - r) + 1;
    c.strokeStyle = i % 2 ? coul : '#ffffff';
    c.beginPath(); c.arc(x - 60, PIED - haut * 0.66, 30 + r * 300, 0, TAU); c.stroke();
  }
  c.globalAlpha = a0;
}

// ---- Morts ----
const LC = 1000; const HC = 760; const OX = 500; const OY = 710; // la photo, et où y sont les pieds
const PAS = 20;
let photo; let voile; let mini; let plein; // photo, sa version teintée, une miniature pour savoir où il y a de la matière
const boite = { x0: 0, x1: 0, y0: 0 };
const TEINTES = { demon: '#1c1016', loup: '#7f8fd0' };
/** Prend la photo. trace(c) dessine le monstre, les pieds à l'origine. */
export function photographie(corps, coul, trace, reduit = 1) { // reduit : pour les géants du siège, la photo est prise plus petite
  if (!photo) {
    [photo, voile, mini] = [0, 1, 2].map((i) => { const m = document.createElement('canvas'); m.width = i < 2 ? LC : LC / PAS; m.height = i < 2 ? HC : HC / PAS; return m; });
    mini.getContext('2d', { willReadFrequently: true });
  }
  let c = photo.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, LC, HC);
  c.translate(OX, OY);
  c.scale(reduit, reduit);
  trace(c);
  c = voile.getContext('2d');
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  c.clearRect(0, 0, LC, HC);
  c.drawImage(photo, 0, 0);
  c.globalCompositeOperation = 'source-atop';
  c.globalAlpha = corps === 'demon' ? 0.86 : 0.62;
  c.fillStyle = TEINTES[corps] ?? melange(coul, '#ffffff', 0.35);
  c.fillRect(0, 0, LC, HC);
  c = mini.getContext('2d');
  c.clearRect(0, 0, mini.width, mini.height);
  c.drawImage(photo, 0, 0, mini.width, mini.height);
  plein = c.getImageData(0, 0, mini.width, mini.height).data;
  boite.x0 = LC; boite.x1 = 0; boite.y0 = HC;
  for (let j = 0; j < mini.height; j++) for (let i = 0; i < mini.width; i++) if (plein[(j * mini.width + i) * 4 + 3] > 90) { boite.x0 = Math.min(boite.x0, i * PAS); boite.x1 = Math.max(boite.x1, (i + 1) * PAS); boite.y0 = Math.min(boite.y0, j * PAS); }
}
const matter = (x, y) => { const i = x / PAS | 0; const j = y / PAS | 0; return i >= 0 && j >= 0 && i < LC / PAS && j < HC / PAS && plein[(j * (LC / PAS) + i) * 4 + 3] > 60; };
/** Le corps se casse en morceaux. s : secondes, force : 0 il s'écroule, 1 il explose. L'origine est aux pieds. */
function brise(c, img, s, nx, ny, force) {
  const lx = (boite.x1 - boite.x0) / nx;
  const ly = (OY - boite.y0) / ny;
  const sx = (i, j) => boite.x0 + lx * (i + (i > 0 && i < nx ? (hasard(i * 7 + j * 13) - 0.5) * 0.62 : 0));
  const sy = (i, j) => boite.y0 + ly * (j + (j > 0 && j < ny ? (hasard(i * 11 + j * 5 + 3) - 0.5) * 0.62 : 0));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const mx = boite.x0 + lx * (i + 0.5);
    const my = boite.y0 + ly * (j + 0.5);
    if (!matter(mx, my) && !matter(mx - lx * 0.25, my) && !matter(mx + lx * 0.25, my) && !matter(mx, my + ly * 0.25) && !matter(mx, my - ly * 0.25)) continue;
    const g = hasard(i * 3 + j * 17);
    const q = Math.max(0, s - (force ? 0 : 0.05 + (j / ny) * 0.1 + g * 0.12)); // les pieds lâchent en dernier, tout tombe presque ensemble
    const cx = mx - OX; const cy = my - OY;
    const haut = Math.max(0, -cy - ly * 0.3);
    const vx = force ? cx * 2.6 + (g - 0.5) * 220 : cx * 0.5 + (g - 0.5) * 130;
    const vy = force ? -(180 + 260 * g) : -30 * g;
    const G = 1500;
    const sol = (-vy + Math.sqrt(vy * vy + 2 * G * haut)) / G; // quand il touche le sol
    let y; let w = q;
    if (q < sol) y = vy * q + 0.5 * G * q * q;
    else { const r = q - sol; const b = 0.22; y = haut - (r < b ? Math.sin((r / b) * Math.PI) * 16 : 0); w = sol + Math.min(r, b) * 0.5; }
    c.save();
    c.translate(cx + vx * w, cy + y);
    c.rotate((g - 0.5) * (force ? 9 : 4.4) * w);
    c.beginPath();
    c.moveTo(sx(i, j) - mx, sy(i, j) - my); c.lineTo(sx(i + 1, j) - mx, sy(i + 1, j) - my); c.lineTo(sx(i + 1, j + 1) - mx, sy(i + 1, j + 1) - my); c.lineTo(sx(i, j + 1) - mx, sy(i, j + 1) - my); c.closePath();
    c.clip();
    const X = Math.max(0, mx - lx); const Y = Math.max(0, my - ly);
    const L = Math.min(LC - X, lx * 2); const H = Math.min(HC - Y, ly * 2);
    c.drawImage(img, X, Y, L, H, X - mx, Y - my, L, H);
    c.restore();
  }
}
/** Le corps s'effrite de haut en bas et le vent l'emporte. k : 0..1. */
function effrite(c, img, k, coul, cendre) {
  const h = OY - boite.y0;
  const a0 = c.globalAlpha;
  for (let Y = boite.y0; Y < OY + PAS; Y += PAS) for (let X = boite.x0; X < boite.x1; X += PAS) {
    if (!matter(X, Y) && !matter(X + PAS / 2, Math.min(HC - 1, Y + PAS / 2))) continue;
    const g = hasard(X * 0.37 + Y * 1.3);
    const q = borne((k - ((Y - boite.y0) / h) * 0.5 - g * 0.16) / 0.34);
    if (q >= 1) continue;
    if (q <= 0.03) { c.globalAlpha = a0; c.drawImage(img, X, Y, PAS + 1, PAS + 1, X - OX, Y - OY, PAS + 1, PAS + 1); continue; }
    const x = X - OX + PAS / 2 + q * q * (120 + 150 * g) + Math.sin(q * 7 + g * 20) * 7;
    const y = Y - OY + PAS / 2 - q * (50 + 130 * g);
    c.globalAlpha = a0 * (1 - q * q);
    c.fillStyle = q < 0.22 || g > 0.82 ? (g > 0.5 ? '#fff0c0' : coul) : cendre; // le bord rougeoie, puis ce n'est plus que de la cendre
    for (let n = 0; n < 2; n++) { // deux flocons pointus par morceau
      const l = PAS * (0.62 - 0.2 * n) * (1 - q * 0.7);
      const b = g * 20 + q * 6 + n * 2;
      const fx = x + n * 9 * (1 + q * 2); const fy = y + n * 8 - n * q * 26;
      c.beginPath();
      c.moveTo(fx + Math.cos(b) * l, fy + Math.sin(b) * l); c.lineTo(fx + Math.cos(b + 1.5) * l * 0.55, fy + Math.sin(b + 1.5) * l * 0.55);
      c.lineTo(fx - Math.cos(b) * l * 0.8, fy - Math.sin(b) * l * 0.8); c.lineTo(fx + Math.cos(b - 1.7) * l * 0.5, fy + Math.sin(b - 1.7) * l * 0.5);
      c.closePath(); c.fill();
    }
  }
  c.globalAlpha = a0;
}
const tout = (c, img, a) => { if (a <= 0) return; const a0 = c.globalAlpha; c.globalAlpha = a0 * a; c.drawImage(img, -OX, -OY); c.globalAlpha = a0; };

/** Durée d'une mort, en secondes. */
export const dureeMort = (corps, chef) => (chef ? 1.5 : 0.95);
/** Une mort. s : secondes depuis le coup fatal, d : durée, x : où il est tombé, large : demi-largeur au sol. */
export function dessineMort(c, corps, s, d, x, large, coul, t) {
  const k = s / d;
  const fin = 1 - borne((k - 0.78) / 0.22);
  ombreSol(c, x, PIED, large, fin);
  c.save();
  c.translate(x, PIED);
  const gel = corps === 'spectre' && froid(coul);
  if (corps === 'golem') {
    const M = matiere(coul);
    c.globalAlpha = fin;
    halo(c, 0, -120, 200 * (1 - k), coul, 1 - k); // son cœur s'éteint
    c.translate(k < 0.14 ? Math.sin(t * 70) * 5 : 0, 0);
    brise(c, photo, Math.max(0, s - 0.12 * d), 6, 7, 0);
    c.translate(0, -PIED);
    nuage(c, 0, PIED, (k - 0.34) / 0.6, large / 80, M[3]);
    debris(c, 0, PIED, (k - 0.3) / 0.5, 12, large / 70, M);
  } else if (corps === 'chevalier') {
    c.globalAlpha = fin;
    const R = braise(coul);
    const g = Math.sin(borne(k / 0.75) * Math.PI);
    for (let n = 0; n < 3; n++) for (let i = 0; i < 5; i++) langueFeu(c, (i - 2) * 24, 0, (i - 2) * 0.07, -0.98, (230 - n * 55) * g * (0.8 + 0.2 * Math.sin(t * 13 + i * 2)), 24 - n * 6, Math.sin(t * 8 + i) * 14, R[n]); // ce qui l'habitait s'échappe
    brise(c, photo, Math.max(0, s - 0.16 * d), 4, 6, 0);
  } else if (gel) {
    const g = borne(k / 0.26); // il gèle, puis vole en éclats
    if (g < 1) { tout(c, photo, 1); tout(c, voile, g); } else { c.globalAlpha = fin; halo(c, 0, -100, 220 * (1 - k), '#ffffff', 1 - k); brise(c, voile, s - 0.26 * d, 6, 7, 1); }
  } else if (corps === 'spectre') {
    const g = borne((k - 0.12) / 0.5);
    c.save();
    c.translate(0, -g * 60);
    c.scale(1 - 0.94 * g * g, 1 + 0.45 * g); // aspiré vers le haut
    tout(c, photo, 1 - g * g); tout(c, voile, g * (1 - g) * 2);
    c.restore();
    c.translate(0, -PIED);
    if (k > 0.2) { const u = 0.2 + (k - 0.2) * 0.62; ames(c, u, 0, PIED - k * 90, coul, t, large / 60, false); ames(c, u, 0, PIED - k * 90, coul, t, large / 60, true); }
  } else if (corps === 'demon') {
    const g = borne(k / 0.22);
    c.rotate(0.07 * g);
    if (g < 1) { halo(c, 0, -120, 230, coul, g); tout(c, photo, 1); tout(c, voile, g); } else effrite(c, voile, (k - 0.22) / 0.78, coul, '#2a1a20');
  } else if (corps === 'dragon') {
    const leve = doux(borne(k / 0.2));
    const chute = borne((k - 0.2) / 0.18) ** 2; // il se cabre, puis s'écrase
    c.save();
    c.translate(0, 8 * chute);
    c.rotate(0.24 * leve - 0.32 * chute);
    c.scale(1 + 0.08 * chute, 1 + 0.07 * leve - 0.36 * chute);
    if (k < 0.5) { tout(c, photo, 1); tout(c, voile, borne((k - 0.38) / 0.12)); } else effrite(c, voile, (k - 0.5) / 0.5, coul, melange(coul, '#1a1030', 0.45));
    c.restore();
    c.translate(0, -PIED);
    nuage(c, -20, PIED, (k - 0.37) / 0.5, large / 62, '#d9d2ea', 18);
    debris(c, -40, PIED, (k - 0.37) / 0.42, 14, large / 55, matiere('#ff9a5a'));
  } else if (corps === 'araignee') {
    const v = borne((k - 0.08) / 0.36); // un sursaut, et elle retombe sur le dos
    const h = (OY - boite.y0) * 0.5;
    c.globalAlpha = 1 - borne((k - 0.62) / 0.34);
    c.save();
    c.translate(0, -h - Math.sin(v * Math.PI) * h * 0.7);
    c.rotate(doux(v) * Math.PI + (v >= 1 ? Math.sin(t * 40) * 0.03 * (1 - k) : 0));
    c.scale(1 - 0.16 * borne((k - 0.44) / 0.2), 1); // les pattes se replient
    c.drawImage(photo, -OX, -OY + h);
    c.restore();
    c.globalAlpha = 1;
    const e = borne((k - 0.44) / 0.5);
    if (e > 0 && e < 1) filet(c, 0, -h * 0.7, large * 1.5, large * 1.1, 0.2, coul, 1 - e, e);
    c.translate(0, -PIED);
    dissipe(c, 0, (k - 0.5) / 0.5, large);
  } else if (corps === 'gobelin') {
    const v = borne(k / 0.5); // projeté en arrière, il roule
    const h = (OY - boite.y0) * 0.45;
    c.globalAlpha = 1 - borne((k - 0.6) / 0.35);
    c.save();
    c.translate(56 * (1 - (1 - v) ** 2), -h * (1 - 0.45 * v) - Math.sin(v * Math.PI) * 120);
    c.rotate(v * 4.4);
    c.drawImage(photo, -OX, -OY + h);
    c.restore();
    c.globalAlpha = 1;
    c.translate(0, -PIED);
    nuage(c, 56, PIED, (k - 0.46) / 0.4, 0.42, '#d9d2ea', 8);
    dissipe(c, 56, (k - 0.5) / 0.5, large * 0.8);
  } else if (corps === 'loup') { // fauché, il glisse sur le flanc, puis son pelage part au vent
    const v = borne(k / 0.34);
    const g = borne((k - 0.34) / 0.3);
    const h = (OY - boite.y0) * 0.5;
    c.save();
    c.translate(50 * v + 46 * (1 - (1 - g) ** 2), -Math.sin(v * Math.PI) * 70);
    c.translate(0, -h);
    c.rotate(-0.5 * Math.sin(v * Math.PI) + 0.16 * doux(v));
    c.translate(0, h * (1 + 0.3 * doux(v)));
    c.scale(1 + 0.06 * v, 1 - 0.42 * doux(v)); // les pattes lâchent
    if (k < 0.46) { tout(c, photo, 1); tout(c, voile, borne((k - 0.3) / 0.16)); } else effrite(c, voile, (k - 0.46) / 0.54, '#e8f2ff', melange(coul, '#5a4a9a', 0.6));
    c.restore();
    c.translate(0, -PIED);
    nuage(c, 60 + 40 * g, PIED, (k - 0.3) / 0.45, large / 95, '#d9d2ea', 10);
  } else { // il vacille, bascule en arrière et se dissipe
    const m = Math.min(1, Math.max(0, (k - 0.16) / 0.38) ** 2);
    c.globalAlpha = 1 - Math.max(0, (k - 0.5) / 0.5);
    c.save();
    c.translate(-m * 22, m * 3);
    c.rotate(Math.min(1, k * 6) * 0.1 + m * 0.42);
    c.scale(1 + m * 0.06, 1 - m * 0.3 - Math.max(0, k - 0.55) * 0.5);
    c.drawImage(photo, -OX, -OY);
    c.restore();
    c.globalAlpha = 1;
    c.translate(0, -PIED);
    dissipe(c, -8, (k - 0.35) / 0.65, large);
  }
  c.restore();
}

// ---- Portail entre deux mondes ----
/** Un portail debout en (x, PIED). q : ouverture 0..1. dedans(c) dessine le monde qu'on voit au travers. */
export function portail(c, x, q, coul, t, dedans) {
  if (q <= 0.02) return;
  const rx = 104 * q;
  const ry = 196 * (0.35 + 0.65 * q);
  const y = PIED - 178;
  halo(c, x, y, 330 * q, coul, 0.9);
  c.save();
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.clip();
  dedans(c);
  c.restore();
  for (let n = 0; n < 3; n++) { // l'anneau : encre, couleur, blanc
    c.beginPath();
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * TAU;
      const r = 1 + 0.05 * Math.sin(a * 7 + t * 11) + 0.035 * Math.sin(a * 12 - t * 17);
      c.lineTo(x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r);
    }
    c.closePath();
    c.lineWidth = [26, 17, 6][n] * q; c.strokeStyle = ['#0a0618', coul, '#ffffff'][n]; c.stroke();
  }
  for (let i = 0; i < 12; i++) { // éclats aspirés vers le bord
    const g = (t * 1.6 + i * 0.31) % 1;
    const a = i * 2.4 + t * 2;
    const r = 1.75 - 0.72 * g;
    ligne(c, i % 2 ? '#ffffff' : coul, 3.5 * g, x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r, x + Math.cos(a + 0.12) * rx * (r + 0.12), y + Math.sin(a + 0.12) * ry * (r + 0.12));
  }
}

// ---- « Lève-toi » ----
/** Flaque d'ombre d'où l'on sort. l : demi-largeur. */
export function flaque(c, x, y, l, coul, t) {
  if (l < 3) return;
  halo(c, x, y, l * 1.7, coul, 0.7, l * 0.4);
  for (let n = 0; n < 3; n++) {
    c.beginPath();
    for (let i = 0; i <= 28; i++) { const a = (i / 28) * TAU; const r = l * [1.08, 1, 0.8][n] * (1 + 0.07 * Math.sin(a * 5 + t * 6)); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.2); }
    c.closePath(); c.fillStyle = [coul, '#0a0518', '#160a33'][n]; c.fill();
  }
}
/** Bras de fumée qui montent de la flaque et agrippent le vide. q : 0..1. */
export function brasOmbre(c, x, y, l, q, coul, t) {
  if (q <= 0 || q >= 1) return;
  const h = Math.sin(q * Math.PI);
  for (let i = 0; i < 9; i++) {
    const b = (i - 4) / 4;
    const e = (90 + 120 * hasard(i + 3)) * h;
    langueFeu(c, x + b * l * 0.85, y + 4, b * 0.3, -0.95, e, 17, Math.sin(t * 7 + i * 2) * 20, coul);
    langueFeu(c, x + b * l * 0.85, y + 4, b * 0.3, -0.95, e * 0.86, 12, Math.sin(t * 7 + i * 2) * 20, '#12082a');
  }
}

// ---- Le sol garde les traces ----
const VIE = 5; // secondes
const marques = Array.from({ length: 14 }, () => ({ type: '', x: 0, l: 0, coul: '#fff', t: VIE, n: 0 }));
const TRACE = { feu: 'lave', souffle: 'brulure', fil: 'toile', seisme: 'faille', bond: 'griffe', charge: 'griffe' };
let tour = 0;
/** Une trace au sol en x (coordonnées du sol). La même au même endroit est seulement ravivée. */
export function marque(attaque, x, coul, l = 80) {
  const type = attaque === 'spectre' ? (froid(coul) ? 'givre' : null) : attaque === 'seisme' && froid(coul) ? 'givre' : TRACE[attaque];
  if (!type) return;
  let m = marques.find((q) => q.t < VIE && q.type === type && Math.abs(q.x - x) < l * 0.7);
  if (m) { m.t = Math.min(m.t, 0.4); m.l = Math.max(m.l, l); return; }
  m = marques[tour++ % marques.length];
  m.type = type; m.x = x; m.l = l; m.coul = coul; m.t = 0; m.n = tour * 7 % 50;
}
export const majMarques = (dt) => { for (const m of marques) if (m.t < VIE) m.t += dt; };
export const effaceMarques = () => { for (const m of marques) m.t = VIE; };
/** defile : ce que le sol a avancé. */
export function dessineMarques(c, defile, t) {
  const a0 = c.globalAlpha;
  for (const m of marques) {
    if (m.t >= VIE) continue;
    const x = m.x - defile;
    if (x < -420 || x > 960) continue;
    const l = m.l;
    const vif = 1 - borne(m.t / 1.8); // encore chaud
    c.globalAlpha = a0 * borne(m.t / 0.08) * (1 - borne((m.t - VIE + 1.5) / 1.5));
    c.save();
    c.translate(x, PIED + 4);
    c.scale(1, 0.24);
    if (m.type === 'faille' || m.type === 'griffe') {
      const g = m.type === 'griffe';
      for (let n = 0; n < (vif > 0 ? 2 : 1); n++) {
        if (n) c.globalAlpha *= vif;
        for (let i = 0; i < (g ? 3 : 7); i++) {
          const a = g ? 0.35 : (i / 7) * TAU + m.n;
          const r = l * (g ? 0.7 : 0.7 + 0.5 * hasard(i + m.n));
          const ox = g ? (i - 1) * 24 - r * 0.5 : 0; const oy = g ? (i - 1) * 26 - r * 0.2 : 0;
          ligne(c, n ? m.coul : '#0a0614', (n ? 4 : 9) * (g ? 0.7 : 1), ox, oy, ox + Math.cos(a + 0.25) * r * 0.5, oy + Math.sin(a + 0.25) * r * 0.5, ox + Math.cos(a) * r, oy + Math.sin(a) * r);
        }
      }
    } else if (m.type === 'toile') {
      filet(c, 0, 0, l * 0.9, l * 0.9, m.n, m.coul, 0.55);
    } else if (m.type === 'givre') {
      for (let n = 0; n < 2; n++) {
        c.beginPath();
        for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; const r = l * (n ? 0.78 : 1) * (i % 2 ? 0.62 : 1 + 0.3 * hasard(i + m.n)); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        c.closePath(); c.fillStyle = n ? '#f2fcffb0' : '#8fd8ff90'; c.fill();
      }
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + m.n; ligne(c, '#ffffff', 4, 0, 0, Math.cos(a) * l * 0.7, Math.sin(a) * l * 0.7); }
    } else { // lave qui refroidit, ou sol brûlé
      const lave = m.type === 'lave';
      const a1 = c.globalAlpha;
      for (let n = 0; n < 3; n++) {
        c.beginPath();
        for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; const r = l * [1.1, 0.92, 0.55][n] * (0.8 + 0.35 * hasard(i + m.n)); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        c.closePath();
        c.globalAlpha = a1 * (n === 0 ? 0.42 : vif * (lave ? 0.75 : 0.4) * (n === 1 ? 0.8 : 0.6)); // en refroidissant, il ne reste qu'une tache sombre
        c.fillStyle = n === 0 ? '#0a0614' : n === 1 ? m.coul : '#fff0c8';
        c.fill();
      }
      c.globalAlpha = a1 * (0.25 + 0.75 * vif);
      if (lave) for (let i = 0; i < 4; i++) ligne(c, m.coul, 4, Math.cos(i * 1.6 + m.n) * l * 0.2, Math.sin(i * 1.6 + m.n) * l * 0.2, Math.cos(i * 1.6 + m.n) * l * 0.85, Math.sin(i * 1.6 + m.n) * l * 0.85);
    }
    c.restore();
  }
  c.globalAlpha = a0;
}

// ---- Traînées d'armes ----
export const TRAINEES = { croc: 'griffes', jumelles: 'griffes', brume: 'brume', soie: 'soie', givre: 'givre', orage: 'foudre', serment: 'petales', veuve: 'petales', braise: 'braises', tyran: 'braises', eclipse: 'etoiles', nuits: 'etoiles', aube: 'rayons', dernier: 'rayons' };
/** Ce que la lame sème derrière elle. point(q, r) : le tracé du coup (q 0..1), r : distance à la main. age 0..1. Unité : pixels de l'illustration. */
export function seme(c, type, coul, age, point, t) {
  if (!type || age <= 0 || age >= 1) return;
  const a0 = c.globalAlpha;
  const f = 1 - age;
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (type === 'griffes' || type === 'soie') {
    for (let n = 0; n < 3; n++) for (let p = 0; p < 2; p++) {
      c.beginPath();
      for (let j = 0; j <= 20; j++) { const [x, y] = point(j / 20, 1.1 - n * 0.17); c.lineTo(x, y + (type === 'soie' ? Math.sin(j * 0.8 + t * 9 + n) * 26 * age : 0)); }
      c.globalAlpha = a0 * f; c.lineWidth = (p ? 7 : 20) * f; c.strokeStyle = p ? '#ffffff' : coul; c.stroke();
    }
  } else if (type === 'foudre') {
    for (let p = 0; p < 2; p++) {
      c.beginPath();
      for (let j = 0; j <= 14; j++) { const [x, y] = point(j / 14, 1.02 + (j % 2 ? 0.12 : -0.1) * (0.6 + hasard(j + Math.floor(t * 22)))); c.lineTo(x, y); }
      c.globalAlpha = a0 * f; c.lineWidth = p ? 8 : 26; c.strokeStyle = p ? '#ffffff' : coul; c.stroke();
    }
  } else if (type === 'rayons') {
    for (let j = 0; j < 11; j++) {
      const [x, y] = point(j / 10, 0.95); const [u, v] = point(j / 10, 1.18 + 0.4 * hasard(j) + age * 0.35);
      c.globalAlpha = a0 * f; ligne(c, coul, 20 * f, x, y, u, v); ligne(c, '#ffffff', 8 * f, x, y, u, v);
    }
  } else for (let j = 0; j < 17; j++) {
    const g = hasard(j + 30);
    const [x0, y0] = point(j / 16, 0.62 + 0.46 * g);
    const s = type === 'braises' ? -1 : type === 'brume' ? -0.25 : 0.7; // monte ou retombe
    const x = x0 + (g - 0.5) * 170 * age;
    const y = y0 + s * 210 * age * (0.5 + g);
    const r = (22 + 26 * g) * (type === 'brume' ? 0.8 + age * 1.6 : f);
    c.globalAlpha = a0 * f * (type === 'brume' ? 0.4 : 1);
    c.fillStyle = j % 3 ? coul : '#ffffff';
    if (type === 'brume') { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); continue; }
    if (type === 'braises') { c.beginPath(); c.arc(x, y, r * 0.42, 0, TAU); c.fill(); continue; }
    const a = g * 9 + age * 5;
    if (type === 'etoiles') { const e = r * 1.1; dur(c, [x, y - e, x + e * 0.2, y - e * 0.2, x + e, y, x + e * 0.2, y + e * 0.2, x, y + e, x - e * 0.2, y + e * 0.2, x - e, y, x - e * 0.2, y - e * 0.2]); } // étincelle à quatre branches
    else { const l = r * (type === 'givre' ? 1.25 : 0.95); const w = l * (type === 'givre' ? 0.32 : 0.5); const X = Math.cos(a); const Y = Math.sin(a); dur(c, [x + X * l, y + Y * l, x - Y * w, y + X * w, x - X * l, y - Y * l, x + Y * w, y - X * w]); }
    c.fill();
  }
  c.globalAlpha = a0;
}
