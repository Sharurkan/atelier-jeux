// Une porte par monde : tunnel du métro, arche de racines, couronne de glace, porte du château, gueule de lave, déchirure.
// Le cadre est dessiné une fois, puis seulement posé ; ce qui bouge (flammes, neige, braises, éclats) est refait à chaque image.
import { halo, ligne, dur, flammes, TAU } from './trait.js';
import { melange } from './decor.js';
import { vue } from './outils.js';

const RX = 104; const RY = 196; // demi-largeur et demi-hauteur de l'ouverture
const PL = 460; const PH = 580; // la toile du cadre, centrée sur l'ouverture
const ENCRE = '#0a0618';
const alea = (n) => { const x = Math.sin(n * 91.7 + 3.1) * 43758.5453; return x - Math.floor(x); };
const bosses = { col: [12, 0.1, 9], braise: [16, 0.09, 4], foret: [18, 0.05, 2], faille: [14, 0.05, 6], rouge: [36, 0.035, 11] };
/** L'étroitesse du tour à l'angle a : amande pour la faille, déchirure pointue pour le portail rouge. */
const serre = (nom, a) => (nom === 'faille' ? 0.5 + 0.32 * Math.abs(Math.cos(a)) : nom === 'rouge' ? 0.12 + 0.86 * Math.abs(Math.cos(a)) ** 0.75 : 1);


/** Le tour de l'ouverture, agrandi de k pixels. */
function trace(c, nom, k = 0) {
  const w = RX + k; const h = RY + k;
  c.beginPath();
  if (nom === 'metro') { c.moveTo(-w, RY); c.lineTo(-w, -92); c.bezierCurveTo(-w, -92 - w * 1.33, w, -92 - w * 1.33, w, -92); c.lineTo(w, RY); } else if (nom === 'chateau') { c.moveTo(-w, RY); c.lineTo(-w, -50); c.quadraticCurveTo(-w * 0.94, -140 - k * 0.6, 0, -h - k * 0.25); c.quadraticCurveTo(w * 0.94, -140 - k * 0.6, w, -50); c.lineTo(w, RY); } else {
    const [n, f, g] = bosses[nom] ?? bosses.foret;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU - TAU / 4;
      const r = 1 + f * (alea(i + g) - 0.5) * 2;
      const e = serre(nom, a);
      c.lineTo(Math.cos(a) * w * r * e, Math.sin(a) * h * r);
    }
  }
  c.closePath();
}
/** Un point sur le tour, vu du centre. */
const bord = (a, k, e = 1) => [Math.cos(a) * (RX + k) * e, Math.sin(a) * (RY + k)];

const CADRES = {
  metro(g, l) {
    trace(g, 'metro', 50); g.fillStyle = ENCRE; g.fill();
    const d = g.createLinearGradient(-150, -240, 150, 190); d.addColorStop(0, '#5f7bb0'); d.addColorStop(0.5, '#33477a'); d.addColorStop(1, '#1b2748');
    trace(g, 'metro', 44); g.fillStyle = d; g.fill();
    trace(g, 'metro', 12); g.fillStyle = '#121a35'; g.fill();
    for (let i = 0; i <= 10; i++) { // les anneaux de fonte, boulonnés
      const a = -Math.PI + (i / 10) * Math.PI; const s = [Math.cos(a), Math.sin(a)];
      ligne(g, ENCRE, 4, s[0] * 116, -92 + s[1] * 116, s[0] * 150, -92 + s[1] * 146);
      if (i < 10) { const q = a + 0.157; g.beginPath(); g.arc(Math.cos(q) * 132, -92 + Math.sin(q) * 128, 5, 0, TAU); g.fillStyle = '#a9c4f0'; g.fill(); g.lineWidth = 2; g.strokeStyle = ENCRE; g.stroke(); }
    }
    for (const s of [-1, 1]) {
      for (let y = -60; y < 60; y += 40) { ligne(g, ENCRE, 4, s * 116, y, s * 148, y); g.beginPath(); g.arc(s * 132, y + 20, 5, 0, TAU); g.fillStyle = '#a9c4f0'; g.fill(); g.lineWidth = 2; g.strokeStyle = ENCRE; g.stroke(); }
      g.save(); g.beginPath(); g.rect(s > 0 ? 115 : -148, 64, 33, 122); g.clip(); g.fillStyle = '#e8b53a'; g.fillRect(-150, 64, 300, 122); // bandes de danger
      for (let y = 40; y < 220; y += 34) { dur(g, [s * 112, y + 26, s * 152, y - 6, s * 152, y + 11, s * 112, y + 43]); g.fillStyle = '#17131f'; g.fill(); }
      g.restore();
      dur(g, [s * 108, 184, s * 160, 184, s * 166, 208, s * 104, 208]); g.fillStyle = '#26345c'; g.fill(); g.lineWidth = 4; g.strokeStyle = ENCRE; g.stroke();
    }
    dur(g, [-62, -252, 62, -252, 56, -214, -56, -214]); g.fillStyle = '#0f1630'; g.fill(); g.lineWidth = 4; g.strokeStyle = l; g.stroke(); // le panneau de la ligne
    dur(g, [-24, -233, -4, -245, -4, -238, 24, -238, 24, -228, -4, -228, -4, -221]); g.fillStyle = '#ffffff'; g.fill();
  },
  foret(g, l) {
    for (const [ep, coul] of [[34, ENCRE], [25, '#3a1c44'], [9, '#7b4585']]) for (let b = 0; b < 3; b++) { // trois racines tressées
      g.beginPath();
      for (let i = 0; i <= 72; i++) { const a = (i / 72) * TAU + 1.57; const r = 15 + 15 * Math.sin(a * 5 + b * 2.1) - (ep === 9 ? 5 : 0); const [x, y] = bord(a, r); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
      g.lineJoin = 'round'; g.lineWidth = ep * (0.8 + 0.12 * b); g.strokeStyle = coul; g.stroke();
    }
    for (let i = 0; i < 26; i++) { // épines
      const a = (i / 26) * TAU + 0.1; const [x, y] = bord(a, 32); const z = 16 + 22 * alea(i);
      const [u, v] = bord(a + 0.05, 32 + z); const [p, q] = bord(a + 0.1, 30);
      dur(g, [x, y, u, v, p, q]); g.fillStyle = i % 3 ? '#4a2356' : '#7b4585'; g.fill(); g.lineWidth = 2.6; g.strokeStyle = ENCRE; g.stroke();
    }
    for (let i = 0; i < 20; i++) { // feuilles pourpres, en touffes en haut
      const a = -1.57 + (alea(i + 5) - 0.5) * 2.6; const [x, y] = bord(a, 26 + 26 * alea(i + 60)); const z = 14 + 12 * alea(i + 30); const t = alea(i + 90) * 6;
      g.save(); g.translate(x, y); g.rotate(t); dur(g, [-z, 0, 0, -z * 0.5, z, 0, 0, z * 0.5]); g.fillStyle = ['#b04fc0', '#8a3aa0', '#d77be0'][i % 3]; g.fill(); g.lineWidth = 2.4; g.strokeStyle = ENCRE; g.stroke(); ligne(g, '#ffffff50', 1.4, -z * 0.7, 0, z * 0.7, 0); g.restore();
    }
    for (const [ox, oy, s] of [[-92, -142, 1], [96, 92, -1]]) for (let k = 1; k < 6; k++) { // des toiles dans les coins
      g.beginPath(); for (let j = 0; j <= 4; j++) { const a = (s > 0 ? 0 : Math.PI) + j * 0.39; const x = ox + Math.cos(a) * k * 15; const y = oy + Math.sin(a) * k * 15; if (j) g.lineTo(x, y); else g.moveTo(x, y); } g.lineWidth = 1.4; g.strokeStyle = '#f0e4ffb0'; g.stroke();
      if (k < 6) { const a = (s > 0 ? 0 : Math.PI) + (k - 1) * 0.39; ligne(g, '#f0e4ffb0', 1.4, ox, oy, ox + Math.cos(a) * 78, oy + Math.sin(a) * 78); }
    }
    for (const [x, y, z] of [[-116, 196, 1], [-90, 208, 0.7], [118, 200, 0.9]]) { halo(g, x, y - 20 * z, 40 * z, l, 0.8); g.fillStyle = '#e9d6f5'; g.fillRect(x - 4 * z, y - 18 * z, 8 * z, 24 * z); g.beginPath(); g.ellipse(x, y - 18 * z, 20 * z, 14 * z, 0, Math.PI, TAU); g.closePath(); g.fillStyle = l; g.fill(); g.lineWidth = 2.6; g.strokeStyle = ENCRE; g.stroke(); }
  },
  col(g) {
    for (const rang of [0, 1]) for (let i = 0; i < 30; i++) { // des éclats de glace tournés vers le dehors
      const a = ((i + rang * 0.5) / 30) * TAU; const z = (rang ? 34 : 62) + (rang ? 26 : 46) * alea(i + rang * 40); const o = 0.075 + 0.03 * alea(i + 9);
      const [x, y] = bord(a - o, -4); const [p, q] = bord(a + o, -4); const [u, v] = bord(a + (alea(i + 3) - 0.5) * 0.12, z); const [m, n] = bord(a, 4);
      dur(g, [x, y, u, v, p, q]); g.fillStyle = '#4f8fc8'; g.fill();
      dur(g, [x, y, u, v, m, n]); g.fillStyle = rang ? '#e9fbff' : '#a5dcf7'; g.fill();
      dur(g, [x, y, u, v, p, q]); g.lineWidth = 3; g.strokeStyle = '#17305c'; g.stroke();
      ligne(g, '#ffffff', 1.6, m, n, m + (u - m) * 0.8, n + (v - n) * 0.8);
    }
    for (const [x, y, r] of [[-96, 214, 46], [-34, 224, 40], [30, 222, 42], [94, 214, 48]]) { g.beginPath(); g.ellipse(x, y, r * 1.25, r * 0.5, 0, 0, TAU); g.fillStyle = '#c9e8fa'; g.fill(); g.beginPath(); g.ellipse(x - 4, y - 6, r * 1.1, r * 0.4, 0, 0, TAU); g.fillStyle = '#ffffff'; g.fill(); }
  },
  chateau(g, l) {
    trace(g, 'chateau', 52); g.fillStyle = ENCRE; g.fill();
    const d = g.createLinearGradient(-150, -250, 150, 190); d.addColorStop(0, '#8d74bd'); d.addColorStop(0.55, '#5b4688'); d.addColorStop(1, '#33264f');
    trace(g, 'chateau', 46); g.fillStyle = d; g.fill();
    g.save(); trace(g, 'chateau', 46); g.clip();
    for (const s of [-1, 1]) {
      for (let y = -30; y < 196; y += 38) { ligne(g, ENCRE, 4, s * 100, y, s * 152, y + 3); ligne(g, '#ffffff38', 2, s * 108, y + 5, s * 146, y + 8); }
      for (let i = 1; i < 6; i++) { const k = i / 6; ligne(g, ENCRE, 4, s * (100 - 92 * k * k), -34 - 160 * k, s * (156 - 104 * k * k), -52 - 192 * k); } // les claveaux
    }
    g.restore();
    trace(g, 'chateau', 10); g.fillStyle = '#1d1433'; g.fill();
    dur(g, [-30, -196, -38, -262, 0, -284, 38, -262, 30, -196, 0, -208]); g.fillStyle = '#a58bd4'; g.fill(); g.lineWidth = 5; g.strokeStyle = ENCRE; g.stroke(); // la clé, avec sa couronne
    dur(g, [-19, -226, -19, -252, -9, -239, 0, -258, 9, -239, 19, -252, 19, -226]); g.fillStyle = '#ffd36b'; g.fill(); g.lineWidth = 2.6; g.stroke();
    for (const s of [-1, 1]) {
      dur(g, [s * 100, 182, s * 164, 182, s * 170, 210, s * 96, 210]); g.fillStyle = '#6a539c'; g.fill(); g.lineWidth = 4; g.strokeStyle = ENCRE; g.stroke();
      dur(g, [s * 126, -8, s * 138, -8, s * 135, 34, s * 129, 34]); g.fillStyle = '#5b3a24'; g.fill(); g.lineWidth = 3; g.stroke(); // les torches
      dur(g, [s * 120, -14, s * 144, -14, s * 140, 2, s * 124, 2]); g.fillStyle = '#c98f3d'; g.fill(); g.stroke();
    }
    halo(g, 0, -240, 60, l, 0.4);
  },
  braise(g, l) {
    trace(g, 'braise', 30); g.fillStyle = l; g.fill(); // la lave, entre les roches
    trace(g, 'braise', 20); g.fillStyle = '#fff0b0'; g.fill();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU + 0.06; const o = 0.118; const e = 44 + 40 * alea(i + 2);
      const P = [bord(a - o, 5), bord(a - o * 0.8, e * 0.8), bord(a - 0.02, e), bord(a + o * 0.8, e * 0.72), bord(a + o, 7), bord(a, 0)].flat();
      dur(g, P); g.fillStyle = '#3a1520'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#14060c'; g.stroke();
      dur(g, [P[0], P[1], P[2], P[3], P[4], P[5], P[10], P[11]]); g.fillStyle = '#6d2a30'; g.fill();
      if (i % 2) { const [x, y] = bord(a, 10); const [u, v] = bord(a + 0.03, 26); const [m, n] = bord(a - 0.03, 40); ligne(g, '#ff7a2a', 4, x, y, u, v, m, n); ligne(g, '#ffe08a', 1.6, x, y, u, v, m, n); }
    }
    for (const s of [-1, 1]) { dur(g, [s * 62, -206, s * 116, -262, s * 128, -196, s * 104, -164]); g.fillStyle = '#4a1a26'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#14060c'; g.stroke(); ligne(g, '#ff7a2a', 3, s * 112, -246, s * 104, -190); } // deux cornes de roche
  },
  faille(g, l) {
    for (const [k, coul] of [[34, `${l}38`], [20, `${l}70`]]) { trace(g, 'faille', k); g.fillStyle = coul; g.fill(); }
    for (let i = 0; i < 9; i++) { // la réalité se fend autour
      const a = (i / 9) * TAU + 0.4; const e = 0.5 + 0.32 * Math.abs(Math.cos(a)); const L = [];
      for (let j = 0; j < 4; j++) L.push(...bord(a + (alea(i * 4 + j) - 0.5) * 0.2, 6 + j * 24, e));
      ligne(g, ENCRE, 6, ...L); ligne(g, '#ffffff', 2, ...L);
    }
  },
  rouge(g, l) { // la rencontre : une plaie dans l'air, cerclée d'éclats noirs
    for (const [k, coul] of [[46, `${l}30`], [26, `${l}66`]]) { trace(g, 'rouge', k); g.fillStyle = coul; g.fill(); }
    for (const rang of [0, 1]) for (let i = 0; i < 15; i++) { // de grands éclats, tous entraînés dans le même sens
      const a = ((i + rang * 0.5) / 15) * TAU + 0.12; const z = (rang ? 22 : 40) + (rang ? 16 : 34) * alea(i + rang * 40 + 7); const o = 0.17 + 0.05 * alea(i + 9); const f = 0.2 + 0.1 * alea(i + 3);
      const [x, y] = bord(a - o, -6, serre('rouge', a - o)); const [p, q] = bord(a + o, -6, serre('rouge', a + o)); const [u, v] = bord(a + f, z, serre('rouge', a + f)); const [m, n] = bord(a + 0.02, 3, serre('rouge', a + 0.02));
      dur(g, [x, y, u, v, p, q]); g.fillStyle = '#22091c'; g.fill();
      dur(g, [x, y, u, v, m, n]); g.fillStyle = rang ? '#a3284a' : '#64183c'; g.fill();
      dur(g, [x, y, u, v, p, q]); g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = ENCRE; g.stroke();
      ligne(g, rang ? '#ffb0ba' : '#ff4f6a', 2.2, x + (u - x) * 0.12, y + (v - y) * 0.12, x + (u - x) * 0.82, y + (v - y) * 0.82);
    }
    for (let i = 0; i < 7; i++) { // l'air se fend autour
      const a = (i / 7) * TAU + 0.5; const e = serre('rouge', a); const L = [];
      for (let j = 0; j < 4; j++) L.push(...bord(a + (alea(i * 4 + j) - 0.5) * 0.16, 26 + j * 15, e));
      ligne(g, ENCRE, 6, ...L); ligne(g, '#ff6a7e', 2.2, ...L);
    }
  },
};
const cadreDe = (nom, l) => vue(`porte${nom}`, PL, PH, (g) => {
  g.translate(PL / 2, PH / 2);
  CADRES[nom](g, l);
  g.globalCompositeOperation = 'destination-out';
  trace(g, nom); g.fillStyle = '#000000'; g.fill();
});
/** À faire à l'avance : la toile coûte une fois, pas pendant la traversée. */
export const preparePorte = (m) => { if (CADRES[m.fond]) cadreDe(m.fond, m.lueur); };

const VIVANT = {
  metro(c, t) { const a = Math.sin(t * 9) > 0; for (const s of [-1, 1]) { const on = a === s > 0; halo(c, s * 88, -224, on ? 46 : 12, '#ff3d4e', on ? 1 : 0.4); c.beginPath(); c.arc(s * 88, -224, 9, 0, TAU); c.fillStyle = on ? '#ffd0d4' : '#8a1c2c'; c.fill(); c.lineWidth = 3; c.strokeStyle = ENCRE; c.stroke(); } }, // les feux alternent
  foret(c, t, l) { for (let i = 0; i < 9; i++) { const k = (t * 0.5 + i * 0.137) % 1; halo(c, Math.sin(i * 2.4 + t) * 120, 170 - k * 360, 9 + 5 * Math.sin(k * 9), l, Math.sin(k * Math.PI)); } }, // des spores
  col(c, t) { c.fillStyle = '#ffffff'; for (let i = 0; i < 16; i++) { const k = (t * 0.7 + i * 0.0627 * 7) % 1; const a = i * 2.4 - t * 1.4; const r = 1.55 - 0.5 * k; c.globalAlpha = Math.sin(k * Math.PI); c.beginPath(); c.arc(Math.cos(a) * RX * r, Math.sin(a) * RY * r, 2 + (i % 3), 0, TAU); c.fill(); } c.globalAlpha = 1; },
  chateau(c, t) { for (const s of [-1, 1]) { halo(c, s * 132, -26, 60 + 6 * Math.sin(t * 13 + s), '#ffa53d', 0.8); c.save(); c.translate(s * 132, -12); c.scale(0.5, 0.5); flammes(c, t + s, 12, 60, '#ffa53d', 0.9, 4); c.restore(); } },
  braise(c, t) { for (let i = 0; i < 12; i++) { const k = (t * 0.9 + i * 0.29) % 1; const x = Math.sin(i * 2.4) * 130 + Math.sin(t * 3 + i) * 12; c.globalAlpha = 1 - k; c.fillStyle = i % 2 ? '#ffb04a' : '#fff0b0'; c.fillRect(x, 190 - k * 420, 4 + (i % 3), 4 + (i % 3)); } c.globalAlpha = 1; },
  faille(c, t, l) { for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + t * 0.5; const e = 0.72 + 0.32 * Math.abs(Math.cos(a)); const [x, y] = bord(a, 34 + 12 * Math.sin(t * 3 + i * 1.7), e); const z = 13 + 13 * alea(i); c.save(); c.translate(x, y); c.rotate(a + i + t); dur(c, [-z * 0.5, z * 0.3, 0, -z, z * 0.5, z * 0.2, 0, z * 0.8]); c.fillStyle = i % 2 ? '#7a45e0' : '#2f1a70'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = i % 3 ? l : '#ffffff'; c.stroke(); c.restore(); } },
};
/** q : ouverture 0..1. m : le monde de cette porte. lueur : celle du monde vu à travers. */
export function porte(c, x, y, q, m, lueur, t, dedans) {
  if (q <= 0.02) return;
  const nom = CADRES[m.fond] ? m.fond : 'faille';
  const sx = q; const sy = 0.35 + 0.65 * q;
  halo(c, x, y, 330 * q, lueur, 0.9);
  c.save();
  c.translate(x, y); c.scale(sx, sy); trace(c, nom, 1);
  c.scale(1 / sx, 1 / sy); c.translate(-x, -y);
  c.clip();
  dedans(c);
  c.restore();
  c.save();
  c.translate(x, y); c.scale(sx, sy);
  const v = 1 + 0.35 * Math.sin(t * 14); // le bord de la magie, à l'intérieur du cadre
  trace(c, nom); c.lineJoin = 'round'; c.lineWidth = 15 + 3 * v; c.strokeStyle = lueur; c.stroke();
  trace(c, nom, -3); c.lineWidth = 4 + 1.5 * v; c.strokeStyle = '#ffffff'; c.stroke();
  c.drawImage(cadreDe(nom, m.lueur), -PL / 2, -PH / 2, PL, PH);
  VIVANT[nom]?.(c, t, m.lueur);
  c.restore();
}

const YEUX = [[-6, -58, 1.35, 0.6], [24, -4, 1, 2.2], [-22, 46, 0.85, 3.6]]; // ce qui attend derrière : x, y, taille, décalage
/** Le portail rouge des rencontres : un tourbillon de sang, des crocs sur le bord, et des yeux qui guettent. (x, y) : son centre. */
export function porteRouge(c, x, y, k, t) {
  c.save();
  c.translate(x, y); c.scale(k, k); c.translate(-x, -y);
  porte(c, x, y, 1, { fond: 'rouge', lueur: '#ff1f42' }, '#ff2a4a', t, (d) => {
    d.translate(x, y);
    d.fillStyle = '#5e0a22'; d.fillRect(-RX - 20, -RY - 20, RX * 2 + 40, RY * 2 + 40);
    d.save();
    d.scale(0.6, 1);
    d.lineCap = 'round';
    for (const [n, coul, ep, vit] of [[5, '#a3112f', 40, 0.45], [5, '#e8304c', 15, 0.62], [4, '#ff8a7a', 5, 0.8]]) for (let j = 0; j < n; j++) { // les bras du tourbillon s'enroulent vers le fond
      const a = t * vit + (j / n) * TAU + ep;
      d.beginPath();
      for (let k = 0; k <= 14; k++) { const q = k / 14; const rr = 215 * (1 - q) ** 1.25 + 46; const w = a + q * 3.1; d.lineTo(Math.cos(w) * rr, Math.sin(w) * rr); }
      d.lineWidth = ep; d.strokeStyle = coul; d.stroke();
    }
    const fond = d.createRadialGradient(0, 0, 40, 0, 0, 150); fond.addColorStop(0, '#0d020b'); fond.addColorStop(0.55, '#1c0412e6'); fond.addColorStop(1, '#1c041200');
    d.fillStyle = fond; d.fillRect(-220, -220, 440, 440);
    d.restore();
    for (const [u, v, z, o] of YEUX) {
      const ouvert = Math.min(1, Math.max(0, Math.sin(t * 0.9 + o) * 3 + 1.6)) * (Math.sin(t * 2.3 + o * 5) > 0.97 ? 0.1 : 1); // ils apparaissent, clignent, s'effacent
      if (ouvert < 0.05) continue;
      halo(d, u, v, 34 * z, '#ff5a3a', 0.6 * ouvert);
      for (const s of [-1, 1]) { const X = u + s * 11 * z; dur(d, [X - s * 7 * z, v + 3 * z * ouvert, X + s * 8 * z, v - 7 * z * ouvert, X + s * 5 * z, v + 4 * z * ouvert]); d.fillStyle = '#ffe08a'; d.fill(); }
    }
  });
  c.translate(x, y);
  for (let i = 0; i < 14; i++) { // les crocs, tournés vers le dedans
    const a = ((i + 0.5) / 14) * TAU; const z = 20 + 16 * alea(i + 21);
    const [m, n] = bord(a - 0.09, 5, serre('rouge', a - 0.09)); const [u, v] = bord(a + 0.06, -z, serre('rouge', a + 0.06)); const [p, q] = bord(a + 0.09, 5, serre('rouge', a + 0.09));
    dur(c, [m, n, u, v, p, q]); c.fillStyle = '#2a0c1e'; c.fill(); c.lineWidth = 3; c.strokeStyle = ENCRE; c.stroke();
    ligne(c, '#ff6a7e', 1.8, m, n, u, v);
  }
  for (let i = 0; i < 12; i++) { const f = (t * 0.6 + i * 0.29) % 1; const a = i * 2.4 + t * 0.6; const r = 1.6 - 0.85 * f; c.globalAlpha = Math.sin(f * Math.PI); c.fillStyle = i % 2 ? '#ff5a5e' : '#ffd0a0'; const z = 3 + (i % 3); c.fillRect(Math.cos(a) * RX * r, Math.sin(a) * RY * r, z, z); } // les braises sont aspirées
  c.globalAlpha = 1;
  c.restore();
}
