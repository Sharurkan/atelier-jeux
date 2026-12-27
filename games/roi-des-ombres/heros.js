// Le héros : squelette simple, tenues composées de pièces, armes. Repère : pieds en (0,0), tourné vers la droite, ~250 de haut.
import { dur, doux, plein, rond, ligne, segment, membre, pli, halo, flammes } from './trait.js';

// Poses clés d'un coup : [moment, main x, main y, angle de l'arme, buste penché, avancée]
const REPOS = [0, -30, -112, 2.5, 2, 0];
const COUPS = [
  [REPOS, [0.22, -34, -196, 3.9, -7, -10], [0.36, 48, -150, 6.75, 18, 46], [0.56, 44, -112, 7.15, 20, 48], [1, -30, -112, 8.78, 2, 0]],
  [REPOS, [0.2, -44, -96, 2.75, 6, -6], [0.36, 52, -186, -0.75, 8, 44], [0.56, 30, -214, -1.35, 0, 42], [1, -30, -112, -3.78, 2, 0]],
  [REPOS, [0.22, -46, -142, 0.1, -4, -18], [0.36, 66, -144, 0.02, 22, 58], [0.58, 60, -140, 0.1, 18, 54], [1, -30, -112, 2.5, 2, 0]],
];
const P = [0, 0, 0, 0, 0, 0];
function pose(combo, k) {
  const l = COUPS[combo];
  let i = 0;
  while (i < l.length - 2 && k > l[i + 1][0]) i++;
  const a = l[i];
  const b = l[i + 1];
  let u = Math.min(1, Math.max(0, (k - a[0]) / (b[0] - a[0])));
  u = i === 1 ? u * u : 1 - (1 - u) * (1 - u);
  for (let j = 0; j < 6; j++) P[j] = a[j] + (b[j] - a[j]) * u;
  return P;
}

export function dessineArme(c, a, t = 0) {
  // Main en (0,0), lame vers +x.
  const L = a.lueur;
  if (a.forme === 'dague' || a.forme === 'double') {
    if (L) halo(c, 34, 0, 46, L, 0.55, 22);
    segment(c, -11, 0, 5, 0, 3.4, 3.4, a.c3, '#00000055');
    dur(c, [6, -9, 11, -9, 11, 9, 6, 9]);
    plein(c, a.c3, 1.6);
    dur(c, [11, -5, 44, -7, 64, 1, 42, 6, 11, 5]);
    plein(c, a.c1, 1.8);
    dur(c, [12, 1, 42, 0, 64, 1, 42, 6, 11, 5]);
    c.fillStyle = a.c2;
    c.fill();
  } else if (a.forme === 'katana') {
    if (L) halo(c, 62, -4, 82, L, 0.55, 26);
    segment(c, -26, 1, 6, 0, 3.6, 3.6, a.c3, '#00000055');
    for (let i = -22; i < 4; i += 7) ligne(c, a.c2, 1.2, i, -3, i + 4, 3);
    rond(c, 9, 0, 3.4, 9);
    plein(c, '#d9b463', 1.6);
    c.beginPath();
    c.moveTo(12, -4);
    c.quadraticCurveTo(70, -13, 124, -20);
    c.quadraticCurveTo(118, -8, 100, -3);
    c.quadraticCurveTo(60, 3, 12, 4);
    c.closePath();
    plein(c, a.c1, 1.8);
    c.beginPath();
    c.moveTo(12, 1);
    c.quadraticCurveTo(66, -4, 124, -20);
    c.quadraticCurveTo(118, -8, 100, -3);
    c.quadraticCurveTo(60, 3, 12, 4);
    c.fillStyle = a.c2;
    c.fill();
  } else if (a.forme === 'epee') {
    if (L) halo(c, 70, 0, 92, L, 0.6, 38);
    segment(c, -28, 0, 6, 0, 4, 4, a.c3, '#00000055');
    rond(c, -31, 0, 5);
    plein(c, a.c2, 1.6);
    dur(c, [4, -20, 12, -15, 18, 0, 12, 15, 4, 20, 9, 0]);
    plein(c, a.c3, 1.8);
    dur(c, [14, -11, 30, -14, 104, -11, 134, 1, 104, 13, 30, 15, 14, 11]);
    plein(c, a.c1, 2);
    dur(c, [15, 2, 104, 2, 134, 1, 104, 13, 30, 15, 14, 11]);
    c.fillStyle = a.c2;
    c.fill();
    const k = 0.55 + 0.45 * Math.sin(t * 4);
    c.globalAlpha *= k;
    ligne(c, L ?? a.c2, 3, 26, -2, 100, -2);
    c.globalAlpha /= k;
  } else if (a.forme === 'lance') {
    if (L) halo(c, 92, 0, 60, L, 0.7, 32);
    segment(c, -78, 0, 76, 0, 3.2, 3.2, a.c3, '#00000055');
    dur(c, [70, -6, 84, -16, 90, -6, 132, 0, 90, 6, 84, 16, 70, 6]);
    plein(c, a.c1, 2);
    dur(c, [72, 1, 132, 0, 90, 6, 84, 16, 70, 6]);
    c.fillStyle = a.c2;
    c.fill();
    rond(c, 66, 0, 5);
    plein(c, a.c2, 1.4);
  } else if (a.forme === 'faux') {
    if (L) halo(c, 74, 26, 80, L, 0.6);
    segment(c, -70, 0, 92, 0, 3.4, 3.4, a.c3, '#00000055');
    c.beginPath();
    c.moveTo(80, -9);
    c.quadraticCurveTo(118, -10, 116, 30);
    c.quadraticCurveTo(108, 72, 58, 88);
    c.quadraticCurveTo(92, 56, 90, 28);
    c.quadraticCurveTo(90, 12, 78, 8);
    c.closePath();
    plein(c, a.c1, 2);
    c.beginPath();
    c.moveTo(94, 34);
    c.quadraticCurveTo(92, 60, 58, 88);
    c.quadraticCurveTo(92, 56, 90, 28);
    c.quadraticCurveTo(90, 12, 78, 8);
    c.quadraticCurveTo(96, 12, 94, 34);
    c.lineWidth = 3;
    c.strokeStyle = a.c2;
    c.stroke();
    rond(c, 84, 0, 6);
    plein(c, a.c2, 1.4);
  }
}

// Mèches : [base x, base y, pointe x, pointe y, ...] enchaînées, avec un léger vent sur les pointes.
function meches(c, l, vent, coul, e) {
  c.beginPath();
  c.moveTo(l[0], l[1]);
  for (let i = 2; i < l.length; i += 4) {
    const px = l[i] + vent * (0.5 + (i % 3) * 0.3);
    const py = l[i + 1];
    const bx = l[i + 2];
    const by = l[i + 3];
    const ax = l[i - 2];
    const ay = l[i - 1];
    c.quadraticCurveTo(ax + (px - ax) * 0.35 + (py - ay) * 0.14, ay + (py - ay) * 0.45 - (px - ax) * 0.14, px, py);
    c.quadraticCurveTo(bx + (px - bx) * 0.4, by + (py - by) * 0.4, bx, by);
  }
  c.closePath();
  plein(c, coul, e);
}
const ARRIERE = {
  court: [16, -20, 6, -36, -2, -28, -14, -36, -16, -22, -34, -22, -24, -8, -36, 2, -22, 6, -27, 18, -14, 16, -10, 24, -4, 12],
  pique: [18, -20, 24, -44, 8, -30, 2, -54, -6, -32, -24, -50, -20, -26, -46, -30, -28, -10, -48, 4, -24, 6, -32, 24, -14, 16, -10, 26, -4, 12],
  queue: [16, -20, 8, -35, -2, -28, -14, -34, -18, -22, -30, -18, -24, -6, -30, 6, -20, 10, -20, 20, -10, 14],
  long: [18, -20, 14, -40, 4, -29, -6, -42, -14, -27, -32, -32, -26, -14, -52, 8, -30, 12, -62, 40, -32, 34, -56, 72, -24, 50, -28, 74, -10, 30],
};
const DEVANT = {
  court: [-19, -2, -20, 12, -13, -6, -8, 6, -5, -9, 2, 4, 6, -10, 12, 2, 14, -10, 21, 0, 21, -14, 20, -26, 8, -28, -4, -36, -12, -26, -26, -26, -20, -14],
  pique: [-20, -2, -22, 14, -13, -7, -7, 5, -4, -10, 5, 6, 8, -11, 15, 2, 16, -11, 23, -2, 21, -16, 27, -32, 12, -28, 6, -46, -4, -31, -20, -42, -20, -20],
  queue: [-19, -2, -23, 18, -14, -6, -9, 3, -6, -10, 7, 7, 8, -11, 13, 0, 14, -11, 23, 6, 21, -14, 18, -27, 6, -28, -4, -33, -12, -26, -22, -26, -20, -14],
  long: [-20, -2, -26, 26, -14, -5, -9, 6, -5, -10, 4, 8, 7, -12, 15, 3, 15, -12, 25, 10, 22, -15, 26, -28, 12, -29, 2, -42, -6, -30, -22, -36, -20, -18],
};

function tete(c, T, t, o) {
  const [cb, co, cl] = T.cheveux;
  const vent = Math.sin(t * 2.1) * 2.4 - (o.vent ?? 0) * 6;
  if (T.coiffe === 'queue') {
    c.beginPath();
    c.moveTo(-18, -16);
    c.bezierCurveTo(-48, -26, -48 + vent * 2, 14, -66 + vent * 4, 34);
    c.bezierCurveTo(-46 + vent * 2, 32, -34, 14, -16, -6);
    c.closePath();
    plein(c, co);
    ligne(c, cl, 2, -30, -14, -42 + vent, 4, -52 + vent * 2, 22);
  }
  meches(c, ARRIERE[T.coiffe], vent * 1.4, co);
  // Cou
  segment(c, -5, 14, -7, 32, 7, 8, T.peau[1], T.peau[1]);
  // Visage de trois quarts
  c.beginPath();
  c.moveTo(-17, -12);
  c.quadraticCurveTo(-18, 6, -12, 13);
  c.lineTo(5, 26);
  c.quadraticCurveTo(10, 27, 13, 22);
  c.quadraticCurveTo(19, 13, 19, 7);
  c.lineTo(21, 4);
  c.lineTo(19, -2);
  c.quadraticCurveTo(21, -22, 2, -24);
  c.quadraticCurveTo(-15, -24, -17, -12);
  c.closePath();
  plein(c, T.peau[0]);
  // Ombre des cheveux et de la mâchoire
  dur(c, [-17, -12, 20, -14, 19, -7, 14, -4, 8, -8, 3, 0, -3, -6, -8, 3, -9, 15, -12, 13, -17, 2]);
  c.fillStyle = T.peau[1];
  c.fill();
  rond(c, -13, 5, 4, 6, -0.2);
  plein(c, T.peau[0], 1.4);
  if (o.yeuxFermes) {
    ligne(c, '#1a1220', 2.4, -3, 5, 3, 7, 8, 5);
    ligne(c, '#1a1220', 2.2, 13, 5, 17, 6, 19, 4);
  } else {
    // Yeux : blanc, iris haut, reflet, paupière épaisse
    dur(c, [-4, 0, 7, 1, 7.5, 7, 4, 9.5, -1, 9, -4, 5]);
    c.fillStyle = '#fff';
    c.fill();
    dur(c, [12.5, 1, 19, 0, 18.5, 7, 15, 9, 12.5, 7]);
    c.fill();
    c.fillStyle = T.yeux;
    rond(c, 3, 4.8, 3.3, 4.7);
    c.fill();
    rond(c, 15.8, 4.6, 2.3, 4.4);
    c.fill();
    c.fillStyle = '#140d1c';
    rond(c, 3.3, 4.6, 1.3, 2.5);
    c.fill();
    rond(c, 16, 4.4, 1, 2.3);
    c.fill();
    c.fillStyle = '#fff';
    rond(c, 1.9, 2.7, 1.2);
    c.fill();
    rond(c, 14.9, 2.6, 0.9);
    c.fill();
    c.fillStyle = '#17101f';
    dur(c, [-7, 0.5, -3, -1.8, 7.5, 0.4, 8, 3, -2.5, 1.4]);
    c.fill();
    dur(c, [11.6, 0.6, 19.6, -1.8, 20, 0.2, 12, 3]);
    c.fill();
  }
  // Sourcils, nez, bouche
  ligne(c, co, 2.2, -5, -5.5, 6, -2.2);
  ligne(c, co, 2, 12, -2.2, 18, -5);
  ligne(c, T.peau[1], 1.5, 12, 11, 13.6, 12.6);
  if (o.crie) {
    dur(c, [6, 16, 15, 15.5, 13, 21, 8, 21]);
    c.fillStyle = '#5b1420';
    c.fill();
  } else ligne(c, '#6b3038', 1.6, 7.5, 18, 13, 17.4);
  meches(c, DEVANT[T.coiffe], vent * 0.5, cb);
  // Reflet des cheveux, en dents
  c.beginPath();
  c.moveTo(-15, -17);
  c.lineTo(-8, -13);
  c.lineTo(-7, -18);
  c.lineTo(1, -14);
  c.lineTo(3, -19);
  c.lineTo(11, -15);
  c.lineTo(15, -19);
  c.quadraticCurveTo(2, -27, -15, -17);
  c.fillStyle = cl;
  c.fill();
  if (T.couronne) {
    dur(c, [-20, -17, -24, -32, -13, -25, -7, -38, 1, -27, 9, -43, 13, -27, 24, -33, 22, -17, 2, -22]);
    plein(c, T.couronne);
    dur(c, [-20, -17, -13, -25, 1, -27, 13, -27, 22, -17, 2, -22]);
    c.fillStyle = '#00000033';
    c.fill();
    rond(c, 7, -26, 2.6, 3.4);
    plein(c, T.yeux, 1);
  }
  if (T.aura && !o.yeuxFermes) {
    halo(c, 3, 5, 11, T.yeux, o.lueur ?? 0.45);
    halo(c, 16, 5, 8, T.yeux, o.lueur ?? 0.4);
    const a = c.globalAlpha;
    c.globalAlpha = a * 0.6;
    ligne(c, T.yeux, 2, 1, 4, -13 - vent, 0 + Math.sin(t * 7), -26 - vent * 2, 2);
    c.globalAlpha = a;
  }
}

/**
 * o : { t, combo, k (coup 0..1 ou <0), course (0..1), arme, crie, yeuxFermes, blanc }
 */
export function dessineHeros(c, T, o) {
  const t = o.t;
  const souffle = Math.sin(t * 2.4);
  const p = o.k >= 0 ? pose(o.combo, o.k) : pose(0, 0);
  const cours = o.course ?? 0;
  const rythme = t * 13;
  const lean = p[4] + cours * 16;
  const av = p[5];
  const hx = av;
  const hy = -112 + souffle * 1.2 + (av > 10 ? 9 : 0) + cours * Math.abs(Math.sin(rythme)) * -7;
  const nx = hx + 2 + lean;
  const ny = hy - 68 + souffle * 1.2;
  const vent = cours + (av > 10 ? 0.7 : 0);
  const v1 = Math.sin(t * 2.6) * 6 - vent * 26;
  const v2 = Math.sin(t * 2.6 + 1) * 8 - vent * 34;
  const [h0, h1, hl] = T.haut;
  const [b0, b1] = T.bas;

  if (T.aura) {
    halo(c, hx, -120, 120, T.aura, 0.4, 165);
    c.save();
    c.translate(hx - 6, 4);
    flammes(c, t, 52, 200, T.aura, 0.35, 9);
    c.restore();
  }
  if (T.ailes) {
    for (let s = 0; s < 2; s++) {
      for (let i = 0; i < 6; i++) {
        const a = -2.65 + i * 0.27 + Math.sin(t * 1.8 + i * 0.3) * 0.06 + s * 0.12;
        const l = (150 - i * 13) * (s ? 0.72 : 1);
        c.save();
        c.translate(nx - 12, ny + 26);
        c.rotate(a);
        c.globalAlpha = o.blanc ? 1 : 0.88;
        dur(c, [0, -4, l * 0.5, -14, l, 2, l * 0.55, 10, 0, 5]);
        plein(c, s ? '#ffffff' : T.ailes, 1.4);
        c.restore();
      }
    }
    halo(c, nx - 50, ny - 20, 110, T.ailes, 0.35);
  }
  if (T.cape) {
    c.beginPath();
    c.moveTo(nx - 18, ny + 4);
    c.bezierCurveTo(nx - 46, hy - 10, hx - 54 + v1, hy + 40, hx - 78 + v2, -8);
    for (let i = 1; i <= 4; i++) c.lineTo(hx - 78 + v2 + i * 19, i % 2 ? -26 - i * 2 : -4);
    c.bezierCurveTo(hx + 8, hy + 30, nx + 14, hy, nx + 12, ny + 4);
    c.closePath();
    plein(c, T.cape[0]);
    c.beginPath();
    c.moveTo(nx - 6, ny + 8);
    c.bezierCurveTo(nx - 26, hy, hx - 30 + v1, hy + 46, hx - 40 + v2, -10);
    c.lineTo(hx - 21 + v2, -28);
    c.bezierCurveTo(hx - 6, hy + 30, nx + 6, hy, nx + 6, ny + 8);
    c.fillStyle = T.cape[1];
    c.fill();
    ligne(c, T.cape[2], 2, hx - 76 + v2, -11, hx - 59 + v2, -28, hx - 40 + v2, -6, hx - 21 + v2, -30, hx - 2 + v2, -6);
  }
  // Pan arrière du manteau (doublure visible)
  const L = T.long ? 112 * T.long : 0;
  if (L) {
    c.beginPath();
    c.moveTo(nx - 12, ny + 30);
    c.bezierCurveTo(hx - 34, hy + 10, hx - 34 + v1 * 0.6, hy + L * 0.5, hx - 46 + v2, hy + L * 0.92);
    c.lineTo(hx - 28 + v2, hy + L * 0.8);
    c.lineTo(hx - 14 + v1, hy + L);
    c.lineTo(hx + 6 + v1 * 0.6, hy + L * 0.82);
    c.lineTo(hx + 22 + v1 * 0.4, hy + L * 0.9);
    c.lineTo(hx + 16, hy);
    c.closePath();
    plein(c, T.doublure);
    c.beginPath();
    c.moveTo(hx - 12, hy);
    c.lineTo(hx - 20 + v1 * 0.8, hy + L * 0.84);
    c.lineTo(hx - 14 + v1, hy + L);
    c.lineTo(hx + 6 + v1 * 0.6, hy + L * 0.82);
    c.lineTo(hx + 12, hy);
    c.fillStyle = '#00000044';
    c.fill();
  }

  // Bras arrière
  const a2 = o.arme?.forme === 'double';
  let mx = nx + 26 + souffle;
  let my = ny + 54;
  if (cours) { mx = nx + 20 + Math.sin(rythme) * 20; my = ny + 44; }
  if (o.k >= 0 && a2) { const q = Math.min(1, Math.max(0, (o.k - 0.3) / 0.2)); mx += 34 * q * (1 - Math.max(0, o.k - 0.6) * 2.5); my -= 26 * q; }
  let j = pli(nx + 11, ny + 11, mx, my, 34, 32, 1);
  let jx = j.x;
  let jy = j.y;
  if (a2) {
    c.save();
    c.translate(mx, my);
    c.rotate(o.k >= 0 ? -0.5 + Math.min(1, o.k * 2.6) * 1.4 : 0.5);
    dessineArme(c, o.arme, t);
    c.restore();
  }
  membre(c, nx + 11, ny + 11, jx, jy, mx, my, 9, 7.5, 6, h1, h1);
  rond(c, mx, my, 6.2);
  plein(c, T.long ? '#1a1524' : T.peau[1], 1.8);

  // Jambes : arrière puis avant
  for (let s = 0; s < 2; s++) {
    const fr = s === 1;
    let fx = fr ? -24 : 30;
    let fy = 0;
    if (av > 4) fx = fr ? -34 + av * 0.35 : 40 + av * 0.75;
    if (av < -4) fx = fr ? -34 : 24;
    if (cours) {
      const f = rythme + (fr ? 0 : Math.PI);
      fx = 6 + Math.cos(f) * 42;
      fy = -Math.max(0, Math.sin(f)) * 32;
    }
    const ax = hx + (fr ? -9 : 8);
    j = pli(ax, hy + 2, fx, fy - 12, 54, 52, -1);
    jx = j.x;
    jy = j.y;
    membre(c, ax, hy + 2, jx, jy, fx, fy - 12, 14, 10, 7, fr ? b0 : b1, b1);
    // Botte
    if (T.long || T.style === 'armure') {
      const ux = jx + (fx - jx) * 0.35;
      const uy = jy + (fy - 12 - jy) * 0.35;
      segment(c, ux, uy, fx, fy - 10, 10.5, 8.5, T.bottes, '#00000040', 1);
      ligne(c, hl, 2.4, ux - 9, uy, ux + 9, uy + 1);
    }
    c.beginPath();
    c.moveTo(fx - 10, fy - 14);
    c.lineTo(fx + 7, fy - 15);
    c.quadraticCurveTo(fx + 25, fy - 9, fx + 24, fy);
    c.lineTo(fx - 11, fy);
    c.closePath();
    plein(c, T.bottes);
    dur(c, [fx - 11, fy, fx + 24, fy, fx + 23, fy - 4, fx - 11, fy - 4]);
    c.fillStyle = '#00000055';
    c.fill();
    if (T.style === 'armure') {
      dur(c, [jx - 9, jy - 9, jx + 9, jy - 12, jx + 14, jy, jx + 5, jy + 12, jx - 7, jy + 7]);
      plein(c, T.epaule[0], 1.8);
      ligne(c, T.epaule[1], 1.8, jx - 7, jy - 6, jx + 9, jy - 8);
    }
  }

  // Buste
  doux(c, [nx - 21, ny + 3, nx + 2, ny - 3, nx + 19, ny + 6, nx + 20, ny + 32, hx + 13, hy - 14, hx + 16, hy + 9, hx - 15, hy + 10, hx - 13, hy - 14, nx - 24, ny + 28]);
  plein(c, h0);
  doux(c, [nx - 20, ny + 8, nx - 6, ny + 20, hx - 2, hy - 20, hx + 3, hy + 8, hx - 14, hy + 9, hx - 13, hy - 14, nx - 23, ny + 28]);
  c.fillStyle = h1;
  c.fill();
  if (T.style === 'sweat') {
    ligne(c, h1, 2, nx + 8, ny + 6, hx + 8, hy + 4);
    ligne(c, '#e8ebf0', 2, nx + 3, ny + 8, nx + 2, ny + 26);
    ligne(c, '#e8ebf0', 2, nx + 11, ny + 8, nx + 12, ny + 23);
    doux(c, [nx - 24, ny - 6, nx - 6, ny - 12, nx + 14, ny - 2, nx + 14, ny + 9, nx - 4, ny + 14, nx - 24, ny + 10]);
    plein(c, hl);
    doux(c, [nx - 24, ny + 2, nx - 4, ny + 6, nx + 14, ny + 4, nx - 2, ny + 14, nx - 24, ny + 10]);
    c.fillStyle = h1;
    c.fill();
  } else {
    // Col ouvert, chemise, ceinture
    dur(c, [nx + 1, ny + 2, nx + 15, ny + 4, hx + 9, hy - 16, hx + 5, hy - 16]);
    c.fillStyle = T.style === 'armure' ? T.epaule[0] : '#12101a';
    c.fill();
    ligne(c, hl, 2.2, nx - 1, ny + 2, hx + 4, hy - 14);
    ligne(c, hl, 2.2, nx + 16, ny + 5, hx + 10, hy - 14);
    if (T.style === 'armure') {
      dur(c, [nx - 14, ny + 12, nx + 6, ny + 8, nx + 20, ny + 12, nx + 17, ny + 30, nx + 5, ny + 38, nx - 12, ny + 32]);
      plein(c, T.epaule[0], 1.8);
      dur(c, [nx + 6, ny + 14, nx + 11, ny + 22, nx + 6, ny + 31, nx + 1, ny + 22]);
      plein(c, T.yeux, 1);
      halo(c, nx + 6, ny + 22, 24, T.yeux, 0.8);
      ligne(c, T.epaule[1], 2, nx - 12, ny + 14, nx + 6, ny + 10, nx + 19, ny + 14);
    }
    dur(c, [hx - 15, hy - 9, hx + 15, hy - 9, hx + 16, hy - 1, hx - 15, hy - 1]);
    plein(c, '#1b1622', 1.4);
    dur(c, [hx + 3, hy - 10, hx + 12, hy - 10, hx + 12, hy, hx + 3, hy]);
    plein(c, hl, 1.2);
  }
  // Pan avant du manteau
  if (L) {
    c.beginPath();
    c.moveTo(nx - 20, ny + 26);
    c.lineTo(hx - 1, hy - 6);
    c.quadraticCurveTo(hx + 4 + v1 * 0.2, hy + L * 0.4, hx - 4 + v1 * 0.6, hy + L * 0.74);
    c.lineTo(hx - 16 + v1 * 0.8, hy + L * 0.64);
    c.lineTo(hx - 30 + v2 * 0.9, hy + L * 0.86);
    c.quadraticCurveTo(hx - 24 + v1 * 0.4, hy + L * 0.3, hx - 17, hy - 8);
    c.closePath();
    plein(c, h0);
    dur(c, [hx - 14, hy - 4, hx - 6, hy + 4, hx - 14 + v1 * 0.7, hy + L * 0.62, hx - 30 + v2 * 0.9, hy + L * 0.86, hx - 21 + v1 * 0.4, hy + L * 0.3]);
    c.fillStyle = h1;
    c.fill();
    c.beginPath();
    c.moveTo(hx - 1, hy - 4);
    c.quadraticCurveTo(hx + 4 + v1 * 0.2, hy + L * 0.4, hx - 4 + v1 * 0.6, hy + L * 0.74);
    c.lineTo(hx - 16 + v1 * 0.8, hy + L * 0.64);
    c.lineTo(hx - 30 + v2 * 0.9, hy + L * 0.86);
    c.lineWidth = 2.4;
    c.strokeStyle = hl;
    c.stroke();
  }

  // Tête
  c.save();
  c.translate(nx + 5, ny - 27);
  c.rotate((lean - 2) * 0.006 + souffle * 0.008);
  tete(c, T, t, { ...o, vent });
  c.restore();

  if (T.echarpe) {
    c.beginPath();
    c.moveTo(nx - 14, ny - 2);
    c.bezierCurveTo(nx - 44, ny - 4 + v1 * 0.4, nx - 62 + v1, ny + 22, nx - 92 + v2, ny + 18 + Math.sin(t * 4) * 9);
    c.lineTo(nx - 84 + v2, ny + 34 + Math.sin(t * 4 + 0.6) * 8);
    c.bezierCurveTo(nx - 54 + v1, ny + 36, nx - 36, ny + 18, nx - 10, ny + 12);
    c.closePath();
    plein(c, T.echarpe[0]);
    doux(c, [nx - 21, ny - 7, nx - 2, ny - 4, nx + 16, ny - 6, nx + 18, ny + 5, nx + 2, ny + 13, nx - 20, ny + 8]);
    plein(c, T.echarpe[0]);
    doux(c, [nx - 19, ny + 2, nx, ny + 5, nx + 17, ny + 1, nx + 2, ny + 13, nx - 18, ny + 9]);
    c.fillStyle = T.echarpe[1];
    c.fill();
  }
  if (T.fourrure) {
    const f = [];
    for (let i = 0; i <= 8; i++) f.push(nx - 27 + i * 5.6, ny - 4 + Math.abs(i - 4) * -1.6 - (i % 2 ? 6 : 0));
    for (let i = 8; i >= 0; i--) f.push(nx - 26 + i * 5.4, ny + 9 + (i % 2 ? 7 : 0));
    dur(c, f);
    plein(c, T.fourrure[0]);
    for (let i = 1; i < 8; i += 2) ligne(c, T.fourrure[1], 2, nx - 26 + i * 5.4, ny + 4, nx - 26 + i * 5.4, ny + 12);
  }

  // Bras avant et arme
  let ex = nx - 14 + (p[1] - REPOS[1]) * 0.9 - 14;
  let ey = p[2] + souffle;
  let ang = p[3];
  if (o.k >= 0 && o.k < 1) ex = p[1] + av * 0.55;
  if (cours) { ex = nx - 26 - Math.sin(rythme) * 14; ey = ny + 58; ang = 2.75; }
  const sx = nx - 14;
  const sy = ny + 12;
  const d = Math.hypot(ex - sx, ey - sy);
  if (d > 66) { ex = sx + ((ex - sx) * 66) / d; ey = sy + ((ey - sy) * 66) / d; }
  j = pli(sx, sy, ex, ey, 34, 33, 1);
  jx = j.x;
  jy = j.y;
  if (o.arme) {
    c.save();
    c.translate(ex, ey);
    c.rotate(ang);
    dessineArme(c, o.arme, t);
    c.restore();
  }
  membre(c, sx, sy, jx, jy, ex, ey, 10, 8.2, 6.5, h0, h1);
  if (T.long) {
    const qx = jx + (ex - jx) * 0.68;
    const qy = jy + (ey - jy) * 0.68;
    segment(c, qx, qy, ex, ey, 8, 7, T.epaule?.[0] ?? h1, '#00000040');
    ligne(c, hl, 2, qx - 5, qy - 5, qx + 5, qy + 5);
  }
  rond(c, ex, ey, 6.8);
  plein(c, T.long ? '#1a1524' : T.peau[0], 1.8);
  if (T.epaule) {
    dur(c, [sx - 19, sy - 2, sx - 15, sy - 17, sx + 3, sy - 21, sx + 14, sy - 10, sx + 10, sy + 5, sx - 5, sy + 12, sx - 17, sy + 10]);
    plein(c, T.epaule[0]);
    ligne(c, T.epaule[1], 2.4, sx - 15, sy + 6, sx - 4, sy + 7, sx + 8, sy + 1, sx + 11, sy - 8);
    if (T.style === 'armure') {
      dur(c, [sx - 17, sy - 12, sx - 34, sy - 34, sx - 5, sy - 19]);
      plein(c, T.epaule[1], 1.8);
    }
  }
}
