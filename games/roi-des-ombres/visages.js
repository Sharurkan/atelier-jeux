// Les mondes changent de visage à chaque Éveil. Le décor est repeint une seule fois, au chargement ; seuls quelques détails bougent ensuite.
import { createRng } from '@kit/index.js';
import { dur, halo, ligne, TAU } from './trait.js';

export const VISAGES = [
  null,
  { nom: 'Lune rouge', teinte: '#ff8a86', force: 0.62, lumiere: '#ff7a78' },
  { nom: 'Grand hiver', teinte: '#c3dcff', force: 0.55, lumiere: '#dcecff' },
  { nom: 'Monde brisé', teinte: '#b79cff', force: 0.6, lumiere: '#c0a4ff' },
  { nom: 'Nuit d’étoiles', teinte: '#6f8cff', force: 0.72, lumiere: '#9db8ff' },
];
/** Visage du monde après n Éveils : le vrai au début, puis les quatre autres à tour de rôle. */
export const visageDe = (n) => (n > 0 ? ((n - 1) % (VISAGES.length - 1)) + 1 : 0);

const copie = (img) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); return [c, g]; };
function teinte(img, coul, force) {
  const [c, g] = copie(img);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = force; g.fillStyle = coul; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in'; g.globalAlpha = 1; g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-over';
  return [c, g];
}
/** De la neige sur tout ce qui regarde le ciel : la silhouette, moins elle-même descendue de e pixels. */
function neige(g, img, e, a) {
  const [c, q] = copie(img);
  q.globalCompositeOperation = 'source-in'; q.fillStyle = '#f4f9ff'; q.fillRect(0, 0, c.width, c.height);
  q.globalCompositeOperation = 'destination-out'; q.drawImage(img, 0, e);
  g.globalAlpha = a; g.drawImage(c, 0, 0); g.globalAlpha = 1;
}
function faille(g, r, x, y, l, a, coul, ep) { // une fêlure de lumière qui se divise
  const p = [x, y];
  for (let i = 0; i < 6; i++) { x += Math.cos(a) * l * r.range(0.5, 1); y += Math.sin(a) * l * r.range(0.5, 1); a += r.range(-0.7, 0.7); p.push(x, y); }
  for (const [c, e, t] of [[coul, ep * 4, 0.25], [coul, ep * 1.8, 0.7], ['#ffffff', ep * 0.7, 1]]) { g.globalAlpha = t; ligne(g, c, e, ...p); }
  g.globalAlpha = 1;
  return p;
}
function roc(g, x, y, s, r) { // une île de pierre arrachée au sol
  const u = () => r.range(-0.1, 0.1) * s;
  const haut = [x - s, y + u(), x - s * 0.62, y - s * 0.22 + u(), x - s * 0.2, y - s * 0.34 + u(), x + s * 0.12, y - s * 0.24 + u(), x + s * 0.5, y - s * 0.4 + u(), x + s, y - s * 0.02];
  dur(g, [...haut, x + s * 0.74, y + s * 0.3 + u(), x + s * 0.42, y + s * 0.36 + u(), x + s * 0.3, y + s * 0.9 + u(), x + s * 0.02, y + s * 0.6, x - s * 0.16, y + s * r.range(0.9, 1.3), x - s * 0.42, y + s * 0.5 + u(), x - s * 0.72, y + s * 0.34 + u()]);
  g.fillStyle = '#241844'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#0d0820'; g.stroke();
  dur(g, [...haut, x + s * 0.4, y + s * 0.12 + u(), x - s * 0.1, y + s * 0.04 + u(), x - s * 0.5, y + s * 0.16 + u()]);
  g.fillStyle = '#6a4fb0'; g.fill();
}
const CIELS = {
  1(g, r) {
    halo(g, 384, 142, 330, '#ff2f3a', 0.75);
    const d = g.createRadialGradient(360, 118, 10, 384, 142, 96);
    d.addColorStop(0, '#ffc2a8'); d.addColorStop(0.55, '#f2505a'); d.addColorStop(1, '#a3142e');
    g.fillStyle = d; g.beginPath(); g.arc(384, 142, 94, 0, TAU); g.fill();
    g.save(); g.clip(); g.fillStyle = '#7c1026';
    for (const [x, y, s] of [[344, 108, 20], [420, 128, 27], [372, 178, 24], [330, 160, 11], [404, 86, 12], [440, 176, 14]]) { g.globalAlpha = 0.34; g.beginPath(); g.ellipse(x, y, s, s * 0.82, 0.3, 0, TAU); g.fill(); }
    g.restore();
    for (let k = 0; k < 16; k++) { // des nuages déchirés passent devant elle
      const q = k % 4; g.save(); g.translate(300 + (k >> 2) * 46 + r.range(-34, 34), 108 + q * 30 + r.range(-7, 7)); g.scale(1, r.range(0.1, 0.17));
      halo(g, 0, 0, r.range(56, 104), '#3a0a1e', 0.75); g.restore();
    }
    g.globalAlpha = 1;
  },
  2(g) {
    const d = g.createLinearGradient(0, 0, 0, 470); d.addColorStop(0, '#6f8fc0'); d.addColorStop(1, '#eef6ff');
    g.globalAlpha = 0.5; g.fillStyle = d; g.fillRect(0, 0, 540, 560); g.globalAlpha = 1;
  },
  3(g, r) {
    halo(g, 392, 178, 330, '#1fb9a9', 0.6);
    for (const [x, y, l, a, e] of [[392, 178, 52, 0.2, 5], [392, 178, 46, 2.7, 5], [392, 178, 40, 1.3, 3.6], [392, 178, 40, -1.1, 3.6], [430, 60, 26, 1.9, 2.4], [90, 60, 28, 0.9, 2.4]]) faille(g, r, x, y, l, a, '#b06bff', e);
    halo(g, 392, 178, 46, '#ffffff', 0.9);
    for (const [x, y, s] of [[96, 190, 34], [176, 250, 17], [462, 206, 40], [388, 262, 19], [300, 226, 13]]) roc(g, x, y, s, r);
  },
  4(g, r) {
    g.globalAlpha = 0.45; g.fillStyle = '#050a2c'; g.fillRect(0, 0, 540, 560); g.globalAlpha = 1;
    for (let i = 0; i < 46; i++) { const q = i / 45; halo(g, -30 + q * 610 + r.range(-26, 26), 300 - q * 290 + r.range(-24, 24), r.range(34, 82), r.pick(['#5a7cff', '#a57bff', '#5fd0ff', '#ff9ad8']), 0.2); }
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 420; i++) { const lacte = i < 260; const q = r.next(); g.globalAlpha = r.range(0.3, 1); g.beginPath(); g.arc(lacte ? -30 + q * 610 + r.range(-20, 20) : q * 540, lacte ? 300 - q * 290 + (r.next() + r.next() - 1) * 62 : r.range(0, 330), r.next() ** 4 * 1.8 + 0.5, 0, TAU); g.fill(); }
    for (let i = 0; i < 9; i++) { const x = r.range(10, 530); const y = r.range(14, 250); const s = r.range(6, 12); halo(g, x, y, s * 1.6, '#bcd2ff', 0.9); g.globalAlpha = 0.9; dur(g, [x, y - s, x + 1.2, y, x, y + s, x - 1.2, y]); g.fill(); dur(g, [x - s, y, x, y - 1.2, x + s, y, x, y + 1.2]); g.fill(); }
    g.globalAlpha = 1;
  },
};
const repos = () => new Promise((f) => setTimeout(f, 30)); // entre deux images, pour ne pas figer le combat
/** Repeint les pièces d'un décor chargé. melange : fonction de decor.js. */
export async function habille(f, n, graine, melange) {
  const v = VISAGES[n];
  const r = createRng(graine * 131 + n);
  { const [c, g] = teinte(f.ciel, v.teinte, v.force); g.save(); g.scale(c.width / 540, c.height / 560); CIELS[n](g, r); g.restore(); f.ciel = c; }
  for (const p of ['0', '1', '2', 'sol', 'avant']) {
    await repos();
    const img = f[p];
    const [c, g] = teinte(img, v.teinte, v.force * (p === 'sol' ? 0.8 : 1));
    if (n === 2 && p !== 'sol') { neige(g, img, 20, 0.35); neige(g, img, 10, 0.92); }
    if (p === 'sol') {
      g.globalCompositeOperation = 'source-atop';
      if (n === 2) { g.globalAlpha = 0.55; g.fillStyle = '#eaf3ff'; g.fillRect(0, 0, c.width, c.height); g.globalAlpha = 1; for (let i = 0; i < 40; i++) { const x = r.range(0, c.width); const y = r.range(20, c.height); g.save(); g.translate(x, y); g.scale(1, 0.22); halo(g, 0, 0, r.range(60, 150), '#ffffff', 0.6); g.restore(); } }
      if (n === 3) for (let i = 0; i < 9; i++) faille(g, r, 90 + i * 170 + r.range(-50, 50), r.range(90, 230), r.range(16, 30), r.range(-0.4, 0.4), '#b06bff', 2.6);
      if (n === 1) for (let i = 0; i < 14; i++) { g.save(); g.translate(r.range(0, c.width), r.range(60, 260)); g.scale(1, 0.18); halo(g, 0, 0, r.range(60, 130), '#ff4450', 0.4); g.restore(); }
      g.globalCompositeOperation = 'source-over';
    }
    f[p] = c;
  }
  f.lumiere = { ...f.lumiere, ...Object.fromEntries(['teinte', 'bas', 'contre', 'sol', 'brume'].map((k) => [k, melange(f.lumiere[k], v.lumiere, k === 'sol' ? 0.15 : 0.38)])) };
}
/** Ce qui bouge dans le ciel, derrière les combattants. */
export function cielVivant(c, n, t, x) {
  if (n === 4) { // une étoile filante de temps en temps
    const k = (t % 5.5) / 0.8; const s = Math.floor(t / 5.5);
    if (k < 1) { const px = 120 + (s * 137) % 330 - k * 190; const py = 30 + (s * 71) % 90 + k * 95; c.globalAlpha = Math.sin(k * Math.PI); ligne(c, '#a9c6ff', 4, px, py, px + 62, py - 31); ligne(c, '#ffffff', 1.8, px, py, px + 40, py - 20); c.globalAlpha = 1; }
  } else if (n === 3) halo(c, 392, 178, 90 + 14 * Math.sin(t * 2.3), '#c79bff', 0.45);
  else if (n === 1) halo(c, 384, 142, 190 + 12 * Math.sin(t * 0.9), '#ff3a48', 0.22);
  else if (n === 2) {
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 26; i++) { const k = (t * (0.06 + (i % 4) * 0.02) + i * 0.173) % 1; const px = (((i * 83.3 - x * 0.5 + Math.sin(t + i) * 22) % 560) + 560) % 560 - 10; c.globalAlpha = 0.85 * Math.sin(k * Math.PI); const e = 2 + (i % 3) * 1.2; c.fillRect(px, 30 + k * 430, e, e); }
    c.globalAlpha = 1;
  }
}
