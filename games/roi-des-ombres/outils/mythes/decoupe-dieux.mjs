// Découpe les cinq autres dieux : fond uni, ombre au sol et petits décors retirés, voiles et fumées rendus transparents, bras armés mis à part.
// node outils/mythes/decoupe-dieux.mjs <terre|eau|feu|mort|vie> [apercu.png] : écrit assets/mythes/<id>.webp, <id>-bras.webp (et -bras2)
import sharp from 'sharp'; import { fileURLToPath } from 'node:url';
const ICI = fileURLToPath(new URL('.', import.meta.url)), DEST = ICI + '../../assets/mythes/', T = 1024;
const boite = (x0, y0, x1, y1) => `${x0},${y0} ${x1},${y0} ${x1},${y1} ${x0},${y1}`;
// Tout est en pixels de l'image source. efface : à retirer ; ombre : zones où une teinte du fond assombrie est une ombre ; voile : zones translucides (voileGain : force) ; plein : jamais translucide.
// bras : contour de chaque bras armé, et sa boîte [x, y, largeur, hauteur] dans l'image finale de 1024.
const DIEUX = {
  terre: { src: 'terre-1', lune: [386, 165, 122],
    efface: [boite(94, 372, 142, 418), boite(600, 198, 648, 248), boite(810, 346, 860, 394), boite(548, 582, 594, 624), '0,880 100,890 104,925 0,930', '100,905 190,905 190,930 100,930', '490,946 640,946 640,974 490,974', boite(235, 215, 322, 252), boite(500, 145, 545, 162)], ombreMin: .5,
    trous: [['235,190 322,190 316,240 300,262 298,370 235,370', 34], ['440,190 720,190 720,330 480,330', 30], ['735,330 800,330 800,450 735,450', 30], ['680,680 870,600 870,840 700,840', 34], ['240,790 360,790 360,900 240,900', 40], ['90,850 230,850 230,908 90,908', 45], ['676,850 724,850 724,900 676,900', 45]],
    ombre: [boite(0, 860, 974, 974)], voile: ['60,0 215,0 205,205 170,212 130,200 100,120 90,60', '225,370 280,370 278,560 225,560', '478,410 610,440 670,470 700,500 672,520 690,560 650,600 478,600'], plein: [boite(488, 302, 528, 344), boite(703, 370, 752, 416), boite(782, 424, 832, 468), '462,478 500,478 522,560 480,562', '145,115 173,155 160,212 135,190 120,155'], gain: 1.7, fond: (y) => (y > 735 ? 'gd' : ''),
    bras: [{ p: '60,60 110,0 205,0 212,180 204,290 200,376 214,384 218,424 206,428 225,640 258,765 276,925 245,936 222,765 190,560 160,380 120,290 60,200', b: [80, 0, 256, 1024] }] },
  eau: { src: 'eau-2',
    efface: ['0,915 312,930 312,946 437,938 437,918 637,920 648,926 641,950 636,990 0,990', '689,905 1010,905 1010,1010 714,1010 708,965 690,926', boite(350, 780, 372, 806)], bordFlou: 26,
    trous: [['425,20 565,20 565,150 425,150', 21], ['690,220 800,220 800,370 690,370', 34], ['480,600 1010,480 1010,890 480,890', 38]],
    ombre: [], voile: ['80,380 370,395 366,500 366,720 80,720', '290,150 412,190 405,335 290,300', '590,55 1010,55 1010,530 800,500 720,390 700,240 640,190'], plein: ['505,480 560,480 645,635 560,612 505,560', '565,690 640,670 668,720 690,800 700,905 640,930 590,800', '368,380 382,392 374,438 420,448 420,478 372,525 372,572 345,578 235,672 222,740 140,850 0,870 0,760 75,690 140,640 160,680 320,548 318,505 338,420', '690,220 790,220 790,360 690,360'], gain: 2.6, fond: (y) => (y > 548 ? 'gd' : 'g'),
    bras: [{ p: '366,380 384,392 376,438 420,448 420,478 372,525 374,572 340,580 240,668 218,692 222,740 140,850 0,870 0,760 75,690 135,640 160,672 215,640 318,548 316,505 336,420', b: [0, 384, 512, 512] }] },
  feu: { src: 'feu-1', efface: ['40,895 284,890 284,925 40,930', boite(870, 578, 890, 604)], ombre: [boite(0, 893, 974, 974)], voile: [], plein: ['283,920 330,880 380,855 412,870 398,914 372,924 300,925', '590,850 662,850 670,940 657,963 604,963 594,925'], gain: 1, sol: () => true,
    trous: [['375,60 800,30 800,450 640,450 500,250 375,240', 60], ['430,690 750,600 750,870 430,870', 45], ['0,490 150,490 150,790 0,790', 60], ['760,560 974,560 974,860 760,860', 60]],
    bras: [{ p: '308,368 326,370 337,418 368,428 370,452 335,480 350,472 368,480 366,503 330,537 300,575 292,632 262,640 150,785 0,800 0,498 152,498 150,565 232,520 268,500 284,400', b: [0, 384, 512, 512] },
      { p: '598,398 655,350 692,368 692,520 726,520 730,570 832,680 848,560 930,560 974,700 974,860 800,850 756,760 645,630 650,600 620,528 584,496 586,448 640,476 604,424', b: [512, 370, 512, 512] }] },
  mort: { src: 'mort-1', efface: ['660,0 974,0 974,392 762,392 733,368 700,347 690,312 660,308'], ombre: [boite(200, 850, 974, 974)],
    voile: ['350,170 440,130 425,240 405,320 385,480 350,480', '505,160 560,200 640,300 800,430 740,560 640,600 620,640 575,640 560,420 548,300', '640,420 974,420 974,885 860,880 720,850 640,780', '20,240 60,240 90,185 200,115 218,172 115,228 78,300 82,402 20,402'], plein: [], gain: 1.5, bordFlou: 90,
    bras: [{ p: '20,28 290,28 290,368 318,374 326,416 303,420 358,705 392,785 388,842 340,815 330,700 268,422 20,402', b: [16, 0, 512, 1024] }] },
  vie: { src: 'vie-1', efface: [boite(598, 222, 692, 290), '632,428 740,480 740,525 632,525', boite(170, 915, 300, 940)], ombre: [boite(170, 900, 974, 974)], sol: (r, g, b) => b > r + 14,
    trous: [['255,0 560,0 560,240 440,235 255,240', 50], ['325,190 700,190 700,430 480,420 325,280', 50], ['130,200 240,200 240,270 130,270', 50]],
    voile: ['238,340 334,335 330,480 352,560 356,760 238,760', '440,310 475,330 520,440 550,480 640,580 870,600 870,850 715,850 690,720 600,680 500,580 470,500', boite(85, 78, 268, 212), boite(535, 380, 628, 458)], plein: [boite(374, 248, 400, 278), '150,175 180,145 212,175 180,207'], gain: 1.6,
    bras: [{ p: '85,70 268,70 268,240 224,300 224,380 243,390 247,420 224,426 293,915 272,928 258,860 205,427 193,420 193,382 200,378 184,290 85,240', b: [96, 0, 256, 1024] }] },
};
const id = process.argv[2], F = DIEUX[id];
const { data: d, info: { width: W, height: H } } = await sharp(`${ICI}sources/${F.src}.webp`).removeAlpha().raw().toBuffer({ resolveWithObject: true }), N = W * H;
const zone = async (L, flou = 0) => { if (!L.length) return new Uint8Array(N); let s = sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#000"/>${L.map((p) => `<polygon points="${p}" fill="#fff"/>`).join('')}</svg>`)); if (flou) s = s.blur(flou); return s.removeAlpha().extractChannel(0).raw().toBuffer(); };
const [EFF, OMB, VOI, PLE] = await Promise.all([zone(F.efface), zone(F.ombre), zone(F.voile, 5), zone(F.plein)]);

// 1. le fond : une surface lisse (degré 2) ajustée sur ses propres pixels
const base = (x, y) => { const a = x / W - .5, b = y / H - .5; return [1, a, b, a * a, a * b, b * b, b * b * b]; };
function ajuste(px) {
  const n = 7, M = Array.from({ length: n }, () => new Float64Array(n + 3));
  for (const i of px) { const v = base(i % W, i / W | 0); for (let a = 0; a < n; a++) { for (let b = 0; b < n; b++) M[a][b] += v[a] * v[b]; for (let c = 0; c < 3; c++) M[a][n + c] += v[a] * d[i * 3 + c]; } }
  for (let a = 0; a < n; a++) { M[a][a] += 1e-6; let p = a; for (let r = a; r < n; r++) if (Math.abs(M[r][a]) > Math.abs(M[p][a])) p = r; [M[a], M[p]] = [M[p], M[a]]; const q = M[a][a]; for (let c = a; c < n + 3; c++) M[a][c] /= q; for (let r = 0; r < n; r++) if (r !== a) { const k = M[r][a]; if (k) for (let c = a; c < n + 3; c++) M[r][c] -= k * M[a][c]; } }
  return M.map((r) => [r[n], r[n + 1], r[n + 2]]);
}
const B = new Float32Array(N * 3), pose = (K) => { for (let i = 0; i < N; i++) { const v = base(i % W, i / W | 0); for (let c = 0; c < 3; c++) { let s = 0; for (let a = 0; a < 7; a++) s += v[a] * K[a][c]; B[i * 3 + c] = s; } } };
const ecart = (i) => Math.hypot(d[i * 3] - B[i * 3], d[i * 3 + 1] - B[i * 3 + 1], d[i * 3 + 2] - B[i * 3 + 2]);
{ const bord = []; for (let i = 0; i < N; i++) { const x = i % W, y = i / W | 0; if ((x < 14 || x > W - 15 || y < 10) && x > 3 && x < W - 4 && y > 3 && y < H * .85) bord.push(i); }
  const r0 = [0, 1, 2].map((c) => bord.map((i) => d[i * 3 + c]).sort((a, b) => a - b)[bord.length >> 1]);
  pose(ajuste(bord.filter((i) => Math.hypot(...[0, 1, 2].map((c) => d[i * 3 + c] - r0[c])) < 45)));
  for (const s of [34, 24, 18]) { const L = []; for (let i = 0; i < N; i += 5) if (ecart(i) < s) L.push(i); pose(ajuste(L)); } }
if (F.lune) { const [x0, y0, r] = F.lune, L = []; for (let i = 0; i < N; i++) if (Math.hypot(i % W - x0, (i / W | 0) - y0) < r && d[i * 3] > 240 && d[i * 3 + 1] > 228 && d[i * 3 + 2] < d[i * 3] - 6) L.push(i);
  const m = [0, 1, 2].map((c) => L.reduce((s, i) => s + d[i * 3 + c], 0) / L.length); for (let i = 0; i < N; i++) { const q = Math.hypot(i % W - x0, (i / W | 0) - y0), a = Math.max(0, Math.min(1, (r - q) / 14)); for (let c = 0; c < 3; c++) B[i * 3 + c] += (m[c] - B[i * 3 + c]) * a; } }

// 2. ce qui est fond : relié au bord, ou un trou assez grand et vraiment de sa couleur
const lune = (i) => F.lune && Math.hypot(i % W - F.lune[0], (i / W | 0) - F.lune[1]) < F.lune[2] + 16;
const seuil = (i) => (lune(i) ? 34 : 25);
const TROU = new Uint8Array(N); for (const [p, q] of F.trous ?? []) { const m = await zone([p]); for (let i = 0; i < N; i++) if (m[i] > 127 && PLE[i] < 128) TROU[i] = q; }
const rose = [0, 1, 2].map((c) => d[(20 * W + 8) * 3 + c]), LUNE = F.lune && [250, 243, 222];
const dansTrou = (i) => TROU[i] && (ecart(i) < TROU[i] || (id === 'vie' && d[i * 3 + 2] > d[i * 3] + 8) || (F.lune && (Math.hypot(...LUNE.map((v, c) => d[i * 3 + c] - v)) < TROU[i] || Math.hypot(...rose.map((v, c) => d[i * 3 + c] - v)) < TROU[i] * .8)));
const ombre = (i) => { if (OMB[i] < 128 || PLE[i] > 127) return false; if (F.sol?.(d[i * 3], d[i * 3 + 1], d[i * 3 + 2])) return true; const k = [0, 1, 2].map((c) => d[i * 3 + c] / B[i * 3 + c]), m = (k[0] + k[1] + k[2]) / 3; return m > (F.ombreMin ?? .22) && m < 1.05 && Math.max(...k) - Math.min(...k) < .085 + .05 * (1 - m); };
const vide = new Uint8Array(N), cand = new Uint8Array(N); for (let i = 0; i < N; i++) cand[i] = EFF[i] > 127 || ecart(i) < seuil(i) || ombre(i) || i % W < 3 || i % W > W - 4 || i / W < 3 || i / W >= H - 3 ? 1 : 0;
const composante = (s, T0, vu) => { const P = [s]; vu[s] = 1; for (let q = 0; q < P.length; q++) { const i = P[q], x = i % W; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && !vu[j] && T0[j]) { vu[j] = 1; P.push(j); } } return P; };
{ const vu = new Uint8Array(N); for (let s = 0; s < N; s++) if (cand[s] && !vu[s]) { const P = composante(s, cand, vu), bord = P.some((i) => i % W === 0 || i % W === W - 1 || i < W || i >= N - W); let m = 0; for (const i of P) m += ecart(i); if (bord || (P.length > 45 && m / P.length < 15)) for (const i of P) vide[i] = 1; } for (let i = 0; i < N; i++) if (dansTrou(i)) vide[i] = 1; }
// 3. la transparence : nette au bord d'une forme pleine, dégradée dans les voiles
const D = new Uint8Array(N).fill(9); { let f = []; for (let i = 0; i < N; i++) if (vide[i]) { D[i] = 0; f.push(i); } for (let k = 1; k < 7; k++) { const g = []; for (const i of f) for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= 0 && j < N && D[j] === 9) { D[j] = k; g.push(j); } f = g; } }
const o = Buffer.alloc(N * 4);
for (let i = 0; i < N; i++) {
  if (EFF[i] > 127) continue;
  const C = [d[i * 3], d[i * 3 + 1], d[i * 3 + 2]], K = [B[i * 3], B[i * 3 + 1], B[i * 3 + 2]], x = i % W, y = i / W | 0;
  let mini = 0; for (let c = 0; c < 3; c++) mini = Math.max(mini, C[c] > K[c] ? (C[c] - K[c]) / Math.max(45, 255 - K[c]) : (K[c] - C[c]) / K[c]);
  let a = vide[i] ? 0 : 1;
  if (D[i] < 3) { // bord : la part de la forme, d'après sa couleur un peu plus loin
    let n = 0; const S = [0, 0, 0]; for (let v = -4; v <= 4; v++) for (let h = -4; h <= 4; h++) { const j = i + v * W + h; if (j < 0 || j >= N || x + h < 0 || x + h >= W || D[j] < 3 || EFF[j] > 127) continue; n++; for (let c = 0; c < 3; c++) S[c] += d[j * 3 + c]; }
    let e = 0, p = 0; if (n) for (let c = 0; c < 3; c++) { const q = S[c] / n - K[c]; e += q * q; p += q * (C[c] - K[c]); }
    a = n && e > 900 ? Math.max(mini, Math.min(1, p / e)) : Math.min(1, mini * 1.5);
    if (vide[i]) a = D[i] === 0 && ecart(i) > 7 && [i - 1, i + 1, i - W, i + W].some((j) => D[j] === 1) && !ombre(i) ? Math.min(a, .5) : 0;
  }
  const v = PLE[i] > 127 ? 0 : VOI[i] / 255; if (v > 0) { const q = Math.max(0, Math.min(1, (mini - .025) * F.gain)); const s = Math.max(0, Math.min(1, (ecart(i) - 9) / 14)); a = a * (1 - v) + q * v * s * s * (3 - 2 * s); }
  if (D[i] < 3 && v < .5) a = Math.max(0, (a - .12) / .88);
  if (F.bordFlou) a *= Math.max(0, Math.min(1, (W - 5 - x) / F.bordFlou));
  if (a < .02) continue;
  const am = Math.max(a, Math.min(1, mini)); o[i * 4 + 3] = 255 * a; for (let c = 0; c < 3; c++) o[i * 4 + c] = Math.max(0, Math.min(255, (C[c] - (1 - am) * K[c]) / am));
  const k = i * 4, bordure = D[i] < 5; // le reflet du fond sur les bords
  if (id === 'mort') o[k + 1] = Math.min(o[k + 1], (o[k] + o[k + 2]) / 2 * (x < 220 && y > 90 && y < 410 && D[i] < 7 ? .72 : 1) + 1);
  if (id === 'feu' && bordure && o[k] > o[k + 2] + 40) o[k + 1] = Math.min(o[k + 1], o[k] * .82);
  if (id === 'vie') { o[k + 2] = Math.min(o[k + 2], Math.max(o[k], o[k + 1]) + 6); if (bordure && TROU[i]) { o[k] = Math.max(o[k], o[k + 1]); o[k + 2] = Math.min(o[k + 2], o[k + 1] * .72); } }
}
// 4. les miettes
const miettes = () => { const vu = new Uint8Array(N), op = new Uint8Array(N); for (let i = 0; i < N; i++) op[i] = o[i * 4 + 3] > 14 ? 1 : 0; for (let s = 0; s < N; s++) if (op[s] && !vu[s]) { const P = composante(s, op, vu); if (P.length < 160) for (const i of P) o[i * 4 + 3] = 0; } };
miettes();
// 5. les bras armés à part ; ce qui était derrière est refermé d'un bord à l'autre
const avant = Buffer.from(o), dx = (T - W) >> 1, dy = (T - H) >> 1, sorties = [];
const cadre = async (buf) => sharp({ create: { width: T, height: T, channels: 4, background: '#0000' } }).composite([{ input: await sharp(buf, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer(), left: dx, top: dy }]).png().toBuffer();
for (const [n, { p, b }] of F.bras.entries()) {
  const M = await zone([p]), s = Buffer.from(avant); for (let i = 0; i < N; i++) s[i * 4 + 3] = avant[i * 4 + 3] * M[i] / 255;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (M[i] < 8) continue; let l = x, r = x; while (l >= 0 && M[y * W + l] > 7) l--; while (r < W && M[y * W + r] > 7) r++; l -= 2; r += 2; // en miroir de ce qui touche le bras
    const G = F.fond?.(y).includes('g') ? y * W + Math.max(0, 2 * l - x) : -1, R = F.fond?.(y).includes('d') ? y * W + Math.min(W - 1, 2 * r - x) : -1, q = G < 0 ? 1 : R < 0 ? 0 : (x - l) / (r - l), g = G < 0 || M[G] > 7 ? 0 : avant[G * 4 + 3], z = R < 0 || M[R] > 7 ? 0 : avant[R * 4 + 3];
    const al = g * (1 - q) + z * q; if (!al || r - l > 130) { o[i * 4 + 3] = avant[i * 4 + 3] * (1 - M[i] / 255); continue; }
    for (let c = 0; c < 3; c++) o[i * 4 + c] = (avant[Math.max(0, G) * 4 + c] * g * (1 - q) + avant[Math.max(0, R) * 4 + c] * z * q) / al; o[i * 4 + 3] = al; }
  const im = await sharp(await cadre(s)).extract({ left: b[0], top: b[1], width: b[2], height: b[3] }).png().toBuffer(); sorties.push({ input: im, left: b[0], top: b[1] });
  await sharp(im).webp({ quality: 90, alphaQuality: 96 }).toFile(`${DEST}${id}-bras${n ? n + 1 : ''}.webp`);
}
miettes(); const im = await cadre(o); await sharp(im).webp({ quality: 90, alphaQuality: 96 }).toFile(`${DEST}${id}.webp`);
if (process.argv[3]) { const f = (c) => sharp({ create: { width: T, height: T, channels: 4, background: c } }); await sharp({ create: { width: T * 2, height: T, channels: 4, background: '#4a2f7a' } }).composite([{ input: await f('#4a2f7a').composite([{ input: im }, ...sorties]).png().toBuffer(), left: 0, top: 0 }, { input: await f('#b9c4d6').composite([{ input: im }]).png().toBuffer(), left: T, top: 0 }]).png().toFile(process.argv[3]); }
