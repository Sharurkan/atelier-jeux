// Le Roi des ombres : idle façon anime. Règles dans logique.js, contenu dans donnees.js, dessins dans heros.js / monstres.js / decor.js.
import { startGame, createCanvas2D, createUI, input, juice, fx2d, sfx, tone, rng, fxRng, params, pickLook, applyPalette, store, clamp, damp, isMuted, toggleMute } from '@kit/index.js';
import '@kit/ui.css';
import './style.css';
import meta from './game.json';
import { neuf, creerPartie, court, ARME, FORMES, TUNING as REGLES, paliers, nivPalier, titre } from './logique.js';
import { DIFFICULTES, QUETES } from './quetes.js';
import { RANGS, COUL_RANG, ARMES, TENUES, ESPECES, ESP, MONDES, RARETES, VOIES, TALENTS, ELEMENTS, DUOS, LIEUX, DUREES, REGLES_TOUR, RELIQUES, GRACES, relique as laRelique } from './donnees.js';
import { dessineArme } from './heros.js';
import { dessineRoi, roiPret, elan } from './roi.js';
import { creerJournal } from './journal.js';
import { parole } from './paroles.js';
import { barreGardien, barreStylee } from './barres.js';
import { dessineMonstre } from './monstres.js';
import { FORMES_OMBRE } from './formes.js';
import { bossPrets, enFilm, milieu, assise, taille, largeur, echelleVraie, gueule, HEROS } from './boss.js';
import { PLACES } from './places.js';
import { eclaire } from './lumiere.js';
import { PIED, typeDe, deLoin, solY, solK, mouvement, ombreSol, effet, dissipe } from './combat.js';
import { devant } from './attaques.js';
import { ENTREES, entree, entreeFond, entreeDevant, photographie, dureeMort, dessineMort, portail, flaque, brasOmbre, marque, majMarques, effaceMarques, dessineMarques, TRAINEES } from './theatre.js';
import { decor, dessineDecor, dessineAvant, precharge, decorPret, SOL, HAUT, melange } from './decor.js';
import { creeChiffres } from './chiffres.js';
import { creerTableaux, TECHNIQUES, DUREE_NOM } from './tableaux.js';
import { halo, rond, ligne, dur, flammes, TAU } from './trait.js';
import { creerBataille } from './bataille.js';
import { creerArene } from './arene.js';
import { creerSalle } from './salle.js';
import { creerDescente } from './descente.js';
import { creerHall } from './hall.js';
import { POUVOIR } from './donjon.js';
import { creerVeille } from './veille.js';
import { creerVersion } from './version.js';
import { relief, icone, chevron, rarete } from './parure.js';
import { AIDES } from './aide.js';
import { creerRecits, DUREE_OUVERTURE, DUREE_VOYAGE, DUREE_EVOLUTION } from './recits.js';
import { creerCartes } from './cartes.js';
import { tr, mots, anglais, traduis, oublis } from './anglais.js';
import { ouvreCoffre } from './coffre.js';
import { meteoFond, meteoDevant, eclair } from './meteo.js';

// ---------- Réglages de mise en scène (l'équilibre est dans logique.js) ----------
const TUNING = {
  herosX: 226, herosEchelle: 1.2, ennemiX: 520,
  // Mises en scène. Règle : ne pas allonger les étages.
  entree: 1.5, entreeCourte: 0.8, // l'arrivée d'un gardien, en secondes : les règles attendent. Courte s'il est déjà connu
  leveToi: 2.4, // une seule fois par nouvelle ombre, et un toucher la passe
  eco: 60, ecoImages: 20, // économie de batterie : après tant de secondes sans toucher, tant d'images par seconde
  portail: 1.4, // changement de monde : pendant la marche, rien n'attend
  // Grosses attaques d'un ennemi : durées avant et après les dégâts (moins de 1,5 s en tout : l'écart entre deux coups d'un boss), recul pour leur laisser la place, son du départ
  attaques: {
    souffle: { elan: 0.62, retour: 0.85, place: 92, son: [1500, 130, 0.95, 105, 48] },
    feu: { elan: 0.6, retour: 0.8, place: 70, son: [900, 90, 0.8, 80, 40] },
    fil: { elan: 0.55, retour: 0.85, place: 60, son: [3200, 900, 0.3, 420, 160] },
    seisme: { elan: 0.5, retour: 0.85, place: 60, son: [240, 60, 0.4, 60, 38] },
    spectre: { elan: 0.55, retour: 0.8, place: 0, son: [5200, 1800, 0.6, 640, 210] },
  },
  camera: [0.74, 0.74, 0.74, 0.72, 0.69, 0.66, 0.64], // recul selon le nombre d'ombres sorties : plus petit = plus loin (repris par outils/formation)
  courseVitesse: 330,
  cine: 0.8, // plan sur les yeux avant la technique
  tenue: 5, // durée de l'écran « nouvelle tenue »
  arme: 3.2, sauvegarde: 5,
  secousse: { coup: 0.1, crit: 0.28, technique: 0.9, blesse: 0.12, mort: 0.35 },
};

// ---------- Looks ----------
const LOOKS = {
  nocturne: {
    palette: { bg: '#0c0a1e', fg: '#f1eeff', primary: '#9a6bff', secondary: '#ffc65c', accent: '#5fe3ff', danger: '#ff4d74', muted: '#2a2450' },
    teinte: ['#2a1a6e', 0.22], astre: [400, 130, 52],
  },
};
const LOOK = pickLook(LOOKS);
const PAL = applyPalette(LOOK.palette);
const CARTE = melange(PAL.bg, PAL.muted, 0.6);
const DOUX = melange(PAL.fg, PAL.bg, 0.35);

const W = 540;
const H = 960;
const view = createCanvas2D({ width: W, height: H });
const { ctx } = view;
traduis(ctx);
const ui = createUI();
input.bindPointer(view.canvas, view.toLocal);

// ---------- Partie ----------
const anim = {
  t: 0, defile: 0, coup: -1, coupDur: 1, combo: 0, ombres: [-1, -1, -1, -1, -1, -1], ennemi: -1, touche: 0, entree: 0, intro: 0, introD: 1, scene: null, passe: null, apres: 0, vu: 0, recul: 0,
  uo: [null, null, null, null, null, null], ue: null, vole: false, // avancée des attaques, voir combat.js
  or: 0, vieE: 1, orPop: { s: 1 }, techPop: { s: 1 }, blesse: 0, mort: null, leve: null, cine: 0, repli: 0, rideau: 0, nomTech: 0, eclair: 0, nEclair: 0, appui: '', tAppui: -9,
};
const game = { mode: 'title', page: 0, feuille: 0, source: null, butins: [], parole: null, spectacle: 0, pose: 0, recit: null, aide: null, tiroir: false, album: false, onglet: 0, arme: 'rouille', ombre: null, curseur: null, clavier: false, tenue: null, bandeau: null, annonce: null, sauve: 0, absent: null, stats: false, eveil: null, talent: 'lame', voie: 0, reveil: null, ecran: null, plan: [], butin: null, compteur: store.get('compteur') ?? true };
const arret = (t) => { if (M.vitesse() === 1) juice.hitstop(t); }; // en vitesse rapide, pas de pause à l'impact
const tranches = []; // coups de lame visibles
// ?or=infini (serveur de dev seulement) : or sans limite, dans une copie de la partie. La vraie n'est jamais modifiée.
const OR_INFINI = import.meta.env.DEV && params.get('or') === 'infini';
const CLE = OR_INFINI ? 'partie-test' : 'partie';
const partie = creerPartie({ rng, emet, sauve: params.test ? null : store.get(CLE) ?? store.get('partie'), accelere: OR_INFINI ? 360 : 1 }); // en or infini, 1 h d'expédition = 10 s
const { S, R, M, A } = partie;
game.arme = S.arme;
if (params.test) S.voyage = params.num('portail', 1);

// « Moins d'effets » : ni flash ni secousse, pour tout le jeu.
for (const k of ['shake', 'flash']) { const f = juice[k]; juice[k] = (...a) => { if (!S.reglages.calme) f(...a); }; }

let importe = false; // une partie importée attend le rechargement : ne plus écrire par-dessus
let journal; // créé avec les autres écrans, plus bas
const sauver = () => { if (!importe && !params.test && game.mode === 'play') { S.heure = Date.now(); store.set(CLE, S); } };
addEventListener('visibilitychange', () => {
  if (document.hidden) sauver();
  else if (game.mode === 'play' && S.heure) retour();
});
addEventListener('pagehide', sauver);

function retour() {
  const s = (Date.now() - S.heure) / 1000;
  if (S.heure && s > 60 && !params.test) { game.absent = { ...partie.absence(s), t: 0 }; journal?.note('absence', game.absent); evolutions.length = 0; }
  S.heure = Date.now();
}

const ex = () => TUNING.ennemiX;
// Le combat se passe dans un monde plus large que l'écran : la caméra le réduit autour du sol.
const cam = () => TUNING.camera[S.equipe.length] ?? 0.64;
const enX = (x) => W / 2 + (x - W / 2) * cam();
const enY = (y) => PIED + (y - PIED) * cam();
const hautE = () => (R.ennemi && echelleVraie(R.ennemi.id) ? taille(R.ennemi.id) * HEROS * (R.ennemi.elite ? 1.2 : 1) : 180);
const ey = () => SOL - Math.max(48, Math.min(165, hautE() * 0.48));
const chiffres = creeChiffres(ctx, (b) => { b.k = 1 / cam(); b.g = W / 2 - (W / 2 - 8) * b.k; b.d = W / 2 + (W / 2 - 8) * b.k; b.h = PIED + (190 - PIED) * b.k; b.b = PIED + (496 - PIED) * b.k; });
const texte = chiffres.ajoute;
/** Chiffre d'un coup, selon le réglage : 0 tous, 1 seulement les gros (critiques, technique), 2 aucun. */
const chiffreCoup = (fort, x, y, s, o) => { if (S.reglages.degats ? S.reglages.degats === 1 && fort : true) texte(x, y, s, o); };
const solX = (x) => x + anim.defile / cam(); // du combat vers le sol, qui défile
const coulArme = () => ARME[S.arme].lueur ?? '#ffffff';

function tranche(x, y, coul, angle, taille, dur0 = 0.26) {
  if (tranches.length > 14) tranches.shift();
  tranches.push({ x, y, coul, angle, taille, t: 0, dur: dur0 });
}
// Fenêtres du Système : ce que le jeu t'offre. Elles attendent leur tour, une à la fois, sans jamais couvrir une annonce de combat.
const fenetres = [];
function systeme(texte, sous, coul = '#8fdcff', d = 2.3) {
  const deja = fenetres.find((f, i) => i && f.sous === sous && /\d/.test(texte) && f.texte.replace(/\d+/g, '') === texte.replace(/\d+/g, ''));
  if (deja) { deja.texte = texte; return; } // « Niveau 12 » remplace « Niveau 11 » qui attendait encore
  if (fenetres.length < 8) fenetres.push({ texte, sous, coul, t: 0, d });
}
function majSysteme(dt) {
  const f = fenetres[0];
  if (!f || (!f.t && (game.annonce || game.bandeau || game.parole || anim.rideau || anim.scene || anim.intro > 0 || R.piege || M.occupe() || tour()))) return;
  if (!f.t) tone({ type: 'sine', freq: 880, to: 1320, dur: 0.12, vol: 0.09 });
  f.t += dt * (fenetres.length > 2 ? 1.6 : 1); // s'il y a du monde, on se presse
  if (f.t > f.d) fenetres.shift();
}
function dessineSysteme() {
  const f = fenetres[0];
  if (!f?.t || game.annonce) return;
  const o = Math.min(1, f.t / 0.14) * clamp((f.d - f.t) / 0.16, 0, 1); // s'ouvre et se ferme comme un écran
  f.w ??= Math.max(300, Math.min(480, largeurTexte(f.texte, 27) + 60, 480), largeurTexte(f.sous, 16) + 60);
  const w = Math.min(490, f.w);
  ctx.save();
  ctx.translate(W / 2, 208);
  halo(ctx, 0, 0, w * 0.62, '#2f8fff', 0.4 * o, 80);
  ctx.scale(1, Math.max(0.03, o));
  ctx.fillStyle = '#071a3ce8'; ctx.fillRect(-w / 2, -44, w, 88);
  ctx.fillStyle = '#4fb8ff14'; for (let y = -40; y < 44; y += 6) ctx.fillRect(-w / 2, y, w, 2);
  ctx.lineWidth = 2; ctx.strokeStyle = '#6cc6ff'; ctx.strokeRect(-w / 2, -44, w, 88);
  ctx.lineWidth = 1; ctx.strokeStyle = '#6cc6ff70'; ctx.strokeRect(-w / 2 + 5, -39, w - 10, 78);
  for (const a of [-1, 1]) for (const z of [-1, 1]) ligne(ctx, '#d6f3ff', 4, a * (w / 2 - 14), z * 44, a * w / 2, z * 44), ligne(ctx, '#d6f3ff', 4, a * w / 2, z * 44, a * w / 2, z * 30);
  txt('SYSTÈME', 0, -27, 13, '#8fdcff', 'center', 800);
  const ecrit = (s, y, t, c, gras, t0) => { // le texte apparaît comme s'il se tapait
    const l = largeurTexte(s, t) + 6;
    const u = clamp((f.t - t0) * 620, 0, l);
    if (!u) return;
    ctx.save(); ctx.beginPath(); ctx.rect(-l / 2, y - t, u, t * 2); ctx.clip();
    txt(s, 0, y, t, c, 'center', gras, w - 24); ctx.restore();
    if (u < l) { ctx.fillStyle = '#ffffff'; ctx.fillRect(-l / 2 + u, y - t * 0.4, 7, t * 0.8); }
  };
  ecrit(f.texte, 1, 27, '#ffffff', 900, 0.14);
  ecrit(f.sous, 27, 16, f.coul, 800, 0.32);
  ctx.restore();
}
function annonce(texte, sous, coul, d = 1.8) { game.annonce = { texte, sous, coul, t: 0, d }; }

// Recul de l'ennemi selon qui frappe.
const POIDS = { bond: 0.35, charge: 0.6, feu: 0.45, souffle: 0.5, fil: 0.2, seisme: 0.85, spectre: 0.3 };
function poussiere(x, n, coul) {
  fx2d.burst({ x, y: PIED + 2, count: n, colors: [coul, '#8a80aa'], speed: [40, 190], angle: -Math.PI / 2, spread: 2.7, gravity: 60, size: [3, 8], life: [0.25, 0.6], drag: 4, shape: 'circle' });
}
function impactOmbre(type, x, y, coul, crit) {
  marque(type, solX(ex() - 20), coul, 74);
  const n = crit ? 1.5 : 1;
  if (type === 'bond') for (let i = -1; i < 2; i++) tranche(x + i * 13, y + i * 6, coul, 0.75, 0.5 * n, 0.24);
  else if (type === 'charge') { tranche(x, y, coul, -0.35, 1.05 * n); poussiere(ex() - 40, 6, coul); } else if (type === 'seisme') {
    poussiere(ex(), 16, '#cfc6ea');
    fx2d.burst({ x: ex(), y: PIED, count: 9, colors: [coul, '#2a2048'], speed: [160, 380], angle: -Math.PI / 2, spread: 1.5, gravity: 900, size: [3, 7], life: [0.4, 0.8] });
    juice.shake(0.2);
  } else if (type === 'feu' || type === 'souffle') fx2d.burst({ x, y, count: crit ? 22 : 13, colors: [coul, '#ffffff', coul], speed: [60, 340], gravity: -160, size: [2, 7], life: [0.25, 0.6], shape: 'circle' });
  else if (type === 'fil') fx2d.burst({ x, y, count: 8, colors: ['#ffffff', coul], speed: [60, 200], size: [1.5, 3] });
  else tranche(x, y, coul, 1.2, 0.85 * n);
}

let arene = null; // le duel à l'écran
let salle_ = null, descente, hall; // le palais des ombres
let bataille = null; // le siège à l'écran, créé avant le lancement
const EMET = {
  duelFin(res) { game.duelRes = res; ouvreEcran('duel'); sauver(); },
  siegeFin(res) { game.siegeRes = res; if (res) ouvreEcran('siege'); else { game.siegeRes = null; annonce('Retraite', 'TU NE PERDS RIEN', PAL.danger, 1.4); } sauver(); },
  frappe({ duree, combo }) {
    anim.coup = 0;
    anim.coupDur = duree;
    anim.combo = ARME[S.arme].forme === 'lance' ? 2 : combo;
    tone({ noise: true, freq: 3600, to: 900, dur: 0.09, vol: 0.06 });
  },
  ciel(k) {
    if (k !== 'orage') return;
    anim.eclair = S.reglages.calme ? 0 : 1;
    anim.nEclair++;
    juice.flash('#cfeaff', 0.35, 0.3);
    juice.shake(0.35);
    tone({ noise: true, freq: 1800, to: 60, dur: 0.6, vol: 0.2 });
  },
  degats({ n, crit, technique, ombre, tape, ciel }) {
    if (ciel) { // foudre ou braises : pas un coup du héros
      const c = ciel === 'orage' ? '#a9dcff' : '#ff9a5e';
      if (ciel === 'orage') anim.touche = 1;
      fx2d.burst({ x: ex(), y: ciel === 'orage' ? ey() : PIED - 30, count: ciel === 'orage' ? 26 : 7, colors: [c, '#ffffff'], speed: [60, ciel === 'orage' ? 420 : 130], angle: -Math.PI / 2, spread: ciel === 'orage' ? 6.3 : 1.2, gravity: ciel === 'orage' ? 0 : -120, size: [2, 5], life: [0.25, 0.7] });
      chiffreCoup(false, ex() + 54, ey() - 34, court(n), { color: c, size: ciel === 'orage' ? 24 : 15, life: 0.7 });
      return;
    }
    anim.touche = 1;
    const x = ex() + fxRng.range(-34, 34);
    const y = ey() + fxRng.range(-40, 10);
    if (technique) {
      for (let i = 0; i < 6; i++) tranche(ex() + fxRng.range(-30, 30), ey() + fxRng.range(-40, 30), i % 2 ? '#ffffff' : coulArme(), fxRng.range(0, TAU), 1.7, 0.3 + i * 0.05);
      juice.shake(TUNING.secousse.technique);
      juice.flash(TENUES[S.tenue].aura ?? '#ffffff', 0.3, 0.55);
      arret(0.12);
      sfx.explode();
      fx2d.burst({ x: ex(), y: ey(), count: 70, colors: [coulArme(), '#ffffff', TENUES[S.tenue].aura ?? PAL.accent], speed: [120, 620], size: [2, 7], life: [0.3, 0.9] });
      chiffreCoup(true, ex(), ey() - 70, court(n), { color: '#ffffff', size: 54, life: 1.3 });
      return;
    }
    anim.recul = Math.min(1, anim.recul + (ombre === undefined ? (tape ? 0.12 : crit ? 0.9 : 0.5) : POIDS[typeDe(ESP[S.equipe[ombre]])]));
    if (ombre !== undefined) {
      impactOmbre(typeDe(ESP[S.equipe[ombre]]), x, y, AURA[look(S.equipe[ombre])], crit);
      // une colonne par ombre, pour que les chiffres ne s'empilent pas
      chiffreCoup(crit, ex() - 96 + (ombre % 3) * 84, ey() + 34 + (ombre > 2 ? 34 : 0), crit ? `${court(n)} !` : court(n), { color: crit ? '#ff9af0' : '#d3b4ff', size: crit ? 21 : 16, life: 0.65 });
      return;
    }
    if (tape) {
      tranche(x, y, '#ffffff', fxRng.range(0, TAU), 0.5, 0.18);
      chiffreCoup(false, x, y, court(n), { color: '#ffffff', size: 17, life: 0.5 });
      tone({ type: 'triangle', freq: 760, to: 420, dur: 0.05, vol: 0.09 });
      return;
    }
    tranche(ex() - 12, ey(), coulArme(), [0.5, -0.5, 0][anim.combo], crit ? 1.35 : 1);
    fx2d.burst({ x: ex() - 10, y: ey(), count: crit ? 22 : 9, colors: [coulArme(), '#ffffff'], speed: [90, crit ? 420 : 260], size: [1.5, crit ? 5 : 3.5] });
    chiffreCoup(crit, ex() + [-14, 46, 14][anim.combo], ey() - [18, 44, -6][anim.combo], crit ? `${court(n)} !` : court(n), { color: crit ? '#ffd84d' : '#ffffff', size: crit ? 36 : 24 });
    juice.shake(crit ? TUNING.secousse.crit : TUNING.secousse.coup);
    if (crit) { anim.fige = 0.07; arret(0.05); sfx.hit(); } else tone({ noise: true, freq: 1700, to: 220, dur: 0.1, vol: 0.16 });
  },
  coupOmbre(i) { anim.ombres[i] = 0; },
  blesse() {
    if (!anim.vole) anim.ennemi = 0;
    anim.vole = false;
    anim.blesse = 1;
    const gros = R.ennemi && TUNING.attaques[typeDe(ESP[R.ennemi.id])];
    juice.shake(TUNING.secousse.blesse * (gros ? (R.ennemi.boss ? 3 : 1.8) : 1));
    if (R.ennemi) { const f = ESP[R.ennemi.id]; marque(typeDe(f), solX(TUNING.herosX + 10), f.feu ?? f.oeil, R.ennemi.boss ? 105 : 72); }
    if (gros) tone({ noise: true, freq: 700, to: 70, dur: 0.28, vol: R.ennemi.boss ? 0.16 : 0.09 });
    fx2d.burst({ x: TUNING.herosX + 14, y: SOL - 110, count: 6, colors: [PAL.danger, '#ffffff'], speed: [60, 200] });
  },
  apparait(e) {
    if (game.piegeTest && e.boss) { e.max *= 1e6; e.vie = e.max * 0.58; e.pt = 99; }
    const corps = ESP[e.id].corps;
    const connu = S.ombres[e.id] || S.portail < S.meilleur || S.portail > 30;
    anim.introD = connu ? TUNING.entreeCourte : TUNING.entree;
    anim.intro = e.boss && ENTREES[corps] ? anim.introD : 0; // un gardien soigne son arrivée
    anim.entree = anim.intro > 0 ? 0 : 1;
    anim.vieE = 1;
    anim.recul = 0;
    if (anim.mort?.chef) anim.mort = null; // un monstre ordinaire finit de se dissiper
    if (anim.intro <= 0) presente(e);
  },
  mort({ e, or }) {
    revenu.gagne += or;
    if (e.boss) { anim.tombe = null; game.parole = null; }
    if ((e.boss || e.elite) && !e.special) anim.vu = S.portail; // le décor reste jusqu'à la traversée
    const f = ESP[e.id];
    anim.mort = { id: e.id, t: 0, chef: e.boss || e.elite, k: echelle(e), d: dureeMort(f.corps, e.boss || e.elite) };
    photographie(f.corps, f.feu ?? f.oeil, (c) => dessineMonstre(c, f, { t: 0.5, a: 0, pose: 0, flash: 0.3, echelle: anim.mort.k }));
    if (f.corps === 'dragon') juice.after(anim.mort.d * 0.38, () => { juice.shake(e.boss ? 1 : 0.5); tone({ noise: true, freq: 260, to: 45, dur: 0.6, vol: 0.22 }); }); // il s'écrase
    else if (f.corps === 'golem' || f.corps === 'chevalier') juice.after(anim.mort.d * 0.36, () => { juice.shake(e.boss ? 0.8 : 0.35); tone({ noise: true, freq: f.corps === 'golem' ? 380 : 2400, to: f.corps === 'golem' ? 60 : 500, dur: 0.45, vol: 0.16 }); }); // les morceaux tombent
    juice.shake(TUNING.secousse.mort);
    const gros = e.boss || e.elite;
    fx2d.burst({ x: ex(), y: ey(), count: gros ? 40 : 14, colors: [...ESP[e.id].p, '#ffffff'], speed: [80, 360], size: [2, 6] });
    juice.after(0.3, () => { // il touche le sol et part en fumée noire
      poussiere(ex() + 10, gros ? 26 : 12, '#cfc6ea');
      fx2d.burst({ x: ex() + 10, y: PIED - 40, count: gros ? 26 : 12, colors: ['#8d5af0', '#c59aff'], speed: [20, 110], gravity: -210, size: [1.5, 3.5], life: [0.5, 1.1] });
    });
    fx2d.burst({ x: ex(), y: ey(), count: 8, colors: ['#ffc65c', '#fff0b8'], speed: [120, 280], gravity: 700, size: [3, 5], life: [0.6, 0.9], shape: 'circle' });
    texte(ex(), ey() + 34, `+${court(or)}`, { color: '#ffc65c', size: 22 });
    juice.punch(anim.orPop, 's', 0.2);
    tone({ type: 'square', freq: 988, to: 1319, dur: 0.1, vol: 0.07 });
  },
  niveau(n) {
    systeme(`Niveau ${n}`, 'PUISSANCE +2 %', PAL.accent, 1.7);
    sfx.powerup();
    fx2d.burst({ x: TUNING.herosX, y: SOL - 60, count: 34, colors: [PAL.accent, '#ffffff'], speed: [80, 330], angle: -Math.PI / 2, spread: 1.4, life: [0.5, 1.1] });
  },
  portail(p) {
    sauver();
    if (anim.scene) anim.apres = p; else traverse(p);
  },
  arrive(p) {
    const m = M.malediction();
    if (m && p % 30 === 1) { annonce(m.nom, `CAUCHEMAR ${M.cycle()}`, m.coul, 3); juice.flash('#ff1f45', 0.4, 0.8); juice.shake(0.7); tone({ type: 'sawtooth', freq: 120, to: 36, dur: 1.4, vol: 0.26 }); } else annonce(`Portail ${p}`, M.monde().nom.toUpperCase(), PAL.primary, 1.8);
    const ciel = M.meteo();
    if (ciel && !(m && p % 30 === 1)) { annonce(ciel.nom, `PORTAIL ${p}  ·  ${ciel.aide.toUpperCase()}`, ciel.coul, 2.8); tone({ type: 'sine', freq: 180, to: 320, dur: 0.9, vol: 0.14 }); }
    if (M.siegeOuvert() && p % 10 === 1) systeme('Siège en vue !', 'TOUTE TON ARMÉE EST ATTENDUE', PAL.secondary);
  },
  arme({ id, mieux }) { game.arme = id; game.bandeau = { id, mieux, t: 0 }; sfx.powerup(); },
  etoile(id) { texte(270, 165, `${ARME[id].nom} : +1 étoile`, { color: COUL_RANG[ARME[id].rang], size: 22, life: 1.6 }); sfx.coin(); },
  tenue(i) { game.tenue = { i, t: 0 }; },
  choix() { tone({ type: 'sine', freq: 140, to: 210, dur: 0.9, vol: 0.25 }); },
  ombreNiveau({ id, niv }) {
    const i = S.equipe.indexOf(id);
    if (i < 0) return;
    const { x, y } = places[i];
    texte(x, SOL + y - Math.min(380, hautO(i)) - 12, `Niv. ${niv}`, { color: '#c59aff', size: 17, life: 1.1 });
    fx2d.burst({ x, y: SOL + y - 30, count: 10, colors: ['#c59aff', '#ffffff'], speed: [40, 160], life: [0.3, 0.7] });
  },
  palier({ id }) {
    const n = S.ombres[id].niv;
    const c = AURA[look(id)];
    annonce(ESP[id].nom, `${titre(n).toUpperCase()}  ·  +${REGLES.palier.niveaux} NIVEAUX, DÉGÂTS ×${String(REGLES.palier.force).replace('.', ',')}`, c, 2.6);
    juice.flash(c, 0.4, 0.6);
    sfx.powerup();
    sauver();
  },
  evolue({ id, forme }) {
    if (!(R.siege || R.duel || R.donjon || tour())) { evolutions.push({ id, forme, corrompue: !!S.ombres[id].corrompue }); return; } // une scène, dès que le combat souffle
    const c = AURA[forme];
    annonce(ESP[id].nom, `ÉVOLUTION : ${FORMES[forme].toUpperCase()}`, c, 2.4);
    juice.shake(0.7);
    juice.flash(c, 0.35, 0.5);
    const i = S.equipe.indexOf(id);
    const x = i < 0 ? TUNING.herosX : places[i].x;
    const y = i < 0 ? -60 : places[i].y - hautO(i) * 0.4;
    fx2d.burst({ x, y: SOL + y - 30, count: 70, colors: [c, '#ffffff', '#7a3dff'], speed: [60, 420], life: [0.5, 1.3], size: [2, 7] });
    sfx.powerup();
    tone({ type: 'sawtooth', freq: 80, to: 320, dur: 0.9, vol: 0.2 });
  },
  nourrit({ id, n }) {
    anim.mort = null;
    texte(270, 330, `${ESP[id].nom} : +${court(n)} XP`, { color: '#c59aff', size: 26, life: 1.6 });
    fx2d.burst({ x: ex(), y: SOL - 50, count: 50, colors: ['#7a3dff', '#c59aff', '#ffffff'], speed: [60, 340], life: [0.5, 1.1] });
    juice.flash('#7a3dff', 0.25, 0.35);
    sfx.powerup();
  },
  leve({ id, corrompu }) {
    anim.scene = { id, corrompu, t: 0 };
    anim.mort = null;
    game.ombre = id;
  },
  rate(n) {
    juice.shake(0.4);
    texte(ex(), SOL - 130, n ? 'Elle résiste…' : 'L’ombre s’échappe', { color: PAL.danger, size: 28, life: 1.2 });
    fx2d.burst({ x: ex(), y: SOL - 40, count: 24, colors: ['#4a2a90', '#ffffff'], speed: [60, 260] });
    tone({ type: 'sawtooth', freq: 240, to: 90, dur: 0.35, vol: 0.18 });
  },
  absorbe({ g }) {
    anim.mort = null;
    fx2d.burst({ x: TUNING.herosX, y: SOL - 110, count: 50, colors: [PAL.accent, '#ffffff', PAL.primary], speed: [40, 320], life: [0.5, 1] });
    texte(TUNING.herosX, SOL - 240, `+${g} essence`, { color: '#8ff0ff', size: 30, life: 1.5 });
    juice.flash(PAL.accent, 0.3, 0.35);
    sfx.powerup();
  },
  range() { anim.mort = null; sfx.click(); },
  piege(g) {
    annonce(g.nom, g.aide.toUpperCase(), PAL.danger, 1.5);
    juice.shake(0.5);
    tone({ type: 'sawtooth', freq: 180, to: 70, dur: 0.5, vol: 0.2 });
  },
  finPiege({ gagne }) {
    if (!gagne) return;
    texte(270, 300, 'Bien joué !', { color: '#8dffb0', size: 32, life: 1.1 });
    fx2d.burst({ x: ex(), y: ey(), count: 44, colors: ['#8dffb0', '#ffffff', PAL.accent], speed: [80, 420], life: [0.4, 0.9] });
    juice.shake(0.4);
    sfx.powerup();
  },
  explosion() {
    juice.shake(1);
    juice.flash('#ff7a3a', 0.5, 0.5);
    fx2d.burst({ x: 270, y: SOL - 90, count: 90, colors: ['#ff7a3a', '#ffe27a', '#ffffff'], speed: [80, 620], size: [3, 9], life: [0.4, 1.1] });
    sfx.explode();
  },
  coupVole(i) { anim.ombres[i] = 0; anim.vole = true; tranche(TUNING.herosX, SOL - 120, '#ff5a6e', 0.4, 0.8); },
  rencontre(q) {
    ESP.rival.tenue = S.tenue === 5 ? 3 : 5;
    annonce({ rouge: 'Portail rouge', coffre: 'Un coffre…', marchand: 'Le marchand', rival: 'Ton rival' }[q.type], 'RENCONTRE', { rouge: PAL.danger, coffre: PAL.secondary, marchand: PAL.accent, rival: '#ff5a6e' }[q.type], 1.5);
    tone({ type: 'sine', freq: 330, to: 660, dur: 0.5, vol: 0.2 });
  },
  passe() { sfx.click(); },
  rouge() { annonce('Portail rouge', 'MONSTRES PLUS FORTS, BUTIN ×2,5', PAL.danger, 1.8); juice.flash(PAL.danger, 0.4, 0.5); juice.shake(0.6); tone({ type: 'sawtooth', freq: 110, to: 40, dur: 0.9, vol: 0.25 }); },
  rougeFerme() { annonce('Il se referme', 'TU CONTINUES PAR LE PORTAIL NORMAL', PAL.danger, 1.8); sfx.lose(); juice.shake(0.5); },
  surprise({ type, or, essence }) {
    const t = { mimique: ['Mimique vaincue', `+${court(or ?? 0)} OR ET UNE ÉTOILE`], coffre: ['Trésor !', `+${court(or ?? 0)} OR`], rival: ['Rival battu', '+1 ÉCLAT ET UNE ÉTOILE'], rouge: ['Portail rouge conquis', `ARME EN PLUS, +${essence} ESSENCE`] }[type];
    annonce(t[0], t[1], PAL.secondary, 2);
    fx2d.burst({ x: ex(), y: ey(), count: 70, colors: ['#ffc65c', '#fff0b8', '#ffffff'], speed: [120, 520], gravity: 600, size: [3, 7], life: [0.6, 1.3], shape: 'circle' });
    sfx.powerup();
  },
  achat(x) { texte(270, 165, x.k === 'ame' ? `Âme : ${ESP[x.id].nom}` : x.k === 'etoile' ? `${ARME[S.arme].nom} : +1 étoile` : `+${x.n} essence`, { color: '#ffe2a0', size: 26, life: 1.6 }); sfx.coin(); },
  enregistre(i) { game.note = { s: `Équipe ${i + 1} enregistrée`, t: 0 }; sfx.powerup(); },
  part() { game.butin = null; sfx.powerup(); sauver(); },
  rappel() { sfx.click(); sauver(); },
  rentre({ l, or, benir, ames, niveaux }) {
    const montent = niveaux.filter((q) => q.a > q.de);
    const plus = montent.length ? `${NOM_COURT[montent[0].id] ?? ESP[montent[0].id].nom} niv. ${montent[0].de} → ${montent[0].a}${montent.length > 1 ? `, et ${montent.length - 1} autre${montent.length > 2 ? 's' : ''}` : ''}` : '';
    game.butin = { l, s: [or ? `+${court(or)} or` : benir ? `Ombres +25 % pendant ${duree(S.benie)}` : ames.map((id) => `Âme : ${ESP[id].nom}`).join(', '), plus].filter(Boolean).join('  ·  ') };
    if (benir) systeme('Bénédiction', 'TES OMBRES FRAPPENT 25 % PLUS FORT', '#5fe3ff', 2.6);
    if (game.plan) propose(l); // prêtes à repartir
    sfx.powerup();
    sauver();
  },
  tourGagne(g) { game.tourFin = { ...g, gagne: true, t: 0 }; sfx.powerup(); juice.shake(0.6); sauver(); },
  corrompt(id) {
    anim.leve = { id, t: 0 };
    anim.mort = null;
    game.ombre = id;
    annonce(ESP[id].nom, 'OMBRE CORROMPUE : DÉGÂTS ×1,5', '#ff5a6e', 2.4);
    juice.shake(0.8);
    juice.flash('#ff1f45', 0.4, 0.6);
    fx2d.burst({ x: ex(), y: SOL - 40, count: 80, colors: ['#ff1f45', '#ffb0a6', '#4a0a18'], speed: [60, 460], life: [0.5, 1.4], size: [2, 7] });
    sfx.powerup();
    tone({ type: 'sawtooth', freq: 70, to: 210, dur: 1, vol: 0.22 });
  },
  rateCoup() { texte(ex() - 20, ey() - 30, 'Raté', { color: '#9aa0c8', size: 22, life: 0.7 }); tone({ noise: true, freq: 900, to: 300, dur: 0.07, vol: 0.06 }); },
  foudre(i) {
    juice.flash('#bfe6ff', 0.35, 0.25);
    const { x, y } = places[i];
    fx2d.burst({ x, y: SOL + y - 50, count: 30, colors: ['#8fd8ff', '#ffffff'], speed: [60, 340], life: [0.3, 0.8] });
    texte(x, SOL + y - 130, 'Foudroyée', { color: '#bfe6ff', size: 19, life: 1.1 });
    tone({ noise: true, freq: 2600, to: 120, dur: 0.4, vol: 0.16 });
  },
  repli(d) { if (!d?.special && R.ennemi?.boss) anim.tombe = R.ennemi.id; game.parole = null; if (d?.special === 'tour') { game.tourFin = { n: tour().etage, gagne: false, temps: tour().temps <= 0, t: 0 }; annonce('Étage perdu', 'TU NE PERDS RIEN', PAL.danger, 1.5); sfx.lose(); return; } if (d?.special) { annonce(d.special === 'rival' ? 'Il s’en va' : 'Elle s’échappe', 'TU NE PERDS RIEN', PAL.danger, 1.7); sfx.lose(); return; } if (S.equipe.length) anim.rideau = 0.001; // elles le ramènent
    annonce(S.equipe.length ? 'Tes ombres te ramènent' : 'Repli !', 'DEVIENS PLUS FORT ET REVIENS', S.equipe.length ? '#b98cff' : PAL.danger, 1.7); sfx.lose(); juice.shake(0.6); juice.flash(PAL.danger, 0.3, 0.4); },
  ameliore() {
    sfx.select();
    fx2d.burst({ x: TUNING.herosX, y: SOL - 20, count: 14, colors: [PAL.secondary, '#ffffff'], speed: [80, 260], angle: -Math.PI / 2, spread: 0.9 });
  },
  equipe() { sfx.select(); fx2d.burst({ x: TUNING.herosX, y: SOL - 110, count: 18, colors: [coulArme(), '#ffffff'], speed: [60, 220] }); },
  refus() { tone({ type: 'square', freq: 160, to: 110, dur: 0.09, vol: 0.12 }); },
  technique() { anim.nomTech = 0.0001; },
  eveilPret() { systeme('L’Éveil', 'NOUVEAU POUVOIR DÉBLOQUÉ', PAL.secondary, 2.8); sfx.powerup(); },
  talent(id) {
    sfx.powerup();
    tone({ type: 'triangle', freq: 330, to: 990, dur: 0.35, vol: 0.14 });
    game.flashTalent = { id, t: 0 };
  },
  souffle() {
    annonce('Second souffle', 'TU TE RELÈVES', '#ff4f6d', 1.6);
    juice.shake(0.7);
    juice.flash('#ff4f6d', 0.35, 0.5);
    fx2d.burst({ x: TUNING.herosX, y: SOL - 100, count: 60, colors: ['#ff4f6d', '#ffffff'], speed: [60, 420], life: [0.5, 1.2] });
    sfx.powerup();
  },
  eveil(n) {
    game.eveil = null;
    game.reveil = { n, t: 0 };
    game.arme = S.arme;
    game.onglet = 0;
    fenetres.length = 0;
    game.bandeau = game.annonce = anim.mort = anim.leve = anim.scene = anim.passe = null;
    anim.apres = anim.vu = 0;
    anim.or = S.or;
    couvre();
    sfx.explode();
    tone({ type: 'sawtooth', freq: 55, to: 440, dur: 1.4, vol: 0.24 });
    sauver();
  },
};
EMET.inconnu = (p) => { annonce(`Portail ${p}`, 'JAMAIS EXPLORÉ  ·  VITESSE NORMALE', PAL.secondary, 2.4); sfx.powerup(); };
// Installé seul, sans passer par la galerie : la copie hors ligne se prépare ici aussi.
if ('serviceWorker' in navigator && !import.meta.env.DEV) navigator.serviceWorker.register('../../sw.js').catch(() => {});
const veille = creerVeille(() => S.reglages.ecran && game.mode === 'play');
// Réglages : [clé, nom, explication, valeur, action]
const REGLAGES = [
  { id: 'vite', get nom() { return `Vitesse ×${M.vite()}`; }, aide: () => (S.explore ? `Jusqu’au portail ${S.explore}, déjà exploré` : 'Après un Éveil, sur les portails déjà explorés'), val: () => S.reglages.vite, agir: bascule },
  { id: 'ecran', nom: 'Garder l’écran allumé', aide: () => (veille.possible ? 'Tant que le jeu est ouvert' : 'Pas disponible sur cet appareil'), val: () => S.reglages.ecran && veille.possible, agir: () => { if (!veille.possible) return emet('refus'); S.reglages.ecran = !S.reglages.ecran; veille.maj(); sfx.click(); sauver(); } },
  { id: 'eco', nom: 'Économie de batterie', aide: () => 'S’assombrit après une minute sans toucher', val: () => S.reglages.eco, agir: () => { S.reglages.eco = !S.reglages.eco; sfx.click(); sauver(); } },
  { id: 'calme', nom: 'Moins d’effets', aide: () => 'Sans flash ni secousse', val: () => S.reglages.calme, agir: () => { S.reglages.calme = !S.reglages.calme; sfx.click(); sauver(); } },
  { id: 'son', nom: 'Son', aide: () => 'Bruitages du jeu', val: () => !isMuted(), agir: () => { toggleMute(); sfx.click(); } },
  { id: 'symboles', nom: 'Symboles', aide: () => 'Un signe en plus de la couleur', val: () => S.reglages.symboles, agir: () => { S.reglages.symboles = !S.reglages.symboles; sfx.click(); sauver(); } },
  { id: 'degats', nom: 'Chiffres de dégâts', aide: () => ['Tous les coups', 'Seulement les critiques et la Technique', 'Aucun chiffre sur les monstres'][S.reglages.degats || 0], mot: () => ['Tous', 'Gros', 'Aucun'][S.reglages.degats || 0], val: () => S.reglages.degats !== 2, agir: () => { S.reglages.degats = ((S.reglages.degats || 0) + 1) % 3; sfx.click(); sauver(); } },
  { id: 'main', nom: 'Jeu à une main', aide: () => ['Les boutons du haut viennent sous le pouce', 'Boutons sous le pouce gauche', 'Boutons sous le pouce droit'][S.reglages.main], mot: () => (S.reglages.main ? ['', 'Gauche', 'Droite'][S.reglages.main] : null), val: () => S.reglages.main > 0, agir: () => { S.reglages.main = (S.reglages.main + 1) % 3; game.tiroir = false; sfx.click(); sauver(); } },
  { id: 'confort', nom: 'Affichage et confort', aide: () => 'Écran, batterie, effets, dégâts, symboles, une main', ouvre: true, val: () => false, agir: () => { ouvreEcran('confort'); sfx.click(); } },
  { id: 'langue', nom: 'Langue', aide: () => (S.reglages.langue === 'en' ? 'Anglais' : 'Français'), mot: () => (S.reglages.langue === 'en' ? 'FR' : 'EN'), val: () => true, agir: () => { S.reglages.langue = S.reglages.langue === 'en' ? 'fr' : 'en'; anglais(S.reglages.langue === 'en'); document.title = tr(meta.title); sfx.click(); sauver(); } },
  { id: 'sauvegarde', nom: 'Sauvegarde', aide: () => 'Exporter ou importer ta partie', ouvre: true, val: () => false, agir: () => ouvreSauvegarde() },
  { id: 'ames', nom: 'Automatique', aide: () => 'Les âmes après un boss, et les achats', ouvre: true, val: () => false, agir: () => { ouvreEcran('ames'); sfx.click(); } },
  { id: 'nouvelle', nom: 'Nouvelle partie', aide: () => 'Tout recommencer depuis le début', ouvre: true, val: () => false, agir: () => ouvreSauvegarde(true) },
];
const CONFORT = ['ecran', 'eco', 'calme', 'degats', 'symboles', 'main'];
const PAGES = { reglages: ['vite', 'confort', 'son', 'langue', 'sauvegarde', 'ames', 'nouvelle'].map((id) => REGLAGES.find((q) => q.id === id)), confort: CONFORT.map((id) => REGLAGES.find((q) => q.id === id)) };
// Sauvegarde : la partie remplacée reste de côté (CLE-avant) et peut être reprise.
function ouvreSauvegarde(nouvelle = false) {
  sfx.click();
  if (game.coffre) return;
  sauver();
  game.coffre = true;
  ouvreCoffre({
    nouvelle: nouvelle && (() => { const p = neuf(); for (const k of ['langue', 'calme', 'eco', 'ecran', 'symboles', 'main']) p.reglages[k] = S.reglages[k]; return p; }), // les goûts de la personne restent
    lire: () => S,
    avant: () => store.get(`${CLE}-avant`),
    ferme: () => { game.coffre = false; },
    remplace(neuve, message = 'Partie importée') {
      const garde = JSON.stringify({ partie: S, date: Date.now() });
      const copie = JSON.stringify(neuve);
      const vieux = store.get(`${CLE}-avant`);
      store.set(`${CLE}-avant`, JSON.parse(garde));
      if (JSON.stringify(store.get(`${CLE}-avant`)) !== garde) return false; // pas de copie de secours : on n'écrase rien
      store.set(CLE, JSON.parse(copie));
      if (JSON.stringify(store.get(CLE)) !== copie) { store.set(CLE, S); store.set(`${CLE}-avant`, vieux); return false; }
      importe = true;
      try { sessionStorage.setItem('roi:importe', message); } catch { /* juste un message en moins */ }
      location.reload();
      return true;
    },
  });
}
// Achats groupés et âmes automatiques.
const LOTS = [[1, '×1'], [10, '×10'], ['max', 'Max']];
function choisitLot(v) { S.reglages.lot = v; sfx.click(); sauver(); }
const lotSuivant = () => choisitLot(LOTS[(LOTS.findIndex(([v]) => v === S.reglages.lot) + 1) % 3][0]);
const AUTOS = [[null, 'Demander', '#4a4668'], ['ame', 'Âme', '#7a3dff'], ['absorbe', 'Absorber', '#1c7f96']];
const autoDe = (id) => AUTOS.find(([v]) => v === (S.reglages.ames[id] ?? null));
const PAR_RANG = [...ESPECES].sort((a, z) => z.rar - a.rar);
const aChoisir = () => !!R.choix && !M.auto();
EMET.toujours = ({ id, v }) => { annonce(ESP[id].nom, v === 'ame' ? 'ÂME TOUJOURS PRISE' : 'TOUJOURS ABSORBÉE', v === 'ame' ? '#c59aff' : '#8ff0ff', 2.4); sauver(); };
// Achat automatique : une case par amélioration, puis la part d'or mise de côté.
const nomAuto = (k, nom, aide) => ({ nom, aide, val: () => !!S.reglages.achats[k], agir: () => { A.regleAchat(k); sfx.click(); sauver(); } });
const CASES = [
  ['force', nomAuto('force', 'Force', () => `niv. ${S.force}  ·  prochaine à ${court(M.cout('force'))}`)],
  ['vita', nomAuto('vita', 'Vitalité', () => `niv. ${S.vita}  ·  prochaine à ${court(M.cout('vita'))}`)],
  ['agi', nomAuto('agi', 'Agilité', () => (S.agi >= REGLES.maxi.agi ? 'Au maximum' : `niv. ${S.agi}  ·  prochaine à ${court(M.cout('agi'))}`))],
  ['crit', nomAuto('crit', 'Instinct', () => (S.crit >= REGLES.maxi.crit ? 'Au maximum' : `niv. ${S.crit}  ·  prochain à ${court(M.cout('crit'))}`))],
  ['arme', nomAuto('arme', 'Forge', () => `${ARME[S.arme].nom}, forge ${S.armes[S.arme].niv}  ·  prochaine à ${court(M.coutArme(S.arme))}`)],
];
const GARDES = ['Rien', 'Un quart', 'La moitié'];
// Quêtes du Système.
const BLEU = '#4fb8ff';
EMET.quetes = () => { if (R.donjon) { sauver(); return; } systeme('Quêtes du jour', 'TROIS NOUVELLES QUÊTES'); sauver(); };
EMET.queteFinie = ({ i, tout }) => { systeme(tout ? 'Coffre prêt !' : 'Quête terminée', M.quetes.nom(S.quetes.liste[i]).toUpperCase(), '#8dffb0'); sfx.powerup(); sauver(); };
EMET.quetePrise = ({ i }) => { game.prise = { i, t: 0 }; sfx.coin(); sauver(); };
EMET.queteChangee = () => { sfx.select(); sauver(); };
EMET.coffreOuvert = (g) => { game.butinCoffre = { ...g, t: 0 }; juice.shake(0.6); juice.flash(g.dore ? '#ffd84d' : BLEU, 0.35, 0.5); sfx.explode(); juice.after(0.35, () => sfx.powerup()); sauver(); };
function bascule() { S.reglages.vite = !S.reglages.vite; sfx.click(); sauver(); }
// Jamais regardé : a:arme, t:tenue, o:ombre. La marque part au premier toucher.
const NEUFS = { arme: (d) => `a:${d.id}`, tenue: (i) => `t:${i}`, leve: (d) => `o:${d.id}` };
const estNeuf = (cle) => S.neufs.includes(cle);
function vu(cle) { const i = S.neufs.indexOf(cle); if (i >= 0) S.neufs.splice(i, 1); }
function emet(k, d) { journal?.note(k, d); if (NEUFS[k] && !estNeuf(NEUFS[k](d))) S.neufs.push(NEUFS[k](d)); if (k === 'eveil') { S.neufs = S.neufs.filter((x) => x[0] !== 'a' || S.armes[x.slice(2)]); revenu.v = revenu.poids = 0; } if (game.muet) return; (EMET[k] ?? bataille?.EMET[k] ?? arene?.EMET[k] ?? salle_?.EMET[k] ?? descente?.EMET[k] ?? hall?.EMET[k])?.(d); }

// ---------- Boutons : une liste refaite à chaque pas, lue par le doigt, le clavier et le dessin ----------
const ONGLETS = ['Héros', 'Armes', 'Ombres', 'Tenues'];
const LIGNES = [['force', 'Force', 'Attaque'], ['vita', 'Vitalité', 'Vie'], ['agi', 'Agilité', 'Coups par seconde'], ['crit', 'Instinct', 'Coup critique']];
let boutons = [];
// Les écrans pleins couvrent l'icône maison.
const couvre = () => document.body.classList.toggle('fiche', !!(game.stats || game.eveil || game.reveil || game.ecran || R.duel));
function ouvreStats(v) { game.stats = v; couvre(); }
function ouvreEveil(v) { game.eveil = v; game.curseur = null; couvre(); } // null, 'arbre' ou 'confirme'
function ouvreEcran(v) { // null, 'equipes', 'expe', 'tour' ou 'siege'
  game.ecran = v;
  game.curseur = null;
  game.butin = null;
  if (v !== 'tour') game.tourRes = null;
  if (v === 'quetes') M.quetes.jour();
  game.butinCoffre = game.prise = null;
  if (v !== 'siege') game.siegeRes = null;
  if (v === 'palais') salle_.ouvre();
  if (v === 'guilde') hall.ouvre();
  if (['carte', 'fiche', 'album', 'heros', 'fresque'].includes(v)) cartes.ouvre();
  if (v === 'heros') game.pose = S.tenue;
  game.feuille = 0;
  game.album = false;
  game.aide = null;
  game.tiroir = false;
  if (v !== 'duel') game.duelRes = null;
  else if (!game.duelRes) arene.ouvre();
  if (v === 'expe') { game.butins = []; game.plan = LIEUX.map((_, l) => ({ h: S.relances[l]?.h ?? 1, ids: [null, null, null] })); LIEUX.forEach((_, l) => propose(l)); }
  couvre();
}
// Ombres au repos, disponibles pour une expédition, les plus utiles d'abord.
const libres = (l) => Object.keys(S.ombres).filter((id) => !S.equipe.includes(id) && !M.enMission(id) && !game.plan.some((p) => p.ids.includes(id))).sort((a, z) => M.force([z], l) - M.force([a], l));
function propose(l) { if (!S.missions[l]) { game.plan[l].ids = [null, null, null]; const v = libres(l); game.plan[l].ids = [0, 1, 2].map((i) => v[i] ?? null); } }
function change(l, i) { // passe à l'ombre libre suivante, puis à une place vide
  game.butin = null;
  const p = game.plan[l];
  const avant = p.ids[i];
  p.ids[i] = null;
  const v = libres(l);
  p.ids[i] = avant ? v[v.indexOf(avant) + 1] ?? null : v[0] ?? null;
  sfx.click();
}
/** Un seul bouton : prend tout ce qui est rentré, et renvoie les mêmes ombres. Sans rien à prendre, envoie les équipes proposées. */
function toutEnvoyer() {
  const pris = [];
  for (let l = 0; l < 3; l++) if (S.missions[l] && M.reste(l) <= 0) { A.rentre(l); pris.push(game.butin); }
  for (let l = 0; l < 3; l++) if (!S.missions[l] && !A.relance(l)) { propose(l); const ids = game.plan[l].ids.filter(Boolean); if (ids.length) A.part(l, game.plan[l].h, ids); }
  game.butins = pris;
}
const nbVides = () => S.missions.filter((m) => !m).length;
const missionPrete = () => S.missions.some((m, l) => m && M.reste(l) <= 0);
const eveilVisible = () => S.eveils > 0 || S.meilleur >= 15;
// À dépenser ou à faire : pastille sur le bouton.
const eveilUtile = () => (!S.eveils && M.eclats() > 0) || Object.keys(TALENTS).some((id) => M.ouvert(id) && M.prixTalent(id) !== null && M.prixTalent(id) <= S.eclats);
let utile = false;
let cadeauPret = false;
let queteAttend = false;
let guildeAttend = false;
let cartes;
let tableaux;
let recits;
let menuAttend = false;
// Le menu : les lieux ouverts, puis tout ce qui se récupère d'un coup.
const version = creerVersion();
const DEMI = ['carte', 'album', 'journal', 'chasseur']; // à regarder : deux par ligne, sous les lieux
const MENU = [
  { id: 'quetes', nom: 'Quêtes', ouvert: () => M.quetes.ouvertes(), point: () => queteAttend, aide: () => (queteAttend ? 'Une récompense est prête' : 'Trois quêtes et un coffre par jour') },
  { id: 'guilde', nom: 'Guilde', ouvert: () => M.guilde.ouverte(), point: () => guildeAttend, aide: () => (guildeAttend ? 'On t’attend à la guilde' : `Niveau ${M.guilde.niveau()}`) },
  { id: 'palais', nom: 'Palais', ouvert: () => M.palais.ouvert(), point: () => cadeauPret, aide: () => (cadeauPret ? 'Tes ombres ont un cadeau pour toi' : 'Tes ombres s’y reposent') },
  { id: 'tour', nom: 'La Tour', ouvert: () => S.meilleur >= REGLES.tour.portail, point: () => !S.tour, aide: () => `Étage ${Math.min(REGLES.tour.etages, S.tour + 1)} à tenter` },
  { id: 'donjon', nom: 'Donjon', ouvert: () => M.donjonOuvert(), point: () => !S.donjon.descentes, aide: () => 'Dix salles à la suite' },
  { id: 'duel', nom: 'Duels', ouvert: () => M.duelOuvert(), point: () => !Object.keys(S.duels).length, aide: () => 'Toi seul contre un gardien' },
  { id: 'carte', nom: 'Carte des mondes', ouvert: () => true, point: () => false, aide: () => `Portail ${S.portail}, record ${Math.max(S.meilleur, S.portail)}` },
  { id: 'album', nom: 'Album des ombres', ouvert: () => Object.keys(S.ombres).length > 0, point: () => false, aide: () => `${ESPECES.filter((e) => S.ombres[e.id]).length} / ${ESPECES.length} cartes` },
  { id: 'journal', nom: 'Journal', ouvert: () => true, point: () => false, aide: () => 'Ce qui s’est passé' },
  { id: 'chasseur', nom: 'Carte de chasseur', ouvert: () => true, point: () => false, aide: () => journal.titre() },
  { id: 'siege', nom: 'Siège', ouvert: () => !R.ennemi?.special && M.siegeOuvert(), point: () => true, aide: () => 'Toute ton armée est attendue' },
];
// Ce qui arrive ensuite : le prochain lieu à ouvrir ou le prochain monde.
const JALONS = [[3, 'les Quêtes s’ouvrent'], [6, 'les Duels s’ouvrent'], [REGLES.tour.portail, 'la Tour s’ouvre'], [9, 'le Palais s’ouvre'], [10, 'la Guilde s’ouvre'], [12, 'le Donjon s’ouvre'], [REGLES.eveil.portail, 'l’Éveil t’attend']];
const objectif = { portail: -1, meilleur: -1, texte: '' };
function prochain() {
  if (objectif.portail === S.portail && objectif.meilleur === S.meilleur) return objectif.texte;
  objectif.portail = S.portail;
  objectif.meilleur = S.meilleur;
  const p = Math.floor((S.portail - 1) / 5) * 5 + 6;
  const j = JALONS.find(([n]) => n > S.meilleur && n > S.portail && n <= p);
  return (objectif.texte = j ? `Portail ${j[0]} : ${j[1]}` : p > S.meilleur && p <= 30 ? `Portail ${p} : un nouveau monde` : `Portail ${p} : ${M.monde(p).nom}`);
}
const cadeaux = () => (M.palais.ouvert() ? Object.keys(S.ombres).filter((id) => M.palais.cadeau(id)) : []);
const quetesPretes = () => (M.quetes.ouvertes() ? S.quetes.liste.filter((q) => M.quetes.finie(q) && !q.prise).length : 0);
const nbPrets = () => quetesPretes() + S.quetes.prets + cadeaux().length + S.missions.filter((m, l) => m && M.reste(l) <= 0).length;
/** Prend tout d'un coup. Les annonces de chaque récompense se taisent : un seul écran les résume. */
function recupere() {
  const avant = { or: S.or, eclats: S.eclats, essence: S.essence, ames: S.ames.length, et: S.armes[S.arme].et };
  const n = { quetes: 0, coffres: 0, cadeaux: 0, missions: 0 };
  game.muet = true;
  try {
    S.missions.forEach((m, l) => { if (m && M.reste(l) <= 0) { A.rentre(l); n.missions++; A.relance(l); } }); // et elles repartent
    for (const id of cadeaux()) { A.caresse(id); n.cadeaux++; }
    S.quetes.liste.forEach((q, i) => { if (M.quetes.finie(q) && !q.prise) { A.prendQuete(i); n.quetes++; } }); // après les cadeaux : ils peuvent finir une quête
    while (S.quetes.prets > 0) { A.ouvreCoffre(); n.coffres++; }
  } finally { game.muet = false; }
  const s = (x, un, des) => (x ? [`${x} ${x > 1 ? des : un}`] : []);
  ouvreEcran('recu');
  game.recu = {
    t: 0,
    source: [...s(n.quetes, 'quête', 'quêtes'), ...s(n.coffres, 'coffre', 'coffres'), ...s(n.cadeaux, 'cadeau', 'cadeaux'), ...s(n.missions, 'expédition', 'expéditions')].join('  ·  '),
    gains: [[S.or - avant.or, (x) => `+${court(x)} or`, PAL.secondary], [S.eclats - avant.eclats, (x) => `+${x} éclat${x > 1 ? 's' : ''}`, '#ffb0c0'], [S.essence - avant.essence, (x) => `+${x} essence${x > 1 ? 's' : ''}`, '#8ff0ff'],
      [S.ames.length - avant.ames, (x) => `+${x} âme${x > 1 ? 's' : ''} à lever`, '#c59aff'], [S.armes[S.arme].et - avant.et, (x) => `+${x} étoile${x > 1 ? 's' : ''} pour ton arme`, '#ffffff']].filter(([x]) => x > 0).map(([x, f, c]) => [f(x), c]),
  };
  juice.flash(PAL.secondary, 0.3, 0.4);
  sfx.powerup();
  sauver();
}
// Ombres rangées par rareté : une ligne chacune, les légendaires en premier et en plus grand.
const RANGEES = [2, 1, 0].map((n, i) => ({ y: [648, 700, 741][i], h: [50, 39, 39][i], liste: ESPECES.filter((e) => e.rar === n) }));
// Autres rangements : par niveau, ou par élément en commençant par celui que ce monde craint. Fixé à l'ouverture de l'onglet, pour que rien ne bouge sous le doigt.
const TRIS = ['Rareté', 'Niveau', 'Élément'];
// Les armes : par rang, par force, ou par étoiles. L'ordre est refait seulement en changeant de tri, d'onglet ou à une nouvelle arme : rien ne bouge sous le doigt.
const TRIS_ARMES = ['Rang', 'Force', 'Étoiles'];
const triArme = { cle: '', l: ARMES };
function armesRangees() {
  const v = S.reglages.triArme || 0;
  if (!v) return ARMES;
  const cle = `${v}|${Object.keys(S.armes).length}|${triArme.tour}`;
  if (cle === triArme.cle) return triArme.l;
  triArme.cle = cle;
  const note = (a) => (!S.armes[a.id] ? -1 : v === 1 ? M.multArme(a.id) : S.armes[a.id].et * 1000 + a.rang);
  return (triArme.l = [...ARMES].sort((a, z) => note(z) - note(a) || a.rang - z.rang));
}
const tri = { cle: '', l: RANGEES };
function rangees() {
  const v = S.reglages.tri;
  if (!v) return RANGEES;
  const cle = `${v}|${Object.keys(S.ombres).length}|${S.portail}`;
  if (cle === tri.cle) return tri.l;
  tri.cle = cle;
  const els = Object.keys(ELEMENTS);
  const f = M.monde().faible;
  const place = (e) => (e.el === f ? -1 : els.indexOf(e.el));
  const l = [...ESPECES].sort((a, z) => !!S.ombres[z.id] - !!S.ombres[a.id] || (v === 1 ? (S.ombres[z.id]?.niv ?? 0) - (S.ombres[a.id]?.niv ?? 0) : place(a) - place(z)) || z.rar - a.rar);
  return (tri.l = RANGEES.map(({ y, h }, i) => ({ y, h, liste: l.slice(i * 6, i * 6 + 6) })));
}
// Compteur de dégâts : relu 4 fois par seconde pour rester lisible.
const compteur = { t: 0, total: 0, max: 1, n: 1, lignes: Array.from({ length: 7 }, () => ({ id: null, v: 0 })) };
// Or gagné par seconde, lissé sur une vingtaine de secondes de combat : sert à dire quand un achat sera possible.
const revenu = { gagne: 0, v: 0, poids: 0 };
/** Attente avant de pouvoir payer, ou null si on ne sait pas encore. */
function attente(cout) {
  if (revenu.poids < 0.15 || !(revenu.v > 0)) return null;
  const s = (cout - S.or) / (revenu.v / revenu.poids);
  return s < 10 ? `${Math.max(1, Math.ceil(s))} s` : s < 60 ? `${Math.ceil(s / 5) * 5} s` : s < 3600 ? `${Math.ceil(s / 60)} min` : s < 86400 ? `${Math.ceil(s / 3600)} h` : null;
}
// Places dans l'équipe : une fête quand il s'en ouvre une, un rappel tant qu'il en reste à remplir.
const place = { nb: -1, libres: 0 };
const auRepos = (id) => !!ESP[id] && !S.equipe.includes(id) && !M.enMission(id);
function majPlaces() {
  const n = M.places();
  place.libres = Math.min(n - S.equipe.length, Object.keys(S.ombres).filter(auRepos).length);
  if (place.nb >= 0 && n > place.nb && !R.siege && !R.donjon) {
    journal.ecris('ombres', `Nouvelle place dans l’équipe : ${n}`);
    systeme('Une place de plus !', `TU PEUX SORTIR ${n} OMBRES`, '#8dffb0', 2.6);
    juice.flash('#8dffb0', 0.3, 0.5);
    sfx.powerup();
  }
  place.nb = n;
}
// Plus fort et déjà à toi, mais pas porté : pointe verte sur l'onglet.
const mieux = { arme: false, equipe: 0, tenue: false, cle: '', t: 0 };
function majMieux() {
  const m = M.multArme(S.arme);
  mieux.arme = Object.keys(S.armes).some((id) => M.multArme(id) > m * 1.02);
  comparePuissance();
  mieux.tenue = ecart.t.some((d) => d > 0.02);
  if (--mieux.t > 0 || M.occupe() || R.piege) return; // l'équipe se cherche au plus toutes les 5 s, et seulement si quelque chose a changé
  let niv = 0;
  for (const id in S.ombres) niv += S.ombres[id].niv;
  const cle = `${S.equipe.join()}|${niv}|${S.portail}|${S.tenue}|${M.places()}|${S.missions.map((q) => (q ? 1 : 0)).join('')}|${S.favoris.join()}`;
  if (cle === mieux.cle) return;
  mieux.cle = cle;
  mieux.t = 20;
  const g = A.meilleure(true);
  mieux.equipe = g && !g.pareil && g.gain > 0.05 ? g.gain : 0;
}
function majCompteur(dt) {
  compteur.t -= dt;
  if (compteur.t > 0) return;
  compteur.t = 0.25;
  majPlaces();
  if (!tour() && !R.donjon) majMieux();
  revenu.v += (revenu.gagne / 0.25 - revenu.v) * 0.0125;
  revenu.poids += (1 - revenu.poids) * 0.0125;
  revenu.gagne = 0;
  utile = eveilVisible() && eveilUtile();
  queteAttend = M.quetes.attend();
  guildeAttend = M.guilde.attend();
  cadeauPret = cadeaux().length > 0;
  menuAttend = nbPrets() > 0 || MENU.some((q) => q.id !== 'siege' && q.ouvert() && q.point());
  const l = compteur.lignes;
  compteur.n = 1 + S.equipe.length;
  l[0].id = null;
  l[0].v = M.mesure();
  for (let i = 1; i < l.length; i++) { l[i].id = S.equipe[i - 1] ?? null; l[i].v = l[i].id ? M.mesure(l[i].id) : -1; }
  l.sort((a, z) => z.v - a.v);
  compteur.max = Math.max(1, l[0].v);
  compteur.total = 0;
  for (let i = 0; i < compteur.n; i++) compteur.total += l[i].v;
}
const aide = () => { game.aide = game.eveil ? 'eveil' : game.ecran; sfx.click(); };
function b(id, x, y, w, h, agir, plus) { boutons.push({ id, x, y, w, h, agir, ...plus }); }

const lanceTech = () => { if (R.charge >= 1 && R.phase === 'combat' && !anim.cine) { anim.cine = TUNING.cine; tone({ type: 'sawtooth', freq: 200, to: 900, dur: 0.6, vol: 0.16 }); sfx.powerup(); } else emet('refus'); };

// Ombre montrée dans la fiche : la dernière touchée, sinon la première de l'équipe.
const ombreVue = () => (game.ombre && S.ombres[game.ombre] ? game.ombre : S.equipe[0] ?? Object.keys(S.ombres)[0]);

const ongletsAuto = () => [['ames', 'Âmes'], ['achats', 'Achats']].forEach(([id, texte], i) => b(`va${id}`, 24 + i * 250, 18, 242, 50, () => { ouvreEcran(id); sfx.click(); }, { genre: 'lot', texte, on: game.ecran === id }));
function listeBoutons() {
  boutons = [];
  if (game.onglet !== 2) tri.cle = '';
  if (game.absent) {
    const c = game.absent.conseil ??= conseil();
    b('ok', 62, 748, 416, 58, () => { game.absent = null; sfx.coin(); }, { genre: 'fin', texte: 'Continuer' });
    b('conseil', 62, 656, 416, 76, () => { game.absent = null; sfx.coin(); c.agir(); }, { genre: 'plein', texte: c.texte, coul: '#2f8f5b', taille: 25 });
    return;
  }
  if (game.tenue) return b('ok', 0, 0, W, H, () => { if (game.tenue.t > 0.8) game.tenue = null; }, { genre: 'rien' });
  if (game.reveil) return b('ok', 0, 0, W, H, () => { if (game.reveil.t > 1.2) { game.reveil = null; ouvreEveil('arbre'); sfx.click(); } }, { genre: 'rien' });
  if (game.recit) return b('ok', 0, 0, W, H, () => { if (game.recit.t > 0.5) game.recit.t = Math.max(game.recit.t, game.recit.fin - 0.3); }, { genre: 'rien' });
  if (game.aide) return b('ok', 0, 0, W, H, () => { game.aide = null; sfx.click(); }, { genre: 'rien' });
  if (game.eveil === 'confirme') {
    b('non', 44, 776, 216, 64, () => { ouvreEveil('arbre'); sfx.click(); }, { genre: 'fin', texte: 'Pas encore' });
    b('oui', 280, 776, 216, 64, A.eveille, { genre: 'plein', texte: 'M’éveiller', coul: '#c9402a' });
    return;
  }
  if (game.eveil) {
    VOIES.forEach((v, j) => b(`voie${j}`, 20 + j * 101, 104, 96, 46, () => { game.voie = j; game.talent = v.talents[0].id; sfx.click(); }, { genre: 'voie', v, j }));
    for (const t of VOIES[game.voie].talents) { const [x, y, w] = placeTalent(t); b(t.id, x, y, w, 84, () => { game.talent = t.id; sfx.click(); }, { genre: 'talent', t }); }
    const c = M.prixTalent(game.talent);
    if (c !== null) b('apprend', 350, 690, 152, 56, () => A.apprend(game.talent), { genre: 'plein', texte: `Apprendre · ${c}`, coul: M.ouvert(game.talent) && S.eclats >= c ? '#2f8f5b' : PAL.muted, taille: 19 });
    b('fermer', 24, 868, 156, 60, () => { ouvreEveil(null); sfx.click(); }, { genre: 'fin', texte: 'Fermer' });
    const n = M.eclats();
    b('aide', 456, 868, 60, 60, aide, { genre: 'fin', texte: '?', taille: 30 });
    b('eveiller', 192, 868, 252, 60, () => { if (n) { ouvreEveil('confirme'); sfx.click(); } else emet('refus'); }, { genre: 'plein', texte: n ? `S’éveiller : +${n} éclat${n > 1 ? 's' : ''}` : `S’éveiller : portail ${REGLES.eveil.portail}`, coul: n ? '#c9402a' : PAL.muted, taille: 20 });
    return;
  }
  if (game.ecran) {
    if (game.ecran === 'palais') { salle_.boutons(b, () => { ouvreEcran(null); sfx.click(); }); if (!salle_.B.decore) b('aide', 456, 858, 60, 68, aide, { genre: 'fin', texte: '?', taille: 30 }); return; }
    if (game.butinCoffre) { b('ok', 0, 0, W, H, () => { if (game.butinCoffre.t > 0.9) { game.butinCoffre = null; sfx.click(); } }, { genre: 'rien' }); return; }
    const avant = game.ecran === 'confort' ? 'reglages' : game.ecran === 'fresque' ? 'album' : game.ecran === 'fiche' && game.album ? (game.album === true ? 'album' : game.album) : null;
    b('fermer', 24, 868, AIDES[game.ecran] ? 420 : 492, 60, () => { ouvreEcran(avant); sfx.click(); }, { genre: 'fin', texte: avant ? 'Retour' : 'Fermer' });
    if (AIDES[game.ecran]) b('aide', 456, 868, 60, 60, aide, { genre: 'fin', texte: '?', taille: 30 });
    if (PAGES[game.ecran]) PAGES[game.ecran].forEach((q, i) => b(q.id, 24, 96 + i * 94, 492, 84, q.agir, { genre: 'reglage', q }));
    if (game.ecran === 'reglages') {
      b('atelier', 24, 782, 492, 56, () => { sauver(); location.href = '../../'; }, { genre: 'fin', texte: 'Retour à l’atelier' });
    }
    else if (game.ecran === 'menu') {
      const l = MENU.filter((q) => q.ouvert());
      const lieux = l.filter((q) => !DEMI.includes(q.id));
      const va = (q, x, y, w) => b(q.id, x, y, w, 67, () => { ouvreEcran(q.id); sfx.click(); }, { genre: 'lieu', q });
      lieux.forEach((q, i) => va(q, 24, 90 + i * 74, 492));
      l.filter((q) => DEMI.includes(q.id)).forEach((q, i) => va(q, 24 + (i % 2) * 250, 90 + (lieux.length + (i >> 1)) * 74, 242));
      const n = nbPrets();
      if (M.quetes.ouvertes()) b('tout', 24, 768, 492, 72, () => (n ? recupere() : emet('refus')), { genre: 'plein', texte: n ? `Tout récupérer (${n})` : 'Rien à récupérer', coul: n ? '#2f8f5b' : PAL.muted, taille: 25 });
    } else if (game.ecran === 'recu') { /* seulement « Fermer » */ }
    else if (game.ecran === 'fiche') {
      b('favorite', 190, 766, 160, 46, () => { A.favorite(ombreVue()); sfx.select(); sauver(); }, { genre: 'coeur' });
      const l = cartes.suite();
      const va = (d) => () => { game.ombre = l[(l.indexOf(ombreVue()) + d + l.length) % l.length]; sfx.click(); };
      if (l.length > 1) { b('avant', 24, 768, 150, 72, va(-1), { genre: 'fleche', s: -1 }); b('apres', 366, 768, 150, 72, va(1), { genre: 'fleche', s: 1 }); }
    } else if (game.ecran === 'album') {
      b('fresque', 150, 712, 240, 48, () => { ouvreEcran('fresque'); sfx.click(); }, { genre: 'plein', texte: 'Voir la fresque', taille: 21 });
      cartes.page(game.page).forEach((e, i) => { const [x, y] = cartes.place(i); b(`m${e.id}`, x, y, cartes.MW, cartes.MH, () => { if (!S.ombres[e.id]) return emet('refus'); game.ombre = e.id; ouvreEcran('fiche'); game.album = true; sfx.click(); }, { genre: 'rien' }); });
      const va = (d) => () => { game.page = (game.page + d + 3) % 3; sfx.click(); };
      b('avant', 24, 768, 150, 72, va(-1), { genre: 'fleche', s: -1 }); b('apres', 366, 768, 150, 72, va(1), { genre: 'fleche', s: 1 });
    } else if (game.ecran === 'journal') {
      const n = journal.pages();
      const va = (d) => () => { game.feuille = (game.feuille + d + n) % n; sfx.click(); };
      if (n > 1) { b('avant', 24, 768, 150, 72, va(-1), { genre: 'fleche', s: -1 }); b('apres', 366, 768, 150, 72, va(1), { genre: 'fleche', s: 1 }); }
    } else if (game.ecran === 'fresque') {
      b('toile', 0, 104, W, 740, () => { const id = tableaux.sous(input.pointer.x, input.pointer.y); if (!id) return; if (!S.ombres[id]) return emet('refus'); game.ombre = id; ouvreEcran('fiche'); game.album = 'fresque'; sfx.click(); }, { genre: 'rien' });
    } else if (game.ecran === 'chasseur') {
      if (journal.titres().length > 1) b('titre', 282, 372, 200, 52, () => { journal.titreSuivant(); sfx.click(); sauver(); }, { genre: 'contour', texte: 'Changer de titre', taille: 19 });
    } else if (game.ecran === 'heros') {
      compareTenue();
      const l = S.tenues;
      const va = (d) => () => { game.pose = l[(Math.max(0, l.indexOf(game.pose)) + d + l.length) % l.length]; sfx.click(); };
      if (l.length > 1) { b('avant', 24, 784, 100, 68, va(-1), { genre: 'fleche', s: -1 }); b('apres', 416, 784, 100, 68, va(1), { genre: 'fleche', s: 1 }); }
      const on = game.pose === S.tenue;
      b('porter', 136, 784, 268, 68, () => { if (!on) { A.habille(game.pose); sauver(); } }, { genre: 'plein', texte: on ? 'Tenue portée' : 'Porter cette tenue', coul: on ? PAL.muted : PAL.primary, taille: 23 });
    } else if (game.ecran === 'carte') { /* seulement « Fermer » */ }
    else if (game.ecran === 'donjon') descente.boutonsEntree(b);
    else if (game.ecran === 'guilde') hall.boutons(b);
    else if (game.ecran === 'quetes') {
      S.quetes.liste.forEach((q, i) => {
        const y = 156 + i * 136;
        if (M.quetes.finie(q)) { if (!q.prise) b(`q${i}`, 356, y + 68, 144, 44, () => A.prendQuete(i), { genre: 'plein', texte: 'Prendre', coul: '#2f8f5b' }); }
        else if (!S.quetes.change) b(`c${i}`, 356, y + 70, 144, 40, () => A.changeQuete(i), { genre: 'fin', texte: 'Changer', taille: 17 });
      });
      const n = S.quetes.prets;
      b('coffre', 176, 770, 324, 64, () => A.ouvreCoffre(), { genre: 'plein', texte: n > 1 ? `Ouvrir (${n} coffres)` : 'Ouvrir le coffre', coul: n ? (M.quetes.dore() ? '#b8801a' : '#2f8f5b') : PAL.muted, taille: 23 });
    } else if (game.ecran === 'achats') {
      ongletsAuto();
      CASES.forEach(([k, q], i) => b(`auto${k}`, 24, 146 + i * 104, 492, 92, q.agir, { genre: 'reglage', q }));
      GARDES.forEach((texte, i) => { const v = REGLES.achat.gardes[i]; b(`garde${i}`, 24 + i * 167, 736, 158, 50, () => { A.regleGarde(v); sfx.click(); sauver(); }, { genre: 'lot', texte, on: S.reglages.garde === v }); });
    } else if (game.ecran === 'ames') {
      ongletsAuto();
      AUTOS.forEach(([v, nom, coul], i) => b(`tout${i}`, 108 + i * 138, 126, 132, 42, () => { for (const e of ESPECES) A.regleAme(e.id, v); sfx.click(); sauver(); }, { genre: 'plein', texte: nom, coul, taille: 19 }));
      PAR_RANG.forEach((e, i) => b(`a${e.id}`, 24 + (i % 2) * 250, 182 + Math.floor(i / 2) * 75, 242, 69, () => { A.regleAme(e.id, AUTOS[(AUTOS.indexOf(autoDe(e.id)) + 1) % 3][0]); sfx.click(); sauver(); }, { genre: 'auto', e }));
    } else if (game.ecran === 'tour') {
      for (let i = 0; i < 4; i++) b(`e${i}`, 206 + i * 79, 588, 73, 42, () => { if (S.equipes[i]) { A.rappelle(i); sauver(); } else { ouvreEcran('equipes'); sfx.click(); } }, { genre: 'equipe', i });
      precharge('tour');
      if (S.tour < REGLES.tour.etages) b('monte', 206, 782, 310, 70, () => { A.monte(); if (tour()) { ouvreEcran(null); game.tourRes = null; } }, { genre: 'plein', texte: `Monter à l’étage ${S.tour + 1}`, coul: '#2f8f5b', taille: 23 });
    } else if (game.ecran === 'duel') {
      arene.boutons(b, game.duelRes, () => { game.duelRes = null; }, (id, rang) => { A.duel(id, rang); if (R.duel) ouvreEcran(null); });
    } else if (game.ecran === 'siege') {
      if (M.siegeOuvert()) b('livrer', 24, 776, 492, 78, () => { const res = game.siegeRes; if (res?.gagne) { game.siegeRes = null; sfx.click(); return; } A.siege(); if (R.siege) ouvreEcran(null); }, { genre: 'plein', texte: game.siegeRes ? (game.siegeRes.gagne ? 'Voir le siège suivant' : 'Retenter') : 'Livrer bataille', coul: '#c9402a', taille: 28 });
    } else if (game.ecran === 'equipes') {
      for (let i = 0; i < 4; i++) {
        const y = 126 + i * 116;
        b(`sauve${i}`, 262, y + 8, 116, 40, () => A.enregistre(i), { genre: 'fin', texte: 'Enregistrer', taille: 17 });
        if (S.equipes[i]) b(`rappel${i}`, 388, y + 8, 116, 40, () => { A.rappelle(i); sauver(); }, { genre: 'plein', texte: memeEquipe(i) ? 'Sortie' : 'Sortir', coul: memeEquipe(i) ? PAL.muted : PAL.primary, taille: 18 });
      }
    } else {
      const n = S.missions.filter((m, l) => m && M.reste(l) <= 0).length;
      if (n || (nbVides() && Object.keys(S.ombres).some(auRepos))) b('expetout', 262, 18, 254, 50, toutEnvoyer, { genre: 'plein', texte: n ? 'Récupérer et renvoyer' : 'Tout envoyer', coul: '#2f8f5b', taille: 20 });
    LIEUX.forEach((_, l) => {
      const y = 104 + l * 252;
      const m = S.missions[l];
      if (m) {
        if (M.reste(l) <= 0) b(`rentre${l}`, 330, y + 84, 172, 60, () => A.rentre(l), { genre: 'plein', texte: 'Récupérer', coul: '#2f8f5b' });
        else b(`rappelle${l}`, 330, y + 90, 172, 48, () => { A.rappel(l); propose(l); }, { genre: 'fin', texte: 'Rappeler', taille: 18 });
        return;
      }
      if (!game.plan[l]) return;
      for (let i = 0; i < 3; i++) b(`p${l}${i}`, 40 + i * 92, y + 78, 84, 72, () => change(l, i), { genre: 'place', l, i });
      DUREES.forEach((h, i) => b(`h${l}${h}`, 330 + i * 59, y + 78, 54, 42, () => { game.plan[l].h = h; sfx.click(); }, { genre: 'plein', texte: h < 1 ? '15 min' : `${h} h`, coul: game.plan[l].h === h ? PAL.primary : PAL.muted, taille: h < 1 ? 15 : 18 }));
      const ids = game.plan[l].ids.filter(Boolean);
      b(`part${l}`, 330, y + 130, 172, 52, () => { A.part(l, game.plan[l].h, ids); }, { genre: 'plein', texte: 'Envoyer', coul: ids.length ? '#2f8f5b' : PAL.muted });
    });
    }
    return;
  }
  if (game.stats) {
    if (game.source) return b('ok', 0, 0, W, H, () => { game.source = null; sfx.click(); }, { genre: 'rien' });
    SOURCES.forEach((k, i) => { if (k) b(`src${k}`, 36, 158 + i * 75, 468, 69, () => { game.source = k; sfx.click(); }, { genre: 'rien' }); });
    return b('ok', 0, 0, W, H, () => { ouvreStats(false); sfx.click(); }, { genre: 'rien' });
  }
  if (R.duel) return b('fuite', 386, 918, 130, 34, A.duelQuitte, { genre: 'fin', texte: 'Abandonner', taille: 16 });
  if (R.donjon) { descente.boutons(b, lanceTech); return; }
  if (R.siege) {
    b('assaut', 24, 628, 492, 88, bataille.lance, { genre: 'assaut' });
    b('retraite', 150, 884, 240, 50, A.siegeQuitte, { genre: 'fin', texte: 'Battre en retraite', taille: 18 });
    return;
  }
  if (R.rencontre) {
    const q = R.rencontre;
    const passe = (texte) => b('rnon', q.offres ? 150 : 24, q.offres ? 878 : 780, 240, q.offres ? 50 : 76, () => A.repond(-1), { genre: 'fin', texte: `${texte} (${Math.ceil(q.t)})` });
    if (q.offres) q.offres.forEach((x, i) => b(`r${i}`, 20 + i * 169, 676, 162, 190, () => A.repond(i), { genre: 'offre', offre: x }));
    else b('r0', 276, 780, 240, 76, () => A.repond(0), { genre: 'plein', texte: { rouge: 'Entrer', coffre: 'Ouvrir', rival: 'Se battre' }[q.type], coul: '#c9402a', taille: 24 });
    passe({ rouge: 'Contourner', coffre: 'Laisser', rival: 'L’ignorer', marchand: 'Non merci' }[q.type]);
    return;
  }
  if (aChoisir()) {
    const a = R.choix;
    b('leve', 24, 676, 240, 176, S.ombres[a.id] ? A.nourrit : A.leve, { genre: 'leve', a });
    b('absorbe', 276, 676, 240, 176, A.absorbe, { genre: 'absorbe', a });
    b('tame', 24, 858, 240, 38, () => A.toujours('ame'), { genre: 'contour', texte: 'Toujours prendre' });
    b('tabs', 276, 858, 240, 38, () => A.toujours('absorbe'), { genre: 'contour', texte: 'Toujours absorber' });
    b('range', 150, 906, 240, 46, A.range, { genre: 'fin', texte: `Garder pour plus tard (${Math.ceil(a.t)})` });
    return;
  }
  if (spectacle()) return b('ok', 0, 0, W, H, () => { game.spectacle = 0; sfx.click(); }, { genre: 'rien' });
  const pouce = S.reglages.main > 0 && !tour();
  if (pouce) tiroir();
  else {
  if (!tour()) b('stats', 12, 64, 92, 40, () => { ouvreStats(true); sfx.click(); }, { genre: 'contour', texte: 'Mes stats' });
  if (eveilVisible() && !tour()) b('eveil', 110, 64, 82, 40, () => { ouvreEveil('arbre'); sfx.click(); }, { genre: 'contour', texte: 'Éveil', point: utile });
  if (!tour()) b('reglages', 454, 90, 72, 52, () => { ouvreEcran('reglages'); sfx.click(); }, { genre: 'roue' });
  if (M.connu() && !tour()) b('vite', 452, 46, 74, 38, bascule, { genre: 'vite' });
  if (tour()) b('quitte', 12, 64, 80, 40, A.descend, { genre: 'contour', texte: 'Quitter' });
  else if (!R.piege && S.meilleur > 1) b('menu', 12, 112, 92, 46, () => { ouvreEcran('menu'); sfx.click(); }, { genre: 'contour', texte: 'Menu', taille: 19, point: menuAttend });
  }
  if (!tour() && !R.piege && !pouce) b('spectacle', 12, 114, 50, 44, lanceSpectacle, { genre: 'oeil' });
  if (version.prete() && !R.piege) b('maj', 366, 150, 160, 44, () => { sauver(); location.reload(); }, { genre: 'plein', texte: 'Mettre à jour', taille: 19 });
  b('compteur', 8, 511, 524, 44, () => { game.compteur = !game.compteur; store.set('compteur', game.compteur); sfx.click(); }, { genre: 'compteur' });
  b('tech', 386, 560, 142, 52, lanceTech, { genre: 'tech' });
  if (!R.bossOk && !pouce) b('defi', 190, 428 - 330, 160, 40, A.defie, { genre: 'plein', texte: 'Défier le boss', coul: PAL.danger });
  if (place.libres > 0 && !anim.rideau && !tour() && !R.piege && R.phase !== 'choix') b('place', W / 2 - 132, 474, 264, 36, () => { game.onglet = 2; sfx.click(); }, { genre: 'place1' });
  for (let i = 0; i < 4; i++) b(`o${i}`, 8 + i * 131, 894, 131, 58, () => { game.onglet = i; triArme.tour = anim.t; sfx.click(); }, { genre: 'onglet', i });
  if (game.onglet === 0) {
    if (S.record > 1) b('ames', 290, 618, 74, 34, () => { ouvreEcran('ames'); sfx.click(); }, { genre: 'contour', texte: 'Auto' }); // à côté des achats : la droite de la scène reste aux monstres
    LIGNES.forEach(([k, nom, effet], i) => b(k, 372, 659 + i * 58, 152, 48, () => A.ameliore(k, S.reglages.lot), { genre: 'cout', k, nom, effet, ...M.lot(k), max: S[k] >= REGLES.maxi[k], repete: true }));
    LOTS.forEach(([v, texte], i) => b(`lot${i}`, 372 + i * 52, 618, 48, 34, () => choisitLot(v), { genre: 'lot', texte, on: S.reglages.lot === v }));
  } else if (game.onglet === 1) {
    b('triarme', 372, 610, 154, 34, () => { S.reglages.triArme = ((S.reglages.triArme || 0) + 1) % 3; sfx.click(); sauver(); }, { genre: 'tri', texte: TRIS_ARMES[S.reglages.triArme || 0] });
    armesRangees().forEach((a, i) => b(a.id, 14 + (i % 8) * 64.4, 648 + Math.floor(i / 8) * 56, 60, 53, () => { if (S.armes[a.id]) { vu(`a:${a.id}`); game.arme = a.id; sfx.click(); } else emet('refus'); }, { genre: 'arme', arme: a }));
    b('forge', 372, 824, 152, 52, () => A.forge(game.arme, S.reglages.lot), { genre: 'cout', ...M.lotArme(game.arme), repete: true });
    b('lot', 312, 824, 54, 52, lotSuivant, { genre: 'lot', texte: LOTS.find(([v]) => v === S.reglages.lot)[1], on: true });
    if (S.arme !== game.arme) b('equipe', 204, 824, 102, 52, () => A.equipe(game.arme), { genre: 'plein', texte: 'Équiper' });
  } else if (game.onglet === 2) {
    for (const l of rangees()) l.liste.forEach((e, i) => b(e.id, 14 + i * 85.8, l.y, 83, l.h, () => { if (!S.ombres[e.id]) return emet('refus'); if (ombreVue() === e.id) ouvreEcran('fiche'); vu(`o:${e.id}`); game.ombre = e.id; sfx.click(); }, { genre: 'ombre', e }));
    const id = ombreVue();
    if (id) {
      const mis = M.enMission(id);
      b('fiche', 14, 784, 368, 98, () => { ouvreEcran('fiche'); sfx.click(); }, { genre: 'rien' });
      b('sort', 388, 832, 126, 44, () => { vu(`o:${id}`); if (mis) ouvreEcran('expe'); else A.ombre(id); }, { genre: 'plein', texte: mis ? 'En mission' : S.equipe.includes(id) ? 'Ranger' : 'Sortir', coul: mis || S.equipe.includes(id) ? PAL.muted : PAL.primary });
      b('equipes', 14, 612, 73, 33, () => { ouvreEcran('equipes'); sfx.click(); }, { genre: 'contour', texte: `Équipe ${S.equipe.length}/${M.places()}`, taille: 15 });
      for (let i = 0; i < 4; i++) b(`e${i}`, 90 + i * 32, 612, 30, 33, () => { if (S.equipes[i]) { A.rappelle(i); sauver(); } else { ouvreEcran('equipes'); sfx.click(); } }, { genre: 'equipe', i });
      b('mieux', 219, 612, 72, 33, meilleure, { genre: 'contour', texte: 'Meilleure', taille: 15, vert: mieux.equipe > 0 });
      b('tri', 380, 612, 70, 33, () => { S.reglages.tri = (S.reglages.tri + 1) % 3; sfx.click(); sauver(); }, { genre: 'tri' });
      b('expe', 294, 612, 83, 33, () => { ouvreEcran('expe'); sfx.click(); }, { genre: 'contour', texte: 'Expéditions', taille: 14, point: missionPrete() });
    }
    if (S.ames.length) b('ames', 453, 612, 73, 33, () => A.sort(0), { genre: 'plein', texte: `Âmes : ${S.ames.length}`, taille: 15 });
  } else { comparePuissance(); TENUES.forEach((x, i) => b(`t${i}`, 14 + (i % 4) * 129, 620 + Math.floor(i / 4) * 134, 125, 130, () => { vu(`t:${i}`); if (S.tenue === i) { ouvreEcran('heros'); sfx.click(); } else A.habille(i); }, { genre: 'tenue', i })); }
}

// Avant / après : ce que change une tenue, comparée à celle portée.
const COMPARE = [['Attaque', () => M.attaque(), court], ['Vie', () => M.vieMax(), court], ['Coups par seconde', () => M.cadence(), (v) => v.toFixed(2).replace('.', ',')], ['Critique', () => M.crit(), (v) => pct(v)],
  ['Dégâts d’un critique', () => M.critDegats(), (v) => `×${v.toFixed(1).replace('.', ',')}`], ['Dégâts des ombres', () => M.multOmbre(), (v) => `×${v.toFixed(2).replace('.', ',')}`], ['Or gagné', () => M.multOr(), (v) => `×${v.toFixed(2).replace('.', ',')}`]];
const ecart = { cle: '', l: [], cleT: '', t: [] };
/** Lit une valeur comme si cette tenue était portée. */
function avecTenue(i, f) { const t = S.tenue; S.tenue = i; try { return f(); } finally { S.tenue = t; } }
function compareTenue() {
  const cle = `${game.pose}|${S.tenue}|${S.arme}`;
  if (cle === ecart.cle) return;
  ecart.cle = cle;
  const lis = () => COMPARE.map(([, f]) => f());
  const a = lis();
  const z = avecTenue(game.pose, lis);
  ecart.l = COMPARE.map(([nom, , ecris], k) => ({ nom, de: ecris(a[k]), a: ecris(z[k]), mieux: z[k] > a[k] })).filter((q) => q.de !== q.a);
}
/** Pour chaque tenue, la puissance gagnée ou perdue. */
function comparePuissance() {
  const cle = `${S.tenue}|${S.tenues.length}|${S.arme}|${S.equipe.join()}`;
  if (cle === ecart.cleT) return;
  ecart.cleT = cle;
  const p = M.puissance();
  ecart.t = TENUES.map((_, i) => (S.tenues.includes(i) ? avecTenue(i, () => M.puissance()) / p - 1 : 0));
}
const signe = (x) => (x >= 9 ? `×${court(x + 1)}` : `${x < 0 ? '−' : '+'}${pct(Math.abs(x))}`);
const VERT = '#8dffb0';
const ROUGE = '#ff9aa6';
function pointe(x, y, haut, t = 6) { dur(ctx, [x, y - (haut ? t : -t), x + t, y + (haut ? t : -t) * 0.7, x - t, y + (haut ? t : -t) * 0.7]); ctx.fillStyle = haut ? VERT : ROUGE; ctx.fill(); }

function meilleure() {
  const g = A.meilleure();
  if (!g) return;
  sauver();
  mieux.equipe = 0;
  if (g.pareil) sfx.click();
  annonce(g.pareil ? 'Déjà la meilleure !' : 'Meilleure équipe', g.gain > 0.005 ? `DÉGÂTS +${pct(g.gain)}` : `POUR ${M.monde().nom.toUpperCase()}`, PAL.accent, 1.6);
}
/** « Jeu à une main » : les boutons du haut rangés dans un tiroir, au bas de la scène, du côté du pouce. */
function lanceSpectacle() { game.spectacle = anim.t || 0.01; game.tiroir = false; vueS.t = 0; vueS.x = 270; vueS.k = 1; sfx.click(); }
function tiroir() {
  const g = S.reglages.main === 1;
  const bas = 432;
  b('pouce', g ? 10 : W - 70, bas, 60, 48, () => { game.tiroir = !game.tiroir; sfx.click(); }, { genre: 'pouce', point: menuAttend || utile });
  if (!R.bossOk) b('defi', g ? 78 : W - 238, bas + 4, 160, 40, A.defie, { genre: 'plein', texte: 'Défier le boss', coul: PAL.danger });
  if (!game.tiroir) return;
  const l = [];
  const ouvre = (v) => () => { ouvreEcran(v); sfx.click(); };
  if (S.meilleur > 1 && !R.piege) l.push(['menu', 'Menu', ouvre('menu'), menuAttend]);
  l.push(['reglages', 'Réglages', ouvre('reglages')], ['stats', 'Mes stats', () => { game.tiroir = false; ouvreStats(true); sfx.click(); }]);
  if (eveilVisible()) l.push(['eveil', 'Éveil', () => { game.tiroir = false; ouvreEveil('arbre'); sfx.click(); }, utile]);
  if (M.connu()) l.push(['vite', S.reglages.vite ? `Vitesse ×${M.vite()}` : 'Vitesse ×1', bascule]);
  l.push(['spectacle', 'Spectacle', lanceSpectacle]);
  l.forEach(([id, texte, agir, point], i) => b(id, g ? 10 : W - 190, bas - 56 - i * 56, 180, 50, agir, { genre: 'contour', texte, taille: 21, point }));
}
const memeEquipe = (i) => { const e = S.equipes[i]; return !!e && e.length === S.equipe.length && e.every((id) => S.equipe.includes(id)); };

let tenu = 0;
let tenuId = null;
// Personne ne touche l'écran : le jeu s'assombrit et dessine moins souvent. Les règles, elles, gardent leur rythme.
const eco = { t: 0, dessin: 0, permis: !params.test || !!params.get('eco') };
const endormi = () => eco.permis && S.reglages.eco && game.mode === 'play' && eco.t > TUNING.eco;
const geste = { on: false, x: 0, y: 0, id: null, t: 0 };
/** Le panneau du bas montre un onglet, et rien d'autre par-dessus. */
const panneauLibre = () => !game.ecran && !game.eveil && !game.stats && !game.tenue && !game.absent && !game.reveil && !game.recit && !game.aide && !game.spectacle && !M.occupe() && !R.piege && R.phase !== 'choix';
function commandes(dt) {
  const p = input.pointer;
  const reveille = endormi();
  eco.t = p.down || input.anyPressed() ? 0 : eco.t + dt;
  if (reveille && !eco.t) return; // ce toucher rallume, il n'appuie sur rien
  if (R.duel && !game.ecran) {
    const x = p.pressed && boutons.find((q) => p.x >= q.x && p.x <= q.x + q.w && p.y >= q.y && p.y <= q.y + q.h);
    if (x) x.agir();
    else arene.gestes(false);
    return;
  }
  if (anim.scene && !game.ecran && ((p.pressed && p.y < HAUT) || input.pressed('action'))) { anim.scene.t = Math.max(anim.scene.t, TUNING.leveToi - 0.02); return; }
  if (p.pressed) {
    game.clavier = false;
    const x = boutons.find((q) => p.x >= q.x && p.x <= q.x + q.w && p.y >= q.y && p.y <= q.y + q.h);
    if (p.y > 606 && p.y < 890 && panneauLibre()) { geste.on = true; geste.x = p.x; geste.y = p.y; geste.id = x?.id ?? null; geste.t = 0; tenuId = null; } // on attend de savoir si le doigt glisse
    else if (x) { anim.appui = x.id; anim.tAppui = anim.t; x.agir(); tenuId = x.repete ? x.id : null; tenu = 0.4; } else if (game.ecran === 'palais') salle_.debut(p); else if (p.y < HAUT && R.siege) A.siegeTape(); else if (p.y < HAUT && (!M.occupe() || R.donjon?.phase === 'combat')) A.tape();
  }
  if (geste.on) {
    geste.t += dt;
    const gx = p.x - geste.x;
    const gy = Math.abs(p.y - geste.y);
    const q = geste.id && boutons.find((z) => z.id === geste.id);
    if (Math.abs(gx) > 44 && Math.abs(gx) > gy * 1.5) { // glissé : l'onglet d'à côté
      geste.on = false;
      const n = clamp(game.onglet + (gx < 0 ? 1 : -1), 0, 3);
      if (n !== game.onglet) { game.onglet = n; triArme.tour = anim.t; sfx.click(); }
    } else if (!p.down) { geste.on = false; if (q && Math.abs(gx) < 24 && gy < 24) { anim.appui = q.id; anim.tAppui = anim.t; q.agir(); } } else if (q?.repete && geste.t > 0.28 && Math.abs(gx) < 14 && gy < 20) { geste.on = false; q.agir(); tenuId = q.id; tenu = 0.12; }
  }
  // Tenir un bouton d'amélioration l'enfonce en continu.
  if (p.down && tenuId) {
    tenu -= dt;
    if (tenu <= 0) { tenu = 0.07; const x = boutons.find((q) => q.id === tenuId); if (x && S.or >= x.cout && !x.max) x.agir(); }
  } else tenuId = null;
  // Clavier : flèches pour choisir, Espace pour valider, X pour la technique.
  const dx = +input.pressed('right') - +input.pressed('left');
  const dy = +input.pressed('down') - +input.pressed('up');
  let c = boutons.find((q) => q.id === game.curseur);
  if (dx || dy) {
    game.clavier = true;
    if (!c) c = boutons.find((q) => q.id === 'force') ?? boutons[0];
    else {
      const cx = c.x + c.w / 2;
      const cy = c.y + c.h / 2;
      let mieux = 1e9;
      for (const q of boutons) {
        const ux = q.x + q.w / 2 - cx;
        const uy = q.y + q.h / 2 - cy;
        const av = ux * dx + uy * dy;
        if (av < 8) continue;
        const note = av + Math.abs(ux * dy + uy * dx) * 2.2;
        if (note < mieux) { mieux = note; c = q; }
      }
    }
    game.curseur = c.id;
    sfx.click();
  }
  if (input.pressed('action')) {
    if (game.absent || game.tenue || game.reveil || game.stats || game.butinCoffre || game.aide || game.recit || spectacle()) boutons[0].agir();
    else if (c && game.clavier) c.agir();
    else if (game.ecran === 'palais') salle_.caresse();
    else if (R.siege) A.siegeTape();
    else if (R.donjon && R.donjon.phase !== 'combat') { game.clavier = true; game.curseur = boutons[0].id; } else if (aChoisir()) { game.clavier = true; game.curseur = 'leve'; } else if (R.rencontre) { game.clavier = true; game.curseur = 'rnon'; } else A.tape();
  }
  if (input.pressed('action2') && R.siege && !game.ecran) bataille.lance();
  else if (input.pressed('action2') && (!M.occupe() || R.donjon?.phase === 'combat') && !game.eveil && !game.reveil && !game.ecran) lanceTech();
}

// ---------- Logique ----------
const absente = (i) => R.piege?.k === 'duel' || R.ennemi?.special === 'rival' || R.ennemi?.regle === 'seul' || (R.ennemi?.regle === 'duo' && i > 1) || R.foudre.i === i;
/** L'élan part juste avant le coup que la logique va donner : l'image touche quand les dégâts tombent. */
function avance(u, retour, reste, elan, pret) {
  if (retour >= 0) return retour;
  if (pret && reste < elan) return -Math.max(0, reste) / elan;
  return u !== null && u < 0 && u > -0.6 ? 0.45 : null; // cible perdue en plein élan : on revient
}
function majAttaques(dt) {
  const combat = R.phase === 'combat' && !!R.ennemi;
  for (let i = 0; i < anim.ombres.length; i++) {
    const e = ESP[S.equipe[i]];
    if (!e) { anim.ombres[i] = -1; anim.uo[i] = null; continue; }
    if (anim.ombres[i] >= 0) { anim.ombres[i] += dt / Math.min(0.55, 0.52 / e.vit); if (anim.ombres[i] >= 1) anim.ombres[i] = -1; }
    const u = avance(anim.uo[i], anim.ombres[i], R.coupsOmbres[i], Math.min(0.42, 0.44 / e.vit), combat && !absente(i) && !(R.piege?.k === 'cocon' && R.piege.cible === i));
    if (u === 0.45 && anim.ombres[i] < 0) anim.ombres[i] = u;
    anim.uo[i] = u;
  }
  const gros = combat && TUNING.attaques[typeDe(ESP[R.ennemi.id])]; // ces attaques durent plus longtemps qu'un coup de griffe ; les dégâts tombent au même moment
  if (anim.ennemi >= 0) { anim.ennemi += dt / (gros ? gros.retour : 0.5); if (anim.ennemi >= 1) anim.ennemi = -1; }
  const avant = anim.ue;
  anim.ue = combat ? avance(null, anim.ennemi, R.attE, gros ? gros.elan : 0.45, true) : null;
  if (gros && avant !== null && avant < -0.44 && anim.ue >= -0.44) { // l'attaque part
    const b = R.ennemi.boss ? 1 : 0.6;
    const [f1, f2, d, g1, g2] = gros.son;
    tone({ noise: true, freq: f1, to: f2, dur: d, vol: 0.2 * b, attack: 0.08 });
    tone({ type: 'sawtooth', freq: g1, to: g2, dur: d * 0.85, vol: 0.12 * b, attack: 0.05 });
    juice.shake(0.35 * b);
  }
}

/** Le nom d'un chef s'affiche, le sol tremble. */
function presente(e) {
  if (e.boss || e.elite) {
    annonce(ESP[e.id].nom, e.special === 'tour' ? `LA TOUR, ÉTAGE ${e.etage}` : e.special === 'donjon' ? { chef: 'MAÎTRE DU DONJON', garde: 'GARDIEN DU DONJON', tresor: 'C’ÉTAIT UN PIÈGE', elite: 'ÉLITE' }[e.type] : e.second ? 'LE JUMEAU ARRIVE' : e.corrompu ? 'ÂME CORROMPUE' : e.boss ? 'GARDIEN DU MONDE' : 'BOSS DU PORTAIL', e.special === 'tour' ? PAL.secondary : PAL.danger, 1.7);
    juice.shake(0.5);
    tone({ type: 'sawtooth', freq: 90, to: 45, dur: 0.8, vol: 0.28 });
  }
}

/** Le monde affiché : celui du portail qu'on quitte, jusqu'au milieu de la traversée. */
const mondeVu = () => (anim.vu && S.portail === anim.vu + 1 && !tour() && !R.siege && (R.phase === 'choix' || anim.scene || (anim.passe && anim.passe.t < TUNING.portail / 2)) ? M.monde(anim.vu) : M.monde());
/** Portail suivant. Si le monde change, on traverse, sans que rien n'attende. */
function traverse(p) {
  anim.apres = 0;
  if (tour() || R.siege || R.donjon || !anim.vu || p !== anim.vu + 1 || M.monde(anim.vu) === M.monde(p)) { anim.vu = 0; EMET.arrive(p); return; }
  anim.passe = { t: 0, p, de: anim.vu };
  tone({ type: 'sine', freq: 140, to: 520, dur: 0.7, vol: 0.16 });
}
function majPasse(dt) {
  const a = anim.passe;
  const avant = a.t;
  a.t += dt;
  const mi = TUNING.portail / 2;
  if (avant < mi && a.t >= mi) {
    effaceMarques();
    juice.flash(M.monde().lueur, 0.45, 0.35);
    tone({ noise: true, freq: 2600, to: 300, dur: 0.4, vol: 0.16 });
    EMET.arrive(a.p);
  }
  if (a.t >= TUNING.portail || R.siege || tour()) { if (a.t < mi) EMET.arrive(a.p); anim.passe = null; anim.vu = 0; }
}
const passeX = () => { const q = anim.passe.t / TUNING.portail; return q < 0.5 ? 480 : 60 - 620 * ((q - 0.5) / 0.5) ** 2; };
function dessinePasse() {
  const q = anim.passe.t / TUNING.portail;
  const autre = decor(q < 0.5 ? M.monde(anim.passe.p) : M.monde(anim.passe.de), LOOK);
  portail(ctx, passeX(), q < 0.5 ? Math.min(1, q / 0.2) : 1 - Math.max(0, (q - 0.8) / 0.2), (q < 0.5 ? M.monde(anim.passe.p) : M.monde(anim.passe.de)).lueur, anim.t, (c) => {
    c.translate(W / 2, PIED); c.scale(1 / cam(), 1 / cam()); c.translate(-W / 2, -PIED);
    dessineDecor(c, autre, anim.defile);
  });
}
/** Pendant la traversée, le groupe s'enfonce dans le portail puis en ressort. Finir par ctx.restore(). */
function groupe() {
  ctx.save();
  if (!anim.passe) return;
  const q = anim.passe.t / TUNING.portail;
  ctx.beginPath();
  if (q < 0.5) { ctx.rect(-2000, -1000, 2000 + passeX(), 3000); ctx.clip(); ctx.translate(820 * (q / 0.5) ** 2, 0); } else { ctx.rect(passeX(), -1000, 3000, 3000); ctx.clip(); ctx.translate(-420 * (1 - (q - 0.5) / 0.5) ** 2, 0); }
}

/** « Lève-toi » : la nouvelle ombre sort du sol et s'incline. Les règles attendent, un toucher passe la scène. */
function majScene(dt) {
  const a = anim.scene;
  const avant = a.t;
  a.t += dt;
  const passe = (q) => avant < q * TUNING.leveToi && a.t >= q * TUNING.leveToi;
  if (passe(0.16)) { juice.shake(0.6); tone({ type: 'sawtooth', freq: 52, to: 44, dur: 1.2, vol: 0.26 }); tone({ noise: true, freq: 300, to: 60, dur: 0.8, vol: 0.16 }); }
  if (passe(0.36)) { juice.shake(0.8); fx2d.burst({ x: ex(), y: SOL - 30, count: 60, colors: ['#7a3dff', '#c59aff', '#2a1366'], speed: [60, 460], angle: -Math.PI / 2, spread: 2, life: [0.5, 1.2], size: [2, 7] }); sfx.powerup(); tone({ type: 'sawtooth', freq: 60, to: 240, dur: 0.9, vol: 0.2 }); }
  chiffres.maj(dt);
  if (a.t >= TUNING.leveToi) { anim.scene = null; if (anim.apres) traverse(anim.apres); }
}
function dessineScene() {
  const a = anim.scene;
  const q = a.t / TUNING.leveToi;
  const fin = clamp((q - 0.88) / 0.12, 0, 1);
  const coul = a.corrompu ? '#ff3a5a' : '#8a4dff';
  ctx.globalAlpha = 0.8 * Math.min(1, q / 0.12) * (1 - fin); // tout s'assombrit, sauf eux
  ctx.fillStyle = '#05020e';
  ctx.fillRect(-W, -W, W * 3, W * 3);
  ctx.globalAlpha = 1;
  const x = ex() - 10;
  const l = Math.max(70, assise(a.id) * echelle({ id: a.id }) * (ESP[a.id].boss ? 1.5 : 1) * 1.25);
  flaque(ctx, x, PIED + 4, l * clamp((q - 0.1) / 0.18, 0, 1) * (1 - fin), coul, anim.t);
  brasOmbre(ctx, x, PIED, l, (q - 0.18) / 0.4, coul, anim.t);
  const sort = clamp((q - 0.34) / 0.26, 0, 1);
  if (sort > 0) {
    const s = 1 - (1 - sort) ** 2;
    const genou = clamp((q - 0.64) / 0.12, 0, 1) ** 0.7 * (1 - fin);
    const haut = taille(a.id) * HEROS * 1.1;
    ctx.save();
    ctx.beginPath(); ctx.rect(-W, -W, W * 3, W + PIED + 6); ctx.clip();
    ctx.translate(x, PIED + 2 + (1 - s + fin) * haut);
    ctx.rotate(-0.13 * genou); // il s'incline devant son roi
    ctx.scale(1, 1 - 0.13 * genou);
    dessineMonstre(ctx, ESP[a.id], { t: anim.t, a: 0, ombre: true, forme: a.corrompu ? 3 : look(a.id), echelle: echelle({ id: a.id }) });
    ctx.restore();
    if (!fin) halo(ctx, x, PIED - haut * 0.55, haut * 0.7, coul, 0.35 * (1 - s) + 0.2);
  }
  const cri = clamp((q - 0.14) / 0.2, 0, 1); // l'ordre part de sa main
  if (cri > 0 && cri < 1) for (let i = 0; i < 2; i++) { ctx.globalAlpha = 1 - cri; ctx.strokeStyle = i ? '#ffffff' : coul; ctx.lineWidth = i ? 3 : 9; ctx.beginPath(); ctx.arc(TUNING.herosX + 70, PIED - 190, 20 + cri * 260, -0.7, 0.9); ctx.stroke(); }
  ctx.globalAlpha = 1;
}
function texteScene() {
  const a = anim.scene;
  const q = a.t / TUNING.leveToi;
  const fin = clamp((q - 0.88) / 0.12, 0, 1);
  const e = clamp((q - 0.12) / 0.06, 0, 1);
  if (e <= 0) return;
  const nom = q > 0.6;
  ctx.save();
  ctx.globalAlpha = e * (1 - fin);
  ctx.translate(W / 2, 150);
  const k = 1 + 0.7 * (1 - e) ** 2;
  ctx.scale(k, k);
  halo(ctx, 0, 0, 230, a.corrompu ? '#ff3a5a' : '#7a3dff', 0.7, 60);
  txtBord('LÈVE-TOI', 0, 0, 62, '#ffffff');
  ctx.restore();
  if (nom) { ctx.globalAlpha = clamp((q - 0.6) / 0.06, 0, 1) * (1 - fin); txtBord(ESP[a.id].nom, 142, 212, 30, a.corrompu ? '#ff8a96' : '#d9bcff'); txt(a.corrompu ? 'NOUVELLE OMBRE CORROMPUE' : 'NOUVELLE OMBRE', 142, 238, 16, '#ffffff', 'center', 800); ctx.globalAlpha = 1; }
}

function majMort(dt) {
  if (anim.mort) { anim.mort.t += dt; if (!anim.mort.chef && anim.mort.t > anim.mort.d) anim.mort = null; }
}

/** L'arrivée d'un gardien : au choc, son nom, le son et la secousse. */
function majEntree(dt) {
  const e = R.ennemi;
  if (!e) { anim.intro = 0; return; }
  const { choc, son } = ENTREES[ESP[e.id].corps];
  const avant = 1 - anim.intro / anim.introD;
  anim.intro = Math.max(0, anim.intro - dt);
  const q = 1 - anim.intro / anim.introD;
  if (avant < choc && q >= choc) {
    if (ESP[e.id].corps === 'dragon') marque('seisme', solX(ex()), '#ff9a5a', 170);
    presente(e);
    game.annonce.d = Math.max(1.1, anim.intro + 0.3); game.annonce.y = 134; // au-dessus de sa tête, à la place de sa barre de vie
    const s = e.special ? null : parole(e.id, { encore: anim.tombe === e.id, retour: M.cycle() > 0, ombre: !!S.ombres[e.id] });
    if (s) game.parole = { s, t: 0, d: 2.2 };
    const [f1, f2, d, g1, g2] = son;
    juice.shake(1);
    tone({ noise: true, freq: f1, to: f2, dur: d, vol: 0.24 });
    tone({ type: 'sawtooth', freq: g1, to: g2, dur: d, vol: 0.16 });
  }
  if (avant < 0.72 && q >= 0.72) { juice.shake(0.7); tone({ type: 'sawtooth', freq: 150, to: 52, dur: 0.6, vol: 0.18, attack: 0.05 }); } // il rugit
}

/** Un pas de combat : règles et animations ensemble. */
function avanceCombat(dt) {
  if (anim.cine > 0) {
    anim.cine -= dt;
    if (anim.cine <= 0) { anim.cine = 0; anim.coup = 0.3; anim.coupDur = 0.5; anim.combo = 0; A.technique(); }
    return;
  }
  if (R.duel) { arene.maj(dt); partie.maj(dt); return; }
  if (anim.scene) { majScene(dt); return; }
  if (anim.intro > 0 && !R.siege) {
    majEntree(dt);
    if (anim.coup >= 0) { anim.coup += dt / anim.coupDur; if (anim.coup >= 1) anim.coup = -1; }
    for (let i = 0; i < anim.ombres.length; i++) { // les ombres finissent leur geste
      if (anim.ombres[i] >= 0) { anim.ombres[i] += dt / 0.5; if (anim.ombres[i] >= 1) anim.ombres[i] = -1; }
      anim.uo[i] = anim.ombres[i] >= 0 ? anim.ombres[i] : null;
    }
    majMort(dt);
    chiffres.maj(dt);
    return;
  }
  if (!R.siege || bataille.maj(dt)) partie.maj(dt);
  if (!R.siege) majCompteur(dt);
  if (anim.fige > 0) anim.fige -= dt; // critique : la pose tient un instant, sans toucher aux règles
  else if (anim.coup >= 0) { anim.coup += dt / anim.coupDur; if (anim.coup >= 1) anim.coup = -1; }
  if (!R.siege) majAttaques(dt);
  if (R.phase === 'marche' && !R.siege) anim.defile += dt * TUNING.courseVitesse;
  chiffres.maj(dt);
  majMarques(dt);
  if (anim.passe) majPasse(dt);
  anim.touche = damp(anim.touche, 0, 14, dt);
  anim.recul = damp(anim.recul, 0, 9, dt);
  anim.blesse = damp(anim.blesse, 0, 8, dt);
  anim.entree = damp(anim.entree, 0, 9, dt);
  if (anim.eclair > 0) anim.eclair -= dt * 3.2;
  if (anim.rideau) { anim.rideau += dt; if (anim.rideau > RIDEAU) anim.rideau = 0; }
  anim.repli = damp(anim.repli, R.phase === 'repli' && !anim.rideau ? 1 : 0, 5, dt);
  anim.or = damp(anim.or, S.or, 10, dt);
  if (R.ennemi) anim.vieE = damp(anim.vieE, Math.max(0, R.ennemi.vie / R.ennemi.max), 7, dt);
  majMort(dt);
  if (anim.leve) { anim.leve.t += dt; if (anim.leve.t > 1.5) anim.leve = null; }
}

const evolutions = []; // en attente de leur scène
function montreEvolution() { game.recit = { t: 0, p: -1, fin: DUREE_EVOLUTION, ...evolutions.shift() }; sauver(); }
/** Première arrivée dans un monde : deux secondes de carte, une seule fois. */
let pretPour = 0;
function decouvre() {
  const p = S.portail;
  S.voyage = p;
  if (p < 2 || (p - 1) % 5 || p <= S.explore) return;
  game.recit = { t: 0, p, fin: DUREE_VOYAGE };
  sauver();
}
function update(dt) {
  anim.t += dt;
  if (game.mode !== 'play') {
    anim.defile += dt * 60;
    if (input.pressed('action')) commencer();
    return;
  }
  S.joue += dt;
  majSpectacle(dt);
  listeBoutons();
  commandes(dt);
  if (game.recit) {
    const r = game.recit;
    const t0 = r.t;
    r.t += dt;
    if (r.p < 0) { if (!t0) tone({ type: 'sawtooth', freq: 70, to: 420, dur: 0.75, vol: 0.18 }); if (t0 < 0.75 && r.t >= 0.75) { sfx.powerup(); juice.shake(0.7); tone({ noise: true, freq: 900, to: 90, dur: 0.5, vol: 0.16 }); } } else if (r.p === 0) { if (t0 < 1.9 && r.t >= 1.9) tone({ type: 'sine', freq: 60, to: 180, dur: 1.4, vol: 0.2 }); if (t0 < 3.7 && r.t >= 3.7) { sfx.powerup(); tone({ type: 'sawtooth', freq: 180, to: 60, dur: 0.8, vol: 0.14 }); } } else if (t0 < 0.3 && r.t >= 0.3) tone({ type: 'triangle', freq: 220, to: 660, dur: 1.1, vol: 0.14 });
    if (r.t >= r.fin) { game.recit = null; if (!r.p) salue(); }
    return;
  }
  if (S.portail % 5 === 0 && S.portail >= S.voyage && S.portail > S.explore - 1 && pretPour !== S.portail) { pretPour = S.portail; recits.prepare(S.portail + 1); } // les deux images de la carte, avant d'en avoir besoin
  if ((S.portail > S.voyage || evolutions.length) && !anim.passe && !anim.scene && !game.ecran && !game.eveil && !game.stats && !game.tenue && !game.absent && !game.reveil && !M.occupe() && !tour() && R.phase !== 'choix') { if (evolutions.length) montreEvolution(); else decouvre(); }
  if (game.tenue) {
    const x = game.tenue;
    if (x.t === 0) { sfx.powerup(); tone({ type: 'triangle', freq: 220, to: 880, dur: 1, vol: 0.2 }); }
    x.t += dt;
    if (x.t > TUNING.tenue) game.tenue = null;
    return;
  }
  if (game.recu) game.recu.t += dt;
  if (game.ecran === 'fiche' || game.ecran === 'heros') cartes.maj(dt, input.pointer, anim.t);
  if (game.ecran === 'fiche' && !game.aide && cartes.anime(dt, input.pointer, ombreVue())) { const g = ESP[ombreVue()].boss; tone({ type: 'sawtooth', freq: g ? 120 : 210, to: g ? 46 : 90, dur: g ? 0.6 : 0.35, vol: 0.12 }); }
  if (game.absent) { game.absent.t += dt; return; }
  if (game.reveil) { game.reveil.t += dt; return; }
  if (game.flashTalent && (game.flashTalent.t += dt) > 0.6) game.flashTalent = null;
  if (game.note && (game.note.t += dt) > 1.8) game.note = null;
  if (game.tourFin && (game.tourFin.t += dt) > (game.tourFin.gagne ? 1.1 : 1.7) && !M.occupe()) { game.tourRes = game.tourFin; game.tourFin = null; ouvreEcran('tour'); }
  if (OR_INFINI) S.or = 1e300;
  if (game.ecran === 'palais') salle_.maj(dt);
  descente.maj(dt);
  hall.maj(dt);
  if (game.butinCoffre) game.butinCoffre.t += dt;
  if (game.prise && (game.prise.t += dt) > 0.6) game.prise = null;
  if (game.eveil || game.ecran) return; // ces écrans mettent le combat en pause
  for (let n = M.vitesse(); n > 0 && !game.ecran && !game.tenue; n--) { avanceCombat(dt); if (n > M.vitesse()) break; } // ×3 : trois pas entiers, la règle du jeu reste la même
  if (R.duel || anim.cine > 0) return;
  if (game.bandeau) { game.bandeau.t += dt; if (game.bandeau.t > TUNING.arme) game.bandeau = null; }
  majSysteme(dt);
  if (anim.nomTech && (anim.nomTech += dt) > DUREE_NOM) anim.nomTech = 0;
  if (game.parole && (game.parole.t += dt) > game.parole.d) game.parole = null;
  if (game.annonce) { game.annonce.t += dt; if (game.annonce.t > game.annonce.d) game.annonce = null; }
  for (let i = tranches.length - 1; i >= 0; i--) { tranches[i].t += dt; if (tranches[i].t > tranches[i].dur) tranches.splice(i, 1); }
  game.sauve += dt;
  if (game.sauve > TUNING.sauvegarde) { game.sauve = 0; sauver(); }
}

// ---------- Dessin : outils ----------
const FONTE = "'Avenir Next Condensed','Roboto Condensed','sans-serif-condensed','Arial Narrow',system-ui,sans-serif";
const fontes = {};
function txt(s, x, y, t, coul = PAL.fg, al = 'left', gras = 700, large = undefined) { // large : largeur maximale, le texte se serre
  const k = gras * 1000 + t;
  ctx.font = fontes[k] ??= `${gras} ${t}px ${FONTE}`;
  ctx.textAlign = al;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = coul;
  ctx.fillText(s, x, y, large);
}
function largeurTexte(s, t) { ctx.font = `900 ${t}px ${FONTE}`; return ctx.measureText(s).width; }
function txtBord(s, x, y, t, coul, al = 'center') {
  ctx.font = fontes[900000 + t] ??= `900 ${t}px ${FONTE}`;
  ctx.textAlign = al;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = t * 0.22;
  ctx.strokeStyle = '#0b0814';
  ctx.strokeText(s, x, y);
  ctx.fillStyle = coul;
  ctx.fillText(s, x, y);
}
// Cadre aux coins coupés, comme une fenêtre de système dans un anime.
function cadre(x, y, w, h, fond, bord, coin = 10, ep = 1.6) {
  ctx.beginPath();
  ctx.moveTo(x + coin, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h - coin);
  ctx.lineTo(x + w - coin, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + coin);
  ctx.closePath();
  if (fond) { ctx.fillStyle = fond; ctx.fill(); }
  if (bord) { ctx.lineWidth = ep; ctx.strokeStyle = bord; ctx.stroke(); }
  if (fond && h >= 28) relief(ctx, x, y, w, h, bord, coin);
}
function jauge(x, y, w, h, k, coul, fond = '#0b0814b0') {
  ctx.fillStyle = fond;
  ctx.beginPath(); ctx.roundRect(x - 2, y - 2, w + 4, h + 4, h / 2 + 2); ctx.fill();
  if (k > 0.01) { ctx.fillStyle = coul; ctx.beginPath(); ctx.roundRect(x, y, Math.max(h, w * clamp(k, 0, 1)), h, h / 2); ctx.fill(); }
}
// Vignettes dessinées une fois.
const vues = new Map();
function vue(cle, w, h, f) {
  let v = vues.get(cle);
  if (!v) {
    v = Object.assign(document.createElement('canvas'), { width: w * 2, height: h * 2 });
    const g = v.getContext('2d');
    g.scale(2, 2);
    f(g);
    vues.set(cle, v);
  }
  return v;
}
function silhouette(g, w, h, coul) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 1; g.fillStyle = coul; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
const ETENDUE = { dague: [-12, 66], double: [-12, 66], katana: [-28, 126], epee: [-36, 136], lance: [-80, 134], faux: [-72, 122] };
const vueArme = (a, ok, w = 60, h = 62) => vue(`a${a.id}${ok}${w}`, w, h, (g) => {
  const [x0, x1] = ETENDUE[a.forme];
  const k = (Math.hypot(w, h) * 0.8) / (x1 - x0);
  g.translate(w / 2, h / 2);
  g.rotate(-Math.PI / 4);
  g.scale(k, k);
  g.translate(-(x0 + x1) / 2, a.forme === 'faux' ? -26 : 0);
  dessineArme(g, a, 0.4);
  g.setTransform(2, 0, 0, 2, 0, 0);
  if (!ok) silhouette(g, w, h, melange(PAL.muted, PAL.fg, 0.14));
});
const vueOmbre = (e, etat, forme = 0) => vue(`o${e.id}${etat}${forme}`, 82, 74, (g) => {
  g.translate(41, 68);
  const k = { dragon: 0.38, araignee: 0.42, loup: 0.42 }[e.corps] ?? 0.4;
  g.scale(-k, k);
  dessineMonstre(g, e, { t: 1, ombre: etat, forme, echelle: 1 / (e.boss ? 1.5 : 1) });
  g.setTransform(2, 0, 0, 2, 0, 0);
  if (!etat) silhouette(g, 82, 74, melange(PAL.muted, PAL.fg, 0.14));
});
const vueTenue = (i, ok) => vue(`t${i}${ok}`, 125, 104, (g) => {
  g.translate(60, 178);
  g.scale(0.72, 0.72);
  dessineRoi(g, { tenue: i, t: 1.2, k: -1, aura: i > 1 ? COUL_RANG[i] : null });
  g.setTransform(2, 0, 0, 2, 0, 0);
  if (!ok) silhouette(g, 125, 104, melange(PAL.muted, PAL.fg, 0.14));
});

const echelleDessin = (e) => e.special === 'rival' ? 1.15 : e.special && e.special !== 'tour' ? 1.35 : (e.boss ? (ESP[e.id].corps === 'dragon' ? 1.0 : 1.12) : e.elite ? 1.5 : 1.05) * ({ dragon: 0.86, araignee: 0.82 }[ESP[e.id].corps] ?? 1);

// Échelle passée à dessineMonstre, qui grandit déjà les boss de moitié.
const echelle = (e) => { const k = echelleVraie(e.id); return k ? (k * (e.elite ? 1.2 : 1)) / (ESP[e.id].boss ? 1.5 : 1) : echelleDessin(e); };

// ---------- Dessin : scène ----------
function dessineTranche(s) {
  const k = s.t / s.dur;
  const av = Math.min(1, k * 2.6);
  const fin = Math.max(0, (k - 0.35) / 0.65);
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  ctx.scale(s.taille, s.taille);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 2; i++) {
    const e = (i ? 7 : 17) * (1 - fin);
    ctx.globalAlpha = i ? 1 : 0.6;
    ctx.fillStyle = i ? '#ffffff' : s.coul;
    const l = 96 * av;
    ctx.beginPath();
    ctx.moveTo(-96 + fin * 80, 22 - fin * 10);
    ctx.quadraticCurveTo(-96 + l, -30 - e, -96 + l * 2, 22);
    ctx.quadraticCurveTo(-96 + l, -30 + e, -96 + fin * 80, 22 - fin * 10);
    ctx.fill();
  }
  ctx.restore();
}

// Formation calculée par outils/formation pour qu'aucune ombre n'en cache une autre : géants derrière, petits devant.
const RETRAIT = [1, 1, 0.94, 0.87, 0.79, 0.72]; // plusieurs géants : un peu plus petits pour tous les voir
const classe = (id) => (taille(id) > 1.05 ? 0 : taille(id) > 0.7 ? 1 : 2);
const hautO = (i) => taille(S.equipe[i]) * HEROS * 0.85;
const AURA = FORMES_OMBRE.map((f) => f.aura);
const look = (id) => M.forme(id) + (S.ombres[id]?.corrompue ? 3 : 0); // habillage : 3 à 5 pour une ombre corrompue
const nomForme = (id) => `${titre(S.ombres[id]?.niv ?? 1)}${S.ombres[id]?.corrompue ? ' corrompu' : ''}`;
const tour = () => (R.ennemi?.special === 'tour' ? R.ennemi : null);
const places = Array.from({ length: 6 }, () => ({ x: 0, y: 0, k: 1, z: 0 }));
const rangs = []; // indices des ombres, du fond vers l'avant
function placer() {
  const n = S.equipe.length;
  if (!n) { rangs.length = 0; return; }
  let geants = 0;
  let moyens = 0;
  for (const id of S.equipe) { const c = classe(id); if (c === 0) geants++; else if (c === 1) moyens++; }
  const formation = PLACES[`${geants}${moyens}${n - geants - moyens}`];
  for (let i = 0; i < n; i++) {
    const id = S.equipe[i];
    const c = classe(id);
    let rang = c === 0 ? 0 : c === 1 ? geants : geants + moyens; // dans sa classe, le plus grand d'abord
    for (let j = 0; j < n; j++) { const o = S.equipe[j]; if (j !== i && classe(o) === c && (taille(o) > taille(id) || (taille(o) === taille(id) && j < i))) rang++; }
    const q = formation[rang];
    places[i].x = q[0];
    places[i].z = q[1];
    places[i].y = solY(q[1]) - SOL;
    places[i].k = (echelleVraie(id) ?? 1) * (c ? 1 : RETRAIT[geants - 1]) * (1 + M.forme(id) * 0.04) * solK(q[1]);
  }
  rangs.length = 0;
  for (let i = 0; i < S.equipe.length; i++) { let j = rangs.length; while (j > 0 && places[rangs[j - 1]].z < places[i].z) { rangs[j] = rangs[j - 1]; j--; } rangs[j] = i; }
}
function dessineMonstreOmbre(e, i, px, y, kk, v, court, u) {
  ctx.translate(px, y);
  ctx.scale(-kk * v.sx, kk * v.sy);
  ctx.rotate(-v.rot);
  ctx.translate(-milieu(e.id), 0);
  dessineMonstre(ctx, e, { t: anim.t + i * 1.7, a: 0, pose: v.pose, u, court, ombre: true, forme: look(e.id), echelle: 1 / (e.boss ? 1.5 : 1), calme: u === null });
}
function dessineOmbre(i) {
  const e = ESP[S.equipe[i]];
  const { x, y, k, z } = places[i];
  const type = typeDe(e);
  const u = anim.uo[i];
  const v = mouvement(type, u, enFilm(e.id));
  const pris = R.piege?.cible === i;
  const dort = R.foudre.i === i && R.phase === 'combat';
  const vole = pris && R.piege.k === 'vol';
  const contact = vole ? TUNING.herosX - 70 : ex() - 52 - Math.min(150, largeur(e.id) * k * 0.34);
  const px = x + v.a * (contact - x);
  const proche = Math.max(0, v.a); // en allant au contact, elle rejoint la ligne de combat
  const py = SOL + y + (PIED - 4 - SOL - y) * proche;
  const kk = k * (1 + (1 / solK(z) - 1) * proche);
  const court = R.phase === 'marche';
  const pas = R.phase === 'marche' && !enFilm(e.id) ? Math.abs(Math.sin(anim.t * (e.boss ? 7 : 11) + i)) * 7 : 0;
  const h = v.h * (e.boss ? 1.25 : 1) + pas;
  if (anim.scene?.id === e.id) return; // elle est en train de naître
  const q = anim.intro > 0 && !R.donjon ? 1 - anim.intro / anim.introD : 1; // devant un gardien, elles sortent une à une de l'ombre du héros
  const s0 = clamp((q - 0.22 - Math.max(0, rangs.indexOf(i)) * 0.07) / 0.3, 0, 1);
  const s = q < 0.12 ? 1 - q / 0.12 : s0;
  if (s < 1) {
    const va = q < 0.12 ? 1 : clamp((q - 0.12) / 0.14, 0, 1);
    const fx = TUNING.herosX + (x - TUNING.herosX) * va;
    const large = assise(e.id) * k * (e.boss ? 1.5 : 1);
    flaque(ctx, fx, PIED + (SOL + y - PIED) * va + 3, large * (0.5 + 0.6 * va) * Math.min(1, (1 - s) * 5), AURA[look(e.id)], anim.t);
    if (s <= 0) return;
    const haut = hautO(i) * 1.25 + 20;
    ctx.save();
    ctx.beginPath(); ctx.rect(-W * 2, -W * 2, W * 6, W * 2 + py + 5); ctx.clip();
    ctx.translate(0, haut * (1 - s) ** 1.6);
    dessineMonstreOmbre(e, i, px, py, kk, v, court, u);
    ctx.restore();
    halo(ctx, px, py - haut * 0.4 * s, haut * 0.5, AURA[look(e.id)], (1 - s) * 0.9);
    return;
  }
  ctx.save();
  if (R.phase === 'combat' && absente(i)) ctx.globalAlpha = 0.45;
  if (pris) halo(ctx, x, SOL + y - hautO(i) * 0.45, 90 + hautO(i) * 0.4, R.piege.k === 'vol' ? '#ff2a4a' : '#ffffff', 0.9);
  ombreSol(ctx, px, py + 2, assise(e.id) * kk * (e.boss ? 1 : 1.05), v.alpha, h);
  ctx.save();
  ctx.globalAlpha *= v.alpha;
  dessineMonstreOmbre(e, i, px, py - h, kk, v, court, u);
  ctx.restore();
  if (u !== null) {
    const [tx, ty] = gueule(e.id, u);
    const sol = type === 'seisme';
    const bx = px - (tx - milieu(e.id)) * kk;
    const by = sol ? PIED : type === 'charge' ? py - 70 * kk : py - h - ty * kk;
    effet(ctx, type, u, type === 'charge' || type === 'spectre' ? px : sol ? px + 30 : bx, by, vole ? TUNING.herosX : ex() - 14, vole ? SOL - 110 : ey(), AURA[look(e.id)], anim.t, 0.7 + taille(e.id) * 0.5);
  }
  if (dort) for (let j = 0; j < 3; j++) { const h = 40 + j * 34; ligne(ctx, j % 2 ? '#ffffff' : '#8fd8ff', 3, x - 30, SOL + y - h, x - 8, SOL + y - h - 14, x + 4, SOL + y - h + 8, x + 28, SOL + y - h - 8 + Math.sin(anim.t * 30 + j) * 6); }
  if (pris && R.piege.k === 'cocon') {
    const hh = Math.max(58, taille(e.id) * 120);
    rond(ctx, x, SOL + y - hh, hh * 0.72, hh * 1.05); ctx.fillStyle = '#f4ecffd8'; ctx.fill();
    for (let j = 0; j < 7; j++) ligne(ctx, '#b9a6d8', 2, x - hh * 0.66, SOL + y - hh * 1.7 + j * hh * 0.24, x + hh * 0.66, SOL + y - hh * 1.6 + ((j * 3) % 7) * hh * 0.22);
  }
  ctx.restore();
}
// Ce que le piège change autour du gardien.
function dessinePiege() {
  const g = R.piege;
  if (!g) return;
  const k = 1 - g.t / g.max;
  if (g.k === 'meute') for (let i = 0; i < Math.ceil(g.tapes / 2); i++) {
    ctx.save();
    ctx.translate(ex() - 96 + i * 62, SOL + 22 + (i % 2) * 14 - Math.abs(Math.sin(anim.t * 8 + i)) * 7);
    dessineMonstre(ctx, ESP.loup, { t: anim.t + i, echelle: 0.8 });
    ctx.restore();
  }
  if (g.k === 'glace') {
    halo(ctx, ex(), SOL - 170, 270, '#7fe3ff', 0.8);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; const x = ex() + Math.cos(a) * 140; const y = SOL - 180 + Math.sin(a) * 180; dur(ctx, [x, y - 44, x + 20, y, x, y + 40, x - 20, y]); ctx.fillStyle = i % 2 ? '#d8f6ffb0' : '#8fdcffa0'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke(); }
  }
  if (g.k === 'explosion') {
    halo(ctx, ex(), ey(), 90 + k * 190, '#ff7a3a', 0.6 + 0.4 * Math.sin(anim.t * (10 + k * 26)));
    rond(ctx, ex(), ey(), 170 - k * 110); ctx.lineWidth = 6; ctx.strokeStyle = '#ffe27a'; ctx.stroke();
  }
  if (g.k === 'sceau') { // un cercle vert se referme sur le héros
    const r = 190 - 120 * k;
    halo(ctx, TUNING.herosX, SOL - 110, 170, '#4affa0', 0.5);
    ctx.lineWidth = 5; ctx.strokeStyle = '#8dffb0'; rond(ctx, TUNING.herosX, SOL - 110, r); ctx.stroke();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + anim.t * 1.6; const x = TUNING.herosX + Math.cos(a) * r; const y = SOL - 110 + Math.sin(a) * r; dur(ctx, [x, y - 11, x + 7, y, x, y + 11, x - 7, y]); ctx.fillStyle = '#eafff2'; ctx.fill(); }
  }
  if (g.k === 'duel') { const mx = (ex() + TUNING.herosX) / 2; halo(ctx, mx, SOL, 330, '#ff3f5f', 0.5, 70); rond(ctx, mx, SOL + 10, 270, 30); ctx.lineWidth = 4; ctx.strokeStyle = '#ff5a6e'; ctx.stroke(); }
}
// Ce qui attend le héros pendant une rencontre.
function dessineRencontre() {
  const q = R.rencontre;
  if (!q) return;
  ctx.save();
  ctx.translate(ex() - 10, SOL + 10);
  if (q.type === 'rouge') {
    halo(ctx, 0, -130, 230, '#ff1838', 0.9);
    for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(0, -130); ctx.rotate(Math.sin(anim.t * 1.3 + i) * 0.12); rond(ctx, 0, 0, 84 - i * 15, 140 - i * 24); ctx.fillStyle = ['#5a0014', '#8f0a24', '#c91a38', '#ff4a5e', '#ffd0d0'][i]; ctx.fill(); ctx.restore(); }
  } else if (q.type === 'rival') dessineMonstre(ctx, ESP.rival, { t: anim.t, echelle: 1.15 });
  else if (q.type === 'marchand') { ctx.scale(-1, 1); ctx.scale(-1, 1); dessineMonstre(ctx, ESP.marchand, { t: anim.t, echelle: 1.45 }); halo(ctx, -50, -70, 60, '#ffc65c', 0.8); } else { // coffre fermé
    halo(ctx, 0, -50, 170, '#ffc65c', 0.6 + 0.15 * Math.sin(anim.t * 3));
    const p = ESP.mimique.p;
    ctx.scale(1.35, 1.35);
    dur(ctx, [-52, -44, 52, -44, 46, 0, -46, 0]); ctx.fillStyle = p[1]; ctx.fill(); ctx.lineWidth = 3.4; ctx.strokeStyle = '#0b0814'; ctx.stroke();
    dur(ctx, [-52, -46, -48, -76, -28, -90, 28, -90, 48, -76, 52, -46]); ctx.fillStyle = p[0]; ctx.fill(); ctx.stroke();
    ctx.fillStyle = p[3]; ctx.fillRect(-52, -52, 104, 9); ctx.fillRect(-10, -60, 20, 26);
    ctx.fillStyle = '#4f2d18'; rond(ctx, 0, -48, 4); ctx.fill();
  }
  ctx.restore();
}
// La Tour vue de l'intérieur : deux colonnes et leurs torches.
function salleTour() {
  ctx.fillStyle = '#0d081eb0';
  ctx.fillRect(-20, -20, W + 40, HAUT + 40);
  for (const x of [10, W - 74]) {
    ctx.fillStyle = '#2b2350'; ctx.fillRect(x, -20, 64, SOL + 20);
    ctx.fillStyle = '#3d3370'; ctx.fillRect(x + 6, -20, 16, SOL + 20);
    ctx.fillStyle = '#191236'; ctx.fillRect(x + 48, -20, 16, SOL + 20);
    ctx.fillStyle = '#4a3f86'; ctx.fillRect(x - 10, SOL - 26, 84, 26); ctx.fillRect(x - 10, 96, 84, 20);
    halo(ctx, x + 32, 250, 90 + 6 * Math.sin(anim.t * 9 + x), '#ffa53d', 0.8);
    dur(ctx, [x + 22, 254, x + 32 + Math.sin(anim.t * 11 + x) * 4, 214, x + 42, 254]); ctx.fillStyle = '#ffd27a'; ctx.fill();
    ctx.fillStyle = '#120c26'; ctx.fillRect(x + 24, 254, 16, 30);
  }
}
const semence = { type: null, coul: '#ffffff' };
const armeVue = () => { semence.type = TRAINEES[S.arme] ?? null; semence.coul = coulArme(); return semence; };
function scene() {
  const o = juice.offset;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, HAUT);
  ctx.clip();
  ctx.translate(W / 2 + o.x, SOL + o.y);
  ctx.rotate(o.angle);
  ctx.scale(1.03, 1.03);
  ctx.translate(-W / 2, -SOL);
  const salle = tour() && precharge('tour');
  const vuM = mondeVu();
  const lieu = salle || decor(vuM, LOOK);
  precharge(M.monde((anim.passe?.de ?? (vuM === M.monde() ? S.portail : anim.vu)) + 5).fond); // le monde suivant, pour qu'il soit prêt à temps
  eclaire(tour() && !salle ? null : lieu.lumiere ?? null);
  dessineDecor(ctx, lieu, anim.defile);
  if (salle) for (let x = ((135 - anim.defile * 0.32) % 270 + 270) % 270 - 270; x < W + 90; x += 270) halo(ctx, x, 214, 74 + 5 * Math.sin(anim.t * 9 + Math.floor(x / 270)), '#ffa53d', 0.55); // les vasques vacillent
  else if (tour()) salleTour();
  const temps = vuM === M.monde() ? M.meteo()?.k : null;
  if (temps) meteoFond(ctx, temps, anim.t, anim.defile);
  if (M.malediction()?.k === 'sang') { ctx.fillStyle = '#ff102838'; ctx.fillRect(-20, -20, W + 40, HAUT + 40); }
  // Poussières de magie
  const lu = vuM.lueur;
  for (let i = 0; i < 16; i++) {
    const k = (anim.t * 0.07 * (1 + (i % 3) * 0.4) + i * 0.137) % 1;
    halo(ctx, (((i * 97 - anim.defile * 0.8 + Math.sin(anim.t + i) * 14) % W) + W) % W, SOL + 10 - k * 380, 5 + (i % 4) * 2, lu, Math.sin(k * Math.PI) * 0.8);
  }
  if (R.siege) { // la bataille a sa propre mise en scène
    bataille.dessine();
    dessineAvant(ctx, lieu, anim.defile, anim.t);
    ctx.restore();
    return;
  }
  const mort = anim.mort;
  const camera = () => { ctx.save(); ctx.translate(W / 2, PIED); ctx.scale(cam(), cam()); ctx.translate(-W / 2, -PIED); };
  camera();
  dessineMarques(ctx, anim.defile / cam(), anim.t);
  if (anim.passe) dessinePasse();
  // Ombres du joueur
  placer();
  groupe();
  for (const i of rangs) if (places[i].z > 0.9) dessineOmbre(i);
  ctx.restore();
  // brume : le fond s'éloigne
  ctx.globalAlpha = lieu.lumiere ? 0.16 : 0.34;
  ctx.drawImage(vue(`brume${vuM.nom}`, W + 40, 190, (g) => { const c = melange(vuM.ciel[1], '#0b0814', 0.35); const d = g.createLinearGradient(0, 0, 0, 190); d.addColorStop(0, `${c}00`); d.addColorStop(0.62, c); d.addColorStop(1, `${c}00`); g.fillStyle = d; g.fillRect(0, 0, W + 40, 190); }), -130, SOL - 200, W + 260, 220);
  ctx.globalAlpha = 1;
  groupe();
  for (const i of rangs) if (places[i].z <= 0.9 && places[i].z >= 0) dessineOmbre(i);
  ctx.restore();
  // Ennemi, dépouille ou ombre qui se lève
  if (R.ennemi && R.phase !== 'marche') {
    const e = R.ennemi;
    ctx.save();
    const f = ESP[e.id];
    const type = typeDe(f);
    const v = mouvement(type, anim.ue, enFilm(e.id));
    const chef = e.boss || e.elite;
    const kE = echelle(e) * (e.boss ? 1.5 : 1);
    const recul = anim.recul * (chef ? 15 : 30);
    const place = TUNING.attaques[type] && anim.ue !== null ? (anim.ue < 0 ? clamp((anim.ue + 0.6) * 4, 0, 1) : clamp((1 - anim.ue) * 3, 0, 1)) * TUNING.attaques[type].place * (e.boss ? 1 : 0.37) : 0; // il recule pour laisser de la place
    const q = anim.intro > 0 ? 1 - anim.intro / anim.introD : -1;
    const E = q >= 0 ? entree(f.corps, q, hautE(), anim.t) : null;
    if (E) { ctx.restore(); entreeFond(ctx, f.corps, q, ex(), hautE(), E.h, f.feu ?? f.oeil, anim.t); ctx.save(); }
    const x = ex() + (E ? E.x : 0) + place + anim.entree * 320 + recul - v.a * (ex() - TUNING.herosX - 60 - Math.min(130, largeur(e.id) * kE * 0.32));
    const h = v.h * (chef ? 1.2 : 1) + (E ? E.h : 0);
    if (!E?.sous) ombreSol(ctx, x, PIED, assise(e.id) * kE, v.alpha * (E ? E.alpha : 1), h);
    if (E?.sous) { ctx.beginPath(); ctx.rect(-W, -W, W * 3, W + PIED + 6); ctx.clip(); } // il sort du sol
    ctx.globalAlpha = v.alpha * (E ? E.alpha : 1);
    ctx.translate(x, PIED - h + (E ? E.sous : 0));
    if (E) { ctx.rotate(E.rot); ctx.scale(E.sx, E.sy); }
    ctx.scale(v.sx * (1 + anim.touche * 0.04), v.sy * (1 - anim.touche * 0.05));
    ctx.rotate(anim.recul * (chef ? 0.05 : 0.11) - v.rot);
    if (e.corrompu) { halo(ctx, 0, -90, 210, '#ff1f45', 0.75 + 0.15 * Math.sin(anim.t * 4)); flammes(ctx, anim.t, 90, 230, '#ff1f45', 0.6, 9); }
    dessineMonstre(ctx, f, { t: anim.t, a: anim.ue !== null && anim.ue >= 0 ? 0.5 + anim.ue / 2 : anim.ue !== null ? (1 + anim.ue) / 2 : 0, pose: v.pose, u: E ? E.u : anim.ue, court: anim.entree > 0.04, flash: anim.touche, echelle: echelle(e) });
    ctx.restore();
    if (E) entreeDevant(ctx, f.corps, q, ex(), hautE(), f.feu ?? f.oeil, anim.t);
    if (anim.ue !== null) {
      const t = gueule(e.id, anim.ue);
      const s0 = type === 'seisme';
      const loin = deLoin(type) && !s0;
      effet(ctx, type, anim.ue, loin ? x + t[0] * kE : s0 ? x - 30 : x, loin ? PIED - h - t[1] * kE : s0 ? PIED : PIED - 80, TUNING.herosX + 10, SOL - 110, f.feu ?? f.oeil ?? '#ff5a6e', anim.t, 0.7 + (hautE() / HEROS) * 0.5);
    }
    if (anim.touche > 0.3) halo(ctx, ex(), ey(), 70, '#ffffff', anim.touche * 0.4);
  }
  dessinePiege();
  dessineRencontre();
  if (mort && mort.t < mort.d) { const f = ESP[mort.id]; dessineMort(ctx, f.corps, mort.t, mort.d, ex() + 14, assise(mort.id) * mort.k * (f.boss ? 1.5 : 1), f.feu ?? f.oeil, anim.t); }
  if (R.choix && !(mort && mort.t < mort.d * 0.62)) {
    const id = R.choix.id;
    const k = 0.6 + 0.12 * Math.sin(anim.t * 3);
    ctx.save();
    ctx.translate(ex(), SOL + 10);
    ombreSol(ctx, 0, 4, 90);
    halo(ctx, 0, -40, 170, '#7a3dff', 0.7);
    ctx.globalAlpha = k;
    ctx.scale(1, 0.86);
    dessineMonstre(ctx, ESP[id], { t: 0.5, ombre: true, forme: R.choix.corrompu ? 3 : 0, echelle: mort?.k ?? echelle({ id }) });
    ctx.restore();
  }
  if (anim.leve) {
    const k = Math.min(1, anim.leve.t / 0.6);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-W, -W, W * 3, W + SOL + 12);
    ctx.clip();
    halo(ctx, ex(), SOL, 200, '#7a3dff', 1.2 - anim.leve.t * 0.7, 70);
    ctx.translate(ex() - Math.max(0, anim.leve.t - 0.9) * 560, SOL + 10 + (1 - k) * (40 + taille(anim.leve.id) * HEROS));
    ctx.scale(-1, 1);
    dessineMonstre(ctx, ESP[anim.leve.id], { t: anim.t, ombre: true, forme: look(anim.leve.id), a: k < 1 ? 0.5 : 0, echelle: echelle({ id: anim.leve.id }) });
    ctx.restore();
  }
  if (anim.scene) dessineScene();
  // Héros
  groupe();
  ctx.save();
  const coup = anim.coup;
  const fuit = R.phase === 'repli' && !anim.rideau;
  if (anim.rideau && R.phase === 'repli') { // il s'enfonce dans l'ombre, au milieu des siennes
    flaque(ctx, TUNING.herosX, PIED, 120 * doux(anim.rideau / 0.25), '#7a3dff', anim.t);
    ctx.beginPath(); ctx.rect(-W, -W, W * 3, W + PIED + 4); ctx.clip();
    ctx.translate(0, 190 * doux((anim.rideau - 0.2) / 0.7));
  }
  ctx.translate(TUNING.herosX - anim.repli * 260 - anim.blesse * 14 + (fuit ? -1 : 1) * elan(coup) * 98, PIED);
  if (!anim.rideau || R.phase !== 'repli') ombreSol(ctx, 2, 1, 62);
  if (fuit) ctx.scale(-1, 1);
  ctx.rotate(-anim.blesse * 0.06);
  ctx.scale(TUNING.herosEchelle, TUNING.herosEchelle);
  dessineRoi(ctx, { t: anim.t, k: coup, combo: anim.combo, course: R.phase === 'marche' || fuit ? 1 : 0, aura: S.tenue > 1 ? COUL_RANG[S.tenue] : null, tenue: S.tenue, scene: true, arme: armeVue(), appel: !!anim.scene && anim.scene.t < TUNING.leveToi * 0.9 });
  ctx.restore();
  if (anim.ue !== null && R.ennemi) { // par-dessus lui ; la toile et la glace le suivent quand il frappe
    const f = ESP[R.ennemi.id];
    const type = typeDe(f);
    devant(ctx, type, anim.ue, TUNING.herosX + (type === 'fil' || type === 'spectre' ? elan(coup) * 98 : 0), PIED, f.feu ?? f.oeil, anim.t, R.ennemi.boss ? 1.3 : 1);
  }
  if (!anim.scene) for (const i of rangs) if (places[i].z < 0) dessineOmbre(i); // devant le héros
  ctx.restore(); // fin du groupe
  for (const s of tranches) dessineTranche(s);
  ctx.restore(); // fin de la caméra
  if (!tour() || salle) dessineAvant(ctx, lieu, anim.defile, anim.t);
  if (temps) meteoDevant(ctx, temps, anim.t, anim.defile);
  if (anim.eclair > 0) eclair(ctx, enX(ex()), enY(ey()), anim.eclair, anim.nEclair);
  const mal = M.malediction()?.k;
  if (mal === 'ronces') for (let i = 0; i < 14; i++) { const x = ((i * 46 - anim.defile * 0.9) % (W + 60) + W + 60) % (W + 60) - 30; const h = 26 + (i * 7) % 18; ligne(ctx, '#1d3a26', 6, x - 26, SOL + 22, x, SOL + 14 - h * 0.3, x + 26, SOL + 22); dur(ctx, [x - 6, SOL + 14, x + (i % 2 ? 6 : -6), SOL + 14 - h, x + 7, SOL + 14]); ctx.fillStyle = '#4fae72'; ctx.fill(); }
  if (mal === 'nuit') {
    anim.nuit = R.lumiere > 0 ? 0.25 : 1;
    ctx.globalAlpha = anim.nuit;
    ctx.drawImage(vue('nuit', W + 40, HAUT + 40, (g) => { const d = g.createRadialGradient(enX(TUNING.herosX) + 30, SOL - 70, 60, enX(TUNING.herosX) + 30, SOL - 70, 330); d.addColorStop(0, '#03020a00'); d.addColorStop(0.45, '#03020aa0'); d.addColorStop(1, '#03020aee'); g.fillStyle = d; g.fillRect(0, 0, W + 40, HAUT + 40); }), -20, -20, W + 40, HAUT + 40);
    ctx.globalAlpha = 1;
  }
  if (R.rouge) { ctx.fillStyle = '#ff103026'; ctx.fillRect(-20, -20, W + 40, HAUT + 40); }
  camera();
  fx2d.draw(ctx);
  ctx.restore();
  ctx.restore();
}

function haut() {
  // Bandeau du haut
  const g = vue('haut', W, 90, (q) => { const d = q.createLinearGradient(0, 0, 0, 90); d.addColorStop(0, '#0b0814c0'); d.addColorStop(1, '#0b081400'); q.fillStyle = d; q.fillRect(0, 0, W, 90); });
  ctx.drawImage(g, 0, 0, W, 90);
  if (R.siege) return bataille.haut();
  const rang = TENUES[S.tenue] && Math.max(...S.tenues);
  cadre(12, 12, 44, 44, '#0b0814c0', COUL_RANG[rang], 8, 2);
  txt(RANGS[rang], 34, 35, 26, COUL_RANG[rang], 'center', 900);
  txt(`Niveau ${S.niv}`, 66, 24, 19, '#ffffff', 'left', 800);
  jauge(68, 42, 96, 6, S.xp / M.xpMax(), '#5fe3ff');
  const et = tour();
  const mau = M.malediction();
  if (R.donjon) descente.haut();
  else txt(et ? `La Tour · étage ${et.etage}` : mondeVu().nom, W / 2, 24, 17, et ? PAL.secondary : '#ffffff', 'center', et ? 900 : 700);
  const n = M.vagues();
  if (et) jauge(W / 2 - 74, 40, 148, 8, et.temps / et.duree, et.temps < 8 ? PAL.danger : PAL.secondary);
  else if (!R.donjon) for (let i = 0; i <= n; i++) {
    const x = W / 2 - n * 8 + i * 16;
    ctx.fillStyle = i < R.vague || (R.choix && i <= n) ? '#ffc65c' : i === R.vague ? '#ffffff' : '#ffffff50';
    if (i === n) { dur(ctx, [x + 2, 36, x + 10, 44, x + 2, 52, x - 6, 44]); ctx.fillStyle = R.vague >= n ? PAL.danger : '#ff4d7490'; ctx.fill(); } else { rond(ctx, x, 44, 4); ctx.fill(); }
  }
  if (et) txt(REGLES_TOUR.find((x) => x.k === et.regle).aide, 278, 64, 17, '#ffffff', 'center', 800, 356);
  else if (!R.donjon) txt(`${R.rouge ? 'Portail rouge' : 'Portail'} ${S.portail}${mau ? ` · cauchemar ${M.cycle()}` : ''}`, W / 2, 64, 15, R.rouge ? '#ff8a96' : '#ffffffc0', 'center', R.rouge ? 900 : 600);
  if (!(R.ennemi?.boss || R.ennemi?.elite) && !(R.donjon && R.donjon.phase !== 'combat') && Object.keys(S.ombres).length > 1) { const f = ELEMENTS[M.monde().faible]; txt(`Craint : ${f.nom}`, W / 2, 84, 15, f.coul, 'center', 800); if (mau) { cadre(146, 104, 248, 50, '#0b0814d0', mau.coul, 9, 1.8); txt(mau.nom, 270, 119, 17, mau.coul, 'center', 900); txt(mau.aide, 270, 140, 16, '#ffffff', 'center', 700, 232); } }
  if (!et && !M.occupe() && !R.piege && !anim.rideau && place.libres < 1) { cadre(W / 2 - 128, 484, 256, 25, '#0b0814a8', null, 7); txt(prochain(), W / 2, 497, 16, '#ffe2a8', 'center', 800, 240); }
  const ciel = et ? null : M.meteo();
  if (ciel) {
    const l2 = `${ciel.els.map((x) => ELEMENTS[x].nom).join(', ')} +25 %`;
    cadre(396, 46, 132, 40, '#0b0814c8', ciel.coul, 8, 1.8);
    txt(ciel.nom, 462, 59, 15, ciel.coul, 'center', 900, 122);
    txt(l2, 462, 76, 13, '#ffffff', 'center', 700, 122);
  }
  if (S.benie > 0 && !et && !R.donjon) { // bénédiction du sanctuaire : ce qu'il en reste
    cadre(12, 164, 78, 28, '#0b0814c8', '#5fe3ff', 7, 1.8);
    pointe(25, 179, true, 6);
    txt(duree(S.benie), 58, 179, 15, '#bff4ff', 'center', 800, 54);
  }
  const g2 = R.piege;
  if (g2) {
    cadre(114, 126, 312, 60, '#1a0612e0', PAL.danger, 10, 2.4);
    txt(g2.k === 'vol' ? `Tape pour reprendre : ${NOM_COURT[S.equipe[g2.cible]] ?? ''}` : g2.k === 'sceau' ? `Il scelle « ${POUVOIR[g2.pouvoir].nom} » : tape !` : g2.aide, 270, 148, 17, '#ffffff', 'center', 800);
    jauge(130, 170, 280, 6, g2.t / g2.max, PAL.danger);
    if (g2.besoin) { const s = 1 + 0.1 * Math.sin(anim.t * 16); ctx.save(); ctx.translate(enX(ex()) - 10, SOL - 46); ctx.scale(s, s); txtBord(`Tape ! ${g2.tapes}`, 0, 0, 34, '#ffe27a'); ctx.restore(); }
  }
  ctx.save();
  ctx.translate(W - 16, 28);
  ctx.scale(anim.orPop.s, anim.orPop.s);
  const montant = OR_INFINI ? 'Infini' : court(anim.or);
  txt(montant, 0, 0, 26, '#ffd36b', 'right', 900);
  const l = ctx.measureText(montant).width;
  rond(ctx, -l - 15, -1, 9); ctx.fillStyle = '#ffc03a'; ctx.fill();
  rond(ctx, -l - 15, -1, 5.5); ctx.fillStyle = '#fff0b8'; ctx.fill();
  ctx.restore();
  // Vie de l'ennemi
  if (R.ennemi && R.phase === 'combat' && anim.entree < 0.5 && anim.intro <= 0) {
    const e = R.ennemi;
    const chef = e.boss || e.elite;
    const w = chef ? 300 : 120;
    const x = chef ? W / 2 - 150 : enX(ex()) - 60;
    const y = chef ? 104 : enY(PIED - hautE()) - 20;
    if (e.boss && barreStylee(e.id)) barreGardien(ctx, vue, e.id, x, y, e.vie / e.max, anim.vieE, anim.t);
    else jauge(x, y, w, chef ? 13 : 8, anim.vieE, '#ffffff');
    if (!(e.boss && barreStylee(e.id))) jauge(x, y, w, chef ? 13 : 8, Math.min(anim.vieE, e.vie / e.max), chef ? PAL.danger : '#ff6a6a', '#00000000');
    if (chef) txtBord(`${ESP[e.id].nom}${e.corrompu ? ' corrompu' : ''}`, W / 2, e.boss ? 82 : 90, 18, e.corrompu ? '#ff8a96' : '#ffffff');
  }
  ctx.save(); // les chiffres passent devant la barre de vie, dans le repère du combat
  ctx.translate(W / 2, PIED);
  ctx.scale(cam(), cam());
  ctx.translate(-W / 2, -PIED);
  chiffres.dessine(ctx);
  ctx.restore();
}

function annonces() {
  if (!R.duel && !R.siege && !R.donjon) dessineSysteme();
  if (anim.scene) texteScene();
  const a = game.annonce;
  if (a) {
    const e = Math.min(1, a.t / 0.18);
    const s = Math.max(0, (a.t - a.d + 0.25) / 0.25);
    const y = a.y ?? (R.piege ? 242 : 186); // sous la consigne du piège, qui doit rester lisible
    ctx.save();
    ctx.globalAlpha = e * (1 - s);
    dur(ctx, [-20, y - 34, W + 20, y - 46, W + 20, y + 34, -20, y + 46]);
    ctx.fillStyle = '#0b0814c4';
    ctx.fill();
    ligne(ctx, a.coul, 3, -20, y - 34, W + 20, y - 46);
    ligne(ctx, a.coul, 3, -20, y + 46, W + 20, y + 34);
    const x = W / 2 + (1 - e) * 220 - s * 60;
    txt(a.sous, x, y - 21, 15, a.coul, 'center', 800, 500);
    txtBord(a.texte, x, y + 9, Math.min(38, Math.round(900 / a.texte.length)), '#ffffff');
    ctx.restore();
  }
  const p = game.parole;
  if (p) { // bulle de manga, sa pointe vers le gardien
    const e = juice.ease.outBack(Math.min(1, p.t / 0.16));
    ctx.save();
    ctx.globalAlpha = clamp((p.d - p.t) / 0.25, 0, 1);
    p.w ??= largeurTexte(p.s, 21) / 2 + 24;
    ctx.translate(Math.max(205, p.w + 12), 214); // à gauche de sa tête, qui doit rester visible
    ctx.scale(e, e);
    const w = p.w;
    dur(ctx, [-w, -17, -w + 12, -25, w - 6, -22, w + 6, -12, w - 2, 20, w - 34, 23, w - 22, 46, w - 66, 22, -w + 6, 24, -w - 6, 12]);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.lineWidth = 3.5; ctx.strokeStyle = '#0b0814'; ctx.stroke();
    txt(p.s, 0, 1, 21, '#140c26', 'center', 900);
    ctx.restore();
  }
  const d = game.bandeau;
  if (d && !game.tenue) {
    const e = juice.ease.outBack(Math.min(1, d.t / 0.35));
    const s = Math.max(0, (d.t - TUNING.arme + 0.3) / 0.3);
    const w = ARME[d.id];
    ctx.save();
    ctx.globalAlpha = 1 - s;
    ctx.translate(0, 242 - (1 - e) * 60);
    halo(ctx, W / 2, 44, 240, COUL_RANG[w.rang], 0.4, 90);
    cadre(80, 0, 380, 88, '#0e0b20e8', COUL_RANG[w.rang], 14, 2.4);
    ctx.drawImage(vueArme(w, true, 88, 88), 88, 0, 88, 88);
    txt(`Arme trouvée · rang ${RANGS[w.rang]}`, 188, 22, 16, COUL_RANG[w.rang], 'left', 800);
    txt(w.nom, 188, 46, 26, '#ffffff', 'left', 900);
    txt(d.mieux ? 'Équipée' : 'Rangée dans tes armes', 188, 69, 15, '#ffffffb0', 'left', 600);
    ctx.restore();
  }
}

// ---------- Dessin : panneau du bas ----------
const NOM_COURT = { gobelin: 'Gobelin', loup: 'Loup de fer', croc: 'Vieux Croc', tisseuse: 'Tisseuse', pilleur: 'Pilleur', reine: 'Reine', blanc: 'Loup neiges', plainte: 'Plainte', colosse: 'Colosse', garde: 'Garde', veilleur: 'Veilleur', rouge: 'Chevalier', scorie: 'Scorie', cendre: 'Démon', seigneur: 'Seigneur', vide: 'Rôdeur', ver: 'J. dragon', neant: 'Dragon' };
const pct = (x) => `${Math.round(x * 100)} %`;
const DONS = { or: 'Or', vitesse: 'Vitesse', crit: 'Critique', vie: 'Vie', attaque: 'Attaque', ombre: 'Ombres' };
const evolution = (niv) => { const n = REGLES.evolutions.find((x) => x > niv); return n ? `Niv. ${n} : évolue en ${FORMES[REGLES.evolutions.indexOf(n) + 1]}` : `Niv. ${nivPalier(paliers(niv) + 1)} : +${REGLES.palier.niveaux} niveaux, dégâts ×${String(REGLES.palier.force).replace('.', ',')}`; };
function valeur(k) {
  return k === 'force' ? court(M.attaque()) : k === 'vita' ? court(M.vieMax()) : k === 'agi' ? M.cadence().toFixed(2).replace('.', ',') : pct(M.crit());
}

/** Le bouton touché s'enfonce un instant. */
function bouton(q) {
  const k = q.id === anim.appui && anim.t - anim.tAppui < 0.14 ? 0.95 : 1;
  if (k === 1) return dessineBouton(q);
  ctx.save();
  ctx.translate(q.x + q.w / 2, q.y + q.h / 2);
  ctx.scale(k, k);
  ctx.translate(-q.x - q.w / 2, -q.y - q.h / 2);
  dessineBouton(q);
  ctx.restore();
}
function marqueNeuf(x, y) { cadre(x, y, 52, 15, '#ffd84d', '#0b0814', 4, 1.4); txt('Nouveau', x + 26, y + 8, 12, '#2a1a08', 'center', 900, 48); }
function dessineBouton(q) {
  const { x, y, w, h } = q;
  if (q.genre === 'assaut') return bataille.boutonAssaut(q);
  if (q.genre === 'style') return salle_.carte(q);
  if (q.genre === 'membre' || q.genre === 'vide') return hall.bouton(q);
  if (q.genre === 'pouvoir' || q.genre === 'porte') return descente.bouton(q);
  if (q.genre === 'vite') { // chevrons et ×3, allumé ou éteint
    const on = S.reglages.vite;
    cadre(x, y, w, h, on ? '#7a3dff' : '#0b0814c0', on ? '#ffffff' : '#ffffff70', 8, 2);
    for (let i = 0; i < 2; i++) ligne(ctx, on ? '#ffffff' : '#ffffff90', 3.5, x + 13 + i * 10, y + 11, x + 20 + i * 10, y + h / 2, x + 13 + i * 10, y + h - 11);
    return txt(on ? `×${M.vite()}` : '×1', x + w - 24, y + h / 2 + 1, 20, '#ffffff', 'center', 900);
  }
  if (q.genre === 'roue') {
    const cx = x + w / 2; const cy = y + h / 2;
    cadre(x, y, w, h, '#0b0814c0', '#ffffff70', 8);
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; ligne(ctx, '#ffffff', 5, cx + Math.cos(a) * 10, cy + Math.sin(a) * 10, cx + Math.cos(a) * 16, cy + Math.sin(a) * 16); }
    rond(ctx, cx, cy, 9); ctx.lineWidth = 3.5; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    return;
  }
  if (q.genre === 'lot') {
    cadre(x, y, w, h, q.on ? PAL.primary : CARTE, q.on ? '#ffffff' : PAL.muted, 8, q.on ? 2 : 1.6);
    return txt(q.texte, x + w / 2, y + h / 2 + 1, 18, q.on ? '#ffffff' : PAL.fg, 'center', 900);
  }
  if (q.genre === 'auto') {
    const o = S.ombres[q.e.id];
    const [v, nom, coul] = autoDe(q.e.id);
    cadre(x, y, w, h, CARTE, v ? melange(coul, '#ffffff', 0.35) : '#ffffff30', 10, 2);
    ctx.drawImage(vueOmbre(q.e, !!o, o ? look(q.e.id) : 0), x + 4, y + 1, 74, 67);
    txt(q.e.nom, x + 82, y + 18, 17, PAL.fg, 'left', 800, w - 90);
    cadre(x + 82, y + 33, 96, 28, coul, null, 7);
    txt(nom, x + 130, y + 48, 16, '#ffffff', 'center', 800);
    return txt(o ? `niv. ${o.niv}` : 'à lever', x + w - 8, y + 48, 14, DOUX, 'right', 600);
  }
  if (q.genre === 'reglage') {
    const on = q.q.val() || q.q.ouvre;
    cadre(x, y, w, h, CARTE, on ? PAL.primary : '#ffffff30', 12, 2.2);
    txt(q.q.nom, x + 20, y + h * 0.36, 25, PAL.fg, 'left', 900);
    txt(q.q.aide(), x + 20, y + h * 0.71, 17, DOUX, 'left', 600, 350);
    cadre(x + w - 100, y + h / 2 - 20, 80, 40, q.q.ouvre || q.q.mot?.() ? PAL.primary : on ? '#2f8f5b' : '#0b0814', q.q.ouvre || q.q.mot?.() ? '#ffffff' : on ? '#8dffb0' : '#ffffff50', 9, 2);
    return txt(q.q.mot?.() ? q.q.mot() : q.q.ouvre ? 'Ouvrir' : on ? 'Oui' : 'Non', x + w - 60, y + h / 2 + 1, 20, on ? '#ffffff' : '#ffffff90', 'center', 900, 74);
  }
  if (q.genre === 'place1') { // une place vide dans l'équipe
    const k = 0.5 + 0.5 * Math.sin(anim.t * 4);
    halo(ctx, x + w / 2, y + h / 2, 150, '#2fd07a', 0.2 + 0.25 * k, 44);
    cadre(x, y, w, h, '#176b43', melange('#8dffb0', '#ffffff', k), 9, 2.2);
    return txt(game.onglet === 2 ? 'Touche une ombre, puis Sortir' : place.libres > 1 ? `${place.libres} places libres : sors tes ombres` : 'Place libre : sors une ombre', x + w / 2, y + h / 2 + 1, 18, '#ffffff', 'center', 900, w - 16);
  }
  if (q.genre === 'oeil') { cadre(x, y, w, h, '#0b0814c0', '#ffffff70', 8); return icone(ctx, 'oeil', x + w / 2, y + h / 2, 27, '#ffffff'); }
  if (q.genre === 'coeur') {
    const on = S.favoris.includes(ombreVue());
    cadre(x, y, w, h, on ? '#5a1838' : CARTE, on ? '#ff8ab8' : '#ffffff50', 10, 2);
    icone(ctx, 'coeur', x + 26, y + h / 2, 24, on ? '#ff5f9a' : '#ffffff70');
    return txt('Favorite', x + 44 + (w - 50) / 2, y + h / 2 + 1, 19, '#ffffff', 'center', 800, w - 52);
  }
  if (q.genre === 'pouce') { cadre(x, y, w, h, game.tiroir ? PAL.primary : '#0b0814d0', '#ffffff90', 12, 2.2); for (let i = -1; i < 2; i++) ligne(ctx, '#ffffff', 4, x + 15, y + h / 2 + i * 10, x + w - 15, y + h / 2 + i * 10); if (q.point) { rond(ctx, x + w - 5, y + 5, 7); ctx.fillStyle = '#ff4a5e'; ctx.fill(); } return; }
  if (q.genre === 'fleche') { cadre(x, y, w, h, CARTE, PAL.primary, 12, 2.2); return chevron(ctx, x + w / 2, y + h / 2, q.s, '#ffffff'); }
  if (q.genre === 'lieu') {
    const point = q.q.point();
    cadre(x, y, w, h, CARTE, point ? PAL.primary : '#ffffff40', 12, 2.2);
    if (w < 300) {
      icone(ctx, q.id, x + 28, y + h / 2, 29, '#8f84c0');
      txt(q.q.nom, x + 52, y + 24, 21, PAL.fg, 'left', 900, w - 62);
      return txt(q.q.aide(), x + 52, y + 47, 16, DOUX, 'left', 600, w - 62);
    }
    icone(ctx, q.id, x + 38, y + h / 2, 34, point ? '#c59aff' : '#8f84c0');
    txt(q.q.nom, x + 72, y + 24, 24, PAL.fg, 'left', 900);
    txt(q.q.aide(), x + 72, y + 48, 18, point ? '#d9c6ff' : DOUX, 'left', 600, 330);
    ligne(ctx, '#ffffff', 4, x + w - 34, y + h / 2 - 11, x + w - 23, y + h / 2, x + w - 34, y + h / 2 + 11);
    if (point) { rond(ctx, x + w - 62, y + h / 2, 8); ctx.fillStyle = PAL.danger; ctx.fill(); }
    return;
  }
  if (q.genre === 'plein' || q.genre === 'fin') {
    const c = q.coul ?? PAL.primary;
    cadre(x, y, w, h, q.genre === 'plein' ? c : null, q.genre === 'fin' ? DOUX : null, 10);
    txt(q.texte, x + w / 2, y + h / 2 + 1, q.taille ?? 20, q.genre === 'fin' ? PAL.fg : '#ffffff', 'center', 800);
  } else if (q.genre === 'contour') {
    cadre(x, y, w, h, q.vert ? '#176b43' : '#0b0814c0', q.vert ? '#8dffb0' : '#ffffff70', 8);
    txt(q.texte, x + w / 2, y + h / 2 + 1, q.taille ?? 17, '#ffffff', 'center', 800);
    if (q.point) { rond(ctx, x + w - 4, y + 5, 7); ctx.fillStyle = PAL.danger; ctx.fill(); }
  } else if (q.genre === 'tri') { // rangement : deux pointes, haut et bas
    cadre(x, y, w, h, '#0b0814c0', (q.texte ? S.reglages.triArme : S.reglages.tri) ? PAL.primary : '#ffffff70', 8);
    dur(ctx, [x + 11, y + 8, x + 16, y + 14.5, x + 6, y + 14.5]); ctx.fillStyle = '#ffffff'; ctx.fill();
    dur(ctx, [x + 11, y + h - 8, x + 16, y + h - 14.5, x + 6, y + h - 14.5]); ctx.fill();
    txt(q.texte ?? TRIS[S.reglages.tri], x + 20 + (w - 24) / 2, y + h / 2 + 1, 15, '#ffffff', 'center', 800, w - 26);
  } else if (q.genre === 'equipe') {
    const e = S.equipes[q.i];
    const on = memeEquipe(q.i);
    cadre(x, y, w, h, on ? PAL.primary : '#0b0814c0', e ? (on ? '#ffffff' : PAL.primary) : '#ffffff30', 7);
    txt(String(q.i + 1), x + w / 2, y + h / 2 + 1, 18, e ? '#ffffff' : '#ffffff60', 'center', 900);
  } else if (q.genre === 'place') {
    const id = game.plan[q.l].ids[q.i];
    cadre(x, y, w, h, id ? '#241d4a' : '#0b0814a0', id ? RARETES[ESP[id].rar].coul : '#ffffff40', 9, 2);
    if (!id) { txt('+', x + w / 2, y + h / 2, 30, '#ffffff80', 'center', 700); return; }
    ctx.drawImage(vueOmbre(ESP[id], true, look(id)), x + 4, y - 2, 76, 69);
    txt(String(S.ombres[id].niv), x + w - 6, y + 13, 16, '#ffffff', 'right', 900);
    if (M.aise(id, q.l)) { cadre(x + 4, y + h - 21, 40, 17, '#2f8f5b', null, 4); txt('×1,5', x + 24, y + h - 12, 13, '#ffffff', 'center', 900); }
  } else if (q.genre === 'offre') {
    const o = q.offre;
    const ok = S.or >= o.prix;
    cadre(x, y, w, h, '#2a2035', ok ? '#ffc65c' : '#ffffff30', 14, 2.2);
    txt({ ame: 'Une âme', etoile: 'Une étoile', essence: 'Essence' }[o.k], x + w / 2, y + 26, 21, '#ffffff', 'center', 900);
    if (o.k === 'ame') { ctx.drawImage(vueOmbre(ESP[o.id], true, 0), x + w / 2 - 41, y + 36, 82, 74); txt(ESP[o.id].nom, x + w / 2, y + 115, 15, '#d9c2ff', 'center', 700);
      const mien = S.ombres[o.id];
      const apres = mien && M.niveauApres(o.id, M.xpRepas(o));
      txt(!mien ? 'Nouvelle, à capturer' : apres > mien.niv ? `Déjà à toi : niv. ${mien.niv} → ${apres}` : 'Déjà à toi : la nourrit', x + w / 2, y + 132, 13, mien ? '#ffe2ad' : '#ffffffd0', 'center', 700);
    }
    if (o.k === 'etoile') { txt('★', x + w / 2, y + 74, 50, '#ffd84d', 'center', 900); txt(ARME[S.arme].nom, x + w / 2, y + 115, 15, '#ffe2a0', 'center', 700); txt(`Arme +${pct(REGLES.armeEtoile / (1 + REGLES.armeEtoile * (S.armes[S.arme].et - 1)))}`, x + w / 2, y + 132, 13, '#ffffffd0', 'center', 700); }
    if (o.k === 'essence') { txt(`+${o.n}`, x + w / 2, y + 74, 46, '#8ff0ff', 'center', 900); txt(`Attaque +${pct(o.n * REGLES.essencePas)}`, x + w / 2, y + 115, 15, '#b8f4ff', 'center', 700); txt('pour toujours', x + w / 2, y + 132, 13, '#ffffffd0', 'center', 700); }
    cadre(x + 14, y + 142, w - 28, 36, ok ? PAL.secondary : PAL.muted, null, 8);
    txt(`${court(o.prix)} or`, x + w / 2, y + 161, 18, ok ? '#2a1a08' : DOUX, 'center', 900);
  } else if (q.genre === 'compteur') {
    // deux lignes de quatre cases dans la tranche du sol : le total, puis toi et chaque ombre
    const n = game.compteur ? compteur.n : 0;
    const lc = 131;
    const hc = h / 2;
    cadre(x, y, n ? w : lc, n > 3 ? h : hc, '#0b0814b8', '#ffffff30', 6, 1);
    txt('Dégâts/s', x + 7, y + hc / 2 + 1, 13, '#ffffffc0', 'left', 700);
    txt(court(compteur.total), x + lc - 17, y + hc / 2 + 1, 17, '#ffd84d', 'right', 900);
    const f = game.compteur ? 3.5 : -3.5;
    dur(ctx, [x + lc - 13, y + hc / 2 - f / 2, x + lc - 5, y + hc / 2 - f / 2, x + lc - 9, y + hc / 2 + f]);
    ctx.fillStyle = '#ffffffa0'; ctx.fill();
    for (let i = 0; i < n; i++) {
      const l = compteur.lignes[i];
      const xx = x + ((i + 1) % 4) * lc;
      const yy = y + (i > 2 ? hc : 0);
      ctx.fillStyle = l.id ? `${RARETES[ESP[l.id].rar].coul}90` : '#e8455aa0';
      ctx.fillRect(xx + 3, yy + 2, Math.max(2, (lc - 6) * (l.v / compteur.max)), hc - 4);
      txt(court(l.v), xx + lc - 7, yy + hc / 2 + 1, 13, '#ffffff', 'right', 800);
      txt(l.id ? NOM_COURT[l.id] : 'Toi', xx + 8, yy + hc / 2 + 1, 13, '#ffffff', 'left', l.id ? 600 : 900);
    }
  } else if (q.genre === 'cout') {
    const ok = S.or >= q.cout && !q.max;
    cadre(x, y, w, h, ok ? PAL.secondary : CARTE, ok ? null : PAL.muted, 10);
    const c = ok ? '#2a1a08' : DOUX;
    if (q.max) txt('Maximum', x + w / 2, y + h / 2 + 1, 18, c, 'center', 800);
    else {
      const d = ok ? null : attente(q.cout); // l'or manque : dans combien de temps
      txt(d ? `dans ${d}` : q.n > 1 ? `+${q.n}` : 'Améliorer', x + 12, y + h / 2 + 1, 16, d ? '#c5a8ff' : c, 'left', 700, 70);
      txt(court(q.cout), x + w - 12, y + h / 2 + 1, 21, c, 'right', 900, 62);
    }
  } else if (q.genre === 'onglet') {
    const on = game.onglet === q.i;
    cadre(x + 3, y, w - 6, h, on ? PAL.primary : CARTE, on ? '#ffffff' : PAL.muted, 10);
    icone(ctx, ['heros', 'armes', 'ombres', 'tenues'][q.i], x + w / 2, y + 20, 25, on ? '#ffffff' : '#9d8fd6');
    txt(ONGLETS[q.i], x + w / 2, y + 44, 17, on ? '#ffffff' : PAL.fg, 'center', 800);
    if (!on && q.i && S.neufs.some((k) => k[0] === ' aot'[q.i])) { rond(ctx, x + 15, y + 12, 7); ctx.fillStyle = '#ffd84d'; ctx.fill(); } // jaune : quelque chose de nouveau
    if (q.i === 2 && place.libres > 0) { cadre(x + w / 2 + 14, y + 4, 34, 21, '#2f8f5b', '#8dffb0', 6, 1.6); txt(`+${place.libres}`, x + w / 2 + 31, y + 15, 16, '#ffffff', 'center', 900); }
    if ((q.i === 1 && mieux.arme) || (q.i === 2 && mieux.equipe > 0 && place.libres < 1) || (q.i === 3 && mieux.tenue)) { cadre(x + w / 2 + 16, y + 4, 26, 21, '#2f8f5b', '#8dffb0', 6, 1.6); dur(ctx, [x + w / 2 + 29, y + 8, x + w / 2 + 36, y + 19, x + w / 2 + 22, y + 19]); ctx.fillStyle = '#ffffff'; ctx.fill(); }
    if (q.i === 2 && (S.ames.length || missionPrete()) && !on) { rond(ctx, x + w - 14, y + 12, 7); ctx.fillStyle = PAL.danger; ctx.fill(); }
  } else if (q.genre === 'tech') {
    const ok = R.charge >= 1;
    const c = TENUES[S.tenue].aura ?? PAL.primary;
    if (ok) halo(ctx, x + w / 2, y + h / 2, 120, c, 0.6 + 0.25 * Math.sin(anim.t * 7), 60);
    cadre(x, y, w, h, CARTE, ok ? '#ffffff' : PAL.muted, 12, 2);
    ctx.save();
    cadre(x, y, w, h, null, null, 12);
    ctx.clip();
    ctx.fillStyle = ok ? c : melange(PAL.primary, CARTE, 0.4);
    ctx.fillRect(x, y, w * R.charge, h);
    ctx.restore();
    txt('Technique', x + w / 2, y + h / 2 + 1, 21, R.charge > 0.5 ? '#ffffff' : PAL.fg, 'center', 900);
  } else if (q.genre === 'arme') {
    const a = q.arme;
    const w0 = S.armes[a.id];
    cadre(x, y, w, h, CARTE, game.arme === a.id ? PAL.fg : w0 ? COUL_RANG[a.rang] : PAL.muted, 8, game.arme === a.id ? 2.6 : 1.6);
    ctx.drawImage(vueArme(a, !!w0), x + (w - h) / 2, y, h, h);
    if (w0 && S.reglages.triArme === 2) txt(`★${w0.et}`, x + w - 5, y + h - 10, 14, '#ffd84d', 'right', 900);
    if (S.reglages.symboles) txt(RANGS[a.rang], x + 6, y + h - 11, 15, '#ffffff', 'left', 900);
    if (estNeuf(`a:${a.id}`)) marqueNeuf(x + 4, y + h - 17);
    if (w0 && M.multArme(a.id) > M.multArme(S.arme) * 1.005) pointe(x + 11, y + 12, true, 7); // plus forte que la tienne
    if (S.arme === a.id) { rond(ctx, x + w - 9, y + 9, 5); ctx.fillStyle = PAL.accent; ctx.fill(); }
  } else if (q.genre === 'ombre') {
    const e = q.e;
    const o = S.ombres[e.id];
    const c = RARETES[e.rar].coul;
    const leg = e.rar === 2;
    const f = o ? M.forme(e.id) : 0;
    if (leg && o) halo(ctx, x + w / 2, y + h / 2, 62, c, 0.28 + 0.1 * Math.sin(anim.t * 2.4 + x), 34);
    cadre(x, y, w, h, o ? (f === 2 ? '#39407c' : leg ? '#241d4a' : melange(c, '#0b0814', 0.8)) : CARTE, o ? c : melange(c, PAL.bg, 0.68), 8, leg ? 3 : 1.8);
    ctx.save();
    cadre(x, y, w, h, null, null, 8);
    ctx.clip();
    const k = leg ? 0.78 : 0.62;
    ctx.drawImage(vueOmbre(e, !!o, o ? look(e.id) : 0), x + (o ? 26 : 41) - 41 * k, y - 1, 82 * k, 74 * k);
    ctx.restore();
    if (leg && o) { // coins pleins
      dur(ctx, [x + w - 15, y - 1.5, x + w + 1.5, y - 1.5, x + w + 1.5, y + 15]); ctx.fillStyle = c; ctx.fill();
      dur(ctx, [x - 1.5, y + h - 15, x - 1.5, y + h + 1.5, x + 15, y + h + 1.5]); ctx.fill();
    }
    if (o) {
      txt(String(o.niv), x + w - (leg ? 14 : 8), y + h / 2 - 2, leg ? 21 : 18, '#ffffff', 'right', 900);
      jauge(x + w - 34, y + h - 9, 26, 3, o.xp / M.xpOmbreMax(o.niv), AURA[look(e.id)]);
      if (M.affin(e.id)) { dur(ctx, [x + w - 14, y + h / 2 + 8, x + w - 8, y + h / 2 + 16, x + w - 20, y + h / 2 + 16]); ctx.fillStyle = '#8dffb0'; ctx.fill(); }
      if (M.enMission(e.id)) { cadre(x, y, w, h, '#0b0814b0', null, 8); txt('en mission', x + w / 2, y + h / 2, 14, '#ffe2a0', 'center', 800); }
      if (S.reglages.symboles) { rond(ctx, x + 11, y + h - 11, 9); ctx.fillStyle = '#0b0814d0'; ctx.fill(); icone(ctx, e.el, x + 11, y + h - 11, 14, ELEMENTS[e.el].coul); }
      if (S.equipe.includes(e.id)) { // sortie : pastille cochée
        rond(ctx, x + 10, y + 10, 8); ctx.fillStyle = PAL.accent; ctx.fill();
        ligne(ctx, '#06222b', 2.4, x + 6.5, y + 10, x + 9.2, y + 13, x + 14, y + 7);
      }
    }
    if (o && place.libres > 0 && auRepos(e.id)) { ctx.globalAlpha = 0.45 + 0.45 * Math.sin(anim.t * 4); cadre(x - 1, y - 1, w + 2, h + 2, null, '#8dffb0', 8, 3); ctx.globalAlpha = 1; } // à sortir
    if (S.favoris.includes(e.id)) icone(ctx, 'coeur', x + w - 11, y + 10, 14, '#ff5f9a');
    if (estNeuf(`o:${e.id}`)) marqueNeuf(x + 2, y + h - 16);
    if (ombreVue() === e.id) cadre(x - 2, y - 2, w + 4, h + 4, null, '#ffffff', 9, 2.4);
  } else if (q.genre === 'tenue') {
    const ok = S.tenues.includes(q.i);
    const on = S.tenue === q.i;
    cadre(x, y, w, h, CARTE, on ? PAL.fg : ok ? COUL_RANG[q.i] : PAL.muted, 10, on ? 2.8 : 1.5);
    ctx.drawImage(vueTenue(q.i, ok), x, y + 1, 125, 104);
    if (on) { rond(ctx, x + w - 21, y + 20, 7); ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke(); ligne(ctx, '#ffffff', 3.5, x + w - 16, y + 25, x + w - 9, y + 32); }
    if (estNeuf(`t:${q.i}`)) marqueNeuf(x + 5, y + 6);
    const d = ecart.t[q.i];
    if (ok && !on && Math.abs(d) >= 0.005) {
      const s = signe(d);
      cadre(x + w - 65, y + 5, 60, 23, '#0b0814e0', null, 6);
      pointe(x + w - 55, y + 16, d > 0, 5);
      txt(s, x + w - 9, y + 17, 15, d > 0 ? VERT : ROUGE, 'right', 900, 42);
    }
    ctx.fillStyle = '#0c0a1ed0';
    ctx.fillRect(x + 2, y + 88, w - 4, h - 100 + 9);
    txt(ok ? TENUES[q.i].nom : `Arme de rang ${RANGS[q.i]}`, x + w / 2, y + 100, 14, ok ? PAL.fg : DOUX, 'center', 800);
    txt(ok ? TENUES[q.i].bonus : 'à trouver', x + w / 2, y + 117, 13, ok ? melange(COUL_RANG[q.i], PAL.fg, 0.1) : DOUX, 'center', 600);
  } else if (q.genre === 'leve' || q.genre === 'absorbe') {
    const l = q.genre === 'leve';
    const mute = l && q.a.corrompu && !S.ombres[q.a.id]?.corrompue; // corrompre ou lever une ombre corrompue
    const c = l ? (mute ? '#c4163a' : S.ombres[q.a.id] ? '#c9781a' : '#7a3dff') : melange(PAL.accent, '#0b2a40', 0.35); // or : nourrir, violet : capturer
    halo(ctx, x + w / 2, y + h / 2, 170, c, 0.4);
    cadre(x, y, w, h, melange(c, '#0b0814', 0.35), melange(c, '#ffffff', 0.45), 16, 2.4);
    if (l) {
      const o = S.ombres[q.a.id];
      if (o && mute) {
        txt('Corrompre la tienne', x + w / 2, y + 30, 23, '#ffffff', 'center', 900);
        txt('Plus forte, pour toujours', x + w / 2, y + 60, 18, '#ffc9c0', 'center', 800);
        txt('Dégâts ×1,5', x + w / 2, y + 96, 27, '#ffffff', 'center', 900);
        txt(`Son bonus ${DONS[ESP[q.a.id].don[0]].toLowerCase()} ×1,25`, x + w / 2, y + 126, 17, '#ffffff', 'center', 700);
        txt(`Niv. ${o.niv}, et continue de monter`, x + w / 2, y + 152, 16, '#ffffffd0', 'center', 600, w - 20);
        return;
      }
      if (o) {
        const gain = M.xpRepas(q.a);
        const apres = M.niveauApres(q.a.id, gain);
        txt('Nourrir la tienne', x + w / 2, y + 30, 23, '#ffffff', 'center', 900);
        txt(`+${court(gain)} XP, sans risque`, x + w / 2, y + 60, 18, '#ffe2ad', 'center', 800);
        txt(apres > o.niv ? `Niv. ${o.niv} → ${apres}` : `Niv. ${o.niv}`, x + w / 2, y + 94, 26, '#ffffff', 'center', 900);
        jauge(x + 30, y + 116, w - 60, 8, apres > o.niv ? 1 : (o.xp + gain) / M.xpOmbreMax(o.niv), '#ffe2ad', '#ffffff30');
        jauge(x + 30, y + 116, w - 60, 8, o.xp / M.xpOmbreMax(o.niv), PAL.secondary, '#00000000');
        txt(paliers(apres) > paliers(o.niv) ? `Devient ${titre(apres)} !` : M.forme(q.a.id, apres) > M.forme(q.a.id) ? `Évolue en ${FORMES[M.forme(q.a.id, apres)]} !` : evolution(apres), x + w / 2, y + 146, 16, '#ffffffd0', 'center', 600);
        return;
      }
      txt('En faire une ombre', x + w / 2, y + 30, 23, '#ffffff', 'center', 900);
      txt(`${pct(M.chance(q.a))} de chance`, x + w / 2, y + 62, 20, '#d9c2ff', 'center', 800);
      txt(mute ? 'Corrompue : dégâts ×1,5' : 'Elle combat avec toi', x + w / 2, y + 90, 16, '#ffffffd0', 'center', 600);
      const [k, v] = ESP[q.a.id].don;
      txt(`${DONS[k]} +${pct(v)} dans l’équipe`, x + w / 2, y + 112, 16, '#ffffffd0', 'center', 600);
      for (let i = 0; i < REGLES.essais; i++) { const cx = x + w / 2 - 28 + i * 28; dur(ctx, [cx, y + 136, cx + 9, y + 147, cx, y + 158, cx - 9, y + 147]); ctx.fillStyle = i < q.a.essais ? '#d9a8ff' : '#ffffff30'; ctx.fill(); }
    } else {
      txt('Absorber', x + w / 2, y + 30, 23, '#ffffff', 'center', 900);
      txt(`+${M.gainEssence(q.a)} essence`, x + w / 2, y + 62, 20, '#b8f4ff', 'center', 800);
      txt(`Attaque +${pct(M.gainEssence(q.a) * REGLES.essencePas)}`, x + w / 2, y + 90, 16, '#ffffffd0', 'center', 600);
      txt('pour toujours, sans risque', x + w / 2, y + 112, 16, '#ffffffd0', 'center', 600);
    }
  }
}

function panneau() {
  ctx.fillStyle = PAL.bg;
  ctx.fillRect(0, HAUT - 10, W, H - HAUT + 10);
  ctx.fillStyle = PAL.primary;
  ctx.fillRect(0, HAUT - 11, W, 2.5);
  if (R.siege) { bataille.panneau(); boutonsDessus(); return; }
  if (R.donjon) { descente.panneau(); boutonsDessus(); return; }
  if (R.rencontre) {
    const T2 = {
      rouge: ['Un portail rouge', 'Des monstres bien plus forts jusqu’au bout de ce portail.', 'Or ×2,5, XP des ombres ×2, une arme et 3 essences au boss.', 'Si tu tombes, il se referme et tu ne perds rien.'],
      coffre: ['Un coffre abandonné', 'Le plus souvent, il déborde d’or.', 'Mais une fois sur trois, c’est une Mimique…', 'Bats-la et elle laisse de l’or et une étoile.'],
      rival: [`Ton rival${S.rivaux ? ` · tu mènes ${S.rivaux} à 0` : ''}`, 'Il veut un duel, sans tes ombres.', 'Gagne : 1 éclat et une étoile d’arme.', 'Perds : il s’en va, rien de plus.'],
      marchand: ['Le marchand des limbes', 'Un seul achat, puis il disparaît.'],
    }[R.rencontre.type];
    txt(T2[0], W / 2, 596, 32, PAL.fg, 'center', 900);
    T2.slice(1).forEach((l, i) => txt(l, W / 2, 636 + i * 36, 19, i === 1 ? PAL.secondary : DOUX, 'center', 600));
  } else if (aChoisir()) {
    const deja = !!S.ombres[R.choix.id];
    const co = R.choix.corrompu;
    txt(co ? (deja && S.ombres[R.choix.id].corrompue ? 'Tu l’as déjà, et corrompue' : 'Une âme corrompue !') : deja ? 'Tu as déjà cette ombre' : 'Une âme à capturer', W / 2, 584, 18, co ? '#ff6a7e' : deja ? PAL.secondary : '#c59aff', 'center', 800);
    txt(ESP[R.choix.id].nom, W / 2, 616, 34, PAL.fg, 'center', 900);
    txt(deja ? 'Que fais-tu de cette âme en plus ?' : 'Que fais-tu de son pouvoir ?', W / 2, 648, 18, DOUX, 'center', 600);
  } else {
    jauge(16, 572, 352, 14, R.vie / M.vieMax(), R.vie / M.vieMax() < 0.3 ? PAL.danger : '#46d08a', PAL.muted);
    txt(`${court(R.vie)} / ${court(M.vieMax())}`, 22, 600, 16, DOUX, 'left', 700);
    txt(`Puissance ${court(M.puissance())}`, 366, 600, 18, PAL.fg, 'right', 900);
    if (game.onglet === 0) {
      txt(`Essence ${S.essence}  ·  attaque +${pct(S.essence * REGLES.essencePas)}`, 16, 634, 16, melange(PAL.accent, PAL.fg, 0.2), 'left', 700, S.record > 1 ? 266 : 346);
    } else if (game.onglet === 1) {
      const a = ARME[game.arme];
      const w = S.armes[a.id];
      cadre(14, 762, 512, 122, CARTE, COUL_RANG[a.rang], 12);
      txt(a.nom, 30, 786, 25, PAL.fg, 'left', 900);
      txt(`Rang ${RANGS[a.rang]}  ·  ${'★'.repeat(Math.min(w.et, 8))}`, 510, 786, 18, COUL_RANG[a.rang], 'right', 800);
      if (S.arme === a.id) txt(`Technique : ${TECHNIQUES[a.id]}`, 30, 812, 17, '#d9c8ff', 'left', 800);
      else {
        const d = M.multArme(a.id) / M.multArme(S.arme) - 1;
        pointe(37, 811, d >= 0, 6);
        txt(`Si tu l’équipes : attaque ${signe(d)}`, 50, 812, 17, d >= 0 ? VERT : ROUGE, 'left', 800);
      }
      txt(`Attaque ×${court(M.multArme(a.id))}`, 30, 837, 21, PAL.fg, 'left', 800);
      txt(`Forge ${w.niv}${S.reglages.achats.arme && S.arme === a.id ? ' · auto' : ''}`, 30, 860, 17, S.reglages.achats.arme && S.arme === a.id ? '#8dffb0' : DOUX, 'left', 600);
    } else if (game.onglet === 2) {
      const id = ombreVue();
      cadre(14, 780, 512, 104, CARTE, id ? RARETES[ESP[id].rar].coul : PAL.muted, 12, 2.2);
      if (!id) txt('Bats un gardien pour lever ta première ombre', W / 2, 832, 18, DOUX, 'center', 600);
      else {
        const e = ESP[id];
        const o = S.ombres[id];
        const f = M.forme(id);
        txt(e.nom, 28, 800, 22, PAL.fg, 'left', 900);
        txt(`${nomForme(id)} · niv. ${o.niv}`, 512, 800, 18, melange(AURA[look(id)], PAL.fg, 0.35), 'right', 800);
        txt(RARETES[e.rar].nom, 28, 819, 15, melange(RARETES[e.rar].coul, '#ffffff', 0.2), 'left', 800);
        if (S.reglages.symboles) icone(ctx, e.el, 113, 818, 15, ELEMENTS[e.el].coul);
        txt(ELEMENTS[e.el].nom, S.reglages.symboles ? 125 : 106, 819, 15, ELEMENTS[e.el].coul, 'left', 800);
        jauge(158, 815, 140, 6, o.xp / M.xpOmbreMax(o.niv), AURA[look(id)], PAL.muted);
        txt(evolution(o.niv), 512, 818, 14, DOUX, 'right', 600);
        [[M.affin(id) ? `Attaque ×${M.affinite().toFixed(1).replace('.', ',')}` : 'Attaque', court(M.degatOmbre(id))], ['Coups/s', e.vit.toFixed(2).replace('.', ',')], ['Critique', pct(e.crit)], [`Bonus ${DONS[e.don[0]].toLowerCase()}`, `+${pct(M.donOmbre(id))}`]].forEach(([n, v], i) => {
          txt(n, 28 + i * 90, 841, 14, i === 0 && M.affin(id) ? '#8dffb0' : i === 3 ? melange(PAL.secondary, PAL.fg, 0.2) : DOUX, 'left', 600);
          txt(v, 28 + i * 90, 864, 20, i === 3 ? PAL.secondary : PAL.fg, 'left', 900);
        });
      }
    }
  }
  for (const q of boutons) {
    if (q.genre === 'rien' || game.eveil || game.ecran) continue;
    if (q.nom) {
      cadre(14, q.y - 4, 512, 56, CARTE, null, 10);
      txt(q.nom, 28, q.y + 14, 21, PAL.fg, 'left', 800);
      txt(S.reglages.achats[q.k] ? `${q.effet} · auto` : q.effet, 28, q.y + 36, 15, S.reglages.achats[q.k] ? '#8dffb0' : DOUX, 'left', 600);
      txt(valeur(q.k), 356, q.y + 14, 23, PAL.fg, 'right', 900);
      txt(`niv. ${S[q.k]}`, 356, q.y + 36, 15, DOUX, 'right', 600);
    }
    bouton(q);
  }
  const c = game.clavier && boutons.find((q) => q.id === game.curseur);
  if (c && c.genre !== 'rien') cadre(c.x - 4, c.y - 4, c.w + 8, c.h + 8, null, PAL.fg, 12, 3);
}

// Traits de vitesse qui partent d'un point.
function rayons(x, y, n, coul, alpha, r0, tourne) {
  ctx.fillStyle = coul;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + tourne;
    const l = (0.35 + ((i * 7) % 5) / 6) * (TAU / n) * 0.5;
    const r = r0 * (0.8 + ((i * 3) % 4) * 0.12);
    ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.lineTo(x + Math.cos(a - l) * 1200, y + Math.sin(a - l) * 1200);
    ctx.lineTo(x + Math.cos(a + l) * 1200, y + Math.sin(a + l) * 1200);
  }
  ctx.fill();
  ctx.globalAlpha = 1;
}

function planYeux() {
  const k = 1 - anim.cine / TUNING.cine;
  const o = juice.ease.outCubic(Math.min(1, k / 0.22)) * (1 - Math.max(0, (k - 0.85) / 0.15));
  const T = TENUES[S.tenue];
  const c = T.aura ?? coulArme();
  ctx.fillStyle = `rgba(8,5,18,${0.6 * o})`;
  ctx.fillRect(0, 0, W, HAUT);
  ctx.save();
  const y = 270;
  const h = 96 * o;
  dur(ctx, [0, y - h + 26, W, y - h - 26, W, y + h - 26, 0, y + h + 26]);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = melange(c, '#0b0814', 0.62);
  ctx.fillRect(0, 0, W, HAUT);
  for (let i = 0; i < 22; i++) { const x = ((i * 131 + anim.t * 1900 * (1 + (i % 3) * 0.3)) % 900) - 200; ctx.fillStyle = i % 3 ? c : '#ffffff'; ctx.globalAlpha = 0.35; ctx.fillRect(W - x, y - 120 + ((i * 53) % 240), 180, 2 + (i % 3) * 2); }
  ctx.globalAlpha = 1;
  ctx.translate(W / 2 - 60 + k * 36, y + 4);
  ctx.scale(5, 5);
  ctx.translate(-14, 205);
  dessineRoi(ctx, { tenue: S.tenue, t: 1.1, k: -1, fin: true, lueur: 0.3 });
  ctx.restore();
  ligne(ctx, '#ffffff', 5, 0, y - h + 26, W, y - h - 26);
  ligne(ctx, '#ffffff', 5, 0, y + h + 26, W, y + h - 26);
  ctx.restore();
}

function ecranTenue() {
  const { i, t } = game.tenue;
  const T = TENUES[i];
  const c = COUL_RANG[i];
  const e = juice.ease.outBack(clamp(t / 0.5, 0, 1));
  ctx.fillStyle = melange(c, '#0b0814', 0.82);
  ctx.fillRect(0, 0, W, H);
  rayons(W / 2, 430, 26, c, 0.22, 90, t * 0.12);
  halo(ctx, W / 2, 440, 420, c, 0.75);
  for (let j = 0; j < 22; j++) { const k = (t * 0.3 + j * 0.137) % 1; halo(ctx, (j * 97) % W, 820 - k * 760, 6 + (j % 4) * 3, c, Math.sin(k * Math.PI)); }
  ctx.save();
  ctx.translate(W / 2 - 14, 722);
  ctx.scale(2.05 * e, 2.05 * e);
  rond(ctx, 0, 0, 90, 12);
  ctx.fillStyle = '#00000060';
  ctx.fill();
  dessineRoi(ctx, { tenue: i, t: anim.t + t, k: -1, fin: true, aura: c });
  ctx.restore();
  if (t < 0.35) { ctx.fillStyle = `rgba(255,255,255,${1 - t / 0.35})`; ctx.fillRect(0, 0, W, H); }
  txt(`NOUVELLE TENUE · RANG ${RANGS[i]}`, W / 2, 84, 20, c, 'center', 800);
  txtBord(T.nom, W / 2, 128, 50, '#ffffff');
  cadre(120, 780, 300, 56, '#0b0814c0', c, 12, 2);
  txt(T.bonus, W / 2, 809, 25, '#ffffff', 'center', 900);
  if (t > 0.8) txt('Touche pour continuer', W / 2, 888, 18, `rgba(255,255,255,${0.55 + 0.35 * Math.sin(t * 4)})`, 'center', 600);
}

// Fiche complète du héros : le total de chaque stat, et d'où il vient.
const detail = (k) => M.sources(k).filter(([, v, g]) => (g === 'x' ? v > 1 : v > 0.0005)).map(([n, v, g]) => (g === 'x' ? `${n} ×${v < 100 ? v.toFixed(1).replace('.', ',') : court(v)}` : `${n} +${pct(v)}`)).join('   ') || 'Aucun bonus pour l’instant';
// Quelle stat détailler, dans l'ordre de l'écran ; null : rien à détailler.
const SOURCES = ['attaque', 'vie', 'vitesse', 'crit', null, null, 'ombre', 'or', null];
const TITRES_STATS = { attaque: 'Attaque', vie: 'Vie', vitesse: 'Coups par seconde', crit: 'Chance de critique', ombre: 'Dégâts des ombres', or: 'Or gagné' };
const CONSEILS = {
  Force: 'Onglet Héros : améliore la Force', Vitalité: 'Onglet Héros : améliore la Vitalité', Agilité: 'Onglet Héros : améliore l’Agilité', Instinct: 'Onglet Héros : améliore l’Instinct', Arme: 'Onglet Armes : forge et étoiles', Niveau: 'Monte tout seul en battant des monstres',
  Essence: 'Absorbe des âmes', Ombres: 'Le bonus des ombres que tu sors', Tenue: 'Une tenue par rang d’arme', Éveil: 'Talents achetés avec des éclats', Tour: 'Reliques, tous les dix étages', Bénédiction: 'Expédition au sanctuaire', Base: 'Ce que tu as depuis le début',
};
/** D'où vient une stat : une barre par source, la plus forte en premier, puis ce qui manque. */
function ecranSource(k) {
  ctx.fillStyle = '#0b0814f0'; ctx.fillRect(0, 0, W, H);
  cadre(20, 60, 500, 840, PAL.bg, PAL.primary, 18, 2.6);
  txt(TITRES_STATS[k], 44, 98, 32, PAL.fg, 'left', 900);
  txt({ attaque: () => court(M.attaque()), vie: () => court(M.vieMax()), vitesse: () => M.cadence().toFixed(2).replace('.', ','), crit: () => pct(M.crit()), ombre: () => `×${M.multOmbre().toFixed(2).replace('.', ',')}`, or: () => `×${M.multOr().toFixed(2).replace('.', ',')}` }[k](), 496, 98, 30, PAL.secondary, 'right', 900);
  const poids = (v, g) => (k === 'crit' ? v : Math.log(g === 'x' ? Math.max(1, v) : 1 + Math.max(0, v))); // ce qui multiplie se compare en puissance, le reste s'additionne
  const l = M.sources(k).map(([n, v, g]) => ({ n, v, g, p: poids(v, g) })).sort((a, z) => z.p - a.p);
  const total = l.reduce((s, q) => s + q.p, 0) || 1;
  txt('Ce qui compte le plus en premier', 44, 132, 17, DOUX, 'left', 600);
  l.forEach((q, i) => {
    const y = 156 + i * 84;
    const on = q.p > 0.0005;
    const c = on ? ['#ffc65c', '#c59aff', '#5fe3ff', '#8dffb0', '#ff9ab8', '#9fb8ff', '#ffb27a', '#d9d2f0'][i % 8] : '#6a6390';
    cadre(36, y, 468, 78, CARTE, on ? c : '#ffffff20', 10, 1.8);
    txt(q.n, 52, y + 23, 21, on ? PAL.fg : DOUX, 'left', 800);
    txt(on ? (q.g === 'x' ? `×${q.v < 100 ? q.v.toFixed(1).replace('.', ',') : court(q.v)}` : `+${pct(q.v)}`) : 'Rien pour l’instant', 488, y + 23, on ? 22 : 17, c, 'right', 900);
    jauge(52, y + 38, 380, 9, q.p / total, c, '#00000080');
    txt(on ? `${Math.max(1, Math.round((100 * q.p) / total))} %` : '', 488, y + 43, 16, DOUX, 'right', 800);
    txt(CONSEILS[q.n] ?? '', 52, y + 63, 15, DOUX, 'left', 600, 436);
  });
  txt('Touche pour revenir', W / 2, 874, 18, DOUX, 'center', 600);
}
function ecranStats() {
  ctx.fillStyle = '#0b0814e0';
  ctx.fillRect(0, 0, W, H);
  const c = COUL_RANG[S.tenue];
  cadre(20, 60, 500, 840, PAL.bg, c, 18, 2.6);
  txt('Mes stats', 44, 98, 34, PAL.fg, 'left', 900);
  txt(`Niveau ${S.niv}`, 496, 98, 24, PAL.accent, 'right', 900);
  txt(`Tenue : ${TENUES[S.tenue].nom}`, 44, 134, 18, c, 'left', 800);
  txt(TENUES[S.tenue].bonus, 496, 134, 18, c, 'right', 800);
  const ombres = S.equipe.reduce((s, id) => s + M.dpsOmbre(id), 0);
  [
    ['Attaque', court(M.attaque()), detail('attaque')],
    ['Vie', court(M.vieMax()), detail('vie')],
    ['Coups par seconde', M.cadence().toFixed(2).replace('.', ','), detail('vitesse')],
    ['Chance de critique', pct(M.crit()), detail('crit')],
    ['Dégâts d’un critique', `×${M.critDegats().toFixed(1).replace('.', ',')}`, `soit ${court(M.attaque() * M.critDegats())} par coup critique`],
    ['Technique', court(M.technique()), `${(M.technique() / M.attaque()).toFixed(1).replace(".0", "").replace(".", ",")} fois ton attaque, en un seul coup`],
    ['Dégâts des ombres', `×${M.multOmbre().toFixed(2).replace('.', ',')}`, detail('ombre')],
    ['Or gagné', `×${M.multOr().toFixed(2).replace('.', ',')}`, detail('or')],
    ['Dégâts/s en moyenne', court(M.dpsHeros() + ombres), `Toi ${court(M.dpsHeros())}   Ombres ${court(ombres)}`],
  ].forEach(([n, v, d], i) => {
    const y = 158 + i * 75;
    const fin = i === 8;
    cadre(36, y, 468, 69, CARTE, fin ? PAL.secondary : null, 10);
    txt(n, 52, y + 24, 21, PAL.fg, 'left', 800);
    if (SOURCES[i]) { dur(ctx, [480, y + 17, 488, y + 25, 480, y + 33]); ctx.lineWidth = 3; ctx.strokeStyle = PAL.primary; ctx.beginPath(); ctx.moveTo(480, y + 17); ctx.lineTo(488, y + 25); ctx.lineTo(480, y + 33); ctx.stroke(); }
    txt(v, SOURCES[i] ? 470 : 488, y + 25, 27, i === 3 || fin ? PAL.secondary : PAL.fg, 'right', 900);
    ctx.font = `600 15px ${FONTE}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = DOUX;
    ctx.fillText(d, 52, y + 51, 436);
  });
  txt('Touche une stat pour voir d’où elle vient, ailleurs pour fermer', W / 2, 866, 16, DOUX, 'center', 600, 470);
}

// ---------- Équipes et expéditions ----------
const duree = (s) => (s >= 5400 ? `${Math.floor(s / 3600)} h ${String(Math.round((s % 3600) / 60)).padStart(2, '0')}` : `${Math.max(1, Math.round(s / 60))} min`);
const heures = (s) => (s >= 3600 ? `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}` : s >= 60 ? `${Math.floor(s / 60)} min` : `${Math.ceil(s)} s`);
function vignette(id, x, y, t) {
  cadre(x, y, t, t, '#241d4a', RARETES[ESP[id].rar].coul, 7, 1.8);
  ctx.drawImage(vueOmbre(ESP[id], true, look(id)), x + 1, y + 2, t - 2, (t - 2) * 0.9);
  if (S.reglages.symboles) rarete(ctx, ESP[id].rar, x + t / 2, y + t - 7, 9);
  if (S.equipe.includes(id)) { rond(ctx, x + 8, y + 8, 4.5); ctx.fillStyle = PAL.accent; ctx.fill(); }
}
function ecranAchats() {
  ctx.fillStyle = '#0a0718';
  ctx.fillRect(0, 0, W, H);
  txt('Dès que tu as l’or, le jeu achète la moins chère', 26, 92, 17, DOUX, 'left', 600);
  txt('des améliorations cochées. Tes choix restent après un Éveil.', 26, 116, 17, DOUX, 'left', 600);
  txt('Or mis de côté, pour le marchand', 26, 696, 21, PAL.fg, 'left', 900);
  txt('Une part de tout l’or gagné. Tu peux le dépenser à la main.', 26, 720, 15, DOUX, 'left', 600);
  if (S.reglages.garde) txt(`De côté : ${court(Math.min(S.cote, S.or))} or sur ${court(S.or)}`, W / 2, 822, 21, PAL.secondary, 'center', 800);
  else txt(`Tu as ${court(S.or)} or`, W / 2, 822, 19, DOUX, 'center', 600);
  boutonsDessus();
}

// Fenêtre du Système : bleue, comme un écran de jeu dans le jeu.
function dessineCoffre(x, y, k, dore, ouvert) {
  const c = dore ? '#e0a12a' : '#2f6fc4';
  const f = melange(c, '#0b0814', 0.55);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  if (ouvert) halo(ctx, 0, -14, 120, dore ? '#ffd84d' : BLEU, 0.9);
  cadre(-46, -6, 92, 46, f, '#0b0814', 6, 3);
  ctx.fillStyle = c; ctx.fillRect(-46, 6, 92, 7);
  ctx.save();
  if (ouvert) { ctx.translate(-46, -8); ctx.rotate(-0.5); ctx.translate(46, 8); }
  ctx.beginPath(); ctx.moveTo(-48, -6); ctx.lineTo(-48, -20); ctx.quadraticCurveTo(-46, -40, -26, -40); ctx.lineTo(26, -40); ctx.quadraticCurveTo(46, -40, 48, -20); ctx.lineTo(48, -6); ctx.closePath();
  ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#0b0814'; ctx.stroke();
  ctx.fillStyle = '#ffffff50'; ctx.fillRect(-28, -35, 56, 4);
  ctx.restore();
  ctx.fillStyle = dore ? '#fff0b8' : '#bfe6ff';
  for (const u of [-34, 28]) ctx.fillRect(u, -6, 6, 46);
  dur(ctx, [0, -14, 11, -2, 0, 12, -11, -2]); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#0b0814'; ctx.stroke();
  ctx.restore();
}
function dureeAvant(s) { const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); return h ? `${h} h ${String(m).padStart(2, '0')}` : `${Math.max(1, m)} min`; }
function ecranQuetes() {
  const Q = S.quetes;
  const dore = M.quetes.dore();
  ctx.fillStyle = '#050a1c';
  ctx.fillRect(0, 0, W, H);
  halo(ctx, W / 2, 60, 330, '#1b5fae', 0.45);
  cadre(12, 14, 516, 838, '#0a1836d0', BLEU, 16, 2.4);
  cadre(18, 20, 504, 826, null, '#4fb8ff40', 13, 1);
  txt('LE SYSTÈME', W / 2, 54, 34, '#dff2ff', 'center', 900);
  txt(`Quêtes du jour  ·  nouvelles dans ${dureeAvant(M.quetes.reste())}`, W / 2, 92, 18, BLEU, 'center', 700);
  txt(Q.change ? 'Quête déjà changée aujourd’hui' : 'Tu peux en changer une par jour', W / 2, 122, 16, DOUX, 'center', 600);
  Q.liste.forEach((q, i) => {
    const y = 156 + i * 136;
    const fini = M.quetes.finie(q);
    const k = game.prise?.i === i ? 1 - game.prise.t / 0.6 : 0;
    cadre(28, y, 484, 126, k ? melange('#8dffb0', '#12264f', 1 - k * 0.5) : '#12264f', fini ? '#8dffb0' : '#4fb8ff70', 12, 2);
    txt(DIFFICULTES[i], 44, y + 22, 15, fini ? '#8dffb0' : BLEU, 'left', 800);
    const g = M.quetes.gain(i);
    txt(g.or ? `+${court(g.or)} or` : `+${g.essence} essence`, 498, y + 22, 18, g.or ? PAL.secondary : '#8ff0ff', 'right', 900);
    txt(M.quetes.nom(q), 44, y + 50, 23, '#ffffff', 'left', 900, 454);
    jauge(46, y + 90, 210, 12, q.fait / q.but, fini ? '#8dffb0' : BLEU, '#050a1c');
    txt(`${q.fait} / ${q.but}`, 268, y + 97, 17, '#ffffff', 'left', 800, 82);
    if (q.prise) txt('Prise', 428, y + 92, 20, '#8dffb0', 'center', 900);
  });
  const fait = Q.liste.filter(M.quetes.finie).length;
  cadre(28, 566, 484, 278, dore ? '#33260c' : '#12264f', dore ? '#ffd84d' : BLEU, 12, 2.2);
  txt(dore ? 'Coffre doré : tout en double' : 'Coffre du Système', 44, 592, 23, dore ? '#ffe9a0' : '#ffffff', 'left', 900);
  txt(Q.prets ? 'Prêt !' : `${fait} / 3 quêtes`, 498, 592, 19, Q.prets ? '#8dffb0' : DOUX, 'right', 800);
  const x = dore ? 2 : 1;
  [[`${M.quetes.eclats() * x} éclats`, '#ffb0c0'], [`${court(M.quetes.or() * x)} or`, PAL.secondary], [`${QUETES.coffre.essence * x} essences`, '#8ff0ff']].forEach(([t, c], i) => txt(t, 44 + [0, 150, 330][i], 626, 20, c, 'left', 900));
  txt(dore ? 'Une âme corrompue, et une surprise :' : 'Et une surprise :', 44, 658, 17, '#ffffff', 'left', 700);
  txt('étoile d’arme 50 %  ·  âme de gardien 30 %', 44, 682, 16, DOUX, 'left', 600);
  txt('âme corrompue 15 %  ·  pluie d’éclats 5 %', 44, 704, 16, DOUX, 'left', 600);
  const n = Q.ouverts % QUETES.coffre.dore; // vers le coffre doré
  for (let i = 0; i < QUETES.coffre.dore; i++) { const cx = 186 + i * 27; const der = i === QUETES.coffre.dore - 1; dur(ctx, [cx, 734, cx + 9, 744, cx, 754, cx - 9, 744]); ctx.fillStyle = i < n ? BLEU : '#050a1c'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = der ? '#ffd84d' : '#4fb8ff90'; ctx.stroke(); }
  txt(dore ? 'Le doré !' : `Doré dans ${QUETES.coffre.dore - 1 - n}`, 498, 745, 15, '#ffe9a0', 'right', 700);
  dessineCoffre(100, 786, Q.prets ? 1.1 + 0.05 * Math.sin(anim.t * 6) : 1, dore, false);
  boutonsDessus();
  const g = game.butinCoffre;
  if (g) ecranButin(g);
}
/** Ce que contenait le coffre, une ligne après l'autre. */
function ecranButin(g) {
  const c = g.dore ? '#ffd84d' : BLEU;
  ctx.fillStyle = '#040817f0';
  ctx.fillRect(0, 0, W, H);
  rayons(W / 2, 270, 16, c, 0.1, 60, anim.t * 0.2);
  txt(g.dore ? 'Coffre doré' : 'Coffre du Système', W / 2, 78, 38, '#ffffff', 'center', 900);
  dessineCoffre(W / 2, 270, 1.9 + 0.5 * Math.max(0, 0.25 - g.t), g.dore, g.t > 0.2);
  const lignes = [[`+${g.eclats} éclats`, '#ffb0c0'], [`+${court(g.or)} or`, PAL.secondary], [`+${g.essence} essences`, '#8ff0ff']];
  if (g.etoiles) lignes.push([`${ARME[S.arme].nom} : +${g.etoiles} étoile${g.etoiles > 1 ? 's' : ''}`, '#ffd84d']);
  if (g.jackpot) lignes.push([`Pluie d’éclats : +${g.jackpot} !`, '#ff8aa4']);
  const ames = [g.ame && [g.ame, false], g.corrompue && [g.corrompue, true]].filter(Boolean);
  lignes.forEach(([t, k], i) => { const a = clamp((g.t - 0.3 - i * 0.14) * 6, 0, 1); ctx.globalAlpha = a; txt(t, W / 2, 400 + i * 44 + (1 - a) * 14, 28, k, 'center', 900, 480); });
  ames.forEach(([id, co], i) => {
    const y = 594 + i * 100;
    ctx.globalAlpha = clamp((g.t - 0.9 - i * 0.2) * 5, 0, 1);
    cadre(70, y, 400, 90, '#12264f', co ? '#ff5a6e' : '#c59aff', 12, 2.4);
    ctx.drawImage(vueOmbre(ESP[id], true, co ? 3 : 0), 82, y + 8, 82, 74);
    txt(ESP[id].nom, 180, y + 32, 23, '#ffffff', 'left', 900, 280);
    txt(co ? 'Âme corrompue, dans ta réserve' : 'Âme, dans ta réserve', 180, y + 62, 17, co ? '#ff9aa6' : '#d9c2ff', 'left', 700);
  });
  ctx.globalAlpha = g.t > 0.9 ? 0.6 + 0.4 * Math.sin(anim.t * 5) : 0;
  txt('Touche pour continuer', W / 2, 880, 20, '#ffffff', 'center', 700);
  ctx.globalAlpha = 1;
}

function ecranEquipes() {
  ctx.fillStyle = '#0a0718';
  ctx.fillRect(0, 0, W, H);
  txt('Mes équipes', 26, 46, 36, PAL.fg, 'left', 900);
  const f = ELEMENTS[M.monde().faible];
  txt(`${M.monde().nom} craint l’élément ${f.nom} : dégâts ×${M.affinite().toFixed(1).replace('.', ',')}`, 26, 88, 18, f.coul, 'left', 700);
  if (game.note) { ctx.globalAlpha = Math.min(1, (1.8 - game.note.t) * 3); txt(game.note.s, 514, 46, 19, '#8dffb0', 'right', 800); ctx.globalAlpha = 1; }
  for (let i = 0; i < 4; i++) {
    const y = 126 + i * 116;
    const e = S.equipes[i];
    cadre(24, y, 492, 108, CARTE, memeEquipe(i) ? PAL.primary : null, 12, 2.4);
    txt(`Équipe ${i + 1}`, 40, y + 29, 22, PAL.fg, 'left', 900);
    if (e) e.forEach((id, j) => vignette(id, 40 + j * 54, y + 54, 48)); else txt('Vide. Enregistre ici ton équipe du moment.', 40, y + 78, 17, DOUX, 'left', 600);
  }
  txt('Duos : sors les deux ensemble', 26, 612, 20, PAL.secondary, 'left', 900);
  DUOS.forEach((d, i) => {
    const x = 24 + (i % 2) * 250;
    const y = 630 + Math.floor(i / 2) * 57;
    const on = M.duos().includes(d);
    cadre(x, y, 242, 52, on ? '#1d4a34' : CARTE, on ? '#8dffb0' : null, 8, 2);
    const ok = (id) => !!S.ombres[id];
    txt(d.nom, x + 12, y + 17, 16, on ? '#8dffb0' : PAL.fg, 'left', 800);
    txt(`${DONS[d.don[0]]} +${pct(d.don[1])}`, x + 231, y + 17, 15, on ? '#8dffb0' : PAL.secondary, 'right', 800);
    txt(d.ids.map((id) => (ok(id) ? NOM_COURT[id] : '???')).join(' + '), x + 12, y + 38, 15, DOUX, 'left', 600);
  });
  boutonsDessus();
}
function ecranExpe() {
  ctx.fillStyle = '#0a0718';
  ctx.fillRect(0, 0, W, H);
  txt('Expéditions', 26, 44, 36, PAL.fg, 'left', 900);
  txt(S.benie > 0 ? `Bénédiction : ombres +25 % encore ${duree(S.benie)}` : 'Envoie tes ombres au repos, même quand tu ne joues pas', 26, 86, 17, S.benie > 0 ? '#5fe3ff' : DOUX, 'left', S.benie > 0 ? 800 : 600);
  LIEUX.forEach((L, l) => {
    const y = 104 + l * 252;
    const m = S.missions[l];
    const pret = m && M.reste(l) <= 0;
    if (pret) halo(ctx, W / 2, y + 120, 300, L.coul, 0.35 + 0.1 * Math.sin(anim.t * 3), 150);
    cadre(24, y, 492, 240, CARTE, L.coul, 14, pret ? 3.4 : 2);
    txt(L.nom, 42, y + 29, 25, L.coul, 'left', 900);
    txt(L.but, 42, y + 57, 16, DOUX, 'left', 600, 456);
    txt(`À l’aise : ${L.dons.map((d) => DONS[d].toLowerCase()).join(' ou ')}`, 498, y + 29, 14, DOUX, 'right', 600, 210);
    const p = game.plan[l];
    const ids = m ? m.ids : p?.ids.filter(Boolean) ?? [];
    if (m) {
      ids.forEach((id, i) => vignette(id, 40 + i * 92, y + 80, 78));
      const s = m.h * 3600;
      jauge(44, y + 190, 452, 10, 1 - M.reste(l) / s, L.coul, '#00000080');
      const pris = !pret && game.butins?.find((q) => q.l === l);
      txt(pret ? 'Elles sont revenues !' : `Encore ${heures(M.reste(l))}`, 42, y + 217, 18, pret ? '#8dffb0' : PAL.fg, 'left', 800);
      if (pris) txt(pris.s, 498, y + 217, 16, '#8dffb0', 'right', 800, 320);
    } else if (game.butin?.l === l) {
      lignes(game.butin.s, 42, y + 192, 440, 18, '#8dffb0');
    } else if (ids.length) {
      const g = M.gainMission(l, p.h, ids);
      txt(g.or ? `+${court(g.or)} or` : g.benir ? `Ombres +25 % pendant ${duree(g.benir)}` : `${g.ames} âme${g.ames > 1 ? 's' : ''}${g.neuve ? `, ${pct(g.neuve)} d’en avoir une nouvelle` : ''}`, 42, y + 184, 20, L.coul, 'left', 900, 456);
      const m0 = g.vers ? ids.map((id, i) => [id, S.ombres[id].niv, g.vers[i]]).sort((a, z) => z[2] - z[1] - a[2] + a[1])[0] : null;
      txt(g.or ? `Autant que ${duree(g.temps)} de tes combats` : m0 && m0[2] > m0[1] ? `${NOM_COURT[m0[0]] ?? ESP[m0[0]].nom} passe du niveau ${m0[1]} au ${m0[2]}` : `+${court(g.xp)} XP pour chaque ombre`, 42, y + 212, 17, PAL.fg, 'left', 600, 456);
    } else txt('Aucune ombre au repos disponible', 42, y + 196, 18, DOUX, 'left', 600);
  });
  boutonsDessus();
}

// ---------- La Tour ----------
function relique(i, x, y, r) {
  const q = RELIQUES[i % 10];
  const ok = i < M.reliques();
  if (ok) halo(ctx, x, y, r * 2, q.coul, 0.45);
  dur(ctx, [x, y - r, x + r * 0.85, y - r * 0.4, x + r * 0.85, y + r * 0.4, x, y + r, x - r * 0.85, y + r * 0.4, x - r * 0.85, y - r * 0.4]);
  ctx.fillStyle = ok ? q.coul : '#0b0814'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = ok ? '#ffffff' : '#ffffff40'; ctx.stroke();
  if (ok) { dur(ctx, [x, y - r * 0.7, x + r * 0.5, y - r * 0.2, x, y, x - r * 0.5, y - r * 0.2]); ctx.fillStyle = '#ffffff90'; ctx.fill(); } else txt(String((i + 1) * 10), x, y + 1, 14, DOUX, 'center', 800);
}
function ecranTour() {
  const fin = REGLES.tour.etages;
  const n = Math.min(fin, S.tour + 1);
  const E = M.etage(n);
  ctx.fillStyle = '#0a0718';
  ctx.fillRect(0, 0, W, H);
  halo(ctx, 106, 480, 300, '#7a3dff', 0.4, 460);
  txt('La Tour', 26, 46, 38, PAL.fg, 'left', 900);
  txt(`${S.tour} / ${fin}`, 514, 46, 28, PAL.secondary, 'right', 900);
  txt('Un combat par étage, une règle par combat', 26, 84, 17, DOUX, 'left', 600);
  // La tour, l'étage à tenter au deuxième rang
  const bas = Math.max(1, Math.min(fin - 8, n - 1));
  for (let i = 0; i < 9; i++) {
    const k = bas + i;
    const y = 782 - i * 80;
    const boss = k % 10 === 0;
    const w = k % REGLES.tour.grand === 0 ? 184 : boss ? 164 : 136;
    const x = 104 - w / 2;
    ctx.fillStyle = '#241c48'; ctx.fillRect(x, y, w, 76);
    ctx.fillStyle = '#352a66'; ctx.fillRect(x, y, w, 8);
    ctx.fillStyle = '#181034'; ctx.fillRect(x + w - 16, y + 8, 16, 68);
    for (let j = 0; j < 3; j++) { ctx.fillStyle = '#1c1540'; ctx.fillRect(x + 8 + ((j * 47 + k * 13) % (w - 44)), y + 20 + j * 18, 26, 7); }
    const fait = k <= S.tour;
    const ici = k === n && !fait;
    if (fait || ici) halo(ctx, 104, y + 42, 54, fait ? '#ffb84a' : '#8dffb0', 0.6);
    ctx.beginPath(); ctx.moveTo(84, y + 68); ctx.lineTo(84, y + 36); ctx.arc(104, y + 36, 20, Math.PI, 0); ctx.lineTo(124, y + 68); ctx.closePath();
    ctx.fillStyle = fait ? '#ffc65c' : ici ? '#8dffb0' : boss ? '#6a1530' : '#0b0818'; ctx.fill();
    txt(String(k), 104, y + 47, 20, fait || ici ? '#1a1030' : '#ffffffb0', 'center', 900);
    if (ici) cadre(x - 5, y - 3, w + 10, 82, null, '#8dffb0', 8, 3);
  }
  for (let i = 0; i < 9; i++) if ((bas + i) % 10 === 0) { // couronne des étages de gardien
    const x = 22;
    const y = 782 - i * 80;
    dur(ctx, [x + 8, y + 12, x + 4, y - 10, x + 14, y - 2, x + 22, y - 14, x + 30, y - 2, x + 40, y - 10, x + 36, y + 12]); ctx.fillStyle = '#ffd257'; ctx.fill();
  }
  // L'étage suivant
  cadre(206, 112, 310, 372, CARTE, E.boss ? PAL.danger : PAL.primary, 14, 2.4);
  if (S.tour >= fin) { txt('Sommet atteint', 361, 260, 30, PAL.secondary, 'center', 900); txt('La Tour est à toi', 361, 300, 20, PAL.fg, 'center', 700); } else {
    txt(E.boss ? `Étage ${n} · ${E.grand ? 'grand ' : ''}gardien` : `Étage ${n}`, 224, 138, 22, PAL.fg, 'left', 900, 222);
    txt(`${Math.round(E.temps)} s`, 500, 138, 20, DOUX, 'right', 800);
    ctx.save();
    ctx.beginPath(); ctx.rect(210, 154, 302, 158); ctx.clip();
    halo(ctx, 361, 250, 130, MONDES[E.monde].lueur, 0.35);
    ctx.translate(361, 304);
    dessineMonstre(ctx, ESP[E.id], { t: anim.t, echelle: E.boss ? 0.58 : 0.98 });
    ctx.restore();
    const f = ELEMENTS[MONDES[E.monde].faible];
    txt(ESP[E.id].nom, 224, 332, 20, PAL.fg, 'left', 800);
    txt(`Craint : ${f.nom}`, 500, 332, 17, f.coul, 'right', 800);
    cadre(218, 350, 286, 68, '#0b0814c0', PAL.secondary, 9, 1.8);
    txt(E.regle.nom, 361, 370, 21, PAL.secondary, 'center', 900);
    txt(E.regle.aide, 361, 397, 16, PAL.fg, 'center', 600, 272);
    const gain = [`+${court(M.orMonstre() * M.multOr() * REGLES.tour.or * (E.boss ? 3 : 1))} or`];
    if (E.essence) gain.push(`${E.essence} essence${E.essence > 1 ? 's' : ''}`);
    if (E.eclats) gain.push(`${E.eclats} éclat${E.eclats > 1 ? 's' : ''}`);
    txt('Gain', 224, 440, 16, DOUX, 'left', 600);
    txt(gain.join(', '), 500, 440, 17, PAL.fg, 'right', 800, 235);
    if (E.grand) { const G = GRACES[n / REGLES.tour.grand - 1]; txt(`Relique et ${G.nom} : ${G.effet}`, 500, 465, 17, PAL.secondary, 'right', 800, 276); } else if (E.boss) txt(`Relique : ${laRelique(n / 10 - 1).effet}`, 500, 465, 17, laRelique(n / 10 - 1).coul, 'right', 800, 276);
    else txt('XP pour tes ombres', 500, 465, 16, DOUX, 'right', 600);
  }
  txt('Ton équipe', 206, 508, 18, PAL.fg, 'left', 900);
  S.equipe.forEach((id, i) => vignette(id, 206 + i * 52.5, 528, 48));
  if (!S.equipe.length) txt('Aucune ombre sortie', 206, 552, 17, DOUX, 'left', 600);
  const m = M.reliques();
  const der = fin / 10;
  const serie = Math.floor(Math.min(m, der - 1) / 10); // la série de dix en cours
  txt(`Reliques ${m}`, 206, 656, 18, PAL.fg, 'left', 900);
  txt(m < der ? `étage ${(m + 1) * 10} : ${laRelique(m).effet}` : 'toutes trouvées', 516, 656, 15, m < der ? laRelique(m).coul : '#8dffb0', 'right', 700, 205);
  for (let i = 0; i < 10; i++) relique(serie * 10 + i, 236 + (i % 5) * 62, 696 + Math.floor(i / 5) * 48, 19);
  const g = game.tourRes;
  if (g) {
    const c = g.gagne ? '#8dffb0' : '#ff8a96';
    cadre(206, 112, 310, 40, '#0b0814', c, 10, 2.4);
    txt(g.gagne ? (g.grace ? `${g.grace.nom} !` : g.relique ? `${g.relique.nom} !` : `Étage ${g.n} conquis !`) : g.temps ? 'Temps écoulé, retente !' : 'Tu es tombé, retente !', 361, 133, 20, c, 'center', 900, 296);
  }
  boutonsDessus();
}

// ---------- L'Éveil ----------
function eclat(x, y, t, c = '#8ff0ff') {
  dur(ctx, [x, y - t, x + t * 0.62, y, x, y + t, x - t * 0.62, y]);
  ctx.fillStyle = c; ctx.fill();
  dur(ctx, [x, y - t, x + t * 0.62, y, x, y]);
  ctx.fillStyle = '#ffffffa0'; ctx.fill();
}
// Texte sur plusieurs lignes.
function lignes(s, x, y, large, t, coul, saut = t * 1.3) {
  let l = '';
  ctx.font = `600 ${t}px ${FONTE}`;
  for (const m of mots(s)) {
    if (l && ctx.measureText(`${l} ${m}`).width > large) { txt(l, x, y, t, coul, 'left', 600); y += saut; l = m; } else l = l ? `${l} ${m}` : m;
  }
  txt(l, x, y, t, coul, 'left', 600);
}
function ecranEveil() {
  ctx.fillStyle = '#0a0718';
  ctx.fillRect(0, 0, W, H);
  halo(ctx, W / 2, 380, 420, '#5a2fc0', 0.35 + 0.05 * Math.sin(anim.t));
  txt('L’Éveil', 26, 48, 38, PAL.fg, 'left', 900);
  txt(S.eveils ? `Éveillé ${S.eveils} fois  ·  record : portail ${S.meilleur}` : 'Recommence plus fort, garde tes ombres', 26, 84, 17, DOUX, 'left', 600);
  txt(String(S.eclats), 510, 48, 36, '#8ff0ff', 'right', 900);
  eclat(510 - ctx.measureText(String(S.eclats)).width - 20, 46, 16);
  txt(S.eclats > 1 ? 'éclats' : 'éclat', 510, 80, 16, '#8ff0ff', 'right', 700);
  const v = VOIES[game.voie];
  halo(ctx, W / 2, 380, 300, v.coul, 0.16, 300);
  for (const q of v.talents) { // les branches, dessous
    if (!q.avant) continue;
    const [ax, ay, aw] = placeTalent(TALENTS[q.avant]);
    const [bx, by, bw] = placeTalent(q);
    ligne(ctx, M.ouvert(q.id) ? v.coul : '#ffffff28', 4, ax + aw / 2, ay + 84, ax + aw / 2, ay + 96, bx + bw / 2, ay + 96, bx + bw / 2, by);
  }
  const t = TALENTS[game.talent];
  const n = S.talents[t.id] ?? 0;
  const ouvert = M.ouvert(t.id);
  cadre(24, 612, 492, 236, CARTE, t.coul, 14, 2.4);
  txt(t.nom, 44, 642, 27, PAL.fg, 'left', 900);
  txt(t.max === Infinity ? `Rang ${n}, sans limite` : `Rang ${n} / ${t.max}`, 496, 642, 20, t.coul, 'right', 800);
  if (n || t.max === 1) {
    txt('Maintenant', 44, 680, 15, DOUX, 'left', 700);
    lignes(t.effet(n, t), 44, 704, 290, 18, PAL.fg);
  }
  if (n < t.max) {
    const y = n || t.max === 1 ? 762 : 680;
    txt('Au prochain rang', 44, y, 15, t.coul, 'left', 700);
    lignes(t.effet(n + 1, t), 44, y + 24, 290, 18, '#ffffff');
    if (!ouvert) txt(`Demande : ${TALENTS[t.avant].nom}`, 426, 768, 15, PAL.danger, 'center', 700);
    else if (S.eclats < M.prixTalent(t.id)) txt(`Il manque ${M.prixTalent(t.id) - S.eclats} éclat${M.prixTalent(t.id) - S.eclats > 1 ? 's' : ''}`, 426, 768, 15, PAL.danger, 'center', 700);
  } else txt('Complet', 426, 718, 22, t.coul, 'center', 900);
  boutonsDessus();
}
/** Case d'un talent : [x, y, largeur]. Celui sans limite est plus large, tout en bas. */
const placeTalent = (t) => (t.max === Infinity ? [104, 176 + 324, 332] : [24 + t.place[0] * 168, 176 + t.place[1] * 108, 156]);
function dessineVoie({ x, y, w, h, v, j }) {
  const ici = game.voie === j;
  cadre(x, y, w, h, ici ? melange(v.coul, '#0a0718', 0.6) : '#15112b', ici ? v.coul : '#ffffff30', 9, ici ? 2.8 : 1.5);
  txt(v.nom, x + w / 2, y + h / 2 + 1, 19, ici ? '#ffffff' : v.coul, 'center', 900);
  if (!ici && v.talents.some((t) => M.ouvert(t.id) && M.prixTalent(t.id) !== null && M.prixTalent(t.id) <= S.eclats)) { rond(ctx, x + w - 6, y + 6, 5.5); ctx.fillStyle = PAL.danger; ctx.fill(); }
}
function dessineTalent({ x, y, w, h, t }) {
  const n = S.talents[t.id] ?? 0;
  const ouvert = M.ouvert(t.id);
  const c = M.prixTalent(t.id);
  if (n === t.max) halo(ctx, x + w / 2, y + h / 2, 110, t.coul, 0.5, 60);
  cadre(x, y, w, h, n ? melange(t.coul, '#0a0718', 0.7) : '#15112b', ouvert ? (n ? t.coul : melange(t.coul, '#0a0718', 0.35)) : '#ffffff30', 10, n ? 2.6 : 1.6);
  txt(t.nom, x + w / 2, y + 25, 18, ouvert ? '#ffffff' : '#ffffff70', 'center', 800);
  if (t.max === Infinity) txt(`Rang ${n}  ·  sans limite`, x + w / 2, y + 48, 15, ouvert ? t.coul : '#ffffff70', 'center', 800);
  else if (t.max > 5) { jauge(x + 20, y + 44, w - 40, 6, n / t.max, t.coul, '#00000070'); } else for (let i = 0; i < t.max; i++) { rond(ctx, x + w / 2 + (i - (t.max - 1) / 2) * 18, y + 47, 5.5); ctx.fillStyle = i < n ? t.coul : '#ffffff28'; ctx.fill(); }
  if (c === null) txt('Complet', x + w / 2, y + 69, 14, t.coul, 'center', 800);
  else {
    const ok = ouvert && S.eclats >= c;
    txt(String(c), x + w / 2 + 6, y + 69, 16, ok ? '#8ff0ff' : '#ffffff70', 'left', 800);
    eclat(x + w / 2 - 6, y + 68, 7, ok ? '#5fe3ff' : '#ffffff50');
  }
  const f = game.flashTalent;
  if (f?.id === t.id) { ctx.globalAlpha = 1 - f.t / 0.6; cadre(x - f.t * 30, y - f.t * 30, w + f.t * 60, h + f.t * 60, null, '#ffffff', 12, 4); ctx.globalAlpha = 1; }
  if (game.talent === t.id) cadre(x - 3, y - 3, w + 6, h + 6, null, '#ffffff', 11, 2.6);
}
function ecranAide() {
  const [titre, a, z] = AIDES[game.aide];
  ctx.fillStyle = '#05030cd0';
  ctx.fillRect(0, 0, W, H);
  cadre(36, 290, 468, 340, '#1a1438', PAL.primary, 16, 3);
  txtBord(titre, W / 2, 336, 30, '#ffffff');
  lignes(a, 64, 388, 412, 21, PAL.fg, 28);
  lignes(z, 64, 494, 412, 21, melange(PAL.primary, '#ffffff', 0.6), 28);
  txt('Touche pour fermer', W / 2, 604, 17, DOUX, 'center', 600);
}
/** Le héros en grand, avec la tenue choisie et son arme. */
function ecranHeros() {
  const i = game.pose;
  const c = COUL_RANG[i];
  const { x, y } = cartes.pose;
  const v = cartes.fond(M.monde());
  ctx.fillStyle = '#0a0718';
  ctx.fillRect(0, 0, W, H);
  if (v) ctx.drawImage(v, -190 - x * 26, -30 - y * 10, 916, 950);
  ctx.fillStyle = '#0a071890';
  ctx.fillRect(0, 0, W, H);
  halo(ctx, W / 2, 400, 360 + 14 * Math.sin(anim.t * 2), i > 1 ? c : '#7fb8ff', 0.7);
  if (i > 3) rayons(W / 2, 400, 16, c, 0.1, 170, anim.t * 0.08);
  socle(W / 2, 664);
  ctx.save();
  ctx.translate(W / 2 - 6 + x * 14, 668);
  ctx.scale(2.15, 2.15);
  dessineRoi(ctx, { tenue: i, t: anim.t, k: -1, fin: true, aura: c });
  ctx.restore();
  const g = fonduBas();
  ctx.drawImage(g, 0, 610, W, 350);
  txtBord(TENUES[i].nom, W / 2, 48, 38, '#ffffff');
  txt(`Rang ${RANGS[i]}  ·  ${TENUES[i].bonus}`, W / 2, 86, 20, melange(c, '#ffffff', 0.4), 'center', 800);
  if (i !== S.tenue) { // avant / après
    const l = ecart.l;
    const h = 40 + Math.max(1, Math.ceil(l.length / 2)) * 46;
    const y0 = 772 - h;
    cadre(24, y0, 492, h, '#0d0920e8', c, 12, 2.2);
    txt('Si tu la portes', 42, y0 + 21, 17, '#c5a8ff', 'left', 800);
    if (!l.length) txt('Rien ne change', 42, y0 + 54, 20, PAL.fg, 'left', 700);
    l.forEach((q, k) => {
      const xx = 42 + (k % 2) * 240;
      const yy = y0 + 44 + (k >> 1) * 46;
      txt(q.nom, xx, yy, 15, DOUX, 'left', 700);
      txt(`${q.de} → ${q.a}`, xx + 16, yy + 21, 20, q.mieux ? VERT : ROUGE, 'left', 900, 205);
      pointe(xx + 5, yy + 20, q.mieux, 6);
    });
    return;
  }
  const a = ARMES.find((q) => q.id === S.arme);
  cadre(24, 690, 492, 80, '#0d0920e0', COUL_RANG[a.rang], 12, 2.2);
  ctx.drawImage(vueArme(a, true, 88, 88), 34, 688, 84, 84);
  txt(a.nom, 130, 718, 23, PAL.fg, 'left', 900);
  txt(`Rang ${RANGS[a.rang]}  ·  Attaque ×${court(M.multArme(a.id))}`, 130, 746, 17, melange(COUL_RANG[a.rang], '#ffffff', 0.35), 'left', 700);
}
const socle = (x, y) => { ctx.beginPath(); ctx.ellipse(x, y, 150, 20, 0, 0, TAU); ctx.fillStyle = '#00000070'; ctx.fill(); };
function boutonsDessus() {
  for (const q of boutons) if (q.genre === 'talent') dessineTalent(q); else if (q.genre === 'voie') dessineVoie(q); else if (q.genre !== 'rien') bouton(q);
  const c = game.clavier && boutons.find((q) => q.id === game.curseur);
  if (c && c.genre !== 'rien') cadre(c.x - 6, c.y - 6, c.w + 12, c.h + 12, null, PAL.accent, 13, 3);
}
function ecranRecu() {
  const g = game.recu;
  ctx.fillStyle = '#0a0718';
  ctx.fillRect(0, 0, W, H);
  halo(ctx, W / 2, 330, 330, PAL.secondary, 0.22);
  txt('Tout est à toi !', W / 2, 150, 44, PAL.fg, 'center', 900);
  txt(g.source, W / 2, 196, 19, DOUX, 'center', 700, 490);
  g.gains.forEach(([t, c], i) => { // une ligne après l'autre
    const k = clamp((g.t - 0.12 - i * 0.12) / 0.18, 0, 1);
    if (!k) return;
    ctx.globalAlpha = k;
    cadre(60, 244 + i * 82 + (1 - k) * 20, 420, 68, CARTE, c, 12, 2.4);
    txt(t, W / 2, 279 + i * 82 + (1 - k) * 20, 30, c, 'center', 900, 400);
    ctx.globalAlpha = 1;
  });
  boutonsDessus();
}
function ecranConfirme() {
  ctx.fillStyle = '#0a0718';
  ctx.fillRect(0, 0, W, H);
  const n = M.eclats();
  halo(ctx, W / 2, 200, 360, '#c9402a', 0.4 + 0.08 * Math.sin(anim.t * 2));
  txtBord('T’éveiller ?', W / 2, 110, 52, '#ffffff');
  txt(`+${n}`, W / 2 + 12, 212, 70, '#8ff0ff', 'left', 900);
  eclat(W / 2 - 24, 210, 34);
  txt(`Portail ${S.portail}. Plus tu vas loin, plus tu gagnes d’éclats.`, W / 2, 278, 18, DOUX, 'center', 600);
  [['Tu gardes', '#46d08a', ['Tes ombres et leurs niveaux', 'Tes tenues', 'Tes éclats et tes talents', ...(S.talents.heritage ? [`Ton arme : ${ARME[S.arme].nom}`] : [])]],
    ['Tu recommences', PAL.danger, ['Portail 1, niveau 1', 'L’or et les améliorations', S.talents.heritage ? 'Tes autres armes, l’essence' : 'Tes armes et l’essence', ...(S.ames.length ? [`Tes ${S.ames.length} âmes en attente : perdues`] : []), ...(S.equipe.length > 1 ? ['Les places d’ombre, à rouvrir'] : [])]]].forEach(([titre, c, l], i) => {
    const y = 316 + i * 218;
    cadre(44, y, 452, 200, CARTE, c, 14, 2.2);
    txt(titre, 66, y + 32, 24, c, 'left', 900);
    l.forEach((s, j) => { rond(ctx, 72, y + 68 + j * 27, 4); ctx.fillStyle = c; ctx.fill(); txt(s, 88, y + 68 + j * 27, 19, PAL.fg, 'left', 600); });
  });
  boutonsDessus();
}
function ecranReveil() {
  const { n, t } = game.reveil;
  const e = juice.ease.outBack(clamp((t - 0.25) / 0.6, 0, 1));
  ctx.fillStyle = '#1a0a26';
  ctx.fillRect(0, 0, W, H);
  rayons(W / 2, 430, 28, '#8ff0ff', 0.2, 80, -t * 0.2);
  halo(ctx, W / 2, 430, 440, '#a56bff', 0.8);
  for (let j = 0; j < 26; j++) { const k = (t * 0.35 + j * 0.137) % 1; ctx.globalAlpha = Math.sin(k * Math.PI); eclat((j * 97) % W, 860 - k * 800, 6 + (j % 4) * 3); }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(W / 2 - 14, 716);
  ctx.scale(1.95 * e, 1.95 * e);
  dessineRoi(ctx, { tenue: S.tenue, t: anim.t + t, k: -1, fin: true, aura: '#8ff0ff', lueur: 0.6 });
  ctx.restore();
  txt(`ÉVEIL N° ${S.eveils}`, W / 2, 84, 21, '#8ff0ff', 'center', 800);
  txtBord('Tu renais plus fort', W / 2, 130, 46, '#ffffff');
  cadre(150, 776, 240, 62, '#0b0814c0', '#8ff0ff', 12, 2);
  txt(`+${n} éclat${n > 1 ? 's' : ''}`, W / 2, 808, 28, '#ffffff', 'center', 900);
  if (t < 0.6) { ctx.fillStyle = `rgba(255,255,255,${1 - t / 0.6})`; ctx.fillRect(0, 0, W, H); }
  if (t > 1.2) txt('Touche pour choisir tes talents', W / 2, 888, 18, `rgba(255,255,255,${0.55 + 0.35 * Math.sin(t * 4)})`, 'center', 600);
}

/** Au retour : ce qui s'est passé, puis la chose la plus utile à faire. */
const RIDEAU = 2.3; // le repli dure 1,8 s : le rideau s'ouvre quand la marche reprend, sans rien ajouter
const doux = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
/** Hauteur du rideau : 0 ouvert, 1 fermé. */
const rideauK = (t) => Math.min(doux((t - 0.35) / 0.55), 1 - doux((t - 1.75) / 0.5));
/** Tes ombres montent du sol, te recouvrent, puis te rendent à la marche. */
function dessineRideau() {
  const t = anim.rideau;
  const k = rideauK(t);
  if (k <= 0) return;
  if (k < 0.98) halo(ctx, TUNING.herosX, HAUT - (HAUT + 60) * k, 330, '#7a3dff', 0.55, 150);
  for (let n = 0; n < 4; n++) { // de grandes langues d'ombre qui ondulent, chaque rang décalé du précédent
    const N = 7 + n;
    const l = (W + 120) / N;
    const bas = (x) => HAUT - Math.max(0, (HAUT + 150) * k * (0.8 + 0.2 * k) - n * 20 + 34 * k * Math.cos((x - TUNING.herosX) / 150));
    let x = -60 - ((t * (n % 2 ? 60 : -45) + n * 31) % l);
    ctx.beginPath();
    ctx.moveTo(x, HAUT);
    ctx.lineTo(x, bas(x));
    for (let i = 0; i <= N + 1; i++) {
      const h = (95 + 60 * Math.sin(i * 2.7 + n * 1.3)) * (0.55 + 0.45 * Math.sin(t * 5 + i * 1.7 + n)) * Math.min(1, k * 4) + 18;
      const px = x + l * (0.62 + 0.16 * Math.sin(t * 4 + i));
      const py = bas(x + l / 2) - h;
      ctx.bezierCurveTo(x + l * 0.12, bas(x) - h * 0.1, x + l * 0.42, py + h * 0.62, px, py);
      ctx.bezierCurveTo(px + l * 0.02, py + h * 0.55, x + l * 0.8, bas(x + l) + 6, x + l, bas(x + l));
      x += l;
    }
    ctx.lineTo(x, HAUT);
    ctx.closePath();
    ctx.fillStyle = ['#8d5af0', '#4a22a0', '#1e0c48', '#0a0518'][n];
    ctx.fill();
  }
  const a = doux((k - 0.75) / 0.2);
  if (a > 0) S.equipe.forEach((id, i) => { // leurs yeux, dans le noir
    const n = S.equipe.length;
    const x = W / 2 + (i - (n - 1) / 2) * Math.min(120, 440 / n);
    const y = 318 + (i % 2) * 66 + Math.sin(t * 3 + i) * 4;
    const c = AURA[look(id)];
    ctx.globalAlpha = a * (Math.sin(t * 5 + i * 2.3) > -0.93 ? 1 : 0.15);
    halo(ctx, x, y, 34, c, 0.6);
    for (const d of [-11, 11]) { ctx.beginPath(); ctx.ellipse(x + d, y, 7, 3.4, d * 0.03, 0, TAU); ctx.fillStyle = melange(c, '#ffffff', 0.45); ctx.fill(); }
    ctx.globalAlpha = 1;
  });
}
// Mode spectacle : plus aucun bouton, la caméra passe du groupe au héros et au monstre. Un choix à faire rend l'interface, puis le spectacle reprend.
const vueS = { x: 300, k: 1.3, t: 0 };
const PLANS = [[300, 1.28], [225, 1.55], [300, 1.35], [400, 1.5]];
const spectacle = () => game.spectacle && game.mode === 'play' && !M.occupe() && !tour() && !game.ecran && !game.eveil && !game.stats && !game.tenue && !game.absent && !game.reveil && !game.recit && R.phase !== 'choix' && !anim.scene;
function majSpectacle(dt) {
  if (!spectacle()) return;
  eco.t = 0;
  vueS.t += dt;
  let [x, k] = PLANS[S.reglages.calme ? 0 : Math.floor(vueS.t / 5) % PLANS.length];
  if (anim.cine > 0) [x, k] = [235, 1.6];
  else if (anim.intro > 0 || anim.mort?.chef) [x, k] = [400, 1.5];
  else if (R.phase !== 'combat') [x, k] = [270, 1.28];
  vueS.x = damp(vueS.x, x, 2.2, dt);
  vueS.k = damp(vueS.k, k, 2.2, dt);
}
function dessineSpectacle() {
  const { k } = vueS;
  const l = W / k / 2;
  const y = (H - HAUT * k) / 2;
  ctx.fillStyle = '#05030c'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, y, W, HAUT * k); ctx.clip();
  ctx.translate(W / 2, y);
  ctx.scale(k, k);
  ctx.translate(-clamp(vueS.x, l, W - l), 0);
  scene();
  if (anim.rideau) dessineRideau();
  if (juice.flashAlpha > 0) { ctx.globalAlpha = juice.flashAlpha; ctx.fillStyle = juice.flashColor; ctx.fillRect(0, 0, W, HAUT); ctx.globalAlpha = 1; }
  ctx.restore();
  const g = vue('bordS', W, 60, (q) => { const d = q.createLinearGradient(0, 0, 0, 60); d.addColorStop(0, '#05030c'); d.addColorStop(1, '#05030c00'); q.fillStyle = d; q.fillRect(0, 0, W, 60); });
  ctx.drawImage(g, 0, y - 1, W, 46);
  ctx.save(); ctx.translate(0, H); ctx.scale(1, -1); ctx.drawImage(g, 0, y - 1, W, 46); ctx.restore();
  if (anim.nomTech) tableaux.nomTechnique(anim.nomTech, TECHNIQUES[S.arme], TENUES[S.tenue].aura ?? coulArme(), y + 150);
  const e = R.ennemi;
  if (e?.boss && R.phase === 'combat' && anim.intro <= 0) { // seule trace d'interface : la vie du gardien
    txtBord(ESP[e.id].nom, W / 2, y - 26 < 40 ? 40 : y - 26, 22, '#ffffff');
    if (barreStylee(e.id)) barreGardien(ctx, vue, e.id, W / 2 - 150, Math.max(56, y - 6), e.vie / e.max, anim.vieE, anim.t);
  }
  const a = clamp(3.4 - (anim.t - game.spectacle), 0, 1);
  if (a) { ctx.globalAlpha = a; txt('Touche pour revenir', W / 2, H - 46, 20, '#ffffffd0', 'center', 700); ctx.globalAlpha = 1; }
}
function conseil() {
  const n = nbPrets();
  if (n) return { texte: `Tout récupérer (${n})`, aide: 'Des récompenses t’attendent', agir: recupere };
  if (eveilVisible() && eveilUtile()) return { texte: 'Voir l’Éveil', aide: S.eveils ? 'Tes éclats peuvent acheter un talent' : 'Tu peux t’éveiller et repartir plus fort', agir: () => ouvreEveil('arbre') };
  if (M.guilde.attend()) return { texte: 'Aller à la guilde', aide: 'On t’attend à la guilde', agir: () => ouvreEcran('guilde') };
  if (S.ames.length) return { texte: 'Trier tes âmes', aide: `Âmes en attente : ${S.ames.length}`, agir: () => { game.onglet = 2; A.sort(0); } };
  const g = A.meilleure(true);
  if (g && !g.pareil && g.gain > 0.05) return { texte: 'Prendre la meilleure équipe', aide: 'Une équipe plus forte t’attend', agir: () => { game.onglet = 2; meilleure(); } };
  return { texte: 'Améliorer ton héros', aide: 'Ton or peut le rendre plus fort', agir: () => { game.onglet = 0; } };
}
function ecranAbsence() {
  const a = game.absent;
  const l = (a.montees ?? []).slice(0, 4);
  const pret = S.missions.filter((m, i) => m && M.reste(i) <= 0).length;
  ctx.fillStyle = '#0b0814c8';
  ctx.fillRect(0, 0, W, H);
  cadre(36, 150, 468, 680, PAL.bg, PAL.primary, 18, 2.6);
  txt('Tes ombres ont veillé', W / 2, 198, 33, PAL.fg, 'center', 900);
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
  } else txt('Tes ombres ont gagné de l’XP', W / 2, 440, 19, DOUX, 'center', 600);
  if (pret) txt(pret > 1 ? `${pret} expéditions terminées` : '1 expédition terminée', W / 2, 562, 20, '#8dffb0', 'center', 800);
  txt('À faire en premier', W / 2, 604, 17, '#c5a8ff', 'center', 800);
  txt(a.conseil.aide, W / 2, 630, 20, PAL.fg, 'center', 700, 430);
  for (const q of boutons) bouton(q);
}

const commence = () => S.portail > 1 || S.meilleur > 1;
const fonduBas = () => vue('titre', W, 330, (q) => { const d = q.createLinearGradient(0, 0, 0, 330); d.addColorStop(0, `${PAL.bg}00`); d.addColorStop(0.35, PAL.bg); q.fillStyle = d; q.fillRect(0, 0, W, 330); });
let rang0 = null;
/** Qui se tient derrière le héros sur l'écran titre : fixé à l'ouverture. */
function accueil() {
  if (rang0) return rang0;
  const l = Object.keys(S.ombres).filter((id) => ESP[id]).sort((a, z) => (ESP[z].boss ?? 0) - (ESP[a].boss ?? 0) || M.degatOmbre(z) - M.degatOmbre(a)).slice(0, 6);
  if (!l.length) return (rang0 = [{ id: 'neant', x: 96, y: 566, k: 1.38, d: -1 }, { id: 'rouge', x: 440, y: 566, k: 1.57, d: 1 }]);
  const P = [[104, 540, 1.3, -1], [440, 540, 1.3, 1], [52, 590, 1.12, -1], [490, 590, 1.12, 1], [128, 640, 1, -1], [420, 640, 1, 1]];
  return (rang0 = l.map((id, i) => { const [x, y, k, d] = P[i]; const e = ESP[id]; return { id, x, y, k: k * (e.boss ? { dragon: 0.95, araignee: 0.95 }[e.corps] ?? 1 : 1.05), d }; }));
}
function brumeTitre() { for (let i = 0; i < 5; i++) halo(ctx, 40 + i * 120 + Math.sin(anim.t * 0.5 + i * 2) * 26, 600, 110, '#2a1a5a', 0.55, 46); }
function ecranTitre() {
  dessineDecor(ctx, decor(MONDES[3], LOOK), anim.defile);
  ctx.fillStyle = PAL.bg;
  ctx.fillRect(0, HAUT, W, H - HAUT);
  halo(ctx, W / 2, 420, 330, '#7a3dff', 0.6);
  // Tes vraies ombres derrière toi, les plus fortes au fond. Au tout début, deux géants à venir, dans le noir.
  const a = accueil();
  for (let i = 0; i < a.length; i++) {
    const { id, x, y, k, d } = a[i];
    const e = ESP[id];
    const o = S.ombres[id];
    ctx.save();
    ctx.translate(x, y + Math.sin(anim.t * 1.1 + i * 1.9) * 3);
    ctx.scale(d * k, k);
    dessineMonstre(ctx, e, { t: anim.t + i * 1.3, ombre: true, forme: o ? look(id) : 0, echelle: 1 / (e.boss ? 1.5 : 1) });
    ctx.restore();
  }
  brumeTitre();
  ctx.save();
  ctx.translate(W / 2 - 6, 640);
  ctx.scale(1.55, 1.55);
  dessineRoi(ctx, { t: anim.t, k: -1, fin: true, aura: S.tenue > 1 ? COUL_RANG[S.tenue] : commence() ? '#7fb8ff' : '#ff4f5e', ...(commence() && { tenue: S.tenue }) });
  ctx.restore();
  const g = fonduBas();
  ctx.drawImage(g, 0, 570, W, 390);
}

function render() {
  if (endormi()) {
    const t = performance.now();
    if (t - eco.dessin < 1000 / TUNING.ecoImages - 4 && !params.test) return; // l'image d'avant reste à l'écran
    eco.dessin = t;
  }
  image();
  if (!endormi()) return;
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
  glisseAvant();
}
function compose() {
  view.begin(PAL.bg);
  if (game.mode === 'title') return ecranTitre();
  if (game.recit) return game.recit.p < 0 ? recits.evolution(game.recit.t, game.recit) : game.recit.p ? recits.voyage(game.recit.t, game.recit.p) : recits.ouverture(game.recit.t);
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
  if (!R.siege && !R.donjon && !tour()) { const m = mondeVu(); tableaux.bords(m, anim.passe ? 0 : (S.portail - 1) % 5, anim.t); }
  if (anim.rideau) dessineRideau();
  haut();
  if (anim.cine > 0) planYeux();
  if (anim.nomTech) tableaux.nomTechnique(anim.nomTech, TECHNIQUES[S.arme], TENUES[S.tenue].aura ?? coulArme(), 212);
  annonces();
  if (juice.flashAlpha > 0) { ctx.globalAlpha = juice.flashAlpha; ctx.fillStyle = juice.flashColor; ctx.fillRect(0, 0, W, HAUT); ctx.globalAlpha = 1; }
  panneau();
  if (game.tenue) ecranTenue();
  else if (game.absent) ecranAbsence();
  else if (game.reveil) ecranReveil();
  else if (game.eveil === 'confirme') ecranConfirme();
  else if (game.eveil) ecranEveil();
  else if (game.ecran === 'equipes') ecranEquipes();
  else if (game.ecran === 'quetes') ecranQuetes();
  else if (game.ecran === 'donjon') { descente.ecran(); boutonsDessus(); }
  else if (game.ecran === 'guilde') { hall.ecran(); boutonsDessus(); fx2d.draw(ctx); }
  else if (game.ecran === 'achats') ecranAchats();
  else if (game.ecran === 'ames') {
    ctx.fillStyle = '#0a0718'; ctx.fillRect(0, 0, W, H);
    txt('Touche une âme pour changer. Une ombre nouvelle ou une corruption', 26, 86, 16, DOUX, 'left', 600, 490);
    txt('n’est jamais absorbée sans te demander.', 26, 106, 16, DOUX, 'left', 600, 490);
    txt('Toutes :', 26, 148, 19, PAL.fg, 'left', 800);
    boutonsDessus();
  } else if (game.ecran === 'reglages') { ctx.fillStyle = '#0a0718'; ctx.fillRect(0, 0, W, H); txt('Réglages', 26, 60, 38, PAL.fg, 'left', 900); boutonsDessus(); }
  else if (game.ecran === 'menu') { ctx.fillStyle = '#0a0718'; ctx.fillRect(0, 0, W, H); txt('Menu', 26, 52, 38, PAL.fg, 'left', 900); boutonsDessus(); }
  else if (game.ecran === 'carte') { cartes.carte(anim.t); boutonsDessus(); }
  else if (game.ecran === 'fiche') { cartes.ombre(ombreVue(), anim.t); boutonsDessus(); const l = cartes.suite(); if (l.length > 1) txt(`${l.indexOf(ombreVue()) + 1} / ${l.length}`, W / 2, 834, 20, DOUX, 'center', 800); }
  else if (game.ecran === 'album') { cartes.album(game.page); boutonsDessus(); }
  else if (game.ecran === 'fresque') { tableaux.fresque(anim.t); boutonsDessus(); }
  else if (game.ecran === 'heros') { ecranHeros(); boutonsDessus(); }
  else if (game.ecran === 'journal') { journal.ecran(Math.min(game.feuille, journal.pages() - 1)); boutonsDessus(); }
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

// ---------- Lancement ----------
bataille = creerBataille({ ctx, S, R, M, A, PAL, AURA, look, echelle, avance, txt, txtBord, cadre, jauge, vueOmbre, court, annonce, coulArme, LOOK, coulRang: () => (S.tenue > 1 ? COUL_RANG[S.tenue] : null) });
salle_ = creerSalle({ ctx, S, M, A, PAL, AURA, look, txt, txtBord, cadre, vue, court, annonce, sauver, orInfini: OR_INFINI, coulRang: () => (S.tenue > 1 ? COUL_RANG[S.tenue] : null) });
hall = creerHall({ ctx, S, M, A, o: { txt, cadre, jauge, annonce: (a, z, c) => systeme(a, z, c), court, sauver, W, H, PAL, CARTE, DOUX, COUL_RANG, anim, calme: () => game.mode === 'play' && !M.occupe() } });
descente = creerDescente({ ctx, S, R, M, A, o: { txt, cadre, jauge, annonce, texte, court, sauver, ouvreEcran, ex, ey, herosX: TUNING.herosX, W, PAL, CARTE, DOUX, pct, anim } });
journal = creerJournal({ ctx, S, M, o: { txt, txtBord, cadre, court, W, H, PAL, CARTE, DOUX, anim } });
cartes = creerCartes({ ctx, S, M, W, H, LOOK, PAL, AURA, look, txt, txtBord, vue, court, pct, nomForme, DONS });
tableaux = creerTableaux({ ctx, S, W, H, PAL, txt, vue, look, AURA, cartes, FONTE });
recits = creerRecits({ ctx, S, M, W, H, LOOK, txt, txtBord, cartes, fonduBas, rayons, AURA });
arene = creerArene({ ctx, S, R, M, A, PAL, LOOK, txt, txtBord, cadre, jauge, vue, annonce, coulArme, coulRang: () => (S.tenue > 1 ? COUL_RANG[S.tenue] : null) });
await Promise.all([roiPret, bossPrets, decorPret(M.monde(params.num('portail', S.portail)).fond), decorPret(tour() || params.num('monte', 0) ? 'tour' : params.get('duel') ? MONDES[M.gardiens.indexOf(params.get('duel'))].fond : params.num('siege', 0) ? MONDES[M.siege(params.num('siege', 1)).monde].fond : MONDES[3].fond)]); // les vignettes sont mises en cache : il faut les images avant
if (params.test && params.get('montre') === 'guilde') await hall.precharge();
if (params.test && params.get('palais')) await salle_.precharge(true); // tout le palais, pour les captures
const loop = startGame({
  update,
  render,
  state: () => ({
    mode: game.mode, look: LOOK.key, phase: R.phase, portail: S.portail, vague: R.vague, niv: S.niv, or: Math.round(S.or), vie: Math.round(R.vie),
    puissance: M.puissance(), arme: S.arme, armes: Object.keys(S.armes).length, tenue: S.tenue, tenues: S.tenues.length, equipe: S.equipe, ombres: Object.keys(S.ombres).length,
    oublis: [...oublis], recit: game.recit?.p ?? null, aide: game.aide ?? null, tiroir: !!game.tiroir, journal: S.journal.length, titre: journal.titre(), tri: S.reglages.tri, parole: game.parole?.s ?? null, neufs: S.neufs, libres: place.libres, mieux: [mieux.arme, mieux.equipe, mieux.tenue], chiffres: chiffres.liste.filter((t) => t.v > 0).map((t) => t.s), degats: S.reglages.degats || 0, benie: S.benie, missions: S.missions.map((q) => (q ? q.ids : null)), rugit: cartes.rugit(), source: game.source, triArme: S.reglages.triArme || 0, nomTech: anim.nomTech, cligne: cartes.cligne(), rideau: anim.rideau, onglet: game.onglet, spectacle: spectacle(), favoris: S.favoris, fenetres: fenetres.map((f) => f.texte), eco: endormi(), prets: nbPrets(), boutons: Object.fromEntries(boutons.map((q) => [q.id, [q.x + q.w / 2, q.y + q.h / 2]])), essence: S.essence, ames: S.ames.length, charge: +R.charge.toFixed(2), niveaux: Object.fromEntries(Object.entries(S.ombres).map(([k, o]) => [k, o.niv])), places: M.places(), onglet: game.onglet, curseur: game.curseur, stats: game.stats, ecran: game.ecran, piege: R.piege && { k: R.piege.k, tapes: R.piege.tapes }, rencontre: R.rencontre?.type ?? null, rouge: R.rouge, palais: { ...S.palais, etape: M.palais.etape(), poses: M.palais.poses(), cam: Math.round(salle_.B.cam), decore: salle_.B.decore, choisi: salle_.B.choisi, cadeaux: salle_.cadeaux() }, meteo: M.meteo()?.k ?? null, duels: S.duels, duel: R.duel && { id: R.duel.id, rang: R.duel.rang, phase: R.duel.phase, vie: +R.duel.vie.toFixed(2), coeurs: R.duel.coeurs, voie: R.duel.voie, k: R.duel.coup.k, t: +R.duel.coup.t.toFixed(3) }, duelRes: game.duelRes ?? null, siege: R.siege && { n: R.siege.n, phase: R.siege.phase, vague: R.siege.vague, vie: +(R.siege.vie / R.siege.max).toFixed(2), charge: +R.siege.charge.toFixed(2), piege: R.siege.piege?.k ?? null }, sieges: S.sieges, siegeRes: game.siegeRes ?? null, tour: S.tour, etage: tour()?.etage ?? null, malediction: M.malediction()?.k ?? null, corrompues: Object.keys(S.ombres).filter((i) => S.ombres[i].corrompue), missions: S.missions, equipes: S.equipes, special: R.ennemi?.special ?? null, eveil: game.eveil, reveil: !!game.reveil, eveils: S.eveils, explore: S.explore, vitesse: M.vitesse(), reglages: S.reglages, guilde: { ...S.guilde, niveau: M.guilde.niveau(), sel: hall.B.sel }, quetes: S.quetes, donjons: S.donjon, donjon: R.donjon && { diff: R.donjon.diff, salle: R.donjon.salle, phase: R.donjon.phase, cartes: R.donjon.cartes, portes: R.donjon.portes, pouvoirs: R.donjon.pouvoirs, gagne: R.donjon.res?.gagne ?? null, vie: +(R.vie / M.vieMax()).toFixed(3) }, veille: veille.actif(),  eclats: S.eclats, talents: S.talents, crit: +M.crit().toFixed(3), dps: Math.round(compteur.total), force: S.force,
    ennemi: R.ennemi && { id: R.ennemi.id, vie: Math.round(R.ennemi.vie), boss: !!R.ennemi.boss }, vieE: R.ennemi?.boss && R.phase === 'combat' ? anim.vieE : null, choix: R.choix && { id: R.choix.id, essais: R.choix.essais },
  }),
  onPause(p) {
    if (game.mode !== 'play') return;
    loop.pause(p);
    sauver();
    if (p) ui.show({ title: tr('Pause'), button: tr('Reprendre'), onClick: () => { loop.pause(false); ui.hide(); } });
    else ui.hide();
  },
});

function commencer() {
  if (game.mode === 'play') return;
  game.mode = 'play';
  document.body.classList.add('joue'); // en jeu, la sortie est dans les réglages : la maison se touchait par erreur
  if (!params.test && !S.tues && S.portail === 1 && !S.eveils && !R.siege) game.recit = { t: 0, p: 0, fin: DUREE_OUVERTURE };
  veille.maj();
  anim.or = S.or;
  ui.hide();
  sfx.select();
  retour();
  if (!game.recit) salue();
}
function salue() {
  if (!R.siege && !R.duel && !R.donjon) annonce(`Portail ${S.portail}`, M.monde().nom.toUpperCase(), PAL.primary, 1.8);
  try { const message = sessionStorage.getItem('roi:importe'); if (message) { sessionStorage.removeItem('roi:importe'); annonce(message, `PORTAIL ${S.portail}`, PAL.secondary, 2.4); } } catch { /* rien à dire */ }
}

// Raccourcis de test : ?test&portail=12&onglet=1&montre=tenue|choix|yeux|absence
if (params.test) {
  const p = params.num('portail', 1);
  if (p > 1) {
    S.portail = S.record = p;
    const r = Math.min(7, Math.floor((p - 1) / 4));
    for (const a of ARMES) if (a.rang <= r) S.armes[a.id] = { niv: 3 + r, et: 1 + (a.rang < r ? 1 : 0) };
    S.tenues = TENUES.map((x, i) => i).filter((i) => i <= r);
    S.tenue = params.num('tenue', r);
    S.arme = game.arme = params.get('arme') ?? ARMES.filter((a) => a.rang <= r).pop().id;
    const nb = Math.min(18, Math.floor(p * 0.6));
    ESPECES.slice(0, nb).forEach((e, i) => { S.ombres[e.id] = { niv: [3, 12, 27][i % 3], xp: 3 }; });
    S.niv = params.num('niv', p);
    S.equipe = ESPECES.slice(0, nb).reverse().sort((a, x) => (x.boss ?? 0) - (a.boss ?? 0)).slice(0, M.places()).map((e) => e.id);
    S.force = S.vita = Math.floor(p * 3.6);
    S.agi = p;
    S.crit = p;
    S.essence = p;
    S.or = M.cout('force') * 3;
    R.vie = M.vieMax();
  }
  game.onglet = params.num('onglet', 0);
  R.charge = params.num('charge', 0);
  const m = params.get('montre');
  if (m === 'tenue') game.tenue = { i: S.tenue, t: 0 };
  if (m === 'choix') { R.phase = 'choix'; R.choix = { id: params.get('id') ?? M.monde().boss, essais: 3, t: 20 }; }
  // ?equipe=croc:27,loup:12 : équipe et niveaux imposés
  if (params.get('equipe')) { S.equipe = params.get('equipe').split(',').map((q) => { const [id, n] = q.split(':'); S.ombres[id] = { niv: +n || 1, xp: 3 }; return id; }); }
  if (m === 'yeux') { R.charge = 1; anim.cine = TUNING.cine; }
  if (params.get('eclats')) { S.eclats = params.num('eclats', 0); S.eveils = 1; S.meilleur = Math.max(S.meilleur, S.portail); }
  if (params.get('explore')) { S.explore = params.num('explore', 0); S.eveils = Math.max(1, S.eveils); }
  if (params.get('achats')) for (const k of params.get('achats').split(',')) A.regleAchat(k); // ?achats=force,arme&garde=0.25
  if (params.get('garde')) A.regleGarde(+params.get('garde'));
  if (params.get('coffres')) S.quetes.ouverts = params.num('coffres', 0);
  if (['menu', 'carte', 'fiche', 'album', 'fresque', 'journal', 'chasseur', 'heros', 'confort', 'reglages', 'ames', 'achats', 'quetes', 'coffre'].includes(m)) { S.meilleur = Math.max(S.meilleur, S.portail); ouvreEcran(m === 'coffre' ? 'quetes' : m); }
  if (params.get('fini')) for (let i = 0; i < params.num('fini', 0); i++) S.quetes.liste[i].fait = S.quetes.liste[i].but;
  if (params.num('fini', 0) > 2 || m === 'coffre') S.quetes.prets = 1;
  if (m === 'coffre') A.ouvreCoffre(); // ?montre=coffre&coffres=6 : le doré
  if (params.get('lot')) S.reglages.lot = +params.get('lot') || 'max';
  if (params.get('auto')) for (const q of params.get('auto').split(',')) { const [id, v] = q.split(':'); A.regleAme(id, v); } // ?auto=croc:ame,loup:absorbe
  if (params.get('talents')) for (const q of params.get('talents').split(',')) { const [id, n] = q.split(':'); S.talents[id] = +n; }
  if (m === 'eveil') { game.talent = params.get('talent') ?? 'lame'; game.voie = TALENTS[game.talent].voie; ouvreEveil('arbre'); }
  if (m === 'equipes' || m === 'expe') { S.equipes[0] = [...S.equipe]; S.equipes[1] = ['loup', 'croc', 'tisseuse'].filter((i) => S.ombres[i]); if (params.get('mission')) { S.missions[0] = { ids: ['gobelin', 'loup'].filter((i) => S.ombres[i]), h: 4, fin: Date.now() + 5e6 }; S.missions[1] = { ids: ['tisseuse'], h: 1, fin: Date.now() - 1 }; } ouvreEcran(m); }
  if (params.get('tour')) { S.tour = params.num('tour', 0); S.meilleur = Math.max(S.meilleur, 30); }
  if (params.get('corrompues')) for (const i of params.get('corrompues').split(',')) (S.ombres[i] ??= { niv: 12, xp: 0 }).corrompue = true;
  if (params.get('corrompu') && R.choix) R.choix.corrompu = true;
  if (m === 'tour') ouvreEcran('tour');
  if (params.get('monte')) { R.phase = 'marche'; A.monte(); R.ennemi.max *= 1e6; R.ennemi.vie = R.ennemi.max; }
  if (params.get('siege')) { // ?siege=2&portail=22 : ce siège, tout de suite (ou montre=siege : son écran). &vague=3 : droit au chef
    S.sieges = params.num('siege', 1) - 1;
    S.meilleur = Math.max(S.meilleur, S.sieges * 10 + 11);
    if (m === 'siege') ouvreEcran('siege');
    else { A.siege(); if (params.get('vague')) R.siege.vague = params.num('vague', 0) - 1; if (params.get('charge')) R.siege.charge = 1; }
  }
  if (m === 'guilde') { // &membres=forge:3,soin:0 &porte=astre ou marchande,maitre &pret=forge
    S.meilleur = Math.max(S.meilleur, 10, S.portail);
    for (const q of (params.get('membres') ?? '').split(',').filter(Boolean)) { const [id, r] = q.split(':'); S.guilde.membres[id] = { r: +r || 0, t: 120 }; }
    S.guilde.porte = params.get('porte')?.split(',') ?? null;
    if (params.get('pret')) S.guilde.membres[params.get('pret')].t = 99999;
    ouvreEcran('guilde');
  }
  if (m === 'donjon') { S.meilleur = Math.max(S.meilleur, 12, S.portail); S.donjon.max = params.num('difficulte', 1) - 1; ouvreEcran('donjon'); }
  if (params.get('donjon')) { // ?donjon=3&difficulte=2&pouvoirs=lame:2,soif : à la salle 3. &phase=pouvoirs|portes|autel|gagne|perdu
    S.meilleur = Math.max(S.meilleur, 12);
    S.donjon.max = params.num('difficulte', 1) - 1;
    A.donjon(params.num('difficulte', 1));
    const d = R.donjon;
    const ph = params.get('phase');
    for (const q of (params.get('pouvoirs') ?? '').split(',').filter(Boolean)) { const [id, n] = q.split(':'); for (let i = 0; i < (+n || 1); i++) { d.phase = 'pouvoirs'; d.cartes = [id]; A.donjonPouvoir(0); } }
    d.salle = params.num('donjon', 1) - 1;
    d.phase = 'portes';
    d.portes = [ph === 'autel' ? 'autel' : d.salle === 9 ? 'chef' : d.salle === 4 ? 'garde' : 'combat'];
    A.donjonPorte(0);
    if (ph === 'perdu') A.donjonQuitte();
    if (ph === 'sceau') { R.ennemi.max *= 1e4; R.ennemi.vie = R.ennemi.max * 0.69; }
    if (['pouvoirs', 'portes', 'gagne'].includes(ph)) { R.ennemi.vie = 0; A.tape(); }
    if (ph === 'portes') A.donjonPouvoir(0);
  }
  if (params.get('duel')) { // ?duel=neant&rang=2 : ce duel, tout de suite (ou montre=duel : la liste)
    S.meilleur = Math.max(S.meilleur, 31);
    const id = params.get('duel');
    const rg = params.num('rang', 1);
    if (rg > 1) S.duels[id] = rg - 1;
    if (m === 'duel') ouvreEcran('duel'); else { A.duel(id, rg); couvre(); }
  }
  if (params.get('palais')) { // ?palais=7&style=1 : sept meubles déjà posés (style 3 : mélangés). &cam=600 &decore=1
    S.meilleur = Math.max(S.meilleur, 31);
    const st = params.num('style', 3);
    ['tapis', 'coussin', 'trone', 'cheminee', 'tentures', 'statues', 'lustre', 'vitrail', 'table', 'bibliotheque', 'armes', 'fontaine'].slice(0, params.num('palais', 0)).forEach((id, i) => { const x = st > 2 ? i % 3 : st; S.palais.meubles[id] = x; S.palais.eus[id] = [x]; });
    if (params.get('trophees')) { S.sieges = 6; S.tour = 40; M.gardiens.forEach((id, i) => { S.duels[id] = 1 + (i % 3); }); }
    ouvreEcran('palais');
    salle_.B.cam = params.num('cam', 450);
    if (params.get('decore')) salle_.B.decore = true;
  }
  if (params.get('meteo')) S.meteo = { k: params.get('meteo'), p: S.portail }; // ?meteo=orage|eclipse|cendres|aurore|brouillard
  if (params.get('evt')) { S.sansSurprise = 9; R.evt = { type: params.get('evt'), vague: 0 }; }
  if (params.get('rouge')) R.rouge = true;
  if (params.get('piege')) { R.evt = null; R.vague = M.vagues(); R.t = 0.1; game.piegeTest = true; } // gardien déjà sous son premier seuil
  if (m === 'confirme') ouvreEveil('confirme');
  if (m === 'reveil') { S.meilleur = S.portail; A.eveille(); }
  if (m === 'stats') ouvreStats(true);
  if (m === 'boss' || m === 'tombe') R.vague = M.vagues();
  if (m === 'tombe') { S.force = S.vita = 0; R.vie = M.vieMax(); }
  rang0 = null;
  if (params.get('main')) S.reglages.main = params.num('main', 0); // ?main=1 gauche, 2 droite
  if (params.get('symboles')) S.reglages.symboles = true;
  if (params.get('degats')) S.reglages.degats = params.num('degats', 0); // ?degats=1 gros, 2 aucun
  if (m === 'ouverture') game.recit = { t: 0, p: 0, fin: DUREE_OUVERTURE };
  if (m === 'evolution') game.recit = { t: 0, p: -1, fin: DUREE_EVOLUTION, id: params.get('id') ?? 'croc', forme: params.num('forme', 1), corrompue: false };
  if (m === 'systeme') { systeme('Niveau 17', 'PUISSANCE +2 %', PAL.accent, 1.7); systeme('Une place de plus !', 'TU PEUX SORTIR 5 OMBRES', '#8dffb0', 2.6); systeme('L’Éveil', 'NOUVEAU POUVOIR DÉBLOQUÉ', PAL.secondary, 2.8); }
  if (m === 'spectacle') lanceSpectacle();
  if (params.get('benie')) S.benie = params.num('benie', 0) * 60; // ?benie=42 minutes
  if (m === 'neuf') { S.neufs = ['o:croc', 'o:blanc', `a:${ARMES[5].id}`, `a:${ARMES[9].id}`, 't:2']; S.or = 200; }
  if (m === 'voyage') { S.voyage = 0; await recits.prepare(S.portail); }
  if (m === 'journal') for (const [k, d] of [['portail', 11], ['arme', { id: ARMES[4].id }], ['leve', { id: 'blanc' }], ['niveau', 40], ['repli', null], ['repli', null], ['evolue', { id: 'croc', forme: 2 }], ['absorbe', { a: { id: 'gobelin' } }], ['absorbe', { a: { id: 'gobelin' } }], ['nourrit', { id: 'loup' }], ['tourGagne', { n: 12 }], ['duelFini', { gagne: true, id: 'croc' }], ['rentre', { or: 0, benir: 1800, ames: [], niveaux: [] }], ['quetePrise'], ['eveil', 2], ['tenue', 3]]) journal.note(k, d);
  if (m === 'absence') { game.absent = { s: 7260, n: 1240, or: 54200, t: 0, montees: S.equipe.map((id, i) => ({ id, de: S.ombres[id].niv - 1 - i, a: S.ombres[id].niv })) }; listeBoutons(); }
}

if (params.test && params.get('langue')) S.reglages.langue = params.get('langue');
anglais(S.reglages.langue === 'en');
document.title = tr(meta.title);
ui.show({
  title: tr(meta.title),
  text: tr('Ton héros se bat tout seul.\nRends-le plus fort, trouve ses armes\net lève ton armée d’ombres.'),
  button: tr(S.tues ? 'Reprendre' : 'Commencer'),
  onClick: commencer,
});
if (params.test && params.get('screen') !== 'title') commencer();
// L'écran de chargement (index.html) s'efface quand tout est prêt.
const chargement = document.getElementById('charge');
if (chargement) { chargement.classList.add('fini'); setTimeout(() => chargement.remove(), 450); }
