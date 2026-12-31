// Les ombres mythiques : elles gardent leurs couleurs, mais une fois à nous leur corps s'assombrit, se borde de la lueur des ombres et sort de la fumée. Rien de tout ça pour les autres ombres.
import { halo, flammes, TAU } from './trait.js';
import { FORMES_OMBRE, fumee } from './formes.js';
import { dessineBoss, bossPrets } from './boss.js';
import { flaque } from './theatre.js';
import { ESP } from './donnees.js';
import { DIEUX, dessineDieu, eclair, pointe as bout } from './pantins-mythes.js';

export const DUREE_MYTHE = 7.2;
const lisse = (u) => { const x = Math.max(0, Math.min(1, u)); return x * x * (3 - 2 * x); };
const hasard = (i, k = 1) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

// L'ambiance de chaque dieu : lueur, rayons [centre, milieu], ciel de son arrivée [haut, milieu], petites choses qui tombent, grains qui montent.
const AMBIANCES = {
  seraphin: { lueur: '#ffae26', rayons: ['#ffe9a8', '#ffb52e'], ciel: ['#1a1036', '#6b3a1c'], chute: 'plume', grain: '#ffe08a' },
  sylve: { lueur: '#4be07a', rayons: ['#e6ffd0', '#5fd36a'], ciel: ['#0c2420', '#2c6a32'], chute: 'feuille', vol: ['#0f5a30', '#5dff9a'], grain: '#c8ff9a' },
  abysse: { lueur: '#35b9ff', rayons: ['#d6fbff', '#38b6ec'], ciel: ['#07183c', '#165a86'], chute: 'goutte', grain: '#a8f4ff' },
  brasier: { lueur: '#ff5a1c', rayons: ['#ffe39a', '#ff6a1e'], ciel: ['#240a14', '#8a2a12'], chute: 'cendre', grain: '#ffb04a' },
  faucheuse: { lueur: '#8a3cff', rayons: ['#dcb8ff', '#7a35e0'], ciel: ['#0e0820', '#3d1f70'], chute: null, vol: ['#0b0716', '#9a4dff'], grain: '#c08aff' },
  aurore: { lueur: '#ffe27a', rayons: ['#fffbe2', '#ffd95e'], ciel: ['#2b3f78', '#c79a4c'], chute: 'petale', grain: '#fff3b8' },
};
const NUIT = [FORMES_OMBRE[0].aura, FORMES_OMBRE[1].aura, '#a58cff']; // le contour d'un dieu devenu ombre, selon son niveau : l'argent pur l'aurait blanchi
let plumeImg;
/** Une plume noire à pointe d'or, peinte une fois. */
function plume() {
  if (plumeImg) return plumeImg;
  plumeImg = document.createElement('canvas'); plumeImg.width = 32; plumeImg.height = 96;
  const g = plumeImg.getContext('2d');
  const d = g.createLinearGradient(0, 4, 0, 92);
  d.addColorStop(0, '#ffe9a8'); d.addColorStop(0.2, '#f2a92c'); d.addColorStop(0.32, '#3b2f78'); d.addColorStop(1, '#120d2c');
  g.beginPath(); g.moveTo(17, 3); g.bezierCurveTo(31, 30, 28, 62, 16, 84); g.bezierCurveTo(3, 62, 3, 32, 17, 3); g.closePath();
  g.fillStyle = d; g.fill(); g.strokeStyle = '#0a0720'; g.lineWidth = 2.4; g.stroke();
  g.beginPath(); g.moveTo(17, 10); g.quadraticCurveTo(18, 52, 15, 94); g.strokeStyle = '#ffcf6a'; g.lineWidth = 1.6; g.stroke();
  return plumeImg;
}
const sprites = {};
const PEINTS = { feuille: ['#a8e06a', '#2f7a34', '#123d1c'], petale: ['#fff7d0', '#ffc83e', '#a86a12'], goutte: ['#ffffff', '#6fe0ff', '#1b6fc0'], cendre: ['#fff0a0', '#ff7a1e', '#7a1408'] };
/** Feuille, pétale, goutte ou braise : la même amande, trois couleurs, peinte une fois. */
function chose(nom) {
  if (nom === 'plume') return plume();
  if (sprites[nom]) return sprites[nom];
  const m = sprites[nom] = document.createElement('canvas'), g = m.getContext('2d'), [a, b, k] = PEINTS[nom]; m.width = 32; m.height = 96;
  const d = g.createLinearGradient(0, 20, 0, 76); d.addColorStop(0, a); d.addColorStop(1, b);
  g.beginPath(); g.moveTo(16, 18); g.bezierCurveTo(33, 40, 29, 62, 16, 78); g.bezierCurveTo(3, 62, -1, 40, 16, 18); g.closePath(); g.fillStyle = d; g.fill(); g.strokeStyle = k; g.lineWidth = 2.4; g.stroke();
  if (nom === 'feuille' || nom === 'petale') { g.beginPath(); g.moveTo(16, 24); g.lineTo(16, 76); g.lineWidth = 1.5; g.stroke(); }
  return m;
}
/** Des papillons qui volettent autour du dieu. coul : [ailes, lueur]. */
function papillons(c, t, n, l, h, r, coul, alpha) {
  const g0 = c.globalAlpha;
  for (let i = 0; i < n; i++) {
    const u = (t * (0.05 + 0.05 * hasard(i, 31)) + hasard(i, 32)) % 1, x = (hasard(i, 33) - 0.5) * l + Math.sin(t * 0.9 + i * 2.1) * 26, y = -h * (0.1 + 0.9 * u) + Math.sin(t * 2.3 + i) * 7, s = r * (0.6 + 0.6 * hasard(i, 34)), b = 0.3 + 0.7 * Math.abs(Math.sin(t * 8 + i * 1.9));
    c.save(); c.translate(x, y); c.rotate(Math.sin(t * 1.1 + i) * 0.5); c.globalAlpha = g0 * alpha * Math.min(1, u * 6, (1 - u) * 5);
    halo(c, 0, 0, s * 1.5, coul[1], 0.35);
    for (const q of [-1, 1]) { c.save(); c.scale(q * b, 1); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(s * 0.2, -s, s * 1.1, -s, s, -s * 0.35); c.bezierCurveTo(s * 0.95, 0, s * 0.4, s * 0.1, s * 0.62, s * 0.5); c.bezierCurveTo(s * 0.5, s * 0.8, s * 0.1, s * 0.5, 0, s * 0.1); c.fillStyle = i % 3 ? coul[1] : coul[0]; c.fill(); c.lineWidth = s * 0.12; c.strokeStyle = coul[0]; c.stroke(); c.restore(); }
    c.restore();
  }
  c.globalAlpha = g0;
}
/** Des plumes qui tombent en se balançant. l, h : largeur et hauteur de la zone, sol à 0. */
function plumes(c, t, n, l, h, r, alpha, graine = 0, quoi = 'plume') {
  if (!quoi) return;
  const a = c.globalAlpha, m = chose(quoi);
  for (let i = 0; i < n; i++) {
    const u = (t * (0.09 + 0.07 * hasard(i, 2 + graine)) + hasard(i, 1 + graine)) % 1, s = r * (0.6 + 0.7 * hasard(i, 3 + graine));
    c.save();
    c.translate((hasard(i, 4 + graine) - 0.5) * l + Math.sin(t * 1.3 + i * 2) * 14, -h + u * h);
    c.rotate(Math.sin(t * 1.6 + i * 1.7) * 0.9 + i);
    c.globalAlpha = a * alpha * Math.min(1, u * 6, (1 - u) * 5);
    c.drawImage(m, -s * 0.17, -s * 0.5, s * 0.34, s);
    c.restore();
  }
  c.globalAlpha = a;
}
const faisceaux = new Map();
/** Rayons d'or qui tournent derrière lui, peints une fois. */
function rayonsOr(c, x, y, r, t, alpha, coul = AMBIANCES.seraphin.rayons) {
  let faisceau = faisceaux.get(coul);
  if (!faisceau) {
    faisceaux.set(coul, faisceau = document.createElement('canvas')); faisceau.width = faisceau.height = 512;
    const g = faisceau.getContext('2d'); g.translate(256, 256);
    const d = g.createRadialGradient(0, 0, 20, 0, 0, 256);
    d.addColorStop(0, coul[0]); d.addColorStop(0.35, coul[1] + 'a0'); d.addColorStop(1, coul[1] + '00');
    g.fillStyle = d;
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, w = i % 3 ? 0.045 : 0.1; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * 256, Math.sin(a - w) * 256); g.lineTo(Math.cos(a + w) * 256, Math.sin(a + w) * 256); g.fill(); }
  }
  const a = c.globalAlpha;
  for (const [v, k] of [[0.12, 1], [-0.08, 0.8]]) { c.save(); c.translate(x, y); c.rotate(t * v); c.globalAlpha = a * alpha; c.drawImage(faisceau, -r * k, -r * k, 2 * r * k, 2 * r * k); c.restore(); }
  c.globalAlpha = a;
}
const braises = (c, t, n, l, h, alpha, coul) => {
  const a = c.globalAlpha; c.fillStyle = coul;
  for (let i = 0; i < n; i++) {
    const u = (t * (0.2 + 0.2 * hasard(i, 7)) + hasard(i, 8)) % 1, x = (hasard(i, 9) - 0.5) * l + Math.sin(t * 2 + i) * 6, y = -u * h, r = 1.2 + 1.8 * hasard(i, 10);
    c.globalAlpha = a * alpha * Math.min(1, u * 8) * (1 - u);
    c.beginPath(); c.moveTo(x, y - r * 2); c.lineTo(x + r, y); c.lineTo(x, y + r * 2); c.lineTo(x - r, y); c.fill();
  }
  c.globalAlpha = a;
};

/** Des éclairs autour de lui et le long de sa lance ; ils se déchaînent quand il frappe. */
function orage(c, id, t, v, u) {
  const D = DIEUX[id], X = (x) => (x - D.pied[0]) * D.k, Y = (y) => (y - D.pied[1]) * D.k, coup = u !== null && u > -0.35 && u < 0.45;
  const pointe = bout(id);
  if (Math.sin(t * 2.3) > -0.3 || coup) eclair(c, X(360), Y(545), ...pointe, t, 1, v, 0.8);
  if (Math.sin(t * 1.7 + 1) > 0.1 || coup) eclair(c, X(930), Y(120), X(760), Y(560), t, 2, v * 0.9, 0.8);
  if (Math.sin(t * 1.3 + 3) > 0.3 || coup) eclair(c, X(90), Y(110), X(250), Y(480), t, 3, v * 0.8, 0.7);
  if (Math.sin(t * 2.1 + 5) > 0.2) eclair(c, X(700), Y(700), X(560), Y(1010), t, 4, v * 0.8, 0.7);
  if (coup) { const f = 1 - Math.abs(u - 0.02) / 0.45; halo(c, ...pointe, 60, '#9fe6ff', f, 12); }
}
/** Ce qui vit autour d'un dieu, par-dessus lui. */
function autour(c, id, t, v, u) {
  if (id === 'seraphin') return orage(c, id, t, v, u);
  const [x, y] = bout(id), F = AMBIANCES[id];
  if (id === 'sylve' || id === 'aurore' || id === 'faucheuse') halo(c, x, y, 44, F.lueur, (0.45 + 0.15 * Math.sin(t * 3)) * v, 8);
  if (F.vol) papillons(c, t, 7, 300, 250, 10, F.vol, v);
}
/** En combat, dans l'équipe ou comme gardien. Même repère que dessineMonstre. */
export function dessineMythe(c, e, o) {
  const v = o.calme ? 0.45 : 1, F = AMBIANCES[e.id];
  c.save();
  const k = 1.5 * (o.echelle ?? 1);
  c.scale(k, k);
  const N = o.ombre ? NUIT[(o.forme ?? 0) % 3] : null;
  halo(c, 0, 0, 90, N ?? e.oeil, 0.5 * v, 16);
  halo(c, 0, -150, 210, F.lueur, (N ? 0.16 : 0.3 + 0.05 * Math.sin(o.t * 2)) * v);
  if (N) { halo(c, 0, -120, 200, N, 0.34 * v); if (!o.leger) { flammes(c, o.t, 96, 250, N, 0.16 * v, 9); fumee(c, o.t, 120, 0.95); } }
  if (!o.leger) { rayonsOr(c, 4, -165, 190, o.t, (N ? 0.13 : 0.34) * v, F.rayons); plumes(c, o.t, 5, 260, 250, 24, 0.9 * v, 0, F.chute); }
  const D = { t: o.t, u: o.u, flash: N ? o.flash : Math.min(0.22, o.flash ?? 0), fige: !!o.leger, court: o.court, ombre: N ? 1 : 0, aura: N };
  if (!dessineDieu(c, e.id, D)) dessineBoss(c, e.id, { t: o.t, leger: true });
  if (N && !o.leger) { fumee(c, o.t * 1.3 + 4, 92, 0.75); flammes(c, o.t + 3, 74, 90, N, 0.18 * v, 5); } // ses pieds se perdent dans l'ombre
  if (!o.leger) autour(c, e.id, o.t, v, o.u ?? null);
  if (!o.leger) { braises(c, o.t, e.id === 'brasier' ? 26 : 12, 220, 230, v, F.grain); plumes(c, o.t, 3, 240, 220, 30, 0.9 * v, 20, F.chute); }
  c.restore();
}

/** Son arrivée : le noir, un regard, une éclipse, puis il se déploie en pleine lumière. */
export function creerMythes({ ctx, S, W, H, txt, txtBord, rayons }) {
  const voile = (a, c = '#05030c') => { if (a <= 0) return; ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; };
  const noirs = new Map();
  const silhouette = (id) => {
    let m = noirs.get(id); if (m) return m;
    m = document.createElement('canvas'); m.width = 900; m.height = 900;
    const g = m.getContext('2d'); g.translate(450, 860); g.scale(1.9, 1.9);
    if (!dessineDieu(g, id, { t: 0, fige: true })) return m;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#06030f'; g.fillRect(0, 0, 900, 900);
    noirs.set(id, m); return m;
  };
  const ECLAT = 2.7, SOL = 728, CX = W / 2;
  function arrivee(t, r) {
    const F = AMBIANCES[r.id], [CL, MI] = F.rayons, e = ESP[r.id], apres = t >= ECLAT, q = lisse((t - 1) / 1.5), n = t - ECLAT;
    const ciel = ctx.createLinearGradient(0, 0, 0, H);
    ciel.addColorStop(0, apres ? F.ciel[0] : '#05030c'); ciel.addColorStop(0.55, apres ? F.ciel[1] : '#120a1e'); ciel.addColorStop(1, '#07040f');
    ctx.fillStyle = ciel; ctx.fillRect(0, 0, W, H);
    // l'éclipse : un disque noir cerclé d'or
    const ex = CX, ey = 400, er = 60 + 118 * q;
    if (q > 0) {
      if (apres) { rayons(ex, ey, 30, MI, 0.3, 130, t * 0.22); rayonsOr(ctx, ex, ey, 470, t, 0.55, F.rayons); }
      halo(ctx, ex, ey, er * (apres ? 2.7 : 2.1), F.lueur, 0.75 * q); halo(ctx, ex, ey, er * 1.45, CL, 0.9 * q);
      ctx.globalAlpha = q; ctx.beginPath(); ctx.arc(ex, ey, er, 0, TAU); ctx.fillStyle = '#0a0514'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = CL; ctx.stroke(); ctx.globalAlpha = 1;
    }
    ctx.save(); ctx.translate(CX, H + 20); plumes(ctx, t, 16, W + 60, H + 40, 46, lisse(t / 0.8) * (apres ? 0.9 : 0.7), 0, F.chute); if (F.vol) papillons(ctx, t, 12, W + 60, H, 22, F.vol, 0.9 * lisse(t / 0.8)); ctx.restore();
    flaque(ctx, CX, SOL + 6, 210, apres ? MI : '#5a3aa0', t);
    // de tout près à tout entier : la vue recule quand les ailes s'ouvrent
    const pan = lisse((t - 0.6) / 2.1), pres = apres ? 1 - lisse((n - 0.85) / 0.5) : 0, k = apres ? (1.46 + 0.012 * n) * (1 - pres) + (3.2 + 0.12 * n) * pres : 2.4 - 0.92 * pan;
    ctx.save(); ctx.translate(CX - 8, SOL + (apres ? 430 * pres : 170 * (1 - pan))); ctx.scale(k, k);
    if (!apres) {
      ctx.globalAlpha = lisse((t - 0.7) / 0.9); ctx.drawImage(silhouette(r.id), -450 / 1.9, -860 / 1.9, 900 / 1.9, 900 / 1.9); ctx.globalAlpha = 1;
      const v = lisse((t - 0.35) / 0.25); for (const [x, y] of DIEUX[r.id].yeux) { const D = DIEUX[r.id], X = (x - D.pied[0]) * D.k, Y = (y - D.pied[1]) * D.k; halo(ctx, X, Y, 16, D.oeil, v, 7); halo(ctx, X, Y, 6, '#ffffff', v, 2.4); }
    } else { const N = NUIT[0], pris = lisse((n - 1.5) / 0.9); halo(ctx, 0, -150, 200, F.lueur, 0.35); if (pris > 0) { halo(ctx, 0, -120, 210, N, 0.4 * pris); flammes(ctx, t, 96, 260, N, 0.5 * pris, 9); fumee(ctx, t, 120, pris); } // il arrive en pleine lumière, puis l'ombre le prend
      if (!dessineDieu(ctx, r.id, { t, u: n < 0.9 ? -0.35 + n * 0.75 : null, ombre: pris, aura: N })) dessineBoss(ctx, r.id, { t, leger: true }); autour(ctx, r.id, t, 1, r.id === 'seraphin' ? (n < 0.6 ? 0 : null) : null); braises(ctx, t, 26, 380, 340, 1, F.grain); }
    ctx.restore();
    if (!apres) for (let i = 0; i < 18; i++) { const z = (t * 1.3 + i * 0.37) % 1, a = i * 2.4, d = 420 * (1 - z); halo(ctx, ex + Math.cos(a) * d, ey + Math.sin(a) * d, 8, MI, z * q); }
    if (!apres) voile(lisse((t - ECLAT + 0.35) / 0.35) * 0.6, CL);
    else {
      if (n < 0.9) { ctx.globalAlpha = 1 - n / 0.9; ctx.lineWidth = 16 * (1 - n / 0.9); ctx.strokeStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(ex, ey, 100 + 620 * lisse(n / 0.9), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
      ctx.save(); ctx.translate(CX, H); plumes(ctx, t + 9, 6, W, H, 92, 0.95, 40, F.chute); ctx.restore();
      if (!S.reglages.calme) voile(1 - n / 0.4, '#ffffff');
      const a = lisse((n - 1.3) / 0.25), z = 1.4 - 0.4 * a;
      const bas = ctx.createLinearGradient(0, 730, 0, 820); bas.addColorStop(0, '#07040f00'); bas.addColorStop(1, '#07040fe0');
      ctx.globalAlpha = a; ctx.fillStyle = bas; ctx.fillRect(0, 730, W, 230);
      txt('OMBRE MYTHIQUE', CX, 92, 26, CL, 'center', 900);
      ctx.save(); ctx.translate(CX, 838); ctx.scale(z, z); txtBord(e.nom, 0, 0, e.nom.length > 16 ? 44 : 52, CL); ctx.restore();
      txt(e.titre, CX, 884, 24, '#ffffff', 'center', 700, 500);
      ctx.globalAlpha = 1;
    }
    voile(1 - t / 0.3); voile((t - DUREE_MYTHE + 0.3) / 0.3);
  }
  return { arrivee, prepare: () => bossPrets };
}
