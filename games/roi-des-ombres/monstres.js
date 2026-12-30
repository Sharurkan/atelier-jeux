// Les monstres et leurs ombres. Repère : pieds en (0,0), tournés vers la gauche, ~130 de haut (x1).
// p : [clair, base, ombre, détail]. a : élan de l'attaque 0..1.
import { dessineRoi } from './roi.js';
import { enImage, enAttaque, reperes, dessineBoss, largeur } from './boss.js';
import { FORMES_OMBRE, derriere, devant, fumee, sceauSol, graveSceau, etincelles } from './formes.js';
import { dur, doux, plein, rond, ligne, segment, membre, halo, flammes } from './trait.js';


function oeil(c, x, y, l, coul, h = l * 0.5) {
  dur(c, [x - l, y - h * 0.6, x + l * 0.9, y + h * 0.1, x + l * 0.5, y + h, x - l * 0.6, y + h * 0.7]);
  c.fillStyle = coul;
  c.fill();
  halo(c, x, y, l * 2.6, coul, 0.8);
}

const CORPS = {
  coffre(c, t, p, o, a) {
    const g = 0.25 + 0.12 * Math.sin(t * 5) + a * 0.5; // gueule
    c.translate(-a * 26, -Math.abs(Math.sin(t * 5)) * 4);
    dur(c, [-52, -44, 52, -44, 46, 0, -46, 0]); plein(c, p[1]);
    dur(c, [10, -44, 52, -44, 46, 0, 10, 0]); c.fillStyle = p[2]; c.fill();
    dur(c, [-50, -26, 50, -26, 49, -18, -49, -18]); c.fillStyle = p[3]; c.fill();
    dur(c, [-50, -46, 50, -46, 46, -58, -46, -58]); c.fillStyle = '#2a0610'; c.fill();
    c.save(); c.translate(52, -46); c.rotate(g);
    dur(c, [-104, 0, -100, -30, -78, -44, -26, -44, -4, -30, 0, 0]); plein(c, p[0]);
    dur(c, [-40, 0, -38, -44, -26, -44, -4, -30, 0, 0]); c.fillStyle = p[1]; c.fill();
    dur(c, [-102, -10, -2, -10, 0, 0, -104, 0]); c.fillStyle = p[3]; c.fill();
    for (let i = 0; i < 7; i++) { dur(c, [-98 + i * 14, 0, -86 + i * 14, 0, -92 + i * 14, 15]); c.fillStyle = '#fff4dc'; c.fill(); }
    oeil(c, -74, -24, 11, o); oeil(c, -46, -24, 11, o);
    c.restore();
    for (let i = 0; i < 6; i++) { dur(c, [-46 + i * 15, -44, -34 + i * 15, -44, -40 + i * 15, -57]); c.fillStyle = '#fff4dc'; c.fill(); }
    halo(c, 0, -50, 70, p[3], 0.3);
  },
  loup(c, t, p, o, a) {
    const s = Math.sin(t * 3) * 1.5;
    for (let i = 0; i < 2; i++) { // pattes du fond
      const x = i ? 44 : -34;
      membre(c, x, -46, x + 7, -24, x - 2 - a * 14, -4, 9, 6, 5, p[2], p[2]);
    }
    c.beginPath();
    c.moveTo(50, -66);
    c.bezierCurveTo(74, -78, 92, -100 + s * 3, 112, -96 + s * 5);
    c.bezierCurveTo(108, -72, 86, -52, 56, -46);
    c.closePath();
    plein(c, p[1]);
    dur(c, [94, -90 + s * 4, 112, -96 + s * 5, 104, -78 + s * 3, 88, -66]);
    c.fillStyle = p[0];
    c.fill();
    doux(c, [-50, -74, -20, -92 + s, 24, -82 + s, 62, -76, 66, -46, 30, -36, -20, -30, -56, -44]);
    plein(c, p[1]);
    doux(c, [-46, -46, 0, -52, 60, -50, 50, -36, 0, -34, -40, -32]);
    c.fillStyle = p[2];
    c.fill();
    dur(c, [-52, -72, -38, -98 + s, -24, -86, -12, -102 + s, 0, -84, 14, -96 + s, 22, -80, 40, -86, 44, -72, 0, -66, -34, -54]);
    plein(c, p[0]);
    for (let i = 0; i < 2; i++) {
      const x = i ? 54 : -24;
      membre(c, x, -48, x + 9 - i * 2, -24, x - 1 - a * 22, -5, 12, 7, 6, p[1], p[2]);
      doux(c, [x - 15 - a * 22, -8, x - a * 22, -11, x + 8 - a * 22, 0, x - 16 - a * 22, 0]);
      plein(c, p[0]);
    }
    c.save();
    c.translate(-56 - a * 12, -76 + s);
    c.rotate(-a * 0.25);
    dur(c, [2, -16, 14, -44, 24, -12]);
    plein(c, p[2]);
    dur(c, [18, -20, 4, -26, -14, -18, -46, -2, -48, 7, -20, 10, 6, 22, 26, 14, 34, 0]);
    plein(c, p[1]);
    dur(c, [-46, 0, -14, -18, 2, -22, -10, -4, -30, 5, -48, 5]);
    c.fillStyle = p[0];
    c.fill();
    const g = 6 + a * 12;
    dur(c, [-38, 9, -16, 9, 4, 16, 0, 20 + g * 0.6, -30, 10 + g]);
    plein(c, p[2]);
    c.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) { dur(c, [-40 + i * 8, 7, -34 + i * 8, 7, -37 + i * 8, 15]); c.fill(); }
    rond(c, -46, 1, 4, 3);
    c.fillStyle = '#17121f';
    c.fill();
    dur(c, [-8, -20, -6, -46, 10, -22]);
    plein(c, p[1]);
    dur(c, [-5, -24, -4, -38, 5, -23]);
    c.fillStyle = p[3];
    c.fill();
    oeil(c, -15, -6, 6, o);
    c.restore();
  },
  gobelin(c, t, p, o, a) {
    const s = Math.sin(t * 3.4) * 2;
    membre(c, 12, -40, 22, -22, 18, -6, 9, 7, 6, p[2], p[2]);
    membre(c, 20, -68 + s, 36, -50, 28, -34, 8, 7, 6, p[2], p[2]);
    membre(c, -8, -40, -18, -22, -14, -6, 10, 8, 6, p[1], p[2]);
    for (const x of [-16, 17]) { doux(c, [x - 16, -8, x + 6, -12, x + 9, 0, x - 18, 0]); plein(c, p[3]); }
    doux(c, [-22, -78 + s, 18, -80 + s, 26, -48, 20, -32, -18, -32, -26, -52]);
    plein(c, p[1]);
    dur(c, [-22, -48, 24, -50, 26, -28, 12, -20, 2, -28, -10, -18, -22, -28]);
    plein(c, p[3]);
    ligne(c, '#00000055', 3, -20, -46, 23, -47);
    ligne(c, '#d8b25a', 5, 0, -46, 4, -46);
    // tête
    c.save();
    c.translate(-6, -96 + s);
    c.rotate(-a * 0.2);
    dur(c, [20, -8, 62, -30, 40, 2, 22, 12]);
    plein(c, p[1]);
    dur(c, [26, -6, 50, -22, 36, 0]);
    c.fillStyle = p[2];
    c.fill();
    dur(c, [-16, -10, -46, -32, -28, 4]);
    plein(c, p[1]);
    doux(c, [-30, -14, -12, -30, 16, -28, 28, -8, 22, 16, -4, 24, -28, 16]);
    plein(c, p[1]);
    doux(c, [-26, -14, -10, -26, 12, -25, 14, -12, -8, -6, -26, -2]);
    c.fillStyle = p[0];
    c.fill();
    dur(c, [-34, 0, -16, -6, -14, 6, -30, 7]);
    plein(c, p[0], 1.4);
    dur(c, [-26, 11, 14, 7, 6, 17, -18, 18]);
    c.fillStyle = '#2a0f1c';
    c.fill();
    c.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) { dur(c, [-22 + i * 8, 10.6 - i * 0.8, -16 + i * 8, 10 - i * 0.8, -19 + i * 8, 16]); c.fill(); }
    oeil(c, -18, -6, 7, o);
    oeil(c, 4, -7, 7.5, o);
    c.restore();
    // bras et gourdin
    const an = -2.1 - Math.sin(a * Math.PI) * -1.7;
    const mx = -34 - a * 16;
    const my = -58 + s - Math.sin(a * Math.PI) * 14;
    c.save();
    c.translate(mx, my);
    c.rotate(an);
    segment(c, -8, 0, 30, 0, 4, 6, '#7a5236', '#4f3222');
    segment(c, 30, 0, 52, 0, 10, 13, '#8f6442', '#5a3a26');
    for (const x of [32, 46]) { dur(c, [x, -10, x + 5, -24, x + 9, -11]); plein(c, '#e6e2da', 1.3); dur(c, [x, 10, x + 5, 23, x + 9, 11]); plein(c, '#b9b3aa', 1.3); }
    c.restore();
    membre(c, -18, -70 + s, -30, -48, mx, my, 10, 8, 7, p[1], p[2]);
    rond(c, mx, my, 8);
    plein(c, p[0]);
  },
  araignee(c, t, p, o, a) {
    for (let r = 0; r < 2; r++) {
      for (let i = 0; i < 4; i++) {
        const v = Math.sin(t * 4 + i * 1.7 + r * 2) * 4;
        const d = i < 2 ? -1 : 1;
        const l = i === 0 || i === 3 ? 1 : 0.62;
        const lx = 4 + d * (92 * l) - (i === 0 ? a * 34 : 0);
        const ly = r ? 0 : -8;
        const kx = 4 + d * 62 * l;
        const ky = -104 - (r ? 0 : 14) + v - (i === 0 ? a * 26 : 0);
        membre(c, d * 14, -48, kx, ky, lx, ly - (i === 0 ? a * 40 : 0), 6, 5, 1.6, r ? p[1] : p[2], p[2]);
        rond(c, kx, ky, 5);
        plein(c, p[3], 1.2);
      }
      if (r === 0) {
        const s = Math.sin(t * 2.4) * 2;
        doux(c, [6, -84 + s, 40, -112 + s, 84, -96 + s, 92, -58, 62, -30, 20, -36]);
        plein(c, p[1]);
        doux(c, [18, -48, 60, -50, 90, -66, 84, -42, 60, -30, 22, -36]);
        c.fillStyle = p[2];
        c.fill();
        doux(c, [22, -86 + s, 42, -104 + s, 66, -98 + s, 50, -88, 32, -78]);
        c.fillStyle = p[0];
        c.fill();
        dur(c, [50, -84 + s, 62, -72, 54, -62, 64, -48, 48, -40, 36, -50, 46, -62, 38, -74]);
        c.fillStyle = p[3];
        c.fill();
      }
    }
    c.save();
    c.translate(-14 - a * 14, -56);
    doux(c, [-30, -10, -14, -26, 14, -24, 26, -2, 12, 18, -18, 18, -32, 6]);
    plein(c, p[1]);
    doux(c, [-26, -10, -12, -22, 10, -20, 0, -10, -22, -4]);
    c.fillStyle = p[0];
    c.fill();
    for (const x of [-22, -6]) { dur(c, [x - 5, 10, x + 6, 10, x - 2 - a * 5, 32]); plein(c, '#fff3e6', 1.6); }
    oeil(c, -20, -2, 6, o, 5);
    oeil(c, -4, -4, 7, o, 6);
    for (let i = 0; i < 3; i++) { rond(c, -22 + i * 10, -14, 2.4); c.fillStyle = o; c.fill(); }
    c.restore();
  },
  spectre(c, t, p, o, a) {
    c.translate(-a * 18, -16 + Math.sin(t * 2.2) * 7);
    const v = Math.sin(t * 3) * 6;
    halo(c, 0, -70, 90, p[0], 0.35);
    c.beginPath();
    c.moveTo(-30, -96);
    c.bezierCurveTo(-44, -60, -34, -34, -26 + v, -6);
    c.lineTo(-12 + v, -22);
    c.lineTo(4 + v * 1.4, 4);
    c.lineTo(16 + v, -18);
    c.lineTo(38 + v * 1.6, 2);
    c.bezierCurveTo(40, -40, 44, -70, 28, -100);
    c.closePath();
    plein(c, p[1]);
    c.beginPath();
    c.moveTo(4, -90);
    c.bezierCurveTo(10, -60, 6, -30, 4 + v * 1.4, 4);
    c.lineTo(16 + v, -18);
    c.lineTo(38 + v * 1.6, 2);
    c.bezierCurveTo(40, -40, 44, -70, 28, -100);
    c.closePath();
    c.fillStyle = p[2];
    c.fill();
    membre(c, 24, -84, 46, -72, 56, -92 + v, 9, 7, 4, p[2], p[2]);
    doux(c, [-36, -104, -28, -138, 6, -148, 34, -130, 34, -98, 4, -84, -24, -86]);
    plein(c, p[1]);
    doux(c, [-32, -108, -24, -134, 4, -143, 16, -134, -12, -124, -24, -104]);
    c.fillStyle = p[0];
    c.fill();
    doux(c, [-30, -108, -20, -124, 6, -126, 16, -108, 4, -90, -20, -90]);
    c.fillStyle = '#0d0a1c';
    c.fill();
    oeil(c, -18, -108, 7, o);
    oeil(c, 3, -109, 7, o);
    membre(c, -22, -84, -42, -74, -58 - a * 22, -92 + v, 10, 8, 4, p[1], p[2]);
    for (let i = -1; i < 2; i++) ligne(c, p[0], 3.4, -58 - a * 22, -92 + v, -74 - a * 26, -98 + v + i * 9);
    rond(c, -2, -76, 5, 7);
    plein(c, p[3], 1.4);
    halo(c, -2, -76, 20, p[3], 0.7);
  },
  chevalier(c, t, p, o, a) {
    const s = Math.sin(t * 2) * 1.4;
    const v = Math.sin(t * 2.6) * 5;
    c.beginPath();
    c.moveTo(-8, -128);
    c.bezierCurveTo(38, -110, 40, -50, 58 + v, -6);
    c.lineTo(40 + v, -18);
    c.lineTo(28 + v, 0);
    c.lineTo(4, -30);
    c.closePath();
    plein(c, p[3]);
    membre(c, 12, -60, 18, -34, 20, -10, 13, 11, 9, p[2], p[2]);
    membre(c, -10, -60, -20, -34, -16, -10, 14, 12, 9, p[1], p[2]);
    for (const x of [-18, 20]) { dur(c, [x - 24, 0, x - 12, -14, x + 9, -16, x + 11, 0]); plein(c, p[1]); }
    dur(c, [-30, -40, -12, -52, -8, -34, -22, -26]);
    plein(c, p[0]);
    membre(c, 26, -112 + s, 42, -88, 30, -70, 11, 10, 8, p[2], p[2]);
    doux(c, [-30, -122 + s, 0, -128 + s, 30, -120 + s, 28, -84, 20, -60, -20, -60, -30, -84]);
    plein(c, p[1]);
    dur(c, [-28, -116 + s, -4, -124 + s, -6, -88, -22, -80]);
    c.fillStyle = p[0];
    c.fill();
    dur(c, [-22, -72, 22, -74, 28, -46, 12, -54, 0, -40, -12, -54, -28, -44]);
    plein(c, p[2]);
    ligne(c, p[3], 4, -20, -70, 21, -72);
    dur(c, [16, -126 + s, 38, -136 + s, 46, -112 + s, 30, -100]);
    plein(c, p[1]);
    // heaume
    c.save();
    c.translate(-4, -140 + s);
    c.beginPath();
    c.moveTo(4, -22);
    c.bezierCurveTo(20, -54, 52, -40 + v, 60, -14 + v * 1.6);
    c.bezierCurveTo(42, -22, 28, -14, 16, -4);
    c.closePath();
    plein(c, p[3]);
    dur(c, [-22, -10, -12, -26, 10, -28, 20, -12, 18, 14, -4, 20, -22, 8]);
    plein(c, p[1]);
    dur(c, [-20, -10, -11, -23, 2, -25, -4, -8, -6, 16, -20, 7]);
    c.fillStyle = p[0];
    c.fill();
    dur(c, [-24, -6, 14, -9, 13, 1, -8, 3, -22, 1]);
    c.fillStyle = '#0d0a16';
    c.fill();
    oeil(c, -15, -2, 5, o);
    oeil(c, 1, -3, 5, o);
    for (let i = 0; i < 3; i++) ligne(c, '#00000066', 2, -16 + i * 6, 6, -15 + i * 6, 13);
    c.restore();
    // épée
    const e = Math.sin(a * Math.PI);
    const mx = -44 - a * 12;
    const my = -84 + s - e * 26;
    c.save();
    c.translate(mx, my);
    c.rotate(-2 + e * 0.9 - a * 0.9);
    segment(c, -18, 0, 8, 0, 4, 4, p[3], '#00000055');
    dur(c, [6, -17, 13, -14, 13, 14, 6, 17]);
    plein(c, p[2]);
    dur(c, [13, -9, 84, -8, 104, 0, 84, 8, 13, 9]);
    plein(c, '#dfe2f2');
    dur(c, [13, 1, 104, 0, 84, 8, 13, 9]);
    c.fillStyle = p[0];
    c.fill();
    c.restore();
    membre(c, -26, -110 + s, -44, -98, mx, my, 12, 11, 8, p[1], p[2]);
    dur(c, [-44, -114 + s, -36, -134 + s, -10, -132 + s, -8, -110 + s, -26, -98, -42, -102]);
    plein(c, p[0]);
    ligne(c, p[3], 3, -41, -106 + s, -26, -102 + s, -11, -111 + s);
  },
  golem(c, t, p, o, a) {
    const s = Math.sin(t * 1.8) * 2;
    for (const x of [22, -20]) {
      dur(c, [x - 18, 0, x - 20, -26, x - 10, -46, x + 14, -46, x + 20, -22, x + 18, 0]);
      plein(c, x > 0 ? p[2] : p[1]);
      dur(c, [x - 16, -3, x - 17, -24, x - 2, -26, x + 4, -3]);
      c.fillStyle = x > 0 ? p[2] : p[0];
      c.fill();
    }
    dur(c, [44, -112 + s, 66, -100, 74, -64, 60, -46, 46, -68]);
    plein(c, p[2]);
    dur(c, [46, -56, 74, -62, 82, -34, 64, -18, 44, -30]);
    plein(c, p[2]);
    dur(c, [-50, -118 + s, -22, -138 + s, 26, -138 + s, 56, -116 + s, 48, -70, 26, -40, -22, -40, -44, -72]);
    plein(c, p[1]);
    dur(c, [-46, -116 + s, -21, -134 + s, 8, -134 + s, -8, -104, -30, -84]);
    c.fillStyle = p[0];
    c.fill();
    dur(c, [54, -114, 47, -71, 26, -42, -14, -42, 18, -66, 34, -104]);
    c.fillStyle = p[2];
    c.fill();
    const g = 0.6 + 0.4 * Math.sin(t * 3);
    halo(c, 0, -84, 46, p[3], g);
    ligne(c, p[3], 4, -14, -104, 0, -90, -6, -76, 10, -60);
    ligne(c, p[3], 3, 0, -90, 18, -98, 28, -88);
    ligne(c, p[3], 3, -6, -76, -24, -68);
    for (const [x, y, h] of [[-34, -128, 26], [36, -130, 34], [16, -136, 20]]) {
      dur(c, [x - 9, y + s, x + 2, y - h + s, x + 11, y + 2 + s]);
      plein(c, p[3]);
      dur(c, [x - 9, y + s, x + 2, y - h + s, x, y + s]);
      c.fillStyle = '#ffffff66';
      c.fill();
    }
    dur(c, [-30, -122 + s, -24, -150 + s, -2, -158 + s, 18, -146 + s, 20, -122 + s, -4, -108 + s]);
    plein(c, p[1]);
    dur(c, [-27, -124 + s, -21, -147 + s, -3, -154 + s, -6, -136 + s]);
    c.fillStyle = p[0];
    c.fill();
    dur(c, [-28, -132 + s, 12, -134 + s, 10, -124 + s, -24, -121 + s]);
    c.fillStyle = '#0d0a16';
    c.fill();
    oeil(c, -17, -128 + s, 6, o);
    oeil(c, 1, -129 + s, 6, o);
    const e = Math.sin(a * Math.PI);
    c.save();
    c.translate(-44, -108 + s);
    c.rotate(e * 0.95);
    dur(c, [-14, -8, 12, -12, 14, 24, 0, 38, -20, 26]);
    plein(c, p[1]);
    dur(c, [-26, 30, 4, 28, 14, 56, 4, 82, -22, 84, -36, 60]);
    plein(c, p[1]);
    dur(c, [-23, 33, -6, 32, -10, 56, -32, 60]);
    c.fillStyle = p[0];
    c.fill();
    ligne(c, p[3], 3, -20, 66, -6, 60, 2, 72);
    c.restore();
  },
  demon(c, t, p, o, a) {
    const s = Math.sin(t * 2.4) * 3;
    const w = Math.sin(t * 2.6) * 0.12 - a * 0.2;
    for (let k = 0; k < 2; k++) {
      c.save();
      c.translate(k ? 10 : 18, -104 + s);
      c.rotate(k ? w : -w * 0.6);
      if (!k) c.scale(-0.75, 0.95);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(34, -62);
      c.lineTo(104, -72);
      c.quadraticCurveTo(82, -46, 92, -18);
      c.quadraticCurveTo(66, -28, 62, 8);
      c.quadraticCurveTo(38, -8, 22, 26);
      c.closePath();
      plein(c, k ? p[1] : p[2]);
      ligne(c, k ? p[0] : p[1], 3.4, 2, 0, 34, -61, 102, -71);
      ligne(c, p[2], 2.4, 34, -60, 90, -19);
      ligne(c, p[2], 2.4, 34, -60, 61, 6);
      c.restore();
    }
    c.beginPath();
    c.moveTo(12, -50);
    c.bezierCurveTo(50, -40, 58, -8, 84, -26 + s * 2);
    c.lineWidth = 7;
    c.strokeStyle = p[2];
    c.stroke();
    dur(c, [78, -26 + s * 2, 100, -44 + s * 2, 94, -14 + s * 2]);
    plein(c, p[3], 1.5);
    membre(c, 12, -56, 26, -34, 14, -10, 12, 8, 6, p[2], p[2]);
    membre(c, -8, -56, -24, -36, -8, -10, 13, 9, 6, p[1], p[2]);
    for (const x of [-12, 14]) { dur(c, [x - 18, 0, x - 4, -14, x + 11, -12, x + 9, 0]); plein(c, p[2]); }
    membre(c, 24, -100 + s, 40, -78, 26, -62, 9, 8, 6, p[2], p[2]);
    doux(c, [-30, -114 + s, 2, -120 + s, 32, -112 + s, 22, -78, 16, -50, -14, -50, -20, -78]);
    plein(c, p[1]);
    doux(c, [-26, -110 + s, 0, -114 + s, 2, -96, -14, -88]);
    c.fillStyle = p[0];
    c.fill();
    ligne(c, p[2], 2.4, -12, -80, 0, -76, 12, -81);
    ligne(c, p[2], 2.4, -9, -66, 1, -63, 10, -67);
    dur(c, [-18, -58, 18, -59, 22, -34, 6, -44, -4, -28, -14, -42, -22, -36]);
    plein(c, p[2]);
    // tête
    c.save();
    c.translate(-6, -132 + s);
    c.beginPath();
    c.moveTo(10, -12);
    c.quadraticCurveTo(36, -22, 30, -54);
    c.quadraticCurveTo(12, -40, -2, -20);
    c.closePath();
    plein(c, p[3]);
    c.beginPath();
    c.moveTo(-14, -14);
    c.quadraticCurveTo(-34, -24, -34, -52);
    c.quadraticCurveTo(-14, -40, -2, -20);
    c.closePath();
    plein(c, p[3]);
    doux(c, [-22, -10, -10, -24, 12, -20, 20, -2, 8, 16, -10, 22, -22, 8]);
    plein(c, p[1]);
    doux(c, [-19, -10, -9, -20, 6, -17, -4, -6, -18, 0]);
    c.fillStyle = p[0];
    c.fill();
    dur(c, [-19, 8, 8, 5, 2, 13, -13, 15]);
    c.fillStyle = '#25070f';
    c.fill();
    c.fillStyle = '#fff';
    dur(c, [-16, 8, -11, 7.4, -13, 15]);
    c.fill();
    dur(c, [-1, 6.2, 4, 5.6, 1, 13]);
    c.fill();
    oeil(c, -14, -1, 6, o);
    oeil(c, 2, -2, 6, o);
    c.restore();
    const e = Math.sin(a * Math.PI);
    const mx = -48 - a * 22;
    const my = -84 + s - e * 24;
    membre(c, -26, -104 + s, -46, -82, mx, my, 11, 9, 7, p[1], p[2]);
    for (let i = -1; i < 2; i++) { dur(c, [mx - 2, my - 4 + i * 6, mx - 22, my + 4 + i * 8, mx - 2, my + 4 + i * 6]); plein(c, p[3], 1.3); }
    halo(c, mx - 10, my, 34, p[3], 0.4 + e * 0.6);
  },
  dragon(c, t, p, o, a) {
    const s = Math.sin(t * 2) * 3;
    const w = Math.sin(t * 2.2) * 0.14;
    for (let k = 0; k < 2; k++) {
      c.save();
      c.translate(k ? 26 : 8, -92 + s);
      c.rotate(k ? w + 0.05 : -0.3 - w);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(8, -78);
      c.lineTo(88, -108);
      c.quadraticCurveTo(76, -72, 98, -48);
      c.quadraticCurveTo(66, -50, 74, -14);
      c.quadraticCurveTo(44, -26, 32, 16);
      c.closePath();
      plein(c, k ? p[1] : p[2]);
      dur(c, [10, -74, 84, -104, 66, -66, 28, -40]);
      c.fillStyle = k ? p[3] + '55' : '#00000022';
      c.fill();
      ligne(c, k ? p[0] : p[1], 4, 0, 0, 8, -77, 86, -107);
      ligne(c, p[2], 2.6, 8, -77, 96, -49);
      ligne(c, p[2], 2.6, 8, -77, 73, -16);
      c.restore();
    }
    // queue
    c.beginPath();
    c.moveTo(40, -66);
    c.bezierCurveTo(84, -62, 82, -14, 128, -22 + s * 2);
    c.bezierCurveTo(100, 4, 60, -4, 30, -26);
    c.closePath();
    plein(c, p[1]);
    dur(c, [118, -24 + s * 2, 146, -40 + s * 2, 136, -10 + s * 2]);
    plein(c, p[3]);
    membre(c, 40, -44, 54, -26, 44, -6, 14, 9, 7, p[2], p[2]);
    doux(c, [-30, -84 + s, 10, -98 + s, 48, -78, 56, -44, 28, -22, -16, -24, -34, -50]);
    plein(c, p[1]);
    doux(c, [-30, -70, -14, -56, 14, -36, 34, -28, 0, -22, -24, -32]);
    c.fillStyle = p[3];
    c.fill();
    for (let i = 0; i < 4; i++) ligne(c, '#00000044', 2, -28 + i * 11, -58 + i * 9, -22 + i * 12, -32 + i * 3);
    membre(c, 8, -40, 16, -24, 2, -6, 14, 10, 8, p[1], p[2]);
    membre(c, -18, -46, -32, -34, -34 - a * 16, -8 - a * 14, 9, 7, 6, p[1], p[2]);
    for (const x of [2, 46]) { dur(c, [x - 22, 0, x - 6, -12, x + 10, -10, x + 8, 0]); plein(c, p[2]); }
    // cou et tête
    const hx = -58 - a * 18;
    const hy = -128 + s * 1.4 + a * 14;
    c.beginPath();
    c.moveTo(-32, -58);
    c.bezierCurveTo(-54, -78, -58, -98, hx + 4, hy + 8);
    c.lineTo(hx + 30, hy - 8);
    c.bezierCurveTo(-18, -112, -10, -100, 8, -92 + s);
    c.closePath();
    plein(c, p[1]);
    for (let i = 0; i < 4; i++) { const u = i / 3; const x = hx + 32 + u * 34; const y = hy - 6 + u * 34; dur(c, [x - 7, y + 3, x + 11, y - 14, x + 7, y + 9]); plein(c, p[3], 1.4); }
    c.save();
    c.translate(hx, hy);
    c.rotate(-a * 0.15);
    dur(c, [10, -14, 46, -44, 30, -4]);
    plein(c, p[3]);
    dur(c, [2, -16, 22, -46, 20, -8]);
    plein(c, p[3]);
    const g = 3 + a * 16;
    dur(c, [-38, 8, 8, 6, 18, 12, 4, 18 + g * 0.4, -30, 10 + g]);
    plein(c, p[2]);
    if (a > 0.1) halo(c, -34, 10, 50 * a, p[3], 1);
    dur(c, [-50, -2, -40, -12, -14, -20, 8, -22, 28, -6, 22, 12, 0, 9, -40, 10]);
    plein(c, p[1]);
    dur(c, [-47, -3, -39, -9, -14, -17, 6, -19, -6, -6]);
    c.fillStyle = p[0];
    c.fill();
    c.fillStyle = '#fff';
    for (let i = 0; i < 5; i++) { dur(c, [-40 + i * 8, 8, -34 + i * 8, 8, -37 + i * 8, 16]); c.fill(); }
    oeil(c, -8, -6, 7, o);
    c.restore();
  },
};

/** o : { t, a (attaque 0..1), ombre, forme (0..2, ombres ; 3..5 corrompues), grave (0..1 : le sceau se trace), echelle } */
export function dessineMonstre(c, e, o) {
  const k = (e.boss ? 1.5 : 1) * (o.echelle ?? 1);
  const forme = o.ombre ? (o.forme ?? 0) % 3 : 0;
  const marque = o.ombre && o.forme > 2 && !o.sansSceau ? largeur(e.id) * 0.42 : 0;
  const force = o.u == null ? 1 : 0.65 + 0.35 * Math.abs(o.u); // le sceau pâlit quand elle bondit
  const F = FORMES_OMBRE[forme];
  const film = o.ombre && forme ? reperes(e.id, o) : null; // la parure suit le corps
  c.save();
  c.scale(k, k);
  if (marque && o.grave < 1) graveSceau(c, marque, o.t, o.grave);
  else if (marque) sceauSol(c, marque, o.t, force);
  if (o.ombre) {
    if (o.leger) halo(c, 0, e.boss ? -86 : -60, e.boss ? 150 : 100, F.aura, 0.42); // armée entière : pas de flammes
    else if (e.boss) {
      halo(c, 0, -86, 150, F.aura, (o.calme ? 0.12 : 0.42) + 0.06 * Math.sin(o.t * 2), 170);
      flammes(c, o.t, 74, 190, F.aura, o.calme ? 0.07 : 0.4, 9);
      fumee(c, o.t, 96, 0.95);
    } else {
      halo(c, 0, -60, 100, F.aura, 0.42);
      flammes(c, o.t, 46, 120, F.aura, 0.4, 5);
    }
    if (film) { c.save(); c.translate(film[2][0], -film[2][1]); }
    derriere(c, e, o.t, forme);
    if (film) c.restore();
  } else if (e.boss) halo(c, 0, -80, 150, e.oeil, 0.22);
  c.save();
  if (e.corps === 'rival') { c.scale(-1, 1); dessineRoi(c, { tenue: e.tenue ?? 5, t: o.t, k: o.a > 0 ? o.a : -1, combo: 0, aura: '#ff3f5f', argent: true }); } else if (enImage(e.id)) dessineBoss(c, e.id, o);
  else CORPS[e.corps](c, o.t, o.ombre ? F.p : e.p, o.ombre ? F.oeil : e.oeil, o.a ?? 0);
  c.restore();
  if (o.ombre) devant(c, e, o.t, forme, enAttaque(e.id, o), o.calme, film);
  if (marque && !o.leger && !(o.grave < 1)) etincelles(c, marque, o.t, force);
  c.restore();
}
