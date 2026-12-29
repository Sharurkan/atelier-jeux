// Décors de combat : un ciel fixe et trois plans qui défilent, dessinés une seule fois par monde.
import { createRng } from '@kit/index.js';
import { dur, halo, TAU } from './trait.js';
import { habille, visageDe, cielVivant } from './visages.js';

const URLS = import.meta.glob('./assets/decors/*.webp', { eager: true, query: '?url', import: 'default' });
// Décors sculptés (outils/decors) : place de chaque plan [haut, hauteur], et lumière donnée aux personnages.
const FONDS = {
  braise: { plans: [[72, 300], [56, 330], [208, 190]], lumiere: { teinte: '#ff9a78', bas: '#c8452a', contre: '#ffc27a', sol: '#5a2630', brume: '#c8603c', voile: ['#1c0a1c', 0.3] } },
  metro: { plans: [[72, 300], [56, 330], [208, 190]], lumiere: { teinte: '#8fb4ff', bas: '#2c5a94', contre: '#cfe8ff', sol: '#24365e', brume: '#6c9cd0', voile: ['#0a1430', 0.28] } },
  foret: { plans: [[72, 300], [56, 330], [208, 190]], lumiere: { teinte: '#ffa0e0', bas: '#8a3a84', contre: '#ffd0ec', sol: '#3a1c48', brume: '#b868a8', voile: ['#1c0a2c', 0.3] } },
  col: { plans: [[72, 300], [56, 330], [208, 190]], lumiere: { teinte: '#b4d4ff', bas: '#5c8cc4', contre: '#ffffff', sol: '#6c94c0', brume: '#cfe6fa', voile: ['#16305c', 0.28] } },
  chateau: { plans: [[72, 300], [56, 330], [208, 190]], lumiere: { teinte: '#d0a4f0', bas: '#5c3a80', contre: '#ffb4a8', sol: '#3a2856', brume: '#8c5c9c', voile: ['#120a22', 0.25] } },
  faille: { plans: [[72, 300], [56, 330], [208, 190]], lumiere: { teinte: '#c4b8ff', bas: '#1f7f9c', contre: '#9ffff0', sol: '#2c1c62', brume: '#5a7cd0', voile: ['#0a0628', 0.42] } },
  tour: { plans: [[0, 372], [0, 386], [208, 190]], lumiere: { teinte: '#b8b4f0', bas: '#40427c', contre: '#ffc890', sol: '#322e54', brume: '#5c60a0', voile: ['#0a0a20', 0.28] } },
};
const PIECES = ['ciel', '0', '1', '2', 'sol', 'avant'];
const charges = new Map();
let eveils = () => 0;
/** Le décor suit le nombre d'Éveils : chaque nouvelle vie montre les mondes sous un autre visage. */
export const suitEveils = (f) => { eveils = f; };
export const visage = () => visageDe(eveils());
const cleDe = (nom) => (nom === 'tour' ? nom : `${nom}|${visage()}`);
/** Charge un décor sculpté. Rend null tant qu'il n'est pas prêt : l'ancien dessin sert en attendant. */
export function precharge(nom) {
  if (!FONDS[nom]) return null;
  const cle = cleDe(nom);
  let f = charges.get(cle);
  if (!f) {
    f = { pret: false, ...FONDS[nom] };
    charges.set(cle, f);
    const n = nom === 'tour' ? 0 : visage();
    f.visage = n;
    if (charges.size > 3) charges.delete(charges.keys().next().value); // trois mondes en mémoire au plus
    f.fini = Promise.all(PIECES.map(async (p) => { const i = new Image(); i.src = URLS[`./assets/decors/${nom}-${p}.webp`]; await i.decode(); f[p] = i; })).then(() => n && habille(f, n, nom.length, melange)).then(() => { f.pret = true; }, () => {});
  }
  return f.pret ? f : null;
}

export const LARG = 540;
export const HAUT = 560;
export const SOL = 470;
const FOND = 118; // hauteur du sol visible derrière la ligne de combat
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
/** Attend le décor d'un monde, pour ne jamais commencer sur l'ancien dessin. */
export const decorPret = (nom) => { precharge(nom); return charges.get(cleDe(nom))?.fini; };

export function decor(monde, look) {
  const fond = monde.fond && precharge(monde.fond);
  if (fond) return fond;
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
  // Un plan en profondeur, du fond brumeux (y = 0) au bord (y = FOND + 44), puis la tranche.
  const [sol, s] = toile(LARG, HAUT - SOL + FOND + 14);
  const bord = FOND + 44;
  s.fillStyle = f(monde.sol[1], 0.7);
  s.fillRect(0, bord, LARG, 200);
  const p = s.createLinearGradient(0, 0, 0, bord);
  const pres = f(melange(monde.sol[0], monde.sol[1], 0.18), 0.7);
  p.addColorStop(0, f(melange(monde.sol[0], monde.ciel[1], 0.55), 0.7));
  p.addColorStop(0.4, f(monde.sol[0], 0.7));
  p.addColorStop(1, pres);
  s.fillStyle = p;
  s.fillRect(0, 3, LARG, bord - 3);
  for (let i = 0; i < 9; i++) { const x = i * 60; dur(s, [x, 4, x + 12, r.range(0, 2), x + 34, r.range(0, 2), x + 60, 4]); s.fill(); }
  // dalles et cailloux : de plus en plus grands et espacés en approchant
  const creux = f(melange(monde.sol[0], monde.sol[1], 0.55), 0.7);
  const clair = f(melange(monde.sol[0], monde.lueur, 0.3), 0.5);
  for (let i = 0; i < 60; i++) {
    const z = r.next() ** 0.75;
    const y = 7 + z * (bord - 14);
    const l = 7 + 34 * z * r.range(0.5, 1);
    const x = r.range(2, LARG - l - 2);
    s.fillStyle = creux;
    s.globalAlpha = 0.35 + 0.4 * z;
    dur(s, [x, y, x + l * 0.3, y - 1 - 2 * z, x + l, y - 0.5, x + l * 0.72, y + 1 + 3 * z]); s.fill();
    if (i % 3 === 0) { s.fillStyle = clair; s.globalAlpha = 0.5; s.fillRect(x + l * 0.2, y + 2 + 3 * z, l * 0.5, 1 + z); }
  }
  s.globalAlpha = 1;
  s.fillStyle = clair;
  s.fillRect(0, bord - 3, LARG, 3);
  s.fillStyle = pres;
  for (let i = 0; i < 12; i++) { const x = i * 45 + r.range(2, 12); dur(s, [x, bord, x + 14, bord + 9 + r.range(0, 14), x + 30, bord]); s.fill(); }
  const res = { ciel, plans, sol };
  cache.set(monde.nom, res);
  return res;
}

/** t : le temps, pour ce qui bouge dans le ciel ; sans lui, une image fixe. */
export function dessineDecor(c, d, x, t) {
  c.drawImage(d.ciel, 0, 0, LARG, HAUT);
  if (d.pret) {
    if (d.visage && t !== undefined) cielVivant(c, d.visage, t, x);
    for (let i = 0; i < 3; i++) bande(c, d[i], x * (0.12 + i * 0.2), d.plans[i][0], d.plans[i][1], 1080);
    // le lointain s'efface derrière les combattants
    c.globalAlpha = d.lumiere.voile[1];
    c.fillStyle = d.lumiere.voile[0];
    c.fillRect(-20, -20, LARG + 40, HAUT + 40);
    c.globalAlpha = 1;
    bande(c, d.sol, x, SOL - FOND, 208, 1080);
    return;
  }
  for (let i = 0; i < 3; i++) bande(c, d.plans[i], x * (0.15 + i * 0.22), 0, HAUT);
  bande(c, d.sol, x, SOL - FOND, HAUT - SOL + FOND + 14);
}
/** Devant les combattants : une nappe de brume aux pieds et des roches floues tout près de la caméra. */
let nappe;
export function dessineAvant(c, d, x, t) {
  if (!d.pret) return;
  if (nappe?.nom !== d.lumiere.brume) {
    const [n, g] = toile(LARG, 90);
    const r = createRng(8);
    for (let i = 0; i < 26; i++) { const px = r.range(0, LARG); const py = r.range(34, 62); const l = r.range(50, 120); for (const o of [-LARG, 0, LARG]) { g.save(); g.translate(px + o, py); g.scale(1, 0.2); halo(g, 0, 0, l, d.lumiere.brume, 0.5); g.restore(); } }
    nappe = n;
    nappe.nom = d.lumiere.brume;
  }
  c.globalAlpha = 0.3;
  bande(c, nappe, x + t * 9, SOL - 34, 90, LARG);
  c.globalAlpha = 1;
  bande(c, d.avant, x * 1.4, 484, 90, 1080);
}
function bande(c, img, x, y, h, l = LARG) {
  const o = -(((x % l) + l) % l);
  c.drawImage(img, o, y, l + 0.5, h);
  if (o + l < LARG + 20) c.drawImage(img, o + l, y, l + 0.5, h);
}
