// Tenues 3 à 6 : habille le corps détouré avec les pièces peintes du Roi (pieces.mjs). Appelé par detourer.mjs.
import * as P from './pieces.mjs';
const { L, H, tourne, piece, pose, garde, efface, recolore } = P, ID = [1, 0, 0, 1, 0, 0], TOUT = `M0 0H${L}V${H}H0Z`;
const SORTIE = new URL('../../assets/tenues/', import.meta.url).pathname;
const CUIR = { tissu: [[24, 15, 13], [88, 58, 42], [196, 156, 116]], gainTissu: 1.3, metal: [[24, 16, 14], [84, 58, 44], [158, 124, 94]], vif: [[26, 16, 13], [70, 46, 34], [130, 96, 70]] };
const LAINE = { tissu: [[70, 54, 44], [166, 136, 98], [232, 210, 170]], gainTissu: 3.4, metal: [[70, 54, 44], [150, 122, 88], [200, 172, 130]], vif: [[70, 54, 44], [110, 88, 66], [150, 122, 88]] };
const { COULEURS } = P;
const GLACE = { tissu: [[38, 92, 176], [120, 186, 238], [246, 253, 255]], vif: [[70, 150, 226], [150, 218, 255], [255, 255, 255]], metal: [[70, 120, 190], [150, 205, 245], [250, 254, 255]] };
// Le bas du manteau : la taille du Roi est plus haute et plus à gauche que celle du corps
const drape = (haut, dec, sc = 1) => (x, y) => { x = 420 + (x - 420) / sc; y = 992 + (y - 992) / sc; const k = (y - haut) / (992 - haut); return [x - dec * (1 - Math.max(0, Math.min(1, k))), 400 + k * 592]; };
const ech = (m, s) => [m[0] * s, m[1] * s, m[2] * s, m[3] * s, 420 + (m[4] - 420) * s, 992 + (m[5] - 992) * s];
const BRAS_LOIN = 'M286 436 L322 436 L316 540 L315 616 L255 616 L255 540 L266 480Z', JAMBES = 'M322 474 L560 474 L580 1022 L190 1022 L190 640 L318 636Z';
export const MANCHE_PRES = 'M507 238 L490 270 L481 315 L484 360 L478 400 L473 424 L486 420 L545 446 L570 400 L556 330 L542 270 L530 234Z', COTE = 'M560 226 L534 246 L514 268 L494 281 L484 315 L487 360 L481 400 L474 428 L480 470 L620 470 L620 276Z';
const MANCHE = 'M300 236 L334 250 L336 330 L320 410 L314 452 L280 452 L282 380 L290 330 L298 280Z';
const LAME_LOIN = tourne(-11.8, .625, [433, 587], [279, 609]);
// Le trait d'encre du dessin d'origine, autour d'une pièce posée sur le sweat
const encre = async (p) => { const o = Buffer.from(p); for (let y = 2; y < H - 2; y++) for (let x = 2; x < L - 2; x++) { const i = (y * L + x) * 4 + 3; let m = 0; for (let v = -2; v < 3; v++) for (let u = -2; u < 3; u++) if (u * u + v * v < 5) m = Math.max(m, p[i + (v * L + u) * 4]); if (m > p[i]) { const a = p[i] / 255; o[i - 3] = p[i - 3] * a + 20 * (1 - a); o[i - 2] = p[i - 2] * a + 15 * (1 - a); o[i - 1] = p[i - 1] * a + 22 * (1 - a); o[i] = m; } } return o; };
export async function assemble(n) {
  const roi = recolore(await P.charge('roi-corps.webp'), COULEURS[n] ?? {}), lame = recolore(await P.charge('roi-epee.webp'), n === 3 ? GLACE : COULEURS[n] ?? {}), T = (await import('./tenues.mjs')).TENUES[n], s = T.echelle;
  const pc = (forme, m = ID, src = roi, flou) => piece(src, forme, ech(m, s), flou), base = await P.charge(`tenues/${n}-corps.webp`), S = (d) => d.replace(/([ML ]*)(-?[\d.]+) (-?[\d.]+)/g, (_, c, x, y) => `${c}${(420 + (x - 420) * s).toFixed(1)} ${(992 + (y - 992) * s).toFixed(1)}`);
  const ecrit = (b, p) => P.png(b).webp({ quality: 91, alphaQuality: 97 }).toFile(`${SORTIE}${n}-${p}.webp`);
  const vide = () => Buffer.alloc(L * H * 4);
  if (n < 2) {
    const de = ([x, y]) => T.pose(x * 1.049 + 69, y * 1.049 + 58), chemin = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => de([+x, +y]).map((v) => v.toFixed(1)).join(' '));
    if (n === 0) { // t-shirt délavé : mêmes plis, éclaircis
      const M = await P.garde(Buffer.alloc(L * H * 4, 255), chemin('M286 176 Q304 192 334 176 L344 168 L336 215 L334 290 L322 345 L308 372 L312 404 L246 404 L236 380 L250 330 L262 262 L274 200Z'), 1.2);
      for (let i = 0; i < base.length; i += 4) { const a = M[i + 3] / 255, l = (.3 * base[i] + .59 * base[i + 1] + .11 * base[i + 2]) / 255, a2 = a * Math.max(0, Math.min(1, (.27 - l) / .1)); if (!a2) continue; const v = Math.min(1, l * 3.4); for (let k = 0; k < 3; k++) base[i + k] = base[i + k] * (1 - a2) + a2 * [66 + 92 * v, 66 + 92 * v, 74 + 90 * v][k]; }
      await ecrit(base, 'corps'); return;
    }
    const brut = await P.charge('roi-corps.webp'), cuir = recolore(brut, CUIR), laine = recolore(brut, LAINE), k = .965, met = (src, forme, deg, sc, d, a, mir) => piece(src, forme, tourne(deg, sc * k, d, de(a), mir), .7);
const [[sx, sy], [bx, by], [mx, my]] = [de([362, 156]), de([252, 402]), de([318, 288])], tr = (c, w, o = 1, d = 0) => `<path d="M${sx + d} ${sy} Q${mx + d} ${my} ${bx + d} ${by}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}"/>`;
    await pose(base, await P.peint(tr('#17110f', 18) + tr('#54382a', 14.5) + tr('#3a261e', 5, .9, -4.6) + tr('#7c5840', 3.4, .8, 4) + tr('#a98662', 1, .7, 5.6)), .5, 2, 5, 5);
    await pose(base, await met(cuir, 'M418 664 L470 676 L466 712 L480 722 L474 752 L440 800 L412 770 L396 704Z', 0, .8, [440, 722], [385, 612]), .45);
    await pose(base, await met(cuir, 'brassard', 14, .66, [497, 440], [217, 416], -1), .45, 2, 5, 5);
    const pan = 'M330 262 L300 300 L236 352 L170 356 L120 374 L84 372 L112 392 L70 402 L108 414 L64 438 L112 440 L92 470 L134 452 L170 462 L240 420 L318 330Z', col = 'M296 232 Q306 216 324 211 Q342 204 356 212 Q372 208 386 192 Q398 178 408 188 Q414 204 398 224 Q376 246 344 266 Q322 286 298 282 Q284 268 288 248Z';
    const z = vide(); await pose(z, await encre(await met(laine, pan, 6, .66, [318, 290], [366, 140], -1)), 0); await pose(z, base, .3, 0, 4, 5);
    await pose(z, await encre(await met(laine, col, 2, 1.12, [345, 226], [316, 156])), .55, 0, 7, 6);
    await ecrit(z, 'corps'); return;
  }
  if (n > 4) for (let y = 200; y < 282; y++) for (let x = 366; x < 398; x++) { const i = (y * L + x) * 4, a = Math.max(roi[i], roi[i + 2]) - roi[i + 1] - 14; if (a > 0) { const l = roi[i + 1] * .8 + 6; roi[i] = roi[i + 1] = l; roi[i + 2] = l + 5; } } // la mèche rouge du Roi redevient un pli
  if (n === 6) {
    // le corps du Roi, sans couronne ni longs cheveux, avec la tête du héros
    const q = await P.charge('tenues/2-corps.webp'), src = await P.charge(`tenues/6-corps.webp`);
    const [tx, ty] = T.pose(373, 195), k = .89, z = vide(); void q;
    const tete = await garde(src, `M${tx - 90} 0 L${tx + 120} 0 L${tx + 120} ${ty - 50} L${tx + 74} ${ty - 22} L${tx + 74} ${ty + 40} L${tx - 4} ${ty + 40} L${tx - 8} ${ty + 6} L${tx - 40} ${ty - 14} L${tx - 90} ${ty - 40}Z`);
    await pose(z, await piece(tete, TOUT, [k / s, 0, 0, k / s, 362 - tx * k / s, 187 - ty * k / s]), 0);
    await pose(z, await piece(roi, 'M0 340 L180 345 L250 292 L270 262 L286 232 L300 222 L318 206 L355 190 L367 206 L378 187 L398 174 L408 196 L424 172 L436 152 L470 130 L486 100 L600 100 L706 340 L706 1022 L0 1022Z', ID, .7), .5, 0, -4, 5);
    await ecrit(z, 'corps'); await ecrit(lame, 'epee'); return;
  }
  const z = vide();
  if (n === 5) await pose(z, await pc('cape', [1, 0, 0, 1, 14, 34]), 0);
  await efface(base, S(JAMBES)); const bras = await garde(base, S(BRAS_LOIN));
  const manche = await garde(base, S(MANCHE_PRES)); // le bras droit : celui de l'épée
  await efface(base, S('M436 440 L462 414 L486 420 L545 446 L540 540 L430 540Z'));
  if (n === 3) { // les jambes du Roi sous un manteau plus court
    await pose(z, await piece(roi, 'M296 640 L372 640 L352 850 L344 905 L350 930 L350 967 L225 972 L245 943 L275 933 L294 903 L304 860Z', null, .7, drape(446, 38, s)), 0);
    await pose(z, await piece(roi, 'greve', null, .7, drape(446, 38, s)));
  }
  const brassard = await pc('brassard', tourne(14, .7, [497, 440], [297, 494], -1));
  const habille = async (z, avec) => { // avec : le bras de l'épée est dessiné. Sans lui, c'est le corps qu'anime articule.js
    if (avec) await pose(z, base, 0); else { await pose(z, await efface(await efface(Buffer.from(base), S('M240 440 L306 440 L318 460 L330 640 L240 640Z')), S(COTE)), 0); await pose(z, await P.peint(`<path d="${S('M534 246 L514 268 L494 281 L484 315 L487 360 L481 400 L474 428')}" fill="none" stroke="#100e1a" stroke-width="3.4" stroke-linejoin="round"/>`), 0); }
    if (n === 5) await pose(z, await garde(await pc('torse', [1.05, 0, 0, 1.12, 4, 6]), S('M368 236 L414 236 L414 280 L419 372 L390 448 L398 490 L320 490 L330 424 L344 362 L346 280Z'), 1), .3);
    await pose(z, await piece(roi, n === 3 ? 'court' : 'bas', null, .7, drape(446, 38, s)), .6, 0, 5, 7);
    if (avec) { await pose(z, bras, .45, 5, 4, 6); await pose(z, brassard, .5, 2, 5, 4); }
    if (n === 4) await pose(z, await garde(await pc('sangle', tourne(26, 1.45, [394, 456], [370, 335])), S('M338 240 L414 236 L414 280 L419 372 L390 448 L330 460 L344 362 L346 280Z'), 1), .4);
    if (n !== 4) { await pose(z, await pc('epaule', tourne(4, n === 3 ? .92 : 1.02, [465, 235], [500, 262])), .5, -2, 7, 7); }
    if (n === 3) await pose(z, await garde(base, S('M300 150 L470 150 L505 200 L500 240 L440 330 L395 340 L300 330Z')), .35, 0, 5, 5); // la fourrure passe par-dessus l'épaulière
    return z;
  };
  await ecrit(await habille(Buffer.from(z), false), 'tronc');
  const loin = await garde(base, S(n === 3 ? 'M298 312 L334 312 L334 340 L320 410 L314 452 L280 452 L282 380 L290 330Z' : MANCHE)); await pose(loin, bras, 0); await pose(loin, brassard, .4, 2, 5, 4); await ecrit(loin, 'loin');
  // le bras droit : la manche du corps, puis l'avant-bras et le poing du Roi
  const mb = ech(tourne(-4, .88, [505, 388], [514, 432]), s), va = ([x, y]) => [mb[0] * x + mb[2] * y + mb[4], mb[1] * x + mb[3] * y + mb[5]].map(Math.round);
  const avantBras = await piece(roi, P.FORMES.brassard.replace('L470 499 L492 500 L506 519', 'L470 499 L452 520 L450 536 L462 548 L468 566 L482 578 L500 566 L514 552 L520 530 L516 514'), mb);
  await pose(manche, avantBras, .4, 0, 4, 5); await ecrit(manche, 'membre');
  await habille(z, true); await pose(z, avantBras, .45, 2, 5, 5); await ecrit(z, 'corps');
  const prise = va([486, 548]); console.log(n, 'bras droit :', JSON.stringify({ main: prise, coude: va([505, 388]), poing: [[468, 500], [450, 520], [450, 538], [464, 552], [470, 570], [484, 580], [502, 566], [516, 552], [522, 530], [514, 508]].map(va) }));
  const arme = await P.charge(`tenues/${n}-epee.webp`); await efface(arme, S(n === 5 ? 'M0 480 L262 556 L286 590 L306 640 L306 1022 L0 1022Z' : 'M0 560 L240 560 L262 604 L290 640 L300 1022 L0 1022Z'), .5);
  const e = vide();
  if (n !== 4) { const q = tourne(-11.8, 1, [0, 0], [0, 0]), u = [-.737, .676], a = n === 3 ? .6 : .66, b = n === 3 ? .5 : .4; // longue lame fine : écrasée en largeur, pas en longueur
    const m = [b + (a - b) * u[0] * u[0], (a - b) * u[0] * u[1], (a - b) * u[0] * u[1], b + (a - b) * u[1] * u[1]], r = [q[0] * m[0] + q[2] * m[1], q[1] * m[0] + q[3] * m[1], q[0] * m[2] + q[2] * m[3], q[1] * m[2] + q[3] * m[3]];
    if (n === 5) await pose(e, arme, 0); await pose(e, await pc(n === 5 ? 'M0 480 H500 V1022 H0Z' : 'M0 580 L396 580 L452 640 L430 700 L200 1022 L0 1022Z', [...r, 279 - r[0] * 433 - r[2] * 587, 607 - r[1] * 433 - r[3] * 587], lame), 0); if (n === 3) await pose(e, arme, 0); }
  if (n === 4) { const D = 'M362 598 L396 588 L424 640 L408 680 L300 790 L205 862 L258 742Z';
    await pose(e, await pc(D, tourne(-11.8, .66, [410, 622], [276, 612]), lame), 0); await pose(e, arme, 0);
    await ecrit(e, 'dague'); } // la même lame dans la main gauche
  const [gx, gy] = T.pose(290, 591); await ecrit(await piece(e, TOUT, [1, 0, 0, 1, prise[0] - gx, prise[1] - gy]), 'epee');
}
