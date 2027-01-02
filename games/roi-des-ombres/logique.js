// Règles du jeu, sans écran : jouable aussi depuis node pour régler l'équilibre (outils/equilibre.mjs).
import { creerChasse } from './chasse.js';
import { ARMES, TENUES, ESPECES, MYTHES, ESP, MONDES, TALENTS, DUOS, PIEGES, LIEUX, MALEDICTIONS, METEOS, REGLES_TOUR, RELIQUES, GRACES, relique, VOEUX, PALIER_SF, multSF, ancienCher } from './donnees.js';
import { creerSiege } from './siege.js';
import { creerDuel } from './duel.js';
import { creerPalais } from './palais.js';
import { creerDonjon } from './donjon.js';
import { creerQuetes, quetesNeuves } from './quetes.js';
import { creerGuilde, guildeNeuve, GUILDE } from './guilde.js';
import { creerPlan } from './plan.js';

export const TUNING = {
  vagues: 8, // monstres avant le boss d'un portail
  monstreVie: 34, monstreVieX: 1.68,
  monstreAtt: 5, monstreAttX: 1.45,
  monstreOr: 5, monstreOrX: 1.42,
  eliteVie: 5, eliteAtt: 1.4, bossVie: 11, bossAtt: 1.8, primeBoss: 8,
  attaqueBase: 9, forceX: 1.085, vieBase: 90, vitaX: 1.095,
  cadenceMax: 20, // coups par seconde du héros au plus : le reste de vitesse devient des dégâts
  cadence: 1.15, agiPas: 0.025, critBase: 0.05, critPas: 0.006, critDegats: 2.4,
  // Bonus des tenues : stat, au départ, avec les huit. Le Roi donne presque tout, mais chaque autre le bat dans son domaine.
  tenues: [['rien', 0, 0], ['or', 0.1, 0.8], ['crit', 0.05, 0.2], ['vie', 0.2, 0.8], ['attaque', 0.2, 0.65], ['critD', 0.4, 0.7], ['ombre', 0.6, 0.75], ['tout', 0.5, 0.5]], toutes: ['attaque', 'vie', 'or', 'ombre'],
  faveur: { lame: 0.3, ombres: 0.3, or: 0.3 }, // un bonus au choix à chaque Éveil
  faveurs: 5, // deux Faveurs à la fois dès cet Éveil
  reserve: { eveils: 2, part: 0.6, apres: 1 }, // l'arme de réserve : part de la Technique, secondes après la tienne
  constellation: { eveils: 4, pas: 0.05 }, // six gardiens de monde : attaque, vie et or, pour toujours
  voeu: { eveils: 3, portail: 5, trio: [0.15, 3], fragile: [0.15, 0.5], pauvre: [0.2, 2 / 3] }, // dès le 3e Éveil, choix ouvert jusqu'à ce portail ; éclats en plus, puis la contrainte
  cout: { force: [8, 1.135], vita: [8, 1.135], agi: [25, 1.27], crit: [30, 1.25] },
  maxi: { force: 9999, vita: 9999, agi: 50, crit: 50 },
  armeX: 1.6, armeNiv: 0.07, armeEtoile: 0.3, coutArme: [30, 2.1, 1.17],
  butin: 0.03, // chance d'arme sur un monstre ordinaire
  essence: { elite: 1, boss: 4 }, essencePas: 0.04,
  extraction: { elite: 0.6, boss: 0.4 }, essais: 3,
  // Ombres : XP gagnée seulement quand elles sont sorties. xp = base × (1 + pas × portail), plus pour les chefs.
  ombreNiv: 0.06, ombreDon: 0.03, // par niveau : dégâts, bonus
  ombreXp: { base: 1, pas: 0.25, elite: 4, boss: 10, repas: 14, plein: 75 }, ombreXpMax: [14, 1.23, 25, 1.05], // premier niveau, croissance, puis croissance douce après ce niveau
  palier: { premier: 50, pas: 25, niveaux: 5, force: 1.5, don: 1.1, cent: { force: 10, don: 5 } }, // grands paliers des ombres, sans fin : niveaux offerts, dégâts, bonus ; cent : à la place, aux niveaux 100, 200, 300…
  evolutions: [10, 25], evolForce: 1.3, evolDon: 1.2, // niveaux d'évolution, multiplicateurs à chaque forme
  places: [1, 5, 10, 15, 20, 30], // niveau du héros qui ouvre chaque place d'ombre
  chargeCoup: 0.045, technique: 9, // multiplicateur de la technique
  tape: 0.3, tapeAttente: 0.12,
  mesure: { pas: 0.5, cases: 11 }, // compteur : 5 s de combat, par tranches d'une demi-seconde
  attenteChoix: 20, autoAme: 0.9, lotMax: 1000, achat: { pas: 0.5, max: 200, gardes: [0, 0.25, 0.5] }, reserveAmes: 12, retourBoss: 12,
  // Éveil : tout recommencer contre des éclats = ((portail - base) / pas) ^ puissance
  moment: { portails: 5, chutes: 1, bloque: 90, loin: 2 }, // conseil d'Éveil : portails gardés, défaites, secondes sans nouveau portail, portails après le record où l'on tombe d'habitude
  eveil: { portail: 20, base: 10, pas: 5, puissance: 1.6, plus: 8 }, // plus : éclats en plus, si l’Éveil est assez loin pour un sceau (sinon on les enchaînerait au portail 20)
  sceaux: { part: 0.75, pas: 5, fois: 2, faveur: 2, ciel: 4, voeu: 6 }, // un sceau par Éveil fait à cette part du record au moins ; tous les « pas » : attaque, vie et or ; puis le palier de chaque surprise
  eclatsRecord: 0.1, // à chaque nouveau portail record, cette part d'un Éveil, tout de suite. Sans les couronnes : sinon une seule vie s'emballe
  couronne: { portail: 300, pas: 150, eclats: 1, force: 1000, garde: 0.5 }, // Couronnement : record demandé, puis à chaque couronne ; pour toujours : éclats +100 % (ils s'ajoutent, sinon la partie s'emballe), attaque, vie et or multipliés ; part gardée des rangs sans limite et des éclats non placés (les autres talents restent)
  affinite: 1.4, // dégâts des ombres dont l'élément est craint dans ce monde
  piege: { meute: 0.35, glace: 0.25, duel: 1.5, explosion: 0.3, vol: 0.03 }, // dégâts reçus par le gardien, force du héros en duel, parts de vie perdues
  surprise: { portail: 4, chance: 0.35, max: 3, attente: 20, marge: 1.2, rouge: { vie: 1.8, att: 1.4, or: 2.5, xp: 2, essence: 3 }, coffre: 40, piege: 0.35, mimique: 25, rival: { vie: 11, att: 0.1 }, prix: { ame: 30, etoile: 25, essence: 20 } },
  meteo: { portail: 4, chance: 0.4, max: 3, el: 1.25, foudre: 4.5, eclair: [0.12, 0.04], ombre: 1.3, rage: 1.2, braise: [0.03, 0.01], xp: 2, vie: 1.35, or: 2 }, // [monstre, chef]
  mal: { lumiere: 4, rate: 0.35, second: 0.6, sang: 0.04, foudre: 7, sommeil: 3, ronces: 0.012 }, // cauchemars
  corrompu: { elite: 0.35, boss: 0.5, vie: 1.3, force: 1.5, don: 1.25 }, // âmes corrompues : chance, vie du monstre, bonus de l'ombre
  // Les dieux : vie de leur combat, qui dure au moins tant de secondes même quand on est bien plus fort, et leurs pouvoirs (part des dégâts reçus, vie des ennemis à leur arrivée, brûlure en plus de chaque coup, part de vie achevée, force des ombres et vie rendue par seconde, les six ensemble)
  mythe: { vie: 1.6, att: 1.15, duree: 30, rempart: 0.25, vague: 0.5, brule: 2, bruleT: 3, fauche: 0.25, lumiere: 3, soin: 0.03, pantheon: 20 },
  tour: { portail: 8, etages: 500, base: 9, pas: 0.6, doux: 100, pasDoux: 0.5, grand: 50, vieGrand: 1.5, vie: 7, vieBoss: 15, // au-delà de « doux », la pente est plus faible ; grand gardien tous les 50 étages
    temps: 45, tape: 5, critique: 0.15, soin: 0.015, or: 6 },
  // Expéditions : chaque lieu donne ce que le combat ne donne pas. or : part du temps de combat rapportée ; benir : [ce que gagnent les ombres, minutes pour 1 h, réserve en minutes] ;
  // rattrape : part de l'écart de niveau comblée en 1 h ; neuve : chance d'une âme jamais eue selon la durée ; aise : ombre à l'aise ; xp : au moins ça
  expe: { max: 3, or: 0.5, benir: [0.25, 30, 180], rattrape: 0.5, neuve: [0.4, 0.75, 1], aise: 1.5, xp: 120, legende: 0.15, puissance: 0.85, loin: 100, eclats: 0.06, etoiles: 0.6, dieux: 0.7 },
  vite: 3, // vitesse sur les portails déjà connus avant l'Éveil
  absence: { part: 0.7, max: 12 * 3600 },
  surpriseRetour: { apres: 1800, or: 0.3, essence: [4, 0.25], benie: 20 }, // une ombre a trouvé quelque chose pendant l'absence
  blessure: { part: 0.15, max: 4 }, // un gardien qui a arrêté une vie garde ses blessures à la suivante : vie et force en moins, par Éveil
};
const T = TUNING;
const CASES = T.mesure.cases;
const SRC = ESPECES.length + MYTHES.length + 1;
const RANG_ESP = Object.fromEntries([...ESPECES.map((e) => e.id), ...MYTHES].map((id, i) => [id, i + 1]));

const FORMES = ['Compagnon', '1re évolution', '2e évolution'];
const TITRES = ['Fidèle', 'Vaillant']; // niveaux 50 et 75
const GEANTS = ['Éternel', 'Ancestral', 'Divin', 'Absolu']; // niveaux 100, 200, 300, 400 ; entre deux : Éternel 2, 3, 4 ; après : Absolu 5, 6…
/** Grands paliers atteints à ce niveau, niveau du palier k, titre porté. */
export const paliers = (niv) => Math.max(0, Math.floor((niv - T.palier.premier) / T.palier.pas) + 1);
/** Paliers géants atteints : niveaux 100, 200, 300… */
export const cents = (niv) => Math.floor(niv / 100);
/** Tout ce que les grands paliers multiplient à ce niveau. k : 'force' (dégâts) ou 'don' (bonus). */
export const multPalier = (k, niv) => T.palier[k] ** (paliers(niv) - cents(niv)) * T.palier.cent[k] ** cents(niv);
export const nivPalier = (k) => T.palier.premier + (k - 1) * T.palier.pas;
export const titre = (niv) => { const k = paliers(niv); if (k > TITRES.length) { const g = Math.min(cents(niv), GEANTS.length); const n = k - paliers(g * 100) + 1; return n > 1 ? `${GEANTS[g - 1]} ${n}` : GEANTS[g - 1]; } return k ? TITRES[k - 1] : FORMES[T.evolutions.filter((x) => niv >= x).length]; };

// Réponses automatiques aux rencontres. Sans réponse choisie, le jeu demande.
export const REPONSES = { marchand: ['etoile', 'ame', 'essence', 'passe'], rouge: ['pret', 'entre', 'passe'], coffre: ['ouvre', 'passe'], rival: ['bat', 'passe'] };
export const ACHATS = ['force', 'vita', 'agi', 'crit', 'arme'];
export const neuf = () => ({
  v: 2, or: 0, xp: 0, niv: 1, force: 0, vita: 0, agi: 0, crit: 0, portail: 1, record: 1,
  armes: { rouille: { niv: 0, et: 1 } }, arme: 'rouille', tenues: [0], tenue: 0, bonus: null, choix: { tenue: false, bonus: false }, // tenue : celle qu'on voit, bonus : celle dont on garde le bonus
  ombres: {}, equipe: [], ames: [], essence: 0, tues: 0, heure: 0,
  eveils: 0, eclats: 0, talents: {}, meilleur: 1, // gardés à chaque Éveil
  equipes: [null, null, null, null], missions: LIEUX.map(() => null), relances: LIEUX.map(() => null), benie: 0, sansSurprise: 0, derniere: null, rivaux: 0, tour: 0, sieges: 0, duels: {}, palais: { meubles: {}, eus: {}, cadeaux: {} }, meteo: null, sansMeteo: 0,
  explore: 0, voyage: 0, journal: [], neufs: [], vus: [], amesVues: 0, chasse: null, jour: null, hier: null, vie: null, plan: null, bute: null, faveur: null, faveur2: null, voeu: null, renait: 0, ciel: { e: 0, n: 0 }, dit: 0, sceaux: 0, ditSceau: 0, couronnes: 0, regles: 2, scenes: null, favoris: [], titre: '', joue: 0, depuis: 0, reglages: { vite: true, reserve: 0, ecran: false, eco: true, calme: false, symboles: false, degats: 0, main: 0, langue: 'fr', tri: 0, lot: 1, ames: {}, achats: {}, garde: 0, rencontres: {} }, cote: 0, quetes: quetesNeuves(), donjon: { max: 0, jour: '', descentes: 0 }, guilde: guildeNeuve(), // plus loin portail atteint avant le dernier Éveil ; choix du joueur
});
export const ARME = Object.fromEntries(ARMES.map((a) => [a.id, a]));

const TALENTS_SF = Object.keys(TALENTS).filter((id) => TALENTS[id].max === Infinity);
export function creerPartie({ rng, emet: dehors = () => {}, sauve = null, horloge = Date.now, accelere = 1 }) {
  const S = { ...neuf(), ...(sauve ?? {}) };
  let guilde = null;
  const gu = (id) => guilde?.bonus(id) ?? 0; // bonus d'une recrue (0 si elle n'est pas là)
  let quetes = null; // elles écoutent tout ce que le jeu annonce
  const emet = (k, d) => {
    if (k === 'mort') guilde?.travaille(d.e.boss || d.e.elite ? GUILDE.travail.chef : GUILDE.travail.base);
    quetes?.note(k, d);
    dehors(k, d);
    if (k === 'portail') guilde?.visite();
  };
  // Anciennes parties : les étoiles deviennent des niveaux.
  for (const o of Object.values(S.ombres)) if (!o.niv) { o.niv = 1 + 3 * ((o.et ?? 1) - 1); o.xp = 0; delete o.et; }
  S.v = 2;
  if (sauve && sauve.voyage === undefined) S.voyage = Math.max(S.meilleur, S.portail); // ces mondes-là ont déjà été découverts
  if (sauve && sauve.joue === undefined) S.depuis = horloge(); // ancienne partie : le temps d'avant n'a pas été compté
  S.neufs = Array.isArray(S.neufs) ? S.neufs.filter((x) => typeof x === 'string') : [];
  for (const k of ['missions', 'relances']) S[k] = LIEUX.map((_, i) => (Array.isArray(S[k]) ? S[k][i] : null) ?? null); // une partie d'avant n'avait que trois lieux
  S.benie = +S.benie || 0;
  S.vus = Array.isArray(S.vus) ? S.vus : [];
  S.amesVues = +S.amesVues || 0;
  if (S.chasse) { S.portail = Math.max(S.portail, +S.chasse.de || 1); S.chasse = null; } // fermée en pleine chasse : on revient
  // renait : 2 au début d'une vie (Faveur et Vœu à choisir), 1 pour une ancienne partie déjà éveillée (Faveur seulement), 0 une fois choisi.
  if (sauve && sauve.renait === undefined) S.renait = S.eveils ? 1 : 0;
  if (![0, 1, 2].includes(S.renait) || !S.eveils) S.renait = 0;
  if (!Object.hasOwn(T.faveur, S.faveur) || !S.eveils) S.faveur = null;
  if (!Object.hasOwn(T.faveur, S.faveur2) || S.eveils < T.faveurs || S.faveur2 === S.faveur || !S.faveur) S.faveur2 = null;
  S.ciel = { e: Number.isInteger(S.ciel?.e) ? S.ciel.e & 63 : 0, n: Number.isInteger(S.ciel?.n) && S.ciel.n > 0 ? S.ciel.n : 0 }; // étoiles allumées (un bit par monde), constellations finies
  S.dit = Number.isInteger(S.dit) ? S.dit : 0;
  const entier = (x, sinon) => (Number.isInteger(x) && x >= 0 ? x : sinon);
  S.sceaux = entier(sauve ? sauve.sceaux : 0, entier(S.eveils, 0)); // ancienne partie : un sceau par Éveil déjà fait
  S.ditSceau = entier(S.ditSceau, 0);
  S.couronnes = entier(S.couronnes, 0);
  // Avant la v2.0, les talents sans limite coûtaient le double : la différence est rendue, une seule fois.
  const ancienne = !!sauve && sauve.regles === undefined;
  if (ancienne) for (const id in S.talents) if (TALENTS[id]?.max === Infinity) for (let i = 0; i < S.talents[id]; i++) S.eclats += ancienCher(i) - TALENTS[id].cout(i);
  S.regles = 2;
  // Scènes déjà vues. Ancienne partie : on les déduit des ombres.
  if (Array.isArray(S.scenes)) S.scenes = S.scenes.filter((x) => typeof x === 'string');
  else { const l = Object.values(S.ombres); S.scenes = [l.length && 'leve', l.some((o) => o.corrompue) && 'corrompu', ...T.evolutions.map((n, i) => l.some((o) => o.niv >= n) && `evo:${i + 1}`)].filter(Boolean); }
  if (!VOEUX.some((v) => v.k === S.voeu) || S.eveils < T.voeu.eveils) S.voeu = null;
  S.bute = S.bute && Number.isInteger(S.bute.p) && S.bute.n > 0 ? { p: S.bute.p, n: Math.floor(S.bute.n), dit: !!S.bute.dit } : null;
  S.favoris = Array.isArray(S.favoris) ? S.favoris.filter((id) => ESP[id]) : [];
  S.journal = Array.isArray(S.journal) ? S.journal.filter((l) => l && typeof l.s === 'string' && typeof l.k === 'string') : [];
  S.meilleur = Math.max(S.meilleur, S.record);
  S.talents = { ...S.talents };
  S.duels = { ...S.duels };
  S.palais = { ...S.palais, meubles: { ...S.palais.meubles }, eus: Object.fromEntries(Object.entries(S.palais.eus).map(([k, v]) => [k, [...v]])), cadeaux: { ...S.palais.cadeaux } };
  S.reglages = { ...neuf().reglages, ...S.reglages };
  if (![1, 10, 'max'].includes(S.reglages.lot)) S.reglages.lot = 1;
  S.reglages.ames = Object.fromEntries(Object.entries(S.reglages.ames ?? {}).filter(([id, v]) => ESP[id] && (v === 'ame' || v === 'absorbe')));
  S.reglages.achats = Object.fromEntries(ACHATS.filter((k) => S.reglages.achats?.[k] === true).map((k) => [k, true]));
  S.reglages.rencontres = Object.fromEntries(Object.entries(REPONSES).filter(([k, l]) => l.includes(S.reglages.rencontres?.[k])).map(([k]) => [k, S.reglages.rencontres[k]]));
  if (!T.achat.gardes.includes(S.reglages.garde)) S.reglages.garde = 0;
  if (!(S.cote >= 0)) S.cote = 0;
  if (!(S.reglages.reserve >= 0 && S.reglages.reserve < Infinity)) S.reglages.reserve = 0;
  // Ancienne partie déjà éveillée : son record vient d'une vie passée s'il dépasse celui de cette vie.
  if (sauve && sauve.explore === undefined && S.eveils && S.meilleur > S.record) S.explore = S.meilleur;
  const R = {
    phase: 'marche', t: 0.8, vague: 0, ennemi: null, vie: 0, attH: 0, impact: -1, attE: 0, combo: 0,
    charge: 0, suite: 0, tapeT: 0, bossOk: true, retour: 0, choix: null, coupsOmbres: [0.4, 0.7, 1, 0.55, 0.85, 1.15], souffle: false,
    piege: null, evt: null, rencontre: null, rouge: false, lumiere: 0, ciel: 2, foudre: { i: -1, t: 0 }, siege: null, duel: null, donjon: null,
  };
  const tal = (id) => (S.talents[id] ?? 0) * TALENTS[id].pas; // force d'un talent (0 si pas appris)
  const sf = (id) => multSF(TALENTS[id], S.talents[id] ?? 0); // talent sans limite : multiplicateur

  // Compteur de dégâts : fenêtre glissante de combat, une colonne par source (0 : héros, puis les espèces).
  const mes = { cases: new Float64Array(CASES * SRC), i: 0, t: 0, duree: 0 };
  function avanceMesure(dt) {
    mes.t += dt;
    mes.duree = Math.min(mes.duree + dt, T.mesure.pas * (CASES - 1) + mes.t);
    if (mes.t < T.mesure.pas) return;
    mes.t -= T.mesure.pas;
    mes.i = (mes.i + 1) % CASES;
    if (mes.duree > T.mesure.pas * (CASES - 1)) mes.duree = T.mesure.pas * (CASES - 1) + mes.t;
    mes.cases.fill(0, mes.i * SRC, (mes.i + 1) * SRC);
  }

  // 'max' : tout ce que l'or permet, et au moins un niveau (affiché même trop cher). ×10 s'arrête au niveau maximum.
  function groupe(prix, niv, maxi, lot) {
    const but = Math.min(maxi - niv, lot === 'max' ? T.lotMax : lot);
    let n = 0;
    let cout = 0;
    while (n < but) {
      const c = cout + prix(niv + n);
      if (lot === 'max' && n && c > S.or) break;
      cout = c;
      n++;
    }
    return { n, cout };
  }

  let dj = null; // le donjon à étapes : ses pouvoirs passent par ces trois fonctions
  const pv = (k) => (R.donjon && dj ? dj.pv(k) : 0);
  const mto = () => M.meteo()?.k; // météo en cours
  const rel = (k) => { let v = 0; for (let i = 0; i < Math.floor(S.tour / 10); i++) v += RELIQUES[i % 10].don[k] ?? 0; return v; };
  const grace = (k) => { let v = 1; for (let i = 0; i < Math.min(GRACES.length, Math.floor(S.tour / T.tour.grand)); i++) v *= GRACES[i].don[k] ?? 1; return v; };
  const enTour = () => (R.ennemi?.special === 'tour' ? R.ennemi : null);
  const dieu = (id) => S.equipe.includes(id); // un dieu n'agit que sorti
  const pantheon = () => (MYTHES.every(dieu) ? T.mythe.pantheon : 1);
  const duo = (d) => S.equipe.includes(d.ids[0]) && S.equipe.includes(d.ids[1]);
  const don = (k) => S.equipe.reduce((s, id) => s + (ESP[id].don[0] === k ? M.donOmbre(id) : 0), 0) + DUOS.reduce((s, d) => s + (d.don[0] === k && duo(d) ? d.don[1] : 0), 0);
  // Une partie d'avant garde le bonus de la tenue portée. Le Duelliste donnait de l'attaque : c'est maintenant le Chasseur.
  if (!S.tenues.includes(S.bonus)) S.bonus = S.tenue === 5 && S.tenues.includes(4) ? 4 : S.tenue;
  // Le bonus gardé ne dépend plus de la tenue qu'on voit. Il grandit avec chaque tenue trouvée après la sienne.
  const force = (i) => { const [, a, b] = T.tenues[i]; return i > 6 ? a : a + (b - a) * Math.min(1, Math.max(0, (S.tenues.length - 1 - i) / (7 - i))); };
  const tn = (k) => { const q = T.tenues[S.bonus]; return q && (q[0] === k || (q[0] === 'tout' && T.toutes.includes(k))) ? force(S.bonus) : 0; };
  // Bonus par stat (critique : à ajouter ; le reste : à multiplier).
  const tenue = { attaque: () => 1 + tn('attaque'), vie: () => 1 + tn('vie'), crit: () => tn('crit'), critD: () => 1 + tn('critD'), or: () => 1 + tn('or'), ombre: () => 1 + tn('ombre') };
  const jalons = () => Math.floor(S.sceaux / T.sceaux.pas);
  const jalon = () => T.sceaux.fois ** jalons() * T.couronne.force ** S.couronnes;
  const pasCiel = () => T.constellation.pas * (jalons() >= T.sceaux.ciel ? 2 : 1);
  const partFaveur = (k) => T.faveur[k] * (jalons() >= T.sceaux.faveur ? 2 : 1);
  const partVoeu = (k) => T.voeu[k][0] * (jalons() >= T.sceaux.voeu ? 2 : 1);
  const ciel = () => 1 + pasCiel() * S.ciel.n;
  const fav = (k) => (S.faveur === k || S.faveur2 === k ? 1 + partFaveur(k) : 1);
  const voeu = (k, sinon) => (S.voeu === k ? T.voeu[k][1] : sinon);
  const etoiles = () => [...(S.ciel.n ? [['Constellation', ciel() - 1, 'p']] : []), ...(jalon() > 1 ? [['Sceaux et couronnes', jalon(), 'x']] : []), ...(pantheon() > 1 ? [['Le Panthéon', pantheon(), 'x']] : [])];
  const multNiv = () => 1 + 0.02 * (S.niv - 1);
  const M = {
    monde: (p) => (p === undefined && R.duel ? MONDES[R.duel.monde] : p === undefined && R.siege ? MONDES[R.siege.monde] : p === undefined && R.donjon ? MONDES[M.donjonMonde()] : p === undefined && enTour() ? MONDES[R.ennemi.monde] : MONDES[Math.floor(((p ?? S.portail) - 1) / 5) % MONDES.length]),
    malediction: () => (M.cycle() && !R.ennemi?.mythe && !enTour() && !R.siege && !R.duel && !R.donjon ? MALEDICTIONS[(M.cycle() - 1) % MALEDICTIONS.length] : null),
    meteo: () => (S.meteo?.p === S.portail && !enTour() && !R.siege && !R.duel && !R.donjon ? METEOS.find((x) => x.k === S.meteo.k) ?? null : null),
    porte: (id) => !!M.meteo()?.els.includes(ESP[id].el), // ombre portée par la météo
    reliques: () => Math.floor(S.tour / 10),
    cycle: (p = S.portail) => Math.floor((p - 1) / 30),
    vraiBoss: (p = S.portail) => p % 5 === 0,
    multArme(id, w = S.armes[id]) {
      const i = ARMES.indexOf(ARME[id]);
      return T.armeX ** ARME[id].rang * (i % 2 ? 1.22 : 1) * (1 + T.armeNiv * (w?.niv ?? 0)) * (1 + T.armeEtoile * ((w?.et ?? 1) - 1));
    },
    attaque: () => T.attaqueBase * T.forceX ** S.force * M.multArme(S.arme) * multNiv() * (1 + T.essencePas * S.essence)
      * (1 + don('attaque')) * tenue.attaque() * (1 + tal('lame')) * sf('lameSF') * sf('destinSF') * (1 + rel('attaque')) * grace('attaque') * fav('lame') * ciel() * jalon() * pantheon() * (dj ? dj.multAttaque() : 1),
    vieMax: () => T.vieBase * T.vitaX ** S.vita * multNiv() * (1 + don('vie')) * tenue.vie() * (1 + tal('cuir')) * sf('vieSF') * sf('destinSF') * (1 + rel('vie')) * grace('vie') * voeu('fragile', 1) * ciel() * jalon() * pantheon() * (1 + pv('vie')),
    /** Vitesse et critique sans plafond : ce qui dépasse n'est jamais perdu (dégâts du héros, dégâts des critiques). */
    vitesseBrute: () => T.cadence * (1 + T.agiPas * S.agi) * (1 + don('vitesse')) * (1 + tal('rafale')) * (1 + pv('vitesse')),
    cadence: () => Math.min(T.cadenceMax, M.vitesseBrute()),
    elan: () => Math.max(1, M.vitesseBrute() / T.cadenceMax),
    technique: () => M.attaque() * T.technique * (1 + tal('deferlante')) * (1 + pv('technique')),
    critBrut: () => T.critBase + T.critPas * S.crit + don('crit') + tenue.crit() + tal('oeil') + pv('crit'),
    crit: () => Math.min(1, M.critBrut()),
    /** Bonus d'une tenue : [stat, valeur]. */
    bonusTenue: (i) => [T.tenues[i][0], force(i)],
    critDegats: () => (T.critDegats + Math.max(0, M.critBrut() - 1) + tal('precision') + rel('critique') + pv('critD')) * tenue.critD(),
    vagues: () => T.vagues - tal('traque'),
    /** Part de vie et de force en moins pour le gardien qui a arrêté la vie d'avant. */
    blessure: (p = S.portail) => (S.bute?.p === p && p === S.meilleur && !R.rouge ? T.blessure.part * Math.min(T.blessure.max, S.bute.n) : 0),
    multOr: () => (1 + don('or')) * tenue.or() * (1 + tal('butin')) * sf('orSF') * sf('destinSF') * (1 + rel('or')) * grace('or') * fav('or') * voeu('pauvre', 1) * ciel() * jalon() * pantheon(),
    serment: () => (1 + tal('serment')) * (1 + tal('meute') * Object.keys(S.ombres).length) * sf('ombreSF'),
    benie: () => S.benie > 0,
    multOmbre: () => (S.benie > 0 ? 1 + T.expe.benir[0] : 1) * (1 + don('ombre')) * tenue.ombre() * M.serment() * (1 + rel('ombre')) * grace('ombre') * fav('ombres') * (dieu('aurore') ? T.mythe.lumiere : 1) * (dj ? dj.multOmbre() : 1),
    forme: (id, n = S.ombres[id]?.niv ?? 1) => T.evolutions.filter((x) => n >= x).length,
    donOmbre: (id, n = S.ombres[id]?.niv ?? 1) => ESP[id].don[1] * (1 + T.ombreDon * (n - 1)) * T.evolDon ** M.forme(id, n) * multPalier('don', n) * (S.ombres[id]?.corrompue ? T.corrompu.don : 1),
    degatOmbre: (id, n = S.ombres[id]?.niv ?? 1) => M.attaque() / fav('lame') * ESP[id].att * (1 + T.ombreNiv * (n - 1)) * T.evolForce ** M.forme(id, n) * multPalier('force', n) * M.multOmbre() * (M.affin(id) ? M.affinite() : 1) * (M.porte(id) ? T.meteo.el : 1) * (mto() === 'eclipse' ? T.meteo.ombre : 1) * (S.ombres[id]?.corrompue ? T.corrompu.force : 1),
    dpsOmbre: (id) => M.degatOmbre(id) * ESP[id].vit * (id === 'brasier' ? 1 + T.mythe.brule : 1) * (1 + ESP[id].crit * (M.critDegats() - 1)),
    /** Le dieu qui garde ce portail, s'il n'est pas encore à nous. */
    dieuDuPortail: (p = S.portail) => MYTHES.find((id) => ESP[id].mythe === p && !S.ombres[id]) ?? null,
    pantheon: () => pantheon() > 1,
    /** Ce que les dieux sortis ajoutent sans passer par les dégâts affichés : vie des ennemis en moins, part achevée. */
    aideDieux: () => (dieu('abysse') ? 1 / T.mythe.vague : 1) * (dieu('faucheuse') ? 1 / (1 - T.mythe.fauche) : 1),
    dpsHeros: () => M.attaque() * M.vitesseBrute() * (1 + M.crit() * (M.critDegats() - 1)),
    // D'où vient chaque stat du héros : [nom, valeur, genre] ; genre x : multiplie, p : pourcentage ajouté.
    sources: (k) => ({
      attaque: () => [['Force', T.forceX ** S.force, 'x'], ['Arme', M.multArme(S.arme), 'x'], ['Niveau', multNiv() - 1, 'p'], ['Essence', T.essencePas * S.essence, 'p'], ['Compagnons', don('attaque'), 'p'], ['Tenue', tenue.attaque() - 1, 'p'], ['Éveil', (1 + tal('lame')) * sf('lameSF') * sf('destinSF') - 1, 'p'], ['Tour', (1 + rel('attaque')) * grace('attaque') - 1, 'p'], ['Faveur', fav('lame') - 1, 'p'], ...etoiles()],
      vie: () => [['Vitalité', T.vitaX ** S.vita, 'x'], ['Niveau', multNiv() - 1, 'p'], ['Compagnons', don('vie'), 'p'], ['Tenue', tenue.vie() - 1, 'p'], ['Éveil', (1 + tal('cuir')) * sf('vieSF') * sf('destinSF') - 1, 'p'], ['Tour', (1 + rel('vie')) * grace('vie') - 1, 'p'], ...etoiles(), ...(S.voeu === 'fragile' ? [['Vœu', voeu('fragile', 1) - 1, 'p']] : [])],
      vitesse: () => [['Agilité', T.agiPas * S.agi, 'p'], ['Compagnons', don('vitesse'), 'p'], ['Éveil', tal('rafale'), 'p']],
      crit: () => [['Base', T.critBase, 'p'], ['Instinct', T.critPas * S.crit, 'p'], ['Compagnons', don('crit'), 'p'], ['Tenue', tenue.crit(), 'p'], ['Éveil', tal('oeil'), 'p']],
      ombre: () => [['Compagnons', don('ombre'), 'p'], ['Bénédiction', S.benie > 0 ? T.expe.benir[0] : 0, 'p'], ['Tenue', tenue.ombre() - 1, 'p'], ['Éveil', M.serment() - 1, 'p'], ['Tour', (1 + rel('ombre')) * grace('ombre') - 1, 'p'], ['Faveur', fav('ombres') - 1, 'p'], ...(dieu('aurore') ? [['L’Aurore', T.mythe.lumiere, 'x']] : [])],
      or: () => [['Compagnons', don('or'), 'p'], ['Tenue', tenue.or() - 1, 'p'], ['Éveil', (1 + tal('butin')) * sf('orSF') * sf('destinSF') - 1, 'p'], ['Tour', (1 + rel('or')) * grace('or') - 1, 'p'], ['Faveur', fav('or') - 1, 'p'], ...etoiles(), ...(S.voeu === 'pauvre' ? [['Vœu', voeu('pauvre', 1) - 1, 'p']] : [])],
    })[k](),
    // Dégâts par seconde réellement infligés sur les dernières secondes de combat. Sans id : le héros.
    mesure: (id) => { const j = id ? RANG_ESP[id] : 0; let t = 0; for (let i = 0; i < CASES; i++) t += mes.cases[i * SRC + j]; return mes.duree > 0.4 ? t / mes.duree : 0; },
    xpBonus: () => (1 + tal('memoire') + rel('xp')) * grace('xp') * (1 + gu('dresseuse')),
    xpOmbreMax: (n) => Math.round(T.ombreXpMax[0] * T.ombreXpMax[1] ** (Math.min(n, T.ombreXpMax[2]) - 1) * T.ombreXpMax[3] ** Math.max(0, n - T.ombreXpMax[2])),
    xpMonstre: (e, p = S.portail) => T.ombreXp.base * (1 + T.ombreXp.pas * (p - 1)) * (e?.boss ? T.ombreXp.boss : e?.elite ? T.ombreXp.elite : 1),
    // Niveau atteint par une ombre si elle gagne n XP.
    niveauApres(id, n) { const o = { ...S.ombres[id] }; monte(o, n * M.xpBonus()); return o.niv; },
    // Repas : au moins une bonne part du niveau en cours, pour que le choix compte toujours. Au-delà du niveau « plein », cette part diminue : sinon les niveaux seraient sans fin.
    xpRepas: (a) => Math.round(Math.max(M.xpMonstre(null) * T.ombreXp.repas * (ESP[a.id].boss ? 2 : 1), M.xpOmbreMax(S.ombres[a.id].niv) * (ESP[a.id].boss ? 1 : 0.4) * Math.min(1, (T.ombreXp.plein / S.ombres[a.id].niv) ** 2))),
    puissance: () => Math.round(M.dpsHeros() + S.equipe.reduce((s, id) => s + M.dpsOmbre(id), 0) + M.vieMax() / 10),
    cout: (k, n = S[k]) => Math.ceil(T.cout[k][0] * T.cout[k][1] ** n * (1 - tal('rabais'))),
    coutArme: (id, n = S.armes[id].niv) => Math.ceil(T.coutArme[0] * T.coutArme[1] ** (ARME[id].rang * 1.9) * T.coutArme[2] ** n * (1 - tal('rabais')) * (1 - gu('forge'))),
    // Achat groupé (lot : 1, 10 ou 'max') : combien de niveaux, et leur prix total, exactement celui des achats un par un.
    lot: (k, lot = S.reglages.lot) => groupe((n) => M.cout(k, n), S[k], T.maxi[k], lot),
    lotArme: (id, lot = S.reglages.lot) => groupe((n) => M.coutArme(id, n), S.armes[id].niv, Infinity, lot),
    // Ce que devient toute seule l'âme en cours : 'ame', 'absorbe', ou null (on te demande). Jamais d'absorption automatique d'une ombre nouvelle ou d'une corruption.
    auto() {
      const a = R.choix;
      if (!a || a.main) return null;
      const v = S.reglages.ames[a.id];
      const o = S.ombres[a.id];
      return v === 'ame' || (v === 'absorbe' && o && (!a.corrompu || o.corrompue)) ? v : null;
    },
    // Ce que le jeu répond tout seul à la rencontre en cours : comme A.repond, ou null (on te demande). Le marchand ne touche jamais à la réserve.
    autoRencontre() {
      const q = R.rencontre;
      const v = q && S.reglages.rencontres[q.type];
      if (!v) return null;
      if (v === 'passe') return -1;
      if (q.type === 'marchand') { const i = q.offres.findIndex((x) => x.k === v); return S.or - S.reglages.reserve >= q.offres[i].prix ? i : -1; }
      return v === 'pret' && !M.pretRouge() ? -1 : 0;
    },
    /** Assez fort pour le chef du portail rouge ? Le temps pour l'abattre, contre le temps qu'on tient, avec une marge. */
    pretRouge(p = S.portail) {
      const rg = T.surprise.rouge;
      const jumeaux = M.malediction()?.k === 'jumeaux' ? 1 + T.mal.second : 1;
      const vie = T.monstreVie * T.monstreVieX ** (p - 1) * T.eliteVie * rg.vie * jumeaux * (mto() === 'brouillard' ? T.meteo.vie : 1);
      const dps = M.dpsHeros() * (1 + tal('bourreau')) * (1 + gu('lame')) + S.equipe.reduce((s, id) => s + M.dpsOmbre(id), 0);
      const recu = T.monstreAtt * T.monstreAttX ** (p - 1) * T.eliteAtt * rg.att * (1 - tal('garde')) * (dieu('sylve') ? T.mythe.rempart : 1) * (mto() === 'eclipse' ? T.meteo.rage : 1) / 1.8;
      return (vie / M.aideDieux() / dps) * recu * T.surprise.marge < M.vieMax();
    },
    xpMax: () => Math.round(12 * 1.16 ** (S.niv - 1)),
    /** Portail dont le boss donnera cette arme : chaque boss donne la première qui manque, selon le rang permis. */
    portailArme(id) {
      if (S.armes[id]) return 0;
      const a = new Set(Object.keys(S.armes));
      for (let p = S.portail; p < S.portail + 60; p++) {
        const rmax = Math.min(7, Math.floor((Math.max(S.record, p + 1) - 1) / 4));
        const n = ARMES.find((x) => x.rang <= rmax && !a.has(x.id));
        if (n?.id === id) return p;
        if (n) a.add(n.id);
      }
      return 0;
    },
    /** Au début d'une vie : la Faveur, le Vœu et les éclats peuvent encore changer. */
    debutVie: () => S.eveils > 0 && S.portail <= T.voeu.portail && !S.chasse,
    /** Éclats déjà mis dans les talents. */
    placees: () => { let n = 0; for (const id in S.talents) for (let r = 0; r < S.talents[id]; r++) n += TALENTS[id].cout(r); return n; },
    jalons, jalon, pasCiel, partFaveur, partVoeu,
    /** Un Éveil fait maintenant donne-t-il un sceau ? */
    sceauPret: () => S.portail >= T.sceaux.part * S.meilleur,
    /** Record demandé par le prochain Couronnement. */
    seuilCouronne: () => T.couronne.portail + T.couronne.pas * S.couronnes,
    multCouronne: (n = S.couronnes) => 1 + T.couronne.eclats * n,
    couronnable: () => M.eclats() > 0 && S.meilleur >= M.seuilCouronne(),
    nbFaveurs: () => (S.eveils >= T.faveurs ? 2 : 1),
    /** L'arme de réserve : la meilleure des autres, toute seule. */
    reserve() {
      if (S.eveils < T.reserve.eveils) return null;
      let m = null;
      for (const id in S.armes) if (id !== S.arme && (!m || M.multArme(id) > M.multArme(m))) m = id;
      return m;
    },
    voeuLibre: () => S.renait === 2 && S.eveils >= T.voeu.eveils && S.portail <= T.voeu.portail,
    places: () => Math.min(voeu('trio', T.places.length), T.places.filter((n) => S.niv >= n).length + tal('cour')),
    placeSuivante: () => (M.places() < voeu('trio', T.places.length) ? T.places.find((n) => S.niv < n) : null),
    // Éveil : éclats gagnés en recommençant maintenant, prix d'un talent (null : complet), talent accessible.
    // Étage de la Tour : toujours le même pour tout le monde.
    etage(n) {
      const boss = n % 10 === 0;
      const monde = (boss ? n / 10 - 1 : n * 5 + Math.floor(n / 10)) % MONDES.length;
      const regle = REGLES_TOUR[(n * 7 + 2) % REGLES_TOUR.length];
      const grand = n % T.tour.grand === 0;
      const p = T.tour.base + T.tour.pas * Math.min(n, T.tour.doux) + T.tour.pasDoux * Math.max(0, n - T.tour.doux);
      return {
        n, boss, grand, monde, regle,
        eclats: boss ? 1 + Math.floor(n / 100) + (grand ? 4 : 0) : 0, essence: n % 5 ? 0 : (boss ? 3 : 1) * (1 + Math.floor(n / 100)), id: boss ? MONDES[monde].boss : MONDES[monde].monstres[n % 2],
        vie: T.monstreVie * T.monstreVieX ** (p - 1) * (boss ? T.tour.vieBoss * (grand ? T.tour.vieGrand : 1) : T.tour.vie) * regle.vie,
        att: T.monstreAtt * T.monstreAttX ** (p - 1) * (boss ? T.bossAtt : T.eliteAtt) * (regle.k === 'verre' ? 2 : 1),
        temps: (T.tour.temps + tal('grimpeur') + gu('carto')) * (regle.k === 'chrono' ? 0.5 : 1),
      };
    },
    affin: (id) => ESP[id].el === M.monde().faible,
    duos: () => DUOS.filter(duo),
    /** Les trois lieux lointains : à partir d'un portail, et le temple dès le premier dieu. */
    lieuOuvert: (l) => l < 3 || (S.meilleur >= T.expe.loin && (LIEUX[l].gain !== 'dieux' || MYTHES.some((id) => S.ombres[id]))),
    enMission: (id) => S.missions.some((m) => m?.ids.includes(id)),
    // Expédition : force d'un groupe (1 = trois ombres, 1,5 = trois ombres à l'aise). Leur niveau ne compte pas : toutes les ombres au repos servent.
    aise: (id, l) => LIEUX[l].dons.includes(ESP[id].don[0]),
    force: (ids, l) => ids.reduce((s, id) => s + (M.aise(id, l) ? T.expe.aise : 1), 0) / T.expe.max,
    /** Monstres ordinaires battus par seconde au portail en cours. */
    rythme: () => 1 / (1.4 + (T.monstreVie * T.monstreVieX ** (S.portail - 1)) / (M.dpsHeros() + S.equipe.reduce((x, id) => x + M.dpsOmbre(id), 0))),
    niveauEquipe: () => (S.equipe.length ? S.equipe.reduce((s, id) => s + S.ombres[id].niv, 0) / S.equipe.length : 1),
    /** Âmes jamais eues, dans les mondes déjà visités ; un gardien seulement s'il a été battu. */
    manquantes: () => MONDES.flatMap((m, i) => [...(S.meilleur > i * 5 + 1 ? m.monstres : []), ...(S.meilleur > i * 5 + 5 ? [m.boss] : [])]).filter((id) => !S.ombres[id] && !S.ames.some((a) => a.startsWith(id))),
    gainMission(l, h, ids) {
      const f = M.force(ids, l);
      const d = h ** T.expe.puissance;
      const g = LIEUX[l].gain;
      const temps = T.expe.or * f * h * 3600; // secondes de combat
      const cible = M.niveauEquipe();
      const xp = Math.round(T.expe.xp * d * M.xpMonstre(null));
      return {
        xp,
        temps: g === 'or' ? temps : 0,
        or: g === 'or' ? temps * M.rythme() * M.orMonstre() * M.multOr() : 0,
        benir: g === 'benir' ? Math.round(T.expe.benir[1] * h ** 0.8 * f) * 60 : 0, // en secondes
        ames: g === 'ames' ? (h >= 4 ? 2 : 1) : 0,
        neuve: g === 'ames' && M.manquantes().length ? T.expe.neuve[h < 1 ? 0 : h < 4 ? 1 : 2] : 0,
        legende: g === 'ames' ? T.expe.legende : 0,
        eclats: g === 'eclats' ? Math.max(1, Math.round(T.expe.eclats * d * f * M.eclats(S.meilleur))) : 0,
        etoiles: g === 'etoiles' ? Math.max(1, Math.round(T.expe.etoiles * d * f)) : 0,
        dieux: g === 'dieux' ? Math.max(1, Math.round(T.expe.dieux * d * f)) : 0, // niveaux pour chaque dieu
        // niveau visé par chaque ombre au champ des morts : une part de l'écart avec l'équipe
        vers: g === 'ames' ? ids.map((id) => { const n = S.ombres[id].niv; const p = 1 - (1 - T.expe.rattrape) ** (h ** 0.7 * (M.aise(id, l) ? T.expe.aise : 1)); return Math.max(n, Math.floor(n + (cible - n) * p)); }) : null,
      };
    },
    reste: (l) => (S.missions[l] ? Math.max(0, S.missions[l].fin - horloge()) * accelere / 1000 : 0), // en secondes de mission
    connu: () => S.portail <= S.explore,
    // Vitesse du combat : jamais pendant un choix, un duel, un siège ou la Tour.
    vitesse: () => (S.reglages.vite && M.connu() && !M.occupe() && !enTour() ? M.vite() : 1),
    vite: () => T.vite + (S.tour >= 150 ? 1 : 0), // Grâce du temps
    affinite: () => T.affinite + tal('lien'),
    occupe: () => !!(R.choix || R.rencontre || R.siege || R.duel || R.donjon),
    eclats: (p = S.portail) => (p < T.eveil.portail ? 0 : Math.floor((((p - T.eveil.base) / T.eveil.pas) ** T.eveil.puissance + (p >= T.sceaux.part * S.meilleur ? T.eveil.plus : 0)) * (1 + tal('moisson')) * (1 + gu('astre')) * M.multCouronne() * (S.voeu ? 1 + partVoeu(S.voeu) : 1))),
    prixTalent: (id) => { const n = S.talents[id] ?? 0; return n >= TALENTS[id].max ? null : TALENTS[id].cout(n); },
    ouvert: (id) => !TALENTS[id].avant || (S.talents[TALENTS[id].avant] ?? 0) > 0,
    orMonstre: (p = S.portail) => T.monstreOr * T.monstreOrX ** (p - 1),
    chance: (a) => Math.min(0.95, (ESP[a.id].boss ? T.extraction.boss : T.extraction.elite) + (S.bonus === 6 ? 0.1 : 0)),
    gainEssence: (a) => (ESP[a.id].boss ? T.essence.boss : T.essence.elite) + tal('etoile'),
  };
  for (const o of Object.values(S.ombres)) monte(o, 0); // courbe adoucie : l'XP déjà gagnée est comptée tout de suite
  R.vie = M.vieMax();
  S.equipe.length = Math.min(S.equipe.length, M.places());

  function apparait() {
    const p = S.portail;
    const finale = R.vague >= M.vagues() && R.bossOk;
    const vrai = finale && M.vraiBoss();
    const monde = M.monde();
    const mythe = finale && !R.rouge ? M.dieuDuPortail() : null;
    const id = mythe ?? (vrai ? monde.boss : finale ? monde.monstres[p % 2] : rng.pick(monde.monstres));
    const rg = R.rouge ? T.surprise.rouge : null;
    const vie = T.monstreVie * T.monstreVieX ** (p - 1) * (vrai ? T.bossVie : finale ? T.eliteVie : rng.range(0.85, 1.15)) * (rg ? rg.vie : 1) * (mythe ? T.mythe.vie : 1) * (mto() === 'brouillard' ? T.meteo.vie : 1);
    const co = finale && !mythe && M.cycle() > 0 && rng.chance((vrai ? T.corrompu.boss : T.corrompu.elite) + tal('corrupteur'));
    const bl = finale ? M.blessure() : 0;
    const vie1 = Math.max(vie * (co ? T.corrompu.vie : 1) * (1 - bl), mythe ? T.mythe.duree * (M.dpsHeros() + S.equipe.reduce((s, x) => s + M.dpsOmbre(x), 0)) : 0);
    R.ennemi = { id, corrompu: co, elite: finale && !vrai, boss: vrai, vie: vie1, max: vie1, att: T.monstreAtt * T.monstreAttX ** (p - 1) * (vrai ? T.bossAtt : finale ? T.eliteAtt : 1) * (rg ? rg.att : 1) * (mythe ? T.mythe.att : 1) * (1 - bl), seuil: 0, pt: 0, ...(mythe && { mythe: true }) };
    if (bl && !S.bute.dit) { S.bute.dit = true; emet('cicatrice', bl); }
    combat();
  }
  function combat() {
    R.phase = 'combat';
    R.piege = null;
    R.brule = 0; R.bruleT = 0;
    R.attE = 1.2;
    R.attH = Math.min(R.attH, 0.15);
    emet('apparait', R.ennemi);
    if (dieu('abysse') && R.ennemi.special !== 'rival') { R.ennemi.vie *= T.mythe.vague; emet('maree'); }
  }
  /** Un dieu vaincu rejoint la troupe, au niveau de la meilleure ombre. */
  function adopte(id) {
    S.ombres[id] = { niv: Math.max(1, ...Object.values(S.ombres).map((o) => o.niv)), xp: 0 };
    S.ombres[id].pal = paliers(S.ombres[id].niv); // ses grands paliers sont déjà comptés
    if (S.equipe.length < M.places()) S.equipe.push(id);
    else {
      const libres = S.equipe.filter((x) => !S.favoris.includes(x) && !ESP[x].mythe);
      const faible = (libres.length ? libres : S.equipe.filter((x) => !ESP[x].mythe)).reduce((x, y) => (x && M.dpsOmbre(y) >= M.dpsOmbre(x) ? x : y), null);
      if (faible) S.equipe[S.equipe.indexOf(faible)] = id;
    }
    emet('mythe', { id, niv: S.ombres[id].niv });
  }

  // ---------- Pièges des gardiens ----------
  function pieges(dt) {
    const e = R.ennemi;
    const d = e.boss && PIEGES[e.id];
    if (!d) return;
    const g = R.piege;
    if (g) {
      g.t -= dt;
      if (g.t > 0) return;
      if (g.k === 'explosion') {
        const n = M.vieMax() * T.piege.explosion * (1 - tal('sangfroid'));
        emet('explosion', n);
        finPiege(false);
        prendCoup(n);
      } else finPiege(false);
      return;
    }
    e.pt += dt;
    const seuil = d.seuils && e.seuil < d.seuils.length && e.vie / e.max <= d.seuils[e.seuil];
    if (!seuil && !(d.periode && e.pt >= d.periode)) return;
    if (seuil) while (e.seuil < d.seuils.length && e.vie / e.max <= d.seuils[e.seuil]) e.seuil++;
    e.pt = 0;
    let cible = -1;
    if (d.k === 'cocon' || d.k === 'vol' || d.k === 'duel') {
      if (!S.equipe.length) return;
      if (d.k === 'cocon') cible = Math.floor(rng.next() * S.equipe.length);
      if (d.k === 'vol') cible = S.equipe.reduce((x, id, i) => (M.dpsOmbre(id) > M.dpsOmbre(S.equipe[x]) ? i : x), 0);
    }
    R.piege = { k: d.k, nom: d.nom, aide: d.aide, t: d.duree, max: d.duree, tapes: d.tapes ?? 0, besoin: d.tapes ?? 0, cible };
    if (d.k === 'sceau') { const id = dj.scelle(); if (!id) { R.piege = null; return; } R.piege.pouvoir = id; }
    if (d.k === 'glace') R.charge = Math.min(1, R.charge + 0.5);
    emet('piege', R.piege);
  }
  function finPiege(gagne) { const g = R.piege; R.piege = null; if (g.k === 'sceau' && gagne) dj.libere(); emet('finPiege', { k: g.k, gagne }); }
  function prendCoup(n) {
    if (dieu('sylve')) n *= T.mythe.rempart;
    if (R.donjon) { n = dj.subit(n); if (!n) return; }
    R.vie -= n;
    emet('blesse', n);
    if (R.vie <= 0 && tal('souffle') && !R.souffle && !enTour() && !R.donjon) { R.souffle = true; R.vie = M.vieMax() * tal('souffle'); emet('souffle'); }
    if (R.vie <= 0) { R.vie = 0; if (R.donjon) { R.piege = null; dj.perdu(); } else repli(); }
  }

  // ---------- Portails surprises ----------
  function prevoitMeteo() {
    const Q = T.meteo;
    const avant = S.meteo?.k;
    S.meteo = null;
    if (S.portail < Q.portail) return;
    if (!rng.chance(Q.chance) && S.sansMeteo++ < Q.max) return;
    S.sansMeteo = 0;
    const tempete = M.malediction()?.k === 'tempete';
    S.derMeteo = rng.pick(METEOS.filter((x) => x.k !== (avant ?? S.derMeteo) && !(tempete && x.k === 'orage'))).k;
    S.meteo = { k: S.derMeteo, p: S.portail };
    R.ciel = T.meteo.foudre;
  }
  function prevoit() {
    prevoitMeteo();
    const Q = T.surprise;
    R.evt = null;
    if (S.portail < Q.portail || M.vraiBoss()) return;
    S.sansSurprise++;
    if (!rng.chance(Q.chance) && S.sansSurprise < Q.max) return;
    S.sansSurprise = 0;
    S.derniere = rng.pick(['rouge', 'coffre', 'marchand', 'rival'].filter((x) => x !== S.derniere));
    R.evt = { type: S.derniere, vague: S.derniere === 'rouge' ? 0 : Math.min(M.vagues() - 1, 1 + Math.floor(rng.next() * 3)) };
  }
  // Une âme d'un monde déjà visité.
  function ameAuHasard(legende) {
    const m = rng.pick(MONDES.slice(0, Math.max(1, Math.min(MONDES.length, Math.ceil((S.meilleur - 1) / 5)))));
    return rng.chance(legende) ? m.boss : rng.pick(m.monstres);
  }
  function rencontre(type) {
    R.evt = null;
    R.phase = 'rencontre';
    const o = M.orMonstre() * M.multOr();
    const P = T.surprise.prix;
    R.rencontre = { type, t: T.surprise.attente, offres: type === 'marchand' ? [
      { k: 'ame', id: ameAuHasard(0.15), prix: Math.ceil(o * P.ame) }, { k: 'etoile', prix: Math.ceil(o * P.etoile) }, { k: 'essence', n: 3, prix: Math.ceil(o * P.essence) }] : null };
    emet('rencontre', R.rencontre);
  }
  function finRencontre() { R.rencontre = null; R.phase = 'marche'; R.t = 0.6; }
  function special(id, vie, att) {
    R.rencontre = null;
    R.ennemi = { id, special: id, elite: true, boss: false, vie, max: vie, att, seuil: 0, pt: 0 };
    combat();
  }
  // Réserve : un « ! » à la fin marque une âme corrompue.
  const lisAme = (x) => ({ id: x.replace('!', ''), corrompu: x.endsWith('!') });
  function rangeAme(id, corrompu) {
    S.ames.push(corrompu ? `${id}!` : id);
    if (S.ames.length > T.reserveAmes) absorbeAme(lisAme(S.ames.shift()));
  }

  function gagneXp(n) {
    S.xp += n * (1 + tal('savoir')) * (1 + gu('maitre'));
    while (S.xp >= M.xpMax()) {
      S.xp -= M.xpMax();
      S.niv++;
      R.vie = M.vieMax();
      emet('niveau', S.niv);
    }
  }

  /** Ajoute l'XP à une ombre : niveaux, puis niveaux offerts à chaque grand palier (o.pal : paliers déjà payés). */
  function monte(o, n) {
    o.xp += n;
    for (;;) {
      if (paliers(o.niv) > (o.pal ?? 0)) { o.pal = (o.pal ?? 0) + 1; o.niv += T.palier.niveaux; } else if (o.xp >= M.xpOmbreMax(o.niv)) { o.xp -= M.xpOmbreMax(o.niv); o.niv++; } else return;
    }
  }
  function xpOmbre(id, n, muet = false) { // muet : plusieurs à la fois, on annonce au total
    const o = S.ombres[id];
    const avant = M.forme(id);
    const niv = o.niv;
    const k = o.pal ?? 0;
    monte(o, n * M.xpBonus());
    if (o.niv > niv && !ESP[id]?.mythe) for (const d of MYTHES) if (S.ombres[d]?.niv < o.niv) Object.assign(S.ombres[d], { niv: o.niv, pal: o.pal, xp: 0 }); // un dieu ne passe jamais derrière une autre ombre
    if ((o.pal ?? 0) > k) emet('palier', { id, k: o.pal, de: k, muet }); // rare : annoncé même au repos
    if (muet) return;
    if ((o.pal ?? 0) > k) return;
    if (M.forme(id) > avant) emet('evolue', { id, forme: M.forme(id) });
    else if (o.niv > niv) emet('ombreNiveau', { id, niv: o.niv });
  }

  function gagneArme(garantie) {
    const rmax = Math.min(7, Math.floor((S.record - 1) / 4));
    const dispo = ARMES.filter((a) => a.rang <= rmax);
    const neuves = dispo.filter((a) => !S.armes[a.id]);
    const a = garantie && neuves.length ? neuves[0] : rng.pick(dispo.filter((x) => S.armes[x.id] && x.rang >= rmax - 1).concat(ARME[S.arme]));
    if (S.armes[a.id]) {
      S.armes[a.id].et++;
      emet('etoile', a.id);
      return;
    }
    // Une arme neuve garde la moitié du travail de forge : améliorer n'est jamais perdu.
    S.armes[a.id] = { niv: Math.floor(S.armes[S.arme].niv / 2), et: 1 };
    const mieux = M.multArme(a.id) > M.multArme(S.arme);
    if (mieux) S.arme = a.id;
    emet('arme', { id: a.id, mieux });
    if (!S.tenues.includes(a.rang)) {
      S.tenues.push(a.rang);
      if (!S.choix.tenue) S.tenue = a.rang; // la dernière trouvée, sauf si une autre a été choisie exprès
      if (!S.choix.bonus) { const avant = S.bonus, p = M.puissance(); S.bonus = a.rang; if (M.puissance() < p) S.bonus = avant; } // jamais pour un bonus plus faible
      emet('tenue', a.rang);
    }
  }

  function meurt() {
    const e = R.ennemi;
    R.piege = null;
    if (e.special === 'donjon') {
      S.tues++;
      R.impact = -1;
      R.ennemi = null;
      const or = dj.gagne(e);
      emet('mort', { e, or });
      for (const id of S.equipe) xpOmbre(id, M.xpMonstre(e));
      palais.repos(M.xpMonstre(e));
      return;
    }
    if (e.special === 'tour') {
      const or = M.orMonstre() * M.multOr() * T.tour.or * (e.boss ? 3 : 1);
      S.or += or;
      S.tues++;
      emet('mort', { e, or });
      S.tour = Math.max(S.tour, e.etage);
      const x = M.etage(e.etage);
      S.essence += x.essence;
      S.eclats += x.eclats;
      for (const id of S.equipe) xpOmbre(id, M.xpMonstre(e));
      palais.repos(M.xpMonstre(e));
      Object.assign(R, { ennemi: null, impact: -1, vie: M.vieMax(), phase: 'marche', t: 1 });
      emet('tourGagne', { n: e.etage, or, essence: x.essence, relique: e.boss ? relique(e.etage / 10 - 1) : null, grace: x.grand ? GRACES[e.etage / T.tour.grand - 1] : null });
      return;
    }
    if ((e.boss || e.elite) && !e.special && !e.second && !e.mythe && M.malediction()?.k === 'jumeaux') { // le second arrive aussitôt
      const m = M.monde(S.portail + (e.boss ? 5 : 0));
      const vie = e.max * T.mal.second;
      emet('mort', { e, or: 0 });
      R.ennemi = { ...e, id: e.boss ? m.boss : m.monstres[(S.portail + 1) % 2], premier: e.id, second: true, vie, max: vie, seuil: 0, pt: 0 };
      R.impact = -1;
      combat();
      return;
    }
    if (e.special) {
      const or = e.special === 'mimique' ? M.orMonstre() * M.multOr() * T.surprise.mimique : M.orMonstre() * M.multOr() * 10;
      S.or += or;
      S.tues++;
      if (e.special === 'rival') { S.rivaux++; S.eclats++; }
      emet('mort', { e, or });
      for (const id of S.equipe) xpOmbre(id, M.xpMonstre(e));
      palais.repos(M.xpMonstre(e));
      gagneXp(5);
      gagneArme(false);
      emet('surprise', { type: e.special, or });
      Object.assign(R, { ennemi: null, impact: -1, vie: M.vieMax(), phase: 'marche', t: 1 });
      return;
    }
    const rg = R.rouge ? T.surprise.rouge : null;
    const chef = e.boss || e.elite;
    const or = M.orMonstre() * M.multOr() * (chef ? T.primeBoss * (1 + tal('primes')) : 1) * (rg ? rg.or : 1) * (mto() === 'brouillard' ? T.meteo.or : 1);
    S.or += or;
    S.tues++;
    emet('mort', { e, or });
    for (const id of S.equipe) xpOmbre(id, M.xpMonstre(e) * (rg ? rg.xp : 1) * (mto() === 'aurore' ? T.meteo.xp : 1));
    palais.repos(M.xpMonstre(e));
    gagneXp(chef ? 5 : 1);
    R.vie = Math.min(M.vieMax(), R.vie + M.vieMax() * (0.15 + tal('seve') + gu('soin')));
    R.ennemi = null;
    R.impact = -1;
    if (chef && S.chasse) { // le portail quitté attend : rien n'avance, et pas d'arme à ramasser en boucle
      R.vie = M.vieMax();
      R.souffle = false;
      if (e.mythe) { adopte(e.id); chasse.rentre(); return; }
      R.choix = { id: e.id, corrompu: e.corrompu, essais: T.essais, t: T.attenteChoix, chasse: true };
      R.phase = 'choix';
      emet('choix', R.choix);
    } else if (chef) {
      R.vague = 0;
      R.vie = M.vieMax();
      S.portail++;
      if (S.eveils >= T.constellation.eveils && (S.portail - 1) % 5 === 0) {
        const bit = 1 << (((S.portail - 2) / 5 | 0) % 6);
        if (!(S.ciel.e & bit)) {
          S.ciel.e |= bit;
          if (S.ciel.e === 63) { S.ciel.e = 0; S.ciel.n++; emet('constellation', S.ciel.n); } else emet('astre', S.ciel.e);
        }
      }
      S.record = Math.max(S.record, S.portail);
      const record = S.portail > S.meilleur && S.eveils > 0;
      S.meilleur = Math.max(S.meilleur, S.portail);
      if (record && M.eclats()) { const n = Math.max(1, Math.round((M.eclats() / M.multCouronne()) * T.eclatsRecord)); S.eclats += n; emet('eclatsRecord', n); }
      R.souffle = false;
      if (S.explore && S.portail === S.explore + 1) emet('inconnu', S.portail);
      if (S.portail === T.eveil.portail && !S.eveils) emet('eveilPret');
      if (e.mythe) adopte(e.id);
      else R.choix = { id: e.premier ?? e.id, corrompu: e.corrompu, essais: T.essais, t: T.attenteChoix };
      R.phase = 'choix';
      gagneArme(true);
      if (rg) { gagneArme(false); S.essence += rg.essence; emet('surprise', { type: 'rouge', essence: rg.essence }); }
      R.rouge = false;
      prevoit();
      if (e.mythe) finChoix(); else emet('choix', R.choix); // un dieu ne se laisse pas prendre : il vient de lui-même
    } else {
      if (R.bossOk) R.vague++;
      else if (--R.retour <= 0) { R.bossOk = true; R.vague = M.vagues(); }
      if (rng.chance(T.butin + tal('flair'))) gagneArme(false);
      R.phase = 'marche';
      R.t = 0.55;
    }
  }

  function blesse(n, info) {
    const e = R.ennemi;
    if (!e || R.phase !== 'combat') return;
    const rt = e.regle;
    if (rt === 'doigt') n *= info.tape ? T.tour.tape : 0.5;
    if (rt === 'critique' && !info.technique) n *= info.crit ? 1.2 : T.tour.critique;
    if (rt === 'ombres' && info.ombre === undefined) n = 0;
    if (info.tape || info.technique) R.lumiere = T.mal.lumiere * (info.technique ? 2 : 1);
    const g = R.piege;
    if (g && info.technique && (g.k === 'glace' || g.k === 'explosion')) finPiege(true);
    if (g && info.tape && g.besoin && --g.tapes <= 0) finPiege(true);
    if (R.piege) n *= R.piege.k === 'meute' ? T.piege.meute : R.piege.k === 'glace' ? T.piege.glace : 1;
    if ((e.boss || e.elite) && info.ombre === undefined && !info.ciel) n *= (1 + tal('bourreau')) * (1 + gu('lame'));
    e.vie -= n;
    if (!info.ciel) mes.cases[mes.i * SRC + (info.ombre === undefined ? 0 : RANG_ESP[S.equipe[info.ombre]])] += n;
    if (e.vie > 0 && e.vie <= e.max * T.mythe.fauche && dieu('faucheuse')) { e.vie = 0; emet('fauche'); }
    emet('degats', { n, ...info });
    if (info.ombre !== undefined && !info.brule && S.equipe[info.ombre] === 'brasier') R.brule += n * T.mythe.brule;
    if (e.vie <= 0) meurt();
  }

  function repli() {
    R.phase = 'repli';
    R.t = 1.8;
    R.impact = -1;
    R.piege = null;
    if (R.rouge && !enTour()) { R.rouge = false; emet('rougeFerme'); } else emet('repli', { special: R.ennemi?.special });
  }

  /** Le repli est fini : on reprend la marche. */
  function finRepli() {
    R.vie = M.vieMax();
    if (S.chasse && !R.ennemi?.special) return chasse.rentre();
    if (!R.ennemi?.special) { // perdre contre une rencontre ne coûte rien
      if (R.ennemi?.boss || R.ennemi?.elite) { R.bossOk = false; R.retour = T.retourBoss - tal('revanche'); }
      R.vague = 0;
    }
    R.ennemi = null;
    R.phase = 'marche';
    R.t = 0.8;
  }

  const prendAme = () => (S.ombres[R.choix.id] ? A.nourrit() : A.leve());
  function finChoix() {
    R.choix = null;
    if (R.phase !== 'choix') return;
    if (S.chasse) return chasse.rentre();
    R.phase = 'marche'; R.t = 1; emet('portail', S.portail);
  }

  function absorbeAme(a, part = 1) {
    const double = gu('alchimiste') > 0 && rng.chance(gu('alchimiste'));
    const g = Math.max(1, Math.round(M.gainEssence(a) * part)) * (double ? 2 : 1);
    S.essence += g;
    emet('absorbe', { a, g, double });
  }

  function achete(k, n, cout, id = S.arme) {
    S.or -= cout;
    if (k === 'arme') S.armes[id].niv += n;
    else {
      const avant = M.vieMax();
      S[k] += n;
      R.vie += M.vieMax() - avant;
    }
    emet('niveaux', { k, n });
  }
  // Achat automatique : toujours la moins chère des améliorations cochées. Une part de chaque gain peut être mise de côté (S.cote).
  let plan = null;
  let planT = 0;
  let orVu = S.or;
  let achatT = 0;
  function achatAuto(dt) {
    if ((achatT -= dt) > 0) return;
    achatT = T.achat.pas;
    if (S.reglages.garde && S.or > orVu) S.cote += (S.or - orVu) * S.reglages.garde;
    S.cote = Math.min(S.cote, S.or); // dépenser à la main peut entamer ce qui est de côté
    for (let i = 0; i < T.achat.max; i++) {
      let k = null;
      let prix = Infinity;
      for (const x of ACHATS) {
        if (!S.reglages.achats[x] || S[x] >= T.maxi[x]) continue;
        const c = x === 'arme' ? M.coutArme(S.arme) : M.cout(x);
        if (c < prix) { prix = c; k = x; }
      }
      if (!k || prix > S.or - Math.max(S.cote, S.reglages.reserve)) break;
      achete(k, 1, prix);
    }
    orVu = S.or;
  }

  plan = creerPlan({ S, M, emet });
  if (ancienne) { plan.migre(); S.double = TALENTS_SF.some((id) => S.talents[id] >= PALIER_SF.pas); } // la scène qui l'explique, une fois
  const A = {
    plan,
    // Achat automatique : cocher une amélioration, choisir la part d'or mise de côté.
    regleAchat(k) { if (S.reglages.achats[k]) delete S.reglages.achats[k]; else S.reglages.achats[k] = true; },
    regleRencontre(k, v) { if (REPONSES[k].includes(v)) S.reglages.rencontres[k] = v; else delete S.reglages.rencontres[k]; },
    regleGarde(v) { S.reglages.garde = v; S.cote = S.or * v; orVu = S.or; },
    /** Somme que les achats automatiques ne touchent jamais. sens : 1 ou -1, d'un cran (1, 2, 5, 10…) ; 0 : tout l'or d'aujourd'hui. */
    regleReserve(sens) {
      const r = S.reglages.reserve;
      if (!sens) { S.reglages.reserve = Math.floor(S.or); return; }
      const l = []; for (let x = 100; l.length < 3 * 60; x *= 10) l.push(x, 2 * x, 5 * x);
      S.reglages.reserve = sens > 0 ? l.find((x) => x > r * 1.001) ?? r : l.findLast((x) => x < r * 0.999) ?? 0;
    },
    ameliore(k, lot = 1) {
      const { n, cout } = M.lot(k, lot);
      if (!n || S.or < cout) return emet('refus');
      achete(k, n, cout);
      emet('ameliore', k);
    },
    forge(id = S.arme, lot = 1) {
      const { n, cout } = M.lotArme(id, lot);
      if (S.or < cout) return emet('refus');
      achete('arme', n, cout, id);
      emet('ameliore', 'arme');
    },
    equipe(id) { if (S.armes[id]) { S.arme = id; emet('equipe', id); } },
    /** La tenue qu'on voit. */
    habille(i) { if (!S.tenues.includes(i)) return emet('refus'); S.tenue = i; S.choix.tenue = i !== Math.max(...S.tenues); emet('equipe', i); },
    /** La tenue dont on garde le bonus. */
    garde(i) { if (!S.tenues.includes(i)) return emet('refus'); S.bonus = i; S.choix.bonus = i !== Math.max(...S.tenues); R.vie = Math.min(R.vie, M.vieMax()); emet('equipe', i); },
    // Ombre dans l'équipe ou au repos.
    ombre(id) {
      if (M.enMission(id)) return emet('refus');
      const i = S.equipe.indexOf(id);
      if (R.piege && R.piege.cible >= 0) R.piege = null; // l'équipe change : la cible n'est plus la même
      if (i >= 0) S.equipe.splice(i, 1);
      else {
        if (S.equipe.length >= M.places()) S.equipe.splice(Math.max(0, S.equipe.findIndex((x) => !S.favoris.includes(x))), 1); // une favorite ne cède sa place qu'en dernier
        S.equipe.push(id);
      }
      emet('equipe', id);
    },
    technique() {
      if (R.charge < 1 || R.phase !== 'combat' || R.ennemi.regle === 'silence') return emet('refus');
      R.charge = 0;
      emet('technique');
      if (M.reserve()) R.suite = T.reserve.apres;
      blesse(M.technique(), { crit: true, technique: true });
    },
    tape() {
      if (R.phase !== 'combat' || R.tapeT > 0) return;
      R.tapeT = T.tapeAttente;
      R.charge = Math.min(1, R.charge + 0.012);
      blesse(M.attaque() * T.tape * (1 + pv('tape')), { tape: true });
    },
    defie() { if (!R.bossOk) { R.bossOk = true; R.vague = M.vagues(); emet('equipe'); } },
    // Un essai pour lever l'ombre. À la dernière erreur, il reste la moitié de l'essence.
    leve() {
      const a = R.choix;
      if (!a || a.pause > 0 || S.ombres[a.id]) return;
      a.essais--;
      a.t = T.attenteChoix;
      if (rng.chance(M.chance(a))) {
        S.ombres[a.id] = { niv: 1, xp: 0, ...(a.corrompu && { corrompue: true }) };
        if (S.equipe.length < M.places()) S.equipe.push(a.id);
        else {
          const faible = S.equipe.filter((x) => !S.favoris.includes(x)).reduce((x, y) => (x && M.dpsOmbre(y) >= M.dpsOmbre(x) ? x : y), null);
          if (faible && M.dpsOmbre(a.id) > M.dpsOmbre(faible)) S.equipe[S.equipe.indexOf(faible)] = a.id;
        }
        emet('leve', { id: a.id, corrompu: a.corrompu });
        finChoix();
      } else if (a.essais <= 0) {
        emet('rate', 0);
        absorbeAme(a, 0.5);
        finChoix();
      } else {
        a.pause = 0.7;
        emet('rate', a.essais);
      }
    },
    /** Ce que l'âme en cours changerait : { prend, absorbe }, gains de la meilleure équipe et de ton attaque. Rien n'est modifié. */
    avisAme() {
      const a = R.choix;
      if (!a) return null;
      const absorbe = (1 + T.essencePas * (S.essence + M.gainEssence(a))) / (1 + T.essencePas * S.essence) - 1;
      const avant = S.ombres[a.id];
      const equipe = S.equipe;
      const base = A.meilleure(true)?.total ?? M.dpsHeros() * M.vieMax() ** 0.4; // la force de la meilleure équipe, avant et après
      S.ombres[a.id] = !avant ? { niv: 1, xp: 0, ...(a.corrompu && { corrompue: true }) } : a.corrompu && !avant.corrompue ? { ...avant, corrompue: true } : { ...avant, niv: M.niveauApres(a.id, M.xpRepas(a)) };
      const z = A.meilleure(true);
      if (avant) S.ombres[a.id] = avant; else delete S.ombres[a.id];
      S.equipe = equipe;
      return { prend: z ? Math.max(0, z.total / base - 1) : 0, absorbe, nouvelle: !avant };
    },
    // Gardien déjà possédé : son âme nourrit l'ombre, même au repos.
    nourrit() {
      const a = R.choix;
      if (!a || !S.ombres[a.id]) return;
      if (a.corrompu && !S.ombres[a.id].corrompue) { // l'âme corrompue transforme la tienne
        S.ombres[a.id].corrompue = true;
        emet('corrompt', a.id);
        return finChoix();
      }
      const n = M.xpRepas(a);
      emet('nourrit', { id: a.id, n });
      xpOmbre(a.id, n);
      finChoix();
    },
    // Réponse à une rencontre : 0 à 2 pour accepter ou acheter, -1 pour passer.
    repond(i) {
      const q = R.rencontre;
      if (!q) return;
      const o = M.orMonstre() * M.multOr();
      if (i < 0) { emet('passe', q.type); return finRencontre(); }
      if (q.type === 'rouge') { R.rouge = true; finRencontre(); emet('rouge'); }
      if (q.type === 'coffre') {
        if (rng.chance(T.surprise.piege)) return special('mimique', T.monstreVie * T.monstreVieX ** (S.portail - 1) * 4, T.monstreAtt * T.monstreAttX ** (S.portail - 1) * 1.2);
        const or = o * T.surprise.coffre;
        S.or += or;
        finRencontre();
        emet('surprise', { type: 'coffre', or });
        if (rng.chance(0.3)) gagneArme(false);
      }
      if (q.type === 'rival') return special('rival', M.dpsHeros() * T.surprise.rival.vie, M.vieMax() * T.surprise.rival.att);
      if (q.type === 'marchand') {
        const x = q.offres[i];
        if (!x || S.or < x.prix) return emet('refus');
        S.or -= x.prix;
        if (x.k === 'ame') rangeAme(x.id);
        if (x.k === 'etoile') S.armes[S.arme].et++;
        if (x.k === 'essence') S.essence += x.n;
        finRencontre();
        emet('achat', x);
      }
    },
    // La Tour : tente l'étage suivant. Le portail en cours attend, rien ne s'y perd.
    monte() {
      const n = S.tour + 1;
      if (n > T.tour.etages || S.meilleur < T.tour.portail || M.occupe() || (enTour() && R.phase !== 'repli')) return emet('refus');
      if (R.phase === 'repli') finRepli(); // l'écran de la Tour met le jeu en pause : le repli ne finirait jamais
      const x = M.etage(n);
      Object.assign(R, { vie: M.vieMax(), impact: -1, charge: 0 });
      R.ennemi = { id: x.id, special: 'tour', etage: n, monde: x.monde, regle: x.regle.k, temps: x.temps, duree: x.temps, boss: x.boss, elite: !x.boss, vie: x.vie, max: x.vie, att: x.att, seuil: 0, pt: 0 };
      combat();
    },
    descend() { if (enTour() && R.phase === 'combat') repli(); },
    // Équipes enregistrées.
    enregistre(i) { S.equipes[i] = [...S.equipe]; emet('enregistre', i); },
    rappelle(i) {
      const e = S.equipes[i]?.filter((id) => S.ombres[id] && !M.enMission(id));
      if (!e?.length) return emet('refus');
      S.equipe = e.slice(0, M.places());
      R.vie = Math.min(R.vie, M.vieMax());
      if (R.piege && R.piege.cible >= 0) R.piege = null;
      emet('equipe', i);
    },
    /** Sort les ombres les plus utiles ici : les dégâts d'abord, mais sans oublier la vie. Rend { pareil, gain de dégâts }. */
    favorite(id) { if (!S.ombres[id]) return; const i = S.favoris.indexOf(id); if (i >= 0) S.favoris.splice(i, 1); else S.favoris.push(id); },
    /** essai : dit seulement ce qu'on y gagnerait, sans toucher à l'équipe. */
    meilleure(essai = false) {
      const libres = Object.keys(S.ombres).filter((id) => ESP[id]?.don && !M.enMission(id));
      if (!libres.length) { if (!essai) emet('refus'); return null; }
      const avant = S.equipe;
      const degats = (ids) => { S.equipe = ids; return M.dpsHeros() + ids.reduce((s, id, i) => s + M.dpsOmbre(id) + (i === 0 && tal('jumelle') ? M.degatOmbre(id) * ESP[id].vit : 0), 0); };
      const total = (ids) => degats(ids) * M.aideDieux() * (M.vieMax() / (ids.includes('sylve') ? T.mythe.rempart : 1)) ** 0.4;
      const base = total(avant);
      const n = Math.min(M.places(), libres.length);
      const favoris = S.favoris.filter((id) => libres.includes(id)).slice(0, n); // toujours gardées
      const tient = (ids) => favoris.every((id) => ids.includes(id));
      let choix = [...favoris];
      while (choix.length < n) {
        let mieux = null; let v = -1;
        for (const id of libres) if (!choix.includes(id)) { const x = total([...choix, id]); if (x > v) { v = x; mieux = id; } }
        choix.push(mieux);
      }
      // Les duos et les bonus se voient en échangeant une ombre, puis deux.
      let v = total(choix);
      for (let tour = 0; tour < 3; tour++) {
        let change = false;
        const essais = [];
        for (let i = 0; i < n; i++) for (const id of libres) essais.push(choix.map((x, k) => (k === i ? id : x)));
        for (const d of DUOS) if (n > 1 && d.ids.every((id) => libres.includes(id))) essais.push([...d.ids, ...choix.filter((id) => !d.ids.includes(id))].slice(0, n));
        if (n === MYTHES.length && MYTHES.every((id) => libres.includes(id))) essais.push([...MYTHES]); // le Panthéon ne se voit que complet
        for (const e of essais) { if (new Set(e).size < n || !tient(e)) continue; const x = total(e); if (x > v * 1.0001) { v = x; choix = e; change = true; } }
        if (!change) break;
      }
      choix.sort((a, z) => M.dpsOmbre(z) - M.dpsOmbre(a));
      v = total(choix);
      if (v <= base * 1.0001 && avant.length >= n && tient(avant)) { S.equipe = avant; return { pareil: true, gain: 0, total: base }; }
      const gain = degats(choix) / degats(avant) - 1;
      if (essai) { S.equipe = avant; return { pareil: false, gain: v / base - 1, total: v }; }
      S.equipe = choix;
      R.vie = Math.min(R.vie, M.vieMax());
      if (R.piege && R.piege.cible >= 0) R.piege = null;
      emet('equipe', choix[0]);
      return { pareil: false, gain };
    },
    // Expéditions.
    part(l, h, ids) {
      ids = ids.filter((id) => S.ombres[id] && !S.equipe.includes(id) && !M.enMission(id)).slice(0, T.expe.max);
      if (S.missions[l] || !ids.length || !M.lieuOuvert(l)) return emet('refus');
      S.missions[l] = { ids, h, fin: horloge() + (h * 3600e3 * (1 - gu('eclaireur'))) / accelere };
      S.relances[l] = { ids: [...ids], h };
      emet('part', l);
    },
    rappel(l) { if (S.missions[l]) { S.missions[l] = null; emet('rappel', l); } },
    rentre(l) {
      const m = S.missions[l];
      if (!m || M.reste(l) > 0) return emet('refus');
      const g = M.gainMission(l, m.h, m.ids);
      S.missions[l] = null;
      S.or += g.or;
      S.eclats += g.eclats;
      if (g.etoiles) S.armes[S.arme].et += g.etoiles;
      if (g.dieux) for (const id of MYTHES) if (S.ombres[id]) { S.ombres[id].niv += g.dieux; monte(S.ombres[id], 0); }
      if (g.benir) S.benie = Math.min(T.expe.benir[2] * 60, S.benie + g.benir);
      const ames = Array.from({ length: g.ames }, (_, i) => { const q = i ? [] : M.manquantes(); return q.length && rng.chance(g.neuve) ? rng.pick(q) : ameAuHasard(g.legende); });
      ames.forEach((id) => rangeAme(id));
      const niveaux = m.ids.map((id) => S.ombres[id].niv);
      m.ids.forEach((id, i) => {
        let xp = g.xp * M.xpBonus();
        if (g.vers) { let v = -S.ombres[id].xp; for (let n = S.ombres[id].niv; n < g.vers[i]; n++) v += M.xpOmbreMax(n); xp = Math.max(xp, v); }
        xpOmbre(id, xp / M.xpBonus(), true);
      });
      emet('rentre', { l, ...g, ames, niveaux: m.ids.map((id, i) => ({ id, de: niveaux[i], a: S.ombres[id].niv })) });
    },
    /** Renvoie la dernière équipe de ce lieu, pour la même durée. Dit si elle est partie. */
    relance(l) {
      const q = S.relances[l];
      const ids = q?.ids.filter((id) => S.ombres[id] && !S.equipe.includes(id) && !M.enMission(id)) ?? [];
      if (S.missions[l] || !ids.length || !M.lieuOuvert(l)) return false;
      A.part(l, q.h, ids);
      return true;
    },
    apprend(id) {
      const c = M.prixTalent(id);
      if (c === null || !M.ouvert(id) || S.eclats < c) return emet('refus');
      S.eclats -= c;
      S.talents[id] = (S.talents[id] ?? 0) + 1;
      emet('talent', id);
      if (TALENTS[id].max === Infinity && S.talents[id] % PALIER_SF.pas === 0) emet('palierTalent', [{ id, r: S.talents[id] }]);
    },
    /** Le Couronnement : un Éveil qui rend aussi les talents et les éclats, contre une couronne : éclats ×2 pour toujours. */
    couronne() { if (M.couronnable()) A.eveille(true); else emet('refus'); },
    // Tout recommencer : restent les ombres et leurs niveaux, les tenues, les éclats et les talents.
    eveille(couronne = false) {
      const n = Math.round(M.eclats() * (couronne === true ? M.multCouronne(S.couronnes + 1) / M.multCouronne() : 1));
      if (!n || M.occupe() || S.chasse) return emet('refus');
      const sceau = M.sceauPret();
      const avant = jalons();
      if (sceau) S.sceaux++;
      S.bute = { p: S.meilleur, n: S.bute?.p === S.meilleur ? S.bute.n + 1 : 1 };
      const arme = tal('heritage') ? S.arme : 'rouille';
      const armes = { rouille: { niv: 0, et: 1 }, ...(arme !== 'rouille' && { [arme]: S.armes[arme] }) };
      const { or, xp, niv, agi, crit, portail, record } = neuf();
      const force = tal('elan');
      const essence = Math.floor(S.essence * tal('sillage'));
      Object.assign(S, { or, xp, niv, force, vita: force, agi, crit, portail, record, essence, armes, arme, ames: [], eclats: S.eclats + n, eveils: S.eveils + 1, explore: S.meilleur, renait: 2, voeu: null });
      if (couronne === true) {
        S.couronnes++;
        S.eclats = Math.floor((S.eclats - n) * T.couronne.garde) + n;
        for (const id in S.talents) if (TALENTS[id].max === Infinity) S.talents[id] = Math.floor(S.talents[id] * T.couronne.garde);
      }
      S.reglages.reserve = 0; // sinon plus aucun achat automatique au début de la nouvelle vie
      S.equipe.length = Math.min(S.equipe.length, M.places());
      Object.assign(R, { phase: 'marche', t: 1.2, vague: 0, ennemi: null, attH: 0, impact: -1, attE: 0, charge: 0, suite: 0, bossOk: true, retour: 0, souffle: false, piege: null, evt: null, rouge: false, vie: M.vieMax() });
      mes.cases.fill(0);
      mes.duree = 0;
      R.reveil = { sceau, jalon: jalons() > avant ? jalons() : 0, couronne: couronne === true };
      plan.suis();
      emet('eveil', n);
    },
    // La Faveur se choisit tant que la vie n'est pas validée ; celle d'avant reste en attendant.
    // Avec deux places, retoucher une Faveur la retire, et une troisième remplace la plus ancienne.
    faveur(k) {
      if (!S.renait || !Object.hasOwn(T.faveur, k)) return;
      if (M.nbFaveurs() < 2) { S.faveur = k; return; }
      if (S.faveur === k) { S.faveur = S.faveur2; S.faveur2 = null; }
      else if (S.faveur2 === k) S.faveur2 = null;
      else if (!S.faveur) S.faveur = k;
      else { if (S.faveur2) S.faveur = S.faveur2; S.faveur2 = k; }
    },
    // Au début d'une vie seulement : sinon il faudrait tout déplacer avant chaque Éveil pour bien jouer.
    redistribue() {
      const n = M.placees();
      if (!n || !M.debutVie() || M.occupe()) return emet('refus');
      S.talents = {};
      S.eclats += n;
      S.equipe.length = Math.min(S.equipe.length, M.places());
      R.vie = Math.min(R.vie, M.vieMax());
      emet('redistribue', n);
    },
    // Le Vœu : au début d'une vie seulement. On peut y renoncer à tout moment, sans pouvoir le reprendre.
    voeu(k) {
      if (k !== null && !(M.voeuLibre() && VOEUX.some((v) => v.k === k))) return;
      const plein = R.vie >= M.vieMax();
      S.voeu = k;
      R.vie = plein ? M.vieMax() : Math.min(R.vie, M.vieMax());
    },
    repart() { if (S.faveur) { S.renait = 0; S.equipe.length = Math.min(S.equipe.length, M.places()); } },
    // Choix automatique d'une espèce : 'ame', 'absorbe' ou null (demander).
    regleAme(id, v) { if (v) S.reglages.ames[id] = v; else delete S.reglages.ames[id]; },
    // « Toujours » : vaut pour l'âme en cours et les suivantes de la même espèce.
    toujours(v) {
      const a = R.choix;
      if (!a) return;
      A.regleAme(a.id, v);
      a.main = false;
      emet('toujours', { id: a.id, v });
      if (v === 'ame') prendAme(); else A.absorbe();
    },
    absorbe() { if (R.choix) { absorbeAme(R.choix); finChoix(); } },
    range() {
      if (!R.choix) return;
      rangeAme(R.choix.id, R.choix.corrompu);
      emet('range');
      finChoix();
    },
    // Reprendre une âme de la réserve (le combat attend).
    sort(i) {
      if (M.occupe() || R.phase === 'repli' || !S.ames[i]) return;
      R.choix = { ...lisAme(S.ames.splice(i, 1)[0]), essais: T.essais, t: T.attenteChoix, main: true }; // sortie à la main : on te demande
      emet('choix', R.choix);
    },
  };

  const siege = creerSiege({ S, R, M, T, rng, emet, xpOmbre });
  Object.assign(M, { siege: siege.info, siegeOuvert: () => !S.chasse && siege.ouvert(), dpsArmee: siege.dpsArmee, vieArmee: siege.vieArmee });
  Object.assign(A, { siege: siege.commence, siegeTape: siege.tape, assaut: siege.assaut, siegeQuitte: siege.quitte });

  const chasse = creerChasse({ S, R, M, emet, enTour });
  M.chasse = chasse;
  A.chasse = chasse.pars;

  const palais = creerPalais({ S, M, tal, rng, emet, xpOmbre, horloge });
  M.palais = palais;
  Object.assign(A, { pose: palais.pose, caresse: palais.caresse });
  const duel = creerDuel({ S, R, M, rng, emet });
  Object.assign(M, { duelOuvert: duel.ouvert, gardiens: duel.gardiens, gardienVaincu: duel.vaincu, duelRang: duel.rangMax });
  Object.assign(A, { duel: duel.commence, duelTouche: duel.touche, duelEsquive: duel.esquive, duelQuitte: duel.quitte });

  const eclatsRecord = () => (S.meilleur < T.eveil.portail ? 0 : ((S.meilleur - T.eveil.base) / T.eveil.pas) ** T.eveil.puissance);
  quetes = creerQuetes({ S, M, rng, emet, horloge, rangeAme, eclatsRecord });
  Object.assign(M, { quetes, portailTour: T.tour.portail });
  Object.assign(A, { prendQuete: quetes.prend, changeQuete: quetes.change, ouvreCoffre: quetes.ouvre });
  guilde = creerGuilde({ S, rng, emet });
  M.guilde = guilde;
  Object.assign(A, { recrute: guilde.recrute, examen: guilde.examen });
  dj = creerDonjon({ S, R, M, rng, emet, horloge, combat, blesse, eclatsRecord });
  Object.assign(A, dj.A);
  let jourT = 0;

  function maj(dt) {
    if (S.benie > 0) S.benie = Math.max(0, S.benie - dt / M.vitesse()); // en temps vrai, et seulement quand on joue
    if ((jourT -= dt) <= 0) { jourT = 1; quetes.jour(); }
    if (R.duel) return duel.maj(dt);
    if (R.siege) return siege.maj(dt); // l'aventure attend
    if (!R.donjon) achatAuto(dt);
    if ((planT -= dt) <= 0) { planT = 1; plan.suis(); } // les éclats viennent aussi des gardiens, des quêtes et de la Tour
    if (R.suite > 0 && R.phase === 'combat' && R.ennemi && (R.suite -= dt) <= 0) { // l'arme de réserve prend la suite ; elle attend l'ennemi suivant s'il le faut
      const id = M.reserve();
      if (id && R.ennemi.regle !== 'silence') { emet('reserve', id); blesse(M.technique() * T.reserve.part * Math.min(1, M.multArme(id) / M.multArme(S.arme)), { crit: true, technique: true, reserve: id }); if (R.phase !== 'combat') return; }
    }
    R.tapeT -= dt;
    if (R.choix) {
      if (R.choix.pause > 0) R.choix.pause -= dt;
      const v = M.auto();
      if (v) { // le temps de voir l'âme, puis elle est prise ou absorbée
        R.choix.auto = (R.choix.auto ?? T.autoAme) - dt;
        if (R.choix.auto <= 0 && !(R.choix.pause > 0)) { if (v === 'ame') prendAme(); else A.absorbe(); }
        return;
      }
      R.choix.t -= dt;
      if (R.choix.t <= 0) A.range();
      return;
    }
    if (R.rencontre) {
      const v = M.autoRencontre();
      if (v !== null) { // le temps de voir ce que c'est
        R.rencontre.auto = (R.rencontre.auto ?? T.autoAme) - dt;
        if (R.rencontre.auto <= 0) A.repond(v);
        return;
      }
      R.rencontre.t -= dt;
      if (R.rencontre.t <= 0) A.repond(-1);
      return;
    }
    if (R.phase === 'marche') {
      R.t -= dt;
      if (R.t <= 0) { if (R.evt && R.bossOk && R.vague >= Math.min(R.evt.vague, M.vagues() - 1) && R.vague < M.vagues()) rencontre(R.evt.type); else apparait(); }
      return;
    }
    if (R.phase === 'repli') {
      R.t -= dt;
      if (R.t <= 0) finRepli();
      return;
    }
    if (R.phase !== 'combat') return;
    avanceMesure(dt);
    if (R.donjon) { dj.maj(dt); if (R.phase !== 'combat') return; }
    if (R.brule > 0 && (R.bruleT -= dt) <= 0) { // la brûlure du Brasier : deux morsures par seconde
      R.bruleT = 0.5;
      const i = S.equipe.indexOf('brasier'); const n = Math.min(R.brule, Math.max(R.brule * (0.5 / T.mythe.bruleT), R.ennemi.max * 1e-4));
      R.brule -= n;
      if (i >= 0) blesse(n, { ombre: i, brule: true });
      if (R.phase !== 'combat') return;
    }
    if (dieu('aurore')) R.vie = Math.min(M.vieMax(), R.vie + M.vieMax() * T.mythe.soin * dt);
    pieges(dt);
    if (R.phase !== 'combat') return;
    const g = R.piege;
    const seul = R.ennemi.special === 'rival' || g?.k === 'duel' || R.ennemi.regle === 'seul'; // les ombres regardent
    const e0 = R.ennemi;
    if (e0.temps !== undefined && (e0.temps -= dt) <= 0) { e0.temps = 0; repli(); return; }
    if (e0.regle === 'soin') e0.vie = Math.min(e0.max, e0.vie + e0.max * T.tour.soin * dt);
    const ciel = mto();
    if ((ciel === 'orage' || ciel === 'cendres') && (R.ciel -= dt) <= 0) {
      const chef = e0.boss || e0.elite ? 1 : 0;
      R.ciel = ciel === 'orage' ? T.meteo.foudre : 1;
      emet('ciel', ciel);
      blesse(e0.max * T.meteo[ciel === 'orage' ? 'eclair' : 'braise'][chef], { ciel });
      if (R.phase !== 'combat') return;
    }
    const mal = M.malediction()?.k;
    R.lumiere -= dt;
    const f = R.foudre;
    f.t -= dt;
    if (mal !== 'tempete') f.i = -1;
    else if (f.t <= 0) {
      if (f.i < 0 && S.equipe.length) { f.i = Math.floor(rng.next() * S.equipe.length); f.t = T.mal.sommeil; emet('foudre', f.i); } else { f.i = -1; f.t = T.mal.foudre; }
    }
    // Héros
    const duree = 1 / M.cadence();
    R.attH -= dt;
    if (R.attH <= 0) {
      R.attH += duree;
      R.combo = (R.combo + 1) % 3;
      R.impact = duree * 0.36;
      emet('frappe', { duree: duree * 0.95, combo: R.combo });
    }
    if (R.impact > 0) {
      R.impact -= dt;
      if (R.impact <= 0) {
        R.charge = Math.min(1, R.charge + T.chargeCoup * (1 + tal('charge') + rel('charge') + pv('charge') + gu('runes')));
        const crit = rng.chance(M.crit());
        if (mal === 'nuit' && R.lumiere <= 0 && rng.chance(T.mal.rate)) emet('rateCoup');
        else blesse(M.attaque() * M.elan() * rng.range(0.9, 1.1) * (crit ? M.critDegats() : 1) * (R.piege?.k === 'duel' ? T.piege.duel : 1), { crit });
        if (R.donjon) { dj.coup(crit); if (R.phase !== 'combat') return; }
        if (crit && mal === 'ronces' && R.phase === 'combat') R.vie = Math.max(1, R.vie - M.vieMax() * T.mal.ronces);
      }
    }
    // Ombres
    for (let i = 0; i < S.equipe.length && R.ennemi && !seul; i++) {
      if ((R.piege?.cible === i && R.piege.k === 'cocon') || (mal === 'tempete' && f.i === i) || (R.ennemi.regle === 'duo' && i > 1)) continue;
      R.coupsOmbres[i] -= dt;
      if (R.coupsOmbres[i] <= 0) {
        const id = S.equipe[i];
        const crit = rng.chance(ESP[id].crit + pv('critO'));
        R.coupsOmbres[i] += 1 / ESP[id].vit;
        if (R.piege?.cible === i) { // volée : elle frappe le héros
          emet('coupVole', i);
          prendCoup(M.vieMax() * T.piege.vol * (1 - tal('sangfroid')));
          if (R.phase !== 'combat') return;
          continue;
        }
        emet('coupOmbre', i);
        blesse(M.degatOmbre(id) * rng.range(0.9, 1.1) * (crit ? M.critDegats() : 1), { ombre: i, crit });
        if (pv('double') && rng.chance(pv('double'))) blesse(M.degatOmbre(id) * rng.range(0.9, 1.1), { ombre: i, crit: false });
        if (i === 0 && tal('jumelle')) blesse(M.degatOmbre(id) * rng.range(0.9, 1.1), { ombre: i, crit: false });
      }
    }
    // Ennemi
    if (!R.ennemi || R.phase !== 'combat') return;
    R.attE -= dt;
    if (R.attE <= 0) {
      R.attE += R.ennemi.boss ? 1.5 : 1.8;
      const n = R.ennemi.att * rng.range(0.85, 1.15) * (ciel === 'eclipse' ? T.meteo.rage : 1);
      if (mal === 'sang') R.ennemi.vie = Math.min(R.ennemi.max, R.ennemi.vie + R.ennemi.max * T.mal.sang);
      prendCoup(n * (1 - tal('garde')));
      if (pv('epines') && R.phase === 'combat') blesse(M.attaque() * pv('epines'), { epines: true });
      if (tal('epines')) blesse(M.attaque() * tal('epines'), { epines: true });
    }
  }

  // Or gagné pendant l'absence : seulement des monstres ordinaires du portail en cours.
  function absence(secondes) {
    chasse.rentre(true);
    const s = Math.min(secondes, T.absence.max);
    const avant = Object.fromEntries(Object.entries(S.ombres).map(([id, o]) => [id, o.niv]));
    const benie = S.benie; S.benie = 0; // la bénédiction attend le retour
    const n = Math.floor(s * M.rythme() * (T.absence.part + tal('dormeur')));
    S.benie = benie;
    const or = n * M.orMonstre() * M.multOr() * (1 + gu('marchande'));
    S.or += or;
    guilde.travaille(n);
    for (const id of S.equipe) xpOmbre(id, n * M.xpMonstre(null));
    palais.repos(n * M.xpMonstre(null));
    const montees = Object.keys(avant).filter((id) => ESP[id] && S.ombres[id].niv > avant[id]).map((id) => ({ id, de: avant[id], a: S.ombres[id].niv })).sort((x, z) => z.a - z.de - x.a + x.de);
    const l = S.equipe.length ? S.equipe : Object.keys(S.ombres).filter((id) => ESP[id]);
    let cadeau = null;
    if (secondes >= T.surpriseRetour.apres && l.length) {
      const c = T.surpriseRetour;
      const k = rng.pick(['or', 'essence', 'benie']);
      const v = k === 'or' ? Math.ceil(or * c.or) : k === 'essence' ? Math.floor(c.essence[0] + S.meilleur * c.essence[1]) : c.benie;
      if (k === 'or') S.or += v; else if (k === 'essence') S.essence += v; else S.benie = Math.max(S.benie, Math.min(T.expe.benir[2] * 60, S.benie + v * 60));
      cadeau = { id: rng.pick(l), k, v };
    }
    return { s, n, or, montees, cadeau };
  }

  return { S, R, M, A, maj, absence };
}

const SUF = ['', 'k', 'M', 'Md', 'T'];
for (const a of 'abcd') for (const z of 'abcdefghijklmnopqrstuvwxyz') SUF.push(a + z);
export function court(n) {
  if (n < 1000) return String(Math.floor(n));
  let i = 0;
  while (n >= 1000 && i < SUF.length - 1) { n /= 1000; i++; }
  return (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : String(Math.floor(n))).replace('.', ',') + SUF[i];
}
