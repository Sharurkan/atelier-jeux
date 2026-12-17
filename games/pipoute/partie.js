// Toute la partie : état, récolte, achats, histoire, duo, sauvegarde. Aucun dessin ici.
import { input, juice, fx2d, rng, fxRng, params, store, clamp, damp, lerp, toggleMute } from '@kit/index.js';
import { P } from './personnages.js';
import { coiffureDe } from './jeux-rires.js';
import { ET, GAUCHE, DROITE } from './decor.js';
import {
  ECO, PIECES, piece as pieceDe, evenement, ECO_NOEL, HABITANTS, CONSTELLATIONS, etage, voyage, rangDe, placerMer, TYPE_MER, debutMonde, tailleMonde, mondeDe, prixNiveau, prixNiveaux, niveauPossible, prixLune, prochainPalier, gainObjet, periodeAide, recolteAide, parSeconde,
  nouvelEtage, prixConstellation, creerVoeu, nombre,
} from './economie.js';
import { PROLOGUE, CHAPITRES, RENCONTRE, EPILOGUE, CALINS } from './histoire.js';
import { monde, saison, retour, QUETE, RETOUR, FAMILLE, NB_SOEURS } from './mondes.js';
import { TIREES, voeuxPourTirage, carteSuivante } from './oracle.js';
import { GLISSADE } from './mer.js';
import { QUETES, choixDe, amiChoisi, PROMENADES, TITRES_BRAVO, VEILLEE } from './aventures.js';
import { MERCIS, ACCUEILS, VISITEURS, DOUCEURS } from './paroles.js';
import { ARRIVEES, CHUCHOTIS, RETOUR_CALIN, COEUR_JEU, COEUR_VEILLEE } from './gros-calin.js';
import { ANNONCES } from './journal.js';
import { parJour } from './jours.js';
import { avancerBons } from './jeux-tendresse.js';
import { BRAVOS, BRAVOS_DE } from './bravos.js';
import { SCENES, BAVARDAGES, RIRES, TOURS, BRAVOS_LOULOUS, A_DEUX } from './loulous.js';
import { JEUX, SORTIE, INDICE, ENCORE, RETOUR as RETOUR_JEU } from './jeux.js';
import { regleDe, memoire, naitre, prendre, majRegle } from './regles.js';
import { DECOS, ROBES, CAPES } from './maison.js';
import { DUREE_PET } from './pets.js';
import { BETISES } from './betises.js';
import { PAGES_LIVRE, coder, rangLivre } from './jeux-livre.js';
import { MOTS, MISE_A_JOUR } from './motsdoux.js';
import { saisonNoel, anneeNoel, REGLE_NOEL, PROLOGUE_NOEL, CHAPITRES_NOEL, RENCONTRE_NOEL, FIN_NOEL } from './noel.js';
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
  porte: [35, 60],        // secondes entre deux portes mystère
  surprise: [90, 150],    // secondes entre deux visiteurs
  memoirePortes: 12,      // une porte ne redonne pas les N derniers petits jeux
  prout: [0.11, 0.4],     // en balai : un nuage et un bruit toutes les N secondes
  loulous: [90, 160],    // secondes entre deux venues de Viggo et Harry dans l'arbre
  loulousReste: [75, 110], // combien de temps ils restent
  bavardage: [12, 22],   // secondes entre deux de leurs bavardages
  betise: [45, 90],      // secondes de calme entre deux bêtises de Pipou
  plainte: [2.6, 300, 480], // « ça pue » : durée de la bulle, repos avant la suivante (de 5 à 8 minutes)
  douceur: [50, 85],     // secondes de calme entre deux mots doux de Pipou
  promenade: 90,          // durée d'une promenade du loup
  doree: [240, 420],      // secondes entre deux étoiles dorées tant qu'il reste un mot doux à trouver
  doreeApres: [600, 900], // ensuite : elles redonnent un mot déjà lu
  enveloppe: 0.4,         // chance que le loup rapporte une enveloppe (toujours la première fois)
  veillee: 1.25,          // récolte pendant la veillée
  finSerie: 0.8,          // secondes sans cueillir avant la fin d'une suite
  portail: [2.2, 3.6],    // Noël : changement de monde, puis fin de l'animation
  garcons: [4, 7],        // Noël : Viggo et Harry cueillent un objet toutes les N secondes
  cadeauNoel: 40,         // poussières offertes par le Père Noël
};
export const W = 960, H = 540, SOL_ECRAN = 400;

// ---------- État ----------
export const game = {
  mode: 'titre',          // titre | jeu | envol | fin | portail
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
  epreuve: null,          // petit jeu en cours { id, s, gain, finT }
  porte: null, visiteur: null, surprise: 70, prochainePorte: 25, // surprises : elles attendent, sans limite de temps
  cartes: [],             // cartes d'oracle gagnées, à montrer dès que c'est calme
  veillee: null,          // { t, mot, f }
  grosCalin: null,        // « j'ai besoin d'un câlin » : { t, serre, fin, scene, mots }. Tout le reste attend
  // Sauvegardé aussi :
  tirages: 0, faits: {}, recettes: {}, choix: {}, souvenirs: [], promenade: 0, corse: false, vitrail: null, vus: {},
  livre: { pages: [], brouillon: '' }, livres: [], // le livre pour enfants en cours, et ceux déjà finis { recit, titre, textes, pages }
  maison: { achats: {}, pieces: {}, robe: 0, cape: 0 },
  loulous: null,         // Viggo et Harry en visite { t, reste, scene, tour, part }
  parole: null,          // ce que dit un loulou { qui, texte, t }
  betise: null,          // bêtise de Pipou en cours { id, t, sens }
  pets: [], plainte: 0,   // petits prouts du balai, en étages ; bulle de Pipou, en secondes
  mots: [], doree: null, prochaineDoree: 120, enveloppe: false, // mots doux trouvés, étoile dorée { i, x, y, t }
  noel: false, fini: false, // dans le monde de Noël ? Père Noël rejoint ?
  portail: null,          // { t, fait } : passage d'un monde à l'autre
};
/** Viggo et Harry, présents à Noël. */
export const garcons = ['viggo', 'harry'].map((qui, k) => ({ qui, x: 500 + k * 80, vers: 1, marche: false, attente: 2 + k * 2, saut: 0, cible: null }));
let ailleurs = null; // le monde qui n'est pas à l'écran (l'arbre de lune quand on est à Noël, et l'inverse)
let saisonEnCours = saisonNoel();
/** Lunes décrochées et étages de l'arbre de lune, même vus depuis Noël. */
export const lunesEnTout = () => (game.noel ? ailleurs.lunes : game.lunes);
export const etagesArbre = () => (game.noel ? ailleurs.etages.length : game.etages.length);
export const boutonNoel = () => game.noel || (saisonEnCours && game.etages.length > 1 && game.vus.noel === anneeNoel());
export const tenueNoelOuverte = () => !!game.vus.noelFini;
export const noelVisible = () => saisonEnCours || game.noel || game.oracle.some((id) => id.startsWith('n_'));
export const pip = { x: 230, f: 0, but: 230, vers: 1, marche: false, geste: 0, pose: 'panier' };
export const loup = { x: 335, vers: 1, marche: false, attente: 1, saut: 0, cible: null };
export const nbEtages = () => game.etages.length;
// ---------- Hauteurs : l'arbre monte, la mer descend ----------
// Un étage a un numéro (l'ordre d'achat, celui des prix) et une hauteur (sa place). Les étages de la mer sont à -1, -2… sous les racines.
// game.cam, game.camCible, pip.f et focus() sont des hauteurs. ici() donne le numéro de l'étage regardé, ou -1.
const debMer = () => debutMonde(voyage.mer), nMer = () => tailleMonde(voyage.mer);
/** En train de descendre vers la lune de mer ? */
export const enMer = () => !game.noel && game.lunes === voyage.mer;
export const merOuverte = () => !game.noel && game.lunes >= voyage.mer;
export const merVue = () => lunesEnTout() >= voyage.mer;
export function hauteur(i) {
  if (game.noel || i < debMer()) return i;
  return i < debMer() + nMer() ? debMer() - 1 - i : i - nMer();
}
/** Où pousse le prochain étage (ou bien où attend la lune). */
export const hCime = () => (enMer() ? debMer() - 1 - nbEtages() : !game.noel && game.lunes > voyage.mer ? nbEtages() - nMer() : nbEtages());
export const hHaut = () => (enMer() ? debMer() : hCime());
export const hBas = () => (!merOuverte() ? 0 : enMer() ? hCime() : -nMer());
export function etageA(h) {
  if (h < 0 && !merOuverte()) return -1;
  const i = h < 0 ? debMer() - 1 - h : game.noel || h < debMer() ? h : h + nMer();
  return i < nbEtages() ? i : -1;
}
// Entre l'arbre et le lac, un peu d'air ; entre le dernier étage sous l'eau et le fond, de la place pour la lune.
export function place(h) {
  if (h >= 0) return h;
  return h - 0.8 * Math.min(1, -h) - (enMer() ? 0.9 * clamp(debMer() - nbEtages() + 1 - Math.min(1, game.pousse) - h, 0, 1) : 0);
}
export const focus = () => clamp(Math.round(game.cam), hBas(), hHaut());
export const ici = () => etageA(focus());
/** y écran du sol, à la hauteur h. */
export const ecranH = (h) => SOL_ECRAN + (place(game.cam) - place(h)) * ET;
/** y écran du sol de l'étage numéro i (ou du prochain). */
export const ecranY = (i) => ecranH(i >= nbEtages() ? hCime() : hauteur(i));
/** Va-et-vient entre l'arbre et le lac. */
export function plonger() {
  if (game.mode !== 'jeu' || game.pousse < 1 || game.dialogue) return;
  game.camCible = focus() < 0 ? (enMer() ? debMer() - 1 : hCime()) : enMer() ? (nbEtages() > debMer() ? hauteur(nbEtages() - 1) : hCime()) : -1;
  son.portail();
}
const rondMer = () => merOuverte();
export const rondVisible = (b) => (b.type === 'noel' ? boutonNoel() : b.type !== 'mer' || rondMer());
export const rondX = (b) => (b.type === 'noel' && rondMer() ? 42 : b.type === 'mer' && !boutonNoel() ? 72 : b.x);
export const enVol = () => Math.abs(pip.f - focus()) > 0.02;
export const multiplicateur = () => (game.calin > 0 ? ECO.calin.gain : 1) * (game.veillee ? TUNING.veillee : 1);
export const auPiedDeLaLune = () => nbEtages() === debutMonde(game.lunes + 1);
export const prixCime = () => (game.fini ? Infinity : auPiedDeLaLune() ? prixLune(game.lunes) : etage(nbEtages()).pousse);
// À Noël, les constellations aident moins : tout le monde a le temps de profiter du sapin.
export const niveauCiel = (id) => (game.noel ? Math.min(ECO_NOEL.palierCiel, game.ciel[id] ?? 0) : game.ciel[id] ?? 0);
export const casesAlbum = () => { let n = 0; for (const t in game.album) for (const v of game.album[t]) if (v) n++; return n; };
// ---------- Oracle : un tirage tous les quelques vœux, une carte par lune ----------
const compter = (noel) => { let n = 0; for (const id of game.oracle) if (id.startsWith('n_') === noel) n++; return n; };
export const nbTirees = () => compter(false);
export const nbCartesNoel = () => compter(true);
export const nbCartes = () => nbTirees() + Math.min(NB_SOEURS, lunesEnTout());
export const aCarte = (id) => (id.startsWith('lune') ? rangDe(id === 'lunemer' ? 'mer' : +id.slice(4)) < lunesEnTout() : game.oracle.includes(id));
export const tiragePret = () => nbTirees() < TIREES.length && (game.exauces ?? 0) >= voeuxPourTirage(game.tirages + 1);
export const voeuxRestants = () => voeuxPourTirage(game.tirages + 1) - (game.exauces ?? 0);
export function tirerCarte() {
  if (!tiragePret()) return null;
  const id = carteSuivante(++game.tirages, game.oracle, rng);
  game.oracle.push(id);
  majForce();
  son.lune();
  sauver();
  return id;
}
export function majForce() {
  if (game.noel) { game.force = 1.2 ** niveauCiel('lune') * (1 + ECO_NOEL.carte * nbCartesNoel()); return; }
  game.force = ECO.parLune ** game.lunes * 1.2 ** niveauCiel('lune') * (1 + ECO.album * casesAlbum()) * (1 + ECO.oracle * (nbCartes() + nbCartesNoel()));
}
// ---------- Quêtes : une carte d'oracle contre un petit détour ----------
export function fait(cle, n = 1) {
  game.faits[cle] = (game.faits[cle] ?? 0) + n;
  verifierQuetes();
}
function verifierQuetes() {
  for (const id in QUETES) {
    const q = QUETES[id];
    if ((game.faits[q.cle] ?? 0) < q.but || game.oracle.includes(id)) continue;
    game.oracle.push(id);
    game.cartes.push(id);
    majForce();
  }
}
export const dureeCalin = () => ECO.calin.duree + 3 * niveauCiel('coeur');

// Branché par main.js : l'écran de fin et les images à repeindre.
export const liens = { carteFin() {}, nouvelleSaison() {}, cacherEcran() {}, carnet() {}, montrerCarte() {}, inviter() {}, changerMonde() {}, montrerMot() {}, miseAJour() {} };

const nouvellePiece = (i) => ({ i, objets: [], apparition: 0.2, aide: { x: 480, y: -120, t: 0, cible: null }, scale: 1, magie: memoire() });
export const regle = (i) => (game.noel ? REGLE_NOEL : regleDe(etage(i).monde));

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
  if (type === 'champignon' || type === 'cristal' || type === 'cadeau' || type === 'coquillage' || type === 'phoque') o.by = -rng.range(16, 34);
  else if (type === 'chaussette') o.by = -rng.range(96, 142);
  else if (type === 'bulle') o.by = -rng.range(60, 140);
  else if (type === 'fleur') o.by = rng.chance(0.5) ? -rng.range(26, 42) : -rng.range(110, 138);
  else if (type === 'etoile') o.by = -rng.range(50, 148);
  naitre(regle(piece.i), o, piece);
  placer(o, type, 0);
  return o;
}
function placer(o, type, dt) {
  o.age += dt;
  if (o.attire) return; // il suit le doigt (monde des timides)
  const t = o.age + o.f;
  switch (type) {
    case 'phoque': o.x = o.bx + Math.sin(t * 0.7) * 10; o.y = o.by - Math.abs(Math.sin(t * 2.1)) * 4; break;
    case 'champignon': case 'cristal': case 'cadeau': case 'coquillage': o.y = o.by; break;
    case 'bulle': { const k = Math.min(1, o.age / 1.6); o.x = lerp(480, o.but, k * k) + Math.sin(t * 1.4) * 7; o.y = lerp(-76, o.by, Math.sin(k * 1.57)) + Math.sin(t * 2) * 5; break; }
    case 'fleur': case 'tasse': case 'biscuit': case 'chaussette': case 'chocolat': case 'epice': o.x = o.bx + Math.sin(t * 1.5) * 2; o.y = o.by; break;
    case 'luciole': case 'note': case 'grelot': case 'hippocampe': case 'pieuvre': o.x = clamp(o.bx + Math.sin(t * 0.9) * 46, 200, 760); o.y = o.by + Math.sin(t * 1.7) * 18; break;
    case 'page': case 'reve': case 'meduse': case 'perle': o.x = o.bx + Math.sin(t * 0.8) * 22; o.y = o.by + Math.sin(t * 1.6) * 8; break;
    case 'nuage': case 'poisson': case 'clown': case 'lanterne': o.x = 480 + Math.sin(t * 0.25 + o.f) * 270; o.y = o.by + Math.sin(t) * 5; break;
    case 'etoile': case 'pelote': case 'boule': case 'sucre': o.y = o.by + Math.sin(t * 1.5) * 4; break;
    default: o.x = o.bx + Math.sin(t) * 14; o.y = -148 + ((o.age * 11 + o.f * 18) % 124);
  }
}

// ---------- Gains ----------
const confettis = (x, y, count, speed, colors, gravity = 0) => fx2d.burst({ x, y, count, speed, life: [0.5, 1.3], size: [3, 7], colors, gravity, shape: 'circle' });
/** Le doigt touche un objet : la magie du monde décide de la suite. */
function toucherObjet(piece, o) {
  const k = prendre(regle(piece.i), o, piece, outils(piece));
  if (k) cueillir(piece, o, 'main', k);
}
function outils(piece) {
  return (piece.outils ??= {
    get t() { return game.t; },
    cueillir: (o) => cueillir(piece, o, 'main', 1.5),
    semer(n) { for (let i = 0; i < n; i++) piece.objets.push(creerObjet(piece)); },
    pluie(d) { game.pluie = d; },
    magie: (n = 1) => fait('regle', n),
    plusTard: (d, f) => juice.after(d, f),
    mot: (s) => fx2d.text(480, ecranY(piece.i) - 90, s, { color: P.creme, size: 30, rise: 30, life: 1.6 }),
  });
}
function cueillir(piece, o, qui, bonus = 1) {
  if (o.pris) return;
  o.pris = true;
  piece.objets.splice(piece.objets.indexOf(o), 1);
  const main = qui === 'main', type = etage(piece.i).type;
  let v = gainObjet(piece.i, game.etages[piece.i].niveau, game.force) * multiplicateur() * bonus;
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
  if (game.noel && qui !== 'aide') fait(`n_${etage(piece.i).objet}`);
  if (qui !== 'aide') { noter(type, 0); avancerVoeux('objet', 1, type); }
  else if (niveauCiel('echo')) avancerVoeux('objet', 0.08 * niveauCiel('echo'), type);
  if (y < -20 || y > H + 20 || game.epreuve || game.veillee) return;
  fx2d.burst({ x: o.x, y, count: main ? 10 : 5, speed: [30, main ? 150 : 80], life: [0.3, 0.8], size: [2, 5], colors: [P.miel, P.creme, P.lueur], gravity: 40, shape: 'circle' });
  fx2d.text(o.x, y - 16, `+${nombre(v)}`, { color: main ? P.miel : P.creme, size: o.rare ? 30 : main ? Math.min(34, 19 + bonus * 2) : 16, rise: 42, life: o.rare ? 1.6 : 0.8 });
}
// ---------- Album ----------
function noter(type, rare) {
  const c = (game.album[type] ??= [0, 0, 0, 0]);
  if (c[rare]++) return false;
  majForce();
  return true;
}
function tresor(type, o, y) {
  const r = ECO.rares[o.rare], p = pieceDe(type);
  son.palier();
  confettis(o.x, y, 30 + o.rare * 20, [80, 420], [P.miel, P.rose, P.lueur, P.creme], 120);
  if (!noter(type, o.rare)) return;
  game.poussieres += r.poussieres;
  annoncer('Nouveau dans l\'album !', `${p.un} ${accorder(r.nom, p.f)} : +${r.poussieres} poussières`, 3);
}
export const accorder = (nom, f) => (f && nom !== 'arc-en-ciel' ? `${nom}e` : nom);

// ---------- Vœux ----------
/** Chaque bête dit ses phrases à tour de rôle. */
function merciDe(qui) { const m = (game.vus.mercis ??= []), n = m[qui] ?? rng.int(0, MERCIS[qui].length - 1); m[qui] = (n + 1) % MERCIS[qui].length; return MERCIS[qui][n]; }
/** Les huit dernières bêtes venues, vœux et visites mêlés : elles laissent la place aux autres. */
const venues = () => (game.vus.venues ??= []);
function noterVenue(qui) { const l = venues(); l.push(qui); if (l.length > 8) l.shift(); }
function voeuNeuf(autres) { const v = creerVoeu(rng, nbEtages(), lunesEnTout(), autres, venues()); noterVenue(v.qui); return v; }
function avancerVoeux(genre, n, type = null, remplace = false) {
  for (const v of game.voeux) {
    if (v.genre !== genre || v.fini || (genre === 'objet' && etage(v.etage).type !== type)) continue;
    v.fait = Math.min(v.but, remplace ? Math.max(v.fait, n) : v.fait + n);
    if (v.fait < v.but - 1e-6) continue;
    v.fini = true;
    game.poussieres += v.prix;
    if (game.noel) fait('n_voeu');
    const avant = tiragePret();
    game.exauces = (game.exauces ?? 0) + 1;
    if (!avant && tiragePret()) juice.after(1.2, () => annoncer('L\'oracle t\'appelle', 'Une carte t\'attend, tout en haut', 4));
    game.merci = { qui: v.qui, texte: merciDe(v.qui), prix: v.prix, t: 3 };
    son.palier();
    confettis(74, 400, 26, [40, 240], [P.lueur, P.miel, P.rose]);
  }
}
export function completerVoeux() {
  game.voeux = game.voeux.filter((v) => !v.fini);
  while (game.voeux.length < 3) game.voeux.push(voeuNeuf(game.voeux));
}
export function autreVoeu(k) {
  const v = game.voeux[k], reste = game.voeux.filter((x) => x !== v);
  game.voeux[k] = voeuNeuf([...reste, v]);
}
export const texteVoeu = (v) => ({
  objet: () => `${etage(v.etage).type >= TYPE_MER ? 'Caresser' : 'Cueillir'} ${v.but} ${etage(v.etage).des}`, serie: () => `Cueillir ${v.but} objets d'affilée, sans pause`,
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
    const n = poussieresDe(2);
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
/** Autant de niveaux que la bourse le permet, sans dépasser le niveau 50. */
export function acheterMax(i) {
  const n = game.etages[i].niveau;
  return acheterNiveau(i, Math.max(n + 1, niveauPossible(i, n, game.lueurs)));
}
export function acheterNiveau(i, but = game.etages[i].niveau + 1) {
  const e = game.etages[i], prix = prixNiveaux(i, e.niveau, but);
  if (game.lueurs < prix) { son.refus(); return false; }
  const palier = prochainPalier(e.niveau);
  game.lueurs -= prix;
  avancerVoeux('niveau', but - e.niveau);
  e.niveau = but;
  juice.punch(game.pieces[i], 'scale', 0.012, 0.3);
  pip.geste = 0.7; pip.pose = 'magie';
  if (e.niveau >= palier) {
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
  if (game.pousse < 1 || game.mode !== 'jeu' || game.fini) return false;
  if (game.lueurs < prixCime()) { son.refus(); return false; }
  const lune = auPiedDeLaLune();
  game.lueurs -= prixCime();
  if (lune) { game.rencontre = true; game.promenade = 0; dialogue(game.noel ? RENCONTRE_NOEL : game.lunes ? monde(game.lunes).rencontre : RENCONTRE, envoler); } else pousser();
  return true;
}
let histoireEnVue = false; // un chapitre attend d'être raconté : on ne change pas de monde
function pousser() {
  const i = nbEtages();
  game.etages.push(nouvelEtage());
  game.pieces.push(nouvellePiece(i));
  game.pousse = 0;
  game.camCible = hauteur(i);
  son.pousse();
  juice.shake(0.5, 7);
  juice.tween(game, { pousse: 1 }, TUNING.dureePousse, juice.ease.outBack, () => {
    game.pousse = 1;
    const e = etage(i), m = monde(e.monde);
    if (game.noel) {
      game.faits.n_etage = Math.max(game.faits.n_etage ?? 0, i + 1);
      verifierQuetes();
      annoncer(`Étage ${i + 1} sur ${ECO_NOEL.etages}`, e.nom, 2.6);
    } else if (!e.monde) annoncer(`Chapitre ${i + 1}`, e.nom, 2.6);
    else if (!e.rang) { if (m.mer) game.vus.mer = 1; annoncer(`En route vers ${m.nom}`, e.nom, 2.6); } else if (m.mer) annoncer(`Profondeur ${e.rang + 1}`, e.nom, 2);
    else annoncer(`Étage ${i + 1}`, e.nom, 2);
    const lignes = game.noel ? CHAPITRES_NOEL[i] : !e.monde ? CHAPITRES[i] : !e.rang ? m.arrivee : e.rang === tailleMonde(e.monde) >> 1 ? m.milieu : null;
    if (lignes) histoireEnVue = true;
    if (lignes) juice.after(2.4, () => { histoireEnVue = false; dialogue(lignes, lignes === m.milieu ? () => proposerChoix(e.monde) : null); });
    sauver();
  });
  const s = saison(game.lunes);
  for (let k = 0; k < 6; k++) juice.after(k * 0.2, () => confettis(fxRng.pick([170, 790]), fxRng.range(150, 420), 14, [40, 220], [s.base, s.clair, s.ombre], 120));
}
// X au clavier : l'achat le plus utile à l'étage regardé.
function meilleurAchat() {
  const i = ici();
  if (i < 0) return focus() === hCime() && acheterCime();
  return !game.etages[i].aide && game.lueurs >= etage(i).aide ? acheterAide(i) : acheterNiveau(i);
}

// ---------- Histoire ----------
/** choix : deux [libellé, suite] proposés à la dernière phrase. direct : montré même avec ?sanshistoire. */
function dialogue(lignes, fin, choix = null, direct = false) {
  if (game.promenade > 0) game.promenade = 0.01; // le loup rentre pour ne rien rater
  if (!direct && params.get('sanshistoire') !== null) { fin?.(); return; }
  game.filante = null;
  game.dialogue = { lignes, i: 0, lettres: 0, fin, choix };
}
function avancerDialogue() {
  const d = game.dialogue;
  if (d.lettres < d.lignes[d.i][1].length) { d.lettres = 999; return; }
  if (d.choix && d.i === d.lignes.length - 1) return; // on attend sa réponse
  son.page();
  if (++d.i < d.lignes.length) { d.lettres = 0; return; }
  game.dialogue = null;
  d.fin?.();
}
function annoncer(haut, bas, t = 2) { game.bandeau = { haut, bas, t, max: t }; }

export const CHOIX_BOUTONS = [{ x: 186, y: 334, w: 286, h: 56 }, { x: 488, y: 334, w: 286, h: 56 }];
export const choixVisible = (d) => !!d?.choix && d.i === d.lignes.length - 1 && d.lettres >= d.lignes[d.i][1].length;
function repondre(k) {
  const suite = game.dialogue.choix[k][1];
  game.dialogue = null;
  son.achat();
  suite();
}

// ---------- Choix de l'histoire : un ami s'installe au milieu de chaque monde ----------
export const etageAmi = (m) => debutMonde(m) + (tailleMonde(m) >> 1);
export const amiDe = (i) => { const m = etage(i).monde, k = game.choix[m]; return k === undefined || i !== etageAmi(m) ? null : amiChoisi(m, k); };
function choixOublie() { for (let m = 1; m < NB_SOEURS; m++) if (game.choix[m] === undefined && etageAmi(m) < nbEtages()) return m; return 0; }
function proposerChoix(m) {
  const c = choixDe(m);
  if (!c || game.choix[m] !== undefined) return;
  const suite = (k) => () => { game.choix[m] = k + 2; const [, rep] = k ? c.b : c.a; dialogue([rep], () => { annoncer('Un ami s\'installe', HABITANTS[(k ? c.b : c.a)[2]], 3); fait('choix'); sauver(); }, null, true); };
  dialogue([c.q], null, [[c.a[0], suite(0)], [c.b[0], suite(1)]], true);
}

// ---------- Surprises : une porte mystère ou un visiteur, toujours facultatifs ----------
function majSurprises(dt) {
  if (nbEtages() < 2) return;
  if (!game.porte && (game.prochainePorte -= dt) <= 0) {
    game.prochainePorte = rng.range(...TUNING.porte);
    game.porte = { x: rng.pick([290, 400, 600]), t: game.t }; // jamais sous un visiteur
    son.filante();
    if (!game.vus.porte) { game.vus.porte = 1; annoncer('Une porte mystère !', 'Touche-la, si tu veux', 4); }
    return;
  }
  if (game.visiteur || (game.surprise -= dt) > 0) return;
  game.surprise = rng.range(...TUNING.surprise);
  const m = choixOublie();
  if (m) { game.visiteur = { qui: choixDe(m).a[2], choix: m, x: 690, t: game.t }; son.note(5); return; }
  // Une visite jamais vue d'abord, et pas une bête déjà là il y a peu
  let faites = (game.vus.visites ??= []);
  if (faites.length >= VISITEURS.length) faites = game.vus.visites = faites.slice(-12);
  const reste = VISITEURS.map((_, i) => i).filter((i) => !faites.includes(i)), neuves = reste.filter((i) => !venues().includes(VISITEURS[i][0]) && !game.voeux.some((v) => v.qui === VISITEURS[i][0]));
  const k = rng.pick(neuves.length ? neuves : reste);
  faites.push(k);
  noterVenue(VISITEURS[k][0]);
  game.visiteur = { qui: VISITEURS[k][0], k, x: 690, t: game.t };
  son.filante();
  if (!game.vus.visiteur) { game.vus.visiteur = 1; annoncer('De la visite !', 'Touche-le, si tu veux', 4); }
}
// ---------- Mots doux : une étoile dorée, ou l'enveloppe du loup ----------
function majDoree(dt) {
  if (game.doree || nbEtages() < 2 || (game.prochaineDoree -= dt) > 0) return;
  game.prochaineDoree = rng.range(...(game.mots.length < MOTS.length ? TUNING.doree : TUNING.doreeApres));
  // Accrochée au mur d'une pièce, elle attend sans limite de temps.
  game.doree = { i: ici() < 0 ? nbEtages() - 1 : ici(), x: rng.pick([290, 385, 590, 680]), y: -132, t: game.t };
  son.motDoux();
  if (!game.vus.doree) { game.vus.doree = 1; annoncer('Une étoile dorée !', 'Touche-la : elle cache quelque chose', 4); }
}
/** Un mot pas encore lu s'il en reste, sinon un déjà lu. de : 'etoile' | 'enveloppe'. */
function ouvrirMot(de) {
  const reste = MOTS.map((_, i) => i).filter((i) => !game.mots.includes(i)), k = rng.pick(reste.length ? reste : MOTS.map((_, i) => i));
  if (reste.length) game.mots.push(k);
  game.doree = null;
  game.enveloppe = false;
  son.motDoux();
  sauver();
  liens.montrerMot(k, de, reste.length > 0);
}
function ouvrirPorte() {
  game.porte = null;
  fait('porte');
  jeuSurprise();
}
const derniersJeux = [];
let portesAvantLivre = 2;
/** Un jeu peu joué d'abord, et jamais un des derniers ouverts : ça change à chaque fois. */
export function jeuSurprise() {
  // Le livre revient de temps en temps : une page toutes les quelques portes
  if (--portesAvantLivre <= 0) { portesAvantLivre = rng.int(4, 6); lancerJeu('livre'); return; }
  const jeux = rng.shuffle(Object.keys(JEUX).filter((id) => id !== 'livre' && !derniersJeux.includes(id))), joue = (id) => game.faits[id] ?? 0;
  lancerJeu(jeux.reduce((a, b) => (joue(b) < joue(a) ? b : a)));
}
function accueillir() {
  const v = game.visiteur;
  game.visiteur = null;
  if (v.choix) { proposerChoix(v.choix); return; }
  const [qui, question, a, b] = VISITEURS[v.k], hab = `hab${qui}`;
  const suite = ([, rep, cadeau]) => () => dialogue([[hab, rep]], () => { offrir(cadeau); fait('visite'); }, null, true);
  dialogue([[hab, question]], null, [[a[0], suite(a)], [b[0], suite(b)]], true);
}
const poussieresDe = (n) => Math.round(n * (1 + lunesEnTout() * 0.35));
const lueursDe = (s) => { const i = nbEtages() - 1; return Math.max(parSeconde(game.etages, game.force) * s, gainObjet(i, game.etages[i].niveau, game.force) * s * 0.4); };
function offrir(cadeau) {
  if (cadeau === 'lueurs') { const v = lueursDe(40); game.lueurs += v; annoncer('Merci pour l\'accueil !', `+${nombre(v)} lueurs`); }
  if (cadeau === 'poussieres') { const n = poussieresDe(3); game.poussieres += n; annoncer('Merci pour l\'accueil !', `+${n} poussières d'étoile`); }
  if (cadeau === 'pluie') { game.pluie = TUNING.pluie[0]; annoncer('Merci pour l\'accueil !', 'Il pleut des trésors'); }
  if (cadeau === 'calin') { game.calin = dureeCalin(); annoncer('Câlin général !', 'Récoltes doublées'); }
  son.palier();
}

/** Viggo et Harry racontent : une scène pas encore vue d'abord. */
function ecouterLoulous() {
  const k = game.loulous.scene, [lignes, a, b] = SCENES[k];
  game.loulous.scene = null;
  const suite = ([, rep, cadeau]) => () => dialogue(rep, () => { offrir(cadeau); fait('visite'); }, null, true);
  dialogue(lignes, null, [[a[0], suite(a)], [b[0], suite(b)]], true);
}
// ---------- Petits jeux ----------
const effets = {
  eclat: (x, y, n) => confettis(x, y, n, [40, 220], [P.miel, P.creme, P.lueur, P.rose], 60),
  mot: (x, y, s) => fx2d.text(clamp(x, 150, 810), y, s, { color: P.miel, size: 30, rise: 26, life: 1.8 }),
};
export function lancerJeu(id) {
  if (!nbEtages()) return;
  game.filante = null;
  game.bandeau = null;
  if (!derniersJeux.includes(id)) derniersJeux.push(id);
  if (derniersJeux.length > TUNING.memoirePortes) derniersJeux.shift();
  game.epreuve = { id, s: JEUX[id].creer(game.corse, game.livre, game.livres.length, game.vus, game.faits), gain: null, finT: 0, titre: '' };
  son.filante();
}
/** Une page finie entre tout de suite dans le livre, même si on ferme le jeu pendant la lecture. */
function rangerPage(e) {
  e.range = true;
  game.livre.pages.push(e.s.rendu);
  game.livre.brouillon = '';
  if (game.livre.pages.length >= PAGES_LIVRE) { game.livres.push({ recit: game.livres.length, titre: '', textes: [], pages: game.livre.pages }); game.livre = { pages: [], brouillon: '' }; }
  sauver();
}
/** Page commencée : elle attend, telle quelle. */
const garderBrouillon = () => { const e = game.epreuve; if (e?.id === 'livre' && !e.range) game.livre.brouillon = e.s.t.length ? coder(e.s) : ''; };
export function quitterJeu() { garderBrouillon(); game.epreuve = null; son.page(); sauver(); }
/** Le mot de Pipou : celui de ce jeu-là la première fois, sinon un mot pas encore entendu. */
function motBravo(id) {
  if (BRAVOS_DE[id] && (game.faits[id] === 1 || fxRng.chance(0.2))) return BRAVOS_DE[id];
  const dits = game.vus.bravos?.length < BRAVOS.length ? game.vus.bravos : (game.vus.bravos = (game.vus.bravos ?? []).slice(-10)), k = fxRng.pick(BRAVOS.map((_, i) => i).filter((i) => !dits.includes(i)));
  dits.push(k);
  return BRAVOS[k];
}
function gagnerJeu(e) {
  const n = poussieresDe((2 + JEUX[e.id].energie) * (game.corse ? 2 : 1)), v = lueursDe(game.corse ? 80 : 40);
  game.poussieres += n;
  game.lueurs += v;
  e.titre = fxRng.pick(TITRES_BRAVO);
  e.gain = [`+${n} poussières d'étoile`, `+${nombre(v)} lueurs`];
  son.lune();
  effets.eclat(480, 200, 70);
  if (e.id === 'vitrail') { game.vitrail = [...e.s.c]; e.gain[2] = 'Ton vitrail t\'attend dans l\'onglet Maison'; }
  if (e.id === 'livre') e.gain[2] = e.s.page === PAGES_LIVRE - 1 ? `Ton ${rangLivre(e.s.numero)} livre est dans l'onglet Coffre` : `Page ${e.s.page + 1} sur ${PAGES_LIVRE} de ton livre`;
  if (e.id === 'potion') { game.recettes[e.s.recette] = true; game.faits.recettes = Object.keys(game.recettes).length; }
  const avant = game.cartes.length;
  fait(e.id);
  e.motDe = A_DEUX.includes(e.id) ? 'loup' : (game.vus.gagnes = (game.vus.gagnes ?? 0) + 1) % 3 ? 'loup' : 'loulous';
  e.mot = e.motDe === 'loup' ? motBravo(e.id) : BRAVOS_LOULOUS[((game.vus.gagnes / 3) - 1) % BRAVOS_LOULOUS.length];
  juice.after(0.35, () => { if (game.epreuve === e) son.voix(e.motDe === 'loup' ? 'loup' : 'harry'); });
  if (game.cartes.length > avant) e.gain[2] = 'Et une carte pour ton oracle !';
  if (e.id !== 'bons') { const bon = avancerBons(game.vus, !e.gain[2]); if (bon) e.gain[2] = `Un bon gagné : ${bon.toLowerCase()} !`; }
  sauver();
}
function majEpreuve(dt) {
  const e = game.epreuve, p = input.pointer, j = JEUX[e.id], sur = (b) => p.pressed && dans(p, b.x, b.y, b.w, b.h);
  if (e.gain) {
    if ((e.finT += dt) < 0.6) return;
    if (sur(ENCORE)) lancerJeu(e.id); else if (sur(RETOUR_JEU) || sur(SORTIE) || input.pressed('action')) quitterJeu();
    return;
  }
  if (sur(SORTIE)) { quitterJeu(); return; }
  if (input.pointer.pressed && Math.hypot(input.pointer.x - COEUR_JEU.x, input.pointer.y - COEUR_JEU.y) < COEUR_JEU.r + 6) { grosCalin(); return; }
  if (j.indice && sur(INDICE)) { j.indice(e.s); son.note(4); return; }
  j.maj(e.s, dt, p, effets);
  if (e.s.editer) { e.s.editer = false; liens.editerCiel?.(); return; }
  if (e.id === 'livre' && e.s.rendu !== null && !e.range) rangerPage(e);
  if (e.s.fini) gagnerJeu(e);
}

// ---------- Promenade du loup ----------
export function partirEnPromenade() {
  if (game.promenade > 0 || !nbEtages()) return;
  game.promenade = TUNING.promenade;
  loup.cible = null;
  annoncer('Bonne promenade, mon loup !', 'Il revient tout seul', 3);
}
function rentrerDePromenade() {
  const reste = PROMENADES.map((_, i) => i).filter((i) => !game.souvenirs.includes(i));
  const k = reste.length ? rng.pick(reste) : rng.int(0, PROMENADES.length - 1), n = poussieresDe(3);
  if (reste.length) game.souvenirs.push(k);
  game.poussieres += n;
  loup.x = 720;
  const [titre, recit] = PROMENADES[k], lignes = [['loup', `Je suis rentré ! Regarde : ${titre[0].toLowerCase()}${titre.slice(1)}.`], ['loup', recit]];
  game.enveloppe = !game.vus.enveloppe || rng.chance(TUNING.enveloppe);
  if (game.enveloppe) { game.vus.enveloppe = 1; lignes.push(['loup', 'Et il y a aussi une enveloppe. C\'est ton nom dessus !']); }
  dialogue(lignes, () => { annoncer(titre, `+${n} poussières d'étoile`, 3); fait('promenade'); sauver(); if (game.enveloppe) ouvrirMot('enveloppe'); }, null, true);
}

// ---------- Veillée : rien à faire ----------
export function veiller() {
  if (!nbEtages() || game.pousse < 1) return;
  game.camCible = ici() < 0 ? hauteur(nbEtages() - 1) : focus();
  game.veillee = { t: 0, f: game.camCible, achat: 0, gain: game.lueurs };
  game.filante = game.bandeau = null;
}
function majVeillee(dt) {
  const v = game.veillee, p = input.pointer;
  const avant = v.t | 0;
  v.t += dt;
  if (p.pressed && Math.hypot(p.x - COEUR_VEILLEE.x, p.y - COEUR_VEILLEE.y) < COEUR_VEILLEE.r + 5) { grosCalin(); return; }
  if ((v.t | 0) !== avant) fait('veillee');
  game.camCible = v.f + Math.sin(v.t * 0.12) * 0.3;
  if ((p.pressed && v.t > 0.5 && dans(p, REVEIL.x, REVEIL.y, REVEIL.w, REVEIL.h)) || input.pressed('action')) { game.veillee = null; game.camCible = v.f; son.page(); sauver(); return; }
  if (p.down) { v.luciole = (v.luciole ?? 0) + dt; if (p.pressed || v.luciole > 0.09) { v.luciole = 0; fx2d.burst({ x: p.x, y: p.y, count: 2, speed: [8, 46], life: [1.2, 2.8], size: [2, 5], colors: [P.miel, P.lueur, P.creme], gravity: -16, shape: 'circle' }); } }
  if ((v.achat += dt) < 1.5) return;
  v.achat = 0; // le loup améliore un étage, sans vider la bourse
  for (let i = nbEtages() - 1; i >= Math.max(0, nbEtages() - 8); i--) {
    const e = game.etages[i], prix = e.aide ? prixNiveau(i, e.niveau) : etage(i).aide;
    if (prix > game.lueurs * 0.15) continue;
    game.lueurs -= prix;
    if (e.aide) e.niveau++; else e.aide = true;
    return;
  }
}
export const REVEIL = { x: 780, y: 14, w: 166, h: 50 };
export const motVeillee = (v) => VEILLEE[Math.floor(v.t / 12) % VEILLEE.length];

// ---------- Maison ----------
export const decoDe = (i, place) => game.maison.pieces[i]?.[place] ?? -1;
const prixDeco = (liste, cle, k) => (game.maison.achats[`${cle}${k}`] ? 0 : liste[k].prix);
export const prixMaison = (cle, k) => prixDeco(cle === 'robe' ? ROBES : cle === 'cape' ? CAPES : DECOS[cle], cle, k);
function payer(cle, k) {
  const prix = prixMaison(cle, k);
  if (game.poussieres < prix) { son.refus(); return false; }
  game.poussieres -= prix;
  game.maison.achats[`${cle}${k}`] = 1;
  son.achat();
  return true;
}
export function decorer(i, place, k) {
  if (k >= 0 && !payer(place, k)) return;
  (game.maison.pieces[i] ??= {})[place] = k;
  if (k >= 0) fait('deco');
  sauver();
}
export function decorerPartout(i) { for (let j = 0; j < nbEtages(); j++) game.maison.pieces[j] = { ...game.maison.pieces[i] }; son.palier(); sauver(); }
export function changerTenue(cle, k) { if (!payer(cle, k)) return; if (game.maison[cle] !== k) { game.maison[cle] = k; fait('tenue'); } sauver(); }

export function commencer() {
  liens.cacherEcran();
  game.mode = 'jeu';
  if (nbEtages()) absence();
  else dialogue(game.noel ? PROLOGUE_NOEL : PROLOGUE, pousser);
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
  game.camCible = hCime();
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
  if (game.noel) return FIN_NOEL;
  if (!game.lunes) return [...EPILOGUE, ...QUETE];
  const k = game.choix[game.lunes], ami = k === undefined ? -1 : amiChoisi(game.lunes, k);
  const lignes = game.lunes === NB_SOEURS - 1 ? FAMILLE : retour(game.lunes);
  return ami < 0 ? lignes : [...lignes, [`hab${ami}`, ACCUEILS[ami]]];
}
/** Après la carte de fin : l'arbre continue, rien n'est perdu. */
export function continuer() {
  if (game.noel) { finirNoel(); return; }
  game.lunes++;
  game.poussieres += 10 + game.lunes * 5;
  Object.assign(game, { envol: 0, adopte: 0, rencontre: false, mode: 'jeu' });
  loup.cible = null;
  majForce();
  if (enMer()) juice.after(0.8, () => { game.vus.mer = 1; game.camCible = hCime(); annoncer('Une voix monte du lac…', 'Cette fois, on descend !', 5); });
  else if (game.lunes === voyage.mer + 1) juice.after(0.8, () => { game.camCible = hCime(); annoncer('Retour dans l\'arbre', 'Le lac reste ouvert, en bas', 5); });
  liens.nouvelleSaison();
  liens.cacherEcran();
  sauver();
}

// ---------- Noël : un portail vers un sapin à part ----------
const MONDE = ['lueurs', 'lunes', 'etages', 'voeux', 'choix', 'duree'];
/** Ce qui appartient au monde affiché. Le reste (poussières, oracle, album, tenues…) se partage. */
function ranger() {
  const w = { decos: game.maison.pieces, date: Date.now() };
  for (const k of MONDE) w[k] = game[k];
  w.voeux = game.voeux.filter((v) => !v.fini);
  if (game.noel) { w.annee = game.annee; w.fini = game.fini; }
  return w;
}
const sapinNeuf = () => ({ lueurs: 0, lunes: 0, etages: [], voeux: [], choix: {}, duree: 0, decos: {}, annee: anneeNoel(), fini: false, date: Date.now() });
function poser(w, noel) {
  evenement.noel = game.noel = noel;
  for (const k of MONDE) game[k] = w[k];
  game.annee = w.annee;
  game.fini = noel && w.fini;
  game.maison.pieces = w.decos;
}
/** Prépare le monde affiché : pièces, vœux, place du duo. */
function installer() {
  P.coiffure = coiffureDe(game.vus); // la barbe faite au salon de coiffure
  majForce();
  if (nbEtages()) completerVoeux();
  game.pieces = game.etages.map((_, i) => nouvellePiece(i));
  game.cam = game.camCible = pip.f = nbEtages() ? hauteur(nbEtages() - 1) : 0;
  Object.assign(game, { pousse: 1, calin: 0, pluie: 0, serie: 0, pets: [], plainte: 0, betise: null, loulous: null, parole: null, merci: null, filante: null, porte: null, visiteur: null, doree: null });
  Object.assign(pip, { x: 230, but: 230, marche: false }); Object.assign(loup, { x: 335, marche: false, cible: null });
  garcons.forEach((g, k) => Object.assign(g, { x: 460 + k * 85, cible: null, marche: false }));
}
/** Le portail : le même bouton pour aller et revenir. */
export function prendrePortail() {
  if (game.mode !== 'jeu' || game.pousse < 1 || game.dialogue || game.promenade > 0 || histoireEnVue || (!game.noel && !saisonEnCours)) {
    if (game.promenade > 0) annoncer('On attend Pipou', 'Il rentre bientôt de promenade', 3);
    son.refus();
    return;
  }
  game.vus.noel = anneeNoel();
  sauver();
  Object.assign(game, { mode: 'portail', portail: { t: 0, fait: false }, bandeau: null, filante: null, porte: null, visiteur: null });
  son.portail();
}
function majPortail(dt) {
  const p = game.portail, [milieu, fin] = TUNING.portail;
  p.t += dt;
  if (!p.fait && p.t >= milieu) {
    p.fait = true;
    const avant = ranger(), noel = !game.noel, w = noel ? ailleurs ?? sapinNeuf() : ailleurs;
    poser(w, noel);
    ailleurs = avant;
    secondesAbsence = Math.max(0, (Date.now() - w.date) / 1000);
    installer();
    liens.changerMonde();
    if (noel) son.noel(); else son.lune();
  }
  if (!p.prout && p.t > 0.6) { p.prout = true; son.prout(); }
  if (p.t < fin) return;
  Object.assign(game, { portail: null, mode: 'jeu' });
  if (game.noel) fait('n_entree');
  sauver();
  if (nbEtages()) absence(); else dialogue(PROLOGUE_NOEL, pousser);
}
let glissade = false;  // des étages déjà montés sont maintenant sous l'eau : on le raconte une fois
function raconterGlissade() {
  glissade = false;
  game.vus.mer = 1;
  const m = voyage.mer;
  if (nbEtages() === debMer()) { game.camCible = hCime(); annoncer('Une voix monte du lac…', 'Cette fois, on descend !', 5); return; } // rien de monté encore : on montre le chemin
  game.camCible = -1;
  dialogue([...GLISSADE, ...monde(m).arrivee], () => { game.camCible = hauteur(nbEtages() - 1); if (etageAmi(m) < nbEtages()) proposerChoix(m); sauver(); });
}
let nouveaute = false; // première ouverture d'une partie déjà commencée, après une mise à jour
export function motLu() { game.vus.maj = MISE_A_JOUR.id; sauver(); }
const invitation = () => !game.noel && saisonEnCours && nbEtages() > 1 && game.vus.noel !== anneeNoel();
/** Réponse à l'invitation : le bouton reste ensuite à gauche. */
export function repondreInvitation(oui) {
  game.vus.noel = anneeNoel();
  sauver();
  if (oui) prendrePortail(); else annoncer('Quand tu veux !', 'Le bouton de Noël t\'attend à gauche', 4);
}
/** Le Père Noël est sur la terrasse : le sapin est fini, on peut y rester ou rentrer. */
function finirNoel() {
  game.fini = true;
  const n = poussieresDe(TUNING.cadeauNoel);
  game.poussieres += n;
  game.vus.noelFini = 1;
  Object.assign(game, { envol: 0, adopte: 0, rencontre: false, mode: 'jeu' });
  loup.cible = null;
  liens.cacherEcran();
  fait('n_haut');
  annoncer('Le cadeau du Père Noël', `+${n} poussières, et vos tenues de Noël à garder`, 5);
  sauver();
}

// ---------- Sauvegarde ----------
export function sauver() {
  if (params.test || game.mode === 'titre') return;
  // Pendant le final, l'argent de la lune est déjà dépensé : on garde la partie d'avant.
  if (game.mode !== 'jeu' || game.rencontre) return;
  garderBrouillon();
  const ici = ranger(), arbre = game.noel ? ailleurs : ici, { lueurs, lunes, etages, duree, voeux, choix } = arbre;
  const { poussieres, ciel, album, exauces, oracle, tirages, faits, recettes, souvenirs, mots, promenade, corse, vitrail, vus, maison, livre, livres } = game;
  // L'arbre de lune garde la même place qu'avant ; Noël est à côté. la : dans quel monde on s'est arrêté. depart : quand on a quitté l'arbre.
  store.set('partie', {
    v: 2, mer: voyage.mer, lueurs, lunes, etages, duree, poussieres, ciel, album, voeux, exauces, oracle, tirages, faits, recettes, choix, souvenirs, mots, promenade, corse, vitrail, vus, livre, livres, maison: { ...maison, pieces: arbre.decos },
    noel: game.noel ? ici : ailleurs, la: game.noel, depart: arbre.date, date: Date.now(),
  });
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
    placerMer(params.num('mer', 4));
    game.lueurs = params.num('lueurs', 0);
    game.etages = Array.from({ length: debutMonde(game.lunes) + Math.min(params.num('etages', 0), tailleMonde(game.lunes)) }, () => ({ niveau: params.num('niveau', 1), aide: params.get('aides') !== null }));
    nouveaute = params.get('maj') !== null;
    secondesAbsence = params.num('absence', 0);
    game.poussieres = params.num('poussieres', 0);
    game.exauces = params.num('exauces', 0);
    game.oracle = TIREES.slice(0, params.num('cartes', 0));
    game.tirages = game.oracle.length;
    game.corse = params.get('corse') !== null;
    game.surprise = params.num('surprise', 1e9);
    game.prochainePorte = params.num('porte', 1e9);
    game.prochaineDoree = params.num('doree', 1e9);
    game.mots = MOTS.map((_, i) => i).slice(0, params.num('mots', 0));
    if (params.get('noel') === 'dedans') { // l'arbre de lune à côté, et ces étages-là dans le sapin
      const noel = { ...ranger(), ...sapinNeuf(), lueurs: game.lueurs, etages: Array.from({ length: Math.min(params.num('etages', 0), ECO_NOEL.etages) }, () => ({ niveau: params.num('niveau', 1), aide: params.get('aides') !== null })), fini: params.get('fini') !== null };
      ailleurs = { ...ranger(), etages: Array.from({ length: debutMonde(game.lunes) + 2 }, nouvelEtage) };
      game.vus.noel = anneeNoel();
      if (noel.fini) game.vus.noelFini = 1;
      poser(noel, true);
    }
  } else {
    const s = store.get('partie');
    if (s) {
      const { date, v, noel, la, depart, mer, ...reste } = v2(s);
      // Partie d'avant la lune de mer : elle devient la prochaine lune (la 5e au plus tôt). Étages et niveaux ne bougent pas.
      placerMer(mer ?? Math.max(4, reste.lunes));
      if (mer === undefined && reste.choix) delete reste.choix[voyage.mer];
      glissade = reste.lunes === voyage.mer && !reste.vus?.mer;
      Object.assign(game, reste);
      if (reste.tirages === undefined) game.tirages = nbTirees(); // parties d'avant les quêtes
      ailleurs = noel?.annee === anneeNoel() ? noel : null; // un sapin neuf chaque année
      let vu = s.date;
      if (la && ailleurs && saisonEnCours) { const arbre = { ...ranger(), date: depart ?? date }; poser(ailleurs, true); ailleurs = arbre; } else if (la) vu = depart ?? date;
      secondesAbsence = Math.max(0, (Date.now() - vu) / 1000);
      nouveaute = (game.vus.maj ?? 0) < MISE_A_JOUR.id;
      if (game.promenade > 0) game.promenade = Math.max(0.01, game.promenade - secondesAbsence);
    } else game.vus.maj = MISE_A_JOUR.id; // une nouvelle partie n'a pas de mise à jour à fêter
  }
  installer();
}

// ---------- Doigt et souris ----------
export const BOUTON = { x: 826, w: 126, niveau: -176, hNiveau: 58, max: -112, hMax: 46, aide: -60, hAide: 56 };
export const CIME = { x: 520, y: -152, w: 232, h: 84 };
export const VOEUX = { x: 8, y: 354, w: 132, h: 108 };
export const FLECHES = [{ x: 42, y: 498, d: 1 }, { x: 102, y: 498, d: -1 }];
export const RONDS = [{ x: 42, y: 182, type: 'jeux' }, { x: 102, y: 182, type: 'veillee' }, { x: 72, y: 236, type: 'noel' }, { x: 102, y: 236, type: 'mer' }, { x: 162, y: 182, type: 'doux' }];
export const dans = (p, x, y, w, h) => p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h;
function boutonSous(p) {
  if (dans(p, 906, 6, 50, 46)) return { type: 'son' };
  if (maisonnetteVisible() && Math.hypot(p.x - MAISONNETTE.x, p.y - MAISONNETTE.y) < MAISONNETTE.r) return { type: 'fenetre' };
  if (dans(p, 856, 6, 50, 46)) return { type: 'carnet' };
  if (dans(p, 216, 4, 108, 44)) return { type: 'carnet', onglet: 'ciel' };
  if (dans(p, 750, 4, 104, 46)) return { type: 'carnet', onglet: 'oracle' };
  if (dans(p, 638, 4, 110, 44)) return { type: 'carnet', onglet: game.noel ? 'oracle' : 'lunes' };
  if (dans(p, 330, 4, 300, 78)) return { type: 'sommet' };
  if (nbEtages() && dans(p, VOEUX.x, VOEUX.y, VOEUX.w, VOEUX.h)) return { type: 'carnet', onglet: 'voeux' };
  if (nbEtages()) for (const b of RONDS) if (rondVisible(b) && Math.hypot(p.x - rondX(b), p.y - b.y) < 27) return { type: b.type };
  if (game.doree && Math.hypot(p.x - game.doree.x, p.y - ecranY(game.doree.i) - game.doree.y) < 42) return { type: 'doree' };
  const sol = ecranH(pip.f);
  if (!enVol() && ici() >= 0) {
    if (game.porte && dans(p, game.porte.x - 36, sol - 104, 72, 108)) return { type: 'porte' };
    if (game.visiteur && dans(p, game.visiteur.x - 40, sol - 130, 80, 134)) return { type: 'visiteur' };
    const L = game.loulous, v = garcons[0];
    if (L && L.scene !== null && L.t > 2.5 && !L.tour && !L.part && dans(p, v.x - 30, sol - 142, 60, 144)) return { type: 'loulous' };
  }
  for (const f of FLECHES) if (Math.hypot(p.x - f.x, p.y - f.y) < 30) return { type: 'fleche', d: f.d };
  const n = nbEtages();
  if (n && game.pousse >= 1 && dans(p, CIME.x, ecranY(n) + CIME.y, CIME.w, CIME.h)) return { type: 'cime' };
  for (let i = 0; i < n; i++) {
    const y = ecranY(i);
    if (dans(p, BOUTON.x, y + BOUTON.niveau, BOUTON.w, BOUTON.hNiveau)) return { type: 'niveau', i };
    if (dans(p, BOUTON.x, y + BOUTON.max, BOUTON.w, BOUTON.hMax)) return { type: 'max', i };
    if (!game.etages[i].aide && dans(p, BOUTON.x, y + BOUTON.aide, BOUTON.w, BOUTON.hAide)) return { type: 'aide', i };
  }
  return null;
}
export const defiler = (d) => { if (game.mode === 'jeu' && !game.dialogue) game.camCible = clamp(game.camCible + d, hBas(), hHaut()); };
const etageVoisin = (d) => { game.camCible = clamp(Math.round(game.camCible) + d, hBas(), hHaut()); son.page(); };
function appuyer(b) {
  if (b.type === 'son') { toggleMute(); son.page(); }
  if (b.type === 'fleche') etageVoisin(b.d);
  if (b.type === 'carnet') liens.carnet(b.onglet);
  if (b.type === 'sommet') { game.camCible = game.lueurs >= prixCime() ? hCime() : hauteur(nbEtages() - 1); son.page(); }
  if (b.type === 'jeux') liens.carnet('jeux');
  if (b.type === 'veillee') veiller();
  if (b.type === 'doux') grosCalin();
  if (b.type === 'fenetre') lancerJeu('fenetre');
  if (b.type === 'noel') prendrePortail();
  if (b.type === 'mer') plonger();
  if (b.type === 'doree') ouvrirMot('etoile');
  if (b.type === 'porte') ouvrirPorte();
  if (b.type === 'visiteur') accueillir();
  if (b.type === 'loulous') ecouterLoulous();
  if (b.type === 'cime') acheterCime();
  if (b.type === 'niveau') acheterNiveau(b.i);
  if (b.type === 'max') acheterMax(b.i);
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
    toucherLoulou(p);
    if (game.calinPret <= 0 && !game.promenade && !enVol() && ici() >= 0 && Math.abs(p.x - loup.x) < 38 && Math.abs(p.y - (ecranH(pip.f) - 55)) < 58) faireCalin();
    doigt.glisse = p.x < GAUCHE - 10 || p.x > DROITE + 10 || ici() < 0;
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
  if (doigt.glisse) { game.cam = game.camCible = clamp(doigt.cam0 + (p.y - doigt.y0) / ET, hBas(), hHaut()); return; }
  // Cueillette : tout ce qui est près du trajet du doigt
  const dx = p.x - doigt.x, dy = p.y - doigt.y, l2 = dx * dx + dy * dy;
  const rayon = TUNING.rayonCueillette * (1 + 0.12 * niveauCiel('filet')), f = game.filante;
  if (f && Math.hypot(p.x - f.x, p.y - f.y) < TUNING.rayonFilante) attraperFilante();
  for (let h = focus() - 2; h < focus() + 3; h++) {
    const piece = game.pieces[etageA(h)];
    if (!piece) continue;
    const base = ecranY(piece.i);
    if (base < 0 || base > H + ET) continue;
    for (let k = piece.objets.length - 1; k >= 0; k--) {
      const o = piece.objets[k];
      if (!o) continue;
      const oy = base + o.y;
      const u = l2 ? clamp(((o.x - doigt.x) * dx + (oy - doigt.y) * dy) / l2, 0, 1) : 0;
      if (Math.hypot(o.x - doigt.x - dx * u, oy - doigt.y - dy * u) < rayon) toucherObjet(piece, o);
    }
  }
  if (p.x > 200 && p.x < 760) pip.but = clamp(p.x - 50, 215, 700);
  doigt.x = p.x; doigt.y = p.y;
}
function cueilletteClavier() {
  if (game.filante) { attraperFilante(); return; }
  if (game.doree?.i === ici()) { ouvrirMot('etoile'); return; }
  const p = game.pieces[ici()];
  if (!p) { if (focus() === hCime()) acheterCime(); return; }
  if (!p.objets.length) return;
  const o = p.objets.reduce((a, b) => (Math.abs(b.x - pip.x) < Math.abs(a.x - pip.x) ? b : a));
  pip.but = clamp(o.x - 40, 215, 700);
  toucherObjet(p, o);
}
/** Le bouton cœur. Tout s'arrête ; les récoltes continuent, rien n'est perdu. */
export function grosCalin() {
  if (game.grosCalin || game.mode !== 'jeu') return;
  game.grosCalin = { t: 0, serre: 0, fin: 0, pouls: 0, scene: aTour('calins', ARRIVEES.length), mots: rng.shuffle(CHUCHOTIS.map((_, k) => k)) };
  game.bandeau = null;
  son.motDoux();
}
function majGrosCalin(dt) {
  const g = game.grosCalin, p = input.pointer, avant = g.t;
  g.t += dt;
  game.duree += dt;
  game.lueurs += parSeconde(game.etages, game.force) * dt;
  if (g.fin) { if ((g.fin += dt) > 0.5) { game.grosCalin = null; sauver(); } return; }
  for (const [quand, qui] of ARRIVEES[g.scene]) if (avant < quand && g.t >= quand) son.voix(qui);
  if (avant < 6.5 && g.t >= 6.5) son.calin();
  if ((p.pressed && g.t > 2 && dans(p, RETOUR_CALIN.x, RETOUR_CALIN.y, RETOUR_CALIN.w, RETOUR_CALIN.h)) || (g.t > 2 && input.pressed('action'))) { g.fin = 0.01; son.page(); return; }
  g.serre = clamp(g.serre + (p.down && g.t > 1 ? dt * 1.6 : -dt * 0.9), 0, 1);
  if ((g.pouls -= dt) <= 0 && g.t > 1) { g.pouls = 1.25; if (g.serre > 0.15) son.coeur(); }
}
function faireCalin() {
  game.betise = null;
  game.calin = dureeCalin();
  game.calinPret = game.calin + ECO.calin.recharge / (1 + 0.1 * niveauCiel('coeur'));
  avancerVoeux('calin', 1);
  if (game.noel) fait('n_calin');
  loup.cible = null;
  son.calin();
  const y = ecranH(pip.f);
  pip.but = clamp(loup.x - 62, 215, 700);
  fx2d.text(loup.x, y - 120, fxRng.pick(CALINS), { color: P.rose, size: 22, rise: 22, life: 2.2 });
  confettis(loup.x, y - 60, 24, [40, 200], [P.rose, P.creme], -40);
}

// ---------- Logique ----------
let sauveT = 0, gardeT = 0, enPromenade = false;
// La première fois dans un monde : une phrase pour sa magie.
function expliquerMagie() {
  const i = ici(), g = i >= 0 ? regle(i) : null;
  const cle = g?.cle ?? g?.id;
  if (!g || game.vus[cle] || game.bandeau || enVol()) return;
  game.vus[cle] = 1;
  annoncer(g.nom, g.mot, 5);
}
export function update(dt) {
  game.t += dt;
  calmerSerie(dt);
  game.compteur = damp(game.compteur, 1, 8, dt);
  if (game.bandeau && (game.bandeau.t -= dt) <= 0) game.bandeau = null;
  if (game.mode === 'titre') { if (input.pressed('action')) commencer(); return; }
  berceuse(dt);
  if (game.mode === 'portail') { majPortail(dt); return; }
  if (game.mode === 'fin') { if ((game.finT += dt) > 1.5 && input.pressed('action')) continuer(); return; }
  if (game.mode === 'jeu') game.duree += dt;

  if (game.grosCalin) { majGrosCalin(dt); return; }
  const d = game.dialogue;
  if (d) {
    const avant = d.lettres | 0;
    d.lettres += dt * 42;
    if ((d.lettres | 0) !== avant && (d.lettres | 0) % 4 === 0 && d.lettres < d.lignes[d.i][1].length) son.voix(d.lignes[d.i][0]);
    const k = !choixVisible(d) ? -1 : input.pointer.pressed ? CHOIX_BOUTONS.findIndex((b) => dans(input.pointer, b.x, b.y, b.w, b.h)) : input.pressed('action') ? 0 : input.pressed('action2') ? 1 : -1;
    if (k >= 0) repondre(k);
    else if (input.pointer.pressed || input.pressed('action')) avancerDialogue();
  } else if (game.epreuve) {
    if (!game.menu) majEpreuve(dt);
  } else if (game.veillee) majVeillee(dt);
  else if (game.mode === 'jeu' && !game.menu) {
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
  game.promenade = Math.max(0, game.promenade - dt);
  if (game.mode === 'jeu' && !game.dialogue && !game.menu && !game.epreuve && !game.veillee && nbEtages() && game.pousse === 1) {
    if (enPromenade && !game.promenade) { enPromenade = false; rentrerDePromenade(); }
    else if (nouveaute) { nouveaute = false; son.motDoux(); liens.miseAJour(); }
    else if (glissade && !game.noel) raconterGlissade();
    else if (game.cartes.length) liens.montrerCarte(game.cartes.shift());
    else if (invitation() && !histoireEnVue) liens.inviter();
    else { majFilante(dt); majSurprises(dt); majDoree(dt); expliquerMagie(); }
  }
  if (game.promenade > 0) enPromenade = true;
  for (const p of game.pieces) if (Math.abs(hauteur(p.i) - game.cam) < 2.6) majPiece(p, dt); else recolteLointaine(p, dt);
  if ((gardeT += dt) > 1) { gardeT = 0; gardiennes(); }
  majPets(dt);
  majDuo(dt);
  if ((sauveT += dt) > TUNING.sauvegarde) { sauveT = 0; saisonEnCours = saisonNoel(); sauver(); }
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
// Le doigt, vu depuis le sol de la pièce i. null s'il est ailleurs ou occupé.
const D_ICI = { x: 0, y: 0, down: false, pressed: false };
export function doigtDans(i) {
  const p = input.pointer, y = p.y - ecranY(i);
  if (game.dialogue || game.menu || game.epreuve || game.veillee || game.mode !== 'jeu' || doigt.bouton || doigt.glisse || p.x < GAUCHE || p.x > DROITE || y > 0 || y < -174) return null;
  D_ICI.x = p.x; D_ICI.y = y; D_ICI.down = p.down; D_ICI.pressed = p.pressed;
  return D_ICI;
}
function majPiece(p, dt) {
  if (game.pousse < 1 && p.i === nbEtages() - 1) return;
  const type = etage(p.i).objet, e = game.etages[p.i];
  p.apparition -= dt;
  if (p.apparition <= 0) { const pluie = game.pluie > 0 && p.i === ici(); p.apparition = pluie ? TUNING.pluie[1] : ECO.pousseObjet; if (communs(p) < (pluie ? TUNING.pluie[2] : ECO.maxObjets)) p.objets.push(creerObjet(p)); }
  for (const o of p.objets) placer(o, type, dt);
  if (regle(p.i) && Math.abs(hauteur(p.i) - game.cam) < 1.6) majRegle(regle(p.i), p, dt, doigtDans(p.i), outils(p));
  if (!e.aide) return;
  // L'aide rejoint un objet, puis le cueille pile au bout de sa période : récolte régulière.
  const a = p.aide, T = periodeAide(e.niveau);
  if (a.cible?.pris) a.cible = null;
  if (!a.cible) a.cible = p.objets.find((o) => o.age > 0.5 && !o.rare && !o.bloque && !o.attire && o !== loup.cible) ?? null;
  a.t = Math.min(T, a.t + dt);
  const c = a.cible;
  a.x = damp(a.x, c ? c.x : 480, 4, dt);
  a.y = damp(a.y, (c ? c.y - 14 : -110) + Math.sin(game.t * 2.2 + p.i) * 5, 4, dt);
  if (c && a.t >= T) { a.t = 0; cueillir(p, c, 'aide'); a.cible = null; }
}
// Viggo et Harry donnent un coup de main, à leur rythme. Sur la terrasse, ils encadrent le duo.
function majGarcons(dt, but, terrasse) {
  const piece = terrasse || game.veillee || game.dialogue ? null : game.pieces[but];
  const T = game.loulous?.tour;
  garcons.forEach((g, k) => {
    const autre = garcons[1 - k];
    g.saut = Math.max(0, g.saut - dt);
    g.attente -= dt;
    let b = g.x;
    if (terrasse) { b = nbEtages() ? (k ? 462 : 208) : 460 + k * 85; g.cible = null; } else if (game.veillee) { b = 590 + k * 75; g.cible = null; } else {
      if (g.cible && (!piece || g.cible.pris || !piece.objets.includes(g.cible))) g.cible = null;
      if (piece && !g.cible && g.attente < 1) g.cible = piece.objets.find((o) => o.age > 1 && !o.rare && !o.bloque && !o.attire && o !== piece.aide.cible && o !== loup.cible && o !== autre.cible) ?? null;
      if (g.cible) b = clamp(g.cible.x, 215, 745);
      else for (const v of [pip, loup, autre]) if (!v.marche && Math.abs(g.x - v.x) < 44) { b = g.x + (g.x >= v.x ? 60 : -60); if (b < 215 || b > 745) b = 480 + (g.x < 480 ? 60 : -60); break; } // pas l'un sur l'autre
    }
    if (T?.id === 'course') { const u = T.t * 300 + (k ? 70 : 0), l = 480; b = 235 + Math.abs((u % (2 * l)) - l); g.cible = null; }
    if (T?.id === 'pile' && k) { b = garcons[0].x; g.cible = null; }
    const d = b - g.x;
    g.marche = Math.abs(d) > 5;
    if (g.marche) { g.vers = Math.sign(d); g.x += g.vers * Math.min(Math.abs(d), (T ? 310 : 170) * dt); } else if (g.cible && g.attente <= 0) { cueillir(piece, g.cible, 'garcon'); g.cible = null; g.attente = rng.range(...TUNING.garcons); g.saut = 0.45; }
  });
}
// ---------- Viggo et Harry en visite : ils arrivent d'un coup de baguette, jouent, bavardent, et repartent ----------
let prochainsLoulous = params.num('loulous', params.test ? 1e9 : 25), bavarde = 6, dernierTour = '';
export const loulousLa = () => game.noel || !!game.loulous;
const dire = (qui, texte, t = 2.4) => { game.parole = { qui, texte, t }; son.voix(qui); };
const pouf = () => garcons.forEach((g) => confettis(g.x, ecranH(pip.f) - 50, 16, [30, 170], [P.miel, P.creme, P.lueur, P.rose], 30));
/** Suivant dans une liste, sans répétition tant que tout n'est pas passé. */
function aTour(cle, n) { const l = game.vus[cle]?.length < n ? game.vus[cle] : (game.vus[cle] = []), k = rng.pick(Array.from({ length: n }, (_, i) => i).filter((i) => !l.includes(i))); l.push(k); return k; }
function majLoulous(dt) {
  if (game.parole && (game.parole.t -= dt) <= 0) game.parole = null;
  const L = game.loulous, calme = game.mode === 'jeu' && !game.dialogue && !game.menu && !game.epreuve && !game.veillee && !(game.envol > 0) && ici() >= 0 && Math.abs(focus() - pip.f) < 0.02;
  majDouceur(dt, calme);
  if (!L) {
    if (!game.noel) { if ((prochainsLoulous -= dt) > 0 || !calme || nbEtages() < 2) return; }
    else { majBavardage(dt, calme); return; }
    garcons.forEach((g, k) => Object.assign(g, { x: (pip.x > 480 ? 270 : 590) + k * 85, cible: null, marche: false, saut: 0.45, vers: pip.x > 480 ? 1 : -1 }));
    game.loulous = { t: 0, reste: rng.range(...TUNING.loulousReste), scene: aTour('scenes', SCENES.length), tour: null, tourA: rng.range(14, 24), part: 0 };
    prochainsLoulous = rng.range(...TUNING.loulous);
    bavarde = 5;
    pouf(); son.filante();
    if (!game.vus.loulous) { game.vus.loulous = 1; annoncer('Viggo et Harry sont là !', 'Touche-les, ils ont plein de choses à raconter', 4); } else dire(rng.pick(['viggo', 'harry']), rng.pick(['Coucou Maman !', 'On est là !', 'Surprise !', 'C\'est nous !']));
    return;
  }
  L.t += dt;
  if (!calme) return;
  L.reste -= dt;
  if (L.tour) { majTour(L, dt); return; }
  if (L.part > 0) { if ((L.part -= dt) <= 0) { pouf(); son.filante(); game.loulous = null; game.parole = null; } return; }
  if (L.reste <= 0) { L.part = 1.6; garcons.forEach((g) => { g.cible = null; g.saut = 0.45; }); dire('harry', rng.pick(['On revient vite !', 'À tout à l\'heure !', 'Gros bisou, Maman !']), 1.6); return; }
  if ((L.tourA -= dt) <= 0 && !game.betise && !game.promenade && game.plainte <= 0 && !loup.marche) { faireTour(); return; }
  majBavardage(dt, calme);
}
// Le journal de Pipou : une page de plus chaque jour où elle vient. Un jour sauté ne fait rien perdre.
let journalAnnonce = false;
/** { n : pages écrites, jour : celui de la dernière, neuf : pas encore lue } */
export const journal = () => parJour(game.vus, 'journal', 3);
/** La petite maison, au loin dans le ciel : on peut la toucher pour voir la scène du jour. */
export const MAISONNETTE = { x: 914, y: 124, r: 36 };
export const maisonnetteVisible = () => game.mode === 'jeu' && nbEtages() > 0 && !enMer() && !game.veillee && !(game.envol > 0);
export const scenePasVue = () => parJour(game.vus, 'fenetre').neuf;
/** De temps en temps, Pipou dit un mot doux. */
let prochaineDouceur = params.num('douceur', params.test ? 1e9 : 20);
function majDouceur(dt, calme) {
  if (!calme || game.promenade > 0 || (prochaineDouceur -= dt) > 0) return;
  if (game.parole || suiteBavardage || game.betise || game.plainte > 0 || game.calin > 0 || game.loulous?.tour || game.loulous?.part || loup.marche) return;
  prochaineDouceur = rng.range(...TUNING.douceur);
  if (journal().neuf && !journalAnnonce) { journalAnnonce = true; dire('loup', rng.pick(ANNONCES), 3.6); return; }
  dire('loup', DOUCEURS[aTour('douceurs', DOUCEURS.length)], 3.4);
  confettis(loup.x, ecranH(pip.f) - 70, 7, [20, 90], [P.rose, P.creme], -30);
}
let suiteBavardage = null;
function majBavardage(dt, calme) {
  if (!calme || game.plainte > 0 || game.betise) return;
  if (suiteBavardage) { if (!game.parole) { dire(...suiteBavardage); suiteBavardage = null; } return; }
  if ((bavarde -= dt) > 0 || game.parole) return;
  bavarde = rng.range(...TUNING.bavardage);
  const [a, b] = BAVARDAGES[aTour('bavardages', BAVARDAGES.length)];
  dire(...a); suiteBavardage = b;
}
export function faireTour(id) {
  const L = game.loulous;
  L.tourA = rng.range(22, 36);
  dernierTour = TOURS[id] ? id : rng.pick(Object.keys(TOURS).filter((k) => k !== dernierTour));
  L.tour = { id: dernierTour, t: 0 };
  loup.cible = null;
  garcons.forEach((g) => { g.cible = null; });
}
function majTour(L, dt) {
  const T = L.tour, d = TOURS[T.id], avant = T.t;
  T.t += dt;
  for (const [q, qui, texte] of d.dit) if (avant < q && T.t >= q) dire(qui, texte, 2.1);
  if (d.taille && avant < 1.1 && T.t >= 1.1) { son.filante(); confettis(loup.x, ecranH(pip.f) - 45, 30, [40, 230], [P.miel, P.lueur, P.rose, P.creme], 20); }
  if (d.taille && avant < d.duree - 0.6 && T.t >= d.duree - 0.6) { son.note(8); confettis(loup.x, ecranH(pip.f) - 45, 14, [40, 160], [P.miel, P.creme], 20); }
  if (T.t >= d.duree) { L.tour = null; loup.attente = Math.max(loup.attente, 0.6); }
}
/** Taille de Pipou : les apprentis sorciers s'entraînent sur lui. */
export function taillePipou() {
  const T = game.loulous?.tour, q = T && TOURS[T.id].taille;
  if (!q) return 1;
  const k = clamp(Math.min((T.t - 1.1) / 0.4, (TOURS[T.id].duree - 0.2 - T.t) / 0.4), 0, 1);
  return 1 + (q - 1) * juice.ease.outBack(k);
}
function toucherLoulou(p) {
  if (!loulousLa() || enVol() || ici() < 0) return;
  const g = garcons.find((q) => Math.abs(p.x - q.x) < 24 && Math.abs(p.y - (ecranH(pip.f) - 48)) < 50);
  if (!g) return;
  g.saut = 0.45; son.note(rng.int(4, 8));
  if (!game.parole && !game.loulous?.tour) dire(g.qui, rng.pick(RIRES[g.qui]), 1.6);
}
// ---------- Bêtises de Pipou ----------
let attenteBetise = 25, dernieresBetises = [];
export function faireBetise(id) {
  const sousEau = focus() < 0, choix = Object.keys(BETISES).filter((k) => !dernieresBetises.includes(k) && (!sousEau || BETISES[k].eau));
  const b = { id: BETISES[id] ? id : rng.pick(choix), t: 0, sens: loup.x < 480 ? 1 : -1 };
  dernieresBetises = [...dernieresBetises, b.id].slice(-3);
  game.betise = b;
  loup.cible = null;
  loup.marche = false;
}
/** Vrai tant que Pipou fait l'andouille : il ne cueille pas, les aides continuent. */
function majBetise(dt) {
  const b = game.betise;
  if (!b) {
    if ((attenteBetise -= dt) > 0) return false; // puis au premier moment calme
    if (game.loulous?.tour || game.parole || game.mode !== 'jeu' || game.dialogue || game.menu || game.epreuve || game.calin > 0 || game.plainte > 0 || ici() < 0 || loup.marche || loup.saut > 0) return false;
    attenteBetise = rng.range(...TUNING.betise);
    faireBetise();
    return true;
  }
  const avant = b.t, passe = (s) => avant < s && b.t >= s, d = BETISES[b.id];
  b.t += dt;
  if (b.id === 'glisse') { if (b.t < 0.9) loup.x = clamp(loup.x + b.sens * 190 * dt, 225, 735); if (passe(0.05)) son.filante(); if (passe(0.9)) son.note(0); }
  if (b.id === 'ronfle' && passe(4)) son.note(8);
  if (b.id === 'atchoum' && passe(1.5)) { son.prout(); son.note(7); }
  if (b.id === 'panier') { if (passe(0.4)) son.note(1); if (b.t > 0.8 && b.t < 4) loup.x = clamp(loup.x + Math.sign(Math.cos((b.t - 0.8) * 2)) * 60 * dt, 225, 735); }
  if (b.id === 'danse' && b.t < 3 && Math.floor(avant * 3) !== Math.floor(b.t * 3)) son.note([0, 2, 4, 2, 5, 4, 2, 1, 0][Math.floor(b.t * 3)]);
  if (b.id === 'prout' && passe(0.5)) { son.prout(); game.pets.push({ x: loup.x - b.sens * 34, f: pip.f < 0 ? place(pip.f) + 0.12 : pip.f + 0.12, t: 0, k: gaz.k++ }); }
  if (passe(d.dit[0])) son.voix('loup');
  if (b.t >= d.duree) { game.betise = null; loup.attente = Math.max(loup.attente, 0.6); }
  return true;
}
const gaz = { nuage: 0, bruit: 0, repos: 0, k: 0 };
/** Le balai avance aux petits prouts. x, y : l'arrière du balai, à l'écran. */
function propulser(dt, x, y, parle) {
  if ((gaz.nuage -= dt) <= 0) { gaz.nuage = TUNING.prout[0]; game.pets.push({ x: x + fxRng.range(-5, 5), f: place(game.cam) - (y + fxRng.range(-5, 5) - SOL_ECRAN) / ET, t: 0, k: gaz.k++ }); }
  if ((gaz.bruit -= dt) <= 0) { gaz.bruit = TUNING.prout[1]; son.prout(); }
  if (parle && gaz.repos <= 0 && !game.promenade && !game.dialogue) { game.plainte = TUNING.plainte[0]; gaz.repos = rng.range(TUNING.plainte[1], TUNING.plainte[2]); juice.after(0.35, () => son.voix('loup')); }
}
function majPets(dt) {
  gaz.repos -= dt;
  // Vers la lune aussi, et au retour (même trajet que dans dessinerDuo)
  const e = game.envol;
  if (e > 0.02 && e < 0.98) propulser(dt, lerp(300, 460, e) - lerp(74, 96, e), lerp(ecranY(nbEtages()), 330, e) - Math.sin(e * Math.PI) * 50 - 46, false);
  game.plainte = Math.max(0, game.plainte - dt);
  for (const q of game.pets) { q.t += dt; q.x -= (game.envol ? 34 : 6) * dt; }
  while (game.pets.length && game.pets[0].t >= DUREE_PET) game.pets.shift();
}
function majDuo(dt) {
  majLoulous(dt);
  const but = focus();
  const ecart = but - pip.f;
  pip.geste = Math.max(0, pip.geste - dt);
  if (Math.abs(ecart) > 0.02) { // en balai, avec le loup à l'arrière
    pip.f += Math.sign(ecart) * Math.min(Math.abs(ecart), TUNING.vitesseBalai * dt * Math.max(1, Math.abs(ecart)));
    propulser(dt, pip.x - 60, ecranH(pip.f) - 30, true);
    game.betise = null;
    pip.marche = loup.marche = false;
    loup.x = clamp(pip.x + 95, 230, 745);
    loup.cible = null;
    garcons.forEach((g, k) => { g.cible = null; g.marche = false; g.x = pip.x > 480 ? 290 + k * 80 : 610 + k * 80; });
    return;
  }
  pip.f = but;
  const terrasse = etageA(but) < 0;
  if (terrasse) { pip.but = nbEtages() ? 290 : 230; loup.cible = null; }
  else if (!pip.marche && Math.abs(loup.x - pip.x) < 60) pip.but = loup.x > 480 ? loup.x - 92 : loup.x + 92; // pas l'un sur l'autre
  const dx = pip.but - pip.x;
  pip.marche = Math.abs(dx) > 4;
  if (pip.marche) { pip.vers = Math.sign(dx); pip.x += pip.vers * Math.min(Math.abs(dx), TUNING.vitessePipoute * dt); }
  if (loulousLa()) majGarcons(dt, but, terrasse);
  if (game.promenade > 0 || game.veillee) { game.betise = null; loup.marche = false; loup.cible = null; return; }
  if (terrasse) game.betise = null;
  if (game.loulous?.tour && !terrasse) { loup.marche = false; loup.cible = null; if (Math.abs(pip.but - loup.x) < 70) pip.but = pip.x; return; }
  if (majBetise(dt)) { pip.but = pip.x; return; }
  // Le loup cueille à l'étage où ils sont
  loup.saut = Math.max(0, loup.saut - dt);
  loup.attente -= dt;
  let lb = terrasse ? pip.but + 105 : loup.x;
  const piece = terrasse ? null : game.pieces[etageA(but)];
  if (piece && game.calin < dureeCalin() - 2.5 && !game.dialogue) {
    if (loup.cible && (loup.cible.pris || !piece.objets.includes(loup.cible))) loup.cible = null;
    if (!loup.cible && loup.attente < 0.9) loup.cible = piece.objets.find((o) => o.age > 0.8 && !o.rare && !o.bloque && !o.attire && o !== piece.aide.cible) ?? null;
    if (loup.cible) lb = clamp(loup.cible.x, 215, 745);
  }
  const ld = lb - loup.x;
  loup.marche = Math.abs(ld) > 6;
  if (loup.marche) { loup.vers = Math.sign(ld); loup.x += loup.vers * Math.min(Math.abs(ld), TUNING.vitesseLoup * dt); }
  else if (loup.cible && loup.attente <= 0) { cueillir(piece, loup.cible, 'loup'); loup.cible = null; loup.attente = ECO.periodeLoup / (1 + 0.2 * niveauCiel('loup')); loup.saut = 0.45; }
}
