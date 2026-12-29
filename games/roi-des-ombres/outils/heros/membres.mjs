// À lancer après detourer.mjs (0 à 2 relisent son résultat). Sépare les deux bras du corps pour articule.js et met l'épée dans la main droite.
// Tenues 0 à 2, 6 et 7 ; pour 3 à 5, assembler.mjs l'a déjà fait. <n>-tronc : sans les bras ; -membre : bras droit ; -loin : bras gauche.
import * as P from './pieces.mjs'; import { TENUES } from './tenues.mjs'; import { MANCHE_PRES, COTE } from './assembler.mjs';
const { garde, efface, pose, peint, png, piece, tourne, L, H } = P, A = new URL('../../assets/', import.meta.url).pathname, TOUT = `M0 0H${L}V${H}H0Z`;
const ecrit = (b, f) => png(b).webp({ quality: 90, alphaQuality: 97 }).toFile(`${A}${f}.webp`);
const eclaire = (b, k) => { const o = Buffer.from(b); for (let i = 0; i < o.length; i += 4) for (let c = 0; c < 3; c++) o[i + c] = Math.min(255, b[i + c] * k); return o; };
const LOIN = {
  0: ['M326 330 L360 345 L352 430 L326 500 L318 516 L330 545 L330 655 L268 655 L276 590 L302 515 L312 440 L330 370Z', 'M260 512 L318 512 L328 556 L328 655 L260 655Z'],
  1: ['M312 330 L336 330 L336 400 L316 470 L330 505 L322 570 L320 650 L255 650 L262 585 L268 470 L290 440 L300 380Z', 'M255 464 L300 484 L330 510 L320 560 L320 650 L255 650Z'],
  2: ['M314 262 L342 272 L340 340 L318 420 L305 456 L318 515 L318 625 L264 625 L268 560 L284 455 L288 370 L308 295Z', 'M262 456 L305 456 L318 516 L318 625 L262 625Z'],
};
for (const n of [0, 1, 2]) {
  const T = TENUES[n], q = (x, y) => (T.pose ? T.pose(x, y) : [x, y]), S = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => q(+x, +y).map((v) => v.toFixed(1)).join(' ')), t = `tenues/${n}`;
  const c = await P.charge(`${t}-corps.webp`), AVANT = S('M470 428 L486 420 L545 446 L512 474 L484 506 L466 524 L452 520 L430 494 L436 478Z');
  // la main droite sort de la poche : celle de gauche, éclaircie, au bout du bandage
  const w0 = q(291, 556), w1 = q(449, 509), m = tourne(30, 1.14, w0, w1), va = ([x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]].map(Math.round);
  const main = await piece(eclaire(c, 1.22), S('M266 548 L300 544 L305 562 L296 580 L304 576 L316 567 L320 585 L312 616 L296 622 L262 598Z'), m);
  const PAN = 'M509 290 L604 290 L604 398 L527 390 L525 362 L517 332Z', membre = await garde(c, S(MANCHE_PRES)); if (n === 1) await efface(membre, PAN); // le pan de l'écharpe reste au corps
  await pose(membre, await garde(c, S('M480 426 L500 434 L522 446 L512 474 L486 506 L466 521 L434 490 L452 468 L470 447Z')), 0); await pose(membre, main, 0); await ecrit(membre, `${t}-membre`);
  // le bras gauche, caché aux trois quarts sur le dessin : c'est le droit, dans l'ombre, posé sur les mêmes articulations
  const E = q(512, 436), M = va(q(290, 591)), E2 = [[320, 478], [300, 458], [302, 432]][n], M2 = q(290, 591), angle = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]), long = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const m2 = tourne((angle(E2, M2) - angle(E, M)) * 180 / Math.PI, long(E2, M2) / long(E, M), E, E2), sombre = eclaire(membre, .76);
  let gauche = await piece(await garde(sombre, S('M480 388 L548 388 L556 430 L560 470 L560 640 L380 640 L380 500 L440 474Z')), TOUT, m2);
  // sans le coin de manche qui dépassait du coude comme un os, et sans vide entre la manche et la peau
  gauche = await efface(gauche, S('M180 340 L296 340 L290 372 L268 408 L262 446 L180 452Z'));
  const trait = 'fill="none" stroke="#141320" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  const peau = await peint(`<path d="${S('M267 420 L322 414 L317 448 L266 450Z')}" fill="#a08473"/><path d="${S('M296 540 L305 541 L322 556 L304 588 L288 566Z')}" fill="#85696f"/><path d="${S('M305 541 L323 556')}" ${trait}/>`);
  await pose(peau, gauche, 0); gauche = peau;
  await pose(gauche, await peint(`<path d="${S('M291 370 L268 408 L262 444')}" ${trait}/>`), 0);
  if (n === 1) await pose(gauche, await garde(c, 'M255 462 L286 466 L332 508 L324 574 L300 584 L262 586Z'), 0); // son brassard
  await pose(gauche, await piece(await garde(sombre, S(MANCHE_PRES)), TOUT, tourne(9, 1, q(508, 268), q(334, 266))), .3, 0, 4, 4); await ecrit(gauche, `${t}-loin`);
  // le corps sans ses bras : ce que l'avant-bras cachait revient, avec la toile du sweat et du jean d'à côté
  let z = await efface(await efface(Buffer.from(c), LOIN[n][1]), AVANT);
  const fond = await garde(await piece(c, TOUT, [1, 0, 0, 1, 2, -58]), S('M424 470 L480 470 L483 540 L424 540Z')), sweat = await garde(await piece(c, TOUT, [1, 0, 0, 1, 10, 58]), S('M424 410 L482 410 L481 472 L440 486 L424 492Z'));
  await pose(fond, z, 0); const dessous = await garde(fond, S('M424 380 L483 380 L483 560 L424 560Z')); await pose(dessous, sweat, 0); await pose(dessous, await peint(`<path d="${S('M482 471 L440 486 L424 492')}" fill="none" stroke="#141320" stroke-width="2.6"/>`), 0);
  const bouche = await garde(dessous, AVANT); await pose(z, bouche, 0);
  await efface(z, S(COTE)); await efface(z, S('M484 468 L560 440 L560 535 L486 535Z'));
  if (n === 1) { const e = await peint('<path d="M470 286 L514 302 L534 386 L484 352Z" fill="#46321f"/><path d="M474 292 L512 306 L520 336 L482 318Z" fill="#7d6038"/>', .6); await pose(e, await garde(c, PAN), 0); await pose(e, z, 0); z = e; } // l'écharpe continue derrière le bras
  await pose(z, await peint(`<path d="${S('M534 246 L514 268 L494 281 L484 315 L487 360 L481 400 L475 428 L481 470 L484 506')}" fill="none" stroke="#100e1a" stroke-width="3.2" stroke-linejoin="round"/>`), 0);
  await ecrit(z, `${t}-tronc`);
  await pose(c, main, .4, 2, 4, 5); await ecrit(c, `${t}-corps`);
  const g = q(290, 591), p = va(g); await ecrit(await piece(await P.charge(`${t}-epee.webp`), TOUT, [1, 0, 0, 1, p[0] - g[0], p[1] - g[1]]), `${t}-epee`);
  const doigts = [[262, 560], [280, 581], [284, 592], [290, 604], [292, 616], [312, 612], [320, 585], [317, 570], [302, 582], [294, 580], [296, 560]];
  console.log(n, 'bras droit :', JSON.stringify({ main: p, poing: doigts.map(([x, y]) => va(q(x, y))), poing2: doigts.map(([x, y]) => va(q(x, y))).map(([x, y]) => [m2[0] * x + m2[2] * y + m2[4], m2[1] * x + m2[3] * y + m2[5]].map(Math.round)), dec: [p[0] - g[0], p[1] - g[1]].map(Math.round), coude: q(512, 436).map(Math.round), epaule: q(508, 268).map(Math.round) }));
}
const BRAS = 'M448 312 L522 318 L532 342 L556 366 L556 440 L532 470 L532 512 L526 550 L508 572 L478 580 L446 548 L454 495 L468 470 L463 400 L452 350Z', VIDE = 'M448 326 L532 326 L600 340 L600 480 L540 500 L532 560 L508 574 L478 582 L446 548 L454 495 L468 470 L463 400 L452 350Z';
for (const f of ['tenues/6', 'roi']) {
  const c = await P.charge(`${f}-corps.webp`), m = await garde(c, BRAS), z = await peint('<path d="M436 480 L452 505 L484 590 L484 668 L436 668Z" fill="#0d0b0d"/>', .6); // la main cachait le bord du manteau
  await ecrit(m, `${f}-membre`); await ecrit(eclaire(await piece(m, TOUT, [1, 0, 0, 1, -140, 0]), .78), `${f}-loin`);
  await pose(z, await efface(await efface(Buffer.from(c), VIDE), 'M205 492 L256 492 L262 600 L205 606Z'), 0); await ecrit(z, `${f}-tronc`);
}
