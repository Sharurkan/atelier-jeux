// Écran titre et bilan de retour.
import { dieuPret } from './pantins-mythes.js';
import { court } from './logique.js';
import { ESP, MONDES, COUL_RANG } from './donnees.js';
import { halo } from './trait.js';
import { dessineDecor, decor, HAUT } from './decor.js';
import { dessineMonstre } from './monstres.js';
import { dessineRoi, auraTenue, chauffeRoi } from './roi.js';
import { S, M, game, A, ctx, W, H, PAL, DOUX, anim, LOOK, R, ui, retour } from './etat.js';
import { nbPrets, recupere, eveilVisible, eveilUtile, ouvreEveil, ouvreEcran } from './navigation.js';
import { boutons } from './boutons.js';
import { meilleure } from './comparaisons.js';
import { cadre, txt, vue } from './outils.js';
import { look } from './scene.js';
import { chauffe } from './boss.js';
import { bouton } from './panneau.js';
import { vignette } from './ecrans-lieux.js';
import { params } from '@kit/index.js';
import { son } from './sons.js';
import { DUREE_OUVERTURE } from './recits.js';
import { annonce, nouveautes } from './effets.js';
import { veille } from './reglages.js';

export function conseil() {
  const n = nbPrets();
  if (n) return { texte: `Tout récupérer (${n})`, aide: 'Des récompenses t’attendent', agir: recupere };
  if (eveilVisible() && S.renait) return { texte: 'Choisir ma Faveur', aide: 'Un bonus gratuit jusqu’au prochain Éveil', agir: () => ouvreEveil('renait') };
  if (eveilVisible() && eveilUtile()) return { texte: 'Voir l’Éveil', aide: S.eveils ? 'Tes éclats peuvent acheter un talent' : 'Tu peux t’éveiller et repartir plus fort', agir: () => ouvreEveil('arbre') };
  if (M.guilde.attend()) return { texte: 'Aller à la guilde', aide: 'On t’attend à la guilde', agir: () => ouvreEcran('guilde') };
  if (S.ames.length) return { texte: 'Trier tes liens', aide: `Liens en attente : ${S.ames.length}`, agir: () => { game.onglet = 2; A.sort(0); } };
  const g = A.meilleure(true);
  if (g && !g.pareil && g.gain > 0.05) return { texte: 'Prendre la meilleure équipe', aide: 'Une équipe plus forte t’attend', agir: () => { game.onglet = 2; meilleure(); } };
  return { texte: 'Améliorer ton héros', aide: 'Ton or peut le rendre plus fort', agir: () => { game.onglet = 0; } };
}
export function ecranAbsence() {
  const a = game.absent;
  const l = (a.montees ?? []).slice(0, 4);
  const pret = S.missions.filter((m, i) => m && M.reste(i) <= 0).length;
  ctx.fillStyle = '#0b0814c8';
  ctx.fillRect(0, 0, W, H);
  cadre(36, 150, 468, 680, PAL.bg, PAL.primary, 18, 2.6);
  txt('Tes compagnons ont veillé', W / 2, 198, 33, PAL.fg, 'center', 900);
  const h = Math.floor(a.s / 3600);
  txt(`${h ? `${h} h ` : ''}${Math.floor((a.s % 3600) / 60)} min d’absence`, W / 2, 234, 19, DOUX, 'center', 600);
  txt(`+${court(a.or * Math.min(1, a.t / 0.8))} or`, W / 2, 292, 52, PAL.secondary, 'center', 900);
  txt(`${a.n} monstres vaincus`, W / 2, 338, 20, PAL.fg, 'center', 700);
  if (l.length) {
    txt('Elles ont gagné des niveaux', 62, 384, 18, '#c5a8ff', 'left', 800);
    l.forEach((m, i) => {
      const x = 62 + (i % 2) * 212;
      const y = 402 + Math.floor(i / 2) * 68;
      vignette(m.id, x, y, 58);
      txt(ESP[m.id].nom, x + 68, y + 18, 17, PAL.fg, 'left', 800, 138);
      txt(`Niv. ${m.de} → ${m.a}`, x + 68, y + 41, 17, '#8dffb0', 'left', 800);
    });
    if (a.montees.length > 4) txt(`et ${a.montees.length - 4} de plus`, 478, 384, 16, DOUX, 'right', 700);
  } else txt('Tes compagnons ont gagné de l’XP', W / 2, 440, 19, DOUX, 'center', 600);
  if (pret) txt(pret > 1 ? `${pret} expéditions terminées` : '1 expédition terminée', W / 2, 562, 20, '#8dffb0', 'center', 800);
  txt('À faire en premier', W / 2, 604, 17, '#c5a8ff', 'center', 800);
  txt(a.conseil.aide, W / 2, 630, 20, PAL.fg, 'center', 700, 430);
  for (const q of boutons) bouton(q);
}

const commence = () => S.portail > 1 || S.meilleur > 1;
export const fonduBas = () => vue('titre', W, 330, (q) => { const d = q.createLinearGradient(0, 0, 0, 330); d.addColorStop(0, `${PAL.bg}00`); d.addColorStop(0.35, PAL.bg); q.fillStyle = d; q.fillRect(0, 0, W, 330); });
let rang0 = null;
export const oublieAccueil = () => { rang0 = null; }; // les tests changent la partie après coup
/** Qui se tient derrière le héros sur l'écran titre : fixé à l'ouverture. */
function accueil() {
  if (rang0) return rang0;
  const l = Object.keys(S.ombres).filter((id) => ESP[id]).sort((a, z) => (ESP[z].boss ?? 0) - (ESP[a].boss ?? 0) || M.degatOmbre(z) - M.degatOmbre(a)).slice(0, 6);
  if (!l.length) return (rang0 = [{ id: 'neant', x: 96, y: 566, k: 1.38, d: -1 }, { id: 'rouge', x: 440, y: 566, k: 1.57, d: 1 }]);
  const P = [[104, 540, 1.3, -1], [440, 540, 1.3, 1], [52, 590, 1.12, -1], [490, 590, 1.12, 1], [128, 640, 1, -1], [420, 640, 1, 1]];
  return (rang0 = l.map((id, i) => { const [x, y, k, d] = P[i]; const e = ESP[id]; return { id, x, y, k: k * (e.boss ? { dragon: 0.95, araignee: 0.95 }[e.corps] ?? 1 : 1.05), d }; }));
}
function brumeTitre() { for (let i = 0; i < 5; i++) halo(ctx, 40 + i * 120 + Math.sin(anim.t * 0.5 + i * 2) * 26, 600, 110, '#2a1a5a', 0.55, 46); }
export function ecranTitre() {
  dessineDecor(ctx, decor(MONDES[3], LOOK), anim.defile);
  ctx.fillStyle = PAL.bg;
  ctx.fillRect(0, HAUT, W, H - HAUT);
  halo(ctx, W / 2, 420, 330, '#139c90', 0.6);
  // Tes vraies ombres derrière toi, les plus fortes au fond. Au tout début, deux géants à venir, dans le noir.
  const a = accueil();
  for (let i = 0; i < a.length; i++) {
    const { id, x, y, k, d } = a[i];
    const e = ESP[id];
    const o = S.ombres[id];
    ctx.save();
    ctx.translate(x, y + Math.sin(anim.t * 1.1 + i * 1.9) * 3);
    ctx.scale(d * k, k);
    dessineMonstre(ctx, e, { t: anim.t + i * 1.3, ombre: true, forme: o ? look(id) : 0, sansRuban: !o, echelle: 1 / (e.boss ? 1.5 : 1) });
    ctx.restore();
  }
  brumeTitre();
  ctx.save();
  ctx.translate(W / 2 - 6, 640);
  ctx.scale(1.55, 1.55);
  dessineRoi(ctx, { t: anim.t, k: -1, fin: true, plante: anim.plante, aura: S.tenue > 1 ? auraTenue(S.tenue, COUL_RANG) : commence() ? '#7fb8ff' : '#ff4f5e', ...(commence() && { tenue: S.tenue }) });
  ctx.restore();
  const g = fonduBas();
  ctx.drawImage(g, 0, 570, W, 390);
  chauffeRoi(S.tenue, S.arme); // le combat se prépare ici : au premier coup, tout est prêt
  for (const id of S.equipe) chauffe(id);
  if (!S.tues && S.portail === 1 && !S.eveils) dieuPret('seraphin'); // l'ouverture le montre
}

export function commencer() {
  if (game.mode === 'play') return;
  game.mode = 'play';
  document.body.classList.add('joue'); // en jeu, la sortie est dans les réglages : la maison se touchait par erreur
  if (!params.test && !S.tues && S.portail === 1 && !S.eveils && !R.siege) game.recit = { t: 0, p: 0, fin: DUREE_OUVERTURE };
  veille.maj();
  anim.or = S.or;
  ui.hide();
  son('portailSort');
  retour();
  nouveautes();
  if (!game.recit) salue();
}
export function salue() {
  if (!R.siege && !R.duel && !R.donjon) annonce(`Portail ${S.portail}`, M.monde().nom.toUpperCase(), PAL.primary, 1.8);
  try { const message = sessionStorage.getItem('roi:importe'); if (message) { sessionStorage.removeItem('roi:importe'); annonce(message, `PORTAIL ${S.portail}`, PAL.secondary, 2.4); } } catch { /* rien à dire */ }
}
