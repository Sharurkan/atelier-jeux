// Le trône grandit avec les Éveils : fendu, éveillé, d'épines, ailé, puis le roi géant derrière. Dessin seulement.
import { halo, ligne, dur, flammes, TAU } from './trait.js';
import { melange } from './decor.js';

export const TRONES = [[0, 'Trône fendu'], [1, 'Trône éveillé'], [3, 'Trône d’épines'], [6, 'Trône ailé'], [10, 'Trône du dompteur']];
export const rangTrone = (eveils) => TRONES.filter(([n]) => eveils >= n).length - 1;
const NUIT = '#160c30';
const doux = (x) => { const v = Math.max(0, Math.min(1, x)); return v * v * (3 - 2 * v); };

/** Tout se dessine autour du pied du trône (0, 0), le haut vers -343. g : 0 à 1, le dernier morceau qui pousse. */
export function creerTrone({ ctx, vue }) {
  function lame(z, l, w, c) { // une lame d'ombre, pointe en haut, arête éclairée
    dur(z, [-w, 0, -w * 1.15, -l * 0.42, -w * 0.3, -l * 0.8, 0, -l, w * 0.5, -l * 0.72, w * 1.1, -l * 0.38, w, 0]); z.fillStyle = '#07040f'; z.fill();
    dur(z, [-w * 0.72, 0, -w * 0.82, -l * 0.41, 0, -l * 0.94, w * 0.1, 0]); z.fillStyle = melange(NUIT, c, 0.42); z.fill();
    dur(z, [w * 0.1, 0, 0, -l * 0.94, w * 0.8, -l * 0.38, w * 0.72, 0]); z.fillStyle = NUIT; z.fill();
    ligne(z, melange(c, '#ffffff', 0.3), 1.8, w * 0.08, -l * 0.12, -w * 0.05, -l * 0.86);
  }
  const eventail = (c) => vue(`troneLames${c}`, 460, 330, (z) => {
    z.translate(230, 300);
    for (const [a, l, w] of [[-1.18, 170, 13], [1.18, 170, 13], [-0.88, 208, 15], [0.88, 208, 15], [-0.58, 240, 16], [0.58, 240, 16], [-0.29, 262, 17], [0.29, 262, 17]]) { z.save(); z.rotate(a); z.translate(0, -34); lame(z, l, w, c); z.restore(); }
  });
  const aile = (c) => vue(`troneAile${c}`, 230, 330, (z) => { // l'aile droite, levée au-dessus des statues, attachée en bas à gauche
    z.translate(12, 318);
    const os = [[34, -300], [100, -286], [158, -244], [196, -186], [206, -124]];
    const bord = () => { z.beginPath(); z.moveTo(0, 0); z.quadraticCurveTo(-8, -170, 34, -300); let p = os[0]; for (const q of os.slice(1)) { z.quadraticCurveTo((p[0] + q[0]) / 2 * 0.84, (p[1] + q[1]) / 2 * 0.84, q[0], q[1]); p = q; } z.quadraticCurveTo(96, -92, 0, 0); z.closePath(); }; // le bord creusé entre les os
    bord(); z.lineWidth = 7; z.strokeStyle = '#07040f'; z.stroke();
    const d = z.createLinearGradient(10, -20, 130, -270); d.addColorStop(0, '#0d0720'); d.addColorStop(0.6, melange(NUIT, c, 0.2)); d.addColorStop(1, melange(NUIT, c, 0.42));
    bord(); z.fillStyle = d; z.fill();
    z.save(); bord(); z.clip();
    os.forEach(([x, y], n) => { dur(z, [4, -10, x, y, x + 12 + n * 5, y + 60, 30, -40]); z.fillStyle = '#07040f58'; z.fill(); }); // l'ombre de chaque os sur la peau
    z.restore();
    for (const [x, y] of os) { z.lineCap = 'round'; for (const [l, k] of [[8, '#07040f'], [2.2, melange(c, '#ffffff', 0.2)]]) { z.beginPath(); z.moveTo(3, -12); z.quadraticCurveTo(x * 0.32, y * 0.72, x, y); z.lineWidth = l; z.strokeStyle = k; z.stroke(); } dur(z, [x - 4, y + 6, x + 2, y - 15, x + 7, y + 5]); z.fillStyle = melange(c, '#ffffff', 0.35); z.fill(); } // une griffe au bout
  });
  const geant = (c) => vue(`troneRoi${c}`, 520, 520, (z) => { // le buste du roi, plus grand que la salle
    z.translate(260, 520);
    const corps = [-250, 0, -236, -150, -196, -232, -112, -268, -62, -282, -70, -350, -40, -392, 40, -392, 70, -350, 62, -282, 112, -268, 196, -232, 236, -150, 250, 0];
    dur(z, corps); z.lineWidth = 9; z.strokeStyle = `${c}90`; z.stroke();
    const d = z.createLinearGradient(0, -400, 0, 0); d.addColorStop(0, '#0b0618'); d.addColorStop(1, melange('#0b0618', c, 0.18)); z.fillStyle = d; z.fill();
    for (const s of [-1, 1]) { // épaulières
      dur(z, [s * 92, -262, s * 160, -322, s * 176, -262, s * 244, -274, s * 226, -204, s * 256, -170, s * 150, -188]); z.fillStyle = melange('#0b0618', c, 0.26); z.fill(); z.lineWidth = 3; z.strokeStyle = `${c}b0`; z.stroke();
    }
    dur(z, [-72, -374, -92, -470, -48, -424, -28, -492, 0, -432, 28, -492, 48, -424, 92, -470, 72, -374, 0, -390]); z.fillStyle = melange('#0b0618', c, 0.4); z.fill(); z.lineWidth = 4; z.strokeStyle = melange(c, '#ffffff', 0.25); z.stroke();
    dur(z, [0, -428, 10, -412, 0, -396, -10, -412]); z.fillStyle = '#ffd36b'; z.fill();
    z.globalCompositeOperation = 'destination-out'; // le bas se perd dans la nuit : les statues restent visibles
    const e = z.createLinearGradient(0, -262, 0, -150); e.addColorStop(0, '#00000000'); e.addColorStop(1, '#000000'); z.fillStyle = e; z.fillRect(-260, -262, 520, 262);
  });

  function derriere(x, y, rang, g, t, c) {
    const k = (n) => (rang > n ? 1 : rang === n ? doux(g) : 0);
    ctx.save();
    ctx.translate(x, y);
    if (rang >= 4) {
      const v = k(4); const h = Math.sin(t * 0.8) * 4;
      ctx.globalAlpha = 0.9 * v;
      ctx.drawImage(geant(c), -260, -508 + (1 - v) * 180 + h, 520, 520);
      ctx.globalAlpha = 1;
      const ouvert = Math.sin(t * 0.63) > -0.985 ? 1 : 0.15; // il cligne, rarement
      for (const s of [-1, 1]) { const ey = -348 + (1 - v) * 180 + h; halo(ctx, s * 26, ey, 34, c, 0.9 * v); ctx.globalAlpha = v; dur(ctx, [s * 10, ey + 4 * ouvert, s * 42, ey - 9 * ouvert, s * 34, ey + 6 * ouvert]); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.globalAlpha = 1; }
    }
    if (rang >= 3) for (const s of [-1, 1]) {
      const v = k(3);
      ctx.save(); ctx.translate(s * 30, -150); ctx.scale(s * v * (1 + 0.05 * Math.sin(t * 1.3)), v); ctx.rotate(0.05 * Math.sin(t * 1.3 + 0.6) + (1 - v) * 0.7);
      ctx.drawImage(aile(c), -12, -318, 230, 330);
      ctx.restore();
    }
    if (rang >= 2) { const v = k(2); ctx.save(); ctx.translate(0, -84); ctx.scale(v, v * (1 + 0.012 * Math.sin(t * 2))); halo(ctx, 0, -120, 190, c, 0.4); ctx.drawImage(eventail(c), -230, -300, 460, 330); ctx.restore(); }
    if (rang >= 1) { const v = k(1); halo(ctx, 0, -190, 170, c, (0.42 + 0.08 * Math.sin(t * 2.2)) * v); for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * 92, -6); flammes(ctx, t + s, 18, 54, c, 0.4 * v, 4); ctx.restore(); } }
    ctx.restore();
  }
  const RUNES = [[-41, -196], [41, -196], [-43, -150], [43, -150], [-25, -224], [25, -224]];
  const fentes = (m, n) => vue(`troneFendu${n}`, 238, 349, (z) => { // gardées dans la pierre du trône
    z.translate(119, 343);
    for (const l of [[-52, -262, -30, -238, -40, -214, -24, -188, -34, -170], [-30, -238, -12, -230], [54, -196, 34, -172, 46, -146, 36, -118], [34, -172, 24, -166], [-92, -34, -62, -22, -48, -30, -24, -8], [84, -44, 62, -26, 72, -4], [-60, -120, -50, -100, -58, -80]]) { ligne(z, '#0b0814', 4.4, ...l); ligne(z, '#ffffff60', 1.2, ...l.map((v, i) => v + (i % 2 ? 2 : 2.2))); }
    z.globalCompositeOperation = 'destination-in'; z.drawImage(m, -119, -343, 238, 349);
  });
  function devant(x, y, rang, g, t, c, m, n) {
    ctx.save();
    ctx.translate(x, y);
    if (!rang) { // la pierre s'est fendue : le premier Éveil la répare
      ctx.drawImage(fentes(m, n), -119, -343, 238, 349);
    } else {
      RUNES.forEach(([a, b], i) => { // des runes qui s'allument l'une après l'autre
        const v = (0.55 + 0.45 * Math.sin(t * 2.4 - i * 0.9)) * (rang > 1 ? 1 : doux(g));
        halo(ctx, a, b, 17, c, v);
        ctx.globalAlpha = 0.35 + 0.65 * v;
        dur(ctx, [a, b - 9, a + 5.5, b, a, b + 9, a - 5.5, b]); ctx.lineWidth = 2.4; ctx.strokeStyle = '#ffffff'; ctx.stroke();
        ctx.globalAlpha = 1;
      });
    }
    ctx.restore();
  }
  /** Le nouveau morceau arrive : une onde et un éclat. */
  function onde(x, y, g, c) {
    if (g <= 0 || g >= 1) return;
    ctx.save(); ctx.globalAlpha = 1 - g; ctx.lineWidth = 16 * (1 - g); ctx.strokeStyle = melange(c, '#ffffff', 0.5);
    ctx.beginPath(); ctx.ellipse(x, y - 170, 60 + 330 * g, 50 + 260 * g, 0, 0, TAU); ctx.stroke(); ctx.restore();
  }
  return { derriere, devant, onde };
}
