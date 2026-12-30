// Avant / après : ce que change une tenue, et la meilleure équipe.
import { sfx } from '@kit/index.js';
import { court } from './logique.js';
import { TENUES } from './donnees.js';
import { dur } from './trait.js';
import { R, M, S, game, ctx, A, sauver, PAL } from './etat.js';
import { annonce } from './effets.js';
import { mieux } from './suivi.js';
import { pct } from './panneau.js';

// Avant / après : ce que change une tenue, comparée à celle portée.
const COMPARE = [['Attaque', () => M.attaque(), court], ['Vie', () => M.vieMax(), court], ['Coups par seconde', () => M.cadence(), (v) => v.toFixed(2).replace('.', ',')], ['Critique', () => M.crit(), (v) => pct(v)],
  ['Dégâts d’un critique', () => M.critDegats(), (v) => `×${v.toFixed(1).replace('.', ',')}`], ['Dégâts des ombres', () => M.multOmbre(), (v) => `×${v.toFixed(2).replace('.', ',')}`], ['Or gagné', () => M.multOr(), (v) => `×${v.toFixed(2).replace('.', ',')}`]];
export const ecart = { cle: '', l: [], cleT: '', t: [] };
/** Lit une valeur comme si on gardait le bonus de cette tenue. */
function avecTenue(i, f) { const t = S.bonus; S.bonus = i; try { return f(); } finally { S.bonus = t; } }
export function compareTenue() {
  const cle = `${game.pose}|${S.bonus}|${S.arme}`;
  if (cle === ecart.cle) return;
  ecart.cle = cle;
  const lis = () => COMPARE.map(([, f]) => f());
  const a = lis();
  const z = avecTenue(game.pose, lis);
  ecart.l = COMPARE.map(([nom, , ecris], k) => ({ nom, de: ecris(a[k]), a: ecris(z[k]), mieux: z[k] > a[k] })).filter((q) => q.de !== q.a);
}
/** Pour chaque tenue, la puissance gagnée ou perdue. */
export function comparePuissance() {
  const cle = `${S.bonus}|${S.tenues.length}|${S.arme}|${S.equipe.join()}`;
  if (cle === ecart.cleT) return;
  ecart.cleT = cle;
  const p = M.puissance();
  ecart.t = TENUES.map((_, i) => (S.tenues.includes(i) ? avecTenue(i, () => M.puissance()) / p - 1 : 0));
}
/** L'avis sur une âme, calculé une seule fois par âme. */
let ameVue = null;
let avis = null;
export function avisAme() {
  if (R.choix !== ameVue) {
    ameVue = R.choix;
    const q = A.avisAme();
    avis = !q ? null : q.prend < 0.005
      ? { texte: q.nouvelle ? 'Trop faible pour ton équipe : à faire grandir' : 'Ton équipe n’y gagne rien pour l’instant', coul: null }
      : { texte: q.nouvelle ? `Elle rendrait ton équipe plus forte : ${signe(q.prend)}` : `Ta meilleure équipe : ${signe(q.prend)}`, coul: VERT };
  }
  return avis;
}
export const signe = (x) => (x >= 9 ? `×${court(x + 1)}` : `${x < 0 ? '−' : '+'}${pct(Math.abs(x))}`);
export const VERT = '#8dffb0';
export const ROUGE = '#ff9aa6';
export function pointe(x, y, haut, t = 6) { dur(ctx, [x, y - (haut ? t : -t), x + t, y + (haut ? t : -t) * 0.7, x - t, y + (haut ? t : -t) * 0.7]); ctx.fillStyle = haut ? VERT : ROUGE; ctx.fill(); }

export function meilleure() {
  const g = A.meilleure();
  if (!g) return;
  sauver();
  mieux.equipe = 0;
  if (g.pareil) sfx.click();
  annonce(g.pareil ? 'Déjà la meilleure !' : 'Meilleure équipe', g.gain > 0.005 ? `DÉGÂTS +${pct(g.gain)}` : `POUR ${M.monde().nom.toUpperCase()}`, PAL.accent, 1.6);
}
