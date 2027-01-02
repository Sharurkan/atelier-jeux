// Le donjon à étapes : dix salles, la vie ne remonte pas, un pouvoir à choisir après chaque combat. Rien à perdre.
// La force des monstres suit la tienne à l'entrée de chaque salle (sans les pouvoirs) : ce sont les choix qui font gagner.
import { MONDES } from './donnees.js';

export const DONJON = {
  portail: 12, salles: 10, gardien: 5,
  vie: 13, vieX: 1.2, // secondes de combat dans la première salle, puis à chaque salle
  coup: 0.01, coupX: 1.06, // part de ta vie perdue par coup
  elite: { vie: 1.7, coup: 1.25 }, garde: { vie: 1.9, coup: 1.1 }, chef: { vie: 2.7, coup: 1.15 },
  diffVie: 1.08, diffCoup: 1.05, // à chaque difficulté
  repos: 0.3, piege: 0.3, autel: 0.3,
  or: 8, tresor: 40, essence: { elite: 1, garde: 1, chef: 3 },
  eclats: { premiere: 3, jour: 2, part: 0.05 }, // victoire : première de chaque difficulté, puis une fois par jour
  rare: [0.7, 0.25, 0.05], rareElite: [0, 0.8, 0.2],
  arc: 5, eclair: 3, bonus: 3,
};
export const FAMILLES = {
  sang: { nom: 'Sang', coul: '#ff5a6e', bonus: 'Chaque ennemi vaincu rend 15 % de vie' },
  foudre: { nom: 'Foudre', coul: '#5fd0ff', bonus: 'Un éclair frappe toutes les 3 secondes' },
  ombre: { nom: 'Compagnon', coul: '#b58aff', bonus: 'Tes compagnons font +60 % de dégâts' },
  or: { nom: 'Or', coul: '#ffc65c', bonus: 'Attaque +40 %, or des salles ×2' },
};
export const RARES = ['Commun', 'Rare', 'Légendaire'];
// don : ce que chaque exemplaire ajoute. max : nombre d'exemplaires. seul : inutile sans ombre dans l'équipe.
export const POUVOIRS = [
  { id: 'soif', nom: 'Soif de sang', f: 'sang', r: 0, max: 4, don: { vol: 0.004 }, aide: 'Un coup critique rend 0,4 % de vie, une fois par seconde' },
  { id: 'peau', nom: 'Peau de fer', f: 'sang', r: 0, max: 4, don: { garde: 0.14 }, aide: 'Dégâts reçus −14 %' },
  { id: 'coeur', nom: 'Grand cœur', f: 'sang', r: 0, max: 4, don: { vie: 0.25 }, aide: 'Vie maximum +25 %' },
  { id: 'fiole', nom: 'Fiole de sang', f: 'sang', r: 0, max: 9, don: {}, soin: 0.25, aide: 'Rend 25 % de vie tout de suite' },
  { id: 'regen', nom: 'Sang vif', f: 'sang', r: 1, max: 3, don: { regen: 0.003 }, aide: 'Rend 0,3 % de vie par seconde' },
  { id: 'rage', nom: 'Rage', f: 'sang', r: 1, max: 2, don: { rage: 1 }, aide: 'Plus ta vie est basse, plus tu frappes fort (jusqu’à ×2)' },
  { id: 'epines', nom: 'Ronces', f: 'sang', r: 1, max: 3, don: { epines: 2.5 }, aide: 'Chaque coup reçu est rendu : 250 % de ton attaque' },
  { id: 'dernier', nom: 'Dernier souffle', f: 'sang', r: 2, max: 1, don: { dernier: 2 }, aide: 'Sous 30 % de vie, tes dégâts sont triplés' },
  { id: 'lame', nom: 'Lame vive', f: 'foudre', r: 0, max: 9, don: { attaque: 0.3 }, aide: 'Attaque +30 %' },
  { id: 'oeil', nom: 'Œil d’orage', f: 'foudre', r: 0, max: 5, don: { crit: 0.1 }, aide: 'Coup critique +10 %' },
  { id: 'cadence', nom: 'Vif-argent', f: 'foudre', r: 0, max: 5, don: { vitesse: 0.25 }, aide: 'Vitesse d’attaque +25 %' },
  { id: 'pile', nom: 'Condensateur', f: 'foudre', r: 1, max: 2, don: { charge: 1 }, aide: 'La technique se charge deux fois plus vite' },
  { id: 'tension', nom: 'Surtension', f: 'foudre', r: 1, max: 3, don: { technique: 0.8 }, aide: 'Dégâts de la technique +80 %' },
  { id: 'faible', nom: 'Point faible', f: 'foudre', r: 1, max: 3, don: { critD: 0.7 }, aide: 'Les coups critiques font +70 % de dégâts' },
  { id: 'arc', nom: 'Arc électrique', f: 'foudre', r: 1, max: 3, don: { arc: 4 }, aide: 'Un coup sur cinq déclenche un éclair à 400 %' },
  { id: 'tonnerre', nom: 'Tonnerre', f: 'foudre', r: 2, max: 1, don: { technique: 1, pret: 1 }, aide: 'Technique ×2, et prête au début de chaque salle' },
  { id: 'meute', nom: 'Appel de la meute', f: 'ombre', r: 0, max: 9, seul: true, don: { ombre: 0.4 }, aide: 'Dégâts des compagnons +40 %' },
  { id: 'griffes', nom: 'Griffes noires', f: 'ombre', r: 0, max: 4, seul: true, don: { critO: 0.2 }, aide: 'Coup critique des compagnons +20 %' },
  { id: 'voile', nom: 'Voile de brume', f: 'ombre', r: 0, max: 4, don: { esquive: 0.12 }, aide: '12 % de chance d’éviter un coup' },
  { id: 'double', nom: 'Frappe double', f: 'ombre', r: 1, max: 2, seul: true, don: { double: 0.5 }, aide: 'Une fois sur deux, tes compagnons frappent deux fois' },
  { id: 'lien', nom: 'Serment', f: 'ombre', r: 1, max: 2, seul: true, don: { lien: 0.15 }, aide: 'Attaque +15 % par compagnon sorti' },
  { id: 'moisson', nom: 'Moisson', f: 'ombre', r: 1, max: 2, seul: true, don: { moisson: 0.15 }, aide: 'Dégâts des compagnons +15 % par combat gagné ici' },
  { id: 'embuscade', nom: 'Embuscade', f: 'ombre', r: 1, max: 2, seul: true, don: { embuscade: 1 }, aide: 'Dégâts des compagnons ×2 pendant les 6 premières secondes' },
  { id: 'fantome', nom: 'Troupe fantôme', f: 'ombre', r: 2, max: 1, seul: true, don: { fantome: 1 }, aide: 'Un double de ton meilleur compagnon combat aussi' },
  { id: 'main', nom: 'Main d’or', f: 'or', r: 0, max: 5, don: { or: 0.8, attaque: 0.12 }, aide: 'Attaque +12 %, or des salles +80 %' },
  { id: 'bouclier', nom: 'Bouclier doré', f: 'or', r: 0, max: 4, don: { bouclier: 1 }, aide: 'Annule un coup au début de chaque salle' },
  { id: 'poing', nom: 'Poing d’or', f: 'or', r: 0, max: 3, don: { tape: 2 }, aide: 'Tes frappes au doigt font ×3' },
  { id: 'route', nom: 'Bonne route', f: 'or', r: 1, max: 2, don: { route: 0.08 }, aide: 'Chaque porte franchie rend 8 % de vie' },
  { id: 'fortune', nom: 'Fortune', f: 'or', r: 1, max: 2, don: { fortune: 0.1 }, aide: 'Attaque +10 % par combat gagné ici' },
  { id: 'etoile', nom: 'Bonne étoile', f: 'or', r: 1, max: 2, don: { chance: 1 }, aide: 'Les pouvoirs rares sortent bien plus souvent' },
  { id: 'midas', nom: 'Midas', f: 'or', r: 2, max: 1, don: { attaque: 0.7, or: 2 }, aide: 'Attaque +70 %, or des salles ×3' },
];
export const POUVOIR = Object.fromEntries(POUVOIRS.map((p) => [p.id, p]));
export const PORTES = {
  combat: { nom: 'Combat', aide: 'Un monstre, puis un pouvoir', coul: '#8f86c8', poids: 40 },
  elite: { nom: 'Champion', aide: 'Plus dur, pouvoir rare garanti', coul: '#ff6a4a', poids: 26 },
  repos: { nom: 'Repos', aide: 'Rend 30 % de vie', coul: '#46d08a', poids: 14 },
  autel: { nom: 'Autel', aide: 'Un pouvoir fort contre 30 % de ta vie', coul: '#e0405a', poids: 10 },
  tresor: { nom: 'Trésor', aide: 'Beaucoup d’or… ou une Mimique', coul: '#ffc65c', poids: 10 },
  garde: { nom: 'Gardien', aide: 'Un gardien barre la route', coul: '#ff4d74' },
  chef: { nom: 'Le Roi creux', aide: 'Le maître du donjon', coul: '#c04dff' },
};
const jourDe = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

export function creerDonjon({ S, R, M, rng, emet, horloge, combat, blesse, eclatsRecord }) {
  const n0 = S.donjon ?? {};
  const entier = (x) => (Number.isFinite(x) && x > 0 ? Math.floor(x) : 0);
  S.donjon = { max: entier(n0.max), jour: String(n0.jour ?? ''), descentes: entier(n0.descentes) };
  let nu = false; // vrai : on mesure la force sans les pouvoirs
  const D = () => R.donjon;
  /** Somme d'un effet sur tous les pouvoirs pris. */
  function pv(k) {
    const d = R.donjon;
    if (!d || nu) return 0;
    return d.dons[k] ?? 0;
  }
  function recompte() { // une seule fois par changement, pas à chaque image
    const d = D();
    d.dons = {};
    d.fam = { sang: 0, foudre: 0, ombre: 0, or: 0 };
    for (const [id, n] of Object.entries(d.pouvoirs)) {
      const actif = n - (d.scelle === id ? 1 : 0);
      d.fam[POUVOIR[id].f] += n;
      for (const [k, v] of Object.entries(POUVOIR[id].don)) d.dons[k] = (d.dons[k] ?? 0) + v * actif;
    }
  }
  const fam = (f) => !!R.donjon && !nu && R.donjon.fam[f] >= DONJON.bonus;
  const bas = () => (R.donjon ? 1 - Math.max(0, R.vie / M.vieMax()) : 0);
  // Multiplicateurs branchés dans les formules du jeu.
  const multAttaque = () => {
    if (!R.donjon || nu) return 1;
    const d = D();
    return (1 + pv('attaque') + pv('lien') * S.equipe.length + pv('fortune') * d.gagnes + (fam('or') ? 0.4 : 0)) * (1 + pv('rage') * bas()) * (pv('dernier') && bas() > 0.7 ? 1 + pv('dernier') : 1);
  };
  const multOmbre = () => (!R.donjon || nu ? 1 : (1 + pv('ombre') + pv('moisson') * D().gagnes + (fam('ombre') ? 0.6 : 0)) * (pv('embuscade') && D().t < 6 ? 1 + pv('embuscade') : 1));
  const multOr = () => (1 + pv('or')) * (fam('or') ? 2 : 1);

  const ouvert = () => S.meilleur >= DONJON.portail;
  const difficulteMax = () => S.donjon.max + 1;
  const orSalle = () => DONJON.or * M.orMonstre() * M.multOr() * (1 + 0.1 * (D().diff - 1)) * multOr();
  const eclatsJour = () => Math.max(DONJON.eclats.jour, Math.round(DONJON.eclats.part * eclatsRecord()));
  const eclatsPremiere = (diff) => DONJON.eclats.premiere + diff;
  const jourPris = () => S.donjon.jour === jourDe(horloge());
  const soigne = (p) => { const v = R.vie; R.vie = Math.min(M.vieMax(), R.vie + M.vieMax() * p); return R.vie - v; };

  function descend(diff) {
    if (!ouvert() || !(diff >= 1 && diff <= difficulteMax()) || M.occupe() || R.phase === 'repli' || R.ennemi?.special) return emet('refus');
    const vus = Math.max(1, Math.min(MONDES.length, Math.ceil((S.meilleur - 1) / 5)));
    const a = Math.floor(rng.next() * vus);
    const b = vus > 1 ? (a + 1 + Math.floor(rng.next() * (vus - 1))) % vus : a;
    R.donjon = { diff, salle: 0, mondes: [a, b], phase: 'entree', pouvoirs: {}, dons: {}, fam: { sang: 0, foudre: 0, ombre: 0, or: 0 }, cartes: null, portes: null, autel: null, gagnes: 0, t: 0, or: 0, essence: 0, bouclier: 0, coups: 0, eclair: 0, fantome: 0, scelle: null, porte: 'combat', res: null };
    Object.assign(R, { piege: null, ennemi: null, impact: -1, charge: 0, vie: M.vieMax() });
    S.donjon.descentes++;
    emet('donjonCommence', R.donjon);
    entre('combat');
  }
  /** Franchit une porte : la salle suivante commence. */
  function entre(type) {
    const d = D();
    d.salle++;
    d.porte = type;
    d.portes = null;
    if (pv('route') && d.salle > 1) soigne(pv('route'));
    if (type === 'repos') { const v = soigne(DONJON.repos); emet('donjonRepos', v); return suite(); }
    if (type === 'autel') {
      d.autel = tireCartes([0, 0.35, 0.65], 1)[0] ?? null;
      if (!d.autel) return suite();
      pause('autel');
      return emet('donjonAutel', d.autel);
    }
    if (type === 'tresor' && !rng.chance(DONJON.piege)) {
      const or = orSalle() / DONJON.or * DONJON.tresor;
      S.or += or;
      d.or += or;
      emet('donjonTresor', or);
      return suite();
    }
    lance(type);
  }
  const pause = (phase) => { D().phase = phase; R.phase = 'donjon'; R.ennemi = null; };
  function lance(type) {
    const d = D();
    const w = MONDES[M.donjonMonde()];
    const s = d.salle - 1;
    nu = true;
    const force = M.dpsHeros() + S.equipe.reduce((x, id) => x + M.dpsOmbre(id) / (M.affin(id) ? M.affinite() : 1), 0);
    const base = M.vieMax();
    nu = false;
    const Q = DONJON;
    const x = type === 'chef' ? Q.chef : type === 'garde' ? Q.garde : type === 'combat' ? { vie: 1, coup: 1 } : Q.elite;
    const vie = force * Q.vie * Q.vieX ** s * x.vie * Q.diffVie ** (d.diff - 1);
    const id = type === 'chef' ? 'creux' : type === 'garde' ? w.boss : type === 'tresor' ? 'mimique' : rng.pick(w.monstres);
    const boss = type === 'chef' || type === 'garde';
    R.ennemi = { id, special: 'donjon', type, boss, elite: !boss && type !== 'combat', vie, max: vie, att: base * Q.coup * Q.coupX ** s * x.coup * Q.diffCoup ** (d.diff - 1), seuil: 0, pt: 0 };
    Object.assign(d, { phase: 'combat', t: 0, vol: 0, bouclier: pv('bouclier'), eclair: Q.eclair, fantome: 1 });
    if (pv('pret')) R.charge = 1;
    combat();
  }
  /** Ennemi vaincu : or, soin, puis le choix d'un pouvoir (ou la fin). */
  function gagne(e) {
    const d = D();
    const or = orSalle() * (e.type === 'combat' ? 1 : 2);
    S.or += or;
    d.or += or;
    d.gagnes++;
    const es = DONJON.essence[e.type] ?? (e.type === 'tresor' ? 1 : 0);
    S.essence += es;
    d.essence += es;
    if (d.scelle) { d.scelle = null; recompte(); }
    if (fam('sang')) soigne(0.15);
    if (e.type === 'chef') { fin(true); return or; }
    d.cartes = tireCartes(e.type === 'combat' ? DONJON.rare : DONJON.rareElite, 3);
    pause('pouvoirs');
    emet('donjonCartes', d.cartes);
    return or;
  }
  function tireCartes(taux, nb) {
    const d = D();
    const chance = pv('chance');
    const t = taux[0] && chance ? [taux[0] / (1 + chance), 0, 0] : [...taux];
    if (taux[0] && chance) { const plus = taux[0] - t[0]; t[1] = taux[1] + plus * 0.8; t[2] = taux[2] + plus * 0.2; }
    const libre = (p) => (d.pouvoirs[p.id] ?? 0) < p.max && !(p.seul && !S.equipe.length) && !(p.don.crit && M.crit() >= 1) && !(p.id === 'fiole' && R.vie > M.vieMax() * 0.85);
    const pris = [];
    for (let i = 0; i < nb; i++) {
      let r = rng.next();
      let rang = r < t[0] ? 0 : r < t[0] + t[1] ? 1 : 2;
      let l = [];
      for (let essai = 0; essai < 3 && !l.length; essai++) { l = POUVOIRS.filter((p) => p.r === rang && libre(p) && !pris.includes(p.id)); if (!l.length) rang = (rang + 2) % 3; }
      if (l.length) pris.push(rng.pick(l).id);
    }
    return pris;
  }
  function prend(id) {
    const d = D();
    const avant = M.vieMax();
    d.pouvoirs[id] = (d.pouvoirs[id] ?? 0) + 1;
    const f = POUVOIR[id].f;
    const deja = d.fam[f] >= DONJON.bonus;
    recompte();
    R.vie = Math.min(M.vieMax(), R.vie + Math.max(0, M.vieMax() - avant));
    if (POUVOIR[id].soin) soigne(POUVOIR[id].soin);
    emet('donjonPouvoir', { id, famille: !deja && d.fam[f] >= DONJON.bonus ? f : null });
  }
  function choisit(i) {
    const d = D();
    if (d?.phase !== 'pouvoirs' || !d.cartes[i]) return emet('refus');
    prend(d.cartes[i]);
    d.cartes = null;
    suite();
  }
  function autel(oui) {
    const d = D();
    if (d?.phase !== 'autel') return emet('refus');
    if (oui) { R.vie = Math.max(1, R.vie - R.vie * DONJON.autel); prend(d.autel); } else emet('passe');
    d.autel = null;
    suite();
  }
  /** Prépare les portes de la salle suivante. */
  function suite() {
    const d = D();
    const s = d.salle + 1;
    if (s === DONJON.salles || s === DONJON.gardien) d.portes = [s === DONJON.salles ? 'chef' : 'garde'];
    else {
      const l = [];
      while (l.length < 2) {
        const choix = Object.entries(PORTES).filter(([k, p]) => p.poids && !l.includes(k) && !(k !== 'combat' && k !== 'elite' && (k === d.porte || (l.length && l[0] !== 'combat' && l[0] !== 'elite'))));
        let r = rng.next() * choix.reduce((x, [, p]) => x + p.poids, 0);
        l.push((choix.find(([, p]) => (r -= p.poids) < 0) ?? choix[0])[0]);
      }
      d.portes = l;
    }
    pause('portes');
    emet('donjonPortes', d.portes);
  }
  function porte(i) { const d = D(); if (d?.phase !== 'portes' || !d.portes[i]) return emet('refus'); entre(d.portes[i]); }

  function fin(gagne) {
    const d = D();
    const res = { gagne, diff: d.diff, salle: d.salle, or: d.or, essence: d.essence, eclats: 0, premiere: false, jour: false, pouvoirs: d.pouvoirs };
    if (gagne) {
      if (d.diff > S.donjon.max) { S.donjon.max = d.diff; res.premiere = true; res.eclats += eclatsPremiere(d.diff); }
      if (!jourPris()) { S.donjon.jour = jourDe(horloge()); res.jour = true; res.eclats += eclatsJour(); }
      S.eclats += res.eclats;
    }
    pause('fin');
    d.res = res;
    emet('donjonFini', res);
  }
  function sort() {
    const d = D();
    if (!d) return;
    if (d.phase !== 'fin') { R.piege = null; return fin(false); } // quitter en route : comme une défaite, les gains restent
    R.donjon = null;
    Object.assign(R, { phase: 'marche', t: 0.8, ennemi: null, piege: null, impact: -1, charge: 0 });
    R.vie = M.vieMax();
    emet('donjonSort');
  }

  // ---------- Pendant le combat ----------
  function maj(dt) {
    const d = D();
    d.t += dt;
    if (pv('regen')) soigne(pv('regen') * dt);
    if (fam('foudre') && (d.eclair -= dt) <= 0) { d.eclair = DONJON.eclair; blesse(M.attaque() * 4, { ciel: 'orage' }); if (R.phase !== 'combat') return; }
    if (pv('fantome') && S.equipe.length && (d.fantome -= dt) <= 0) {
      const id = S.equipe.reduce((x, y) => (M.dpsOmbre(y) > M.dpsOmbre(x) ? y : x));
      d.fantome = 1;
      emet('donjonFantome', id);
      blesse(M.dpsOmbre(id), { ombre: S.equipe.indexOf(id), crit: false });
    }
  }
  /** Coup du héros porté : soin, arc électrique. */
  function coup(crit) {
    const d = D();
    if (!d || R.phase !== 'combat') return;
    if (crit && pv('vol') && d.t >= d.vol) { d.vol = d.t + 1; soigne(pv('vol')); }
    if (pv('arc') && ++d.coups >= DONJON.arc) { d.coups = 0; blesse(M.attaque() * pv('arc'), { ciel: 'orage' }); }
  }
  /** Dégâts vraiment reçus après bouclier, esquive et peau de fer. */
  function subit(n) {
    const d = D();
    if (!d) return n;
    if (d.bouclier > 0) { d.bouclier--; emet('donjonBloque', 'Bloqué'); return 0; }
    if (pv('esquive') && rng.chance(1 - (1 - 0.12) ** (pv('esquive') / 0.12))) { emet('donjonBloque', 'Évité'); return 0; }
    return n * (1 - 0.14) ** (pv('garde') / 0.14);
  }
  /** Le Roi creux scelle un pouvoir ; pas libéré à temps, il reste perdu jusqu'à la fin du combat. */
  function scelle() { const d = D(); const l = Object.keys(d.pouvoirs); if (!l.length) return null; d.scelle = l.reduce((x, y) => (d.pouvoirs[y] * (1 + POUVOIR[y].r) > d.pouvoirs[x] * (1 + POUVOIR[x].r) ? y : x)); recompte(); R.vie = Math.min(R.vie, M.vieMax()); return d.scelle; }
  function libere() { const d = D(); if (d?.scelle) { d.scelle = null; recompte(); } }

  Object.assign(M, { donjonOuvert: ouvert, donjonMax: difficulteMax, donjonMonde: () => D().mondes[D().salle > DONJON.gardien ? 1 : 0], donjonEclats: { premiere: eclatsPremiere, jour: eclatsJour, pris: jourPris }, donjonFamille: fam, donjonMultOr: multOr });
  return { pv, multAttaque, multOmbre, maj, coup, subit, gagne, perdu: () => fin(false), scelle, libere, A: { donjon: descend, donjonPouvoir: choisit, donjonPorte: porte, donjonAutel: autel, donjonQuitte: sort } };
}
