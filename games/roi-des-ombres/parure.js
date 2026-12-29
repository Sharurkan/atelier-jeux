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
  album: 'M7 1h13c1 0 2 1 2 2v14h-3V4H7zM4 5h11c1 0 2 1 2 2v14c0 1-1 2-2 2H4c-1 0-2-1-2-2V7c0-1 1-2 2-2zM9.500 9L6 14l3.500 5 3.500-5z',
  coeur: 'M12 21.500C5 16 1.500 12.500 1.500 8a5.500 5.500 0 0 1 10.500-2.400A5.500 5.500 0 0 1 22.500 8c0 4.500-3.500 8-10.500 13.500z',
  cadenas: 'M6 10V7a6 6 0 0 1 12 0v3h2v12H4V10zM9 10h6V7a3 3 0 0 0-6 0zM11 14v4h2v-4z',
  oeil: 'M12 4c5 0 9 4 11 8-2 4-6 8-11 8s-9-4-11-8c2-4 6-8 11-8zM12 7.500a4.500 4.500 0 1 0 .1 0zM12 10a2 2 0 1 1-.1 0z',
  journal: 'M4 1h14c1 0 2 1 2 2v20H6c-2 0-3-1-3-3V2zM6 19c-1 0-1 2 0 2h12v-2zM8 5v2h8V5zm0 4v2h8V9zm0 4v2h5v-2z',
  chasseur: 'M2 3h20c1 0 1 1 1 1v16c0 1-1 1-1 1H2c-1 0-1-1-1-1V4c0-1 1-1 1-1zM7.500 7a2.800 2.800 0 1 0 .1 0zM3.500 18h8c0-3-2-4.500-4-4.500s-4 1.500-4 4.500zM14 8v2h7V8zm0 4v2h7v-2zm0 4v2h4v-2z',
  carte: 'M2 5l6-3 8 3 6-3v17l-6 3-8-3-6 3zM8 5v11l1.500.600V5.600zM16 8v11l-1.500-.600V7.400z',
};
// Signes des éléments (réglage « Symboles »), dans la même case.
Object.assign(DESSINS, {
  bete: 'M12 11c4 0 7 4 7 7.500S15 22 12 21c-3 1-7 1-7-2.500S8 11 12 11zM1.500 10a2.300 3 0 1 1 4.600 0a2.300 3 0 1 1-4.600 0zM7 5a2.300 3 0 1 1 4.600 0a2.300 3 0 1 1-4.600 0zM12.600 5a2.300 3 0 1 1 4.600 0a2.300 3 0 1 1-4.600 0zM18 10a2.300 3 0 1 1 4.600 0a2.300 3 0 1 1-4.600 0z',
  toile: 'M12 0l10 6v12l-10 6-10-6V6zM12 3.500L5 7.800v8.400l7 4.300 7-4.300V7.800zM12 7.500l4 2.300v4.500l-4 2.200-4-2.200V9.800z',
  givre: 'M10.700 0h2.600v24h-2.600zM22.500 16.500l-1.300 2.300L1.500 7.500l1.300-2.300zM21.200 5.200l1.300 2.300L2.800 18.800l-1.300-2.300z',
  acier: 'M12 0l10 12-10 12L2 12z',
  feu: 'M12 0c1 5 8 8 8 15a8 8 0 0 1-16 0c0-4 3-6 3-10 2 1 3.500 3 3.500 5.500C12 8 13 4 12 0z',
  vide: 'M12 1a11 11 0 1 0 .1 0zM12 7a5 5 0 1 1-.1 0z',
});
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
/** Rareté en losanges : un, deux ou trois. */
export function rarete(c, n, x, y, t) {
  for (let i = 0; i <= n; i++) { const u = x + (i - n / 2) * t * 1.15; dur(c, [u, y - t * 0.62, u + t * 0.5, y, u, y + t * 0.62, u - t * 0.5, y]); c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 1.2; c.strokeStyle = '#0b0814'; c.stroke(); }
}
