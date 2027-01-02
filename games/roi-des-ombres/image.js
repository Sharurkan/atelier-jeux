// Assemble une image : quel écran se dessine, et le passage de l’un à l’autre.
import { NUMERO } from './version.js';
import { params, juice, fx2d } from '@kit/index.js';
import { TECHNIQUES } from './tableaux.js';
import { TENUES, COUL_RANG, RANGS } from './donnees.js';
import { HAUT } from './decor.js';
import { ARME, court } from './logique.js';
import { TUNING, ctx, W, H, game, S, anim, view, PAL, R, coulArme, DOUX, CARTE, M } from './etat.js';
import { rangVu } from './effets.js';
import { ombreVue } from './boutons.js';
import { signe, VERT, ROUGE } from './comparaisons.js';
import { endormi, eco } from './commandes.js';
import { dessineVerrou } from './verrou.js';
import { marges } from './marges.js';
import { txt, cadre } from './outils.js';
import { scene, tour } from './scene.js';
import { annonces, haut } from './bandeau.js';
import { panneau } from './panneau.js';
import { boutonsDessus, ecranAide, planYeux, ecranTenue, ecranReveil, ecranConfirme, ecranCouronne, ecranHeros, ecranRecu, ecranSource, ecranStats } from './ecrans.js';
import { ecranEquipes, ecranQuetes, ecranAchats, ecranRencontres, ecranTour, ecranExpe } from './ecrans-lieux.js';
import { ecranEveil, ecranPlan } from './eveil.js';
import { spectacle, dessineSpectacle, dessineRideau } from './mise-en-scene.js';
import { ecranTitre, ecranAbsence } from './accueil.js';
import { recits, arene, salle_, tableaux, vitrines, descente, hall, cartes, journal, bataille } from './lieux.js';
import { ecranHorizon, ecranSurprise } from './horizon.js';
import { ecranRenait } from './faveurs.js';

export function render() {
  if (endormi()) {
    const t = performance.now();
    if (t - eco.dessin < 1000 / TUNING.ecoImages - 4 && !params.test) return; // l'image d'avant reste à l'écran
    eco.dessin = t;
  }
  image();
  if (endormi()) assombrit();
  if (game.verrou) dessineVerrou(anim.t);
}
function assombrit() {
  ctx.globalAlpha = 0.62 * Math.min(1, (eco.t - TUNING.eco) / 1.5);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1;
}
// Passage d'un écran à l'autre : l'image d'avant s'en va par-dessus le nouvel écran, déjà prêt et déjà touchable.
const glisse = { cle: '', t0: -9, sens: 'zoom', im: null };
const DUREE_GLISSE = 0.17;
function prendsAvant() {
  const cle = `${game.onglet}|${game.ecran}|${game.eveil}|${game.stats}|${game.ecran === 'album' ? game.page : game.ecran === 'fiche' ? game.ombre : game.ecran === 'heros' ? game.pose : game.ecran === 'journal' ? game.feuille : ''}`;
  if (cle === glisse.cle) return;
  const premier = !glisse.cle;
  const autre = cle.slice(1) === glisse.cle.slice(1) ? game.onglet - +glisse.cle[0] : 0; // seul l'onglet change : seul le panneau bouge
  glisse.cle = cle;
  if (premier || S.reglages.calme || game.recit || game.mode !== 'play') return;
  const c = ctx.canvas;
  const im = glisse.im ??= document.createElement('canvas');
  if (im.width !== c.width || im.height !== c.height) { im.width = c.width; im.height = c.height; }
  im.getContext('2d').drawImage(c, 0, 0);
  glisse.t0 = anim.t;
  glisse.panneau = !!autre;
  if (autre) { glisse.sens = autre > 0 ? 'gauche' : 'droite'; return; }
  const b0 = anim.t - anim.tAppui < 0.1 ? anim.appui : '';
  glisse.sens = b0 === 'apres' ? 'gauche' : b0 === 'avant' ? 'droite' : b0 === 'fermer' || (!game.ecran && !game.eveil && !game.stats) ? 'bas' : 'zoom';
}
function glisseAvant() {
  const u = (anim.t - glisse.t0) / DUREE_GLISSE;
  if (u >= 1 || u < 0 || !glisse.im) return;
  const e = 1 - (1 - u) * (1 - u);
  const k = glisse.sens === 'zoom' ? 1 + 0.07 * e : 1;
  ctx.save();
  if (glisse.panneau) { ctx.beginPath(); ctx.rect(0, 608, W, 284); ctx.clip(); }
  ctx.globalAlpha = 1 - e;
  ctx.drawImage(glisse.im, W / 2 * (1 - k) + (glisse.sens === 'gauche' ? -90 : glisse.sens === 'droite' ? 90 : 0) * e, H / 2 * (1 - k) + (glisse.sens === 'bas' ? 90 * e : 0), W * k, H * k);
  ctx.restore();
}
function image() {
  prendsAvant();
  compose();
  marges();
  glisseAvant();
}
function compose() {
  view.begin(PAL.bg);
  if (game.mode === 'title') return ecranTitre();
  if (game.recit) return game.recit.mythe ? recits.mythe(game.recit.t, game.recit) : game.recit.roi ? recits.gloire(game.recit.t, game.recit) : game.recit.p < 0 ? recits.evolution(game.recit.t, game.recit) : game.recit.p ? recits.voyage(game.recit.t, game.recit.p) : recits.ouverture(game.recit.t);
  if (R.duel && !game.ecran) {
    arene.dessine();
    annonces();
    if (juice.flashAlpha > 0) { ctx.globalAlpha = juice.flashAlpha; ctx.fillStyle = juice.flashColor; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    boutonsDessus();
    return;
  }
  if (game.ecran === 'palais') {
    salle_.dessine();
    boutonsDessus();
    salle_.exploits();
    annonces();
    if (game.aide) ecranAide();
    if (juice.flashAlpha > 0) { ctx.globalAlpha = juice.flashAlpha; ctx.fillStyle = juice.flashColor; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    return;
  }
  if (spectacle()) return dessineSpectacle();
  scene();
  if (anim.rideau) dessineRideau();
  haut();
  if (anim.cine > 0) planYeux();
  if (anim.nomTech) tableaux.nomTechnique(anim.nomTech, TECHNIQUES[anim.nomArme ?? S.arme], TENUES[S.tenue].aura ?? coulArme(), 212);
  if (anim.rang) vitrines.rang(anim.rang, anim.rangDe, rangVu.r);
  annonces();
  if (juice.flashAlpha > 0) { ctx.globalAlpha = juice.flashAlpha; ctx.fillStyle = juice.flashColor; ctx.fillRect(0, 0, W, HAUT); ctx.globalAlpha = 1; }
  panneau();
  if (game.tenue) ecranTenue();
  else if (game.absent?.cadeau && !game.absent.vu) ecranSurprise();
  else if (game.absent) ecranAbsence();
  else if (game.reveil) ecranReveil();
  else if (game.eveil === 'confirme') ecranConfirme();
  else if (game.eveil === 'couronne') ecranCouronne();
  else if (game.eveil === 'plan') ecranPlan();
  else if (game.eveil === 'renait') ecranRenait();
  else if (game.eveil) ecranEveil();
  else if (game.ecran === 'equipes') ecranEquipes();
  else if (game.ecran === 'quetes') ecranQuetes();
  else if (game.ecran === 'donjon') { descente.ecran(); boutonsDessus(); }
  else if (game.ecran === 'guilde') { hall.ecran(); boutonsDessus(); fx2d.draw(ctx); }
  else if (game.ecran === 'achats') ecranAchats();
  else if (game.ecran === 'rencontres') ecranRencontres();
  else if (game.ecran === 'ames') {
    ctx.fillStyle = '#0a0718'; ctx.fillRect(0, 0, W, H);
    txt('Touche un lien pour changer. Un nouveau compagnon ou une lignée d’or', 26, 86, 16, DOUX, 'left', 600, 490);
    txt('n’est jamais libéré sans te demander.', 26, 106, 16, DOUX, 'left', 600, 490);
    txt('Toutes :', 26, 148, 19, PAL.fg, 'left', 800);
    boutonsDessus();
  } else if (game.ecran === 'reglages') { ctx.fillStyle = '#0a0718'; ctx.fillRect(0, 0, W, H); txt('Réglages', 26, 60, 38, PAL.fg, 'left', 900); txt(NUMERO, 180, 66, 17, '#a9a3bd', 'left', 700); boutonsDessus(); }
  else if (game.ecran === 'menu') { ctx.fillStyle = '#0a0718'; ctx.fillRect(0, 0, W, H); txt('Menu', 26, 52, 38, PAL.fg, 'left', 900); boutonsDessus(); }
  else if (game.ecran === 'carte') { cartes.carte(anim.t); boutonsDessus(); }
  else if (game.ecran === 'fiche') { cartes.ombre(ombreVue(), anim.t); boutonsDessus(); const l = cartes.suite(); if (l.length > 1) txt(`${l.indexOf(ombreVue()) + 1} / ${l.length}`, W / 2, 857, 15, DOUX, 'center', 800); }
  else if (game.ecran === 'album') { cartes.album(game.page); boutonsDessus(); }
  else if (game.ecran === 'horizon') { ecranHorizon(anim.t); boutonsDessus(); }
  else if (game.ecran === 'fresque') { if (game.pantheon) tableaux.pantheon(anim.t); else tableaux.fresque(anim.t); boutonsDessus(); }
  else if (game.ecran === 'comparer') { vitrines.comparer(ombreVue(), game.autre, anim.t); boutonsDessus(); }
  else if (game.ecran === 'arme') { vitrines.viser(game.cherche, anim.t); boutonsDessus(); }
  else if (game.ecran === 'trouver') { vitrines.trouver(game.cherche, anim.t); boutonsDessus(); }
  else if (game.ecran === 'mur') {
    vitrines.mur(game.arme, anim.t);
    const a = ARME[game.arme]; const w = S.armes[a.id];
    cadre(20, 716, 500, 132, CARTE, COUL_RANG[a.rang], 12, 2.4);
    txt(a.nom, 38, 744, 27, PAL.fg, 'left', 900, 310);
    txt(`Rang ${RANGS[a.rang]}  ·  ${w.et > 4 ? `${w.et} ★` : '★'.repeat(w.et)}`, 506, 744, 18, COUL_RANG[a.rang], 'right', 800, 170);
    txt(`Technique : ${TECHNIQUES[a.id]}`, 38, 774, 18, '#d9c8ff', 'left', 800, 320);
    txt(`Attaque ×${court(M.multArme(a.id))}`, 38, 801, 21, PAL.fg, 'left', 800);
    const d = M.multArme(a.id) / M.multArme(S.arme) - 1;
    txt(S.arme === a.id ? 'C’est celle que tu portes' : `Si tu l’équipes : attaque ${signe(d)}`, 38, 828, 17, S.arme === a.id ? DOUX : d >= 0 ? VERT : ROUGE, 'left', 700);
    boutonsDessus();
  }
  else if (game.ecran === 'heros') { ecranHeros(); boutonsDessus(); }
  else if (game.ecran === 'journal') { journal.ecran(Math.min(game.feuille, journal.pages() - 1)); boutonsDessus(); }
  else if (game.ecran === 'jour') { journal.journee.ecran(anim.t); boutonsDessus(); }
  else if (game.ecran === 'chasseur') { journal.carte(); boutonsDessus(); }
  else if (game.ecran === 'confort') { ctx.fillStyle = '#0a0718'; ctx.fillRect(0, 0, W, H); txt('Affichage et confort', 26, 60, 36, PAL.fg, 'left', 900); boutonsDessus(); }
  else if (game.ecran === 'recu') ecranRecu();
  else if (game.ecran === 'tour') ecranTour();
  else if (game.ecran === 'duel') { arene.affiche(game.duelRes); boutonsDessus(); }
  else if (game.ecran === 'siege') { bataille.affiche(game.siegeRes); boutonsDessus(); }
  else if (game.ecran) ecranExpe();
  else if (game.stats) { if (game.source) ecranSource(game.source); else ecranStats(); }
  if (game.aide) ecranAide();
}
