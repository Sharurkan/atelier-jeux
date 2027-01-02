// Verrou d'écran : le jeu continue seul, et les touches ne font plus rien tant qu'on ne tient pas le cadenas.
import { input } from '@kit/index.js';
import { son } from './sons.js';
import { game, S, R, ctx, TUNING, W, H, PAL } from './etat.js';
import { lanceSpectacle } from './commandes.js';
import { ouvreEcran } from './navigation.js';
import { txtBord } from './outils.js';
import { icone } from './parure.js';

const X = 270; const Y = 838; const RAYON = 44;
export function verrouille() {
  if (game.ecran) ouvreEcran(null);
  lanceSpectacle();
  game.verrou = { k: 0, prise: false, mot: TUNING.verrouMot, faux: 0 };
}
/** Tient lieu de commandes tant que le verrou est mis : seul le cadenas répond. */
export function commandesVerrou(dt) {
  const v = game.verrou; const p = input.pointer;
  const dessus = Math.hypot(p.x - X, p.y - Y) < RAYON + 22;
  if (p.pressed) { v.prise = dessus; v.mot = TUNING.verrouMot; if (!dessus) v.faux = 1; }
  if (!p.down) v.prise = false;
  v.k = Math.max(0, v.k + ((v.prise && dessus) || input.down('action') ? dt / TUNING.verrou : -dt * 3));
  v.mot = Math.max(0, v.mot - dt);
  v.faux = Math.max(0, v.faux - dt * 2.5);
  if (v.k >= 1) { game.verrou = null; game.spectacle = 0; son('deverrouille'); }
}
export function dessineVerrou(t) {
  const { k, mot, faux } = game.verrou;
  const vif = Math.max(Math.min(1, mot), k > 0 ? 1 : 0);
  const x = X + (S.reglages.calme ? 0 : Math.sin(t * 45) * 7 * faux);
  ctx.save();
  if (!game.spectacle || game.ecran || R.phase === 'choix') { ctx.fillStyle = '#05030c90'; ctx.fillRect(0, 0, W, H); }
  ctx.globalAlpha = 0.5 + 0.5 * vif;
  ctx.fillStyle = '#0b0814e0';
  ctx.beginPath(); ctx.arc(x, Y, RAYON, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = faux ? PAL.danger : '#ffffff50'; ctx.stroke();
  if (k > 0) { ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.strokeStyle = PAL.secondary; ctx.beginPath(); ctx.arc(x, Y, RAYON, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, k)); ctx.stroke(); }
  icone(ctx, 'cadenas', x, Y, 40, k > 0 ? PAL.secondary : '#ffffff');
  if (R.phase === 'choix') { ctx.globalAlpha = 1; txtBord('Un monstre attend ton choix', X, Y - 74, 24, PAL.secondary); }
  if (vif > 0) { ctx.globalAlpha = vif; txtBord('Garde le doigt sur le cadenas pour déverrouiller', X, Y + 72, 20, '#ffffff'); }
  ctx.restore();
}
