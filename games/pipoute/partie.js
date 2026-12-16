// Toute la partie : état, récolte, achats, histoire, duo, sauvegarde. Aucun dessin ici.
import { input, juice, fx2d, rng, fxRng, params, store, clamp, damp, lerp, toggleMute } from '@kit/index.js';
import { P } from './personnages.js';
import { ET, GAUCHE, DROITE, SAISONS } from './decor.js';
import { ECO, ETAGES, prixNiveau, prixLune, prochainPalier, gainObjet, periodeAide, parSeconde, nouvelEtage, nombre } from './economie.js';
import { PROLOGUE, PROLOGUE_SUITE, CHAPITRES, RENCONTRE, EPILOGUE, CALINS } from './histoire.js';
import { son, berceuse, calmerSerie } from './sons.js';

// ---------- Réglages ----------
export const TUNING = {
  rayonCueillette: 36,    // distance doigt - objet
  echellePipoute: 0.42,
  echelleLoup: 0.5,
  vitessePipoute: 260,
  vitesseLoup: 230,
  vitesseBalai: 2.2,      // étages par seconde
  dureePousse: 1.5,
  repetition: [0.42, 0.13], // bouton maintenu : attente, puis cadence
  sauvegarde: 5,
};
export const W = 960, H = 540, SOL_ECRAN = 400;

// ---------- État ----------
export const game = {
  mode: 'titre',          // titre | jeu | envol | fin
  t: 0, duree: 0,
  lueurs: 0, lunes: 0,
  etages: [],             // { niveau, aide } : sauvegardé
  pieces: [],             // objets, aide : recréé
  pousse: 1,              // croissance de l'étage du haut, 0..1
  cam: 0, camCible: 0,
  calin: 0, calinPret: 0,
  dialogue: null,         // { lignes, i, lettres, fin }
  bandeau: null,          // { haut, bas, t, max }
  envol: 0, adopte: 0,    // animation de fin
  finT: 0,                // évite de passer l'écran de fin par accident
  compteur: 1,            // rebond du compteur
};
export const pip = { x: 230, f: 0, but: 230, vers: 1, marche: false, geste: 0, pose: 'panier' };
export const loup = { x: 335, vers: 1, marche: false, attente: 1, saut: 0, cible: null };
export const saison = () => SAISONS[game.lunes % SAISONS.length];
export const nbEtages = () => game.etages.length;
export const focus = () => clamp(Math.round(game.cam), 0, nbEtages());
export const ecranY = (f) => SOL_ECRAN + (game.cam - f) * ET; // y écran du sol de l'étage f
export const enVol = () => Math.abs(pip.f - focus()) > 0.02;
export const multiplicateur = () => (game.calin > 0 ? ECO.calin.gain : 1);
export const prixCime = () => (nbEtages() < ETAGES.length ? ETAGES[nbEtages()].pousse : prixLune(game.lunes));

// Branché par main.js : l'écran de fin et les images à repeindre.
export const liens = { carteFin() {}, nouvelleSaison() {}, cacherEcran() {} };

const nouvellePiece = (i) => ({ i, objets: [], apparition: 0.2, aide: { x: 480, y: -120, t: 0, cible: null }, scale: 1 });

// Placement par type : x écran, y au-dessus du sol (négatif).
function creerObjet(piece) {
  const type = ETAGES[piece.i].objet;
  const x = rng.range(206, 754);
  const o = { x, y: 0, bx: x, by: -rng.range(40, 135), but: x, f: rng.range(0, 6.28), age: 0, pris: false };
  if (type === 'champignon') o.by = -rng.range(16, 34);
  else if (type === 'bulle') o.by = -rng.range(60, 140);
  else if (type === 'fleur') o.by = rng.chance(0.5) ? -rng.range(26, 42) : -rng.range(110, 138);
  else if (type === 'etoile') o.by = -rng.range(50, 148);
  placer(o, type, 0);
  return o;
}
function placer(o, type, dt) {
  o.age += dt;
  const t = o.age + o.f;
  switch (type) {
    case 'champignon': o.y = o.by; break;
    case 'bulle': { const k = Math.min(1, o.age / 1.6); o.x = lerp(480, o.but, k * k) + Math.sin(t * 1.4) * 7; o.y = lerp(-76, o.by, Math.sin(k * 1.57)) + Math.sin(t * 2) * 5; break; }
    case 'fleur': o.x = o.bx + Math.sin(t * 1.5) * 2; o.y = o.by; break;
    case 'luciole': o.x = clamp(o.bx + Math.sin(t * 0.9) * 46, 200, 760); o.y = o.by + Math.sin(t * 1.7) * 18; break;
    case 'page': o.x = o.bx + Math.sin(t * 0.8) * 22; o.y = o.by + Math.sin(t * 1.6) * 8; break;
    case 'nuage': o.x = 480 + Math.sin(t * 0.25 + o.f) * 270; o.y = o.by + Math.sin(t) * 5; break;
    case 'etoile': o.y = o.by + Math.sin(t * 1.5) * 4; break;
    default: o.x = o.bx + Math.sin(t) * 14; o.y = -148 + ((o.age * 11 + o.f * 18) % 124);
  }
}

// ---------- Gains ----------
const confettis = (x, y, count, speed, colors, gravity = 0) => fx2d.burst({ x, y, count, speed, life: [0.5, 1.3], size: [3, 7], colors, gravity, shape: 'circle' });
function cueillir(piece, o, qui) {
  if (o.pris) return;
  o.pris = true;
  piece.objets.splice(piece.objets.indexOf(o), 1);
  const v = gainObjet(piece.i, game.etages[piece.i].niveau, game.lunes) * multiplicateur();
  game.lueurs += v;
  game.compteur = Math.min(1.16, game.compteur + 0.03);
  const main = qui === 'main';
  if (main) { son.cueille(); pip.geste = 0.6; pip.pose = 'panier'; }
  const y = ecranY(piece.i) + o.y;
  if (y < -20 || y > H + 20) return;
  fx2d.burst({ x: o.x, y, count: main ? 10 : 5, speed: [30, main ? 150 : 80], life: [0.3, 0.8], size: [2, 5], colors: [P.miel, P.creme, P.lueur], gravity: 40, shape: 'circle' });
  fx2d.text(o.x, y - 16, `+${nombre(v)}`, { color: main ? P.miel : P.creme, size: main ? 21 : 16, rise: 42, life: 0.8 });
}

// ---------- Achats ----------
export function acheterNiveau(i) {
  const e = game.etages[i], prix = prixNiveau(i, e.niveau);
  if (game.lueurs < prix) { son.refus(); return false; }
  const palier = prochainPalier(e.niveau);
  game.lueurs -= prix;
  e.niveau++;
  juice.punch(game.pieces[i], 'scale', 0.012, 0.3);
  pip.geste = 0.7; pip.pose = 'magie';
  if (e.niveau === palier) {
    son.palier();
    annoncer(`${ETAGES[i].nom} : niveau ${e.niveau}`, 'Récolte doublée !');
    confettis(480, ecranY(i) - 80, 50, [80, 380], [P.miel, P.rose, P.lueur, P.creme], 160);
  } else son.achat();
  confettis(886, ecranY(i) - 118, 10, [40, 160], [P.miel, P.creme]);
  return true;
}
export function acheterAide(i) {
  const e = game.etages[i];
  if (e.aide || game.lueurs < ETAGES[i].aide) { son.refus(); return false; }
  game.lueurs -= ETAGES[i].aide;
  e.aide = true;
  son.palier();
  pip.geste = 1; pip.pose = 'magie';
  annoncer(`${ETAGES[i].aideNom} prend vie !`, 'Cet étage se récolte tout seul');
  const a = game.pieces[i].aide;
  confettis(a.x, ecranY(i) + a.y, 40, [60, 300], [P.miel, P.lueur, P.creme]);
  return true;
}
export function acheterCime() {
  if (game.pousse < 1 || game.mode !== 'jeu') return false;
  if (game.lueurs < prixCime()) { son.refus(); return false; }
  game.lueurs -= prixCime();
  if (nbEtages() < ETAGES.length) pousser();
  else dialogue(RENCONTRE, envoler);
  return true;
}
function pousser() {
  const i = nbEtages();
  game.etages.push(nouvelEtage());
  game.pieces.push(nouvellePiece(i));
  game.pousse = 0;
  game.camCible = i;
  son.pousse();
  juice.shake(0.5, 7);
  juice.tween(game, { pousse: 1 }, TUNING.dureePousse, juice.ease.outBack, () => {
    game.pousse = 1;
    annoncer(`Chapitre ${i + 1}`, ETAGES[i].nom, 2.6);
    if (!game.lunes) juice.after(2.4, () => dialogue(CHAPITRES[i]));
    sauver();
  });
  const s = saison();
  for (let k = 0; k < 6; k++) juice.after(k * 0.2, () => confettis(fxRng.pick([170, 790]), fxRng.range(150, 420), 14, [40, 220], [s.base, s.clair, s.ombre], 120));
}
// X au clavier : l'achat le plus utile à l'étage regardé.
function meilleurAchat() {
  const i = focus();
  if (i >= nbEtages()) return acheterCime();
  return !game.etages[i].aide && game.lueurs >= ETAGES[i].aide ? acheterAide(i) : acheterNiveau(i);
}

// ---------- Histoire ----------
function dialogue(lignes, fin) {
  if (params.get('sanshistoire') !== null) { fin?.(); return; }
  game.dialogue = { lignes, i: 0, lettres: 0, fin };
}
function avancerDialogue() {
  const d = game.dialogue;
  if (d.lettres < d.lignes[d.i][1].length) { d.lettres = 999; return; }
  son.page();
  if (++d.i < d.lignes.length) { d.lettres = 0; return; }
  game.dialogue = null;
  d.fin?.();
}
function annoncer(haut, bas, t = 2) { game.bandeau = { haut, bas, t, max: t }; }

export function commencer() {
  liens.cacherEcran();
  game.mode = 'jeu';
  if (nbEtages()) absence();
  else dialogue(game.lunes ? PROLOGUE_SUITE : PROLOGUE, pousser);
}
let secondesAbsence = 0;
function absence() {
  const gain = parSeconde(game.etages, game.lunes) * Math.min(secondesAbsence, ECO.absenceMax) * ECO.absencePart;
  if (secondesAbsence < 60 || gain < 1) return;
  secondesAbsence = 0;
  game.lueurs += gain;
  dialogue([['loup', `Vous revoilà ! Pendant votre absence, les aides ont récolté ${nombre(gain)} lueurs.`]]);
}
// La fin : ils s'envolent vers la lune, elle rapetisse et rentre avec eux.
function envoler() {
  game.mode = 'envol';
  game.camCible = nbEtages();
  son.pousse();
  const { inOutCubic } = juice.ease;
  juice.tween(game, { envol: 1 }, 3, inOutCubic, () => {
    son.lune();
    juice.flash(P.creme, 0.9, 0.7);
    fx2d.burst({ x: 600, y: 150, count: 140, speed: [80, 560], life: [0.8, 2.4], size: [3, 9], colors: [P.miel, P.creme, P.rose, P.lueur], gravity: 60, shape: 'circle' });
    juice.tween(game, { adopte: 1 }, 2, inOutCubic, () => {
      juice.tween(game, { envol: 0 }, 2.4, inOutCubic, () => dialogue(EPILOGUE, () => { game.mode = 'fin'; game.finT = 0; liens.carteFin(); }));
    });
  });
}
export function replanter() {
  game.lunes++;
  Object.assign(game, { lueurs: 0, etages: [], pieces: [], pousse: 1, cam: 0, camCible: 0, envol: 0, adopte: 0, duree: 0, calin: 0, calinPret: 0 });
  pip.f = 0;
  loup.cible = null;
  liens.nouvelleSaison();
  fx2d.clear();
  commencer();
  sauver();
}

// ---------- Sauvegarde ----------
export function sauver() {
  if (params.test || game.mode === 'titre') return;
  // Pendant le final, l'argent de la lune est déjà dépensé : on garde la partie d'avant.
  if (game.mode !== 'jeu' || game.dialogue?.lignes === RENCONTRE) return;
  store.set('partie', { lueurs: game.lueurs, lunes: game.lunes, etages: game.etages, duree: game.duree, date: Date.now() });
}
export function charger() {
  if (params.test) {
    game.lunes = params.num('lunes', 0);
    game.lueurs = params.num('lueurs', 0);
    game.etages = Array.from({ length: Math.min(params.num('etages', 0), ETAGES.length) }, () => ({ niveau: params.num('niveau', 1), aide: params.get('aides') !== null }));
    secondesAbsence = params.num('absence', 0);
  } else {
    const s = store.get('partie');
    if (s) {
      Object.assign(game, { lueurs: s.lueurs, lunes: s.lunes, etages: s.etages, duree: s.duree });
      secondesAbsence = Math.max(0, (Date.now() - s.date) / 1000);
    }
  }
  game.pieces = game.etages.map((_, i) => nouvellePiece(i));
  game.cam = game.camCible = pip.f = Math.max(0, nbEtages() - 1);
}

// ---------- Doigt et souris ----------
export const BOUTON = { x: 826, w: 126, h: 62, niveau: -152, aide: -80 };
export const CIME = { x: 520, y: -152, w: 232, h: 84 };
export const FLECHES = [{ x: 42, y: 498, d: 1 }, { x: 102, y: 498, d: -1 }];
export const dans = (p, x, y, w, h) => p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h;
function boutonSous(p) {
  if (dans(p, 906, 6, 50, 46)) return { type: 'son' };
  for (const f of FLECHES) if (Math.hypot(p.x - f.x, p.y - f.y) < 30) return { type: 'fleche', d: f.d };
  const n = nbEtages();
  if (n && game.pousse >= 1 && dans(p, CIME.x, ecranY(n) + CIME.y, CIME.w, CIME.h)) return { type: 'cime' };
  for (let i = 0; i < n; i++) {
    const y = ecranY(i);
    if (dans(p, BOUTON.x, y + BOUTON.niveau, BOUTON.w, BOUTON.h)) return { type: 'niveau', i };
    if (!game.etages[i].aide && dans(p, BOUTON.x, y + BOUTON.aide, BOUTON.w, BOUTON.h)) return { type: 'aide', i };
  }
  return null;
}
export const defiler = (d) => { if (game.mode === 'jeu' && !game.dialogue) game.camCible = clamp(game.camCible + d, 0, nbEtages()); };
const etageVoisin = (d) => { game.camCible = clamp(Math.round(game.camCible) + d, 0, nbEtages()); son.page(); };
function appuyer(b) {
  if (b.type === 'son') { toggleMute(); son.page(); }
  if (b.type === 'fleche') etageVoisin(b.d);
  if (b.type === 'cime') acheterCime();
  if (b.type === 'niveau') acheterNiveau(b.i);
  if (b.type === 'aide') acheterAide(b.i);
}
const doigt = { bouton: null, t: 0, rep: 0, glisse: false, x: 0, y: 0, cam0: 0, y0: 0 };
function toucher(dt) {
  const p = input.pointer;
  if (p.pressed) {
    doigt.bouton = boutonSous(p);
    doigt.t = doigt.rep = 0;
    doigt.x = p.x; doigt.y = p.y;
    doigt.glisse = false;
    if (doigt.bouton) { appuyer(doigt.bouton); return; }
    if (game.calinPret <= 0 && !enVol() && pip.f < nbEtages() && Math.abs(p.x - loup.x) < 38 && Math.abs(p.y - (ecranY(pip.f) - 55)) < 58) faireCalin();
    doigt.glisse = p.x < GAUCHE - 10 || p.x > DROITE + 10 || focus() === nbEtages();
    doigt.cam0 = game.cam; doigt.y0 = p.y;
  }
  if (!p.down) return;
  if (doigt.bouton) {
    // Bouton « niveau » maintenu : achats à la chaîne
    if (doigt.bouton.type !== 'niveau' || (doigt.t += dt) < TUNING.repetition[0] || (doigt.rep -= dt) > 0) return;
    doigt.rep = TUNING.repetition[1];
    const b = boutonSous(p);
    if (b?.type === 'niveau' && b.i === doigt.bouton.i && game.lueurs >= prixNiveau(b.i, game.etages[b.i].niveau)) acheterNiveau(b.i);
    return;
  }
  if (doigt.glisse) { game.cam = game.camCible = clamp(doigt.cam0 + (p.y - doigt.y0) / ET, 0, nbEtages()); return; }
  // Cueillette : tout ce qui est près du trajet du doigt
  const dx = p.x - doigt.x, dy = p.y - doigt.y, l2 = dx * dx + dy * dy;
  for (const piece of game.pieces) {
    const base = ecranY(piece.i);
    if (base < 0 || base > H + ET) continue;
    for (let k = piece.objets.length - 1; k >= 0; k--) {
      const o = piece.objets[k], oy = base + o.y;
      const u = l2 ? clamp(((o.x - doigt.x) * dx + (oy - doigt.y) * dy) / l2, 0, 1) : 0;
      if (Math.hypot(o.x - doigt.x - dx * u, oy - doigt.y - dy * u) < TUNING.rayonCueillette) cueillir(piece, o, 'main');
    }
  }
  if (p.x > 200 && p.x < 760) pip.but = clamp(p.x - 50, 215, 700);
  doigt.x = p.x; doigt.y = p.y;
}
function cueilletteClavier() {
  const p = game.pieces[focus()];
  if (!p) { acheterCime(); return; }
  if (!p.objets.length) return;
  const o = p.objets.reduce((a, b) => (Math.abs(b.x - pip.x) < Math.abs(a.x - pip.x) ? b : a));
  pip.but = clamp(o.x - 40, 215, 700);
  cueillir(p, o, 'main');
}
function faireCalin() {
  game.calin = ECO.calin.duree;
  game.calinPret = ECO.calin.duree + ECO.calin.recharge;
  loup.cible = null;
  son.calin();
  const y = ecranY(pip.f);
  pip.but = clamp(loup.x - 62, 215, 700);
  fx2d.text(loup.x, y - 120, fxRng.pick(CALINS), { color: P.rose, size: 22, rise: 22, life: 2.2 });
  confettis(loup.x, y - 60, 24, [40, 200], [P.rose, P.creme], -40);
}

// ---------- Logique ----------
let sauveT = 0;
export function update(dt) {
  game.t += dt;
  calmerSerie(dt);
  game.compteur = damp(game.compteur, 1, 8, dt);
  if (game.bandeau && (game.bandeau.t -= dt) <= 0) game.bandeau = null;
  if (game.mode === 'titre') { if (input.pressed('action')) commencer(); return; }
  berceuse(dt);
  if (game.mode === 'fin') { if ((game.finT += dt) > 1.5 && input.pressed('action')) replanter(); return; }
  if (game.mode === 'jeu') game.duree += dt;

  const d = game.dialogue;
  if (d) {
    const avant = d.lettres | 0;
    d.lettres += dt * 42;
    if ((d.lettres | 0) !== avant && (d.lettres | 0) % 4 === 0 && d.lettres < d.lignes[d.i][1].length) son.voix(d.lignes[d.i][0]);
    if (input.pointer.pressed || input.pressed('action')) avancerDialogue();
  } else if (game.mode === 'jeu') {
    if (input.pressed('up')) etageVoisin(1);
    if (input.pressed('down')) etageVoisin(-1);
    if (input.pressed('action2')) meilleurAchat();
    if (input.pressed('action')) cueilletteClavier();
    toucher(dt);
  }
  game.cam = damp(game.cam, game.camCible, 5, dt);
  game.calin = Math.max(0, game.calin - dt);
  game.calinPret = Math.max(0, game.calinPret - dt);
  for (const p of game.pieces) majPiece(p, dt);
  majDuo(dt);
  if ((sauveT += dt) > TUNING.sauvegarde) { sauveT = 0; sauver(); }
}
function majPiece(p, dt) {
  if (game.pousse < 1 && p.i === nbEtages() - 1) return;
  const type = ETAGES[p.i].objet, e = game.etages[p.i];
  p.apparition -= dt;
  if (p.apparition <= 0) { p.apparition = ECO.pousseObjet; if (p.objets.length < ECO.maxObjets) p.objets.push(creerObjet(p)); }
  for (const o of p.objets) placer(o, type, dt);
  if (!e.aide) return;
  // L'aide rejoint un objet, puis le cueille pile au bout de sa période : récolte régulière.
  const a = p.aide, T = periodeAide(e.niveau);
  if (a.cible?.pris) a.cible = null;
  if (!a.cible) a.cible = p.objets.find((o) => o.age > 0.5 && o !== loup.cible) ?? null;
  a.t = Math.min(T, a.t + dt);
  const c = a.cible;
  a.x = damp(a.x, c ? c.x : 480, 4, dt);
  a.y = damp(a.y, (c ? c.y - 14 : -110) + Math.sin(game.t * 2.2 + p.i) * 5, 4, dt);
  if (c && a.t >= T) { a.t = 0; cueillir(p, c, 'aide'); a.cible = null; }
}
function majDuo(dt) {
  const but = focus();
  const ecart = but - pip.f;
  pip.geste = Math.max(0, pip.geste - dt);
  if (Math.abs(ecart) > 0.02) { // en balai, avec le loup à l'arrière
    pip.f += Math.sign(ecart) * Math.min(Math.abs(ecart), TUNING.vitesseBalai * dt * Math.max(1, Math.abs(ecart)));
    pip.marche = loup.marche = false;
    loup.x = clamp(pip.x + 95, 230, 745);
    loup.cible = null;
    return;
  }
  pip.f = but;
  const terrasse = but >= nbEtages();
  if (terrasse) { pip.but = nbEtages() ? 290 : 230; loup.cible = null; }
  else if (!pip.marche && Math.abs(loup.x - pip.x) < 60) pip.but = loup.x > 480 ? loup.x - 92 : loup.x + 92; // pas l'un sur l'autre
  const dx = pip.but - pip.x;
  pip.marche = Math.abs(dx) > 4;
  if (pip.marche) { pip.vers = Math.sign(dx); pip.x += pip.vers * Math.min(Math.abs(dx), TUNING.vitessePipoute * dt); }
  // Le loup cueille à l'étage où ils sont
  loup.saut = Math.max(0, loup.saut - dt);
  loup.attente -= dt;
  let lb = terrasse ? pip.but + 105 : loup.x;
  const piece = terrasse ? null : game.pieces[but];
  if (piece && game.calin < ECO.calin.duree - 2.5 && !game.dialogue) {
    if (loup.cible && (loup.cible.pris || !piece.objets.includes(loup.cible))) loup.cible = null;
    if (!loup.cible && loup.attente < 0.9) loup.cible = piece.objets.find((o) => o.age > 0.8 && o !== piece.aide.cible) ?? null;
    if (loup.cible) lb = clamp(loup.cible.x, 215, 745);
  }
  const ld = lb - loup.x;
  loup.marche = Math.abs(ld) > 6;
  if (loup.marche) { loup.vers = Math.sign(ld); loup.x += loup.vers * Math.min(Math.abs(ld), TUNING.vitesseLoup * dt); }
  else if (loup.cible && loup.attente <= 0) { cueillir(piece, loup.cible, 'loup'); loup.cible = null; loup.attente = ECO.periodeLoup; loup.saut = 0.45; }
}
