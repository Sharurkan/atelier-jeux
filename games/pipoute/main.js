// Décrocher la lune : Pipoute et le loup font pousser un arbre-maison jusqu'à la lune.
// Ici : le dessin et le lancement. Les règles et les réglages (TUNING) sont dans partie.js et economie.js.
// ?planche : toutes les poses des personnages.
// Tests : ?test&etages=5&niveau=9&aides&lueurs=1e6&lunes=1&sanshistoire&absence=3600
import { startGame, createCanvas2D, createUI, input, juice, fx2d, isMuted, params, applyPalette, clamp, lerp } from '@kit/index.js';
import '@kit/ui.css';
import './style.css';
import meta from './game.json';
import { P, dessinerPipoute, dessinerLoup, accessoires } from './personnages.js';
import * as D from './decor.js';
import { ECO, ETAGES, prixNiveau, prochainPalier, gainObjet, periodeAide, parSeconde, nombre } from './economie.js';
import { NOMS } from './histoire.js';
import {
  TUNING, W, H, game, pip, loup, liens, saison, nbEtages, focus, ecranY, enVol, multiplicateur, prixCime,
  BOUTON, CIME, FLECHES, dans, update, commencer, replanter, charger, sauver, defiler,
} from './partie.js';

applyPalette({ bg: P.nuit, fg: P.creme, primary: P.miel, secondary: P.miel, accent: P.lueur, danger: P.rose, muted: P.canardFonce });
const view = createCanvas2D({ width: W, height: H });
const { ctx } = view;
const ui = createUI();
input.bindPointer(view.canvas, view.toLocal);
view.canvas.addEventListener('wheel', (e) => defiler(-Math.sign(e.deltaY) * 0.5), { passive: true });
const { rond, lisse, peindre, remplir, etoile } = accessoires;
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
  const e = game.etages[i], info = ETAGES[i], s = game.pieces[i].scale;
  ctx.drawImage(img(`piece${i}`, () => D.imagePiece(i)).c, 480 - 380 * s, y + 16 - ET * k * s, 760 * s, ET * k * s);
  if (k !== 1) return;
  if (i > 0) coller(img('branche', () => D.imageBranche(saison())), 26, y - 188);
  // Panneau de gauche : nom de l'étage et récolte (caché sous les flèches)
  if (y < 560) panneau(i, y);
  if (game.mode !== 'jeu') return;
  // Boutons de droite
  const { x, w, h } = BOUTON, pn = prixNiveau(i, e.niveau), pal = prochainPalier(e.niveau);
  bouton(x, y + BOUTON.niveau, w, h, `Niveau ${e.niveau}`, pal ? `x2 au niveau ${pal}` : 'Améliorer', pn, game.lueurs >= pn);
  if (!e.aide) bouton(x, y + BOUTON.aide, w, h, info.aideNom, 'cueille tout seul', info.aide, game.lueurs >= info.aide);
}
function panneau(i, y) {
  const e = game.etages[i], info = ETAGES[i];
  cadre(8, y - 118, 132, 66, 10, P.bois);
  texte(`Étage ${i + 1}`, 74, y - 101, 12, P.creme, 'center');
  const c = info.nom.length > 15 ? info.nom.lastIndexOf(' ') : -1;
  if (c > 0) { texte(info.nom.slice(0, c), 74, y - 85, 14, P.creme, 'center'); texte(info.nom.slice(c + 1), 74, y - 71, 14, P.creme, 'center'); }
  else texte(info.nom, 74, y - 80, 15, P.creme, 'center');
  if (e.aide) texte(`${nombre(gainObjet(i, e.niveau, game.lunes) / periodeAide(e.niveau))} / s`, 74, y - 57, 12, '#ffd98a', 'center');
}
function dessinerObjets(i) {
  const y = ecranY(i);
  if (y < -20 || y - ET > H + 20 || (game.pousse < 1 && i === nbEtages() - 1)) return;
  const p = game.pieces[i], im = img(`objet${i}`, () => D.imageObjet(ETAGES[i].objet));
  for (const o of p.objets) {
    const s = juice.ease.outBack(Math.min(1, o.age / 0.4)) * (1 + Math.sin(o.age * 3 + o.f) * 0.05);
    ctx.drawImage(im.c, o.x - 34 * s, y + o.y - 34 * s, 68 * s, 68 * s);
  }
  if (!game.etages[i].aide) return;
  ctx.save();
  ctx.translate(p.aide.x, y + p.aide.y);
  ctx.rotate(Math.sin(game.t * 5 + i) * 0.1);
  coller(img(`aide${i}`, () => D.imageAide(i)), -38, -38);
  ctx.restore();
}

// ---------- Lune ----------
// Petite au loin, immense vue de la cime. Pendant le final, elle rejoint le duo.
function dessinerLune() {
  const n = nbEtages(), { envol, adopte, t } = game;
  const k = n ? clamp(game.cam - (n - 1), 0, 1) : 1;
  let x = lerp(74, n ? 690 : 290, k), y = lerp(112, n ? 120 - n * 2 : 150, k), r = lerp(n ? 22 + n * 2.5 : 0, n ? 60 + n * 9 : 66, k);
  if (adopte > 0) {
    const ax = lerp(395, 590, envol), ay = lerp(ecranY(n) - 165, 215, envol);
    x = lerp(x, ax, adopte); y = lerp(y, ay, adopte); r = lerp(r, 36, adopte);
  }
  D.lune(ctx, x, y, r, t, n >= 6 ? Math.max(k, adopte) : 0);
}

// ---------- Duo ----------
const COEUR = lisse([[0, 9, 1], [-10, -1], [-9, -9], [-3, -9], [0, -4, 1], [3, -9], [9, -9], [10, -1]]);
function coeur(x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); peindre(ctx, COEUR, P.rose); ctx.restore(); }
function dessinerDuo() {
  const { t } = game, ep = TUNING.echellePipoute;
  if (game.envol > 0) {
    const k = game.envol;
    dessinerPipoute(ctx, lerp(300, 460, k), lerp(ecranY(nbEtages()), 330, k) - Math.sin(k * Math.PI) * 50, ep * lerp(1, 1.3, k), t, 'balai', { loupSurBalai: true });
    return;
  }
  const y = ecranY(pip.f);
  if (enVol()) { dessinerPipoute(ctx, pip.x, y, ep, t, 'balai', { loupSurBalai: true }); return; }
  const terrasse = pip.f >= nbEtages();
  const calin = game.calin > ECO.calin.duree - 2.5;
  const pp = pip.marche ? 'marche' : calin ? 'salut' : pip.geste > 0 ? pip.pose : 'repos';
  dessinerPipoute(ctx, pip.x, y, ep, t, pp, { miroir: pip.marche && pip.vers < 0, regard: terrasse || loup.x > pip.x ? 1 : -1 });
  const pl = loup.marche ? (loup.cible ? 'aide' : 'marche') : calin || loup.saut > 0 ? 'joie' : 'assis';
  dessinerLoup(ctx, loup.x, y - Math.sin((loup.saut / 0.45) * Math.PI) * 26, TUNING.echelleLoup, t, pl, { miroir: loup.marche && loup.vers < 0, regard: terrasse || pip.x > loup.x ? 1 : -1 });
  if (!terrasse && game.calinPret <= 0 && game.mode === 'jeu') coeur(loup.x + 2, y - 108 + Math.sin(t * 3) * 3, 1 + Math.sin(t * 6) * 0.06);
}

// ---------- Cime ----------
function dessinerCime() {
  const n = nbEtages();
  if (!n) return;
  const y = ecranY(n - 1 + game.pousse);
  if (y - 300 > H || y < -60) return;
  coller(img('cime', () => D.imageCime(saison())), 0, y - D.CIME_BAS);
  for (let i = 0; i < Math.min(8, game.lunes); i++) { // lunes déjà décrochées, en lanternes
    const x = 480 + (i % 2 ? 1 : -1) * ((i + 1) >> 1) * 74, b = Math.sin(game.t * 1.6 + i) * 3;
    ctx.beginPath(); ctx.moveTo(x, y - 222); ctx.lineTo(x + b, y - 196);
    ctx.lineWidth = 2.5; ctx.strokeStyle = P.encre; ctx.stroke();
    D.lune(ctx, x + b, y - 180, 17, game.t + i, 1);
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
  texte(n === ETAGES.length ? 'Décrocher la lune' : "Faire pousser l'arbre", w / 2, 26, 18, ok ? P.encre : P.creme, 'center');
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
  const ps = parSeconde(game.etages, game.lunes);
  if (ps > 0) texte(`+${nombre(ps * multiplicateur())} / s`, 52, 55, 12);
  if (game.calin > 0) { coeur(192, 26, 0.8); texte('x2', 192, 52, 13, P.rose, 'center'); }
  // Chemin vers la lune
  const pret = game.lueurs >= prixCime() && focus() < n && game.pousse >= 1;
  cadre(330, 10, 300, 34, 17, VOILE, null);
  for (let i = 0; i < ETAGES.length; i++) {
    const x = 356 + i * 29, ici = i === focus(), coul = i < n ? P.miel : GRIS;
    if (i) { ctx.fillStyle = coul; ctx.fillRect(x - 22, 25.5, 15, 3); }
    ctx.beginPath(); ctx.arc(x, 27, ici ? 8 : 5.5, 0, 7); ctx.fillStyle = coul; ctx.fill();
    if (ici) { ctx.beginPath(); ctx.arc(x, 27, 4, 0, 7); ctx.fillStyle = P.encre; ctx.fill(); }
  }
  D.lune(ctx, 606, 27, 12, t, 0);
  const b = pret ? Math.sin(t * 5) * 3 : 0;
  if (pret && focus() < n - 1) { // sinon le bouton de la cime est déjà à l'écran
    cadre(360, 52 + b, 240, 28, 14, P.miel, P.encre, 2.5);
    texte(n === ETAGES.length ? 'La lune vous attend, là-haut !' : "L'arbre peut grandir, là-haut !", 480, 71 + b, 14, P.encre, 'center');
  }
  // Son
  cadre(912, 10, 40, 40, 14, VOILE, null);
  texte('♪', 932, 39, 25, isMuted() ? GRIS : P.creme, 'center');
  if (isMuted()) { ctx.beginPath(); ctx.moveTo(921, 40); ctx.lineTo(944, 20); ctx.lineWidth = 3; ctx.strokeStyle = P.rose; ctx.stroke(); }
  // Flèches d'étage
  if (game.dialogue) return;
  for (const f of FLECHES) {
    const haut = f.d > 0, y = f.y - (haut ? b : 0), s = haut ? 1 : -1;
    ctx.globalAlpha = (haut ? game.camCible < n : game.camCible > 0) ? 1 : 0.35;
    remplir(ctx, rond(f.x, y + 3, 25), P.encre);
    peindre(ctx, rond(f.x, y, 25), haut && pret ? P.mielFonce : P.canard);
    remplir(ctx, lisse([[f.x, y - 11 * s, 1], [f.x - 12, y + 7 * s, 1], [f.x + 12, y + 7 * s, 1]]), P.creme);
    ctx.globalAlpha = 1;
  }
}
function dessinerBandeau() {
  const b = game.bandeau;
  if (!b) return;
  const k = clamp(Math.min((b.max - b.t) / 0.35, b.t / 0.35), 0, 1), y = 446 + (1 - k) * 20;
  ctx.globalAlpha = k;
  cadre(290, y, 380, 66, 20, P.creme, P.encre, 4);
  texte(b.haut, 480, y + 27, 17, P.canard, 'center');
  texte(b.bas, 480, y + 52, 22, P.encre, 'center');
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
  const gauche = qui === 'pipoute', x = 150, w = 660, y = 408, parle = d.lettres < s.length;
  ctx.fillStyle = 'rgba(31,43,69,0.3)';
  ctx.fillRect(0, 0, W, H);
  cadre(x, y + 5, w, 120, 24, P.encre, null);
  cadre(x, y, w, 120, 24, P.creme, P.encre, 4);
  const saut = parle ? Math.abs(Math.sin(t * 9)) * 4 : 0;
  if (gauche) dessinerPipoute(ctx, 118, 600 - saut, 0.95, t, 'repos', { regard: 1 });
  else if (qui === 'loup') dessinerLoup(ctx, 838, 548 - saut, 1.25, t, 'assis', { regard: -1 });
  else D.lune(ctx, 838, 440 - saut, 78, t, 1);
  const tx = gauche ? 232 : 180;
  texte(NOMS[qui], tx, y + 30, 17, P.canard);
  const lignes = couper(s, 545);
  let reste = d.lettres | 0;
  ctx.font = police(21, 700);
  ctx.fillStyle = P.encre;
  lignes.forEach((l, i) => { if (reste > 0) ctx.fillText(l.slice(0, reste), tx, y + 58 + i * 25); reste -= l.length + 1; });
  if (!parle) { const b = y + Math.sin(t * 6) * 3, fx = gauche ? 782 : 728; remplir(ctx, lisse([[fx - 9, b + 98, 1], [fx + 9, b + 98, 1], [fx, b + 108, 1]]), P.canard); }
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
function render() {
  view.begin(P.nuit);
  if (planche) { dessinerPlanche(); return; }
  const n = nbEtages(), sol = ecranY(0), o = juice.offset;
  D.ciel(ctx, W, H, game.cam / ETAGES.length, game.cam, game.t);
  if (!game.adopte) dessinerLune();
  ctx.save();
  ctx.translate(o.x, o.y);
  if (sol - D.SOL_HAUT < H) coller(img('sol', D.imageSol), 0, sol - D.SOL_HAUT);
  dessinerCime();
  for (let i = 0; i < n; i++) dessinerEtage(i);
  if (n && sol - 30 < H) coller(img('racines', D.imageRacines), 0, sol - 16);
  if (!n && game.dialogue && game.dialogue.i === game.dialogue.lignes.length - 1) graine();
  if (!game.dialogue) boutonCime();
  for (let i = 0; i < n; i++) dessinerObjets(i);
  dessinerDuo();
  if (game.adopte) dessinerLune();
  fx2d.draw(ctx);
  ctx.restore();
  if (game.mode === 'jeu') dessinerHud();
  dessinerBandeau();
  dessinerDialogue();
  ui.syncFlash();
}

// ---------- Lancement ----------
liens.cacherEcran = () => ui.hide();
liens.nouvelleSaison = () => { cache.delete('cime'); cache.delete('branche'); };
liens.carteFin = () => {
  const min = Math.max(1, Math.round(game.duree / 60));
  ui.show({
    title: 'Vous avez décroché la lune',
    text: `Ensemble, en ${min} minute${min > 1 ? 's' : ''}.\nElle restera accrochée à votre arbre, comme une lanterne.\nChaque lune décrochée enrichit toutes les récoltes.`,
    button: 'Planter une nouvelle graine',
    onClick: replanter,
  });
};
addEventListener('pagehide', sauver);
document.addEventListener('visibilitychange', () => { if (document.hidden) sauver(); });
charger();
// Peint les pièces d'avance, une par une, pour que l'arbre pousse sans à-coup.
if (!params.test) {
  const aPeindre = ETAGES.flatMap((e, i) => [[`piece${i}`, () => D.imagePiece(i)], [`objet${i}`, () => D.imageObjet(e.objet)], [`aide${i}`, () => D.imageAide(i)]]);
  const suivante = () => { const a = aPeindre.shift(); if (a) { img(...a); setTimeout(suivante, 60); } };
  setTimeout(suivante, 400);
}

const loop = startGame({
  update: planche ? (dt) => { game.t += dt; } : update,
  render,
  state: () => ({
    mode: game.mode, lueurs: Math.floor(game.lueurs), parSeconde: +parSeconde(game.etages, game.lunes).toFixed(1),
    etages: game.etages.map((e) => `${e.niveau}${e.aide ? 'A' : ''}`), lunes: game.lunes, focus: focus(), cam: +game.cam.toFixed(2), pousse: game.pousse,
    objets: game.pieces.map((p) => p.objets.length), dialogue: game.dialogue ? game.dialogue.i : null, calin: +game.calin.toFixed(1),
    cibles: game.pieces[focus()]?.objets.map((q) => [Math.round(q.x), Math.round(ecranY(focus()) + q.y)]) ?? [],
    loup: [Math.round(loup.x), Math.round(ecranY(pip.f))], pipoute: +pip.f.toFixed(2), prixCime: nbEtages() ? prixCime() : 0,
  }),
  onPause(p) {
    if (game.mode !== 'jeu') return;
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
  if (params.test && params.get('screen') !== 'title') commencer();
}
