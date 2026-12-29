// Rideau d’ombre et mode spectacle.
import { clamp, damp, juice } from '@kit/index.js';
import { halo, TAU } from './trait.js';
import { HAUT, melange } from './decor.js';
import { TECHNIQUES } from './tableaux.js';
import { TENUES, ESP } from './donnees.js';
import { barreStylee, barreGardien } from './barres.js';
import { anim, ctx, TUNING, W, S, game, M, R, H, coulArme } from './etat.js';
import { eco } from './commandes.js';
import { vue, txtBord, txt } from './outils.js';
import { AURA, look, tour, scene } from './scene.js';
import { tableaux } from './lieux.js';

export const doux = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
/** Hauteur du rideau : 0 ouvert, 1 fermé. */
const rideauK = (t) => Math.min(doux((t - 0.35) / 0.55), 1 - doux((t - 1.75) / 0.5));
/** Tes ombres montent du sol, te recouvrent, puis te rendent à la marche. */
export function dessineRideau() {
  const t = anim.rideau;
  const k = rideauK(t);
  if (k <= 0) return;
  if (k < 0.98) halo(ctx, TUNING.herosX, HAUT - (HAUT + 60) * k, 330, '#7a3dff', 0.55, 150);
  for (let n = 0; n < 4; n++) { // de grandes langues d'ombre qui ondulent, chaque rang décalé du précédent
    const N = 7 + n;
    const l = (W + 120) / N;
    const bas = (x) => HAUT - Math.max(0, (HAUT + 150) * k * (0.8 + 0.2 * k) - n * 20 + 34 * k * Math.cos((x - TUNING.herosX) / 150));
    let x = -60 - ((t * (n % 2 ? 60 : -45) + n * 31) % l);
    ctx.beginPath();
    ctx.moveTo(x, HAUT);
    ctx.lineTo(x, bas(x));
    for (let i = 0; i <= N + 1; i++) {
      const h = (95 + 60 * Math.sin(i * 2.7 + n * 1.3)) * (0.55 + 0.45 * Math.sin(t * 5 + i * 1.7 + n)) * Math.min(1, k * 4) + 18;
      const px = x + l * (0.62 + 0.16 * Math.sin(t * 4 + i));
      const py = bas(x + l / 2) - h;
      ctx.bezierCurveTo(x + l * 0.12, bas(x) - h * 0.1, x + l * 0.42, py + h * 0.62, px, py);
      ctx.bezierCurveTo(px + l * 0.02, py + h * 0.55, x + l * 0.8, bas(x + l) + 6, x + l, bas(x + l));
      x += l;
    }
    ctx.lineTo(x, HAUT);
    ctx.closePath();
    ctx.fillStyle = ['#8d5af0', '#4a22a0', '#1e0c48', '#0a0518'][n];
    ctx.fill();
  }
  const a = doux((k - 0.75) / 0.2);
  if (a > 0) S.equipe.forEach((id, i) => { // leurs yeux, dans le noir
    const n = S.equipe.length;
    const x = W / 2 + (i - (n - 1) / 2) * Math.min(120, 440 / n);
    const y = 318 + (i % 2) * 66 + Math.sin(t * 3 + i) * 4;
    const c = AURA[look(id)];
    ctx.globalAlpha = a * (Math.sin(t * 5 + i * 2.3) > -0.93 ? 1 : 0.15);
    halo(ctx, x, y, 34, c, 0.6);
    for (const d of [-11, 11]) { ctx.beginPath(); ctx.ellipse(x + d, y, 7, 3.4, d * 0.03, 0, TAU); ctx.fillStyle = melange(c, '#ffffff', 0.45); ctx.fill(); }
    ctx.globalAlpha = 1;
  });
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
