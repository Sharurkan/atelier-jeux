// Pièces peintes reprises de l'illustration du Roi (assets/roi-*.webp) : découpées, recolorées, ajustées au corps, avec leur ombre portée.
// Repère : le cadre du héros, 706 x 1022, pieds à 992.
import sharp from 'sharp';
export const L = 706, H = 1022; const A = new URL('../../assets/', import.meta.url).pathname;
const lire = async (f) => sharp(f).ensureAlpha().raw().toBuffer();
export const charge = (f) => lire(A + f);
const masque = (d, flou = .6) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${H}"><path d="${d}" fill="#fff" fill-rule="evenodd"/></svg>`)).blur(Math.max(.3, flou)).ensureAlpha().extractChannel(3).raw().toBuffer();
export const FORMES = {
  greve: 'M418 664 L470 676 L466 712 L480 722 L495 745 L497 790 L493 850 L498 900 L512 930 L506 960 L516 985 L509 999 L475 1005 L449 999 L444 985 L455 950 L450 930 L457 890 L434 815 L412 770 L396 704Z',
  botte: 'M297 860 L346 860 L344 905 L350 930 L350 967 L225 972 L245 943 L275 933 L294 903Z',
  court: 'M296 380 L312 370 L330 384 L345 382 L390 369 L413 377 L414 400 L421 430 L441 480 L448 520 L457 552 L471 590 L481 640 L493 643 L542 740 L578 787 L567 802 L557 792 L546 770 L532 806 L520 752 L506 772 L494 706 L478 736 L462 684 L446 728 L430 676 L412 752 L396 700 L380 772 L362 712 L345 782 L326 722 L309 790 L297 734 L281 794 L268 738 L255 770 L249 700 L254 600 L262 540 L268 480 L280 440 L298 412Z',
  cape: 'M0 345 L180 345 L250 292 L270 262 L286 232 L300 222 L318 206 L355 190 L367 206 L378 187 L398 174 L406 200 L398 222 L372 246 L340 268 L322 300 L312 370 L280 380 L250 420 L240 460 L200 510 L130 582 L60 600 L40 630 L0 630Z',
  torse: 'M330 262 L372 240 L398 226 L404 262 L412 300 L420 330 L410 370 L390 368 L345 380 L322 380 L314 330Z',
  sangle: 'M348 428 L440 468 L440 480 L348 446Z',
  epaule: 'M463 149 L440 157 L420 179 L405 208 L397 246 L402 264 L415 275 L434 268 L449 271 L452 282 L451 298 L469 299 L473 315 L500 313 L527 320 L529 306 L521 300 L530 292 L525 280 L515 262 L526 250 L531 222 L537 195 L532 170 L528 195 L522 208 L513 212 L515 180 L508 150 L492 117 L499 150 L500 174 L490 183 L485 176 L478 187 L470 172 L467 151Z',
  brassard: 'M545 344 L520 361 L490 371 L465 394 L463 405 L475 403 L472 420 L478 450 L479 479 L467 491 L470 499 L492 500 L506 519 L523 509 L513 490 L514 460 L521 440 L541 420 L555 383 L539 391 L539 370Z',
  bas: 'M296 380 L312 370 L330 384 L345 382 L390 369 L413 377 L414 400 L421 430 L441 480 L448 520 L457 552 L471 590 L481 640 L493 643 L542 740 L578 787 L567 802 L557 792 L554 854 L541 836 L522 875 L518 838 L496 864 L498 900 L512 930 L506 960 L516 985 L509 999 L475 1005 L449 999 L444 985 L455 950 L450 930 L457 890 L434 815 L426 877 L410 856 L399 858 L398 909 L379 882 L376 850 L365 845 L358 880 L345 856 L344 905 L350 930 L350 967 L225 972 L245 943 L275 933 L294 903 L304 860 L299 806 L288 838 L281 792 L268 826 L262 776 L251 792 L249 700 L254 600 L262 540 L268 480 L280 440 L298 412Z',
};
const doux = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
// Couleurs : tissu (noir) , metal (or), vif (rouge) deviennent ceux de la tenue. Chaque rampe : [sombre, moyen, clair]
const rampe = (r, l) => { const [a, b, c] = r, k = l < .5 ? l * 2 : l * 2 - 1, p = l < .5 ? a : b, q = l < .5 ? b : c; return [0, 1, 2].map((i) => p[i] + (q[i] - p[i]) * k); };
export function recolore(buf, t) {
  const o = Buffer.from(buf);
  for (let i = 0; i < o.length; i += 4) { if (!o[i + 3]) continue; const r = buf[i], g = buf[i + 1], b = buf[i + 2], M = Math.max(r, g, b), m = Math.min(r, g, b), s = M ? (M - m) / M : 0, l = (.3 * r + .59 * g + .11 * b) / 255;
    const teinte = M === m ? 0 : M === r ? ((g - b) / (M - m)) * 60 : 120, vif = M === r && teinte < 17 && teinte > -40 ? doux(.3, .55, s) * doux(28, 60, M) : 0, or = M === r && teinte >= 17 && teinte < 70 ? doux(.14, .32, s) * doux(30, 60, M) : 0;
    let c = [r, g, b]; const n = t.tissu ? rampe(t.tissu, Math.min(1, l * (t.gainTissu ?? 1))) : c, v = t.vif ? rampe(t.vif, Math.min(1, M / 255)) : c, d = t.metal ? rampe(t.metal, Math.min(1, l * 1.15)) : c;
    for (let k = 0; k < 3; k++) o[i + k] = Math.max(0, Math.min(255, n[k] * (1 - vif) * (1 - or) + v[k] * vif + d[k] * or)); }
  return o;
}
/** m : [a b c d e f], comme en canvas : x' = a x + c y + e, y' = b x + d y + f. courbe(x, y) remplace m si besoin (arrivée → départ). */
export async function piece(src, forme, m, flou, courbe) {
  const M = await masque(FORMES[forme] ?? forme, flou), z = Buffer.alloc(L * H * 4), [a, b, c, d, e, f] = m ?? [1, 0, 0, 1, 0, 0], D = a * d - b * c, at = [0, 0, 0, 0];
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < L; X++) { at.fill(0); for (const [ox, oy] of [[.25, .25], [.75, .25], [.25, .75], [.75, .75]]) {
    const u = X + ox - .5 - e, v = Y + oy - .5 - f; let x = (d * u - c * v) / D, y = (a * v - b * u) / D; if (courbe) [x, y] = courbe(X + ox - .5, Y + oy - .5);
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0; if (x0 < 0 || y0 < 0 || x0 >= L - 1 || y0 >= H - 1) continue;
    for (const [p, q, w0] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) { const j = (y0 + q) * L + x0 + p, w = src[j * 4 + 3] * M[j] / 255 * w0; at[0] += src[j * 4] * w; at[1] += src[j * 4 + 1] * w; at[2] += src[j * 4 + 2] * w; at[3] += w; } }
    const i = (Y * L + X) * 4; if (at[3] > .5) { for (let k = 0; k < 3; k++) z[i + k] = at[k] / at[3]; z[i + 3] = at[3] / 4; } }
  return z;
}
export const tourne = (deg, s, [x0, y0], [x1, y1], miroir = 1) => { const q = deg * Math.PI / 180, a = Math.cos(q) * s * miroir, b = Math.sin(q) * s * miroir, c = -Math.sin(q) * s, d = Math.cos(q) * s; return [a, b, c, d, x1 - a * x0 - c * y0, y1 - b * x0 - d * y0]; };
export async function pose(fond, p, ombre = .55, dx = 3, dy = 6, flou = 6) {
  if (ombre) { const s = Buffer.alloc(L * H); for (let i = 0; i < L * H; i++) s[i] = p[i * 4 + 3]; const f = await sharp(s, { raw: { width: L, height: H, channels: 1 } }).blur(flou).extractChannel(0).raw().toBuffer(); for (let y = dy; y < H; y++) for (let x = Math.max(0, dx); x < L + Math.min(0, dx); x++) { const v = 1 - ombre * f[(y - dy) * L + x - dx] / 255, i = (y * L + x) * 4; fond[i] *= v; fond[i + 1] *= v; fond[i + 2] *= v; } }
  for (let i = 0; i < fond.length; i += 4) { const a = p[i + 3] / 255; if (!a) continue; const b = fond[i + 3] / 255 * (1 - a), t = a + b; for (let k = 0; k < 3; k++) fond[i + k] = (p[i + k] * a + fond[i + k] * b) / t; fond[i + 3] = t * 255; }
  return fond;
}
export const efface = async (buf, d, flou = .6) => { const M = await masque(d, flou); for (let i = 0; i < L * H; i++) buf[i * 4 + 3] *= 1 - M[i] / 255; return buf; };
export const garde = async (buf, d, flou = .6) => { const M = await masque(d, flou), o = Buffer.from(buf); for (let i = 0; i < L * H; i++) o[i * 4 + 3] *= M[i] / 255; return o; };
export const peint = async (s, flou) => { let im = sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${H}">${s}</svg>`)); if (flou) im = im.blur(flou); return im.ensureAlpha().raw().toBuffer(); };
export const png = (b) => sharp(b, { raw: { width: L, height: H, channels: 4 } }).png();
// Couleurs des tenues 3 à 6
export const COULEURS = {
  3: { tissu: [[12, 17, 40], [66, 90, 160], [214, 230, 255]], gainTissu: 1.5, metal: [[34, 46, 80], [134, 158, 204], [244, 250, 255]], vif: [[18, 28, 66], [62, 108, 190], [170, 215, 255]] },
  4: { tissu: [[9, 7, 17], [70, 60, 104], [226, 216, 255]], gainTissu: 1.25, metal: [[24, 18, 40], [96, 80, 136], [222, 208, 255]], vif: [[22, 8, 48], [104, 40, 196], [214, 170, 255]] },
  5: { tissu: [[7, 5, 7], [104, 96, 102], [255, 250, 250]], metal: [[24, 20, 23], [112, 104, 112], [246, 240, 244]] },
  6: { tissu: [[6, 5, 9], [116, 110, 128], [255, 252, 255]], vif: [[20, 6, 40], [130, 50, 225], [226, 190, 255]] },
};
