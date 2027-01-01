// Le roi : illustration en deux calques (corps, épée) animée par le code.
// Même repère que l'ancien dessin : origine aux pieds, regard vers la droite, yeux à y = -205.
import { halo, flammes } from './trait.js';
import { filme, corpsFilme, aUnFilm, chauffe } from './heros-film.js';
import { accorde } from './lumiere.js';
import { fxRng } from '@kit/index.js';
import { seme } from './theatre.js';
import { coupArticule, courseArticulee, prepare, garde, appel, poseCoup, main as mainDe, mainGauche, attache, CADRE, PRISE, tient, prise as priseDe, pointe, oublie } from './articule.js';
import { enMain, arme as armeDe, poseArme } from './objets.js';
import { auraArme } from './auras.js';
import urlTronc from './assets/roi-tronc.webp';
import urlMembre from './assets/roi-membre.webp';
import urlLoin from './assets/roi-loin.webp';
import urlCorps from './assets/roi-corps.webp';
import urlEpee from './assets/roi-epee.webp';
const urls = import.meta.glob('./assets/tenues/*.webp', { eager: true, import: 'default', query: '?url' });

const charge = (u) => { const i = new Image(); i.src = u; return i; };
// Une tenue par rang, du sans-grade (0) au roi (7). feu : couleur des lueurs, f : leur force, lame : taille de l'épée.
const FEUX = [['#000000', 0, 1], ['#4fae72', 0.15, 1], ['#3fb0ff', 0.45, 1], ['#8fc4ff', 0.6, 1], ['#a44dff', 0.75, 1], ['#ff3f5f', 0.9, 1], ['#9a4dff', 1, 1], ['#ff3226', 1, 1]];
// Réglages propres à une illustration. souple : à gauche de cette colonne, cape et cheveux flottent. main : prise de l'épée, main droite. poing : contour de la main, redessinée par-dessus l'épée. poing2 : la gauche, sur la poignée quand il frappe à deux mains (ou sur sa dague), autour de main2. lueurs : halos de l'arme (x, y, rayon). yeux : halos du regard.
const ROI = { souple: 262, main: [486, 538], poing: [[520, 478], [463, 478], [475, 496], [488, 510], [493, 540], [520, 556]], main2: [346, 538], poing2: [[380, 478], [323, 478], [310, 520], [312, 548], [338, 578], [366, 570], [386, 550]], lueurs: [[433, 587, 75], [110, 925, 120]], yeux: [[369, 133, 26], [339, 143, 20]] };
const COUPE = {
  0: { souple: 0, main: [431, 585], poing: [[418, 544], [426, 571], [425, 582], [426, 596], [423, 608], [443, 615], [461, 595], [464, 582], [446, 583], [439, 578], [449, 562]], main2: [302, 622], poing2: [[263, 583], [288, 609], [293, 622], [303, 638], [306, 653], [333, 649], [342, 616], [337, 600], [318, 611], [307, 610], [309, 586]], lueurs: [], yeux: [] },
  1: { souple: 0, main: [428, 574], poing: [[419, 534], [424, 561], [422, 571], [421, 584], [416, 594], [437, 602], [460, 586], [466, 573], [445, 574], [438, 568], [451, 553]], main2: [290, 616], poing2: [[250, 581], [276, 605], [282, 618], [291, 632], [293, 646], [321, 639], [333, 604], [330, 586], [308, 603], [296, 602], [298, 576]], lueurs: [[400, 603, 60], [333, 708, 70]], yeux: [] },
  2: { souple: 0, main: [428, 543], poing: [[418, 496], [424, 527], [422, 541], [421, 556], [416, 569], [438, 576], [461, 554], [467, 538], [445, 541], [438, 534], [452, 516]], lueurs: [[396, 564, 60], [258, 792, 95]], yeux: [[381, 143, 18]] },
  3: { souple: 0, main: [509, 565], poing: [[490, 523], [475, 542], [476, 559], [489, 570], [496, 586], [509, 594], [524, 580], [536, 567], [540, 547], [531, 528]], lueurs: [[477, 587, 65], [337, 822, 105]], yeux: [[379, 126, 20]] },
  4: { souple: 0, main: [510, 561], poing: [[490, 519], [475, 538], [477, 554], [490, 566], [497, 582], [510, 590], [525, 576], [537, 563], [541, 543], [533, 523]], main2: [286, 579], poing2: [[257, 547], [276, 569], [280, 580], [286, 592], [288, 605], [309, 601], [317, 573], [314, 557], [298, 570], [290, 568], [292, 547]], lueurs: [[479, 587, 60], [394, 712, 85]], yeux: [[368, 119, 22]] },
  5: { souple: 250, main: [511, 557], poing: [[491, 514], [476, 534], [477, 550], [491, 562], [497, 578], [511, 586], [526, 572], [538, 559], [542, 538], [534, 519]], lueurs: [[488, 583, 50], [346, 802, 105]], yeux: [[383, 108, 22]] },
  6: { yeux: [[370, 141, 21]] },
};
// Trois tenues n'avaient pas de main gauche à redessiner : la même main que le Chasseur nocturne, à sa place.
for (const [i, x, y] of [[2, 290, 591], [3, 287, 583], [5, 285, 575]]) { COUPE[i].main2 = [x, y]; COUPE[i].poing2 = COUPE[4].poing2.map(([a, b]) => [a + x - COUPE[4].main2[0], b + y - COUPE[4].main2[1]]); }
const ROIS = FEUX.map(([feu, f, lame], i) => ({
  feu, f, lame, ...ROI, ...COUPE[i],
  corps: charge(i < 7 ? urls[`./assets/tenues/${i}-corps.webp`] : urlCorps),
  tronc: charge(i < 7 ? urls[`./assets/tenues/${i}-tronc.webp`] : urlTronc), membre: charge(i < 7 ? urls[`./assets/tenues/${i}-membre.webp`] : urlMembre), loin: charge(i < 7 ? urls[`./assets/tenues/${i}-loin.webp`] : urlLoin), // le corps sans ses bras, le droit, le gauche : articule.js
  epee: charge(i < 7 ? urls[`./assets/tenues/${i}-epee.webp`] : urlEpee),
  ...(PRISE[i] === 'dagues' && { dague: charge(urls[`./assets/tenues/${i}-dague.webp`]) }),
}));
export const roiPret = Promise.all(ROIS.flatMap((r) => [r.corps, r.epee, r.tronc, r.membre, r.loin, r.dague].filter(Boolean).map((im) => im.decode())));

// Cheveux d'argent : le rival porte les tenues du héros, il ne doit pas avoir l'air de son jumeau. Fait une fois par tenue.
const argents = new Map();
function argente(img) {
  let c = argents.get(img);
  if (c) return c;
  c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const L = c.width, H = 180, d = g.getImageData(0, 0, L, H), p = d.data, somb = new Uint8Array(L * H);
  for (let i = 0; i < L * H; i++) { const k = i * 4; somb[i] = p[k + 3] > 200 && p[k] - p[k + 2] < 9 && 0.3 * p[k] + 0.59 * p[k + 1] + 0.11 * p[k + 2] < 105 ? 1 : 0; }
  for (let y = 3; y < H - 3; y++) for (let x = 3; x < L - 3; x++) {
    const i = y * L + x, k = i * 4;
    if (!somb[i] || x > 462 || (y > 112 && x > 438) || (y > 154 && x < 400)) continue; // la peau, l'habit (col, pointes d'épaule) et l'ombre du menton restent
    let n = 0; // part de cheveux autour : les traits fins et le contour restent à l'encre
    for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) n += somb[i + b * L + a];
    const q = doux(Math.min(1, Math.max(0, (n / 49 - 0.55) / 0.33)));
    const l = 0.3 * p[k] + 0.59 * p[k + 1] + 0.11 * p[k + 2], v = 74 + l * 2.7;
    p[k] += (Math.min(246, v) - p[k]) * q; p[k + 1] += (Math.min(248, v * 1.03) - p[k + 1]) * q; p[k + 2] += (Math.min(255, v * 1.2) - p[k + 2]) * q;
  }
  g.putImageData(d, 0, 0);
  argents.set(img, c);
  return c;
}

const K = 0.24; // pixels de l'image → unités du jeu
const PX = 420; // milieu des pieds dans l'image
const PY = 992;


const braises = Array.from({ length: 12 }, () => ({ x: fxRng.range(-70, 90), v: fxRng.range(0.25, 0.6), d: fxRng.range(0, 1), r: fxRng.range(2, 5) }));

const doux = (k) => k * k * (3 - 2 * k);
/** Élan du coup : [armé 0..1, frappe 0..1]. Il se ramasse, se jette, tient la pose, puis revient. L'impact (logique.js) tombe à k = 0,38. */
function geste(k) {
  if (k < 0) return [0, 0];
  if (k < 0.26) return [doux(k / 0.26), 0];
  if (k < 0.38) { const q = doux((k - 0.26) / 0.12); return [1 - q, q]; }
  return [0, k < 0.56 ? 1 : 1 - doux((k - 0.56) / 0.44)];
}
/** Avancée du héros pendant un coup, de -0,14 (il prend son élan) à 1. */
export const elan = (k) => { const [a, b] = geste(k); return b - a * 0.14; };

// Silhouette d'une seule couleur, et personnage cerné de lumière pour le détacher du décor : faits une fois par image.
const silhouettes = new WeakMap(), cernes = new WeakMap();
const toile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function silhouette(img, coul) {
  let s = silhouettes.get(img);
  if (s?.coul === coul) return s;
  s = toile(img.width, img.height); s.coul = coul;
  const g = s.getContext('2d');
  g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = coul; g.fillRect(0, 0, s.width, s.height);
  silhouettes.set(img, s);
  return s;
}
function cerne(img, coul) {
  let s = cernes.get(img);
  if (s?.coul === coul) return s;
  s = toile(img.width, img.height); s.coul = coul;
  const g = s.getContext('2d');
  const net = silhouette(img, coul);
  for (const [r, a] of [[20, 0.05], [13, 0.09], [7, 0.5]]) { g.globalAlpha = a; for (let i = 0; i < 16; i++) g.drawImage(net, Math.cos(i * Math.PI / 8) * r, Math.sin(i * Math.PI / 8) * r); }
  g.globalAlpha = 1; g.drawImage(img, 0, 0);
  cernes.set(img, s);
  return s;
}
const CERNES = ['#c9d6f2', '#b9f0d2', '#b5dcff', '#cfe4ff', '#cf9dff', '#ff9aa6', '#c79bff', '#ff7a7a'];

// La cape ondule par colonnes. Chacune déborde sur la suivante : bord à bord, les colonnes réduites laissaient des rayures.
function cape(c, img, L, pas, dy) {
  for (let x = 0; x < L; x += pas) { const l = Math.min(pas + 5, L + 2 - x); c.drawImage(img, x, 0, l, 700, x, dy(x), l, 700); }
}

/** Traînée de la lame : elle suit le vrai trajet de la pointe, main comprise. */
function trainee(c, k, mainDe, coul, debut = 0.28, arme = null, t = 0) { // mainDe : où est la main à l'instant k du coup
  const fin = Math.max(0, (k - debut - 0.16) / 0.18);
  if (arme?.type && k > debut + 0.05 && k < debut + 0.5) seme(c, arme.type, arme.coul, (k - debut - 0.05) / 0.45, (q, r) => { const m = mainDe(debut + Math.min(0.17, k - debut) * q); return [m.x + m.X * r, m.y + m.Y * r]; }, t);
  if (k < debut + 0.01 || fin >= 1) return;
  const k1 = Math.min(k, debut + 0.18), k0 = debut + 0.16 * fin, N = 36;
  const mode = c.globalCompositeOperation, alpha = c.globalAlpha;
  const point = (q, r) => { const m = mainDe(k0 + (k1 - k0) * q); c.lineTo(m.x + m.X * r, m.y + m.Y * r); };
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 2; i++) { // la couleur, puis le fil blanc
    c.beginPath();
    for (let j = 0; j <= N; j++) point(j / N, 1.02);
    for (let j = N; j >= 0; j--) point(j / N, 1.02 - (i ? 0.05 : 0.6) * Math.sin((j / N) * Math.PI / 2));
    c.closePath();
    c.globalAlpha = alpha * (1 - fin) * (i ? 0.8 : 0.34);
    c.fillStyle = i ? '#ffffff' : coul;
    c.fill();
  }
  c.globalAlpha = alpha; c.globalCompositeOperation = mode;
}

// Son regard s'allume avec la jauge de Technique. Pleine : une traînée de lumière flotte derrière ses yeux.
const REGARD = { 0: [[359, 223, 17]], 1: [[357, 200, 17]] }; // tenues sans lueur au départ
/** Où sont ses yeux, dans le repère du héros : [x, y]. Chaque tenue a sa hauteur. */
export const yeuxDe = (n) => { const [x, z] = (REGARD[n] ?? ROIS[n].yeux)[0]; return [(PX - x) * K, (z - PY) * K]; };
function regard(c, charge, n, p, coul, t, course) {
  const q = Math.min(1, (charge - 0.25) / 0.75);
  const plein = charge >= 1;
  const mode = c.globalCompositeOperation, alpha = c.globalAlpha;
  c.globalCompositeOperation = 'lighter';
  (REGARD[n] ?? ROIS[n].yeux).forEach(([x0, z0, l], i) => {
    const [x, z] = p ? placeDe(p, n, [x0, z0]) : [x0, z0];
    const a = i ? 0.7 : 1;
    halo(c, x, z, l * (1 + q * 1.3), coul, a * q * (0.75 + 0.2 * Math.sin(t * 5)), l * (0.6 + q * 0.5));
    halo(c, x, z, l * 0.55, '#ffffff', a * q * 0.9, l * 0.3);
    const L = (plein ? 175 : 85 * Math.max(0, q - 0.35)) * (1 + course * 0.4) * a; // l'image regarde à gauche : la traînée part à droite
    if (L < 6) return;
    const onde = (u) => z - 46 * u * u + Math.sin(t * 7 - u * 5.5 + i) * 17 * u;
    for (let k = 0; k < 3; k++) { // deux voiles de couleur, puis un cœur blanc plus court
      const e = [13, 7, 3][k] * (plein ? 1.2 : 0.85), l2 = L * [0.72, 1, 0.42][k];
      c.globalAlpha = alpha * a * [0.28, 0.6, 0.9][k];
      c.fillStyle = k === 2 ? '#ffffff' : coul;
      c.beginPath(); c.moveTo(x - e * 0.8, z);
      for (let m = 0; m <= 10; m++) { const u = m / 10; c.lineTo(x + l2 * u, onde(u * l2 / L) - e * (1 - u) ** 0.7); }
      for (let m = 9; m >= 0; m--) { const u = m / 10; c.lineTo(x + l2 * u, onde(u * l2 / L) + e * 0.7 * (1 - u) ** 1.3); }
      c.closePath(); c.fill();
    }
  });
  c.globalAlpha = alpha; c.globalCompositeOperation = mode;
}

/** L'arme choisie, à la lumière du lieu. */
const lameDe = (c, a, scene) => poseArme(c, a, a.taille, scene ? accorde(a.img, true, 0.5) : a.img);

/** La voie sombre : le Général brûle en violet, le roi en rouge, et des langues noires montent derrière eux. */
const AURAS_SOMBRES = { 6: '#8a35ff', 7: '#ff1f38' };
export const AURA_ROI = AURAS_SOMBRES[7];
let fumeeNoire = null; // langue vaporeuse, peinte une fois : large et douce en bas, effilée en haut
function langueNoire() {
  if (fumeeNoire) return fumeeNoire;
  fumeeNoire = toile(80, 200);
  const g = fumeeNoire.getContext('2d');
  for (let i = 0; i < 70; i++) {
    const k = i / 69, r = 4 + 27 * (1 - k) ** 1.2 * Math.min(1, k * 6 + 0.3), x = 40 + Math.sin(k * 6.2) * 11 * k, y = 164 - k * 156, d = g.createRadialGradient(x, y, 0, x, y, r);
    d.addColorStop(0, '#07020a'); d.addColorStop(1, '#07020a00');
    g.globalAlpha = 0.2 * (1.1 - k * 0.6); g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return fumeeNoire;
}
function noires(c, t) {
  const a = c.globalAlpha, s = langueNoire();
  for (let i = 0; i < 11; i++) {
    const k = (t * (0.5 + (i % 3) * 0.12) + i * 0.377) % 1, v = Math.sin(k * Math.PI), l = (20 + (i % 3) * 6) * (0.6 + 0.4 * v) * (i % 2 ? 1 : -1), h = (95 + (i * 37) % 50) * (0.5 + 0.5 * v);
    c.globalAlpha = a * 0.75 * v;
    c.save(); c.translate(Math.sin(i * 2.4) * 74 * (1 - k * 0.3) + Math.sin(t * 2.4 + i) * 5, -k * 135); c.scale(l / 40, 1);
    c.drawImage(s, -40, -h * 0.84, 80, h); c.restore();
  }
  c.globalAlpha = a;
}
/** Couleur d'aura d'une tenue : celle de son rang, sauf pour les deux dernières. */
const placeDe = (p, n, q) => (p.ecart ? [q[0] + p.ecart[0], q[1] + p.ecart[1]] : attache(p, n, q)); // un point de la tête ou du buste, pendant un geste
export const auraTenue = (i, rang) => AURAS_SOMBRES[i] ?? rang[i];

// Les ailes du roi : peintes une fois, elles s'ouvrent quand sa Technique est prête.
let voile = null;
function aile() {
  if (voile) return voile;
  voile = toile(470, 520);
  const g = voile.getContext('2d'); g.translate(20, 370); g.lineJoin = g.lineCap = 'round';
  const poignet = [128, -196], bouts = [[250, -350], [392, -262], [432, -120], [386, 16], [270, 112]];
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(26, -140, ...poignet); g.quadraticCurveTo(176, -300, ...bouts[0]);
  for (let i = 1; i < bouts.length; i++) { const [a, b] = bouts[i - 1], [x, y] = bouts[i]; g.quadraticCurveTo((a + x) / 2 + (poignet[0] - (a + x) / 2) * 0.34, (b + y) / 2 + (poignet[1] - (b + y) / 2) * 0.34, x, y); }
  g.quadraticCurveTo(120, 60, 0, 60); g.closePath();
  const d = g.createRadialGradient(...poignet, 30, ...poignet, 330);
  d.addColorStop(0, '#0a0308'); d.addColorStop(0.55, '#1f040c'); d.addColorStop(1, '#7a0a1c');
  g.shadowColor = AURA_ROI; g.shadowBlur = 16; g.fillStyle = d; g.fill(); g.shadowBlur = 0;
  g.lineWidth = 9; g.strokeStyle = '#0a0308'; g.stroke(); g.lineWidth = 3; g.strokeStyle = AURA_ROI; g.stroke();
  const os = (l, coul) => { g.strokeStyle = coul; for (const [x, y] of bouts) { g.lineWidth = l * 0.6; g.beginPath(); g.moveTo(...poignet); g.quadraticCurveTo((poignet[0] + x) / 2 + 12, (poignet[1] + y) / 2 - 22, x, y); g.stroke(); } g.lineWidth = l; g.beginPath(); g.moveTo(0, 14); g.quadraticCurveTo(26, -120, ...poignet); g.stroke(); };
  os(20, '#0a0308'); os(5, '#a3162c');
  g.beginPath(); g.moveTo(112, -190); g.quadraticCurveTo(96, -238, 126, -262); g.quadraticCurveTo(128, -226, 144, -200); g.closePath(); g.fillStyle = '#0a0308'; g.fill(); g.lineWidth = 3; g.strokeStyle = AURA_ROI; g.stroke(); // la griffe
  return voile;
}
/** e : ouverture, 0 à 1. (x, y) : entre ses épaules, dans l'image. */
function ailes(c, x, y, e, t) {
  const alpha = c.globalAlpha, bat = Math.sin(t * 2.6) * 0.07;
  c.globalAlpha = alpha * Math.min(1, e * 2.5);
  for (const s of [-1, 1]) {
    c.save(); c.translate(x + s * 14, y); c.scale(s * (0.3 + 1.35 * e) * (s > 0 ? 1 : 0.88), 0.8 + 0.8 * e); c.rotate((1 - e) * 1.1 + bat);
    c.drawImage(aile(), -20, -370); c.restore();
  }
  c.globalAlpha = alpha;
}
/** L'arme plantée fend le sol : des fissures rougeoient autour de la pointe. */
function fissures(c, x, y, k, coul, t) {
  const alpha = c.globalAlpha;
  halo(c, x, y, 190 * k, coul, 0.75 + 0.15 * Math.sin(t * 3), 50 * k);
  c.lineJoin = 'bevel';
  for (const [l, q, a] of [[13, '#07030a', 0.8], [6, coul, 0.95], [2, '#ffffff', 0.7]]) {
    c.lineWidth = l; c.strokeStyle = q; c.globalAlpha = alpha * a * k; c.beginPath();
    for (let i = 0; i < 7; i++) { const b = i * 0.9 + 0.35, r = (90 + (i * 53) % 80) * k; c.moveTo(x, y); c.lineTo(x + Math.cos(b + 0.22) * r * 0.45, y + Math.sin(b + 0.22) * r * 0.13); c.lineTo(x + Math.cos(b - 0.1) * r * 0.7, y + Math.sin(b - 0.1) * r * 0.2); c.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r * 0.29); }
    c.stroke();
  }
  c.globalAlpha = alpha;
}

/** L'arme et son aura : une part derrière la lame, une part devant. angle : celui de la lame à l'écran. */
const vie = { t: 0, frappe: 0, calme: false, eveil: false, feu: 0 };
function armee(c, a, o, angle, frappe) {
  vie.t = o.t; vie.frappe = frappe; vie.calme = enMain.calme; vie.eveil = !o.argent && o.tenue !== undefined && enMain.eveil; vie.feu = o.plante ?? 0;
  auraArme(c, a, angle, false, vie);
  lameDe(c, a, o.scene);
  auraArme(c, a, angle, true, vie);
}

/** Écran titre : prépare le héros du combat, avec l'arme qu'il porte. */
export const chauffeRoi = (n, id) => chauffe(n, CERNES[n], { paire: armeDe(id)?.prise === 'dagues' });

/** o : { tenue (0..7), charge (jauge de Technique, 0..1), t, k (coup 0..1 ou <0), combo, course (0..1), aura (couleur), lueur, fin (grand affichage), argent (cheveux du rival), assis (sur son trône, épée plantée devant lui), jambes (image des jambes pliées), net (gros plan : l'illustration, plus nette que le film) } */
export function dessineRoi(c, o) {
  const { t, k, course = 0, aura = null } = o;
  const { feu, f, lame, souple: SOUPLE, main: MAIN, poing, main2, poing2, lueurs, yeux, ...im } = ROIS[o.tenue ?? 7];
  const nu = o.scene ? accorde(im.corps, true) : o.argent ? argente(im.corps) : im.corps; // en combat, il prend la lumière du lieu
  const corps = o.scene ? cerne(nu, CERNES[o.tenue ?? 7]) : nu;
  const n = o.tenue ?? 7;
  // Il tient l'arme choisie, le rival la sienne. Le roi des légendes porte l'épée du seigneur démon ; les vignettes de tenue gardent celle de l'illustration.
  const porte = o.argent ? armeDe('rival') : o.sienne ? null : armeDe(o.tenue === undefined ? 'dernier' : enMain.id);
  tient(porte);
  const paire = porte ? porte.prise === 'dagues' : !!im.dague;
  // En mouvement, le corps articulé remplace l'illustration : buste, jambes, épaule et coude jouent (articule.js)
  let geste = null;
  const genre = { fin: !!o.fin, paire, rival: !!o.argent, appel: !!o.appel };
  const film = (o.scene || o.argent || o.fin) && !o.assis && !o.net && porte ? filme(n, CERNES[n], k, o.combo ?? 0, course, t, genre) : null; // une vraie animation : combat, « Lève-toi », rival, grands écrans
  if (film && !o.fin) oublie(n, !o.argent);
  if (!film && !o.assis && !o.fin && (k >= 0 || course > 0 || o.scene || o.appel) && !(porte && aUnFilm(n, genre))) { // son film arrive : l'illustration suffit en attendant, calculer ces gestes figeait le début du combat
    const traite = (img) => (o.scene ? accorde(img, true) : o.argent ? argente(img) : img), q = [n, traite(im.tronc), traite(im.membre), traite(im.loin), o.scene ? CERNES[n] : null];
    if (o.appel) geste = appel(...q);
    else if (k >= 0) geste = coupArticule(...q, o.combo ?? 0, k);
    else if (course > 0) geste = courseArticulee(...q, t);
    else if (n < 2 && o.scene && priseDe(n) !== 'dagues') geste = garde(...q);
    if (k < 0 && !course && !o.argent && !aUnFilm(n, genre)) prepare(...q);
  }
  const p = film ? film.pose : geste?.p, prise = film ? { ...film.main(porte.long), repos: Math.atan2(pointe(n)[1] - MAIN[1], pointe(n)[0] - MAIN[0]) } : p ? mainDe(p, n) : null;
  const plante = (!p || (film && o.fin)) && !o.assis && porte && porte.long > 340 ? o.plante ?? 0 : 0; // une dague ne touche pas le sol : seules ses flammes grandissent
  const epee = porte ? null : o.scene ? accorde(im.epee, true, 0.5) : im.epee;
  const frappe = k >= 0 ? Math.sin(Math.min(1, k * 1.4) * Math.PI) : 0;
  if (aura) {
    halo(c, 0, -120, 125, aura, 0.4 + 0.06 * Math.sin(t * 2.2), 160);
    c.save(); c.translate(-4, 6); if (aura === AURAS_SOMBRES[n]) noires(c, t); flammes(c, t, 62 + 34 * (o.plante ?? 0), 190 + 110 * (o.plante ?? 0), aura, 0.3 + 0.12 * (o.plante ?? 0), 9); if (o.aura2) { c.translate(10, 0); flammes(c, t + 1.7, 52, 160, o.aura2, 0.34, 7); } c.restore();
  }
  c.save();
  c.scale(-K, K * (1 + Math.sin(t * 2.4) * (p ? 0 : 0.006))); // l'image regarde à gauche
  c.translate(-PX, o.assis ? -869 : -PY);

  if (o.ailes > 0.02) { const [x, y] = p ? placeDe(p, n, [430, 330]) : [430, 330]; ailes(c, x, y, o.ailes, t); }
  // cape et cheveux par colonnes : l'onde grandit vers l'extérieur
  const vent = 1 + course * 1.1 + frappe * 1.2;
  const pas = o.fin ? 2 : 4; // colonnes : plus fines sur les grands écrans du héros
  if (o.assis) {
    // cheveux seulement à gauche : la cape reste derrière le dossier. Puis les jambes pliées.
    for (let x = 60; x < SOUPLE; x += pas) { const e = 1 - x / SOUPLE; c.drawImage(corps, x, 0, Math.min(pas + 1, SOUPLE - x), 330, x, Math.sin(t * 1.6 + x * 0.018) * 10 * e * e, Math.min(pas + 1, SOUPLE - x), 330); }
    c.drawImage(corps, SOUPLE, 0, corps.width - SOUPLE, 530, SOUPLE, 0, corps.width - SOUPLE, 530);
    if (o.jambes) c.drawImage(o.jambes, 408 - 291, 869 + 50 - 623, 582, 623); // outils/heros/assis.mjs, au point près
  } else if (film) corpsFilme(c, film);
  else if (p) {
    if (k > 0.29 && k < 0.6) { // il laisse deux images derrière lui
      const g = c.globalAlpha;
      for (const [d, a] of [[210, 0.12], [105, 0.24]]) { c.globalAlpha = g * a * Math.min(1, (0.6 - k) / 0.15); c.drawImage(geste.img, CADRE[0] + d, CADRE[1], CADRE[2], CADRE[3]); }
      c.globalAlpha = g;
    }
    c.drawImage(geste.img, ...CADRE);
  } else {
  if (SOUPLE) cape(c, corps, SOUPLE, pas, (x) => { const e = 1 - x / SOUPLE; return Math.sin(t * 2.7 + x * 0.021) * 26 * e * e * vent - course * 40 * e * e; });
  if (SOUPLE) c.drawImage(corps, 0, 700, SOUPLE, corps.height - 700, 0, 700, SOUPLE, corps.height - 700);
  c.drawImage(corps, SOUPLE, 0, corps.width - SOUPLE, corps.height, SOUPLE, 0, corps.width - SOUPLE, corps.height);
  }

  const deux = !film && p && poing2 && (p.dm > 0.6 || paire), gauche = film ? film.gauche && { ...film.gauche, repos: Math.atan2(206, -116) } : deux ? mainGauche(p, n) : null;
  const main = (img, m, [x, y], contour) => { // une main par-dessus ce qu'elle tient
    c.save(); if (m) { c.translate(m.x, m.y); c.rotate(m.avant); c.translate(-x, -y); }
    c.beginPath(); for (const [a, b] of contour) c.lineTo(a, b); c.clip();
    c.drawImage(img, 0, 0); c.restore();
  };
  if (paire && !o.assis && (!film || gauche)) { // la dague de la main gauche ; assis, elle est rangée
    if (k >= 0) trainee(c, k, (q) => mainGauche(poseCoup(o.combo ?? 0, q, n), n), porte ? porte.lueur ?? '#dfe8ff' : feu, (o.combo ?? 0) % 3 === 2 ? 0.28 : 0.39, o.arme, t);
    c.save(); c.translate(main2[0], main2[1]);
    if (gauche) { c.translate(gauche.x - main2[0], gauche.y - main2[1]); c.rotate(gauche.axe); if (film) c.scale(gauche.long, 1); c.rotate(-gauche.repos); }
    c.translate(-main2[0], -main2[1]); if (porte) { c.translate(main2[0], main2[1]); c.rotate(gauche ? gauche.repos : Math.atan2(206, -116)); armee(c, porte, o, gauche ? gauche.axe : Math.atan2(206, -116), frappe); } else c.drawImage(o.scene ? accorde(im.dague, true, 0.5) : im.dague, 0, 0); c.restore();
    if (film) corpsFilme(c, film, gauche); else main(nu, gauche, main2, poing2);
  }
  if (k >= 0) trainee(c, k, (q) => mainDe(poseCoup(o.combo ?? 0, q, n), n), o.arme?.type ? o.arme.coul : porte ? porte.lueur ?? '#dfe8ff' : f ? feu : '#dfe8ff', 0.28, o.arme, t);
  // épée, puis la main par-dessus
  if (plante > 0.02) fissures(c, prise ? prise.x : MAIN[0], PY - 6, plante, aura ?? porte.lueur ?? '#dfe8ff', t);
  c.save();
  if (plante > 0.5) { c.beginPath(); c.rect(-900, -900, 2700, 900 + PY - 4); c.clip(); } // la pointe s'enfonce
  c.translate(prise ? prise.x : MAIN[0], prise ? prise.y : MAIN[1]);
  if (prise) { c.rotate(prise.axe); c.scale(prise.long, 1); c.rotate(-prise.repos); } else c.rotate(o.assis ? -0.62 : Math.sin(t * 2.4) * 0.008);
  c.scale(o.assis ? lame * 0.8 : lame, o.assis ? lame * 0.8 : lame);
  if (porte) {
    const [px, py] = pointe(n);
    const a = Math.atan2(py - MAIN[1], px - MAIN[0]);
    const droit = (Math.PI / 2 - (prise ? prise.axe : a)) * plante;
    c.rotate(a + droit);
    armee(c, porte, o, a + droit + (prise ? prise.axe - prise.repos : o.assis ? -0.62 : 0), frappe);
    if (porte.lueur) halo(c, porte.long * (porte.ecart > 60 ? 0.85 : 0.55), 0, porte.long * 0.3, porte.lueur, 0.3 + 0.12 * Math.sin(t * 3.1) + frappe * 0.3);
  } else {
  c.translate(-MAIN[0], -MAIN[1]);
  c.drawImage(epee, 0, 0);
  }
  if (f && !porte) lueurs.forEach(([x, y, l], i) => halo(c, x, y, l, feu, i ? f * (0.35 + 0.2 * Math.sin(t * 2.3 + 1) + frappe * 0.4) : f * (0.55 + 0.25 * Math.sin(t * 3.1))));
  c.restore();
  if (o.assis) { // tout l'avant-bras passe devant les jambes
    c.save(); c.beginPath(); c.rect(0, 425, 706, 300); c.clip();
    c.drawImage(im.membre, 0, 0);
    c.restore();
  } else {
    if (deux && !paire) main(o.scene ? accorde(im.loin, true) : im.loin, gauche, main2, poing2);
    if (film) corpsFilme(c, film, prise); else main(nu, prise, MAIN, poing);
  }

  // regard
  if (o.charge > 0.25) regard(c, o.charge, n, p, n ? feu : '#dfe8ff', t, course);
  const y = f * (0.6 + 0.2 * Math.sin(t * 1.9) + frappe * 0.5 + (o.lueur ?? 0));
  if (f > 0.3) yeux.forEach(([x0, z0, l], i) => { const [x, z] = p ? placeDe(p, n, [x0, z0]) : [x0, z0]; halo(c, x, z, l, feu, i ? y * 0.8 : y, l * 0.54); });
  c.restore();

  if (f > 0.5) for (const b of braises) {
    const q = (t * b.v + b.d) % 1;
    halo(c, b.x + Math.sin(t * 2 + b.d * 9) * 8, -q * 230, b.r, feu, f * Math.sin(q * Math.PI) * 0.9);
  }
}
