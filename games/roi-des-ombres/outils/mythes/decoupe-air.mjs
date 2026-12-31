// Découpe le dieu de l'Air : retire le fond vert, ses éclairs peints (le jeu en dessine des vivants) et remet les bords au propre.
// node outils/mythes/decoupe-air.mjs : écrit assets/mythes/air.webp
import sharp from 'sharp'; import { fileURLToPath } from 'node:url'; import { mkdirSync } from 'node:fs';
const ICI = fileURLToPath(new URL('.', import.meta.url)), SRC = ICI + 'sources/air-1.webp', DEST = ICI + '../../assets/mythes/';
const { data: d, info: { width: W, height: H } } = await sharp(SRC).composite([{ input: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><path d="M311 595L272 638" stroke="#17151a" stroke-width="10.5"/><path d="M308 595L270 637" stroke="#3b3638" stroke-width="2.4"/></svg>') }]).removeAlpha().raw().toBuffer({ resolveWithObject: true }), N = W * H;
const zone = async (s) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${s}</svg>`)).ensureAlpha().extractChannel(3).raw().toBuffer();
const poly = (...p) => p.map((q) => `<polygon points="${q}"/>`).join('');
// ce qui est clair et doit rester : corps, cheveux, auréole, tissu blanc, lance
const GARDE = await zone(poly('405,20 545,20 560,150 700,215 690,330 600,330 645,395 640,430 616,548 607,573 566,582 556,520 500,440 440,500 350,570 330,540 380,400 405,250 420,170 400,150',
  '440,480 500,480 600,640 722,684 720,762 690,820 658,862 640,800 624,828 585,800 560,760 560,1015 525,1015 500,760 440,740 376,672 384,600'));
const PLEIN = await zone(poly('425,455 527,452 526,480 470,480 442,500 425,480'));
const LANCE = await zone('<path transform="translate(20 580) scale(.25)" d="M35 1265L150 1100L325 868L400 845L440 790Q455 720 400 710Q345 725 280 855Q310 740 375 655Q420 610 455 590Q550 520 597 430Q595 500 540 560Q495 610 497 650Q510 685 535 680L535 660L570 655L605 600L650 575L680 520L710 485L745 455L785 400L810 405L1195 0L1245 0L820 450L812 480L780 490L770 525L725 545L715 575L680 595L680 625L640 655L630 690L605 695Q580 740 590 775Q620 800 660 785Q710 770 762 747Q720 790 690 840Q640 900 560 930Q490 955 425 985Q500 935 530 900Q555 850 540 835Q490 820 440 860Q430 915 420 925L330 1010Q200 1120 35 1265Z"/>');
const ECLAIR = await zone(poly('825,335 835,255 905,180 1024,90 1024,265 900,335', '935,500 1024,360 1024,580 965,560', '598,600 598,540 640,480 790,465 800,530 700,550 640,572', '555,1024 575,960 640,850 740,780 800,760 800,900 690,1024', '572,870 588,795 632,795 632,865', '30,910 50,770 130,585 330,560 392,640 290,770 150,870'));
const AILE = await zone(poly('760,220 990,220 990,560 770,900 715,912 690,850 790,640 800,400'));
const clone = async (p, dx, dy) => { const m = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><polygon points="${p}"/></svg>`)).blur(5).ensureAlpha().extractChannel(3).raw().toBuffer(), s = Buffer.from(d); for (let i = 0; i < N; i++) if (m[i]) { const j = i + dy * W + dx; for (let c = 0; c < 3; c++) d[i * 3 + c] += (s[j * 3 + c] - d[i * 3 + c]) * m[i] / 255; } };
await clone('792,560 870,490 985,478 985,545 880,556 792,606', -14, -82); await clone('715,868 770,800 800,772 806,800 770,862 720,885', 26, -78);
const o = Buffer.alloc(N * 4), lum = (i) => .3 * d[i * 3] + .59 * d[i * 3 + 1] + .11 * d[i * 3 + 2];
// le fond, colonne par colonne de blocs : vert pâle un peu changeant
const B = [178, 227, 203]; { const L = [[], [], []]; for (let i = 0; i < N; i += 7) { const g = d[i * 3 + 1] - d[i * 3]; if (g > 40 && lum(i) > 190) for (let c = 0; c < 3; c++) L[c].push(d[i * 3 + c]); } for (let c = 0; c < 3; c++) { L[c].sort((a, b) => a - b); B[c] = L[c][L[c].length >> 1]; } }
const vert = (r, g, b) => g - .72 * r - .28 * b, V0 = vert(...B); console.log('fond', B, V0);
// 1. les éclairs qui passent sur l'aile : on rebouche avec les plumes voisines
const trou = new Uint8Array(N);
for (let i = 0; i < N; i++) if (AILE[i] > 127 && lum(i) > 92 && d[i * 3] - d[i * 3 + 2] < 95 && vert(d[i * 3], d[i * 3 + 1], d[i * 3 + 2]) < V0 * .45) trou[i] = 1;
for (let k = 0; k < 4; k++) { const t = trou.slice(); for (let i = W; i < N - W; i++) if (AILE[i] > 127 && (t[i - 1] || t[i + 1] || t[i - W] || t[i + W])) trou[i] = 1; }
const alpha = new Float32Array(N);
for (let i = 0; i < N; i++) {
  const [r, g, b] = [d[i * 3], d[i * 3 + 1], d[i * 3 + 2]], l = lum(i);
  let a = 1 - vert(r, g, b) / V0; a = Math.max(0, Math.min(1, (a - .14) / .72));
  if (r - b < 40 && GARDE[i] < 128) a = Math.max(l < 60 ? 1 : 0, Math.min(1, ((205 - l) / 150 - .1) / .8)); // plumes sombres : la clarté est plus sûre que la teinte
  if (ECLAIR[i] > 127 && GARDE[i] < 128 && ((l > 120 && r - b < 80) || (l > 190 && r - b < 105))) a = 0;
  if (PLEIN[i] > 127) a = 1;
  if (ECLAIR[i] > 127 && i % W < 340 && i / W > 590) a = i % W < 90 && i / W < 690 ? a : LANCE[i] / 255;
  alpha[i] = a;
}
for (let k = 0; k < 40; k++) { let n = 0; const t = trou.slice(); for (let i = W; i < N - W; i++) if (t[i]) { let s = [0, 0, 0, 0], c = 0; for (const j of [i - 1, i + 1, i - W, i + W, i - W - 1, i + W + 1, i - W + 1, i + W - 1]) if (!t[j]) { for (let q = 0; q < 3; q++) s[q] += d[j * 3 + q]; s[3] += alpha[j]; c++; } if (c) { for (let q = 0; q < 3; q++) d[i * 3 + q] = s[q] / c; alpha[i] = s[3] / c; trou[i] = 0; n++; } } if (!n) break; }
// 2. la vraie couleur sous le vert
for (let i = 0; i < N; i++) { const a = alpha[i], k = i * 4; o[k + 3] = 255 * a; if (a < .02) { o[k + 3] = 0; continue; } for (let c = 0; c < 3; c++) o[k + c] = Math.max(0, Math.min(255, (d[i * 3 + c] - (1 - a) * B[c]) / a)); const m = Math.max(o[k], o[k + 2]); if (o[k + 1] > m + 4) o[k + 1] = m + 4; }
// 3. miettes : on ne garde que les grandes pièces
const V = new Uint8Array(N); for (let s = 0; s < N; s++) if (o[s * 4 + 3] > 12 && !V[s]) { const P = [s]; V[s] = 1; for (let q = 0; q < P.length; q++) { const i = P[q]; for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= 0 && j < N && !V[j] && o[j * 4 + 3] > 12) { V[j] = 1; P.push(j); } } if (P.length < 900 && !(s % W > 380 && s % W < 560 && s < 160 * W && P.length > 25)) for (const i of P) o[i * 4 + 3] = 0; }
// 4. le bout des ailes, coupé net par le bord de l'image, redevient des plumes
const CIEL = await zone('<path d="M740 0L752 34Q790 9 838 7Q858 24 880 9Q902 27 922 11Q944 28 962 9Q985 16 1012 0Z"/><path d="M40 0L52 5Q78 8 92 20Q108 14 124 30L140 0Z"/>');
for (let i = 0; i < N; i++) if (CIEL[i]) o[i * 4 + 3] *= 1 - CIEL[i] / 255;
// 5. l'avant-bras et la lance dans une image à part : ils tournent autour du coude sans rien étirer. Dessous, on remet des plumes.
const BRAS = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><polygon points="384,398 424,404 419,455 409,476 430,476 424,496 396,514 380,545 376,568 350,572 230,705 214,775 150,830 20,905 88,765 165,680 210,675 325,556 340,515 352,498 372,440"/></svg>`)).ensureAlpha().extractChannel(3).raw().toBuffer();
const bras = Buffer.from(o), avant = Buffer.from(o);
for (let i = 0; i < N; i++) { bras[i * 4 + 3] = o[i * 4 + 3] * BRAS[i] / 255; if (BRAS[i] > 8 && i / W > 446) { const j = i - 82, sur = BRAS[j] < 8 && i % W > 330; for (let c = 0; c < 4; c++) o[i * 4 + c] = sur ? avant[j * 4 + c] : c < 3 ? avant[i * 4 + c] : 0; } }
mkdirSync(DEST, { recursive: true });
const im = await sharp(o, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
await sharp(im).webp({ quality: 90, alphaQuality: 96 }).toFile(DEST + 'air.webp');
await sharp(bras, { raw: { width: W, height: H, channels: 4 } }).extract({ left: 0, top: 400, width: 512, height: 512 }).webp({ quality: 90, alphaQuality: 96 }).toFile(DEST + 'air-bras.webp');
if (process.argv[2]) await sharp({ create: { width: W, height: H, channels: 4, background: '#4a2f7a' } }).composite([{ input: im }]).png().toFile(process.argv[2]);
