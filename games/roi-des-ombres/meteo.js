// La météo des mondes à l'écran. Les effets sur le combat sont dans logique.js, les textes dans donnees.js (METEOS).
import { createRng } from '@kit/index.js';
import { HAUT, SOL } from './decor.js';
import { halo, ligne, TAU } from './trait.js';

const W = 540;
const toile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const faits = {};
const une = (k, f) => (faits[k] ??= f());
const LUNE = [384, 132]; // un peu plus bas que la lune : l'étiquette est au-dessus

// Nuages ou brume : une bande qui se répète sur 540 px.
const bande = (nom, h, coul, n, ry, a) => une(nom, () => {
  const [c, g] = toile(W, h);
  const r = createRng(nom.length * 31);
  for (let i = 0; i < n; i++) {
    const x = r.range(0, W); const y = r.range(h * 0.3, h * 0.7); const l = r.range(60, 150);
    for (const o of [-W, 0, W]) { g.save(); g.translate(x + o, y); g.scale(1, ry); halo(g, 0, 0, l, coul, a); g.restore(); }
  }
  return c;
});
function defile(c, img, x, y, h) { const o = ((x % W) + W) % W; c.drawImage(img, o - W, y, W + 0.5, h); c.drawImage(img, o, y, W + 0.5, h); }
function voile(c, coul, a) { c.globalAlpha = a; c.fillStyle = coul; c.fillRect(-20, -20, W + 40, HAUT + 40); c.globalAlpha = 1; }

const couronne = () => une('couronne', () => {
  const [c, g] = toile(400, 400);
  g.translate(200, 200);
  halo(g, 0, 0, 190, '#ff8a3a', 0.8);
  halo(g, 0, 0, 110, '#ffe2a0', 1);
  const r = createRng(5);
  for (let i = 0; i < 46; i++) { // rayons inégaux
    const a = (i / 46) * TAU; const l = r.range(82, 165);
    g.globalAlpha = r.range(0.15, 0.5); g.fillStyle = '#ffd89a';
    g.beginPath(); g.moveTo(Math.cos(a - 0.05) * 57, Math.sin(a - 0.05) * 57); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); g.lineTo(Math.cos(a + 0.05) * 57, Math.sin(a + 0.05) * 57); g.fill();
  }
  return c;
});
// Un voile d'aurore dessiné une fois, colonne par colonne ; il se répète sur 540 px et dérive ensuite.
const rideau = (n) => une(`rideau${n}`, () => {
  const [c, g] = toile(W, 330);
  const [b, z] = toile(1, 256);
  const d = z.createLinearGradient(0, 0, 0, 256);
  const v = n === 1;
  d.addColorStop(0, '#8a6cff00'); d.addColorStop(0.35, v ? '#c08cff60' : '#8a6cff70'); d.addColorStop(0.74, v ? '#5fd0ffb0' : '#4dffc4c0'); d.addColorStop(0.92, v ? '#c8f0ffd0' : '#c0ffeae0'); d.addColorStop(1, '#4dffc400');
  z.fillStyle = d; z.fillRect(0, 0, 1, 256);
  for (let x = 0; x < W; x++) {
    const u = (x / W) * TAU;
    const bas = 262 + 34 * Math.sin(u * 2 + n) + 16 * Math.sin(u * 3 + n * 2) + 6 * Math.sin(u * 7);
    const h = 170 + 40 * Math.sin(u * 3 + n * 1.7) + 26 * Math.sin(u * 11 + n);
    g.globalAlpha = Math.max(0.1, 0.62 + 0.24 * Math.sin(u * 5 + n * 2) + 0.14 * Math.sin(u * 23 + n));
    g.drawImage(b, x, bas - h, 1, h);
  }
  return c;
});

/** Entre le décor et les combattants. x : défilement du décor. */
export function meteoFond(c, k, t, x) {
  if (k === 'orage') {
    voile(c, '#050a1c', 0.38);
    const e = Math.sin(t * 1.3) * Math.sin(t * 0.71 + 2); // éclairs lointains
    if (e > 0.86 && Math.sin(t * 47) > -0.3) halo(c, 150 + 220 * (Math.floor(t * 0.4) % 2), 70, 260, '#a9dcff', 0.7, 130);
    defile(c, bande('nuages', 190, '#0b1026', 30, 0.45, 0.9), -x * 0.1 + t * 12, -56, 190);
    defile(c, bande('nuages2', 130, '#2a3560', 20, 0.35, 0.5), -x * 0.16 - t * 20, -34, 130);
  } else if (k === 'eclipse') {
    voile(c, '#1a0512', 0.4);
    c.save();
    c.translate(LUNE[0], LUNE[1]);
    c.rotate(t * 0.03);
    const s = 1 + 0.03 * Math.sin(t * 1.7);
    c.scale(s, s);
    c.drawImage(couronne(), -200, -200);
    c.restore();
    c.beginPath(); c.arc(LUNE[0], LUNE[1], 60, 0, TAU); c.fillStyle = '#07030c'; c.fill();
    c.lineWidth = 2.5; c.strokeStyle = '#ffe9c0'; c.stroke();
    halo(c, LUNE[0] - 43, LUNE[1] - 43, 24, '#ffffff', 0.9);
  } else if (k === 'aurore') {
    voile(c, '#04101c', 0.25);
    c.globalCompositeOperation = 'lighter';
    for (let n = 0; n < 3; n++) {
      c.globalAlpha = 0.5 + 0.2 * Math.sin(t * (0.5 + n * 0.17) + n * 2);
      defile(c, rideau(n), t * (n === 1 ? -9 : 6 + n * 3) + n * 190, -44 + n * 22, 330);
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  } else if (k === 'cendres') {
    voile(c, '#2a0a06', 0.3);
    halo(c, W / 2, SOL - 40, 420, '#ff5a20', 0.3 + 0.05 * Math.sin(t * 1.4), 150);
  } else if (k === 'brouillard') {
    voile(c, '#aebbd6', 0.2);
    defile(c, bande('brume', 220, '#c9d4ea', 34, 0.4, 0.24), -x * 0.4 + t * 9, SOL - 230, 220);
  }
}

/** Devant les combattants. */
export function meteoDevant(c, k, t, x) {
  if (k === 'orage') {
    c.beginPath();
    for (let i = 0; i < 70; i++) {
      const v = 1.5 + (i % 5) * 0.22;
      const p = (t * v + i * 0.377) % 1;
      const px = (((i * 73.7 - x * 0.6 - p * 90) % (W + 60)) + W + 60) % (W + 60) - 20;
      const y = -30 + p * (HAUT + 40);
      const l = 20 + (i % 3) * 9;
      c.moveTo(px, y); c.lineTo(px - l * 0.2, y + l);
    }
    c.lineWidth = 1.6; c.strokeStyle = '#bfe0ff80'; c.stroke();
  } else if (k === 'cendres') {
    for (let i = 0; i < 46; i++) {
      const p = (t * (0.13 + (i % 4) * 0.04) + i * 0.219) % 1;
      const px = (((i * 61.3 - x * 0.7 + Math.sin(t * 1.3 + i) * 26) % (W + 20)) + W + 20) % (W + 20) - 10;
      const y = -10 + p * (HAUT + 10);
      if (i % 3) { c.fillStyle = i % 2 ? '#b9a8a4' : '#6e5c5c'; c.globalAlpha = 0.75; c.fillRect(px, y, 4 + (i % 3), 3 + (i % 2)); c.globalAlpha = 1; } else { const s = 0.6 + 0.4 * Math.sin(t * 6 + i); halo(c, px, y, 15, '#ff7a2a', s); halo(c, px, y, 5, '#ffe2a0', s); }
    }
  } else if (k === 'brouillard') {
    c.globalAlpha = 0.55;
    defile(c, bande('brume2', 150, '#dfe6f5', 24, 0.3, 0.4), -x * 1.1 - t * 16, SOL - 62, 150);
    c.globalAlpha = 1;
  } else if (k === 'aurore') {
    for (let i = 0; i < 12; i++) { const p = (t * 0.09 + i * 0.083) % 1; halo(c, (i * 91 + Math.sin(t + i) * 20) % W, SOL - p * 300, 6 + (i % 3) * 2, i % 2 ? '#7dffce' : '#a58cff', Math.sin(p * Math.PI)); }
  }
}

/** La foudre qui tombe sur (x, y). k : 1 à l'impact, 0 à la fin. */
export function eclair(c, x, y, k, n) {
  if (k <= 0) return;
  const r = createRng(n + 1);
  const pts = [x + r.range(-70, 70), -20];
  for (let i = 1; i < 8; i++) pts.push(x + r.range(-34, 34) * (1 - i / 9), -20 + ((y + 20) * i) / 8);
  pts.push(x, y);
  c.globalAlpha = Math.min(1, k * 1.6);
  ligne(c, '#6fc4ff', 13 * k, ...pts);
  ligne(c, '#ffffff', 5 * k, ...pts);
  ligne(c, '#cfeaff', 2.5 * k, pts[8], pts[9], pts[8] + r.range(30, 80), pts[9] + 50, pts[8] + r.range(40, 110), pts[9] + 96);
  c.globalAlpha = 1;
  halo(c, x, y, 130, '#a9dcff', k);
}
