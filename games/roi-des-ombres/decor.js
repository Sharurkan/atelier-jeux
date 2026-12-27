// Décors de combat : un ciel fixe et trois plans qui défilent, dessinés une seule fois par monde.
import { createRng } from '@kit/index.js';
import { dur, halo, TAU } from './trait.js';

export const LARG = 540;
export const HAUT = 560;
export const SOL = 470;
const ECH = 1.5;

export function melange(a, b, k) {
  const x = parseInt(a.slice(1), 16);
  const y = parseInt(b.slice(1), 16);
  const f = (d) => Math.round(((x >> d) & 255) * (1 - k) + ((y >> d) & 255) * k);
  return `#${((f(16) << 16) | (f(8) << 8) | f(0)).toString(16).padStart(6, '0')}`;
}
const toile = (w, h) => {
  const c = Object.assign(document.createElement('canvas'), { width: w * ECH, height: h * ECH });
  const g = c.getContext('2d');
  g.scale(ECH, ECH);
  return [c, g];
};

function nuage(g, x, y, s, clair, sombre) {
  g.fillStyle = sombre;
  for (const [dx, dy, r] of [[-60, 8, 26], [-24, -6, 36], [22, -2, 40], [64, 10, 24]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, TAU); g.fill(); }
  g.fillStyle = clair;
  for (const [dx, dy, r] of [[-58, 0, 22], [-24, -14, 31], [20, -12, 34], [60, 2, 20]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, TAU); g.fill(); }
}

// Un plan se raccorde à lui-même : tout ce qui dépasse à droite est redessiné à gauche.
function plan(g, genre, n, coul, clair, lueur, r) {
  const base = SOL - 18 + n * 8;
  const haut = [235, 165, 90][n];
  const deux = (f) => { for (const d of [-LARG, 0, LARG]) { g.save(); g.translate(d, 0); f(); g.restore(); } };
  g.fillStyle = coul;
  g.fillRect(0, base, LARG, HAUT - base);
  const nb = [6, 6, 5][n];
  for (let i = 0; i < nb; i++) {
    const x = (i + r.range(0.1, 0.9)) * (LARG / nb);
    const h = haut * r.range(0.6, 1.15);
    const w = [70, 62, 48][n] * r.range(0.8, 1.25);
    const v = r.range(-1, 1);
    const fen = Array.from({ length: 14 }, () => [r.range(-0.36, 0.3), r.range(0.1, 0.85), r.chance(0.5)]);
    deux(() => {
      g.fillStyle = coul;
      if (genre === 'ville') {
        g.save();
        g.translate(x, base + 4);
        g.rotate(v * 0.07);
        g.fillRect(-w / 2, -h, w, h + 20);
        dur(g, [-w / 2, -h, -w / 5, -h - 16, w * 0.1, -h + 2, w / 3, -h - 24, w / 2, -h]);
        g.fill();
        g.fillStyle = clair;
        g.fillRect(-w / 2, -h, 5, h);
        g.fillStyle = lueur;
        for (const [a, b, ok] of fen) if (ok) { g.globalAlpha = 0.16 + n * 0.16; g.fillRect(a * w, -b * h, 6, 9); }
        g.globalAlpha = 1;
        g.restore();
      } else if (genre === 'foret') {
        const t = [9, 14, 20][n];
        g.beginPath();
        g.moveTo(x - t * 1.6, base + 8);
        g.quadraticCurveTo(x - t * 0.4, base - h * 0.5, x - t * 0.5 + v * 20, base - h * 1.15);
        g.lineTo(x + t * 0.5 + v * 20, base - h * 1.15);
        g.quadraticCurveTo(x + t * 0.5, base - h * 0.5, x + t * 1.8, base + 8);
        g.fill();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * TAU;
          g.beginPath();
          g.arc(x + v * 20 + Math.cos(a) * w * 0.62, base - h * 1.2 + Math.sin(a) * w * 0.34, w * 0.46, 0, TAU);
          g.fill();
        }
        g.fillStyle = clair;
        g.globalAlpha = 0.6;
        for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x + v * 20 - w * 0.5 + k * w * 0.42, base - h * 1.2 - w * 0.34, w * 0.24, 0, TAU); g.fill(); }
        g.globalAlpha = 1;
      } else if (genre === 'monts') {
        const l = w * 1.7;
        dur(g, [x - l, base + 10, x - l * 0.35, base - h * 0.8, x, base - h * 1.25, x + l * 0.3, base - h * 0.75, x + l, base + 10]);
        g.fill();
        g.fillStyle = clair;
        dur(g, [x, base - h * 1.25, x - l * 0.35, base - h * 0.8, x - l * 0.2, base - h * 0.72, x - l * 0.1, base - h * 0.85, x, base - h * 0.62, x + 4, base - h]);
        g.fill();
      } else if (genre === 'chateau') {
        g.fillRect(x - w * 0.36, base - h, w * 0.72, h + 12);
        for (let k = 0; k < 4; k++) g.fillRect(x - w * 0.42 + k * w * 0.23, base - h - 9, w * 0.14, 12);
        if (i % 2) { dur(g, [x - w * 0.46, base - h - 4, x, base - h * 1.5, x + w * 0.46, base - h - 4]); g.fill(); }
        g.fillStyle = clair;
        g.fillRect(x - w * 0.36, base - h, 5, h);
        g.fillStyle = lueur;
        g.globalAlpha = 0.25 + n * 0.2;
        g.beginPath();
        g.roundRect(x - 5, base - h * 0.74, 11, 24, [6, 6, 0, 0]);
        g.fill();
        g.globalAlpha = 1;
      } else {
        const y = base - h * (n === 2 ? 0 : 0.7);
        dur(g, [x - w, y - 14, x - w * 0.3, y - 30, x + w * 0.5, y - 24, x + w, y - 8, x + w * 0.2, y + h * 0.45, x - w * 0.3, y + h * 0.28]);
        g.fill();
        g.fillStyle = clair;
        dur(g, [x - w, y - 14, x - w * 0.3, y - 30, x + w * 0.5, y - 24, x + w * 0.1, y - 14]);
        g.fill();
        g.fillStyle = lueur;
        g.globalAlpha = 0.35;
        dur(g, [x - 4, y - 28, x + 6 + v * 8, y - 70 - n * 10, x + 14, y - 27]);
        g.fill();
        g.globalAlpha = 1;
      }
    });
  }
}

const cache = new Map();
export function decor(monde, look) {
  if (cache.has(monde.nom)) return cache.get(monde.nom);
  const r = createRng(monde.nom.length * 97 + 5);
  const k = look.teinte;
  const f = (c, x = 1) => melange(c, k[0], k[1] * x);
  const [ciel, g] = toile(LARG, HAUT);
  const d = g.createLinearGradient(0, 0, 0, SOL);
  d.addColorStop(0, f(monde.ciel[0]));
  d.addColorStop(0.55, f(melange(monde.ciel[0], monde.ciel[1], 0.55)));
  d.addColorStop(1, f(monde.ciel[1], 0.8));
  g.fillStyle = d;
  g.fillRect(0, 0, LARG, HAUT);
  g.fillStyle = '#ffffff';
  for (let i = 0; i < 90; i++) { g.globalAlpha = r.range(0.15, 0.8); g.beginPath(); g.arc(r.range(0, LARG), r.range(0, 300), r.range(0.5, 1.7), 0, TAU); g.fill(); }
  g.globalAlpha = 1;
  // Astre, avec un portail qui s'ouvre autour.
  const ax = look.astre[0];
  const ay = look.astre[1];
  const ar = look.astre[2];
  halo(g, ax, ay, ar * 3.2, monde.astre, 0.6);
  g.fillStyle = monde.astre;
  g.beginPath();
  g.arc(ax, ay, ar, 0, TAU);
  g.fill();
  g.fillStyle = f(monde.ciel[1]);
  g.globalAlpha = 0.25;
  for (const [x, y, s] of [[-0.3, -0.2, 0.22], [0.25, 0.1, 0.3], [-0.1, 0.45, 0.16]]) { g.beginPath(); g.arc(ax + x * ar, ay + y * ar, s * ar, 0, TAU); g.fill(); }
  g.globalAlpha = 1;
  const nc = f(melange(monde.ciel[1], '#ffffff', 0.35));
  const ns = f(melange(monde.ciel[1], monde.ciel[0], 0.3));
  g.globalAlpha = 0.55;
  for (let i = 0; i < 5; i++) nuage(g, r.range(0, LARG), r.range(170, 330), r.range(0.5, 1.2), nc, ns);
  g.globalAlpha = 1;

  const plans = monde.plans.map((c, n) => {
    const [t, q] = toile(LARG, HAUT);
    plan(q, monde.decor, n, f(c, 1 - n * 0.25), f(melange(c, monde.ciel[1], 0.4)), monde.lueur, r);
    return t;
  });
  // Sol
  const [sol, s] = toile(LARG, HAUT - SOL + 30);
  const y0 = 16;
  s.fillStyle = f(monde.sol[1], 0.7);
  s.fillRect(0, y0, LARG, 200);
  s.fillStyle = f(monde.sol[0], 0.7);
  s.fillRect(0, y0, LARG, 26);
  s.fillStyle = f(melange(monde.sol[0], monde.lueur, 0.35), 0.5);
  s.fillRect(0, y0, LARG, 4);
  s.fillStyle = f(melange(monde.sol[0], monde.sol[1], 0.5), 0.7);
  for (let i = 0; i < 12; i++) { const x = i * 45 + r.range(4, 30); dur(s, [x, y0 + 26, x + 14, y0 + 40 + r.range(0, 16), x + 30, y0 + 26]); s.fill(); }
  for (let i = 0; i < 16; i++) s.fillRect(r.range(0, LARG - 30), y0 + r.range(8, 22), r.range(8, 28), 2.5);
  const res = { ciel, plans, sol };
  cache.set(monde.nom, res);
  return res;
}

export function dessineDecor(c, d, x) {
  c.drawImage(d.ciel, 0, 0, LARG, HAUT);
  for (let i = 0; i < 3; i++) bande(c, d.plans[i], x * (0.15 + i * 0.22), 0, HAUT);
  bande(c, d.sol, x, SOL - 16, HAUT - SOL + 30);
}
function bande(c, img, x, y, h) {
  const o = -(((x % LARG) + LARG) % LARG);
  c.drawImage(img, o, y, LARG + 0.5, h);
  c.drawImage(img, o + LARG, y, LARG + 0.5, h);
}
