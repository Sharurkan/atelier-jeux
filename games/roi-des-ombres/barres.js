// La barre de vie de chaque gardien, à son image. Le cadre est dessiné une fois ; seul le remplissage bouge.
import { dur, ligne, halo, TAU } from './trait.js';

const L = 300; // longueur utile
const HB = 16; // épaisseur
const NOIR = '#0b0814';
// c : vie, c2 : reflet, fond : vie perdue
const STYLES = {
  croc: { c: '#d8324a', c2: '#ff8a7a', fond: '#241015' },
  reine: { c: '#c2347e', c2: '#ff9ad0', fond: '#250f22' },
  colosse: { c: '#3aa6e8', c2: '#c4f2ff', fond: '#0e2236' },
  rouge: { c: '#8a4dff', c2: '#d9c2ff', fond: '#1b1232' },
  seigneur: { c: '#ff6a1f', c2: '#ffd45a', fond: '#2a0f0a' },
  neant: { c: '#6a2cf0', c2: '#ff5fe8', fond: '#140a2c' },
};
export const barreStylee = (id) => id in STYLES;

/** Forme de la partie qui se remplit, en partant de (0, 0). */
function corps(c, id) {
  if (id === 'rouge') return dur(c, [0, 1, L - 26, 1, L + 6, HB / 2, L - 26, HB - 1, 0, HB - 1]); // une lame
  if (id === 'colosse') return dur(c, [4, 0, 60, 2, 118, -1, 180, 2, 240, 0, L - 5, 1, L, 8, L - 4, HB, 236, HB - 1, 170, HB + 1, 96, HB - 1, 40, HB + 1, 0, HB - 2]); // un bloc taillé
  c.beginPath(); c.roundRect(0, 0, L, HB, id === 'croc' ? 3 : HB / 2);
}
const pic = (c, x, y, l, h, coul, penche = 0) => { dur(c, [x - l, y, x + l, y, x + penche, y + h]); c.fillStyle = coul; c.fill(); c.lineWidth = 1.6; c.strokeStyle = NOIR; c.stroke(); };
/** Derrière la vie. */
function dessous(c, id) {
  if (id === 'reine') for (const s of [0, 1]) { // une toile tendue à chaque bout
    const x = s ? L : 0; const d = s ? 1 : -1;
    for (let i = -2; i <= 2; i++) ligne(c, '#f0d8ee', 1.6, x, HB / 2, x + d * (30 - Math.abs(i) * 5), HB / 2 + i * 11);
    for (const r of [0.4, 0.75]) for (let i = -2; i < 2; i++) ligne(c, '#f0d8eec0', 1.3, x + d * (30 - Math.abs(i) * 5) * r, HB / 2 + i * 11 * r, x + d * (30 - Math.abs(i + 1) * 5) * r, HB / 2 + (i + 1) * 11 * r);
  }
  if (id === 'neant') for (const d of [-1, 1]) { // deux ailes repliées
    const x = d < 0 ? 4 : L - 4;
    dur(c, [x, 2, x + d * 14, -14, x + d * 34, -18, x + d * 26, -6, x + d * 32, 4, x + d * 20, 6, x + d * 22, 18, x, HB]); c.fillStyle = '#2a1658'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#a77bff'; c.stroke();
  }
  if (id === 'rouge') { // garde et poignée
    dur(c, [-28, 4, -4, 4, -4, 12, -28, 12]); c.fillStyle = '#2b2440'; c.fill(); c.lineWidth = 2; c.strokeStyle = NOIR; c.stroke();
    for (let i = 0; i < 3; i++) ligne(c, '#8a4dff', 2, -25 + i * 7, 4, -21 + i * 7, 12);
    dur(c, [-6, -9, 3, -5, 3, HB + 5, -6, HB + 9, -3, HB / 2]); c.fillStyle = '#c9c2e6'; c.fill(); c.stroke();
  }
}
/** Par-dessus la vie : le cadre et ses ornements. */
function dessus(c, id) {
  corps(c, id); c.lineWidth = 4.5; c.strokeStyle = NOIR; c.stroke();
  corps(c, id); c.lineWidth = 1.8; c.strokeStyle = { croc: '#c9ccd8', reine: '#f0d8ee', colosse: '#e6fbff', rouge: '#e4dcff', seigneur: '#ffb03a', neant: '#a77bff' }[id]; c.stroke();
  if (id === 'croc') { // une mâchoire
    for (let i = 0; i < 9; i++) { const g = i === 0 || i === 8; pic(c, 14 + i * 34, -4, g ? 7 : 5, g ? 17 : 9, '#f4efe2'); if (i < 8) pic(c, 31 + i * 34, HB + 4, 5, -9, '#e2dccb'); }
  } else if (id === 'reine') { for (let i = 1; i < 8; i++) ligne(c, '#f0d8ee70', 1.2, i * 37.5, 1, i * 37.5 + (i % 2 ? 6 : -6), HB - 1); } else if (id === 'colosse') { // des stalactites
    for (const [x, h] of [[18, 14], [34, 8], [92, 11], [110, 17], [126, 8], [205, 12], [222, 7], [272, 16], [288, 9]]) pic(c, x, HB - 1, 5, h, '#bdeeff', 1);
    for (const [x, h] of [[8, -10], [22, -7], [280, -7], [294, -11]]) pic(c, x, 1, 6, h, '#e6fbff', x < 100 ? -3 : 3);
  } else if (id === 'rouge') ligne(c, '#ffffff60', 1.4, 8, HB / 2, L - 22, HB / 2);
  else if (id === 'seigneur') for (const d of [-1, 1]) { // deux cornes
    const x = d < 0 ? 2 : L - 2;
    dur(c, [x, HB + 3, x + d * 13, HB - 1, x + d * 19, -5, x + d * 15, -17, x + d * 9, -5, x, -3]); c.fillStyle = '#3a1712'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#ffb03a'; c.stroke();
  }
}

/** (x, y) : coin haut gauche. vie : maintenant, avant : la vie qui descend encore, en blanc. */
export function barreGardien(ctx, vue, id, x, y, vie, avant, t) {
  const s = STYLES[id];
  const v = Math.max(0, Math.min(1, vie));
  const cadre = (nom, f) => ctx.drawImage(vue(`barre${nom}${id}`, 380, 64, (g) => { g.translate(40, 24); f(g, id); }), -40, -24, 380, 64);
  ctx.save();
  ctx.translate(x, y);
  cadre('sous', dessous);
  ctx.save();
  corps(ctx, id); ctx.fillStyle = s.fond; ctx.fill(); ctx.clip();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, -2, L * Math.max(v, avant), HB + 4);
  ctx.fillStyle = s.c; ctx.fillRect(0, -2, (L + 6) * v, HB + 4);
  ctx.fillStyle = s.c2; ctx.globalAlpha = 0.55; ctx.fillRect(0, 2, (L + 6) * v, 4);
  if (id === 'seigneur' || id === 'neant') for (let i = 0; i < 12; i++) { // braises ou étoiles qui dérivent
    const px = ((i * 53 + t * (id === 'neant' ? 14 : 34)) % (L + 20)) - 10;
    if (px > L * v) continue;
    ctx.globalAlpha = 0.4 + 0.4 * Math.sin(t * 4 + i * 2); ctx.fillStyle = id === 'neant' ? '#ffffff' : '#ffe48a';
    ctx.beginPath(); ctx.arc(px, 3 + ((i * 7) % 11), id === 'neant' ? 1.3 : 2.1, 0, TAU); ctx.fill();
  }
  ctx.restore();
  if (v > 0.01 && v < 0.995) halo(ctx, L * v, HB / 2, 20, s.c2, 0.7); // le bord vif de la vie
  cadre('sur', dessus);
  ctx.restore();
}
