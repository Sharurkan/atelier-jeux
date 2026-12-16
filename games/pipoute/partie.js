// Toute la partie : état, récolte, achats, histoire, duo, sauvegarde. Aucun dessin ici.
import { input, juice, fx2d, rng, fxRng, params, store, clamp, damp, lerp, toggleMute } from '@kit/index.js';
import { P } from './personnages.js';
import { ET, GAUCHE, DROITE } from './decor.js';
import {
  ECO, PIECES, HABITANTS, CONSTELLATIONS, etage, debutMonde, tailleMonde, mondeDe, prixNiveau, prixLune, prochainPalier, gainObjet, periodeAide, recolteAide, parSeconde,
  nouvelEtage, prixConstellation, creerVoeu, nombre,
} from './economie.js';
import { PROLOGUE, CHAPITRES, RENCONTRE, EPILOGUE, CALINS } from './histoire.js';
import { monde, saison, retour, QUETE, RETOUR, FAMILLE, MERCIS, NB_SOEURS } from './mondes.js';
import { TIREES, voeuxPourTirage, carteSuivante } from './oracle.js';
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
  rayonFilante: 62,       // une étoile filante s'attrape de loin
  dureeFilante: 5.5,
  pluie: [8, 0.1, 18],    // pluie d'objets : durée, intervalle, nombre max
  finSerie: 0.8,          // secondes sans cueillir avant la fin d'une suite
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
  force: 1,               // multiplicateur permanent : lunes, constellations, album
  poussieres: 0,          // monnaie des constellations
  ciel: {},               // constellations : { id: niveau }
  album: {},              // trésors trouvés : { type de pièce: [normal, argenté, doré, arc-en-ciel] }
  oracle: [],             // cartes d'oracle tirées (celles des lunes viennent avec les lunes)
  voeux: [],              // trois vœux, toujours
  filante: null, prochaineFilante: 25,
  pluie: 0,               // pluie d'objets en cours (secondes)
  serie: 0, serieT: 0,    // cueillettes à la main enchaînées
  merci: null,            // { qui, texte, prix, t }
  menu: false,            // carnet ouvert
};
export const pip = { x: 230, f: 0, but: 230, vers: 1, marche: false, geste: 0, pose: 'panier' };
export const loup = { x: 335, vers: 1, marche: false, attente: 1, saut: 0, cible: null };
export const nbEtages = () => game.etages.length;
export const focus = () => clamp(Math.round(game.cam), 0, nbEtages());
export const ecranY = (f) => SOL_ECRAN + (game.cam - f) * ET; // y écran du sol de l'étage f
export const enVol = () => Math.abs(pip.f - focus()) > 0.02;
export const multiplicateur = () => (game.calin > 0 ? ECO.calin.gain : 1);
export const auPiedDeLaLune = () => nbEtages() === debutMonde(game.lunes + 1);
export const prixCime = () => (auPiedDeLaLune() ? prixLune(game.lunes) : etage(nbEtages()).pousse);
export const niveauCiel = (id) => game.ciel[id] ?? 0;
export const casesAlbum = () => { let n = 0; for (const t in game.album) for (const v of game.album[t]) if (v) n++; return n; };
// ---------- Oracle : un tirage tous les quelques vœux, une carte par lune ----------
export const nbCartes = () => game.oracle.length + Math.min(NB_SOEURS, game.lunes);
export const aCarte = (id) => (id.startsWith('lune') ? +id.slice(4) < game.lunes : game.oracle.includes(id));
export const tiragePret = () => game.oracle.length < TIREES.length && (game.exauces ?? 0) >= voeuxPourTirage(game.oracle.length + 1);
export const voeuxRestants = () => voeuxPourTirage(game.oracle.length + 1) - (game.exauces ?? 0);
export function tirerCarte() {
  if (!tiragePret()) return null;
  const id = carteSuivante(game.oracle.length + 1, game.oracle, rng);
  game.oracle.push(id);
  majForce();
  son.lune();
  sauver();
  return id;
}
export function majForce() {
  game.force = ECO.parLune ** game.lunes * 1.2 ** niveauCiel('lune') * (1 + ECO.album * casesAlbum()) * (1 + ECO.oracle * nbCartes());
}
export const dureeCalin = () => ECO.calin.duree + 3 * niveauCiel('coeur');

// Branché par main.js : l'écran de fin et les images à repeindre.
export const liens = { carteFin() {}, nouvelleSaison() {}, cacherEcran() {}, carnet() {} };

const nouvellePiece = (i) => ({ i, objets: [], apparition: 0.2, aide: { x: 480, y: -120, t: 0, cible: null }, scale: 1 });

// Un trésor, de temps en temps : attend sagement qu'on le cueille à la main.
function tirerRare() {
  const bonus = 1 + 0.2 * niveauCiel('trefle');
  for (let k = 3; k > 0; k--) if (rng.chance(bonus / ECO.rares[k].chance)) return k;
  return 0;
}
// Placement par type : x écran, y au-dessus du sol (négatif).
function creerObjet(piece) {
  const type = etage(piece.i).objet;
  const x = rng.range(206, 754);
  const o = { x, y: 0, bx: x, by: -rng.range(40, 135), but: x, f: rng.range(0, 6.28), age: 0, pris: false, rare: piece.objets.filter((q) => q.rare).length < 4 ? tirerRare() : 0 };
  if (type === 'champignon' || type === 'cristal') o.by = -rng.range(16, 34);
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
    case 'champignon': case 'cristal': o.y = o.by; break;
    case 'bulle': { const k = Math.min(1, o.age / 1.6); o.x = lerp(480, o.but, k * k) + Math.sin(t * 1.4) * 7; o.y = lerp(-76, o.by, Math.sin(k * 1.57)) + Math.sin(t * 2) * 5; break; }
    case 'fleur': case 'tasse': case 'biscuit': o.x = o.bx + Math.sin(t * 1.5) * 2; o.y = o.by; break;
    case 'luciole': case 'note': o.x = clamp(o.bx + Math.sin(t * 0.9) * 46, 200, 760); o.y = o.by + Math.sin(t * 1.7) * 18; break;
    case 'page': case 'reve': o.x = o.bx + Math.sin(t * 0.8) * 22; o.y = o.by + Math.sin(t * 1.6) * 8; break;
    case 'nuage': case 'poisson': o.x = 480 + Math.sin(t * 0.25 + o.f) * 270; o.y = o.by + Math.sin(t) * 5; break;
    case 'etoile': case 'pelote': o.y = o.by + Math.sin(t * 1.5) * 4; break;
    default: o.x = o.bx + Math.sin(t) * 14; o.y = -148 + ((o.age * 11 + o.f * 18) % 124);
  }
}

// ---------- Gains ----------
const confettis = (x, y, count, speed, colors, gravity = 0) => fx2d.burst({ x, y, count, speed, life: [0.5, 1.3], size: [3, 7], colors, gravity, shape: 'circle' });
function cueillir(piece, o, qui) {
  if (o.pris) return;
  o.pris = true;
  piece.objets.splice(piece.objets.indexOf(o), 1);
  const main = qui === 'main', type = etage(piece.i).type;
  let v = gainObjet(piece.i, game.etages[piece.i].niveau, game.force) * multiplicateur();
  if (main) v *= 1 + 0.5 * niveauCiel('main');
  if (o.rare) v *= ECO.rares[o.rare].gain;
  game.lueurs += v;
  game.compteur = Math.min(1.16, game.compteur + 0.03);
  const y = ecranY(piece.i) + o.y;
  if (main) {
    if (o.rare) tresor(type, o, y); else son.cueille();
    pip.geste = 0.6; pip.pose = 'panier';
    game.serie = game.serieT > 0 ? game.serie + 1 : 1;
    game.serieT = TUNING.finSerie;
    avancerVoeux('serie', game.serie, null, true);
  }
  if (qui !== 'aide') { noter(type, 0); avancerVoeux('objet', 1, type); }
  else if (niveauCiel('echo')) avancerVoeux('objet', 0.08 * niveauCiel('echo'), type);
  if (y < -20 || y > H + 20) return;
  fx2d.burst({ x: o.x, y, count: main ? 10 : 5, speed: [30, main ? 150 : 80], life: [0.3, 0.8], size: [2, 5], colors: [P.miel, P.creme, P.lueur], gravity: 40, shape: 'circle' });
  fx2d.text(o.x, y - 16, `+${nombre(v)}`, { color: main ? P.miel : P.creme, size: o.rare ? 30 : main ? 21 : 16, rise: 42, life: o.rare ? 1.6 : 0.8 });
}
// ---------- Album ----------
function noter(type, rare) {
  const c = (game.album[type] ??= [0, 0, 0, 0]);
  if (c[rare]++) return false;
  majForce();
  return true;
}
function tresor(type, o, y) {
  const r = ECO.rares[o.rare], p = PIECES[type];
  son.palier();
  confettis(o.x, y, 30 + o.rare * 20, [80, 420], [P.miel, P.rose, P.lueur, P.creme], 120);
  if (!noter(type, o.rare)) return;
  game.poussieres += r.poussieres;
  annoncer('Nouveau dans l\'album !', `${p.un} ${accorder(r.nom, p.f)} : +${r.poussieres} poussières`, 3);
}
export const accorder = (nom, f) => (f && nom !== 'arc-en-ciel' ? `${nom}e` : nom);

// ---------- Vœux ----------
function avancerVoeux(genre, n, type = null, remplace = false) {
  for (const v of game.voeux) {
    if (v.genre !== genre || v.fini || (genre === 'objet' && etage(v.etage).type !== type)) continue;
    v.fait = Math.min(v.but, remplace ? Math.max(v.fait, n) : v.fait + n);
    if (v.fait < v.but - 1e-6) continue;
    v.fini = true;
    game.poussieres += v.prix;
    const avant = tiragePret();
    game.exauces = (game.exauces ?? 0) + 1;
    if (!avant && tiragePret()) juice.after(1.2, () => annoncer('L\'oracle t\'appelle', 'Une carte t\'attend, tout en haut', 4));
    game.merci = { qui: v.qui, texte: MERCIS[v.mot % MERCIS.length], prix: v.prix, t: 3 };
    son.palier();
    confettis(74, 400, 26, [40, 240], [P.lueur, P.miel, P.rose]);
  }
}
export function completerVoeux() {
  game.voeux = game.voeux.filter((v) => !v.fini);
  while (game.voeux.length < 3) game.voeux.push(creerVoeu(rng, nbEtages(), game.lunes, game.voeux));
}
export function autreVoeu(k) {
  const v = game.voeux[k], reste = game.voeux.filter((x) => x !== v);
  game.voeux[k] = creerVoeu(rng, nbEtages(), game.lunes, [...reste, v]);
}
export const texteVoeu = (v) => ({
  objet: () => `Cueillir ${v.but} ${etage(v.etage).des}`, serie: () => `Cueillir ${v.but} objets d'affilée, sans pause`,
  filante: () => `Attraper ${v.but} étoiles filantes`, niveau: () => `Monter ${v.but} niveaux, où tu veux`, calin: () => 'Faire un câlin au loup',
})[v.genre]();

// ---------- Constellations ----------
export function acheterConstellation(id) {
  const c = CONSTELLATIONS.find((x) => x.id === id), n = niveauCiel(id), prix = prixConstellation(c, n);
  if (n >= c.max || game.poussieres < prix) { son.refus(); return false; }
  game.poussieres -= prix;
  game.ciel[id] = n + 1;
  majForce();
  son.lune();
  sauver();
  return true;
}
export const cielAchetable = () => CONSTELLATIONS.some((c) => niveauCiel(c.id) < c.max && game.poussieres >= prixConstellation(c, niveauCiel(c.id)));

// ---------- Étoiles filantes : une surprise, jamais une punition ----------
function majFilante(dt) {
  const f = game.filante;
  if (f) {
    f.t += dt;
    f.x += f.vx * dt;
    f.y = f.y0 + Math.sin(f.t * 1.4) * 30;
    if (f.t > TUNING.dureeFilante) game.filante = null;
    return;
  }
  if ((game.prochaineFilante -= dt) > 0) return;
  const sens = rng.sign();
  game.prochaineFilante = rng.range(...ECO.filante) / (1 + 0.1 * niveauCiel('comete'));
  game.filante = { x: sens > 0 ? -30 : 990, y: 0, y0: rng.range(120, 330), vx: (sens * 1040) / TUNING.dureeFilante, t: 0 };
  son.filante();
}
function attraperFilante() {
  const { x, y } = game.filante;
  game.filante = null;
  son.palier();
  confettis(x, y, 50, [80, 420], [P.miel, P.creme, P.lueur, P.rose]);
  avancerVoeux('filante', 1);
  const sorte = rng.int(0, 2);
  if (sorte === 0) {
    const n = Math.round(2 * (1 + game.lunes * 0.35));
    game.poussieres += n;
    annoncer('Étoile filante !', `+${n} poussières d'étoile`);
  } else if (sorte === 1 || !parSeconde(game.etages, game.force)) {
    game.pluie = TUNING.pluie[0];
    annoncer('Étoile filante !', 'Il pleut des trésors, cueille vite !');
  } else {
    const v = parSeconde(game.etages, game.force) * 45;
    game.lueurs += v;
    annoncer('Étoile filante !', `+${nombre(v)} lueurs`);
  }
}

// ---------- Achats ----------
export function acheterNiveau(i) {
  const e = game.etages[i], prix = prixNiveau(i, e.niveau);
  if (game.lueurs < prix) { son.refus(); return false; }
  const palier = prochainPalier(e.niveau);
  game.lueurs -= prix;
  e.niveau++;
  avancerVoeux('niveau', 1);
  juice.punch(game.pieces[i], 'scale', 0.012, 0.3);
  pip.geste = 0.7; pip.pose = 'magie';
  if (e.niveau === palier) {
    son.palier();
    annoncer(`${etage(i).nom} : niveau ${e.niveau}`, 'Récolte doublée !');
    confettis(480, ecranY(i) - 80, 50, [80, 380], [P.miel, P.rose, P.lueur, P.creme], 160);
  } else son.achat();
  confettis(886, ecranY(i) - 118, 10, [40, 160], [P.miel, P.creme]);
  return true;
}
export function acheterAide(i) {
  const e = game.etages[i];
  if (e.aide || game.lueurs < etage(i).aide) { son.refus(); return false; }
  game.lueurs -= etage(i).aide;
  e.aide = true;
  son.palier();
  pip.geste = 1; pip.pose = 'magie';
  annoncer(`${etage(i).aideNom} prend vie !`, 'Cet étage se récolte tout seul');
  const a = game.pieces[i].aide;
  confettis(a.x, ecranY(i) + a.y, 40, [60, 300], [P.miel, P.lueur, P.creme]);
  return true;
}
export function acheterCime() {
  if (game.pousse < 1 || game.mode !== 'jeu') return false;
  if (game.lueurs < prixCime()) { son.refus(); return false; }
  const lune = auPiedDeLaLune();
  game.lueurs -= prixCime();
  if (lune) { game.rencontre = true; dialogue(game.lunes ? monde(game.lunes).rencontre : RENCONTRE, envoler); } else pousser();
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
    const e = etage(i), m = monde(e.monde);
    if (!e.monde) annoncer(`Chapitre ${i + 1}`, e.nom, 2.6);
    else if (!e.rang) annoncer(`En route vers ${m.nom}`, e.nom, 2.6);
    else annoncer(`Étage ${i + 1}`, e.nom, 2);
    const lignes = !e.monde ? CHAPITRES[i] : !e.rang ? m.arrivee : e.rang === tailleMonde(e.monde) >> 1 ? m.milieu : null;
    if (lignes) juice.after(2.4, () => dialogue(lignes));
    sauver();
  });
  const s = saison(game.lunes);
  for (let k = 0; k < 6; k++) juice.after(k * 0.2, () => confettis(fxRng.pick([170, 790]), fxRng.range(150, 420), 14, [40, 220], [s.base, s.clair, s.ombre], 120));
}
// X au clavier : l'achat le plus utile à l'étage regardé.
function meilleurAchat() {
  const i = focus();
  if (i >= nbEtages()) return acheterCime();
  return !game.etages[i].aide && game.lueurs >= etage(i).aide ? acheterAide(i) : acheterNiveau(i);
}

// ---------- Histoire ----------
function dialogue(lignes, fin) {
  if (params.get('sanshistoire') !== null) { fin?.(); return; }
  game.filante = null;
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
  else dialogue(PROLOGUE, pousser);
  if (ancienne) { ancienne = false; dialogue(RETOUR); }
}
let secondesAbsence = 0, ancienne = false;
function absence() {
  const gain = parSeconde(game.etages, game.force) * Math.min(secondesAbsence, ECO.absenceMax) * (ECO.absencePart + 0.05 * niveauCiel('sommeil'));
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
      juice.tween(game, { envol: 0 }, 2.4, inOutCubic, () => dialogue(finDeLune(), () => { game.mode = 'fin'; game.finT = 0; liens.carteFin(); }));
    });
  });
}
function finDeLune() {
  if (!game.lunes) return [...EPILOGUE, ...QUETE];
  return game.lunes === NB_SOEURS - 1 ? FAMILLE : retour(game.lunes);
}
/** Après la carte de fin : l'arbre continue, rien n'est perdu. */
export function continuer() {
  game.lunes++;
  game.poussieres += 10 + game.lunes * 5;
  Object.assign(game, { envol: 0, adopte: 0, rencontre: false, mode: 'jeu' });
  loup.cible = null;
  majForce();
  liens.nouvelleSaison();
  liens.cacherEcran();
  sauver();
}

// ---------- Sauvegarde ----------
export function sauver() {
  if (params.test || game.mode === 'titre') return;
  // Pendant le final, l'argent de la lune est déjà dépensé : on garde la partie d'avant.
  if (game.mode !== 'jeu' || game.rencontre) return;
  const { lueurs, lunes, etages, duree, poussieres, ciel, album, voeux, exauces, oracle } = game;
  store.set('partie', { v: 2, lueurs, lunes, etages, duree, poussieres, ciel, album, voeux: voeux.filter((v) => !v.fini), exauces, oracle, date: Date.now() });
}
// Partie d'avant les 14 sœurs : l'arbre repartait de zéro après chaque lune. On rend tous les étages déjà montés.
function v2(s) {
  if (s.v === 2 || !s.lunes) return s;
  const lunes = Math.min(s.lunes, 3), n = debutMonde(lunes);
  ancienne = true;
  return { ...s, lunes, etages: Array.from({ length: n }, () => ({ niveau: 30, aide: true })), lueurs: etage(n).pousse * 0.5, poussieres: 15 * lunes };
}
export function charger() {
  if (params.test) {
    game.lunes = params.num('lunes', 0);
    game.lueurs = params.num('lueurs', 0);
    game.etages = Array.from({ length: debutMonde(game.lunes) + Math.min(params.num('etages', 0), tailleMonde(game.lunes)) }, () => ({ niveau: params.num('niveau', 1), aide: params.get('aides') !== null }));
    secondesAbsence = params.num('absence', 0);
    game.poussieres = params.num('poussieres', 0);
    game.exauces = params.num('exauces', 0);
    game.oracle = TIREES.slice(0, params.num('cartes', 0));
  } else {
    const s = store.get('partie');
    if (s) {
      const { date, v, ...reste } = v2(s);
      Object.assign(game, reste);
      secondesAbsence = Math.max(0, (Date.now() - s.date) / 1000);
    }
  }
  majForce();
  if (nbEtages()) completerVoeux();
  game.pieces = game.etages.map((_, i) => nouvellePiece(i));
  game.cam = game.camCible = pip.f = Math.max(0, nbEtages() - 1);
}

// ---------- Doigt et souris ----------
export const BOUTON = { x: 826, w: 126, h: 62, niveau: -152, aide: -80 };
export const CIME = { x: 520, y: -152, w: 232, h: 84 };
export const VOEUX = { x: 8, y: 354, w: 132, h: 108 };
export const FLECHES = [{ x: 42, y: 498, d: 1 }, { x: 102, y: 498, d: -1 }];
export const dans = (p, x, y, w, h) => p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h;
function boutonSous(p) {
  if (dans(p, 906, 6, 50, 46)) return { type: 'son' };
  if (dans(p, 856, 6, 50, 46)) return { type: 'carnet' };
  if (dans(p, 216, 4, 108, 44)) return { type: 'carnet', onglet: 'ciel' };
  if (dans(p, 750, 4, 104, 46)) return { type: 'carnet', onglet: 'oracle' };
  if (dans(p, 638, 4, 110, 44)) return { type: 'carnet', onglet: 'lunes' };
  if (dans(p, 330, 4, 300, 78)) return { type: 'sommet' };
  if (nbEtages() && dans(p, VOEUX.x, VOEUX.y, VOEUX.w, VOEUX.h)) return { type: 'carnet', onglet: 'voeux' };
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
  if (b.type === 'carnet') liens.carnet(b.onglet);
  if (b.type === 'sommet') { game.camCible = game.lueurs >= prixCime() ? nbEtages() : nbEtages() - 1; son.page(); }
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
    if ((doigt.bouton.type !== 'niveau' && doigt.bouton.type !== 'fleche') || (doigt.t += dt) < TUNING.repetition[0] || (doigt.rep -= dt) > 0) return;
    doigt.rep = TUNING.repetition[1];
    const b = boutonSous(p);
    if (b?.type === 'fleche') { etageVoisin(b.d); return; }
    if (b?.type === 'niveau' && b.i === doigt.bouton.i && game.lueurs >= prixNiveau(b.i, game.etages[b.i].niveau)) acheterNiveau(b.i);
    return;
  }
  if (doigt.glisse) { game.cam = game.camCible = clamp(doigt.cam0 + (p.y - doigt.y0) / ET, 0, nbEtages()); return; }
  // Cueillette : tout ce qui est près du trajet du doigt
  const dx = p.x - doigt.x, dy = p.y - doigt.y, l2 = dx * dx + dy * dy;
  const rayon = TUNING.rayonCueillette * (1 + 0.12 * niveauCiel('filet')), f = game.filante;
  if (f && Math.hypot(p.x - f.x, p.y - f.y) < TUNING.rayonFilante) attraperFilante();
  for (let i = Math.max(0, focus() - 2); i < Math.min(nbEtages(), focus() + 3); i++) {
    const piece = game.pieces[i];
    const base = ecranY(piece.i);
    if (base < 0 || base > H + ET) continue;
    for (let k = piece.objets.length - 1; k >= 0; k--) {
      const o = piece.objets[k], oy = base + o.y;
      const u = l2 ? clamp(((o.x - doigt.x) * dx + (oy - doigt.y) * dy) / l2, 0, 1) : 0;
      if (Math.hypot(o.x - doigt.x - dx * u, oy - doigt.y - dy * u) < rayon) cueillir(piece, o, 'main');
    }
  }
  if (p.x > 200 && p.x < 760) pip.but = clamp(p.x - 50, 215, 700);
  doigt.x = p.x; doigt.y = p.y;
}
function cueilletteClavier() {
  if (game.filante) { attraperFilante(); return; }
  const p = game.pieces[focus()];
  if (!p) { acheterCime(); return; }
  if (!p.objets.length) return;
  const o = p.objets.reduce((a, b) => (Math.abs(b.x - pip.x) < Math.abs(a.x - pip.x) ? b : a));
  pip.but = clamp(o.x - 40, 215, 700);
  cueillir(p, o, 'main');
}
function faireCalin() {
  game.calin = dureeCalin();
  game.calinPret = game.calin + ECO.calin.recharge / (1 + 0.1 * niveauCiel('coeur'));
  avancerVoeux('calin', 1);
  loup.cible = null;
  son.calin();
  const y = ecranY(pip.f);
  pip.but = clamp(loup.x - 62, 215, 700);
  fx2d.text(loup.x, y - 120, fxRng.pick(CALINS), { color: P.rose, size: 22, rise: 22, life: 2.2 });
  confettis(loup.x, y - 60, 24, [40, 200], [P.rose, P.creme], -40);
}

// ---------- Logique ----------
let sauveT = 0, gardeT = 0;
export function update(dt) {
  game.t += dt;
  calmerSerie(dt);
  game.compteur = damp(game.compteur, 1, 8, dt);
  if (game.bandeau && (game.bandeau.t -= dt) <= 0) game.bandeau = null;
  if (game.mode === 'titre') { if (input.pressed('action')) commencer(); return; }
  berceuse(dt);
  if (game.mode === 'fin') { if ((game.finT += dt) > 1.5 && input.pressed('action')) continuer(); return; }
  if (game.mode === 'jeu') game.duree += dt;

  const d = game.dialogue;
  if (d) {
    const avant = d.lettres | 0;
    d.lettres += dt * 42;
    if ((d.lettres | 0) !== avant && (d.lettres | 0) % 4 === 0 && d.lettres < d.lignes[d.i][1].length) son.voix(d.lignes[d.i][0]);
    if (input.pointer.pressed || input.pressed('action')) avancerDialogue();
  } else if (game.mode === 'jeu' && !game.menu) {
    if (input.pressed('up')) etageVoisin(1);
    if (input.pressed('down')) etageVoisin(-1);
    if (input.pressed('action2')) meilleurAchat();
    if (input.pressed('action')) cueilletteClavier();
    toucher(dt);
  }
  game.cam = damp(game.cam, game.camCible, 5, dt);
  game.calin = Math.max(0, game.calin - dt);
  game.calinPret = Math.max(0, game.calinPret - dt);
  game.pluie = Math.max(0, game.pluie - dt);
  if ((game.serieT -= dt) <= 0) game.serie = 0;
  if (game.merci && (game.merci.t -= dt) <= 0) { game.merci = null; completerVoeux(); }
  if (!game.voeux.length && nbEtages() && game.pousse === 1) completerVoeux();
  if (game.mode === 'jeu' && !d && !game.menu && nbEtages()) majFilante(dt);
  for (const p of game.pieces) if (Math.abs(p.i - game.cam) < 2.6) majPiece(p, dt); else recolteLointaine(p, dt);
  if ((gardeT += dt) > 1) { gardeT = 0; gardiennes(); }
  majDuo(dt);
  if ((sauveT += dt) > TUNING.sauvegarde) { sauveT = 0; sauver(); }
}
// Hors de l'écran : même récolte, sans objets à animer.
function recolteLointaine(p, dt) {
  const e = game.etages[p.i];
  if (!e.aide) return;
  game.lueurs += recolteAide(p.i, e, game.force) * multiplicateur() * dt;
  if (niveauCiel('echo')) avancerVoeux('objet', (0.08 * niveauCiel('echo') * dt) / periodeAide(e.niveau), etage(p.i).type);
}
// Les lunes décrochées s'occupent de leurs étages : niveaux et aides, quand ça ne coûte presque rien.
function gardiennes() {
  if (game.mode !== 'jeu') return;
  for (let i = debutMonde(game.lunes) - 1; i >= 0; i--) {
    const e = game.etages[i], bourse = game.lueurs * ECO.gardienne;
    if (!e.aide && etage(i).aide < bourse) { game.lueurs -= etage(i).aide; e.aide = true; }
    const prix = prixNiveau(i, e.niveau);
    if (prix < bourse) { game.lueurs -= prix; e.niveau++; }
  }
}
// Les trésors attendent sans prendre la place des autres (4 au plus par pièce).
function communs(p) { let n = 0, r = 0; for (const o of p.objets) if (o.rare && r < 4) r++; else n++; return n; }
function majPiece(p, dt) {
  if (game.pousse < 1 && p.i === nbEtages() - 1) return;
  const type = etage(p.i).objet, e = game.etages[p.i];
  p.apparition -= dt;
  if (p.apparition <= 0) { const pluie = game.pluie > 0 && p.i === focus(); p.apparition = pluie ? TUNING.pluie[1] : ECO.pousseObjet; if (communs(p) < (pluie ? TUNING.pluie[2] : ECO.maxObjets)) p.objets.push(creerObjet(p)); }
  for (const o of p.objets) placer(o, type, dt);
  if (!e.aide) return;
  // L'aide rejoint un objet, puis le cueille pile au bout de sa période : récolte régulière.
  const a = p.aide, T = periodeAide(e.niveau);
  if (a.cible?.pris) a.cible = null;
  if (!a.cible) a.cible = p.objets.find((o) => o.age > 0.5 && !o.rare && o !== loup.cible) ?? null;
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
  if (piece && game.calin < dureeCalin() - 2.5 && !game.dialogue) {
    if (loup.cible && (loup.cible.pris || !piece.objets.includes(loup.cible))) loup.cible = null;
    if (!loup.cible && loup.attente < 0.9) loup.cible = piece.objets.find((o) => o.age > 0.8 && !o.rare && o !== piece.aide.cible) ?? null;
    if (loup.cible) lb = clamp(loup.cible.x, 215, 745);
  }
  const ld = lb - loup.x;
  loup.marche = Math.abs(ld) > 6;
  if (loup.marche) { loup.vers = Math.sign(ld); loup.x += loup.vers * Math.min(Math.abs(ld), TUNING.vitesseLoup * dt); }
  else if (loup.cible && loup.attente <= 0) { cueillir(piece, loup.cible, 'loup'); loup.cible = null; loup.attente = ECO.periodeLoup / (1 + 0.2 * niveauCiel('loup')); loup.saut = 0.45; }
}
