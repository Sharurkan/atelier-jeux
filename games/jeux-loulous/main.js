// Les petits jeux des loulous : un menu à vignettes au-dessus des petits jeux de « Décrocher la lune ».
// ?test&jeu=bulles ouvre un jeu ; ?test&onglet=2&page=1 ouvre le menu à cet endroit.
import { startGame, createCanvas2D, createUI, input, juice, fx2d, rng, fxRng, params, store, applyPalette, clamp } from '@kit/index.js';
import '@kit/ui.css';
import './style.css';
import meta from './game.json';
import { P, HEROS, balai, dessinerPipoute, dessinerLoup } from '../pipoute/personnages.js';
import { JEUX, dessinerJeu, dessinerBravo, SORTIE, INDICE, ENCORE, RETOUR } from '../pipoute/jeux.js';
import { coiffureDe } from '../pipoute/jeux-rires.js';
import { loulou } from '../pipoute/loulous.js';
import { son } from '../pipoute/sons.js';
import { carre, ecrire, etoile, ligne, lueur, sur } from '../pipoute/jeux-outils.js';
import { onglets, ACTEUR, COINS, TAILLES, MOTS, TITRES, BRAVOS, BRAVOS_LOULOUS } from './liste.js';

const W = 960, H = 540;
const TUNING = { parPage: 8, vignette: 1.5, ouverture: 0.35 };
const ONGLETS = onglets(JEUX), TOUS = ONGLETS.flatMap(([, , ids]) => ids);
JEUX.cachecache.nom = 'Cache-cache dans la maison'; JEUX.cachette.nom = 'Cache-cache dans les buissons'; JEUX.spitolet.nom = 'Le Spitolet'; JEUX.spectacle.nom = 'Le grand spectacle';
JEUX.barbier.consigne = 'Choisis, puis touche Pipou. Il gardera sa coiffure !'; // ici, pas d'arbre

applyPalette({ bg: P.nuit, fg: P.creme, primary: P.miel, secondary: P.miel, accent: P.lueur, danger: P.rose, muted: P.canardFonce });
const view = createCanvas2D({ width: W, height: H }), { ctx } = view, ui = createUI();
input.bindPointer(view.canvas, view.toLocal);

const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const garde = objet(store.get('partie'));
const game = { mode: 'titre', t: 0, onglet: 0, page: 0, epreuve: null, choix: null, heros: garde.heros === 'harry' ? 'harry' : 'viggo', vus: objet(garde.vus), faits: objet(garde.faits), depuis: 0, dernier: -1 };
P.coiffure = coiffureDe(game.vus) ?? null;
const sauver = () => store.set('partie', { v: 1, heros: game.heros, vus: game.vus, faits: game.faits });

// ---------- Menu ----------
const CARTE = { x: 49, y: 124, w: 205, h: 172, dx: 219, dy: 182, vh: 115 };
const SURPRISE = { x: 742, y: 14, w: 170, h: 46 }, AVANT = { x: 330, y: 488, w: 70, h: 44 }, APRES = { x: 560, y: 488, w: 70, h: 44 };
const LO = (W - 98 - (ONGLETS.length - 1) * 8) / ONGLETS.length;
const boiteOnglet = (i) => ({ x: 49 + i * (LO + 8), y: 70, w: LO, h: 44 });
const boiteCarte = (k) => ({ x: CARTE.x + (k % 4) * CARTE.dx, y: CARTE.y + (k >> 2) * CARTE.dy, w: CARTE.w, h: CARTE.h });
const ids = () => ONGLETS[game.onglet][2].slice(game.page * TUNING.parPage, (game.page + 1) * TUNING.parPage);
const pages = () => Math.ceil(ONGLETS[game.onglet][2].length / TUNING.parPage);

/** Une vraie image du jeu, peinte une seule fois. Sur une fausse partie : ouvrir le menu ne change rien à la vraie. */
const vignettes = new Map();
function peindreVignette(id) {
  const j = JEUX[id], cv = document.createElement('canvas'), k = (CARTE.w * TUNING.vignette) / W, coiffure = P.coiffure;
  cv.width = Math.round(W * k); cv.height = Math.round(CARTE.vh * TUNING.vignette);
  const c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, H);
  c.scale(k, k); g.addColorStop(0, j.fond[0]); g.addColorStop(1, j.fond[1]); c.fillStyle = g; c.fillRect(0, 0, W, H);
  HEROS.dire = dire;
  c.save(); j.dessin(c, j.creer(false, { pages: [], brouillon: '' }, 0, {}, {}), 1.2); c.restore();
  HEROS.dire = null;
  P.coiffure = coiffure;
  vignettes.set(id, cv);
}
function majMenu() {
  const p = input.pointer;
  if (input.pressed('left')) tourner(-1);
  if (input.pressed('right')) tourner(1);
  if (!p.pressed || game.depuis < TUNING.ouverture) return;
  if (sur(p, SURPRISE)) { surprise(); return; }
  if (pages() > 1 && sur(p, AVANT)) { tourner(-1); return; }
  if (pages() > 1 && sur(p, APRES)) { tourner(1); return; }
  for (let i = 0; i < ONGLETS.length; i++) if (sur(p, boiteOnglet(i))) { game.onglet = i; game.page = 0; son.note(i); return; }
  const l = ids();
  for (let k = 0; k < l.length; k++) if (sur(p, boiteCarte(k))) { choisir(l[k]); return; }
}
function tourner(d) { const n = pages(); if (n < 2) return; game.page = (game.page + d + n) % n; son.page(); }
/** Un jeu jamais fait d'abord. */
function surprise() {
  const joue = (id) => game.faits[id] ?? 0, l = rng.shuffle(TOUS.filter((id) => id !== game.dernierJeu));
  choisir(l.reduce((a, b) => (joue(b) < joue(a) ? b : a)));
}

// ---------- Qui joue ? ----------
const NOMS = { viggo: 'Viggo', harry: 'Harry' }, frere = () => (game.heros === 'viggo' ? 'harry' : 'viggo');
const JOUEURS = [['viggo', { x: 150, y: 150, w: 310, h: 340 }, '#f0a060'], ['harry', { x: 500, y: 150, w: 310, h: 340 }, '#6ca0e0']];
function choisir(id) { game.choix = id; game.depuis = 0; son.page(); }
function majChoix() {
  const p = input.pointer, qui = input.pressed('left') ? 'viggo' : input.pressed('right') ? 'harry' : p.pressed && JOUEURS.find(([, b]) => sur(p, b))?.[0];
  if (game.depuis < TUNING.ouverture) return;
  if (p.pressed && sur(p, SORTIE)) { game.choix = null; game.depuis = 0; son.page(); return; }
  if (!qui) return;
  const id = game.choix; game.heros = qui; game.choix = null; sauver(); son.voix(qui === 'viggo' ? 'viggo' : 'harry'); lancer(id);
}
const acteur = () => ACTEUR.includes(game.epreuve?.id);
function dire(s) {
  if (typeof s !== 'string') return s;
  const nom = NOMS[game.heros]; let q = MOTS[s] ?? s;
  // Un prénom seul est une étiquette (les lits de la chambre) : il ne change pas
  if (acteur()) q = q.replace('Maman', 'Pipoute');
  else if (game.epreuve && !(game.epreuve.id === 'cachecache' && NOMS[q.toLowerCase()])) q = q.replace(/MAMAN|Maman|Pipoute(?! ont)|Viggo|Harry/g, (m) => (m === 'MAMAN' ? nom.toUpperCase() : m === 'Maman' || m === 'Pipoute' ? nom : m === nom ? 'Pipoute' : m)).replace('Pipoute ? Tu es là ? … Il a', 'Pipoute ? Tu es là ? … Elle a').replace('Pipoute est parti ', 'Pipoute est partie ');
  return q.replaceAll('{nom}', nom).replaceAll('{frere}', NOMS[frere()]);
}
const tailles = () => TAILLES[game.epreuve?.id] ?? [1.14, 0.82];
/** Faire f avec les vrais personnages, sans échange. */
function sansEchange(f) { const { dessin, qui } = HEROS; HEROS.dessin = HEROS.qui = null; f(); HEROS.dessin = dessin; HEROS.qui = qui; }
/** Pipoute, là où le jeu dessine le loulou choisi. */
HEROS.garcon = (c, x, y, s, joie, d) => sansEchange(() => dessinerPipoute(c, x, y, s * tailles()[1], game.t, joie ? 'salut' : 'repos', { regard: d }));
const voix = son.voix;
son.voix = (q) => voix.call(son, acteur() ? q : game.epreuve && q === game.heros ? 'pipoute' : game.epreuve && q === 'pipoute' ? game.heros : q);
let herosVu = false; // dessiné dans cette image ?
/** Le loulou choisi, à la place de Pipoute : mêmes pieds, même côté. */
const dessinerHeros = (...a) => { herosVu = true; sansEchange(() => peindreHeros(...a)); };
function peindreHeros(c, x, y, s, t, pose, o = {}) {
  const d = (o.regard ?? 0) < 0 || o.miroir ? -1 : 1, joie = pose !== 'repos' && pose !== 'marche';
  if (pose !== 'balai') { loulou(c, game.heros, x, y - (pose === 'salut' ? Math.abs(Math.sin(t * 5)) * 8 * s : 0), s * tailles()[0], joie, d); return; }
  c.save(); c.translate(x, y); c.scale(s, s); c.translate(0, -34 + Math.sin(t * 2.4) * 6); c.rotate(-0.06 + Math.sin(t * 1.7) * 0.03);
  if (o.loupSurBalai) dessinerLoup(c, -58, -46, 0.62, t, 'joie', { sansOmbre: true });
  balai(c, 0, -52, -0.03); loulou(c, game.heros, 30, -44, 0.92, true, 1); c.restore();
}
/** Le frère regarde. À l'autre place : le héros s'il n'est pas déjà dans le jeu, sinon Pipoute. */
function spectateurs(c, q, t) {
  const vu = herosVu;
  sansEchange(() => q.forEach(([x, y, s], i) => { const saut = Math.abs(Math.sin(t * 2 + i * 1.7)) * 3; if (i || !vu) loulou(c, i ? frere() : game.heros, x, y - saut, s, (t + 3) % 7 < 1.4, x < 480 ? 1 : -1); else dessinerPipoute(c, x, y - saut, s * 0.86, t, 'repos', { regard: x < 480 ? 1 : -1 }); }));
}
function badge(c, { x, y, r }) {
  c.save(); c.beginPath(); c.arc(x, y, r + 4, 0, 7); c.fillStyle = JOUEURS.find(([q]) => q === game.heros)[2]; c.fill(); c.clip(); sansEchange(() => loulou(c, game.heros, x, y + 62, 0.46, false, 1)); c.restore();
  c.beginPath(); c.arc(x, y, r + 4, 0, 7); c.lineWidth = 4; c.strokeStyle = P.miel; c.stroke();
}

// ---------- Un petit jeu ----------
const effets = {
  eclat: (x, y, n) => fx2d.burst({ x, y, count: n, speed: [40, 220], life: [0.5, 1.2], size: [3, 8], colors: [P.miel, P.creme, P.lueur, P.rose], gravity: 60 }),
  mot: (x, y, s) => fx2d.text(clamp(x, 150, 810), y, dire(s), { color: P.miel, size: 30, rise: 26, life: 1.8 }),
};
function lancer(id) {
  game.dernierJeu = id; HEROS.joueur = game.heros;
  game.epreuve = { id, s: JEUX[id].creer(false, { pages: [], brouillon: '' }, 0, game.vus, game.faits), gain: null, finT: 0, titre: '', loulous: true, spectateurs, badge };
  son.filante();
}
function quitter() { game.epreuve = HEROS.joueur = null; game.depuis = 0; son.page(); sauver(); }
function gagner(e) {
  const n = (game.faits[e.id] = (game.faits[e.id] ?? 0) + 1), vus = TOUS.filter((id) => game.faits[id]).length, tous = Object.values(game.faits).reduce((a, b) => a + b, 0);
  e.titre = dire(fxRng.pick(TITRES));
  e.gain = [n > 1 ? `Réussi ${n} fois` : 'Une nouvelle étoile !', `${vus} étoile${vus > 1 ? 's' : ''} sur ${TOUS.length}`];
  e.motDe = tous % 3 ? 'loup' : 'loulous';
  const l = e.motDe === 'loup' ? BRAVOS : BRAVOS_LOULOUS;
  let k = fxRng.int(0, l.length - 1); if (k === game.dernier) k = (k + 1) % l.length;
  game.dernier = k; e.mot = l[k];
  son.lune(); effets.eclat(480, 200, 70);
  juice.after(0.35, () => { if (game.epreuve === e) son.voix(e.motDe === 'loup' ? 'loup' : 'harry'); });
  sauver();
}
function majJeu(dt) {
  const e = game.epreuve, p = input.pointer, j = JEUX[e.id], touche = (b) => p.pressed && sur(p, b);
  if (e.gain) {
    if ((e.finT += dt) < 0.6) return;
    if (touche(ENCORE)) lancer(e.id); else if (touche(RETOUR) || touche(SORTIE) || input.pressed('action')) quitter();
    return;
  }
  if (touche(SORTIE)) { quitter(); return; }
  if (j.indice && touche(INDICE)) { j.indice(e.s); son.note(4); return; }
  j.maj(e.s, dt, p, effets);
  if (e.s.fini) gagner(e);
}

function update(dt) {
  game.t += dt; game.depuis += dt;
  if (game.epreuve) majJeu(dt); else if (game.choix) majChoix(); else if (game.mode === 'menu') majMenu();
}

// ---------- Dessin ----------
const PASTILLES = Array.from({ length: 34 }, (_, i) => [(i * 137.5) % W, (i * 83.7) % H, 2 + (i % 3)]);
function fond() {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1f2b45'); g.addColorStop(1, '#3a3478'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (const [x, y, r] of PASTILLES) { ctx.globalAlpha = 0.25 + 0.25 * Math.sin(game.t * 1.5 + x); ctx.fillStyle = P.creme; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
}
function titre() {
  fond();
  ctx.fillStyle = '#2c4a3c'; ctx.beginPath(); ctx.ellipse(480, 600, 700, 130, 0, 0, 7); ctx.fill();
  const saut = (d) => Math.abs(Math.sin(game.t * 3 + d)) * 16;
  loulou(ctx, 'viggo', 290, 512 - saut(0), 0.95, true, 1); loulou(ctx, 'harry', 670, 512 - saut(1.4), 0.95, true, -1);
  dessinerLoup(ctx, 545, 516, 0.95, game.t, 'joie'); dessinerPipoute(ctx, 415, 512, 0.9, game.t, 'joie');
}
function menu() {
  fond();
  const vus = TOUS.filter((id) => game.faits[id]).length;
  ecrire(ctx, meta.title, 49, 38, 29, P.miel, 'left');
  etoile(ctx, 590, 37, 14, P.miel, Math.sin(game.t) * 0.1, 3); ecrire(ctx, `${vus} / ${TOUS.length}`, 614, 38, 20, P.creme, 'left');
  carre(ctx, SURPRISE.x, SURPRISE.y, SURPRISE.w, SURPRISE.h, 18, P.miel, P.encre, 3); ecrire(ctx, 'Surprise !', SURPRISE.x + SURPRISE.w / 2, SURPRISE.y + 24, 20, P.encre);
  ONGLETS.forEach(([nom, k], i) => { const b = boiteOnglet(i), a = i === game.onglet; ctx.globalAlpha = a ? 1 : 0.62; carre(ctx, b.x, b.y, b.w, b.h, 16, k, a ? P.creme : P.encre, a ? 4 : 3); ctx.globalAlpha = 1; ecrire(ctx, nom, b.x + b.w / 2, b.y + 23, 18, P.encre); });
  const l = ids(), neuf = l.find((id) => !vignettes.has(id));
  if (neuf) peindreVignette(neuf); // une par image : le menu reste fluide
  l.forEach((id, k) => {
    const b = boiteCarte(k), im = vignettes.get(id), nom = JEUX[id].nom;
    carre(ctx, b.x, b.y, b.w, b.h, 18, P.creme, P.encre, 4);
    ctx.save(); ctx.beginPath(); ctx.roundRect(b.x + 5, b.y + 5, b.w - 10, CARTE.vh - 4, 13); ctx.clip();
    if (im) ctx.drawImage(im, b.x, b.y, b.w, CARTE.vh); else { ctx.fillStyle = JEUX[id].fond[1]; ctx.fillRect(b.x, b.y, b.w, CARTE.vh); }
    ctx.restore();
    const m = nom.split(' '); let a = nom, z = '';
    if (nom.length > 20) { let n = 1, e = 99; for (let i = 1; i < m.length; i++) { const d = Math.abs(m.slice(0, i).join(' ').length * 2 - nom.length); if (d < e) { e = d; n = i; } } a = m.slice(0, n).join(' '); z = m.slice(n).join(' '); } // coupé au plus près du milieu
    ecrire(ctx, a, b.x + b.w / 2, b.y + (z ? 131 : 142), 15.5, P.encre); if (z) ecrire(ctx, z, b.x + b.w / 2, b.y + 151, 15.5, P.encre);
    if (game.faits[id]) etoile(ctx, b.x + b.w - 12, b.y + 12, 17, P.miel, 0.1, 3);
  });
  const n = pages();
  if (n > 1) {
    for (const [b, s] of [[AVANT, -1], [APRES, 1]]) { carre(ctx, b.x, b.y, b.w, b.h, 16, P.miel, P.encre, 3); const x = b.x + b.w / 2, y = b.y + b.h / 2; ligne(ctx, [[x - 5 * s, y - 10], [x + 6 * s, y], [x - 5 * s, y + 10]], P.encre, 5); }
    for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(480 + (i - (n - 1) / 2) * 26, 510, i === game.page ? 8 : 5, 0, 7); ctx.fillStyle = i === game.page ? P.miel : P.creme; ctx.fill(); }
  }
}
function choix() {
  fond();
  ecrire(ctx, 'Qui joue ?', 480, 62, 40, P.miel); ecrire(ctx, JEUX[game.choix].nom, 480, 112, 22, P.creme);
  for (const [q, b, k] of JOUEURS) {
    carre(ctx, b.x, b.y, b.w, b.h, 34, k, P.encre, 6); lueur(ctx, b.x + b.w / 2, b.y + 150, 130, 0.5);
    loulou(ctx, q, b.x + b.w / 2, b.y + 268 - Math.abs(Math.sin(game.t * 3 + (q === 'harry' ? 1.4 : 0))) * 12, 1.12, true, q === 'harry' ? -1 : 1);
    ecrire(ctx, NOMS[q], b.x + b.w / 2, b.y + 306, 34, P.encre);
  }
  carre(ctx, SORTIE.x, SORTIE.y, SORTIE.w, SORTIE.h, 16, 'rgba(43,30,58,0.7)', null); ligne(ctx, [[908, 27], [928, 47]], P.creme, 5); ligne(ctx, [[928, 27], [908, 47]], P.creme, 5);
}
/** Pendant un petit jeu seulement : les phrases changent, le héros prend la place de Pipoute, et elle la sienne. */
function jeuDuHeros(e) {
  HEROS.dire = dire; if (!acteur()) { HEROS.dessin = dessinerHeros; HEROS.qui = game.heros; }
  herosVu = false;
  dessinerJeu(ctx, e, game.t);
  HEROS.dire = HEROS.dessin = HEROS.qui = null;
  const m = COINS[e.id]; if (m && !e.gain) loulou(ctx, game.heros, m[0], m[1] - Math.abs(Math.sin(game.t * 2)) * 3, m[2], (game.t + 2) % 6 < 1.6, 1);
}
function render() {
  view.begin(P.nuit);
  if (game.epreuve) jeuDuHeros(game.epreuve); else if (game.choix) choix(); else if (game.mode === 'menu') menu(); else titre();
  fx2d.draw(ctx);
  if (game.epreuve) dessinerBravo(ctx, game.epreuve);
  ui.syncFlash();
}

const loop = startGame({
  update, render,
  state: () => ({ mode: game.mode, onglet: game.onglet, page: game.page, pages: pages(), jeux: ids(), total: TOUS.length, faits: game.faits, vus: game.vus, vignettes: vignettes.size, choix: game.choix, heros: game.heros, epreuve: game.epreuve && (params.test ? game.epreuve : game.epreuve.id) }),
  onPause(p) {
    if (p && game.epreuve) { quitter(); return; }
    if (p && game.choix) { game.choix = null; return; }
    if (game.mode !== 'menu') return;
    loop.pause(p);
    if (p) ui.show({ title: 'Pause', button: 'Reprendre', onClick: () => { loop.pause(false); ui.hide(); } }); else ui.hide();
  },
});
const ouvrir = () => { ui.hide(); game.mode = 'menu'; game.depuis = 0; };
ui.show({ title: meta.title, text: 'Choisis une image, et joue !', button: 'Jouer', onClick: ouvrir });
document.querySelector('.overlay').append(Object.assign(document.createElement('span'), { className: 'version-titre', textContent: `v${meta.version}` }));
if (params.test && params.get('screen') !== 'title') {
  ouvrir();
  game.onglet = clamp(+(params.get('onglet') ?? 0), 0, ONGLETS.length - 1); game.page = clamp(+(params.get('page') ?? 0), 0, pages() - 1);
  if (NOMS[params.get('heros')]) game.heros = params.get('heros');
  if (TOUS.includes(params.get('jeu'))) lancer(params.get('jeu'));
}
