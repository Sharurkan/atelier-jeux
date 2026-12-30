// À l'Éveil : la Faveur (un bonus au choix, jusqu'au prochain Éveil) et le Vœu (une contrainte contre plus d'éclats).
import { son } from './sons.js';
import { FAVEURS, VOEUX, ESP } from './donnees.js';
import { TUNING } from './logique.js';
import { halo, rond } from './trait.js';
import { dessineMonstre } from './monstres.js';
import { dessineRoi } from './roi.js';
import { S, M, A, game, ctx, W, H, PAL, DOUX, CARTE, anim, sauver } from './etat.js';
import { cadre, txt } from './outils.js';
import { boutonsDessus } from './ecrans.js';
import { eclat } from './eveil.js';
import { ouvreEveil } from './navigation.js';
import { look } from './scene.js';
import { objet } from './horizon.js';

const place = (i) => [24 + i * 168, 142, 156, 264];
const rang = (i) => [24, 474 + i * 82, 492, 74];

export function boutonsRenait(b) {
  const libre = M.voeuLibre();
  if (S.renait) FAVEURS.forEach((f, i) => b(`faveur${i}`, ...place(i), () => { A.faveur(f.k); son('talent'); }, { genre: 'zone' }));
  if (libre) [null, ...VOEUX].forEach((v, i) => b(`voeu${i}`, ...rang(i), () => { A.voeu(v?.k ?? null); son('clic'); }, { genre: 'zone' }));
  const place2 = S.voeu && !libre;
  if (M.debutVie() && M.placees()) b('redis', place2 ? 276 : 24, 808, place2 ? 240 : 492, 46, () => {
    if (!game.redis) { game.redis = true; son('clic'); return; }
    A.redistribue();
  }, { genre: 'contour', texte: game.redis ? 'Touche encore pour valider' : place2 ? `Reprendre ${M.placees()} éclats` : `Reprendre mes ${M.placees()} éclats placés`, taille: 19 });
  if (place2) b('renonce', 24, 808, M.debutVie() && M.placees() ? 240 : 492, 46, () => {
    if (!game.renonce) { game.renonce = true; son('clic'); return; }
    game.renonce = false; A.voeu(null); son('refus'); sauver();
  }, { genre: 'contour', texte: game.renonce ? 'Touche encore pour renoncer' : 'Renoncer au vœu', taille: 19 });
  const pret = S.renait && S.faveur;
  b('fermer', 24, 868, 492, 60, () => { game.renonce = game.redis = false; if (pret) { A.repart(); son('talent'); sauver(); } else son('clic'); ouvreEveil('arbre'); },
    pret ? { genre: 'plein', texte: 'Valider', coul: '#7a3dff', taille: 24 } : { genre: 'fin', texte: S.renait ? 'Plus tard' : 'Retour' });
}

function image(k, x, y) {
  ctx.save();
  if (k === 'lame') { const z = S.tenue > 1 ? 0.6 : 0.72; ctx.translate(x - 6, y + 64); ctx.scale(z, z); dessineRoi(ctx, { tenue: S.tenue, t: anim.t, k: -1, fin: true, aura: '#ff4f6d', lueur: 0.5 }); }
  else if (k === 'ombres') {
    const id = S.equipe[0] ?? 'croc';
    const e = ESP[id];
    const z = e.boss ? 0.52 : 0.62; ctx.translate(x - 4, y + 54); ctx.scale(z, z);
    dessineMonstre(ctx, e, { t: anim.t, ombre: true, forme: S.ombres[id] ? look(id) : 0, echelle: 1 / (e.boss ? 1.5 : 1) });
  } else objet('or', x, y + 4, '#ffc65c');
  ctx.restore();
}
export function ecranRenait() {
  ctx.fillStyle = '#0a0718';
  ctx.fillRect(0, 0, W, H);
  halo(ctx, W / 2, 270, 420, '#5a2fc0', 0.45 + 0.05 * Math.sin(anim.t));
  txt(S.renait === 2 ? 'Ta nouvelle vie' : 'Ta vie en cours', 26, 48, 38, PAL.fg, 'left', 900, 330);
  txt(`Éveil n° ${S.eveils}`, 514, 48, 20, '#8ff0ff', 'right', 800);
  txt('Ta Faveur', 26, 108, 25, '#ffd9a0', 'left', 900);
  txt(M.nbFaveurs() > 1 && S.renait ? 'Choisis-en deux' : 'Un bonus jusqu’au prochain Éveil', 514, 110, 17, DOUX, 'right', 700, 330);
  FAVEURS.forEach((f, i) => {
    const [x, y, w, h] = place(i);
    const on = S.faveur === f.k || S.faveur2 === f.k;
    ctx.save();
    ctx.globalAlpha = on || S.renait ? 1 : 0.4;
    if (on) halo(ctx, x + w / 2, y + h / 2, 150, f.coul, 0.7);
    cadre(x, y, w, h, CARTE, on ? f.coul : `${f.coul}70`, 12, on ? 3.4 : 1.8);
    ctx.save();
    ctx.beginPath(); ctx.rect(x + 3, y + 3, w - 6, h - 6); ctx.clip();
    halo(ctx, x + w / 2, y + 100, 84, f.coul, on ? 0.7 : 0.35);
    image(f.k, x + w / 2, y + 92);
    ctx.restore();
    txt(f.nom, x + w / 2, y + 186, 24, on ? f.coul : PAL.fg, 'center', 900, w - 16);
    txt(`+${Math.round(TUNING.faveur[f.k] * 100)} %`, x + w / 2, y + 214, 24, '#ffffff', 'center', 900);
    txt(f.aide, x + w / 2, y + 242, 16, DOUX, 'center', 700, w - 14);
    ctx.restore();
    if (on) coche(x + w - 20, y + 20, f.coul);
  });
  const libre = M.voeuLibre();
  txt('Un Vœu ?', 26, 446, 25, '#ff9db0', 'left', 900);
  if (S.eveils < TUNING.voeu.eveils) {
    cadre(24, 474, 492, 92, CARTE, '#6d639980', 12, 1.8);
    txt(`À l’Éveil n° ${TUNING.voeu.eveils}`, 46, 502, 21, '#a79fce', 'left', 900);
    txt('Une contrainte à accepter, contre plus d’éclats', 46, 534, 17, DOUX, 'left', 700, 450);
  } else {
    txt(libre ? 'Une contrainte, contre plus d’éclats' : 'À choisir au début d’une vie', 514, 448, 17, DOUX, 'right', 700, 330);
    [null, ...VOEUX].forEach((v, i) => {
      const [x, y, w, h] = rang(i);
      const on = (S.voeu ?? null) === (v?.k ?? null);
      ctx.save();
      ctx.globalAlpha = on || libre ? 1 : 0.4;
      cadre(x, y, w, h, CARTE, on ? (v ? '#ff6d8a' : '#a79fce') : '#ffffff28', 10, on ? 3 : 1.6);
      rond(ctx, x + 30, y + h / 2, 11); ctx.lineWidth = 2.4; ctx.strokeStyle = on ? '#ffffff' : '#a79fce'; ctx.stroke();
      if (on) { rond(ctx, x + 30, y + h / 2, 6); ctx.fillStyle = '#ffffff'; ctx.fill(); }
      txt(v ? v.nom : 'Aucun vœu', x + 58, y + 25, 21, PAL.fg, 'left', 900, 300);
      txt(v ? v.aide : 'Une vie sans contrainte', x + 58, y + 51, 16, DOUX, 'left', 700, 320);
      if (v) { txt(`+${Math.round(TUNING.voeu[v.k][0] * 100)} %`, x + w - 46, y + h / 2 + 1, 25, '#8ff0ff', 'right', 900); eclat(x + w - 26, y + h / 2, 12); }
      ctx.restore();
    });
  }
  boutonsDessus();
}
function coche(x, y, coul) {
  rond(ctx, x, y, 13); ctx.fillStyle = coul; ctx.fill();
  ctx.lineWidth = 3.2; ctx.strokeStyle = '#0a0718'; ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(x - 1.5, y + 5); ctx.lineTo(x + 6.5, y - 5); ctx.stroke();
}
