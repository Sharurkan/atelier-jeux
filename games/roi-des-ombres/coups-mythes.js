// Les attaques des dieux : ronces, serpent d'eau, sabres de feu, faux, lumière. Même appel que les autres effets de combat.js.
// u : -1..0 l'élan, 0 les dégâts, 0..1 le retour. (x1, y1) : l'arme ; (x2, y2) : la cible ; sol : sous la cible.
import { halo, flammes, TAU } from './trait.js';
import { DIEUX } from './pantins-mythes.js';

const borne = (x) => Math.max(0, Math.min(1, x));
const lisse = (u) => { const x = borne(u); return x * x * (3 - 2 * x); };
const hasard = (i, k = 1) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
export const COUPS_DIEUX = new Set(['ronces', 'serpent', 'sabres', 'faux', 'lumiere']);

const peints = new Map();
function peint(nom, l, h, f) { let m = peints.get(nom); if (!m) { peints.set(nom, m = document.createElement('canvas')); m.width = l; m.height = h; f(m.getContext('2d')); } return m; }

/** Un croissant de lumière effilé : la trace d'une lame. sombre : un cœur noir, visible aussi sur un fond clair. */
function croissant(c, x, y, r, ang, sens, coul, f, sombre) {
  if (f <= 0) return;
  const m = peint(`croissant${coul}${sombre ? 1 : 0}`, 256, 256, (g) => {
    const d = g.createRadialGradient(128, 128, 56, 128, 128, 126);
    if (sombre) { d.addColorStop(0, '#0a041800'); d.addColorStop(0.35, '#0a0418d0'); d.addColorStop(0.68, '#12062a'); d.addColorStop(0.8, coul); d.addColorStop(0.92, '#ffffff'); d.addColorStop(1, coul + '00'); }
    else { d.addColorStop(0, coul + '00'); d.addColorStop(0.45, coul + '77'); d.addColorStop(0.76, coul); d.addColorStop(0.92, '#fff6d8'); d.addColorStop(1, coul + '00'); }
    g.fillStyle = d; g.fillRect(0, 0, 256, 256);
    g.globalCompositeOperation = 'destination-out'; const q = g.createRadialGradient(172, 128, 112, 172, 128, 150); q.addColorStop(0, '#000'); q.addColorStop(1, '#0000'); g.fillStyle = q; g.fillRect(0, 0, 256, 256);
  });
  c.save(); if (!sombre) c.globalCompositeOperation = 'lighter'; c.globalAlpha *= Math.min(1, f * 1.4); c.translate(x, y); c.rotate(ang); c.scale(1, sens * 1.12); c.drawImage(m, -r, -r, 2 * r, 2 * r); c.restore();
}

// ---- La Sylve : son bâton frappe le sol, une ligne d'épines court jusqu'à l'ennemi, des ronces l'enserrent et fleurissent ----
const VX = new Float32Array(18), VY = new Float32Array(18), VL = new Float32Array(18);
function ronce(c, bx, sol, cx, h, g, k, i, t, serre) {
  const n = 17;
  for (let j = 0; j <= n; j++) { const v = j / n * g; VX[j] = bx + (cx - bx) * v * (0.9 + 0.35 * serre) + Math.sin(v * 7 + i * 1.7 + 0.5 * Math.sin(t * 3 + i)) * 40 * k * v; VY[j] = sol + 8 - v * h + Math.sin(v * 9 + i) * 9 * k * v; VL[j] = (15 * (1 - j / n) + 2.5) * k; }
  c.lineCap = 'round';
  for (const [coul, l, d] of [['#10200f', 5, 0], ['#3c5a24', 0, 0], ['#86b84e', -0.62, -0.2]]) {
    c.strokeStyle = coul;
    for (let j = 0; j < n; j++) { const w = l < 0 ? VL[j] * 0.3 : VL[j] + l * k; c.lineWidth = w; c.beginPath(); c.moveTo(VX[j] + d * VL[j], VY[j]); c.lineTo(VX[j + 1] + d * VL[j + 1], VY[j + 1]); c.stroke(); }
    if (!l) continue;
    if (l > 0) for (let j = 1; j < n - 1; j += 2) { // les épines
      const a = Math.atan2(VY[j + 1] - VY[j], VX[j + 1] - VX[j]) + (j % 4 === 1 ? 1.15 : -1.15), e = VL[j] * 0.5, q = (13 + 8 * hasard(j, i)) * k * Math.min(1, g * 1.5), X = VX[j] + Math.cos(a) * (e + q), Y = VY[j] + Math.sin(a) * (e + q), p = a + Math.PI / 2, z = 5 * k;
      c.beginPath(); c.moveTo(VX[j] + Math.cos(p) * z, VY[j] + Math.sin(p) * z); c.lineTo(X, Y); c.lineTo(VX[j] - Math.cos(p) * z, VY[j] - Math.sin(p) * z); c.closePath(); c.fillStyle = '#d9c08a'; c.fill(); c.lineWidth = 2 * k; c.stroke();
    }
  }
}
function fleur(c, x, y, r, a) {
  c.save(); c.translate(x, y); c.rotate(a); c.lineWidth = r * 0.16; c.strokeStyle = '#7a2447';
  for (let i = 0; i < 5; i++) { c.rotate(TAU / 5); c.beginPath(); c.ellipse(0, -r * 0.62, r * 0.36, r * 0.5, 0, 0, TAU); c.fillStyle = i % 2 ? '#ff9cc4' : '#ffd0e2'; c.fill(); c.stroke(); }
  c.beginPath(); c.arc(0, 0, r * 0.27, 0, TAU); c.fillStyle = '#ffe27a'; c.fill(); c.restore();
}
function ronces(c, u, x1, y1, x2, y2, t, k, sol) {
  const a0 = c.globalAlpha;
  if (u > -0.75 && u < 0.3) halo(c, x1, y1, 90 * k * (1 - Math.abs(u + 0.2) * 0.6), '#6dff9a', 0.9 * lisse((u + 0.75) * 3) * (1 - lisse(u / 0.3)));
  const q = (u + 0.4) / 0.4;
  if (q > 0 && u < 0.35) for (let i = 0; i < 13; i++) { // la ligne d'épines court sous la terre
    const v = i / 12, m = lisse((q - v) * 4) * (1 - lisse((q - v - 0.45) * 2)), X = x1 + (x2 - x1) * v, h = (26 + 26 * hasard(i, 3)) * k * m, w = 8 * k; if (m <= 0) continue;
    halo(c, X, sol, 40 * k, '#5dff8a', 0.55 * m, 10 * k); c.beginPath(); c.moveTo(X - w, sol + 6); c.lineTo(X + (x2 > x1 ? 9 : -9) * k, sol - h); c.lineTo(X + w, sol + 6); c.closePath(); c.fillStyle = i % 2 ? '#4f7a30' : '#6a4a30'; c.fill(); c.lineWidth = 2.4; c.strokeStyle = '#10200f'; c.stroke();
  }
  const g = lisse((u + 0.12) / 0.26) * (1 - lisse((u - 0.66) / 0.28)); if (g <= 0.06) return;
  halo(c, x2, sol, 170 * k, '#58ff8c', 0.75 * g, 30 * k);
  const serre = lisse((u - 0.1) / 0.3);
  for (let i = 0; i < 6; i++) {
    const s = i % 2 ? 1 : -1, bx = x2 + s * (34 + 26 * (i >> 1)) * k; ronce(c, bx, sol, x2 - s * 26 * k, (150 + 90 * hasard(i, 9)) * k, g, k, i, t, serre);
    const f = lisse((u - 0.12 - i * 0.03) / 0.14) * (1 - lisse((u - 0.6) / 0.2)); if (f > 0) { fleur(c, VX[17], VY[17], 17 * k * f, i + t); fleur(c, VX[10], VY[10], 11 * k * f, i * 2 - t); }
  }
  c.fillStyle = '#5b4632'; // la terre qui vole
  for (let i = 0; i < 12; i++) { const v = (u + 0.1) / 0.6, X = x2 + (hasard(i, 5) - 0.5) * 260 * k * (0.4 + v), Y = sol - (260 * v - 420 * v * v) * k * (0.4 + 0.6 * hasard(i, 6)), r = (3 + 5 * hasard(i, 7)) * k; if (v > 0 && v < 1 && Y < sol) { c.globalAlpha = a0 * (1 - v * v); c.beginPath(); c.moveTo(X - r, Y); c.lineTo(X, Y - r); c.lineTo(X + r, Y); c.lineTo(X, Y + r); c.fill(); } }
  c.globalAlpha = a0;
}

// ---- Le Roi des abysses : son propre dragon quitte ses épaules, mord l'ennemi, s'enroule autour de lui et éclate en gerbe ----
const TETE = { x: 14, y: 40, l: 330, h: 350, cou: [262, 176] };
const tete = () => DIEUX.abysse.img && peint('tete', TETE.l, TETE.h, (g) => {
  g.drawImage(DIEUX.abysse.img, TETE.x, TETE.y, TETE.l, TETE.h, 0, 0, TETE.l, TETE.h);
  g.globalCompositeOperation = 'destination-in'; const d = g.createLinearGradient(215, 0, 290, 0); d.addColorStop(0, '#000'); d.addColorStop(1, '#0000'); g.fillStyle = d; g.fillRect(0, 0, TETE.l, TETE.h);
});
const PEAU = { l: 512 }; // sa peau déroulée (outils/mythes/peau.mjs), en pixels de son image
/** Sa version d'ombre : le même calcul de couleur que la carte graphique (pantins-mythes.js), pour que le raccord ne se voie pas. */
const nuit = (nom, m, aura) => m && peint(nom + aura, m.width, m.height, (g) => {
  g.drawImage(m, 0, 0); const I = g.getImageData(0, 0, m.width, m.height), d = I.data, A = [1, 3, 5].map((i) => parseInt(aura.slice(i, i + 2), 16) / 255 * 0.8), N0 = [0.035, 0.015, 0.085];
  for (let i = 0; i < d.length; i += 4) { const l = (d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15) / 255, q = lisse((l - 0.12) / 0.83); for (let n = 0; n < 3; n++) d[i + n] = d[i + n] * (0.55 + 0.6 * l) * 0.66 + (N0[n] + (A[n] - N0[n]) * q) * 0.34 * 255; }
  g.putImageData(I, 0, 0);
});
const N = 72, SX = new Float32Array(N + 1), SY = new Float32Array(N + 1), P = [0, 0];
let bande = null; // la petite toile du raccord
/** Son propre dragon : il quitte son dos dans le film, puis on le prolonge ici, à partir du bord de l'image, avec sa tête et sa peau. e : pixels d'écran pour un pixel de son image. */
function serpent(c, u, x1, y1, x2, y2, t, k, sol) {
  const Q = DIEUX.abysse, a0 = c.globalAlpha, vient = lisse((u + 0.6) / 0.12); let S = x2 > x1 ? 1 : -1, e = 0.29 * k, pente = 0, large = 112;
  if (u < -0.6 || u > 0.98) return;
  if (Q.lieu) {
    const m = c.getTransform().inverse().multiply(Q.lieu), H = Q.sortie, q = Math.max(0, Math.min(H.y.length - 1.001, (Q.vue >= 10 ? Q.vue : 10) - 10)), i = q | 0, y = H.y[i] + (H.y[i + 1] - H.y[i]) * (q - i);
    x1 = m.a * H.x + m.c * y + m.e; y1 = m.b * H.x + m.d * y + m.f; e = Math.hypot(m.a, m.b); S = m.a < 0 ? 1 : -1; pente = H.pente[i]; large = H.gros[i];
  }
  const trop = Math.max(0, S * (x1 - x2) + 40 * k), loin = trop > 0, rx = loin ? trop + 40 * k : 92 * k, ry = (loin ? 74 : 56) * k, cx = x2, b0 = loin ? Math.asin((trop - 40 * k) / rx) : 0; // loin : le bord est déjà derrière la cible (il est gardien, très grand) : le dragon la dépasse et revient l'enserrer
  const A = loin ? 0 : Math.hypot(cx - x1, y2 - ry - y1), tour = TAU * Math.sqrt((rx * rx + ry * ry) / 2);
  const lieu = (d) => { // le chemin, en pixels depuis le bord : il file au-dessus de l'ennemi, puis s'enroule autour de lui
    if (d < 0) { P[0] = x1 + S * d; P[1] = y1 + pente * d; return; }
    if (d < A) { const v = d / A; P[0] = x1 + (cx - x1) * v; P[1] = y1 + (y2 - ry - y1) * lisse(v) + pente * d * (1 - v) ** 2 + Math.sin(v * 8 - t * 6) * 8 * k * Math.sin(v * Math.PI) ** 2; return; }
    const a = b0 + (d - A) / tour * TAU, r = loin ? 1 - lisse(d / (tour * 0.4)) : 0; P[0] = cx + S * Math.sin(a) * rx; P[1] = y2 - Math.cos(a) * ry - (d - A) / tour * 26 * k + (y1 - y2 + Math.cos(b0) * ry + pente * d) * r;
  };
  const tete1 = A + tour * (loin ? 0.35 : 0.12), avance = (w) => { // où est son cou : calé sur le film jusqu'au bord, puis il fonce
    if (w < -0.26) return (-60 + 280 * (w + 0.26)) * e;
    if (w < 0) { const q = (w + 0.26) / 0.26; return (-60 + 73 * q) * e + (tete1 - 13 * e) * q * q; }
    return tete1 + tour * 1.12 * (1 - (1 - borne(w / 0.6)) ** 2);
  };
  const d = avance(u), long = avance(0.3), pas = Math.max(d < 0 ? 200 * e : 0, long) / N, g = e * 1.32, q = e * (0.85 + 0.65 * lisse(d / (300 * e))); // sa queue passe le bord quand elle quitte le film ; q : la taille de sa tête
  const fin = (i) => (1 - i / (N + 1)) ** 0.45, R = d > 0 ? large / 112 / Math.max(0.2, fin(Math.min(N, d / pas))) : 1, bout = lisse((u - 0.26) / 0.1); // bout : sa queue est sortie du film, elle finit en pointe
  const gros = (i) => { const v = d - i * pas, b = lisse(v / (260 * e)), a = lisse(i * pas / (220 * e)), z = q / g; return fin(i) * (R + (1 - R) * Math.max(b, bout)) * (z + (1 - z) * a); };
  for (let i = 0; i <= N; i++) { lieu(d - i * pas); SX[i] = P[0]; SY[i] = P[1]; }
  const peau = Q.nuit ? nuit('peau', Q.peau, Q.nuit) : Q.peau, T = Q.nuit ? nuit('tete', tete(), Q.nuit) : tete(), B = 37; // B : où finit sa crête et où commence son corps, dans la peau
  const corps = (c, de, a) => { // le morceau entre ces deux distances du bord
    c.lineCap = c.lineJoin = 'round';
    for (const [trait, plus] of [[(Q.nuit ?? '#9ff2ff') + '60', 11], [Q.nuit ?? '#9ff2ff', 5], ['#0a1a48', 1.5]]) { c.strokeStyle = trait; for (let i = N; i > 0; i--) { const v = d - i * pas; if (v + pas < de || v > a) continue; c.lineWidth = 84 * g * gros(i) + plus * k; c.beginPath(); c.moveTo(SX[i], SY[i]); c.lineTo(SX[i - 1], SY[i - 1]); c.stroke(); } }
    if (peau) for (let i = N; i > 0; i--) {
      const v = d - i * pas; if (v + pas < de || v > a) continue;
      const w = Math.hypot(SX[i - 1] - SX[i], SY[i - 1] - SY[i]) + 1.4, p = Math.min(PEAU.l, pas / e * 1.7), x = ((i - 1) * pas / e * 1.7) % (PEAU.l * 2 - p), haut = B * g * lisse((v + 20 * e) / (260 * e)), h = -43 * g;
      c.save(); c.translate(SX[i - 1], SY[i - 1]); c.rotate(Math.atan2(SY[i - 1] - SY[i], SX[i - 1] - SX[i])); c.scale(-1, S * gros(i));
      if (haut > 1) c.drawImage(peau, x, 0, p, B * 2, -0.5, h - haut, w, haut + 0.6); // la crête pousse en sortant : le film n'en montre pas au bord
      c.drawImage(peau, x, B * 2, p, 86 * 2, -0.5, h, w, 86 * g); c.restore();
    }
    if (T && d + 260 * e > de) { c.save(); c.translate(SX[0], SY[0]); c.rotate(Math.atan2(SY[0] - SY[2], SX[0] - SX[2])); c.scale(-q, S * q); c.drawImage(T, -TETE.cou[0] + 40, -TETE.cou[1]); c.restore(); }
  };
  const cote = (v) => x1 + S * v * e;
  if (u < 0.45) { // le raccord : il apparaît en fondu par-dessus le corps du film
    const m = c.getTransform(), z = Math.min(2, Math.hypot(m.a, m.b)) || 1, l = 100 * e, h = 460 * e, W = Math.max(1, Math.ceil(l * z)), H = Math.max(1, Math.ceil(h * z)), x0 = Math.min(cote(-140), cote(-40)), y0 = y1 - h / 2;
    bande ??= document.createElement('canvas'); if (bande.width < W || bande.height < H) { bande.width = Math.max(W, bande.width); bande.height = Math.max(H, bande.height); }
    const b = bande.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, bande.width, bande.height); b.setTransform(z, 0, 0, z, -x0 * z, -y0 * z); corps(b, -200 * e, 20 * e);
    b.globalCompositeOperation = 'destination-in'; const o = b.createLinearGradient(cote(-138), 0, cote(-55), 0); o.addColorStop(0, '#0000'); o.addColorStop(1, '#000'); b.fillStyle = o; b.fillRect(x0 - 5, y0 - 5, bande.width / z + 10, bande.height / z + 10); b.globalCompositeOperation = 'source-over';
    c.globalAlpha = a0 * vient; c.drawImage(bande, 0, 0, W, H, x0, y0, W / z, H / z);
  }
  c.save(); c.beginPath(); c.rect(S > 0 ? cote(-45) : cote(-45) - 3000, y1 - 3000, 3000, 6000); c.clip();
  c.globalAlpha = a0 * vient * (1 - lisse((u - 0.56) / 0.3));
  if (d > 0) halo(c, SX[0], SY[0], 90 * k, '#4fd8ff', 0.3 * lisse(d / (200 * e)));
  corps(c, -60 * e, 1e9); c.restore();
  c.globalAlpha = a0;
  for (const [de, nb] of [[-0.03, 16], [0.55, 26]]) { // il mord, puis il éclate
    const v = (u - de) / 0.42; if (v <= 0 || v >= 1) continue;
    halo(c, x2, y2, 150 * k * (0.5 + v), '#7fe9ff', 0.8 * (1 - v)); c.lineWidth = 7 * k * (1 - v); c.strokeStyle = '#e6fdff'; c.globalAlpha = a0 * (1 - v); c.beginPath(); c.ellipse(x2, y2, 150 * k * v, 110 * k * v, 0, 0, TAU); c.stroke();
    for (let i = 0; i < nb; i++) { const a = hasard(i, 21) * TAU, d = (60 + 150 * hasard(i, 22)) * k * v, X0 = x2 + Math.cos(a) * d, Y0 = Math.min(sol, y2 + Math.sin(a) * d * 0.8 + 190 * v * v * k), e = (5 + 8 * hasard(i, 23)) * k * (1 - v); c.beginPath(); c.arc(X0, Y0, e, 0, TAU); c.fillStyle = i % 3 ? '#8fe9ff' : '#ffffff'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = '#1b62b8'; c.stroke(); }
  }
  c.globalAlpha = a0;
}

// ---- Le Brasier : deux entailles de lave en croix, puis le sol prend feu ----
function sabres(c, u, x2, y2, t, k, sol, S) {
  const a0 = c.globalAlpha;
  for (const [de, ang, sens, coul] of [[-0.1, 0.5, 1, '#ff4a10'], [0.1, -0.55, -1, '#ff9a1e']]) {
    const v = (u - de) / 0.42; if (v <= 0 || v >= 1) continue; const w = 1 - v;
    c.save(); c.translate(x2, y2); c.scale(-S, 1);
    for (let j = 2; j >= 0; j--) croissant(c, 46 * k, 0, (150 + 26 * j) * k * (0.9 + 0.25 * v), ang + sens * (-0.9 + 1.5 * lisse(v * 2.4) - j * 0.24), sens, j ? '#c81e08' : coul, w * (j ? 0.55 : 1.1));
    c.rotate(ang * 1.4); c.globalAlpha = a0 * w; const L = 150 * k * lisse(v * 5), e = 13 * k * w; // l'entaille
    c.beginPath(); c.moveTo(-L, 0); c.quadraticCurveTo(0, -e, L, 0); c.quadraticCurveTo(0, e, -L, 0); c.fillStyle = '#fffbe0'; c.fill(); c.lineWidth = 4 * k; c.strokeStyle = '#ff5a14'; c.stroke(); c.restore();
  }
  const g = lisse((u + 0.05) / 0.2) * (1 - lisse((u - 0.5) / 0.45)); if (g <= 0) return;
  halo(c, x2, y2, 180 * k, '#ff5a1c', 0.55 * g); halo(c, x2, sol, 190 * k, '#ff7a1e', 0.8 * g, 34 * k);
  c.save(); c.translate(x2, sol + 4); flammes(c, t * 1.6, 105 * k, 190 * k * g, '#ff6a1a', 0.95 * g, 11); flammes(c, t * 2 + 3, 60 * k, 130 * k * g, '#ffd45a', 0.8 * g, 6); c.restore();
  c.fillStyle = '#ffd27a'; for (let i = 0; i < 18; i++) { const v = borne((u + 0.05) / 0.8), a = -hasard(i, 41) * Math.PI, d = (80 + 210 * hasard(i, 42)) * k * (1 - (1 - v) ** 2), r = (2 + 4 * hasard(i, 43)) * k * (1 - v); c.beginPath(); c.arc(x2 + Math.cos(a) * d, y2 + Math.sin(a) * d * 0.9 + 60 * v * v * k, r, 0, TAU); c.fill(); }
  c.globalAlpha = a0;
}

// ---- La Faucheuse : un croissant immense, noir et violet, et des âmes qui lui reviennent ----
function faux(c, u, x1, y1, x2, y2, t, k, S) {
  const v = (u + 0.14) / 0.5, a0 = c.globalAlpha;
  if (v > 0 && v < 1) {
    const w = 1 - v * v, a = -1.5 + 2.1 * lisse(v * 2.2);
    c.save(); c.translate(x2 - S * 26 * k, y2 + 10 * k); c.scale(-S, 1);
    for (let j = 3; j >= 0; j--) croissant(c, 0, 0, 205 * k, a - j * 0.2, 1, j ? '#6a22d8' : '#b46aff', w * (j ? 0.45 : 1.2), true);
    c.restore(); halo(c, x2, y2, 160 * k, '#8a3cff', 0.8 * w);
    if (v > 0.2) { c.save(); c.translate(x2, y2); c.rotate(S * 0.35); const f = 1 - (v - 0.2) / 0.8, L = 190 * k * lisse((v - 0.2) * 6), e = 10 * k * f; c.globalAlpha = a0 * f; c.beginPath(); c.moveTo(-L, 0); c.quadraticCurveTo(0, -e, L, 0); c.quadraticCurveTo(0, e, -L, 0); c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 5 * k; c.strokeStyle = '#5a16c0'; c.stroke(); c.restore(); }
  }
  for (let i = 0; i < 5; i++) { // les âmes
    const q = (u - 0.08 - i * 0.05) / 0.62; if (q <= 0 || q >= 1) continue;
    for (let j = 6; j >= 0; j--) { const p = q - j * 0.03; if (p < 0) continue; const e = lisse(p), X = x2 + (x1 - x2) * e + Math.sin(p * 7 + i * 1.3) * 30 * k, Y = y2 + (y1 - y2) * e - Math.sin(p * Math.PI) * (60 + 34 * i) * k; halo(c, X, Y, (19 - 2 * j) * k, j ? '#9a4dff' : '#f0dcff', (1 - q * q) * (1 - j / 8), (19 - 2 * j) * k); }
  }
  c.globalAlpha = a0;
}

// ---- L'Aurore : un soleil s'ouvre au-dessus de l'ennemi, et son rayon tombe ----
function lumiere(c, u, x1, y1, x2, y2, t, k, sol) {
  const a0 = c.globalAlpha, o = lisse((u + 0.7) / 0.5) * (1 - lisse((u - 0.55) / 0.35)), hy = sol - 430 * k;
  if (u > -0.8 && u < 0.4) halo(c, x1, y1, 95 * k, '#fff0a0', 0.9 * lisse((u + 0.8) * 2.5) * (1 - lisse(u / 0.4)));
  if (o <= 0) return;
  const soleil = peint('soleil', 256, 256, (g) => { g.translate(128, 128); g.strokeStyle = '#ffe58a'; g.lineWidth = 5; for (const r of [62, 78]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); } for (let i = 0; i < 16; i++) { g.rotate(TAU / 16); g.beginPath(); g.moveTo(-9, -84); g.lineTo(0, i % 2 ? -108 : -125); g.lineTo(9, -84); g.closePath(); g.fillStyle = i % 2 ? '#ffc83e' : '#fff3b8'; g.fill(); g.beginPath(); g.moveTo(0, -20); g.lineTo(6, -56); g.lineTo(-6, -56); g.closePath(); g.fill(); } });
  c.globalCompositeOperation = 'lighter';
  halo(c, x2, hy, 190 * k * o, '#ffd95e', 0.8 * o, 70 * k * o);
  c.save(); c.translate(x2, hy); c.scale(1, 0.36); c.rotate(t * 1.4); c.globalAlpha = a0 * o; const R = 150 * k * o; c.drawImage(soleil, -R, -R, 2 * R, 2 * R); c.restore();
  const f = u < -0.1 ? 0 : lisse((u + 0.1) / 0.09) * (1 - lisse((u - 0.3) / 0.4)), vise = lisse((u + 0.5) / 0.2) * (1 - f);
  const P = peint('pilier', 128, 256, (g) => { const d = g.createLinearGradient(0, 0, 128, 0); for (const [p, q] of [[0, '#ffd95e00'], [0.28, '#ffd95e60'], [0.4, '#ffe9a0dd'], [0.5, '#ffffff'], [0.6, '#ffe9a0dd'], [0.72, '#ffd95e60'], [1, '#ffd95e00']]) d.addColorStop(p, q); g.fillStyle = d; g.fillRect(0, 0, 128, 256); });
  const tombe = (x, l, a) => { c.globalAlpha = a0 * Math.min(1, a); c.drawImage(P, x - l, hy, 2 * l, sol + 6 - hy); };
  if (vise > 0) tombe(x2, 9 * k, 0.7 * vise);
  if (f > 0) {
    tombe(x2, 105 * k * (0.5 + 0.5 * f), 0.5 * f); tombe(x2, 34 * k, 0.75 * f); for (const s of [-1, 1]) tombe(x2 + s * (88 + 12 * Math.sin(t * 5)) * k, 22 * k, f * 0.7);
    for (let i = 0; i < 3; i++) { const v = borne((u + 0.04 - i * 0.1) / 0.5); if (v > 0 && v < 1) { c.globalAlpha = a0 * (1 - v); c.lineWidth = 8 * k * (1 - v); c.strokeStyle = '#fff3b8'; c.beginPath(); c.ellipse(x2, sol, 230 * k * v, 46 * k * v, 0, 0, TAU); c.stroke(); } }
    halo(c, x2, sol, 220 * k, '#ffe27a', f, 50 * k);
    c.fillStyle = '#fffbe2'; for (let i = 0; i < 14; i++) { const v = (hasard(i, 51) + t * 0.9) % 1, X = x2 + (hasard(i, 52) - 0.5) * 190 * k, Y = sol - v * 380 * k, r = (3 + 4 * hasard(i, 53)) * k; c.globalAlpha = a0 * f * (1 - v); c.beginPath(); c.moveTo(X, Y - r * 2); c.lineTo(X + r, Y); c.lineTo(X, Y + r * 2); c.lineTo(X - r, Y); c.fill(); }
  }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = a0;
}

export function coupDieu(c, type, u, x1, y1, x2, y2, t, k, sol) {
  const S = x2 > x1 ? 1 : -1;
  c.save();
  if (type === 'ronces') ronces(c, u, x1, y1, x2, y2, t, k, sol);
  else if (type === 'serpent') serpent(c, u, x1, y1, x2, y2, t, k, sol);
  else if (type === 'sabres') sabres(c, u, x2, y2, t, k, sol, S);
  else if (type === 'faux') faux(c, u, x1, y1, x2, y2, t, k, S);
  else lumiere(c, u, x1, y1, x2, y2, t, k, sol);
  c.restore();
}
