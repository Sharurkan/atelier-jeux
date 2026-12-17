// Décrocher la lune : Pipoute et le loup font pousser un arbre-maison jusqu'à la lune.
// Ici : le dessin et le lancement. Les règles et les réglages (TUNING) sont dans partie.js et economie.js.
// ?planche : toutes les poses des personnages.
// Tests : ?test&etages=5&niveau=9&aides&lueurs=1e6&sanshistoire&absence=3600&poussieres=50
//   &exauces=9&cartes=2 : oracle
//   &jeu=potion &corse &porte=0 &surprise=0 &loulous=0 : petits jeux, portes et visiteurs ; &doree=0 &mots=2 : étoile dorée, mots déjà lus
//   &noel : ouvre l'événement de Noël ; &noel=dedans&etages=12 : commence dans le sapin ; &fini
//   &lunes=3 : déjà 3 lunes, etages compte alors les étages du 4e monde
import { startGame, createCanvas2D, createUI, input, juice, fx2d, isMuted, params, applyPalette, clamp, lerp } from '@kit/index.js';
import '@kit/ui.css';
import './style.css';
import meta from './game.json';
import { P, dessinerPipoute, dessinerLoup, accessoires } from './personnages.js';
import * as D from './decor.js';
import { PIECES, etage, debutMonde, tailleMonde, mondeDe, ECO, prixNiveau, prixNiveaux, niveauPossible, prochainPalier, voyage, recolteAide, parSeconde, nombre, HABITANTS } from './economie.js';
import { NOMS } from './histoire.js';
import { JEUX, dessinerJeu, dessinerBravo } from './jeux.js';
import { autourObjet, dessusPiece } from './regles.js';
import { PLACES, ROBES, CAPES, TENUE_NOEL, habiller, imageDeco } from './maison.js';
import { monde, saison, NB_SOEURS } from './mondes.js';
import { dessinerEau, imageBeteMer, imageTortue, imageFond, imageBulle, iconeMer } from './mer-decor.js';
import { imageTete, imageHabitant } from './decor-suite.js';
import * as carnet from './carnet.js';
import { dessinerGrosCalin, dessinerBoutonCalin, COEUR_VEILLEE } from './gros-calin.js';
import { dessinerPet, dessinerPlainte, dessinerBulle } from './pets.js';
import { BETISES, dessinerBetise } from './betises.js';
import { imageDoree, imageEnveloppe } from './motsdoux.js';
import { NOMS_NOEL } from './noel.js';
import { imageChalet, dessinerPereNoel } from './noel-decor.js';
import { imageGarcon, imageLuge, imageCouronne, dessinerPortail, dessinerNeige, dessinerAurore, imageInvitation, iconeNoel, iconeRetour } from './noel-scene.js';
import { imageDos, CARTES, CARTES_NOEL, dessinerGarcon } from './oracle.js';
import {
  TUNING, W, H, game, pip, loup, liens, nbEtages, focus, ici, etageA, hauteur, hCime, hHaut, hBas, ecranH, place, enMer, merOuverte, rondVisible, rondX, SOL_ECRAN, ecranY, enVol, multiplicateur, prixCime, auPiedDeLaLune, dureeCalin, cielAchetable, nbCartes, nbCartesNoel, tiragePret,
  garcons, MAISONNETTE, maisonnetteVisible, scenePasVue, boutonNoel, repondreInvitation, lunesEnTout, RONDS, REVEIL, CHOIX_BOUTONS, choixVisible, motVeillee, regle, doigtDans, decoDe, amiDe, loulousLa, taillePipou, quitterJeu, lancerJeu, veiller,
  BOUTON, motLu, CIME, FLECHES, VOEUX, dans, update, commencer, continuer, charger, sauver, defiler,
} from './partie.js';

applyPalette({ bg: P.nuit, fg: P.creme, primary: P.miel, secondary: P.miel, accent: P.lueur, danger: P.rose, muted: P.canardFonce });
const view = createCanvas2D({ width: W, height: H });
const { ctx } = view;
const ui = createUI();
input.bindPointer(view.canvas, view.toLocal);
view.canvas.addEventListener('wheel', (e) => defiler(-Math.sign(e.deltaY) * 0.5), { passive: true });
const { rond, lisse, peindre, remplir, etoile, ligne } = accessoires;
const planche = params.get('planche') !== null;
const ET = D.ET;
const VOILE = 'rgba(43,30,58,0.72)', ETEINT = '#5a5570', GRIS = '#6d6784';

// Images créées à la première utilisation
const cache = new Map();
const img = (cle, creer) => { let v = cache.get(cle); if (!v) cache.set(cle, (v = creer())); return v; };

// ---------- Outils de dessin ----------
const police = (t, gras = 800) => `${gras} ${t}px ui-rounded, "Trebuchet MS", sans-serif`;
function texte(s, x, y, t, couleur = P.creme, align = 'left') {
  ctx.font = police(t);
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = couleur;
  ctx.fillText(s, x, y);
}
function cadre(x, y, w, h, r, fond, trait = P.encre, lw = 3) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fond;
  ctx.fill();
  if (trait) { ctx.lineWidth = lw; ctx.strokeStyle = trait; ctx.stroke(); }
}
const coller = (im, x, y, s = 1) => ctx.drawImage(im.c, x, y, im.w * s, im.h * s);
const imageEtoile = (c = P.miel) => img(`etoile${c}`, () => D.image(24, 24, (x) => etoile(x, 12, 13, 8, c, 0, 2), 3));
function prix(v, x, y, t, ok) {
  ctx.font = police(t);
  const s = nombre(v), l = ctx.measureText(s).width;
  coller(imageEtoile(ok ? P.creme : P.miel), x - l / 2 - t * 0.85, y - t * 0.98, (t * 1.2) / 24);
  texte(s, x + t * 0.5, y, t, ok ? P.encre : P.creme, 'center');
}
function bouton(x, y, w, h, titre, sous, v, ok) {
  const yy = y + (input.pointer.down && dans(input.pointer, x, y, w, h) ? 3 : 0);
  cadre(x, y + 4, w, h, 14, P.encre, null);
  cadre(x, yy, w, h, 14, ok ? P.miel : ETEINT);
  texte(titre, x + w / 2, yy + 17, 14, ok ? P.encre : P.creme, 'center');
  if (sous) texte(sous, x + w / 2, yy + 30, 11, ok ? P.boisFonce : '#d5cfdf', 'center');
  prix(v, x + w / 2, yy + h - 8, 17, ok);
}

// ---------- Étages ----------
function dessinerEtage(i) {
  const y = ecranY(i);
  if (y < -20 || y - ET > H + 20) return;
  const k = i === nbEtages() - 1 ? Math.max(0.02, game.pousse) : 1;
  const e = game.etages[i], info = etage(i), s = game.pieces[i].scale;
  const mer = merOuverte() && info.monde === voyage.mer;
  if (mer && k !== 1) { ctx.globalAlpha = k; ctx.drawImage(img(`piece${i}`, () => D.imagePiece(i)).c, 100, y + 16 - ET, 760, ET); ctx.globalAlpha = 1; return; } // elle sort de la brume d'eau
  ctx.drawImage(img(`piece${i}`, () => D.imagePiece(i)).c, 480 - 380 * s, y + 16 - ET * k * s, 760 * s, ET * k * s);
  if (k !== 1) return;
  for (const place in PLACES) { // décorations choisies par la joueuse
    const d = decoDe(i, place), q = PLACES[place];
    if (d >= 0) coller(img(`deco${place}${d}${place === 'mur' && !d ? (game.vitrail ?? []).join('') : ''}`, () => imageDeco(place, d, game.vitrail)), 100 + q.x, y - 174 + q.y);
  }
  const ami = amiDe(i);
  if (ami !== null) coller(img(`hab${ami}`, () => imageHabitant(ami)), 698, y - 83 + Math.sin(game.t * 2) * 1.5, 0.8);
  if (i > 0 && !mer) coller(img(`branche${info.monde}`, () => D.imageBranche(saison(info.monde))), 26, y - 188);
  // Panneau de gauche : nom de l'étage et récolte (caché sous les flèches)
  if (y < 560) panneau(i, y);
  if (game.mode !== 'jeu' || game.veillee) return;
  // Boutons de droite
  const { x, w } = BOUTON, pn = prixNiveau(i, e.niveau), pal = prochainPalier(e.niveau);
  bouton(x, y + BOUTON.niveau, w, BOUTON.hNiveau, `Niveau ${e.niveau}`, `x2 au niveau ${pal}`, pn, game.lueurs >= pn);
  const but = Math.max(e.niveau + 1, niveauPossible(i, e.niveau, game.lueurs));
  bouton(x, y + BOUTON.max, w, BOUTON.hMax, `Max : niveau ${but}`, '', prixNiveaux(i, e.niveau, but), game.lueurs >= pn);
  if (!e.aide) bouton(x, y + BOUTON.aide, w, BOUTON.hAide, info.aideNom, 'cueille tout seul', info.aide, game.lueurs >= info.aide);
}
function panneau(i, y) {
  const e = game.etages[i], info = etage(i);
  cadre(8, y - 118, 132, 66, 10, P.bois);
  texte(hauteur(i) < 0 ? `Profondeur ${-hauteur(i)}` : `Étage ${hauteur(i) + 1}`, 74, y - 101, 12, P.creme, 'center');
  const c = info.nom.length > 15 ? info.nom.lastIndexOf(' ') : -1;
  if (c > 0) { texte(info.nom.slice(0, c), 74, y - 85, 14, P.creme, 'center'); texte(info.nom.slice(c + 1), 74, y - 71, 14, P.creme, 'center'); }
  else texte(info.nom, 74, y - 80, 15, P.creme, 'center');
  if (e.aide) texte(`${nombre(recolteAide(i, e, game.force))} / s`, 74, y - 57, 12, '#ffd98a', 'center');
}
function dessinerObjets(i) {
  const y = ecranY(i);
  if (y < -20 || y - ET > H + 20 || (game.pousse < 1 && i === nbEtages() - 1)) return;
  const p = game.pieces[i], { type, objet } = etage(i), magie = regle(i);
  for (const o of p.objets) {
    const s = juice.ease.outBack(Math.min(1, o.age / 0.4)) * (1 + Math.sin(o.age * 3 + o.f) * 0.05) * autourObjet(ctx, magie, o, o.x, y + o.y, game.t);
    if (o.rare) { // rayons qui tournent : on ne peut pas le rater
      ctx.save(); ctx.translate(o.x, y + o.y); ctx.rotate(o.age); ctx.globalAlpha = 0.55;
      coller(img('rayons', () => D.image(110, 110, (c) => { c.translate(55, 55); c.fillStyle = '#fff6d0'; for (let k = 0; k < 8; k++) { c.rotate(0.785); c.beginPath(); c.moveTo(-3, 0); c.lineTo(0, -52); c.lineTo(3, 0); c.fill(); } })), -55, -55);
      ctx.restore();
    }
    const im = img(`objet${type}-${o.rare}`, () => D.imageObjet(objet, o.rare)), q = o.rare ? s * 1.2 : s;
    ctx.drawImage(im.c, o.x - 34 * q, y + o.y - 34 * q, 68 * q, 68 * q);
  }
  dessusPiece(ctx, magie, p, y, game.t, doigtDans(i));
  if (!game.etages[i].aide) return;
  ctx.save();
  ctx.translate(p.aide.x, y + p.aide.y);
  ctx.rotate(Math.sin(game.t * 5 + i) * 0.1);
  coller(img(`aide${type}`, () => D.imageAide(type)), -38, -38);
  ctx.restore();
}

// ---------- Lune ----------
// Petite au loin, immense vue de la cime. Pendant le final, elle rejoint le duo.
function dessinerLune() {
  if (game.noel) { dessinerBut(); return; }
  const n = nbEtages(), { envol, adopte, t, lunes } = game, part = n ? (n - debutMonde(lunes)) / tailleMonde(lunes) : 0;
  const k = n ? clamp(1 - Math.abs(game.cam - hCime()), 0, 1) : 1;
  if (enMer() && game.cam > -0.5 && !adopte) return; // la lune de mer ne se voit que sous l'eau
  let x = lerp(74, n ? 690 : 290, k), y = lerp(112, n ? 120 - part * 16 : 150, k), r = lerp(n ? 22 + part * 20 : 0, n ? 54 + part * 78 : 66, k);
  if (adopte > 0) {
    const ax = lerp(395, 590, envol), ay = lerp(ecranY(n) - 165, 215, envol);
    x = lerp(x, ax, adopte); y = lerp(y, ay, adopte); r = lerp(r, 36, adopte);
  }
  D.lune(ctx, x, y, r, t, part >= 0.75 ? Math.max(k, adopte) : 0, monde(lunes));
}

// À Noël, le but est le chalet du Père Noël, sur son nuage. À la fin, il rejoint la terrasse.
const placeChalet = { x: 0, y: 0, s: 0 };
function dessinerBut() {
  const n = nbEtages(), part = n / tailleMonde(0), k = n ? clamp(game.cam - (n - 1), 0, 1) : 1, q = placeChalet;
  q.x = lerp(76, n ? 668 : 660, k); q.y = lerp(122, n ? 138 : 92, k) + Math.sin(game.t * 0.8) * 3; q.s = lerp(0.2 + part * 0.16, n ? 0.36 + part * 0.5 : 0.36, k);
  coller(img('chalet', imageChalet), q.x - 160 * q.s, q.y - 140 * q.s, q.s);
}
function dessinerHote() {
  const { adopte: a, envol, t } = game, sol = ecranY(nbEtages());
  if (game.fini) { if (sol > -20 && sol < H + 160) dessinerPereNoel(ctx, 620, sol, 0.5, t, { bras: pip.f >= nbEtages() && t % 9 < 2.4 ? 1 : 0, echarpe: true }); return; }
  const q = placeChalet;
  if (!a) { if (nbEtages() >= tailleMonde(0) && game.cam > nbEtages() - 0.5) dessinerPereNoel(ctx, q.x - 70 * q.s, q.y + 88 * q.s, 0.3 * q.s, t, { bras: 1 }); return; }
  dessinerPereNoel(ctx, lerp(q.x - 70 * q.s, lerp(620, 690, envol), a), lerp(q.y + 88 * q.s, lerp(sol, 430, envol), a), lerp(0.3 * q.s, lerp(0.5, 0.66, envol), a), t, { bras: envol > 0 ? 1 : 0, joie: true, echarpe: envol < 0.5 });
}
function dessinerGarcons(y) {
  const { t } = game;
  for (const g of garcons) {
    const pile = game.loulous?.tour?.id === 'pile' && g.qui === 'harry' && Math.abs(g.x - garcons[0].x) < 14 ? 62 : 0;
    const saut = pile + (g.marche ? Math.abs(Math.sin(t * 9 + (g.qui === 'harry' ? 1 : 0))) * 5 : Math.sin((g.saut / 0.45) * Math.PI) * 20), joie = g.saut > 0 || (game.parole?.qui === g.qui) || !!game.loulous?.tour || game.calin > dureeCalin() - 2.5 || !!game.veillee, im = img(`garcon${g.qui}${joie}${game.noel}`, () => imageGarcon(g.qui, joie, game.noel));
    ctx.save(); ctx.translate(g.x, y - saut); if (g.vers < 0) ctx.scale(-1, 1); if (g.marche) ctx.rotate(Math.sin(t * 9) * 0.05); coller(im, -55, -108); ctx.restore();
  }
}
function luge(x, y, s, corde) {
  if (corde) { ctx.beginPath(); ctx.moveTo(x + 66 * s, y - 24 * s); ctx.quadraticCurveTo((x + corde[0]) / 2, Math.max(y, corde[1]) + 8, corde[0], corde[1]); ctx.lineWidth = 3; ctx.strokeStyle = P.encre; ctx.stroke(); }
  ctx.save(); ctx.translate(x, y + Math.sin(game.t * 2.4 + 1) * 4 * s); ctx.rotate(Math.sin(game.t * 1.9) * 0.04); coller(img('luge', imageLuge), -80 * s, -112 * s, s); ctx.restore();
}

// ---------- Duo ----------
const COEUR = lisse([[0, 9, 1], [-10, -1], [-9, -9], [-3, -9], [0, -4, 1], [3, -9], [9, -9], [10, -1]]);
function coeur(x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); peindre(ctx, COEUR, P.rose); ctx.restore(); }
const pipoute = (...a) => habiller(game.noel ? TENUE_NOEL : ROBES[game.maison.robe], () => dessinerPipoute(...a));
const leLoup = (...a) => habiller(game.noel ? TENUE_NOEL : CAPES[game.maison.cape], () => dessinerLoup(...a));
function dessinerSurprises() {
  if (enVol() || ici() < 0 || game.mode !== 'jeu' || game.veillee) return;
  const { porte, visiteur, t } = game, y = ecranH(pip.f);
  if (porte) {
    const k = juice.ease.outBack(clamp((t - porte.t) / 0.5, 0, 1)), im = img('porte', imagePorte);
    ctx.globalAlpha = 0.6 + Math.sin(t * 4) * 0.25; remplir(ctx, rond(porte.x, y - 48, 62 + Math.sin(t * 4) * 5), 'rgba(255,231,160,0.4)'); ctx.globalAlpha = 1;
    ctx.drawImage(im.c, porte.x - 45, y - 110 * k + 4, 90, 110 * k);
  }
  if (visiteur) {
    const k = clamp((t - visiteur.t) / 1.2, 0, 1), x = lerp(760, visiteur.x, k);
    coller(img(`hab${visiteur.qui}`, () => imageHabitant(visiteur.qui)), x - 58, y - 106 - Math.abs(Math.sin(t * (k < 1 ? 10 : 2))) * 4);
    if (k === 1 && !game.dialogue) { const b = Math.sin(t * 3) * 3; cadre(x - 18, y - 140 + b, 36, 30, 12, P.creme, P.encre, 3); texte('?', x, y - 117 + b, 22, P.canard, 'center'); }
  }
}
/** Ce que disent les loulous, et le « ? » quand ils ont quelque chose à raconter. */
function dessinerParole() {
  if ((!loulousLa() && !game.parole) || enVol() || game.dialogue || game.mode !== 'jeu' || game.veillee || game.envol > 0) return;
  const y = ecranH(pip.f), L = game.loulous, m = game.parole, de = m && garcons.find((g) => g.qui === m.qui), v = garcons[0];
  if (L && L.scene !== null && L.t > 2.5 && !L.tour && !L.part && !m && ici() >= 0) { const b = Math.sin(game.t * 3) * 3; cadre(v.x - 18, y - 138 + b, 36, 30, 12, P.creme, P.encre, 3); texte('?', v.x, y - 115 + b, 22, P.canard, 'center'); }
  if (m && (de || !game.promenade)) dessinerBulle(ctx, de ? de.x : loup.x, Math.max(116, y - (de ? (L?.tour?.id === 'pile' && de.qui === 'harry' && Math.abs(de.x - v.x) < 14 ? 160 : 104) : 24 + 84 * taillePipou())), game.t, m.texte);
}
function dessinerDoree() {
  const d = game.doree;
  if (!d || game.mode !== 'jeu') return;
  const { t } = game, x = d.x, y = ecranY(d.i) + d.y + Math.sin(t * 1.6) * 4, k = juice.ease.outBack(clamp((t - d.t) / 0.7, 0, 1)), s = k * (1 + Math.sin(t * 2.4) * 0.07);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.save(); ctx.rotate(t * 0.3); ctx.fillStyle = 'rgba(255,236,160,0.5)'; ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * 0.7854, r = i % 2 ? 46 : 64 + Math.sin(t * 2.4) * 6; ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(Math.cos(a + 1.5) * 9, Math.sin(a + 1.5) * 9); ctx.lineTo(Math.cos(a - 1.5) * 9, Math.sin(a - 1.5) * 9); }
  ctx.fill(); ctx.restore();
  ctx.rotate(Math.sin(t * 1.3) * 0.1); coller(img('doree', imageDoree), -60, -60); ctx.restore();
}
// Le loup montre l'enveloppe qu'il a rapportée.
function dessinerEnveloppe() {
  const d = game.dialogue;
  if (!game.enveloppe || !d || d.i !== d.lignes.length - 1) return;
  const s = 1.15 + Math.sin(game.t * 2) * 0.03, y = 215 + Math.sin(game.t * 1.8) * 6;
  ctx.save(); ctx.translate(480, y); ctx.rotate(Math.sin(game.t * 1.2) * 0.05); ctx.scale(s, s);
  coller(img('haloMot', () => D.image(300, 300, (c) => { c.translate(150, 150); D.halo(c, 148, 'rgba(255,226,130,0.6)'); })), -150, -140);
  coller(img('enveloppe', () => imageEnveloppe()), -100, -95); ctx.restore();
}
const imagePorte = () => D.image(90, 110, (c) => {
  peindre(c, lisse([[12, 108, 1], [12, 46], [45, 8], [78, 46], [78, 108, 1]]), P.boisFonce);
  const g = c.createRadialGradient(45, 66, 4, 45, 66, 50); g.addColorStop(0, '#fff6d0'); g.addColorStop(0.5, '#f7bb4f'); g.addColorStop(1, '#b592dc');
  peindre(c, lisse([[21, 108, 1], [21, 50], [45, 20], [69, 50], [69, 108, 1]]), g);
  etoile(c, 45, 58, 13, P.creme, 0.1, 2.4);
  for (const [x, y] of [[32, 84], [58, 88], [45, 92]]) remplir(c, rond(x, y, 2.4), '#ffffff');
}, 2.5);
function dessinerDuo() {
  const { t } = game, ep = TUNING.echellePipoute;
  if (game.envol > 0) {
    const k = game.envol;
    if (game.noel) luge(lerp(200, 250, k), lerp(ecranY(nbEtages()), 390, k) - Math.sin(k * Math.PI) * 50, lerp(1, 1.15, k), [lerp(262, 376, k), lerp(ecranY(nbEtages()) - 22, 284, k) - Math.sin(k * Math.PI) * 50]);
    pipoute(ctx, lerp(300, 460, k), lerp(ecranY(nbEtages()), 330, k) - Math.sin(k * Math.PI) * 50, ep * lerp(1, 1.3, k), t, 'balai', { loupSurBalai: true });
    return;
  }
  const y = ecranH(pip.f);
  if (enVol()) { if (game.noel) { const s = pip.x < 400 ? 1 : -1; luge(pip.x + s * 155, y + 6, 0.9, s < 0 ? [pip.x - 50, y - 20] : null); } pipoute(ctx, pip.x, y, ep, t, 'balai', { loupSurBalai: !game.promenade }); return; }
  if (loulousLa()) dessinerGarcons(y);
  if (game.veillee) { pipoute(ctx, 400, y, ep, t, 'dodo'); if (!game.promenade) leLoup(ctx, 500, y, TUNING.echelleLoup, t, 'dodo'); return; }
  const terrasse = ici() < 0;
  const calin = game.calin > dureeCalin() - 2.5;
  const pp = pip.marche ? 'marche' : calin ? 'salut' : pip.geste > 0 ? pip.pose : 'repos';
  pipoute(ctx, pip.x, y, ep, t, pp, { miroir: pip.marche && pip.vers < 0, regard: terrasse || loup.x > pip.x ? 1 : -1 });
  if (game.promenade > 0) return;
  if (game.betise && !terrasse) { dessinerBetise(ctx, game.betise, loup.x, y, TUNING.echelleLoup, t, (x, h, s, pose, o) => leLoup(ctx, x, h, s, t, pose, o)); return; }
  const pl = loup.marche ? (loup.cible ? 'aide' : 'marche') : calin || loup.saut > 0 ? 'joie' : 'assis';
  leLoup(ctx, loup.x, y - Math.sin((loup.saut / 0.45) * Math.PI) * 26, TUNING.echelleLoup * taillePipou(), t, pl, { miroir: loup.marche && loup.vers < 0, regard: terrasse || pip.x > loup.x ? 1 : -1 });
  if (!terrasse && game.calinPret <= 0 && game.mode === 'jeu') coeur(loup.x + 2, y - 108 + Math.sin(t * 3) * 3, 1 + Math.sin(t * 6) * 0.06);
}

// ---------- Cime ----------
function dessinerCime() {
  const n = nbEtages();
  if (!n) return;
  const y = ecranH(enMer() ? hHaut() : hCime() - 1 + game.pousse);
  if (y - 300 > H || y < -60) return;
  coller(img('cime', () => D.imageCime(saison(enMer() ? game.lunes - 1 : game.lunes))), 0, y - D.CIME_BAS);
  const total = Math.min(14, game.lunes);
  for (let k = 0; k < total; k++) { // lunes déjà décrochées, en lanternes : les dernières arrivées d'abord
    const i = game.lunes - total + k, rangee = k < 7 ? 0 : 1, j = k % 7;
    const x = 480 + (j % 2 ? 1 : -1) * ((j + 1) >> 1) * 62 + rangee * 31, b = Math.sin(game.t * 1.6 + i) * 3, h = y - 180 + rangee * 46 + Math.abs(x - 480) * 0.12;
    ctx.beginPath(); ctx.moveTo(x, h - 42); ctx.lineTo(x + b, h - 16);
    ctx.lineWidth = 2.5; ctx.strokeStyle = P.encre; ctx.stroke();
    D.lune(ctx, x + b, h, 16, game.t + i, 1, monde(i));
  }
}
function boutonCime() {
  const n = nbEtages();
  if (!n || game.pousse < 1 || game.mode !== 'jeu' || game.fini) return;
  const y = ecranH(hCime()) + CIME.y, mer = enMer(), v = prixCime(), ok = game.lueurs >= v, { w, h } = CIME;
  if (y > H || y < -100) return;
  const s = ok ? 1 + Math.sin(game.t * 4) * 0.02 : 1, k = clamp(game.lueurs / v, 0, 1);
  ctx.save();
  ctx.translate(CIME.x + w / 2, y + h / 2);
  ctx.scale(s, s);
  ctx.translate(-w / 2, -h / 2);
  cadre(0, 5, w, h, 20, P.encre, null);
  cadre(0, 0, w, h, 20, ok ? P.miel : ETEINT, P.encre, 4);
  texte(auPiedDeLaLune() ? game.noel ? 'Rejoindre le Père Noël' : (game.lunes ? mer ? `Rejoindre ${monde(game.lunes).nom}` : `Décrocher ${monde(game.lunes).nom}` : 'Décrocher la lune') : game.noel ? 'Faire pousser le sapin' : mer ? 'Plonger plus profond' : "Faire pousser l'arbre", w / 2, 26, 18, ok ? P.encre : P.creme, 'center');
  prix(v, w / 2, 51, 21, ok);
  cadre(18, 60, w - 36, 13, 6, 'rgba(43,30,58,0.45)', null);
  if (k > 0.04) cadre(18, 60, (w - 36) * k, 13, 6, P.lueur, null);
  ctx.restore();
}

// ---------- HUD ----------
function dessinerHud() {
  const n = nbEtages(), { t } = game;
  if (!n) return;
  // Compteur de lueurs
  cadre(8, 8, 204, 54, 16, VOILE, null);
  ctx.save();
  ctx.translate(46, 30);
  ctx.scale(game.compteur, game.compteur);
  coller(imageEtoile(), -32, -16, 1.35);
  texte(nombre(game.lueurs), 6, 8, 26, P.miel);
  ctx.restore();
  const ps = parSeconde(game.etages, game.force);
  if (ps > 0) texte(`+${nombre(ps * multiplicateur())} / s`, 52, 55, 12);
  if (game.calin > 0) { coeur(192, 26, 0.8); texte('x2', 192, 52, 13, P.rose, 'center'); }
  // Chemin vers la lune
  const pret = game.lueurs >= prixCime() && focus() !== hCime() && game.pousse >= 1, vu = ici(), versCime = Math.sign(hCime() - focus());
  cadre(330, 10, 300, 34, 17, VOILE, null);
  const m = vu < 0 ? game.lunes : Math.min(mondeDe(vu), game.lunes), debut = debutMonde(m), T = tailleMonde(m), pas = 206 / (T - 1), petit = T > 12 ? 0.72 : 1;
  for (let j = 0; j < T; j++) {
    const i = debut + j, x = 354 + j * pas, la = i === (vu >= 0 ? vu : focus() === hCime() ? n : -1), coul = i < n ? P.miel : GRIS;
    if (j) { ctx.fillStyle = coul; ctx.fillRect(x - pas / 2 - pas * 0.2, 25.5, pas * 0.4, 3); }
    ctx.beginPath(); ctx.arc(x, 27, (la ? 8 : 5.5) * petit, 0, 7); ctx.fillStyle = coul; ctx.fill();
    if (la) { ctx.beginPath(); ctx.arc(x, 27, 4 * petit, 0, 7); ctx.fillStyle = P.encre; ctx.fill(); }
  }
  if (game.noel) coller(img('chalet', imageChalet), 582, 9, 0.125); else D.lune(ctx, 602, 27, 12, t, 0, monde(m));
  // Poussières d'étoile, lunes réunies, carnet
  if (game.poussieres || lunesEnTout() || game.exauces) {
    cadre(220, 10, 100, 34, 17, VOILE, null);
    coller(imagePoussiere(), 226, 14, 1.1);
    texte(nombre(game.poussieres), 256, 34, 18, P.lueur);
  }
  cadre(640, 10, 104, 34, 17, VOILE, null);
  if (game.noel) { coller(img('sapinHud', () => D.image(40, 40, (c) => { c.translate(20, 20); iconeNoel(c); })), 642, 7); texte(`${n} / ${T}`, 680, 34, 17, P.creme); } else D.lune(ctx, 660, 27, 10, t, 0);
  if (!game.noel) texte(game.lunes < NB_SOEURS ? `${game.lunes} / ${NB_SOEURS}` : String(game.lunes), 678, 34, 17, P.creme);
  const tirage = tiragePret(); // l'oracle : la carte danse quand un tirage attend
  cadre(752, 10, 100, 34, 17, tirage ? P.miel : VOILE, tirage ? P.encre : null);
  ctx.save();
  ctx.translate(772, 27); ctx.rotate(tirage ? Math.sin(t * 6) * 0.22 : -0.12);
  const e = tirage ? 0.16 + Math.sin(t * 4) * 0.012 : 0.1;
  coller(img('dos', imageDos), -100 * e, -160 * e, e);
  ctx.restore();
  texte(tirage ? 'Tirer' : game.noel ? `${nbCartesNoel()} / ${CARTES_NOEL.length}` : `${nbCartes()} / ${CARTES.length}`, 820, 33, 16, tirage ? P.encre : P.creme, 'center');
  cadre(862, 10, 40, 40, 14, VOILE, null);
  coller(img('livre', () => D.image(30, 30, (c) => { peindre(c, lisse([[4, 4, 1], [24, 4, 1], [26, 7], [26, 26, 1], [4, 26, 1]]), P.canardPale); c.fillStyle = P.creme; c.fillRect(8, 21, 17, 3); etoile(c, 15, 12, 5, P.miel, 0, 0); })), 867, 15);
  if (cielAchetable()) { const p = 1 + Math.sin(t * 5) * 0.12; remplir(ctx, rond(900, 14, 7 * p), P.encre); remplir(ctx, rond(900, 14, 5 * p), P.rose); }
  if (!game.dialogue) dessinerVoeux();
  const b = pret ? Math.sin(t * 5) * 3 : 0;
  if (pret && Math.abs(focus() - hCime()) > 1) { // sinon le bouton de la cime est déjà à l'écran
    cadre(360, 52 + b, 240, 28, 14, P.miel, P.encre, 2.5);
    texte(auPiedDeLaLune() ? game.noel ? 'Le Père Noël est juste là-haut !' : enMer() ? 'Nacre vous attend, tout au fond !' : 'Une lune vous attend, là-haut !' : game.noel ? 'Le sapin peut grandir, là-haut !' : enMer() ? 'On peut plonger, sous les racines !' : "L'arbre peut grandir, là-haut !", 480, 71 + b, 14, P.encre, 'center');
  }
  // Son
  cadre(912, 10, 40, 40, 14, VOILE, null);
  texte('♪', 932, 39, 25, isMuted() ? GRIS : P.creme, 'center');
  if (isMuted()) { ctx.beginPath(); ctx.moveTo(921, 40); ctx.lineTo(944, 20); ctx.lineWidth = 3; ctx.strokeStyle = P.rose; ctx.stroke(); }
  // Flèches d'étage, petits jeux, veillée
  if (game.dialogue) return;
  for (const b of RONDS) {
    if (!rondVisible(b)) continue;
    const bx = rondX(b);
    if (b.type === 'doux') { dessinerBoutonCalin(ctx, { x: bx, y: b.y, r: 25 }, t); continue; }
    if (b.type === 'noel' && !game.faits.n_entree) { ctx.globalAlpha = 0.35 + Math.sin(t * 3) * 0.2; remplir(ctx, rond(bx, b.y, 34), '#ffe9a8'); ctx.globalAlpha = 1; } // tant qu'elle n'y est jamais allée
    remplir(ctx, rond(bx, b.y + 3, 24), P.encre); peindre(ctx, rond(bx, b.y, 24), b.type === 'jeux' ? P.miel : b.type === 'mer' ? (focus() < 0 ? '#6fa86a' : '#2c7ca4') : b.type === 'noel' ? (game.noel ? '#ffe9a8' : '#c8323c') : '#4a4a8c');
    coller(img(`rond${b.type}${b.type === 'noel' ? game.noel : b.type === 'mer' ? focus() < 0 : ''}`, () => D.image(40, 40, (c) => { c.translate(20, 20); (b.type === 'mer' ? focus() < 0 ? iconeRetour : iconeMer : b.type !== 'noel' ? ICONES_RONDS[b.type] : game.noel ? iconeRetour : iconeNoel)(c); })), bx - 20, b.y - 20);
  }
  for (const f of FLECHES) {
    const haut = f.d > 0, vise = f.d === versCime, y = f.y - (vise ? b * f.d : 0), s = haut ? 1 : -1;
    ctx.globalAlpha = (haut ? game.camCible < hHaut() : game.camCible > hBas()) ? 1 : 0.35;
    remplir(ctx, rond(f.x, y + 3, 25), P.encre);
    peindre(ctx, rond(f.x, y, 25), vise && pret ? P.mielFonce : P.canard);
    remplir(ctx, lisse([[f.x, y - 11 * s, 1], [f.x - 12, y + 7 * s, 1], [f.x + 12, y + 7 * s, 1]]), P.creme);
    ctx.globalAlpha = 1;
  }
}
const ICONES_RONDS = {
  jeux: (c) => { peindre(c, lisse([[-13, -2], [-8, -9], [8, -9], [13, -2], [14, 9], [8, 10], [4, 4], [-4, 4], [-8, 10], [-14, 9]]), P.creme, P.encre, 2.4); remplir(c, rond(7, -2, 2.6), P.rose); ligne(c, [[-10, -2], [-4, -2]], P.canard, 2.6); ligne(c, [[-7, -5], [-7, 1]], P.canard, 2.6); },
  veillee: (c) => { peindre(c, lisse([[5, -13, 1], [-8, -8], [-10, 4], [-2, 12], [10, 9, 1], [1, 4], [-1, -5]]), P.creme, P.encre, 2.4); etoile(c, 9, -3, 4.5, P.miel, 0.2, 1.6); },
};
const imagePoussiere = () => img('poussiereHud', () => D.image(24, 24, (c) => peindre(c, lisse([[12, 1, 1], [15, 9], [23, 12, 1], [15, 15], [12, 23, 1], [9, 15], [1, 12, 1], [9, 9]]), P.lueur, P.encre, 2), 3));
// Les trois vœux, toujours sous les yeux
const ICONES = { serie: (c) => { for (const x of [-9, 0, 9]) peindre(c, rond(x, 0, 4.5), P.miel, P.encre, 2); }, filante: (c) => { ligne(c, [[-14, 9], [2, -1]], P.lueur, 4); etoile(c, 5, -3, 9, P.miel, 0.2, 2); }, niveau: (c) => peindre(c, lisse([[0, -12, 1], [11, 0, 1], [5, 0, 1], [5, 11, 1], [-5, 11, 1], [-5, 0, 1], [-11, 0, 1]]), P.miel, P.encre, 2.4), calin: (c) => peindre(c, COEUR, P.rose) };
function dessinerVoeux() {
  const { x, y, w, h } = VOEUX;
  cadre(x, y, w, h, 14, 'rgba(43,30,58,0.84)', null);
  game.voeux.forEach((v, k) => {
    const yy = y + 4 + k * 34;
    coller(img(`tete${v.qui}`, () => imageTete(v.qui)), x + 3, yy, 0.53);
    if (v.genre === 'objet') { const e = etage(v.etage); coller(img(`objet${e.type}-0`, () => D.imageObjet(e.objet)), x + 37, yy + 1, 0.46); }
    else coller(img(`icone${v.genre}`, () => D.image(40, 40, (c) => { c.translate(20, 20); ICONES[v.genre](c); })), x + 40, yy + 4, 0.65);
    if (v.fini) { texte('Merci !', x + 72, yy + 22, 14, P.miel); return; }
    texte(`${Math.floor(v.fait)}/${v.but}`, x + 72, yy + 17, 14, P.creme);
    cadre(x + 72, yy + 22, 50, 6, 3, 'rgba(255,243,220,0.22)', null);
    if (v.fait > 0) cadre(x + 72, yy + 22, Math.max(6, (50 * v.fait) / v.but), 6, 3, P.lueur, null);
  });
  const m = game.merci;
  if (!m) return;
  const a = clamp(Math.min((3 - m.t) / 0.25, m.t / 0.3), 0, 1);
  ctx.globalAlpha = a;
  cadre(150, 372, 300, 62, 18, P.creme, P.encre, 3.5);
  coller(img(`tete${m.qui}`, () => imageTete(m.qui)), 156, 374, 0.9);
  texte(m.texte, 216, 398, m.texte.length > 26 ? 12.5 : 15, P.encre);
  coller(imagePoussiere(), 214, 405, 0.85);
  texte(`+${m.prix}`, 238, 422, 16, P.canard);
  ctx.globalAlpha = 1;
}
function dessinerFilante() {
  const f = game.filante;
  if (!f) return;
  const s = Math.sign(f.vx);
  for (let k = 9; k > 0; k--) { ctx.globalAlpha = 0.5 * (1 - k / 10); remplir(ctx, rond(f.x - s * k * 13, f.y0 + Math.sin((f.t - k * 0.07) * 1.4) * 30, 14 - k), k % 2 ? P.miel : P.creme); }
  ctx.globalAlpha = 1;
  ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.t * 3 * s);
  coller(img('filante', () => D.imageObjet('etoile', 2)), -48, -48, 1.42);
  ctx.restore();
}
function dessinerBandeau() {
  const b = game.bandeau;
  if (!b) return;
  const k = clamp(Math.min((b.max - b.t) / 0.35, b.t / 0.35), 0, 1), y = 446 + (1 - k) * 20;
  ctx.globalAlpha = k;
  ctx.font = police(22);
  const lb = ctx.measureText(b.bas).width, t = lb > 520 ? (22 * 520) / lb : 22, l = Math.max(380, Math.min(520, lb) + 50);
  cadre(480 - l / 2, y, l, 66, 20, P.creme, P.encre, 4);
  texte(b.haut, 480, y + 27, 17, P.canard, 'center');
  texte(b.bas, 480, y + 52, t, P.encre, 'center');
  ctx.globalAlpha = 1;
}

// ---------- Dialogue ----------
let decoupe = { s: '', lignes: [] };
function couper(s, largeur) {
  if (decoupe.s === s) return decoupe.lignes;
  ctx.font = police(21, 700);
  const lignes = [''];
  for (const mot of s.split(' ')) {
    const essai = lignes.at(-1) ? `${lignes.at(-1)} ${mot}` : mot;
    if (ctx.measureText(essai).width > largeur) lignes.push(mot); else lignes[lignes.length - 1] = essai;
  }
  decoupe = { s, lignes };
  return lignes;
}
function dessinerDialogue() {
  const d = game.dialogue;
  if (!d) return;
  const [qui, s] = d.lignes[d.i], { t } = game;
  const hab = qui.startsWith('hab') ? +qui.slice(3) : -1;
  const gauche = qui === 'pipoute', x = 150, w = 660, y = 408, parle = d.lettres < s.length;
  ctx.fillStyle = 'rgba(31,43,69,0.3)';
  ctx.fillRect(0, 0, W, H);
  cadre(x, y + 5, w, 120, 24, P.encre, null);
  cadre(x, y, w, 120, 24, P.creme, P.encre, 4);
  const saut = parle ? Math.abs(Math.sin(t * 9)) * 4 : 0;
  if (gauche) pipoute(ctx, 118, 600 - saut, 0.95, t, 'repos', { regard: 1 });
  else if (qui === 'loup') leLoup(ctx, 838, 548 - saut, 1.25, t, 'assis', { regard: -1 });
  else if (qui === 'viggo' || qui === 'harry') dessinerGarcon(ctx, 838, 606 - saut, 1.2, qui, { noel: game.noel, joie: !parle, baguetteA: 1 });
  else if (qui === 'perenoel') dessinerPereNoel(ctx, 842, 640 - saut, 1.16, t, { echarpe: game.adopte > 0 || game.fini });
  else if (hab >= 0) coller(img(`hab${hab}`, () => imageHabitant(hab)), 722, 274 - saut, 2.3);
  else D.lune(ctx, 838, 440 - saut, 78, t, 1, monde(qui === 'blanche' ? 0 : game.lunes));
  const tx = gauche ? 232 : 180;
  texte(qui === 'lune' && game.lunes ? monde(game.lunes).nom : hab >= 0 ? HABITANTS[hab] : (game.noel && NOMS_NOEL[qui]) || NOMS[qui], tx, y + 30, 17, P.canard);
  const lignes = couper(s, 545);
  let reste = d.lettres | 0;
  ctx.font = police(21, 700);
  ctx.fillStyle = P.encre;
  lignes.forEach((l, i) => { if (reste > 0) ctx.fillText(l.slice(0, reste), tx, y + 58 + i * 25); reste -= l.length + 1; });
  if (choixVisible(d)) {
    d.choix.forEach(([nom], k) => { const b = CHOIX_BOUTONS[k]; cadre(b.x, b.y + 4, b.w, b.h, 18, P.encre, null); cadre(b.x, b.y, b.w, b.h, 18, k ? P.lueur : P.miel, P.encre, 3.5); texte(nom, b.x + b.w / 2, b.y + 36, 20, P.encre, 'center'); });
  } else if (!parle) { const b = y + Math.sin(t * 6) * 3, fx = gauche ? 782 : 728; remplir(ctx, lisse([[fx - 9, b + 98, 1], [fx + 9, b + 98, 1], [fx, b + 108, 1]]), P.canard); }
}

// ---------- Rendu ----------
function dessinerPlanche() {
  ctx.fillStyle = '#416a7e';
  ctx.fillRect(0, 0, W, H);
  ['repos', 'salut', 'magie', 'panier', 'potion', 'marche', 'balai', 'dodo'].forEach((p, i) => dessinerPipoute(ctx, 70 + i * 118, 210, 0.54, game.t + i * 0.4, p, { loupSurBalai: true }));
  ['assis', 'joie', 'marche', 'aide', 'dodo'].forEach((p, i) => dessinerLoup(ctx, 100 + i * 190, 490, 1.12, game.t + i * 0.5, p));
}
function graine() {
  const s = 1 + Math.sin(game.t * 5) * 0.1;
  const im = img('graine', () => D.image(60, 60, (c) => {
    const r = c.createRadialGradient(30, 30, 2, 30, 30, 30);
    r.addColorStop(0, 'rgba(255,231,160,1)'); r.addColorStop(1, 'rgba(255,231,160,0)');
    c.fillStyle = r; c.fillRect(0, 0, 60, 60);
    peindre(c, rond(30, 32, 8, 10), P.mielFonce);
  }));
  coller(im, 480 - 30 * s, ecranY(0) - 18 - 30 * s, s);
}
// Position dans le voyage : numéro du monde + part déjà montée.
function altitude() {
  if (!merOuverte()) { const m = Math.min(mondeDe(Math.floor(game.cam)), game.lunes); return m + Math.min(0.999, (game.cam - debutMonde(m)) / tailleMonde(m)); }
  const c = Math.max(0, game.cam), deb = debutMonde(voyage.mer);
  if (c < deb || enMer()) { const m = Math.min(mondeDe(Math.floor(c)), voyage.mer - 1); return m + Math.min(0.999, (c - debutMonde(m)) / tailleMonde(m)); }
  const T = tailleMonde(voyage.mer), m = Math.min(mondeDe(Math.floor(c) + T), game.lunes); // au-dessus, on saute le numéro du monde sous l'eau
  return m + Math.min(0.999, (c + T - debutMonde(m)) / tailleMonde(m));
}
// Le lac sous les racines, puis le grand large.
const NAPPE = 98; // la surface, sous le sol de l'arbre
const bete = (n) => img(`bete${n}`, () => imageBeteMer(n));
function dessinerLac() {
  const h = ecranH(0);
  dessinerEau(ctx, W, H, h + NAPPE, clamp(-game.cam / (tailleMonde(voyage.mer) + 1), 0, 1), Math.max(0, SOL_ECRAN - h), game.t, bete);
  if (!enMer()) { const y = ecranH(hBas()) + 2; if (y < H) coller(img('fond', imageFond), 0, y - 22); }
}
const sousEau = () => merOuverte() && pip.f < -0.35;
function bulle(x, y, s) { const im = img('bulle', imageBulle), b = 1 + Math.sin(game.t * 2 + x * 0.01) * 0.02; ctx.drawImage(im.c, x - 75 * s * b, y - 90 * s / b, 150 * s * b, 180 * s / b); }
function dessinerBulles() {
  if (!sousEau()) return;
  if (game.envol > 0) { const k = game.envol; bulle(lerp(300, 460, k), lerp(ecranH(hCime()), 330, k) - Math.sin(k * Math.PI) * 50 - 82 * lerp(1, 1.3, k), lerp(1.12, 1.45, k)); return; }
  const y = ecranH(pip.f);
  if (enVol()) { bulle(pip.x, y - 78, 1.12); return; }
  bulle(game.veillee ? 400 : pip.x, y - 68, 0.92); if (!game.promenade) bulle(game.veillee ? 500 : loup.x, y - 44 - Math.sin((loup.saut / 0.45) * Math.PI) * 26, 0.66);
}
function render() {
  const g = game.grosCalin;
  if (!g || g.t < 0.8 || g.fin) dessinerJeuEntier(); else { view.begin(P.nuit); ui.syncFlash(); }
  if (g) dessinerGrosCalin(ctx, g, game.t, pipoute, leLoup);
}
function dessinerJeuEntier() {
  view.begin(P.nuit);
  if (game.epreuve) { dessinerJeu(ctx, game.epreuve, game.t); fx2d.draw(ctx); dessinerBravo(ctx, game.epreuve); ui.syncFlash(); return; }
  if (planche) { dessinerPlanche(); return; }
  const n = nbEtages(), sol = ecranY(0), o = juice.offset;
  D.ciel(ctx, W, H, altitude(), game.cam, game.t);
  if (game.noel) { dessinerAurore(ctx, game.t, clamp((game.cam / tailleMonde(0) - 0.3) * 2, 0, 1)); dessinerNeige(ctx, game.t, game.cam); }
  if ((!game.adopte || game.noel) && !enMer()) dessinerLune();
  if (maisonnetteVisible()) dessinerMaisonnette();
  ctx.save();
  ctx.translate(o.x, o.y);
  if (sol - D.SOL_HAUT < H) coller(img('sol', D.imageSol), 0, sol - D.SOL_HAUT);
  if (merOuverte()) { dessinerLac(); if (enMer() && !game.adopte) dessinerLune(); }
  dessinerCime();
  const bas = Math.max(hBas(), Math.floor(game.cam) - 2), haut = Math.min(hHaut(), Math.floor(game.cam) + 5);
  for (let h = bas; h <= haut; h++) { const i = etageA(h); if (i >= 0) dessinerEtage(i); }
  if (enMer() && n && ecranH(hCime()) < H + 90) coller(img('tortue', imageTortue), 138 + Math.sin(game.t * 0.7) * 3, ecranH(hCime()) - 14 + Math.sin(game.t * 1.3) * 3);
  if (n && sol - 30 < H) coller(img('racines', D.imageRacines), 0, sol - 16);
  if (!n && game.dialogue && game.dialogue.i === game.dialogue.lignes.length - 1) graine();
  if (!game.dialogue && !game.veillee) boutonCime();
  for (let h = bas; h <= haut; h++) { const i = etageA(h); if (i >= 0) dessinerObjets(i); }
  dessinerSurprises();
  dessinerDoree();
  if (game.noel) dessinerHote();
  for (const q of game.pets) dessinerPet(ctx, q.x, SOL_ECRAN + (place(game.cam) - q.f) * ET, q.t, q.k);
  if (!game.portail) { dessinerDuo(); dessinerBulles(); }
  if (game.plainte > 0 && !game.dialogue && game.mode === 'jeu') { const vole = enVol(); dessinerPlainte(ctx, vole ? pip.x - 18 : loup.x, Math.max(116, ecranH(pip.f) - (vole ? 152 : 112)), game.t); }
  if (game.betise && !game.dialogue) { const { id, t } = game.betise, d = BETISES[id]; if (t > d.dit[0]) dessinerBulle(ctx, loup.x, Math.max(116, ecranH(pip.f) - 116), game.t, d.dit[1]); }
  dessinerParole();
  if (game.adopte && !game.noel) dessinerLune();
  dessinerFilante();
  fx2d.draw(ctx);
  ctx.restore();
  if (game.veillee) dessinerVeillee(); else if (game.mode === 'jeu') dessinerHud();
  dessinerPassage();
  dessinerBandeau();
  dessinerDialogue();
  dessinerEnveloppe();
  ui.syncFlash();
}

// Le portail s'ouvre au milieu de l'écran, tout le monde y file, et on ressort de l'autre côté.
function dessinerPassage() {
  const p = game.portail;
  if (!p) return;
  const { t } = p, [milieu, fin] = TUNING.portail, { outBack, inOutCubic } = juice.ease;
  const r = t < milieu ? (t < 1.7 ? 150 * outBack(clamp(t / 0.8, 0, 1)) : lerp(150, 780, ((t - 1.7) / (milieu - 1.7)) ** 3)) : 780 * (1 - inOutCubic(clamp((t - milieu) / (fin - milieu - 0.15), 0, 1)));
  dessinerPortail(ctx, 480, 250, Math.max(0, r), t, p.fait ? !game.noel : game.noel, img('couronne', imageCouronne));
  const k = t < milieu ? inOutCubic(clamp((t - 0.5) / 1.2, 0, 1)) : 1 - inOutCubic(clamp((t - milieu - 0.3) / 0.9, 0, 1)); // 0 : à l'étage, 1 : au cœur du portail
  if (k > 0.97) return;
  const s = 1 - k, x = lerp(pip.x, 480, k), y = lerp(ecranH(pip.f), 270, k) - Math.sin(k * Math.PI) * 60;
  luge(lerp(pip.x + 170, 480, k), lerp(ecranH(pip.f), 290, k) - Math.sin(k * Math.PI) * 30, s, null);
  ctx.save(); ctx.translate(x, y); ctx.rotate(k * 1.4); pipoute(ctx, 0, 0, TUNING.echellePipoute * s, game.t, 'balai', { loupSurBalai: true }); ctx.restore();
}

/** Une petite maison sur son nuage, très loin. Sa fenêtre bat doucement quand une nouvelle scène attend. */
const imageMaisonnette = () => D.image(90, 84, (c) => {
  for (const [x, y, r] of [[22, 68, 13], [42, 70, 15], [64, 69, 13]]) remplir(c, rond(x, y, r, r * 0.7), '#8f94c8');
  peindre(c, lisse([[26, 38, 1], [64, 38, 1], [64, 66, 1], [26, 66, 1]]), '#b87c5c', P.encre, 3); peindre(c, lisse([[60, 16, 1], [68, 16, 1], [68, 34, 1], [60, 34, 1]]), '#7c4a38', P.encre, 2.5);
  peindre(c, lisse([[18, 40, 1], [45, 14, 1], [72, 40, 1]]), '#a8404c', P.encre, 3); peindre(c, lisse([[36, 44, 1], [54, 44, 1], [54, 58, 1], [36, 58, 1]]), '#ffd76a', P.encre, 2.5); ligne(c, [[45, 44], [45, 58]], P.encre, 1.8); ligne(c, [[36, 51], [54, 51]], P.encre, 1.8);
}, 3);
function dessinerMaisonnette() {
  const { x, y } = MAISONNETTE, t = game.t, yy = y + Math.sin(t * 0.6) * 3, neuf = scenePasVue(), a = neuf ? 0.55 + Math.sin(t * 2.2) * 0.3 : 0.25, g = ctx.createRadialGradient(x, yy + 8, 2, x, yy + 8, 44);
  g.addColorStop(0, `rgba(255,220,120,${a})`); g.addColorStop(1, 'rgba(255,220,120,0)'); ctx.fillStyle = g; ctx.fillRect(x - 44, yy - 36, 88, 88);
  coller(img('maisonnette', imageMaisonnette), x - 45, yy - 42);
  for (let i = 0; i < 3; i++) { const k = (t * 0.16 + i / 3) % 1; ctx.globalAlpha = Math.sin(k * Math.PI) * 0.45; remplir(ctx, rond(x + 19 + Math.sin(k * 5 + i) * 4, yy - 28 - k * 24, 3 + k * 4), P.creme); } ctx.globalAlpha = 1;
}
function dessinerVeillee() {
  const v = game.veillee, a = clamp(v.t / 2, 0, 1), u = (v.t % 12) / 12;
  ctx.globalAlpha = a; ctx.fillStyle = 'rgba(16,14,44,0.5)'; ctx.fillRect(0, 0, W, H);
  D.lune(ctx, 480, 120, 44 + Math.sin(v.t * 0.7) * 9, v.t, 1, monde(Math.max(0, game.lunes - 1)));
  ctx.globalAlpha = a * Math.sin(u * Math.PI) ** 0.5; texte(motVeillee(v), 480, 226, 24, P.creme, 'center');
  ctx.globalAlpha = a * 0.8; coller(imageEtoile(), 20, 18, 1.1); texte(nombre(game.lueurs), 54, 40, 20, P.miel);
  dessinerBoutonCalin(ctx, COEUR_VEILLEE, v.t);
  cadre(REVEIL.x, REVEIL.y, REVEIL.w, REVEIL.h, 18, VOILE, null); texte('Se réveiller', REVEIL.x + 83, REVEIL.y + 32, 18, P.creme, 'center');
  ctx.globalAlpha = 1;
}

// ---------- Lancement ----------
liens.cacherEcran = () => ui.hide();
liens.nouvelleSaison = () => cache.delete('cime');
liens.carnet = carnet.ouvrir;
liens.montrerMot = carnet.montrerMot;
liens.miseAJour = () => carnet.miseAJour(motLu);
liens.editerCiel = carnet.editerCiel;
liens.inviter = () => carnet.inviter(imageInvitation().c, repondreInvitation);
liens.changerMonde = () => { for (const cle of cache.keys()) if (/^(piece|cime|branche|sol|racines)/.test(cle)) { cache.get(cle).c.width = 0; cache.delete(cle); } };
liens.montrerCarte = (id) => carnet.montrerCarte(id, 'Quête accomplie !');
liens.carteFin = () => {
  if (game.noel) {
    const min = Math.max(1, Math.round(game.duree / 60));
    ui.show({ title: 'Joyeux Noël !', text: `Vingt-quatre étages, tous ensemble, en ${min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`}.\nLe Père Noël s'installe sur la terrasse.\nLe bouton à gauche vous ramène à l'arbre de lune quand vous voulez.`, button: 'Ouvrir son cadeau', onClick: continuer });
    return;
  }
  const h = Math.floor(game.duree / 3600), min = Math.max(1, Math.round((game.duree % 3600) / 60)), M = monde(game.lunes), k = game.lunes + 1;
  const duree = `${h ? `${h} h ` : ''}${min} min`;
  ui.show({
    title: !game.lunes ? 'Vous avez décroché la lune' : k === NB_SOEURS ? 'Les 15 sœurs sont réunies' : `${M.nom} est à la maison`,
    text: `${k < NB_SOEURS ? `${k} lune${k > 1 ? 's' : ''} sur ${NB_SOEURS}` : k === NB_SOEURS ? 'Toute la famille est là' : `${k} lunes`}, ensemble, en ${duree}.\nElle double toutes les récoltes et veille sur ses étages.\n${k === voyage.mer ? 'Mais écoutez… la prochaine voix vient d\'en bas, du lac sous les racines.' : 'L\'arbre continue de grandir : plus haut, une autre lune attend.'}`,
    button: k === voyage.mer ? 'Descendre voir' : M.mer ? 'Remonter à la maison' : 'Continuer plus haut',
    onClick: continuer,
  });
};
addEventListener('pagehide', sauver);
document.addEventListener('visibilitychange', () => { if (document.hidden) sauver(); });
charger();
// Peint les pièces d'avance, une par une, pour que l'arbre pousse sans à-coup.
if (!params.test) {
  // Les pièces loin de l'écran sont oubliées, pour ne pas remplir la mémoire.
  const n = nbEtages, suivante = () => {
    const la = focus(), utile = (i) => i >= 0 && Math.abs(hauteur(i) - la) < 5;
    for (const cle of cache.keys()) if (cle.startsWith('piece') && !utile(+cle.slice(5))) { const im = cache.get(cle); im.c.width = 0; cache.delete(cle); }
    for (const d of [0, 1, -1, 2, -2, 3]) {
      const h = la + d, i = h === hCime() ? n() : etageA(h), e = i >= 0 ? etage(i) : null;
      if (!e) continue;
      if (!cache.has(`piece${i}`)) { img(`piece${i}`, () => D.imagePiece(i)); break; }
      if (!cache.has(`objet${e.type}-0`)) { img(`objet${e.type}-0`, () => D.imageObjet(e.objet)); break; }
      if (!cache.has(`aide${e.type}`)) { img(`aide${e.type}`, () => D.imageAide(e.type)); break; }
    }
    setTimeout(suivante, 80);
  };
  setTimeout(suivante, 400);
}

const loop = startGame({
  update: planche ? (dt) => { game.t += dt; } : update,
  render,
  state: () => ({
    mode: game.mode, lueurs: Math.floor(game.lueurs), parSeconde: +parSeconde(game.etages, game.force).toFixed(1),
    etages: game.etages.map((e) => `${e.niveau}${e.aide ? 'A' : ''}`), lunes: game.lunes, focus: focus(), cam: +game.cam.toFixed(2), pousse: game.pousse,
    objets: game.pieces.map((p) => p.objets.length), dialogue: game.dialogue ? game.dialogue.i : null, calin: +game.calin.toFixed(1),
    cibles: game.pieces[ici()]?.objets.map((q) => [Math.round(q.x), Math.round(ecranH(focus()) + q.y)]) ?? [],
    loup: [Math.round(loup.x), Math.round(ecranH(pip.f))], ici: ici(), cime: hCime(), enMer: enMer(), mer: voyage.mer, pipoute: +pip.f.toFixed(2), prixCime: nbEtages() ? prixCime() : 0,
    force: game.force, poussieres: game.poussieres, voeux: game.voeux.map((v) => `${v.genre}${v.etage ?? ''} ${v.fait.toFixed(1)}/${v.but}`), filante: game.filante && [Math.round(game.filante.x), Math.round(game.filante.y)],
    rares: game.pieces.reduce((q, p) => q + p.objets.filter((o) => o.rare).length, 0), exauces: game.exauces ?? 0, oracle: game.oracle, cartes: nbCartes(), menu: game.menu,
    tirages: game.tirages, faits: game.faits, choix: game.choix, souvenirs: game.souvenirs, mots: game.mots, doree: game.doree && [game.doree.x, Math.round(ecranY(game.doree.i) + game.doree.y)], enveloppe: game.enveloppe, promenade: game.promenade, maison: game.maison, bandeau: game.bandeau?.haut ?? null, repliques: game.dialogue?.lignes.length ?? 0,
    porte: game.porte && [game.porte.x, Math.round(ecranH(pip.f)) - 45], visiteur: game.visiteur && [game.visiteur.x, Math.round(ecranH(pip.f)) - 50], choixPret: choixVisible(game.dialogue),
    loulous: game.loulous && [game.loulous.scene, game.loulous.tour?.id ?? null, Math.round(game.loulous.reste)], parole: game.parole?.texte ?? null,
    betise: game.betise?.id ?? null, livre: [game.livre.pages.length, game.livre.brouillon.length, game.livres.length], pets: game.pets.length, plainte: game.plainte,
    noel: game.noel, fini: game.fini, portail: game.portail?.t ?? null, boutonNoel: boutonNoel(), garcons: garcons.map((g) => Math.round(g.x)), lunesEnTout: lunesEnTout(),
    veillee: !!game.veillee, grosCalin: game.grosCalin && +game.grosCalin.t.toFixed(1), journal: game.vus.journal ?? null, epreuve: game.epreuve && (params.test ? game.epreuve : game.epreuve.id),
  }),
  onPause(p) {
    if (p && game.epreuve) { quitterJeu(); return; }
    if (game.mode !== 'jeu' || game.menu) return;
    loop.pause(p);
    if (p) { sauver(); ui.show({ title: 'Pause', button: 'Reprendre', onClick: () => { loop.pause(false); ui.hide(); } }); } else ui.hide();
  },
});
if (!planche) {
  const suite = nbEtages() > 0 || game.lunes > 0 || game.noel;
  ui.show({
    title: meta.title,
    text: suite ? 'Votre arbre vous attend.' : 'Une graine, une promesse, et la lune tout là-haut.\nGlisse le doigt sur les objets pour les cueillir.',
    button: suite ? 'Continuer' : 'Commencer',
    onClick: commencer,
  });
  // Sous le bouton : reprendre une partie venue d'un autre appareil. Au coin : la version.
  const lien = Object.assign(document.createElement('button'), { className: 'lien', textContent: 'Importer une partie' });
  lien.addEventListener('pointerdown', (e) => e.stopPropagation());
  lien.addEventListener('click', (e) => { e.stopPropagation(); carnet.ouvrir('partie'); });
  document.querySelector('.overlay .panel').append(lien);
  document.querySelector('.overlay').append(Object.assign(document.createElement('span'), { className: 'version-titre', textContent: `v${meta.version}` }));
  if (params.test && params.get('screen') !== 'title') { commencer(); if (JEUX[params.get('jeu')]) lancerJeu(params.get('jeu')); if (params.get('veillee') !== null) veiller(); }
}
