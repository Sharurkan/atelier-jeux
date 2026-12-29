// Habillage de l'interface : relief et gravures des cadres, icônes.
import { dur, ligne } from './trait.js';

/** Par-dessus un cadre déjà rempli : reflet en haut, ombre en bas, filet intérieur, coins ferrés. Sans dégradé, pour rester léger. */
export function relief(c, x, y, w, h, bord, coin) {
  const a0 = c.globalAlpha;
  const m = Math.min(h * 0.45, 30);
  c.globalAlpha = a0 * 0.08;
  dur(c, [x + coin, y, x + w, y, x + w, y + m * 0.55, x, y + m, x, y + coin]); c.fillStyle = '#ffffff'; c.fill();
  c.globalAlpha = a0 * 0.2;
  dur(c, [x, y + h - 5, x + w - coin + 5, y + h - 5, x + w, y + h - coin, x + w - coin, y + h, x, y + h]); c.fillStyle = '#000000'; c.fill();
  if (h < 40 || w < 60) { c.globalAlpha = a0; return; }
  c.globalAlpha = a0 * 0.2; // filet gravé
  const i = 4.5;
  dur(c, [x + coin + 2, y + i, x + w - i, y + i, x + w - i, y + h - coin - 2, x + w - coin - 2, y + h - i, x + i, y + h - i, x + i, y + coin + 2]);
  c.lineWidth = 1; c.strokeStyle = '#ffffff'; c.stroke();
  if (bord) { // ferrures aux deux coins droits
    const l = Math.min(16, h * 0.26);
    c.globalAlpha = a0;
    c.fillStyle = bord;
    dur(c, [x + w - l, y - 1, x + w + 1, y - 1, x + w + 1, y + l, x + w - 2.5, y + l * 0.72, x + w - 2.5, y + 2.5, x + w - l * 0.72, y + 2.5]); c.fill();
    dur(c, [x - 1, y + h - l, x - 1, y + h + 1, x + l, y + h + 1, x + l * 0.72, y + h - 2.5, x + 2.5, y + h - 2.5, x + 2.5, y + h - l * 0.72]); c.fill();
  }
  c.globalAlpha = a0;
}

// Icônes, dans une case de 24.
const DESSINS = {
  heros: 'M3 8l4.5 4L12 4l4.5 8L21 8l-2 10H5zM5 20h14v2H5z',
  armes: 'M20 2l2 2-1 5-8.5 8.5-3-3L18 6zM5 12l7 7-1.6 1.6-2.2-2.2L5 21.600 2.400 19l3.200-3.200-2.200-2.200z',
  ombres: 'M12 1c1 4 7 6 7 13 0 3-1 6-3 9l-2-3-2 3-2-3-2 3c-2-3-3-6-3-9 0-4 2-5 3-8 1 1 2 2 2 3 1-2 2-4 2-8zM8 13l3 2v2c-2 0-3-2-3-4zm8 0l-3 2v2c2 0 3-2 3-4z',
  tenues: 'M9 2h6l1 3 4 3-1 6-2-1 2 9H5l2-9-2 1-1-6 4-3zM10 4l2 5 2-5z',
  quetes: 'M5 2h13c2 0 3 1 3 3v2h-3v12c0 2-1 3-3 3H5c-2 0-3-1-3-3v-2h3V5c0-2 0-3 0-3zM8 7v2h7V7zm0 4v2h7v-2zm0 4v2h5v-2z',
  guilde: 'M12 1l9 3v8c0 6-4 9-9 11-5-2-9-5-9-11V4zM11 6v5H7v2h4v5h2v-5h4v-2h-4V6z',
  palais: 'M2 22V9l3-4 3 4v2h2V7l2-5 2 5v4h2V9l3-4 3 4v13h-7v-5a3 3 0 0 0-6 0v5z',
  tour: 'M6 2h3v2h2V2h2v2h2V2h3v6l-2 2v10h2v2H6v-2h2V10L6 8zM11 12v4h2v-4z',
  donjon: 'M3 22V11a9 9 0 0 1 18 0v11h-4V11a5 5 0 0 0-10 0v11zM9 12h1.500v10H9zm2.250-2h1.500v12h-1.500zM13.500 12H15v10h-1.500z',
  duel: 'M2 2l4 1 6 6 6-6 4-1-1 4-6 6 4 4 1.500-1.500L22 16l-6 6-1.500-1.500L16 19l-4-4-4 4 1.500 1.500L8 22l-6-6 1.500-1.500L5 16l4-4-6-6z',
  siege: 'M4 1h2v2c4-2 7 2 14 0l-3 5 3 5c-7 2-10-2-14 0v10H4z',
  carte: 'M2 5l6-3 8 3 6-3v17l-6 3-8-3-6 3zM8 5v11l1.500.600V5.600zM16 8v11l-1.500-.600V7.400z',
};
const traces = {};
/** (x, y) : centre. t : taille. */
export function icone(c, nom, x, y, t, coul) {
  const p = traces[nom] ??= new Path2D(DESSINS[nom]);
  c.save();
  c.translate(x - t / 2, y - t / 2);
  c.scale(t / 24, t / 24);
  c.fillStyle = coul;
  c.fill(p, 'evenodd');
  c.restore();
}
export const chevron = (c, x, y, s, coul, e = 5) => ligne(c, coul, e, x - 6 * s, y - 13, x + 6 * s, y, x - 6 * s, y + 13);
