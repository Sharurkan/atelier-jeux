// Décrocher la lune : Pipoute et le loup font pousser un arbre-maison jusqu'à la lune.
// Ici : le dessin et le lancement. Les règles et les réglages (TUNING) sont dans partie.js et economie.js.
// ?planche : toutes les poses des personnages.
// Tests : ?test&etages=5&niveau=9&aides&lueurs=1e6&sanshistoire&absence=3600&poussieres=50
//   &exauces=9&cartes=2 : oracle
//   &jeu=potion &corse &surprise=0 : petits jeux, portes et visiteurs
//   &lunes=3 : déjà 3 lunes, etages compte alors les étages du 4e monde
import { startGame, createCanvas2D, createUI, input, juice, fx2d, isMuted, params, applyPalette, clamp, lerp } from '@kit/index.js';
import '@kit/ui.css';
import './style.css';
import meta from './game.json';
import { P, dessinerPipoute, dessinerLoup, accessoires } from './personnages.js';
import * as D from './decor.js';
import { PIECES, etage, debutMonde, tailleMonde, mondeDe, prixNiveau, prochainPalier, recolteAide, parSeconde, nombre, HABITANTS } from './economie.js';
import { NOMS } from './histoire.js';
import { JEUX, dessinerJeu, dessinerBravo } from './jeux.js';
import { autourObjet, dessusPiece } from './regles.js';
import { PLACES, ROBES, CAPES, habiller, imageDeco } from './maison.js';
import { monde, saison, NB_SOEURS } from './mondes.js';
import { imageTete, imageHabitant } from './decor-suite.js';
import * as carnet from './carnet.js';
import { imageDos, CARTES } from './oracle.js';
import {
  TUNING, W, H, game, pip, loup, liens, nbEtages, focus, ecranY, enVol, multiplicateur, prixCime, auPiedDeLaLune, dureeCalin, cielAchetable, nbCartes, tiragePret,
  RONDS, REVEIL, CHOIX_BOUTONS, choixVisible, motVeillee, regle, doigtDans, decoDe, amiDe, quitterJeu, lancerJeu, veiller,
  BOUTON, CIME, FLECHES, VOEUX, dans, update, commencer, continuer, charger, sauver, defiler,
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
  texte(titre, x + w / 2, yy + 19, 14, ok ? P.encre : P.creme, 'center');
  texte(sous, x + w / 2, yy + 34, 11, ok ? P.boisFonce : '#d5cfdf', 'center');
  prix(v, x + w / 2, yy + h - 9, 17, ok);
}

// ---------- Étages ----------
function dessinerEtage(i) {
  const y = ecranY(i);
  if (y < -20 || y - ET > H + 20) return;
  const k = i === nbEtages() - 1 ? Math.max(0.02, game.pousse) : 1;
  const e = game.etages[i], info = etage(i), s = game.pieces[i].scale;
  ctx.drawImage(img(`piece${i}`, () => D.imagePiece(i)).c, 480 - 380 * s, y + 16 - ET * k * s, 760 * s, ET * k * s);
  if (k !== 1) return;
  for (const place in PLACES) { // décorations choisies par la joueuse
    const d = decoDe(i, place), q = PLACES[place];
    if (d >= 0) coller(img(`deco${place}${d}${place === 'mur' && !d ? (game.vitrail ?? []).join('') : ''}`, () => imageDeco(place, d, game.vitrail)), 100 + q.x, y - 174 + q.y);
  }
  const ami = amiDe(i);
  if (ami !== null) coller(img(`hab${ami}`, () => imageHabitant(ami)), 698, y - 83 + Math.sin(game.t * 2) * 1.5, 0.8);
  if (i > 0) coller(img(`branche${info.monde}`, () => D.imageBranche(saison(info.monde))), 26, y - 188);
  // Panneau de gauche : nom de l'étage et récolte (caché sous les flèches)
  if (y < 560) panneau(i, y);
  if (game.mode !== 'jeu' || game.veillee) return;
  // Boutons de droite
  const { x, w, h } = BOUTON, pn = prixNiveau(i, e.niveau), pal = prochainPalier(e.niveau);
  bouton(x, y + BOUTON.niveau, w, h, `Niveau ${e.niveau}`, `x2 au niveau ${pal}`, pn, game.lueurs >= pn);
  if (!e.aide) bouton(x, y + BOUTON.aide, w, h, info.aideNom, 'cueille tout seul', info.aide, game.lueurs >= info.aide);
}
function panneau(i, y) {
  const e = game.etages[i], info = etage(i);
  cadre(8, y - 118, 132, 66, 10, P.bois);
  texte(`Étage ${i + 1}`, 74, y - 101, 12, P.creme, 'center');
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
  const n = nbEtages(), { envol, adopte, t, lunes } = game, part = n ? (n - debutMonde(lunes)) / tailleMonde(lunes) : 0;
  const k = n ? clamp(game.cam - (n - 1), 0, 1) : 1;
  let x = lerp(74, n ? 690 : 290, k), y = lerp(112, n ? 120 - part * 16 : 150, k), r = lerp(n ? 22 + part * 20 : 0, n ? 54 + part * 78 : 66, k);
  if (adopte > 0) {
    const ax = lerp(395, 590, envol), ay = lerp(ecranY(n) - 165, 215, envol);
    x = lerp(x, ax, adopte); y = lerp(y, ay, adopte); r = lerp(r, 36, adopte);
  }
  D.lune(ctx, x, y, r, t, part >= 0.75 ? Math.max(k, adopte) : 0, monde(lunes));
}

// ---------- Duo ----------
const COEUR = lisse([[0, 9, 1], [-10, -1], [-9, -9], [-3, -9], [0, -4, 1], [3, -9], [9, -9], [10, -1]]);
function coeur(x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); peindre(ctx, COEUR, P.rose); ctx.restore(); }
const pipoute = (...a) => habiller(ROBES[game.maison.robe], () => dessinerPipoute(...a));
const leLoup = (...a) => habiller(CAPES[game.maison.cape], () => dessinerLoup(...a));
function dessinerSurprises() {
  if (enVol() || pip.f >= nbEtages() || game.mode !== 'jeu' || game.veillee) return;
  const { porte, visiteur, t } = game, y = ecranY(pip.f);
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
    pipoute(ctx, lerp(300, 460, k), lerp(ecranY(nbEtages()), 330, k) - Math.sin(k * Math.PI) * 50, ep * lerp(1, 1.3, k), t, 'balai', { loupSurBalai: true });
    return;
  }
  const y = ecranY(pip.f);
  if (enVol()) { pipoute(ctx, pip.x, y, ep, t, 'balai', { loupSurBalai: !game.promenade }); return; }
  if (game.veillee) { pipoute(ctx, 400, y, ep, t, 'dodo'); if (!game.promenade) leLoup(ctx, 500, y, TUNING.echelleLoup, t, 'dodo'); return; }
  const terrasse = pip.f >= nbEtages();
  const calin = game.calin > dureeCalin() - 2.5;
  const pp = pip.marche ? 'marche' : calin ? 'salut' : pip.geste > 0 ? pip.pose : 'repos';
  pipoute(ctx, pip.x, y, ep, t, pp, { miroir: pip.marche && pip.vers < 0, regard: terrasse || loup.x > pip.x ? 1 : -1 });
  if (game.promenade > 0) return;
  const pl = loup.marche ? (loup.cible ? 'aide' : 'marche') : calin || loup.saut > 0 ? 'joie' : 'assis';
  leLoup(ctx, loup.x, y - Math.sin((loup.saut / 0.45) * Math.PI) * 26, TUNING.echelleLoup, t, pl, { miroir: loup.marche && loup.vers < 0, regard: terrasse || pip.x > loup.x ? 1 : -1 });
  if (!terrasse && game.calinPret <= 0 && game.mode === 'jeu') coeur(loup.x + 2, y - 108 + Math.sin(t * 3) * 3, 1 + Math.sin(t * 6) * 0.06);
}

// ---------- Cime ----------
function dessinerCime() {
  const n = nbEtages();
  if (!n) return;
  const y = ecranY(n - 1 + game.pousse);
  if (y - 300 > H || y < -60) return;
  coller(img('cime', () => D.imageCime(saison(game.lunes))), 0, y - D.CIME_BAS);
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
  if (!n || game.pousse < 1 || game.mode !== 'jeu') return;
  const y = ecranY(n) + CIME.y, v = prixCime(), ok = game.lueurs >= v, { w, h } = CIME;
  if (y > H || y < -100) return;
  const s = ok ? 1 + Math.sin(game.t * 4) * 0.02 : 1, k = clamp(game.lueurs / v, 0, 1);
  ctx.save();
  ctx.translate(CIME.x + w / 2, y + h / 2);
  ctx.scale(s, s);
  ctx.translate(-w / 2, -h / 2);
  cadre(0, 5, w, h, 20, P.encre, null);
  cadre(0, 0, w, h, 20, ok ? P.miel : ETEINT, P.encre, 4);
  texte(auPiedDeLaLune() ? (game.lunes ? `Décrocher ${monde(game.lunes).nom}` : 'Décrocher la lune') : "Faire pousser l'arbre", w / 2, 26, 18, ok ? P.encre : P.creme, 'center');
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
  const pret = game.lueurs >= prixCime() && focus() < n && game.pousse >= 1;
  cadre(330, 10, 300, 34, 17, VOILE, null);
  const m = Math.min(mondeDe(focus()), game.lunes), debut = debutMonde(m), T = tailleMonde(m), pas = 206 / (T - 1), petit = T > 12 ? 0.72 : 1;
  for (let j = 0; j < T; j++) {
    const i = debut + j, x = 354 + j * pas, ici = i === focus(), coul = i < n ? P.miel : GRIS;
    if (j) { ctx.fillStyle = coul; ctx.fillRect(x - pas / 2 - pas * 0.2, 25.5, pas * 0.4, 3); }
    ctx.beginPath(); ctx.arc(x, 27, (ici ? 8 : 5.5) * petit, 0, 7); ctx.fillStyle = coul; ctx.fill();
    if (ici) { ctx.beginPath(); ctx.arc(x, 27, 4 * petit, 0, 7); ctx.fillStyle = P.encre; ctx.fill(); }
  }
  D.lune(ctx, 602, 27, 12, t, 0, monde(m));
  // Poussières d'étoile, lunes réunies, carnet
  if (game.poussieres || game.lunes || game.exauces) {
    cadre(220, 10, 100, 34, 17, VOILE, null);
    coller(imagePoussiere(), 226, 14, 1.1);
    texte(nombre(game.poussieres), 256, 34, 18, P.lueur);
  }
  cadre(640, 10, 104, 34, 17, VOILE, null);
  D.lune(ctx, 660, 27, 10, t, 0);
  texte(game.lunes < NB_SOEURS ? `${game.lunes} / ${NB_SOEURS}` : String(game.lunes), 678, 34, 17, P.creme);
  const tirage = tiragePret(); // l'oracle : la carte danse quand un tirage attend
  cadre(752, 10, 100, 34, 17, tirage ? P.miel : VOILE, tirage ? P.encre : null);
  ctx.save();
  ctx.translate(772, 27); ctx.rotate(tirage ? Math.sin(t * 6) * 0.22 : -0.12);
  const e = tirage ? 0.16 + Math.sin(t * 4) * 0.012 : 0.1;
  coller(img('dos', imageDos), -100 * e, -160 * e, e);
  ctx.restore();
  texte(tirage ? 'Tirer' : `${nbCartes()} / ${CARTES.length}`, 820, 33, 16, tirage ? P.encre : P.creme, 'center');
  cadre(862, 10, 40, 40, 14, VOILE, null);
  coller(img('livre', () => D.image(30, 30, (c) => { peindre(c, lisse([[4, 4, 1], [24, 4, 1], [26, 7], [26, 26, 1], [4, 26, 1]]), P.canardPale); c.fillStyle = P.creme; c.fillRect(8, 21, 17, 3); etoile(c, 15, 12, 5, P.miel, 0, 0); })), 867, 15);
  if (cielAchetable()) { const p = 1 + Math.sin(t * 5) * 0.12; remplir(ctx, rond(900, 14, 7 * p), P.encre); remplir(ctx, rond(900, 14, 5 * p), P.rose); }
  if (!game.dialogue) dessinerVoeux();
  const b = pret ? Math.sin(t * 5) * 3 : 0;
  if (pret && focus() < n - 1) { // sinon le bouton de la cime est déjà à l'écran
    cadre(360, 52 + b, 240, 28, 14, P.miel, P.encre, 2.5);
    texte(auPiedDeLaLune() ? 'Une lune vous attend, là-haut !' : "L'arbre peut grandir, là-haut !", 480, 71 + b, 14, P.encre, 'center');
  }
  // Son
  cadre(912, 10, 40, 40, 14, VOILE, null);
  texte('♪', 932, 39, 25, isMuted() ? GRIS : P.creme, 'center');
  if (isMuted()) { ctx.beginPath(); ctx.moveTo(921, 40); ctx.lineTo(944, 20); ctx.lineWidth = 3; ctx.strokeStyle = P.rose; ctx.stroke(); }
  // Flèches d'étage, petits jeux, veillée
  if (game.dialogue) return;
  for (const b of RONDS) { remplir(ctx, rond(b.x, b.y + 3, 24), P.encre); peindre(ctx, rond(b.x, b.y, 24), b.type === 'jeux' ? P.miel : '#4a4a8c'); coller(img(`rond${b.type}`, () => D.image(40, 40, (c) => { c.translate(20, 20); ICONES_RONDS[b.type](c); })), b.x - 20, b.y - 20); }
  for (const f of FLECHES) {
    const haut = f.d > 0, y = f.y - (haut ? b : 0), s = haut ? 1 : -1;
    ctx.globalAlpha = (haut ? game.camCible < n : game.camCible > 0) ? 1 : 0.35;
    remplir(ctx, rond(f.x, y + 3, 25), P.encre);
    peindre(ctx, rond(f.x, y, 25), haut && pret ? P.mielFonce : P.canard);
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
  else if (hab >= 0) coller(img(`hab${hab}`, () => imageHabitant(hab)), 722, 274 - saut, 2.3);
  else D.lune(ctx, 838, 440 - saut, 78, t, 1, monde(qui === 'blanche' ? 0 : game.lunes));
  const tx = gauche ? 232 : 180;
  texte(qui === 'lune' && game.lunes ? monde(game.lunes).nom : hab >= 0 ? HABITANTS[hab] : NOMS[qui], tx, y + 30, 17, P.canard);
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
function altitude() { const m = Math.min(mondeDe(Math.floor(game.cam)), game.lunes); return m + Math.min(0.999, (game.cam - debutMonde(m)) / tailleMonde(m)); }
function render() {
  view.begin(P.nuit);
  if (game.epreuve) { dessinerJeu(ctx, game.epreuve, game.t); fx2d.draw(ctx); dessinerBravo(ctx, game.epreuve); ui.syncFlash(); return; }
  if (planche) { dessinerPlanche(); return; }
  const n = nbEtages(), sol = ecranY(0), o = juice.offset;
  D.ciel(ctx, W, H, altitude(), game.cam, game.t);
  if (!game.adopte) dessinerLune();
  ctx.save();
  ctx.translate(o.x, o.y);
  if (sol - D.SOL_HAUT < H) coller(img('sol', D.imageSol), 0, sol - D.SOL_HAUT);
  dessinerCime();
  const bas = Math.max(0, Math.floor(game.cam) - 2), haut = Math.min(n, Math.floor(game.cam) + 5);
  for (let i = bas; i < haut; i++) dessinerEtage(i);
  if (n && sol - 30 < H) coller(img('racines', D.imageRacines), 0, sol - 16);
  if (!n && game.dialogue && game.dialogue.i === game.dialogue.lignes.length - 1) graine();
  if (!game.dialogue && !game.veillee) boutonCime();
  for (let i = bas; i < haut; i++) dessinerObjets(i);
  dessinerSurprises();
  dessinerDuo();
  if (game.adopte) dessinerLune();
  dessinerFilante();
  fx2d.draw(ctx);
  ctx.restore();
  if (game.veillee) dessinerVeillee(); else if (game.mode === 'jeu') dessinerHud();
  dessinerBandeau();
  dessinerDialogue();
  ui.syncFlash();
}

function dessinerVeillee() {
  const v = game.veillee, a = clamp(v.t / 2, 0, 1), u = (v.t % 12) / 12;
  ctx.globalAlpha = a; ctx.fillStyle = 'rgba(16,14,44,0.5)'; ctx.fillRect(0, 0, W, H);
  D.lune(ctx, 480, 120, 44 + Math.sin(v.t * 0.7) * 9, v.t, 1, monde(Math.max(0, game.lunes - 1)));
  ctx.globalAlpha = a * Math.sin(u * Math.PI) ** 0.5; texte(motVeillee(v), 480, 226, 24, P.creme, 'center');
  ctx.globalAlpha = a * 0.8; coller(imageEtoile(), 20, 18, 1.1); texte(nombre(game.lueurs), 54, 40, 20, P.miel);
  cadre(REVEIL.x, REVEIL.y, REVEIL.w, REVEIL.h, 18, VOILE, null); texte('Se réveiller', REVEIL.x + 83, REVEIL.y + 32, 18, P.creme, 'center');
  ctx.globalAlpha = 1;
}

// ---------- Lancement ----------
liens.cacherEcran = () => ui.hide();
liens.nouvelleSaison = () => cache.delete('cime');
liens.carnet = carnet.ouvrir;
liens.montrerCarte = (id) => carnet.montrerCarte(id, 'Quête accomplie !');
liens.carteFin = () => {
  const h = Math.floor(game.duree / 3600), min = Math.max(1, Math.round((game.duree % 3600) / 60)), M = monde(game.lunes), k = game.lunes + 1;
  const duree = `${h ? `${h} h ` : ''}${min} min`;
  ui.show({
    title: !game.lunes ? 'Vous avez décroché la lune' : k === NB_SOEURS ? 'Les 14 sœurs sont réunies' : `${M.nom} est à la maison`,
    text: `${k < NB_SOEURS ? `${k} lune${k > 1 ? 's' : ''} sur ${NB_SOEURS}` : k === NB_SOEURS ? 'Toute la famille est là' : `${k} lunes`}, ensemble, en ${duree}.\nElle double toutes les récoltes et veille sur ses étages.\nL'arbre continue de grandir : plus haut, une autre lune attend.`,
    button: 'Continuer plus haut',
    onClick: continuer,
  });
};
addEventListener('pagehide', sauver);
document.addEventListener('visibilitychange', () => { if (document.hidden) sauver(); });
charger();
// Peint les pièces d'avance, une par une, pour que l'arbre pousse sans à-coup.
if (!params.test) {
  // Les pièces loin de l'écran sont oubliées, pour ne pas remplir la mémoire.
  const suivante = () => {
    const ici = focus(), utile = (i) => i >= 0 && Math.abs(i - ici) < 5;
    for (const cle of cache.keys()) if (cle.startsWith('piece') && !utile(+cle.slice(5))) { const im = cache.get(cle); im.c.width = 0; cache.delete(cle); }
    for (const d of [0, 1, -1, 2, -2, 3]) {
      const i = ici + d, e = i >= 0 ? etage(i) : null;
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
    cibles: game.pieces[focus()]?.objets.map((q) => [Math.round(q.x), Math.round(ecranY(focus()) + q.y)]) ?? [],
    loup: [Math.round(loup.x), Math.round(ecranY(pip.f))], pipoute: +pip.f.toFixed(2), prixCime: nbEtages() ? prixCime() : 0,
    force: game.force, poussieres: game.poussieres, voeux: game.voeux.map((v) => `${v.genre}${v.etage ?? ''} ${v.fait.toFixed(1)}/${v.but}`), filante: game.filante && [Math.round(game.filante.x), Math.round(game.filante.y)],
    rares: game.pieces.reduce((q, p) => q + p.objets.filter((o) => o.rare).length, 0), exauces: game.exauces ?? 0, oracle: game.oracle, cartes: nbCartes(), menu: game.menu,
    tirages: game.tirages, faits: game.faits, choix: game.choix, souvenirs: game.souvenirs, promenade: game.promenade, maison: game.maison, bandeau: game.bandeau?.haut ?? null, repliques: game.dialogue?.lignes.length ?? 0,
    porte: game.porte && [game.porte.x, Math.round(ecranY(pip.f)) - 45], visiteur: game.visiteur && [game.visiteur.x, Math.round(ecranY(pip.f)) - 50], choixPret: choixVisible(game.dialogue),
    veillee: !!game.veillee, epreuve: game.epreuve && (params.test ? game.epreuve : game.epreuve.id),
  }),
  onPause(p) {
    if (p && game.epreuve) { quitterJeu(); return; }
    if (game.mode !== 'jeu' || game.menu) return;
    loop.pause(p);
    if (p) { sauver(); ui.show({ title: 'Pause', button: 'Reprendre', onClick: () => { loop.pause(false); ui.hide(); } }); } else ui.hide();
  },
});
if (!planche) {
  const suite = nbEtages() > 0 || game.lunes > 0;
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
