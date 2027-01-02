// L’arbre de l’Éveil.
import { dur, halo, ligne, rond } from './trait.js';
import { mots } from './anglais.js';
import { VOIES, TALENTS, PALIER_SF } from './donnees.js';
import { TUNING } from './logique.js';
import { melange } from './decor.js';
import { ctx, W, H, anim, PAL, S, DOUX, game, M, A, CARTE } from './etat.js';
import { FONTE, txt, cadre, jauge } from './outils.js';
import { boutonsDessus } from './ecrans.js';
import { journal } from './lieux.js';

// ---------- L'Éveil ----------
export function eclat(x, y, t, c = '#8ff0ff') {
  dur(ctx, [x, y - t, x + t * 0.62, y, x, y + t, x - t * 0.62, y]);
  ctx.fillStyle = c; ctx.fill();
  dur(ctx, [x, y - t, x + t * 0.62, y, x, y]);
  ctx.fillStyle = '#ffffffa0'; ctx.fill();
}
// Texte sur plusieurs lignes.
export function lignes(s, x, y, large, t, coul, saut = t * 1.3) {
  let l = '';
  ctx.font = `600 ${t}px ${FONTE}`;
  for (const m of mots(s)) {
    if (l && ctx.measureText(`${l} ${m}`).width > large) { txt(l, x, y, t, coul, 'left', 600); y += saut; l = m; } else l = l ? `${l} ${m}` : m;
  }
  txt(l, x, y, t, coul, 'left', 600);
}
export function ecranEveil() {
  ctx.fillStyle = '#0a0718';
  ctx.fillRect(0, 0, W, H);
  halo(ctx, W / 2, 380, 420, '#5a2fc0', 0.35 + 0.05 * Math.sin(anim.t));
  txt('L’Éveil', 26, 48, 38, PAL.fg, 'left', 900, 126);
  if (journal.moment.conseil()?.v === 'oui') txt('C’est le bon moment pour t’éveiller', 26, 84, 17, '#5fe39a', 'left', 800);
  else txt(S.eveils ? `Éveillé ${S.eveils} fois  ·  record : portail ${S.meilleur}${S.couronnes ? `  ·  ${S.couronnes} couronne${S.couronnes > 1 ? 's' : ''}` : ''}` : 'Recommence plus fort, garde tes compagnons', 26, 84, 17, DOUX, 'left', 600);
  txt(String(S.eclats), 510, 48, 36, '#8ff0ff', 'right', 900);
  eclat(510 - ctx.measureText(String(S.eclats)).width - 20, 46, 16);
  txt(S.eclats > 1 ? 'éclats' : 'éclat', 510, 80, 16, '#8ff0ff', 'right', 700);
  const v = VOIES[game.voie];
  halo(ctx, W / 2, 380, 300, v.coul, 0.16, 300);
  for (const q of v.talents) { // les branches, dessous
    if (!q.avant) continue;
    const [ax, ay, aw] = placeTalent(TALENTS[q.avant]);
    const [bx, by, bw] = placeTalent(q);
    ligne(ctx, M.ouvert(q.id) ? v.coul : '#ffffff28', 4, ax + aw / 2, ay + 84, ax + aw / 2, ay + 96, bx + bw / 2, ay + 96, bx + bw / 2, by);
  }
  const t = TALENTS[game.talent];
  const n = S.talents[t.id] ?? 0;
  const ouvert = M.ouvert(t.id);
  cadre(24, 612, 492, 236, CARTE, t.coul, 14, 2.4);
  txt(t.nom, 44, 642, 27, PAL.fg, 'left', 900);
  txt(t.max === Infinity ? `Rang ${n}, sans limite` : `Rang ${n} / ${t.max}`, 496, 642, 20, t.coul, 'right', 800);
  if (n || t.max === 1) {
    txt('Maintenant', 44, 680, 15, DOUX, 'left', 700);
    lignes(t.effet(n, t), 44, 704, 290, 18, PAL.fg);
  }
  if (n < t.max) {
    const y = n || t.max === 1 ? 762 : 680;
    txt('Au prochain rang', 44, y, 15, t.coul, 'left', 700);
    lignes(t.effet(n + 1, t), 44, y + 24, 290, 18, '#ffffff');
    if (t.max === Infinity) { const but = (Math.floor(n / PALIER_SF.pas) + 1) * PALIER_SF.pas; txt(`Au rang ${but} : effet ×${PALIER_SF.fois}`, 44, 830, 17, '#ffd76a', 'left', 900); }
    if (!ouvert) txt(`Demande : ${TALENTS[t.avant].nom}`, 426, 768, 15, PAL.danger, 'center', 700);
    else if (S.eclats < M.prixTalent(t.id)) txt(`Il manque ${M.prixTalent(t.id) - S.eclats} éclat${M.prixTalent(t.id) - S.eclats > 1 ? 's' : ''}`, 426, 768, 15, PAL.danger, 'center', 700);
  } else txt('Complet', 426, 718, 22, t.coul, 'center', 900);
  boutonsDessus();
}
/** « Mon plan » : la liste des talents à venir, dans l'ordre. */
export function ecranPlan() {
  ctx.fillStyle = '#0a0718';
  ctx.fillRect(0, 0, W, H);
  halo(ctx, W / 2, 380, 420, '#1f7f9c', 0.3);
  const l = S.plan.l;
  txt('Mon plan', 26, 50, 36, PAL.fg, 'left', 900);
  txt(l.length ? `Tu as ${S.eclats} éclat${S.eclats > 1 ? 's' : ''}. Ils achètent la suite tout seuls, de haut en bas.` : 'Tes éclats achètent ces talents tout seuls, de haut en bas.', 26, 96, 17, DOUX, 'left', 600);
  const { VUES } = A.plan;
  const long = l.length > VUES;
  const de = Math.min(game.pagePlan ?? 0, Math.max(0, Math.ceil(l.length / VUES) - 1)) * VUES;
  if (long) txt(`${de + 1} à ${Math.min(de + VUES, l.length)} sur ${l.length}`, 346, 52, 17, DOUX, 'right', 700);
  const n = M.eclats(); // ce que donnerait l'Éveil maintenant, et le bon moment pour le faire
  const m = journal.moment.conseil();
  if (!l.length) txt('Touche « Au plan » sous un talent pour l’ajouter ici.', 26, 124, 17, '#8ff0ff', 'left', 700);
  else if (!m) txt(`L’Éveil s’ouvre au portail ${TUNING.eveil.portail}`, 26, 124, 17, '#8ff0ff', 'left', 700);
  else if (m.v === 'oui') txt(`C’est le moment : l’Éveil te donne +${n} éclat${n > 1 ? 's' : ''}`, 26, 124, 17, '#5fe39a', 'left', 800);
  else txt(m.reste ? `Encore environ ${m.reste} éclat${m.reste > 1 ? 's' : ''} avant le bon moment  ·  Éveil : +${n}` : `Continue jusqu’à ta première défaite  ·  Éveil : +${n}`, 26, 124, 17, '#8ff0ff', 'left', 700, 490);
  l.slice(de, de + VUES).forEach((e, k) => {
    const i = de + k;
    const t = TALENTS[e.id];
    const y = 158 + k * 68;
    cadre(24, y, 492, 60, CARTE, i || !S.plan.on ? `${t.coul}80` : t.coul, 10, i || !S.plan.on ? 1.6 : 2.8);
    txt(String(i + 1), 48, y + 31, 22, t.coul, 'center', 900);
    txt(t.nom, 72, y + 21, 20, '#ffffff', 'left', 900, 250);
    const attend = !i && !M.ouvert(e.id);
    txt(attend ? `D’abord : ${TALENTS[A.plan.prochain()].nom}` : `Jusqu’au rang ${e.r}  ·  ${A.plan.prix(e, i)} éclat${A.plan.prix(e, i) > 1 ? 's' : ''}`, 72, y + 44, 15, DOUX, 'left', 700, 250);
  });
  if (l.length && l.length < VUES && !S.plan.on) txt('Le plan est arrêté : touche « Arrêté » pour le lancer.', W / 2, 158 + l.length * 68 + 26, 17, PAL.secondary, 'center', 700);
  boutonsDessus();
}
/** Case d'un talent : [x, y, largeur]. Celui sans limite est plus large, tout en bas. */
export const placeTalent = (t) => (t.max === Infinity ? [104, 176 + 324, 332] : [24 + t.place[0] * 168, 176 + t.place[1] * 108, 156]);
export function dessineVoie({ x, y, w, h, v, j }) {
  const ici = game.voie === j;
  cadre(x, y, w, h, ici ? melange(v.coul, '#0a0718', 0.6) : '#15112b', ici ? v.coul : '#ffffff30', 9, ici ? 2.8 : 1.5);
  txt(v.nom, x + w / 2, y + h / 2 + 1, 19, ici ? '#ffffff' : v.coul, 'center', 900);
  if (!ici && v.talents.some((t) => M.ouvert(t.id) && M.prixTalent(t.id) !== null && M.prixTalent(t.id) <= S.eclats)) { rond(ctx, x + w - 6, y + 6, 5.5); ctx.fillStyle = PAL.danger; ctx.fill(); }
}
export function dessineTalent({ x, y, w, h, t }) {
  const n = S.talents[t.id] ?? 0;
  const ouvert = M.ouvert(t.id);
  const c = M.prixTalent(t.id);
  if (n === t.max) halo(ctx, x + w / 2, y + h / 2, 110, t.coul, 0.5, 60);
  cadre(x, y, w, h, n ? melange(t.coul, '#0a0718', 0.7) : '#15112b', ouvert ? (n ? t.coul : melange(t.coul, '#0a0718', 0.35)) : '#ffffff30', 10, n ? 2.6 : 1.6);
  txt(t.nom, x + w / 2, y + 25, 18, ouvert ? '#ffffff' : '#ffffff70', 'center', 800);
  if (t.max === Infinity) txt(`Rang ${n}  ·  sans limite`, x + w / 2, y + 48, 15, ouvert ? t.coul : '#ffffff70', 'center', 800);
  else if (t.max > 5) { jauge(x + 20, y + 44, w - 40, 6, n / t.max, t.coul, '#00000070'); } else for (let i = 0; i < t.max; i++) { rond(ctx, x + w / 2 + (i - (t.max - 1) / 2) * 18, y + 47, 5.5); ctx.fillStyle = i < n ? t.coul : '#ffffff28'; ctx.fill(); }
  if (c === null) txt('Complet', x + w / 2, y + 69, 14, t.coul, 'center', 800);
  else {
    const ok = ouvert && S.eclats >= c;
    txt(String(c), x + w / 2 + 6, y + 69, 16, ok ? '#8ff0ff' : '#ffffff70', 'left', 800);
    eclat(x + w / 2 - 6, y + 68, 7, ok ? '#5fe3ff' : '#ffffff50');
  }
  const f = game.flashTalent;
  if (f?.id === t.id) { ctx.globalAlpha = 1 - f.t / 0.6; cadre(x - f.t * 30, y - f.t * 30, w + f.t * 60, h + f.t * 60, null, '#ffffff', 12, 4); ctx.globalAlpha = 1; }
  if (game.talent === t.id) cadre(x - 3, y - 3, w + 6, h + 6, null, '#ffffff', 11, 2.6);
}
