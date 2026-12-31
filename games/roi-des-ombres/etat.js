// Le socle : réglages de mise en scène (TUNING), couleurs, partie en cours, état de l’écran. Tout le monde s’en sert ; il n’appelle vers le haut que emet et le journal.
import { pickLook, applyPalette, createCanvas2D, createUI, input, store, juice, params, rng } from '@kit/index.js';
import { melange, SOL } from './decor.js';
import { traduis } from './anglais.js';
import { LIEUX } from './donnees.js';
import { creerPartie, ARME } from './logique.js';
import { PIED } from './combat.js';
import { echelleVraie, taille, HEROS, largeur, milieu } from './boss.js';
import { creeChiffres } from './chiffres.js';
import { emet } from './reglages.js';
import { evolutions } from './action.js';
import { journal } from './lieux.js';

// ---------- Réglages de mise en scène (l'équilibre est dans logique.js) ----------
export const TUNING = {
  maintien: [0.16, 0.035, 0.9], // achat au doigt maintenu : premier délai, délai le plus court, accélération
  degage: { voile: 0.4 }, // un voile sombre détache le héros des ombres derrière lui
  bordEnnemi: 16, ecartEnnemi: 64, // place gardée au bord de l'écran, vide minimal entre le héros et la gueule
  objectif: 6, // secondes d'affichage du prochain objectif, à chaque portail
  herosX: 278, herosEchelle: 1.2, ennemiX: 520,
  // Mises en scène. Règle : ne pas allonger les étages.
  entree: 1.5, entreeCourte: 0.5, dejaVue: 1.7, // l'arrivée d'un gardien, en secondes : les règles attendent. Courte s'il est déjà connu. dejaVue : vitesse d'une scène déjà vue
  grave: 0.95, tresor: 1.5, // le sceau d'or se trace, sans allonger la scène
  leveToi: 2.4, // une seule fois par nouvelle ombre, et un toucher la passe
  verrou: 1.2, verrouMot: 4, // secondes à tenir le cadenas, et durée de la consigne
  plante: 6, // secondes sans toucher (accueil, écran du héros) avant qu'il plante son arme
  eco: 60, ecoImages: 20, // économie de batterie : après tant de secondes sans toucher, tant d'images par seconde
  portail: 1.4, // changement de monde : pendant la marche, rien n'attend
  // Grosses attaques d'un ennemi : durées avant et après les dégâts (moins de 1,5 s en tout : l'écart entre deux coups d'un boss), recul pour leur laisser la place
  attaques: {
    souffle: { elan: 0.62, retour: 0.85, place: 92 },
    feu: { elan: 0.6, retour: 0.8, place: 70 },
    fil: { elan: 0.55, retour: 0.85, place: 60 },
    seisme: { elan: 0.5, retour: 0.85, place: 60 },
    spectre: { elan: 0.55, retour: 0.8, place: 0 },
    vent: { elan: 0.55, retour: 0.8, place: 0 }, ronces: { elan: 0.6, retour: 0.85, place: 0 }, serpent: { elan: 0.6, retour: 0.85, place: 0 }, sabres: { elan: 0.6, retour: 0.85, place: 0 }, faux: { elan: 0.6, retour: 0.85, place: 0 }, lumiere: { elan: 0.6, retour: 0.85, place: 0 }, // les dieux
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
export const LOOK = pickLook(LOOKS);
export const PAL = applyPalette(LOOK.palette);
export const CARTE = melange(PAL.bg, PAL.muted, 0.6);
export const DOUX = melange(PAL.fg, PAL.bg, 0.35);

export const W = 540;
export const H = 960;
export const view = createCanvas2D({ width: W, height: H });
export const { ctx } = view;
traduis(ctx);
export const ui = createUI();
input.bindPointer(view.canvas, view.toLocal);

// ---------- Partie ----------
export const anim = {
  repos: 0, plante: 0, ailes: 0, // arme plantée quand personne ne touche l'écran ; ailes du roi quand la Technique est prête
  t: 0, defile: 0, coup: -1, coupDur: 1, combo: 0, ombres: [-1, -1, -1, -1, -1, -1], joue: [0, 0, 0, 0, 0, 0], ennemi: -1, touche: 0, entree: 0, intro: 0, introD: 1, scene: null, passe: null, apres: 0, vu: 0, recul: 0,
  uo: [null, null, null, null, null, null], ue: null, vole: false, // avancée des attaques, voir combat.js
  objectif: 0, objectifDe: -1, or: 0, vieE: 1, orPop: { s: 1 }, techPop: { s: 1 }, blesse: 0, mort: null, leve: null, tresor: null, cine: 0, repli: 0, rideau: 0, nomTech: 0, rang: 0, rangDe: 0, eclair: 0, nEclair: 0, appui: '', tAppui: -9,
};
export const game = { mode: 'title', page: 0, feuille: 0, garde: false, source: null, autre: null, albumAvant: false, butins: [], parole: null, spectacle: 0, pose: 0, recit: null, aide: null, tiroir: false, album: false, onglet: 0, arme: 'rouille', ombre: null, curseur: null, clavier: false, tenue: null, bandeau: null, annonce: null, sauve: 0, absent: null, stats: false, eveil: null, talent: 'lame', voie: 0, reveil: null, ecran: null, plan: LIEUX.map(() => ({ h: 1, ids: [null, null, null] })), butin: null, compteur: store.get('compteurTout') ?? false };
export const arret = (t) => { if (M.vitesse() === 1) juice.hitstop(t); }; // en vitesse rapide, pas de pause à l'impact
export const tranches = []; // coups de lame visibles
// ?or=infini (serveur de dev seulement) : or sans limite, dans une copie de la partie. La vraie n'est jamais modifiée.
export const OR_INFINI = import.meta.env.DEV && params.get('or') === 'infini';
export const CLE = OR_INFINI ? 'partie-test' : 'partie';
export const partie = creerPartie({ rng, emet, sauve: params.test ? null : store.get(CLE) ?? store.get('partie'), accelere: OR_INFINI ? 360 : 1 }); // en or infini, 1 h d'expédition = 10 s
export const { S, R, M, A } = partie;
game.arme = S.arme;
if (params.test) S.voyage = params.num('portail', 1);

// « Moins d'effets » : ni flash ni secousse, pour tout le jeu.
for (const k of ['shake', 'flash']) { const f = juice[k]; juice[k] = (...a) => { if (!S.reglages.calme) f(...a); }; }
export const sauver = () => { if (!game.importe && !params.test && game.mode === 'play') { S.heure = Date.now(); store.set(CLE, S); } }; // game.importe : une partie importée attend le rechargement, ne plus écrire par-dessus
addEventListener('visibilitychange', () => {
  if (document.hidden) sauver();
  else if (game.mode === 'play' && S.heure) retour();
});
addEventListener('pagehide', sauver);

export function retour() {
  const s = (Date.now() - S.heure) / 1000;
  if (S.heure && s > 60 && !params.test) { game.absent = { ...partie.absence(s), t: 0 }; journal?.note('absence', game.absent); evolutions.length = 0; }
  S.heure = Date.now();
}

let exVu = TUNING.ennemiX;
/** Où se tient l'ennemi. Un grand avance, pour que son dos tienne dans l'écran ; la place reste après sa mort. */
export const ex = () => {
  const e = R.ennemi;
  if (e) {
    const k = (echelleVraie(e.id) ?? 1.3) * (e.elite ? 1.2 : 1) * (e.mythe ? GARDIEN_DIVIN : 1);
    const bord = W / 2 + (W / 2 - TUNING.bordEnnemi) / cam();
    const demi = largeur(e.id) / 2;
    const pres = TUNING.herosX + TUNING.ecartEnnemi + (demi - milieu(e.id)) * k; // jamais sur le héros : pour un géant, c'est son dos qui sort
    exVu = Math.min(TUNING.ennemiX, Math.max(pres, bord - (demi + milieu(e.id)) * k));
  }
  return exVu;
};
// Le combat se passe dans un monde plus large que l'écran : la caméra le réduit autour du sol.
export const cam = () => TUNING.camera[S.equipe.length] ?? 0.64;
export const enX = (x) => W / 2 + (x - W / 2) * cam();
export const enY = (y) => PIED + (y - PIED) * cam();
export const GARDIEN_DIVIN = 0.76; // un dieu gardien tient tout entier sous la barre de vie
export const hautE = () => (R.ennemi && echelleVraie(R.ennemi.id) ? taille(R.ennemi.id) * HEROS * (R.ennemi.elite ? 1.2 : 1) * (R.ennemi.mythe ? GARDIEN_DIVIN : 1) : 180);
export const ey = () => SOL - Math.max(48, Math.min(165, hautE() * 0.48));
export const chiffres = creeChiffres(ctx, (b) => { b.k = 1 / cam(); b.g = W / 2 - (W / 2 - 8) * b.k; b.d = W / 2 + (W / 2 - 8) * b.k; b.h = PIED + (190 - PIED) * b.k; b.b = PIED + (496 - PIED) * b.k; });
export const texte = chiffres.ajoute;
/** Chiffre d'un coup, selon le réglage : 0 tous, 1 seulement les gros (critiques, technique), 2 aucun. */
export const chiffreCoup = (fort, x, y, s, o) => { if (S.reglages.degats ? S.reglages.degats === 1 && fort : true) texte(x, y, s, o); };
export const solX = (x) => x + anim.defile / cam(); // du combat vers le sol, qui défile
export const coulArme = () => ARME[S.arme].lueur ?? '#ffffff';
