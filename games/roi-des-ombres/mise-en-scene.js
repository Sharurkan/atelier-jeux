// Le repli, et le mode spectacle.
import { clamp, damp, juice } from '@kit/index.js';
import { halo } from './trait.js';
import { HAUT } from './decor.js';
import { TECHNIQUES } from './tableaux.js';
import { TENUES, ESP } from './donnees.js';
import { barreStylee, barreGardien } from './barres.js';
import { anim, ctx, TUNING, W, S, game, M, R, H, coulArme } from './etat.js';
import { eco } from './commandes.js';
import { vue, txtBord, txt } from './outils.js';
import { look, tour, scene } from './scene.js';
import { tableaux, cartes } from './lieux.js';

export const doux = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
/** Hauteur du rideau : 0 ouvert, 1 fermé. */
const rideauK = (t) => Math.min(doux((t - 0.35) / 0.55), 1 - doux((t - 1.75) / 0.5));
/** La nuit tombe un instant sur la troupe qui te ramène, puis la marche reprend. */
export function dessineRideau() {
  const t = anim.rideau;
  const k = rideauK(t);
  if (k <= 0) return;
  const g = ctx.createLinearGradient(0, 0, 0, HAUT);
  g.addColorStop(0, '#07131f'); g.addColorStop(0.6, '#123040'); g.addColorStop(1, '#0a1c28');
  ctx.globalAlpha = k; ctx.fillStyle = g; ctx.fillRect(0, 0, W, HAUT);
  const a = doux((k - 0.55) / 0.4);
  if (a > 0) { // eux, au complet, autour d'une lanterne
    ctx.globalAlpha = a;
    halo(ctx, W / 2, 400, 300, '#ffb85a', 0.35 + 0.04 * Math.sin(t * 9));
    const n = S.equipe.length;
    S.equipe.forEach((id, i) => { ctx.save(); ctx.translate(W / 2 + (i - (n - 1) / 2) * Math.min(150, 440 / n), 470 - (i % 2) * 34 - Math.abs(Math.sin(t * 7 + i * 1.3)) * 7); cartes.debout(ctx, id, Math.min(190, 620 / n), 200, { t: t + i, forme: look(id), leger: true }); ctx.restore(); });
  }
  ctx.globalAlpha = 1;
}
// Mode spectacle : plus aucun bouton, la caméra passe du groupe au héros et au monstre. Un choix à faire rend l'interface, puis le spectacle reprend.
export const vueS = { x: 300, k: 1.3, t: 0 };
const PLANS = [[300, 1.28], [225, 1.55], [300, 1.35], [400, 1.5]];
export const spectacle = () => game.spectacle && game.mode === 'play' && !M.occupe() && !tour() && !game.ecran && !game.eveil && !game.stats && !game.tenue && !game.absent && !game.reveil && !game.recit && R.phase !== 'choix' && !anim.scene;
export function majSpectacle(dt) {
  if (!spectacle()) return;
  if (!game.verrou) eco.t = 0; // verrouillé, l'économie de batterie garde la main
  vueS.t += dt;
  let [x, k] = PLANS[S.reglages.calme ? 0 : Math.floor(vueS.t / 5) % PLANS.length];
  if (anim.cine > 0) [x, k] = [235, 1.6];
  else if (anim.intro > 0 || anim.mort?.chef) [x, k] = [400, 1.5];
  else if (R.phase !== 'combat') [x, k] = [270, 1.28];
  vueS.x = damp(vueS.x, x, 2.2, dt);
  vueS.k = damp(vueS.k, k, 2.2, dt);
}
export function dessineSpectacle() {
  const { k } = vueS;
  const l = W / k / 2;
  const y = (H - HAUT * k) / 2;
  ctx.fillStyle = '#05030c'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, y, W, HAUT * k); ctx.clip();
  ctx.translate(W / 2, y);
  ctx.scale(k, k);
  ctx.translate(-clamp(vueS.x, l, W - l), 0);
  scene();
  if (anim.rideau) dessineRideau();
  if (juice.flashAlpha > 0) { ctx.globalAlpha = juice.flashAlpha; ctx.fillStyle = juice.flashColor; ctx.fillRect(0, 0, W, HAUT); ctx.globalAlpha = 1; }
  ctx.restore();
  const g = vue('bordS', W, 60, (q) => { const d = q.createLinearGradient(0, 0, 0, 60); d.addColorStop(0, '#05030c'); d.addColorStop(1, '#05030c00'); q.fillStyle = d; q.fillRect(0, 0, W, 60); });
  ctx.drawImage(g, 0, y - 1, W, 46);
  ctx.save(); ctx.translate(0, H); ctx.scale(1, -1); ctx.drawImage(g, 0, y - 1, W, 46); ctx.restore();
  if (anim.nomTech) tableaux.nomTechnique(anim.nomTech, TECHNIQUES[anim.nomArme ?? S.arme], TENUES[S.tenue].aura ?? coulArme(), y + 150);
  const e = R.ennemi;
  if (e?.boss && R.phase === 'combat' && anim.intro <= 0) { // seule trace d'interface : la vie du gardien
    txtBord(ESP[e.id].nom, W / 2, y - 26 < 40 ? 40 : y - 26, 22, '#ffffff');
    if (barreStylee(e.id)) barreGardien(ctx, vue, e.id, W / 2 - 150, Math.max(56, y - 6), e.vie / e.max, anim.vieE, anim.t);
  }
  const a = game.verrou ? 0 : clamp(3.4 - (anim.t - game.spectacle), 0, 1);
  if (a) { ctx.globalAlpha = a; txt('Touche pour revenir', W / 2, H - 46, 20, '#ffffffd0', 'center', 700); ctx.globalAlpha = 1; }
}
