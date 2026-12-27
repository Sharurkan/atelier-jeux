// Fabrique les tenues 0 à 6 à partir de l'illustration du roi (tenue 7) : pièces retirées et matières recolorées.
// Provisoire : chaque fichier assets/tenues/N-corps.webp peut être remplacé par une vraie illustration.
// Usage : node games/roi-des-ombres/outils/tenues.mjs
import sharp from 'sharp';
const A = new URL('../assets/', import.meta.url).pathname;
const lit = (f) => sharp(A + f).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { data: corps, info } = await lit('roi-corps.webp');
const { data: epee } = await lit('roi-epee.webp');
const W = info.width;
const H = info.height;
const dans = (P, x, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i]; const [c, d] = P[j]; if ((b > y) !== (d > y) && x < ((c - a) * (y - b)) / (d - b) + a) r = !r; } return r; };
const PIECES = {
  couronne: [[290, 0], [420, 0], [420, 92], [398, 95], [360, 93], [322, 98], [300, 98]],
  cape: [[0, 330], [160, 345], [225, 306], [268, 268], [266, 330], [256, 380], [246, 440], [236, 462], [185, 545], [120, 610], [0, 650]],
  meches: [[90, 175], [190, 175], [250, 196], [306, 192], [300, 212], [272, 240], [262, 286], [236, 314], [165, 360], [90, 350]],
  nuque: [[398, 120], [418, 125], [436, 166], [416, 186], [402, 214], [396, 180]],
  cornes: [[484, 110], [560, 110], [560, 300], [528, 296], [523, 262], [519, 226], [508, 196], [488, 186]],
};
// tissu, métal, accent (ancien rouge), cheveux : couleurs ; sans : pièces retirées ; clair : tissu éclairci ; lame : acier de l'épée
const TENUES = [
  { tissu: [122, 108, 94], metal: [116, 92, 70], accent: [70, 56, 48], sans: ['couronne', 'cape', 'meches', 'cornes'], clair: 0.62, mat: 0.3, lame: [138, 104, 84] },
  { tissu: [92, 116, 92], metal: [142, 106, 70], accent: [54, 92, 66], sans: ['couronne', 'cape', 'meches', 'cornes'], clair: 0.5, mat: 0.7, lame: [168, 182, 172] },
  { tissu: [72, 102, 146], metal: [150, 170, 192], accent: [62, 150, 232], sans: ['couronne', 'cape', 'cornes'], clair: 0.42, mat: 0.85, lame: [168, 206, 240] },
  { tissu: [96, 112, 172], metal: [212, 226, 250], accent: [120, 178, 255], sans: ['couronne', 'cornes'], clair: 0.4, mat: 1, lame: [196, 216, 255], cheveux: [196, 208, 236] },
  { tissu: [72, 54, 108], metal: [168, 128, 232], accent: [168, 82, 255], sans: ['couronne'], clair: 0.3, mat: 1, lame: [206, 178, 255] },
  { tissu: [138, 26, 44], metal: [214, 214, 226], accent: [255, 66, 86], sans: ['couronne'], clair: 0.34, mat: 1, lame: [255, 206, 206], cheveux: [226, 222, 234] },
  { tissu: [40, 30, 70], metal: [232, 190, 104], accent: [156, 84, 255], sans: ['couronne'], clair: 0.18, mat: 1, lame: [214, 190, 255] },
];
const borne = (v) => Math.max(0, Math.min(255, v));
function recolore(src, T, estEpee) {
  const o = Buffer.from(src);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
    if (!o[i + 3]) continue;
    if (!estEpee && T.sans.some((p) => dans(PIECES[p], x, y))) { o[i + 3] = 0; continue; }
    const [r, v, b] = [o[i], o[i + 1], o[i + 2]];
    const l = 0.3 * r + 0.59 * v + 0.11 * b;
    const visage = !estEpee && x > 326 && x < 402 && y > 100 && y < 200;
    const rouge = r > 40 && v < r * 0.55 && b < r * 0.62;
    if (visage && !rouge && r > 95) continue; // peau
    const tete = !estEpee && ((y < 172 && x > 296 && x < 412) || dans(PIECES.meches, x, y) || dans(PIECES.nuque, x, y) || (x > 368 && x < 398 && y > 190 && y < 278 && rouge));
    let c;
    let k;
    if (rouge && r < 125 && y > 590 && !estEpee) { c = T.tissu; k = T.clair * 0.62 + (l / 135) * T.mat; } // doublure de l'ourlet
    else if (rouge) { c = T.accent; k = (r / 255) * 1.05; if (tete && T.cheveux) { c = T.cheveux; k = r / 300; } }
    else if (!estEpee && !tete && r > 46 && r > b * 1.22 && v > r * 0.55) { c = T.metal; k = (l / 175) * (0.65 + 0.35 * T.mat); }
    else if (tete) { if (!T.cheveux) continue; c = T.cheveux; k = 0.42 + l / 120; }
    else if (estEpee) { c = T.lame; k = r > b * 1.25 ? l / 210 : l / 225; }
    else { c = T.tissu; k = T.clair + (l / 135) * T.mat; }
    for (let n = 0; n < 3; n++) o[i + n] = borne(c[n] * k);
  }
  return o;
}
// Sans la couronne, il manque le haut du crâne : des cheveux redessinés dessous.
const crane = (T) => {
  const [r, v, b] = T.cheveux ?? [20, 17, 22];
  const f = (k) => `rgb(${[r, v, b].map((n) => Math.round(borne(n * k))).join()})`;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><path d="M308 124 L302 112 L311 104 C309 94 312 84 320 77 L316 69 L329 70 C339 61 350 58 360 58 L372 53 L373 60 C391 64 404 76 408 92 L415 97 L410 104 L413 126 Z" fill="${f(T.cheveux ? 0.62 : 1)}"/><path d="M330 98 C334 80 344 70 358 66 M352 96 C356 80 366 72 378 70 M378 98 C384 86 392 80 398 82" stroke="${f(T.cheveux ? 0.95 : 2.2)}" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>`);
};
const raw = { raw: { width: W, height: H, channels: 4 } };
const planche = [];
for (const [i, T] of TENUES.entries()) {
  const c = await sharp(recolore(corps, T), raw).png().toBuffer();
  const e = await sharp(recolore(epee, T, true), raw).png().toBuffer();
  const entier = await sharp({ create: { width: W, height: H, channels: 4, background: '#0000' } }).composite([{ input: crane(T) }, { input: c }]).png().toBuffer();
  await sharp(entier).webp({ quality: 86, alphaQuality: 92 }).toFile(`${A}tenues/${i}-corps.webp`);
  await sharp(e).webp({ quality: 86, alphaQuality: 92 }).toFile(`${A}tenues/${i}-epee.webp`);
  planche.push({ input: await sharp(await sharp(entier).composite([{ input: e }]).png().toBuffer()).resize(380).png().toBuffer(), left: (i % 4) * 380, top: Math.floor(i / 4) * 555 });
}
if (process.argv[2]) await sharp({ create: { width: 1520, height: 1110, channels: 4, background: '#54628c' } }).composite(planche).png().toFile(process.argv[2]);
