// Les quêtes du Système : trois par jour (facile, moyenne, longue), puis un coffre. Rien à perdre si un jour saute.
import { ESP, MONDES } from './donnees.js';

export const QUETES = {
  portail: 3, // elles commencent une fois ce portail atteint
  or: 60, essence: [0, 2, 4], // récompense par difficulté (or : en monstres du portail en cours)
  coffre: { eclats: 2, part: 0.05, or: 300, essence: 5, dore: 7, jackpot: 5 }, // part : éclats en proportion d'un Éveil au record ; dore : un coffre sur 7
  surprises: [['etoile', 0.5], ['ame', 0.3], ['corrompue', 0.15], ['jackpot', 0.05]],
};
export const DIFFICULTES = ['Facile', 'Moyenne', 'Longue'];
const s = (n) => (n > 1 ? 's' : '');
// buts : [facile, moyenne, longue], null si la quête n'existe pas à ce niveau. ouvert : jamais une chose pas encore débloquée.
const toujours = () => true;
export const TYPES = {
  monstres: { nom: (n) => `Vaincs ${n} monstres`, buts: [100, 300, 800], ouvert: toujours },
  boss: { nom: (n) => `Vaincs ${n} boss de portail`, buts: [3, 6, 12], ouvert: toujours },
  critiques: { nom: (n) => `Porte ${n} coups critiques`, buts: [100, 300, 1000], ouvert: toujours },
  niveaux: { nom: (n) => `Gagne ${n} niveaux d’amélioration`, buts: [10, 25, 60], ouvert: toujours },
  forge: { nom: (n) => `Forge ton arme ${n} fois`, buts: [5, 12, 25], ouvert: toujours },
  ames: { nom: (n) => `Apprivoise ou libère ${n} monstres`, buts: [3, 6, 12], ouvert: toujours },
  technique: { nom: (n) => `Lance ta technique ${n} fois`, buts: [5, 15, null], ouvert: toujours },
  tapes: { nom: (n) => `Frappe ${n} fois du doigt`, buts: [50, 150, null], ouvert: toujours },
  rencontres: { nom: (n) => `Fais ${n} rencontre${s(n)}`, buts: [1, 2, null], ouvert: (S) => S.meilleur > 4 },
  expe: { nom: (n) => `Envoie ${n} expédition${s(n)}`, buts: [1, 2, null], ouvert: (S) => Object.keys(S.ombres).length > S.equipe.length + 1 },
  tour: { nom: (n) => `Tente ${n} étage${s(n)} de la Tour`, buts: [1, 3, 8], ouvert: (S, M) => S.tour < 490 && S.meilleur >= M.portailTour },
  duel: { nom: (n) => `Gagne ${n} duel${s(n)}`, buts: [1, 2, null], ouvert: (S, M) => M.duelOuvert() },
  palais: { nom: (n) => `Caresse ${n} compagnon${s(n)} au refuge`, buts: [2, null, null], ouvert: (S, M) => M.palais.ouvert() && M.palais.reposent().length > 0 },
  donjon: { nom: () => 'Fais une descente au donjon', buts: [null, 1, null], ouvert: (S, M) => M.donjonOuvert() },
  siege: { nom: () => 'Livre un siège', buts: [null, 1, null], ouvert: (S, M) => M.siegeOuvert() },
};
const deux = (n) => String(n).padStart(2, '0');
const jourDe = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`; };
const entier = (x) => Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0;
export const quetesNeuves = () => ({ jour: '', liste: [], prets: 0, ouverts: 0, change: false, garde: false });

export function creerQuetes({ S, M, rng, emet, horloge, rangeAme, eclatsRecord }) {
  // Partie ancienne ou abîmée : on repart d'une liste vide.
  const lu = S.quetes ?? {};
  const Q = S.quetes = { ...quetesNeuves(), jour: String(lu.jour ?? ''), prets: entier(lu.prets), ouverts: entier(lu.ouverts), change: !!lu.change, garde: !!lu.garde };
  const liste = Array.isArray(lu.liste) ? lu.liste : [];
  if (liste.length === 3 && liste.every((q, i) => TYPES[q?.k]?.buts[i])) Q.liste = liste.map((q, i) => ({ k: q.k, but: TYPES[q.k].buts[i], fait: Math.min(entier(q.fait), TYPES[q.k].buts[i]), prise: !!q.prise }));
  else Q.jour = '';

  const finie = (q) => q.fait >= q.but;
  const ouvertes = () => S.meilleur >= QUETES.portail;
  const or = () => M.orMonstre() * M.multOr();
  const gain = (i) => (i ? { essence: QUETES.essence[i] } : { or: QUETES.or * or() });
  const nouvelle = (i, sauf) => { const k = rng.pick(Object.keys(TYPES).filter((x) => TYPES[x].buts[i] && !sauf.includes(x) && TYPES[x].ouvert(S, M))); return { k, but: TYPES[k].buts[i], fait: 0, prise: false }; };
  const donne = (g) => { if (g.or) S.or += g.or; if (g.essence) S.essence += g.essence; };

  /** À appeler souvent : change les quêtes quand la date change. */
  function jour() {
    if (!ouvertes()) return;
    const j = jourDe(horloge());
    if (j === Q.jour && !(Q.garde && Q.liste.every((q) => q.prise))) return; // celles d'hier finies et prises : place à celles d'aujourd'hui
    if (Q.liste.length && j < Q.jour) { Q.jour = j; return; } // horloge reculée : on garde les quêtes en cours
    if (Q.liste.length && !Q.garde && !Q.liste.every(finie)) { Q.garde = true; Q.jour = j; Q.change = false; return; } // pas finies : elles attendent un jour de plus
    Q.garde = false;
    Q.liste.forEach((q, i) => { if (finie(q) && !q.prise) donne(gain(i)); }); // gagnée hier, jamais prise : versée
    const sauf = Q.liste.map((q) => q.k); // pas les mêmes que la veille
    Q.liste = [];
    for (let i = 0; i < 3; i++) Q.liste.push(nouvelle(i, [...sauf, ...Q.liste.map((q) => q.k)]));
    Q.jour = j;
    Q.change = false;
    emet('quetes');
  }
  function plus(k, n = 1) {
    for (let i = 0; i < Q.liste.length; i++) {
      const q = Q.liste[i];
      if (q.k !== k || finie(q)) continue;
      q.fait = Math.min(q.but, q.fait + n);
      if (!finie(q)) continue;
      const tout = Q.liste.every(finie);
      if (tout) Q.prets++;
      emet('queteFinie', { i, tout });
    }
  }
  /** Écoute le jeu : chaque règle annonce déjà ce qui se passe. */
  function note(k, d) {
    if (!Q.liste.length) return;
    if (k === 'degats') { if (d.tape) plus('tapes'); else if (d.crit && !d.technique) plus('critiques'); return; }
    if (k === 'mort') { plus('monstres'); if ((d.e.boss || d.e.elite) && !d.e.special) plus('boss'); }
    if (k === 'niveaux') { plus('niveaux', d.n); if (d.k === 'arme') plus('forge', d.n); }
    if (k === 'nourrit' || k === 'corrompt' || k === 'absorbe' || k === 'leve') plus('ames');
    if (k === 'technique') plus('technique');
    if (k === 'rencontre') plus('rencontres');
    if (k === 'part') plus('expe');
    if (k === 'tourGagne' || (k === 'repli' && d?.special === 'tour')) plus('tour');
    if (k === 'duelFini' && d.gagne) plus('duel');
    if (k === 'palaisCaresse') plus('palais');
    if (k === 'donjonFini') plus('donjon');
    if (k === 'siegeGagne' || k === 'siegePerdu') plus('siege');
  }

  function prend(i) {
    const q = Q.liste[i];
    if (!q || q.prise || !finie(q)) return emet('refus');
    q.prise = true;
    const g = gain(i);
    donne(g);
    emet('quetePrise', { i, ...g });
  }
  /** Une fois par jour : remplacer une quête pas finie. */
  function change(i) {
    const q = Q.liste[i];
    if (!q || Q.change || finie(q)) return emet('refus');
    Q.change = true;
    Q.liste[i] = nouvelle(i, Q.liste.map((x) => x.k));
    emet('queteChangee', i);
  }
  const visites = () => MONDES.slice(0, Math.max(1, Math.min(MONDES.length, Math.ceil((S.meilleur - 1) / 5))));
  /** Gardien d'un monde déjà visité, d'abord un que tu n'as pas (ou pas encore corrompu). */
  function gardien(corrompu) {
    const tous = visites().map((m) => m.boss);
    const mieux = tous.filter((id) => (corrompu ? !S.ombres[id]?.corrompue : !S.ombres[id]) && !S.ames.some((a) => a.replace('!', '') === id));
    return rng.pick(mieux.length ? mieux : tous);
  }
  const eclats = () => Math.max(QUETES.coffre.eclats, Math.round(QUETES.coffre.part * eclatsRecord()));
  const dore = () => (Q.ouverts + 1) % QUETES.coffre.dore === 0; // le prochain
  function ouvre() {
    if (!Q.prets) return emet('refus');
    const C = QUETES.coffre;
    const d = dore();
    const x = d ? 2 : 1;
    const g = { dore: d, eclats: eclats() * x, or: C.or * or() * x, essence: C.essence * x, surprise: null, ame: null, corrompue: null };
    Q.prets--;
    Q.ouverts++;
    let r = rng.next();
    g.surprise = (QUETES.surprises.find(([, p]) => (r -= p) < 0) ?? QUETES.surprises[0])[0];
    if (g.surprise === 'etoile') { S.armes[S.arme].et += x; g.etoiles = x; }
    if (g.surprise === 'jackpot') { g.jackpot = eclats() * C.jackpot * x; S.eclats += g.jackpot; }
    if (g.surprise === 'ame') { g.ame = gardien(false); rangeAme(g.ame); }
    if (d || g.surprise === 'corrompue') { g.corrompue = gardien(true); rangeAme(g.corrompue, true); }
    S.eclats += g.eclats;
    donne(g);
    emet('coffreOuvert', g);
  }
  const reste = () => { const d = new Date(horloge()); return (new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) - d) / 1000; }; // secondes avant minuit
  const attend = () => Q.prets > 0 || Q.liste.some((q) => finie(q) && !q.prise);
  return { ouvertes, finie, gain, eclats, dore, or: () => QUETES.coffre.or * or(), reste, attend, nom: (q) => TYPES[q.k].nom(q.but), jour, note, prend, change, ouvre };
}
