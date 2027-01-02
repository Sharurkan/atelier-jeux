// Passer d’un écran à l’autre : menu, expéditions, tris, tout ce qu’un bouton déclenche hors combat.
import { juice } from '@kit/index.js';
import { son } from './sons.js';
import { LIEUX, ESP, MYTHES, TALENTS, ESPECES, ARMES, ELEMENTS } from './donnees.js';
import { creerVersion } from './version.js';
import { TUNING as REGLES, court } from './logique.js';
import { game, R, M, S, A, PAL, sauver } from './etat.js';
import { emet } from './reglages.js';
import { queteAttend, guildeAttend, cadeauPret } from './suivi.js';
import { salle_, hall, cartes, arene, journal } from './lieux.js';

// ---------- Boutons : une liste refaite à chaque pas, lue par le doigt, le clavier et le dessin ----------
export const ONGLETS = ['Héros', 'Armes', 'Troupe', 'Tenues'];
export const LIGNES = [['force', 'Force', 'Attaque'], ['vita', 'Vitalité', 'Vie'], ['agi', 'Agilité', 'Coups par seconde'], ['crit', 'Instinct', 'Coup critique']];
// Les écrans pleins couvrent l'icône maison.
export const couvre = () => document.body.classList.toggle('fiche', !!(game.stats || game.eveil || game.reveil || game.ecran || R.duel));
export function ouvreStats(v) { game.stats = v; couvre(); }
export function ouvreEveil(v) { game.eveil = v; game.curseur = null; couvre(); } // null, 'arbre', 'renait', 'plan' ou 'confirme'
export function ouvreEcran(v) { // null, 'equipes', 'expe', 'tour' ou 'siege'
  game.ecran = v;
  game.curseur = null;
  game.butin = null;
  game.versTour = false;
  if (v !== 'tour') game.tourRes = null;
  if (v === 'quetes') M.quetes.jour();
  game.butinCoffre = game.prise = null;
  if (v !== 'siege') game.siegeRes = null;
  if (v === 'palais') salle_.ouvre();
  if (v === 'guilde') hall.ouvre();
  if (['carte', 'fiche', 'album', 'heros', 'fresque', 'comparer', 'trouver', 'arme', 'jour', 'horizon'].includes(v)) cartes.ouvre();
  if (v === 'heros') game.pose = S.tenue;
  game.feuille = 0;
  game.album = false;
  game.aide = null;
  game.tiroir = false;
  if (v !== 'duel') game.duelRes = null;
  else if (!game.duelRes) arene.ouvre();
  if (v === 'expe') { game.butins = []; game.plan = LIEUX.map((_, l) => ({ h: S.relances[l]?.h ?? 1, ids: [null, null, null] })); game.pageExpe = S.missions.findIndex((m, l) => m && M.reste(l) <= 0) > 2 ? 1 : 0; LIEUX.forEach((_, l) => propose(l)); }
  couvre();
}
// Ombres au repos, disponibles pour une expédition, les plus utiles d'abord.
const libres = (l) => Object.keys(S.ombres).filter((id) => !S.equipe.includes(id) && !M.enMission(id) && !game.plan.some((p) => p.ids.includes(id))).sort((a, z) => !!ESP[a].mythe - !!ESP[z].mythe || M.force([z], l) - M.force([a], l)); // un dieu ne part qu'en dernier
export function propose(l) { if (!S.missions[l] && M.lieuOuvert(l)) { game.plan[l].ids = [null, null, null]; const v = libres(l); game.plan[l].ids = [0, 1, 2].map((i) => v[i] ?? null); } }
export function change(l, i) { // passe à l'ombre libre suivante, puis à une place vide
  game.butin = null;
  const p = game.plan[l];
  const avant = p.ids[i];
  p.ids[i] = null;
  const v = libres(l);
  p.ids[i] = avant ? v[v.indexOf(avant) + 1] ?? null : v[0] ?? null;
  son('clic');
}
/** Une ombre manquante : où la trouver. « d’où » : l'écran où revenir. */
/** Une arme manquante : quel boss la donne. « d » : l'écran où revenir. */
export function vise(id, d) { ouvreEcran('arme'); game.cherche = id; game.albumAvant = d; son('clic'); }
export function trouve(id, d) { ouvreEcran('trouver'); game.cherche = id; game.albumAvant = d; son('clic'); }
/** Face à face : l'autre est par défaut la moins forte de l'équipe, sinon la meilleure du reste. */
export function compare(id) {
  const force = (x) => M.dpsOmbre(x);
  const dans = S.equipe.filter((x) => x !== id && ESP[x]).sort((a, z) => force(a) - force(z));
  const autre = (!S.equipe.includes(id) && dans[0]) || cartes.suite().filter((x) => x !== id).sort((a, z) => S.equipe.includes(a) - S.equipe.includes(z) || force(z) - force(a))[0];
  if (!autre) return emet('refus');
  const al = game.album;
  ouvreEcran('comparer');
  game.ombre = id; game.autre = autre; game.albumAvant = al;
  son('clic');
}
/** Un seul bouton : prend tout ce qui est rentré, et renvoie les mêmes ombres. Sans rien à prendre, envoie les équipes proposées. */
export function toutEnvoyer(seules = false) {
  const pris = [];
  for (let l = 0; l < LIEUX.length; l++) if (S.missions[l] && M.reste(l) <= 0) { A.rentre(l); pris.push(game.butin); }
  for (let l = 0; l < LIEUX.length; l++) if (M.lieuOuvert(l) && !S.missions[l] && (!seules || pris.some((q) => q.l === l)) && !A.relance(l)) { propose(l); const ids = game.plan[l].ids.filter(Boolean); if (ids.length) A.part(l, game.plan[l].h, ids); }
  game.butins = pris;
}
export const nbVides = () => S.missions.filter((m, l) => !m && M.lieuOuvert(l)).length;
export const missionPrete = () => S.missions.some((m, l) => m && M.reste(l) <= 0);
export const eveilVisible = () => S.eveils > 0 || S.meilleur >= 15;
// À dépenser ou à faire : pastille sur le bouton.
export const eveilUtile = () => S.renait > 0 || (!S.eveils && M.eclats() > 0) || Object.keys(TALENTS).some((id) => M.ouvert(id) && M.prixTalent(id) !== null && M.prixTalent(id) <= S.eclats);
// Le menu : les lieux ouverts, puis tout ce qui se récupère d'un coup.
export const version = creerVersion();
export const DEMI = ['carte', 'album', 'journal', 'chasseur']; // à regarder : deux par ligne, sous les lieux
export const MENU = [
  { id: 'quetes', nom: 'Quêtes', ouvert: () => M.quetes.ouvertes(), point: () => queteAttend, aide: () => (queteAttend ? 'Une récompense est prête' : 'Trois quêtes et un coffre par jour') },
  { id: 'guilde', nom: 'Guilde', ouvert: () => M.guilde.ouverte(), point: () => guildeAttend, aide: () => (guildeAttend ? 'On t’attend à la guilde' : `Niveau ${M.guilde.niveau()}`) },
  { id: 'palais', nom: 'Refuge', ouvert: () => M.palais.ouvert(), point: () => cadeauPret, aide: () => (cadeauPret ? 'Tes compagnons ont un cadeau pour toi' : 'Tes compagnons s’y reposent') },
  { id: 'tour', nom: 'La Tour', ouvert: () => S.meilleur >= REGLES.tour.portail, point: () => !S.tour && !S.vus.includes('tour'), aide: () => `Étage ${Math.min(REGLES.tour.etages, S.tour + 1)} à tenter` },
  { id: 'donjon', nom: 'Donjon', ouvert: () => M.donjonOuvert(), point: () => !S.donjon.descentes && !S.vus.includes('donjon'), aide: () => 'Dix salles à la suite' },
  { id: 'duel', nom: 'Duels', ouvert: () => M.duelOuvert(), point: () => !Object.keys(S.duels).length && !S.vus.includes('duel'), aide: () => 'Toi seul contre un gardien' },
  { id: 'carte', nom: 'Carte des mondes', ouvert: () => true, point: () => false, aide: () => `Portail ${S.portail}, record ${Math.max(S.meilleur, S.portail)}` },
  { id: 'album', nom: 'Bestiaire', ouvert: () => Object.keys(S.ombres).length > 0, point: () => false, aide: () => `${[...ESPECES.map((e) => e.id), ...MYTHES].filter((id) => S.ombres[id]).length} / ${ESPECES.length + MYTHES.length} cartes` },
  { id: 'journal', nom: 'Journal', ouvert: () => true, point: () => false, aide: () => 'Et ta journée' },
  { id: 'chasseur', nom: 'Livret de dompteur', ouvert: () => true, point: () => false, aide: () => journal.titre() },
  { id: 'siege', nom: 'Siège', ouvert: () => !R.ennemi?.special && M.siegeOuvert(), point: () => true, aide: () => 'Toute ton armée est attendue' },
];
// Ce qui arrive ensuite : le prochain lieu à ouvrir ou le prochain monde.
const JALONS = [[3, 'les Quêtes s’ouvrent'], [6, 'les Duels s’ouvrent'], [REGLES.tour.portail, 'la Tour s’ouvre'], [9, 'le Refuge s’ouvre'], [10, 'la Guilde s’ouvre'], [12, 'le Donjon s’ouvre'], [REGLES.eveil.portail, 'l’Éveil t’attend']];
const objectif = { portail: -1, meilleur: -1, texte: '' };
export function prochain() {
  if (objectif.portail === S.portail && objectif.meilleur === S.meilleur) return objectif.texte;
  objectif.portail = S.portail;
  objectif.meilleur = S.meilleur;
  const p = Math.floor((S.portail - 1) / 5) * 5 + 6;
  const j = JALONS.find(([n]) => n > S.meilleur && n > S.portail && n <= p);
  return (objectif.texte = j ? `Portail ${j[0]} : ${j[1]}` : p > S.meilleur && p <= 30 ? `Portail ${p} : un nouveau monde` : `Portail ${p} : ${M.monde(p).nom}`);
}
export const cadeaux = () => (M.palais.ouvert() ? Object.keys(S.ombres).filter((id) => M.palais.cadeau(id)) : []);
const quetesPretes = () => (M.quetes.ouvertes() ? S.quetes.liste.filter((q) => M.quetes.finie(q) && !q.prise).length : 0);
// Tout ranger : les marques « Nouveau » et les points des lieux jamais essayés. Les récompenses à prendre gardent leur point.
const JAMAIS = ['tour', 'donjon', 'duel'];
const aVoir = () => MENU.filter((q) => JAMAIS.includes(q.id) && q.ouvert() && q.point());
export const nbMarques = () => S.neufs.length + aVoir().length + Math.max(0, S.ames.length - S.amesVues);
export function toutVu() { S.vus.push(...aVoir().map((q) => q.id)); S.neufs.length = 0; S.amesVues = S.ames.length; son('valide'); sauver(); }
export const nbPrets = () => quetesPretes() + S.quetes.prets + cadeaux().length + S.missions.filter((m, l) => m && M.reste(l) <= 0).length;
/** Prend tout d'un coup. Les annonces de chaque récompense se taisent : un seul écran les résume. */
export function recupere() {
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
      [S.ames.length - avant.ames, (x) => `+${x} lien${x > 1 ? 's' : ''} à apprivoiser`, '#8ff0e4'], [S.armes[S.arme].et - avant.et, (x) => `+${x} étoile${x > 1 ? 's' : ''} pour ton arme`, '#ffffff']].filter(([x]) => x > 0).map(([x, f, c]) => [f(x), c]),
  };
  juice.flash(PAL.secondary, 0.3, 0.4);
  son('tresor');
  sauver();
}
// Ombres rangées par rareté : une ligne chacune, les légendaires en premier et en plus grand.
const RANGEES = [2, 1, 0].map((n, i) => ({ y: [648, 700, 741][i], h: [50, 39, 39][i], liste: ESPECES.filter((e) => e.rar === n) }));
// Autres rangements : par niveau, ou par élément en commençant par celui que ce monde craint. Fixé à l'ouverture de l'onglet, pour que rien ne bouge sous le doigt.
export const TRIS = ['Rareté', 'Niveau', 'Élément'];
// Les armes : par rang, par force, ou par étoiles. L'ordre est refait seulement en changeant de tri, d'onglet ou à une nouvelle arme : rien ne bouge sous le doigt.
export const TRIS_ARMES = ['Rang', 'Force', 'Étoiles'];
export const triArme = { cle: '', l: ARMES };
export function armesRangees() {
  const v = S.reglages.triArme || 0;
  if (!v) return ARMES;
  const cle = `${v}|${Object.keys(S.armes).length}|${triArme.tour}`;
  if (cle === triArme.cle) return triArme.l;
  triArme.cle = cle;
  const note = (a) => (!S.armes[a.id] ? -1 : v === 1 ? M.multArme(a.id) : S.armes[a.id].et * 1000 + a.rang);
  return (triArme.l = [...ARMES].sort((a, z) => note(z) - note(a) || a.rang - z.rang));
}
export const tri = { cle: '', l: RANGEES };
export function rangees() {
  const v = S.reglages.tri;
  const dieux = S.meilleur >= 150 || MYTHES.some((id) => S.ombres[id]); // les dieux rejoignent la grille quand leur premier portail approche : huit cases par ligne
  if (!v && !dieux) return RANGEES;
  const cle = `${v}|${dieux}|${Object.keys(S.ombres).length}|${S.portail}`;
  if (cle === tri.cle) return tri.l;
  tri.cle = cle;
  const els = Object.keys(ELEMENTS);
  const f = M.monde().faible;
  const place = (e) => (e.el === f ? -1 : els.indexOf(e.el));
  const l = [...(dieux ? MYTHES.map((id) => ESP[id]) : []), ...ESPECES].sort((a, z) => (!v ? 0 : !!S.ombres[z.id] - !!S.ombres[a.id]) || (!v ? 0 : v === 1 ? (S.ombres[z.id]?.niv ?? 0) - (S.ombres[a.id]?.niv ?? 0) : place(a) - place(z)) || z.rar - a.rar);
  if (dieux) return (tri.l = [0, 1, 2].map((i) => ({ y: 648 + i * 44, h: 41, serre: true, liste: l.slice(i * 8, i * 8 + 8) })));
  return (tri.l = RANGEES.map(({ y, h }, i) => ({ y, h, liste: l.slice(i * 6, i * 6 + 6) })));
}
