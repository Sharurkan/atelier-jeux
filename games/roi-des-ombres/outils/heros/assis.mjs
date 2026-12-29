// Jambes assises des 8 tenues (palais), faites avec les pixels des corps debout : node assis.mjs [n…]
// Repère : le cadre du héros, assis, sol à 869. L'image couvre (117, 296) → (699, 919), voir roi.js.
import * as P from './pieces.mjs';
const { L, H, tourne, piece, pose, garde, recolore, peint } = P;
const SORTIE = new URL('../../assets/palais/', import.meta.url).pathname;
// Cuisse raccourcie : du bassin au genou, arrondie sur le dessus
const CUISSES = [['M392 448 Q470 436 536 470 Q584 498 578 548 Q560 584 508 584 Q462 580 440 560 Q400 548 380 540Z', 'M396 456 Q470 444 532 476 Q572 500 568 532', 'M384 540 Q440 552 462 574 Q510 592 566 566 L560 590 L440 590Z'],
  ['M400 448 Q330 438 276 468 Q232 498 238 548 Q256 580 304 580 Q352 578 374 560 Q392 550 404 540Z', 'M392 456 Q330 446 280 476 Q246 500 246 530', 'M402 540 Q368 552 350 574 Q300 588 250 564 L256 590 L370 590Z']];
export async function assis(n) {
  const z = Buffer.alloc(L * H * 4), jean = n < 3;
  const ombre = async (i, clair) => { const [f, h, b] = CUISSES[i]; return garde(await peint(`<path d="${h}" fill="none" stroke="${clair}" stroke-width="13" stroke-linecap="round" opacity=".4"/><path d="${b}" fill="#05040a" opacity=".75"/>`, 6), f); };
  if (jean) {
    const c = await P.charge(`tenues/2-corps.webp`), g = await P.charge('tenues/1-corps.webp');
    const PRES = 'M440 690 Q470 672 510 690 L520 740 L548 850 L570 1010 L480 1010 L486 860 L464 750Z', LOIN = 'M338 678 Q370 664 404 684 L424 790 L428 960 L270 960 L284 900 L356 860 L354 740Z';
    const T1 = [1.12, 0, -.13, .93, 0, 0], a = (m, d, v) => { m[4] = v[0] - m[0] * d[0] - m[2] * d[1]; m[5] = v[1] - m[1] * d[0] - m[3] * d[1]; return m; };
    // bassin et cuisses : la toile du jean, tournée le long de la cuisse
    await pose(z, await garde(await piece(c, 'M300 470 H480 V640 H300Z', [1, 0, 0, 1, 0, 0]), 'M318 452 L474 452 L470 560 L330 560Z'), 0);
    await pose(z, await piece(c, LOIN, a([1.12, 0, .05, 1, 0, 0], [372, 690], [290, 556])), .4);
    await pose(z, await piece(c, PRES, a(T1, [478, 690], [522, 556])), .4);
    for (const i of [1, 0]) {
      const t = await piece(c, i ? 'M322 480 L402 500 L398 660 L336 660Z' : 'M404 500 L478 500 L486 678 L440 678Z', tourne(i ? 48 : -58, 1.55, i ? [360, 570] : [446, 590], i ? [318, 512] : [480, 514]));
      const fond = await peint(`<path d="${CUISSES[i][0]}" fill="${i ? '#0b0d1c' : '#28354c'}"/>`); await pose(fond, await garde(t, CUISSES[i][0]), 0);
      await pose(fond, await ombre(i, i ? '#2c3750' : '#5a6d8c'), 0);
      await pose(fond, await peint(`<path d="${CUISSES[i][0]}" fill="none" stroke="#0c0b14" stroke-width="3"/>`), 0); await pose(z, fond, .5);
      const [gx, gy] = i ? [286, 548] : [518, 546]; // le genou déchiré
      await pose(z, await piece(c, i ? 'M336 660 Q360 654 382 670 L378 712 L346 712Z' : 'M446 684 Q470 662 500 684 L498 734 L468 738 L448 716Z', a([1.1, 0, 0, 1.1, 0, 0], i ? [360, 688] : [472, 704], [gx, gy])), 0);
    }
    if (n === 1) await pose(z, await piece(g, 'M438 640 L494 640 L500 700 L476 742 L440 716Z', a([1.25, 0, 0, 1.2, 0, 0], [468, 690], [522, 552])), .4);
  } else {
    const brut = await P.charge('roi-corps.webp'), r = n === 7 ? brut : recolore(brut, P.COULEURS[n]), v = n === 7 || n === 6;
    const x0 = v ? 0 : 38;
    // le pan du manteau tombe entre les genoux
    await pose(z, await piece(r, 'M250 446 L470 446 L478 640 L446 690 L440 905 L330 905 L300 850 L250 800Z', null, .8, (x, y) => [345 + (x - 398) * .95, y < 530 ? y - (v ? 0 : 46) : (v ? 530 : 484) + (y - 530) * 1.32]), 0);
    await pose(z, await piece(r, 'greve', tourne(3, 1.03, [450, 1000], [268, 862], -1)), .5);
    await pose(z, await piece(r, 'greve', tourne(-3, 1.08, [480, 1000], [528, 874])), .5);
    for (const i of [1, 0]) {
      const t = await piece(r, 'M286 470 L462 470 L470 700 L262 700Z', tourne(i ? 62 : -62, 1.25, [350, 570], i ? [310, 512] : [486, 514]));
      const fond = await peint(`<path d="${CUISSES[i][0]}" fill="${{ 3: '#141d40', 4: '#141022', 5: '#0d0b0d', 6: '#0c0b10', 7: '#0c0b0c' }[n]}"/>`); await pose(fond, await garde(t, CUISSES[i][0]), 0);
      await pose(fond, await ombre(i, { 3: '#5b7cc4', 4: '#5c4a90', 5: '#6a6266', 6: '#625a78', 7: '#665f5c' }[n]), 0); await pose(z, fond, .55);
      await pose(z, await piece(r, 'M418 664 L470 676 L466 712 L480 722 L474 752 L440 800 L412 770 L396 704Z', i ? tourne(4, 1.1, [440, 722], [276, 566], -1) : tourne(-4, 1.15, [440, 722], [524, 570])), .55);
    }
  }
  await P.png(z).extract({ left: 117, top: 296, width: 582, height: 623 }).webp({ quality: 90, alphaQuality: 96 }).toFile(`${SORTIE}jambes-${n}.webp`);
}
const N = process.argv.slice(2).map(Number); for (const n of N.length ? N : [0, 1, 2, 3, 4, 5, 6, 7]) await assis(n);
