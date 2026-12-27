// Règles du jeu, sans écran : jouable aussi depuis node pour régler l'équilibre (outils/equilibre.mjs).
import { ARMES, TENUES, ESPECES, ESP, MONDES, TALENTS } from './donnees.js';

export const TUNING = {
  vagues: 8, // monstres avant le boss d'un portail
  monstreVie: 34, monstreVieX: 1.68,
  monstreAtt: 5, monstreAttX: 1.45,
  monstreOr: 5, monstreOrX: 1.42,
  eliteVie: 5, eliteAtt: 1.4, bossVie: 11, bossAtt: 1.8, primeBoss: 8,
  attaqueBase: 9, forceX: 1.085, vieBase: 90, vitaX: 1.095,
  cadence: 1.15, agiPas: 0.025, critBase: 0.05, critPas: 0.006, critDegats: 2.4,
  cout: { force: [8, 1.135], vita: [8, 1.135], agi: [25, 1.27], crit: [30, 1.25] },
  maxi: { force: 9999, vita: 9999, agi: 50, crit: 50 },
  armeX: 1.6, armeNiv: 0.07, armeEtoile: 0.3, coutArme: [30, 2.1, 1.17],
  butin: 0.03, // chance d'arme sur un monstre ordinaire
  essence: { elite: 1, boss: 4 }, essencePas: 0.04,
  extraction: { elite: 0.6, boss: 0.4 }, essais: 3,
  // Ombres : XP gagnée seulement quand elles sont sorties. xp = base × (1 + pas × portail), plus pour les chefs.
  ombreNiv: 0.06, ombreDon: 0.03, // par niveau : dégâts, bonus
  ombreXp: { base: 1, pas: 0.25, elite: 4, boss: 10, repas: 14 }, ombreXpMax: [14, 1.23],
  evolutions: [10, 25], evolForce: 1.3, evolDon: 1.2, // niveaux d'évolution, multiplicateurs à chaque forme
  places: [1, 5, 10, 15, 20, 30], // niveau du héros qui ouvre chaque place d'ombre
  chargeCoup: 0.045, technique: 9, // multiplicateur de la technique
  tape: 0.3, tapeAttente: 0.12,
  mesure: { pas: 0.5, cases: 11 }, // compteur : 5 s de combat, par tranches d'une demi-seconde
  attenteChoix: 20, reserveAmes: 12, retourBoss: 12,
  // Éveil : tout recommencer contre des éclats = ((portail - base) / pas) ^ puissance
  eveil: { portail: 20, base: 10, pas: 5, puissance: 1.6 },
  absence: { part: 0.5, max: 8 * 3600 },
};
const T = TUNING;
const CASES = T.mesure.cases;
const SRC = ESPECES.length + 1;
const RANG_ESP = Object.fromEntries(ESPECES.map((e, i) => [e.id, i + 1]));

export const FORMES = ['Ombre', 'Élite', 'Général'];

export const neuf = () => ({
  v: 2, or: 0, xp: 0, niv: 1, force: 0, vita: 0, agi: 0, crit: 0, portail: 1, record: 1,
  armes: { rouille: { niv: 0, et: 1 } }, arme: 'rouille', tenues: [0], tenue: 0,
  ombres: {}, equipe: [], ames: [], essence: 0, tues: 0, heure: 0,
  eveils: 0, eclats: 0, talents: {}, meilleur: 1, // gardés à chaque Éveil
});
export const ARME = Object.fromEntries(ARMES.map((a) => [a.id, a]));

export function creerPartie({ rng, emet = () => {}, sauve = null }) {
  const S = { ...neuf(), ...(sauve ?? {}) };
  // Anciennes parties : les étoiles deviennent des niveaux.
  for (const o of Object.values(S.ombres)) if (!o.niv) { o.niv = 1 + 3 * ((o.et ?? 1) - 1); o.xp = 0; delete o.et; }
  S.v = 2;
  S.meilleur = Math.max(S.meilleur, S.record);
  S.talents = { ...S.talents };
  const R = {
    phase: 'marche', t: 0.8, vague: 0, ennemi: null, vie: 0, attH: 0, impact: -1, attE: 0, combo: 0,
    charge: 0, tapeT: 0, bossOk: true, retour: 0, choix: null, coupsOmbres: [0.4, 0.7, 1, 0.55, 0.85, 1.15], souffle: false,
  };
  const tal = (id) => (S.talents[id] ?? 0) * TALENTS[id].pas; // force d'un talent (0 si pas appris)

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

  const don = (k) => S.equipe.reduce((s, id) => s + (ESP[id].don[0] === k ? M.donOmbre(id) : 0), 0);
  const tn = (i) => S.tenue === i;
  const tout = () => (tn(7) ? 1.5 : 1);
  // Bonus de la tenue portée, par stat (critique : à ajouter ; le reste : à multiplier).
  const tenue = {
    attaque: () => (tn(4) ? 1.2 : tn(5) ? 1.35 : 1) * tout(), vie: () => (tn(3) ? 1.2 : 1) * tout(),
    crit: () => (tn(2) ? 0.05 : 0), or: () => (tn(1) ? 1.1 : 1) * tout(), ombre: () => (tn(6) ? 1.6 : 1) * tout(),
  };
  const multNiv = () => 1 + 0.02 * (S.niv - 1);
  const M = {
    monde: (p = S.portail) => MONDES[Math.floor((p - 1) / 5) % MONDES.length],
    cycle: (p = S.portail) => Math.floor((p - 1) / 30),
    vraiBoss: (p = S.portail) => p % 5 === 0,
    multArme(id, w = S.armes[id]) {
      const i = ARMES.indexOf(ARME[id]);
      return T.armeX ** ARME[id].rang * (i % 2 ? 1.22 : 1) * (1 + T.armeNiv * (w?.niv ?? 0)) * (1 + T.armeEtoile * ((w?.et ?? 1) - 1));
    },
    attaque: () => T.attaqueBase * T.forceX ** S.force * M.multArme(S.arme) * multNiv() * (1 + T.essencePas * S.essence)
      * (1 + don('attaque')) * tenue.attaque() * (1 + tal('lame')),
    vieMax: () => T.vieBase * T.vitaX ** S.vita * multNiv() * (1 + don('vie')) * tenue.vie(),
    cadence: () => T.cadence * (1 + T.agiPas * S.agi) * (1 + don('vitesse')),
    crit: () => Math.min(1, T.critBase + T.critPas * S.crit + don('crit') + tenue.crit()),
    critDegats: () => T.critDegats + tal('precision'),
    vagues: () => T.vagues - tal('traque'),
    multOr: () => (1 + don('or')) * tenue.or() * (1 + tal('butin')),
    multOmbre: () => (1 + don('ombre')) * tenue.ombre() * (1 + tal('serment')),
    forme: (id, n = S.ombres[id]?.niv ?? 1) => T.evolutions.filter((x) => n >= x).length,
    donOmbre: (id, n = S.ombres[id]?.niv ?? 1) => ESP[id].don[1] * (1 + T.ombreDon * (n - 1)) * T.evolDon ** M.forme(id, n),
    degatOmbre: (id, n = S.ombres[id]?.niv ?? 1) => M.attaque() * ESP[id].att * (1 + T.ombreNiv * (n - 1)) * T.evolForce ** M.forme(id, n) * M.multOmbre(),
    dpsOmbre: (id) => M.degatOmbre(id) * ESP[id].vit * (1 + ESP[id].crit * (M.critDegats() - 1)),
    dpsHeros: () => M.attaque() * M.cadence() * (1 + M.crit() * (M.critDegats() - 1)),
    // D'où vient chaque stat du héros : [nom, valeur, genre] ; genre x : multiplie, p : pourcentage ajouté.
    sources: (k) => ({
      attaque: () => [['Force', T.forceX ** S.force, 'x'], ['Arme', M.multArme(S.arme), 'x'], ['Niveau', multNiv() - 1, 'p'], ['Essence', T.essencePas * S.essence, 'p'], ['Ombres', don('attaque'), 'p'], ['Tenue', tenue.attaque() - 1, 'p'], ['Éveil', tal('lame'), 'p']],
      vie: () => [['Vitalité', T.vitaX ** S.vita, 'x'], ['Niveau', multNiv() - 1, 'p'], ['Ombres', don('vie'), 'p'], ['Tenue', tenue.vie() - 1, 'p']],
      vitesse: () => [['Agilité', T.agiPas * S.agi, 'p'], ['Ombres', don('vitesse'), 'p']],
      crit: () => [['Base', T.critBase, 'p'], ['Instinct', T.critPas * S.crit, 'p'], ['Ombres', don('crit'), 'p'], ['Tenue', tenue.crit(), 'p']],
      ombre: () => [['Ombres', don('ombre'), 'p'], ['Tenue', tenue.ombre() - 1, 'p'], ['Éveil', tal('serment'), 'p']],
      or: () => [['Ombres', don('or'), 'p'], ['Tenue', tenue.or() - 1, 'p'], ['Éveil', tal('butin'), 'p']],
    })[k](),
    // Dégâts par seconde réellement infligés sur les dernières secondes de combat. Sans id : le héros.
    mesure: (id) => { const j = id ? RANG_ESP[id] : 0; let t = 0; for (let i = 0; i < CASES; i++) t += mes.cases[i * SRC + j]; return mes.duree > 0.4 ? t / mes.duree : 0; },
    xpOmbreMax: (n) => Math.round(T.ombreXpMax[0] * T.ombreXpMax[1] ** (n - 1)),
    xpMonstre: (e, p = S.portail) => T.ombreXp.base * (1 + T.ombreXp.pas * (p - 1)) * (e?.boss ? T.ombreXp.boss : e?.elite ? T.ombreXp.elite : 1),
    // Niveau atteint par une ombre si elle gagne n XP.
    niveauApres(id, n) { let { niv, xp } = S.ombres[id]; for (xp += n * (1 + tal('memoire')); xp >= M.xpOmbreMax(niv); niv++) xp -= M.xpOmbreMax(niv); return niv; },
    // Repas : au moins une bonne part du niveau en cours, pour que le choix compte toujours.
    xpRepas: (a) => Math.round(Math.max(M.xpMonstre(null) * T.ombreXp.repas * (ESP[a.id].boss ? 2 : 1), M.xpOmbreMax(S.ombres[a.id].niv) * (ESP[a.id].boss ? 1 : 0.4))),
    puissance: () => Math.round(M.dpsHeros() + S.equipe.reduce((s, id) => s + M.dpsOmbre(id), 0) + M.vieMax() / 10),
    cout: (k) => Math.ceil(T.cout[k][0] * T.cout[k][1] ** S[k] * (1 - tal('rabais'))),
    coutArme: (id) => Math.ceil(T.coutArme[0] * T.coutArme[1] ** (ARME[id].rang * 1.9) * T.coutArme[2] ** S.armes[id].niv * (1 - tal('rabais'))),
    xpMax: () => Math.round(12 * 1.16 ** (S.niv - 1)),
    places: () => Math.min(T.places.length, T.places.filter((n) => S.niv >= n).length + tal('cour')),
    placeSuivante: () => (M.places() < T.places.length ? T.places.find((n) => S.niv < n) : null),
    // Éveil : éclats gagnés en recommençant maintenant, prix d'un talent (null : complet), talent accessible.
    eclats: () => (S.portail < T.eveil.portail ? 0 : Math.floor(((S.portail - T.eveil.base) / T.eveil.pas) ** T.eveil.puissance)),
    prixTalent: (id) => { const n = S.talents[id] ?? 0; return n >= TALENTS[id].max ? null : TALENTS[id].cout(n); },
    ouvert: (id) => !TALENTS[id].avant || (S.talents[TALENTS[id].avant] ?? 0) > 0,
    orMonstre: (p = S.portail) => T.monstreOr * T.monstreOrX ** (p - 1),
    chance: (a) => Math.min(0.95, (ESP[a.id].boss ? T.extraction.boss : T.extraction.elite) + (tn(6) ? 0.1 : 0)),
    gainEssence: (a) => (ESP[a.id].boss ? T.essence.boss : T.essence.elite),
  };
  R.vie = M.vieMax();
  S.equipe.length = Math.min(S.equipe.length, M.places());

  function apparait() {
    const p = S.portail;
    const finale = R.vague >= M.vagues() && R.bossOk;
    const vrai = finale && M.vraiBoss();
    const monde = M.monde();
    const id = vrai ? monde.boss : finale ? monde.monstres[p % 2] : rng.pick(monde.monstres);
    const vie = T.monstreVie * T.monstreVieX ** (p - 1) * (vrai ? T.bossVie : finale ? T.eliteVie : rng.range(0.85, 1.15));
    R.ennemi = { id, elite: finale && !vrai, boss: vrai, vie, max: vie, att: T.monstreAtt * T.monstreAttX ** (p - 1) * (vrai ? T.bossAtt : finale ? T.eliteAtt : 1) };
    R.phase = 'combat';
    R.attE = 1.2;
    R.attH = Math.min(R.attH, 0.15);
    emet('apparait', R.ennemi);
  }

  function gagneXp(n) {
    S.xp += n;
    while (S.xp >= M.xpMax()) {
      S.xp -= M.xpMax();
      S.niv++;
      R.vie = M.vieMax();
      emet('niveau', S.niv);
    }
  }

  function xpOmbre(id, n) {
    const o = S.ombres[id];
    const avant = M.forme(id);
    const niv = o.niv;
    o.xp += n * (1 + tal('memoire'));
    while (o.xp >= M.xpOmbreMax(o.niv)) { o.xp -= M.xpOmbreMax(o.niv); o.niv++; }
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
      S.tenue = a.rang;
      emet('tenue', a.rang);
    }
  }

  function meurt() {
    const e = R.ennemi;
    const chef = e.boss || e.elite;
    const or = M.orMonstre() * M.multOr() * (chef ? T.primeBoss : 1);
    S.or += or;
    S.tues++;
    emet('mort', { e, or });
    for (const id of S.equipe) xpOmbre(id, M.xpMonstre(e));
    gagneXp(chef ? 5 : 1);
    R.vie = Math.min(M.vieMax(), R.vie + M.vieMax() * 0.15);
    R.ennemi = null;
    R.impact = -1;
    if (chef) {
      R.vague = 0;
      R.vie = M.vieMax();
      S.portail++;
      S.record = Math.max(S.record, S.portail);
      S.meilleur = Math.max(S.meilleur, S.portail);
      R.souffle = false;
      if (S.portail === T.eveil.portail && !S.eveils) emet('eveilPret');
      R.choix = { id: e.id, essais: T.essais, t: T.attenteChoix };
      R.phase = 'choix';
      gagneArme(true);
      emet('choix', R.choix);
    } else {
      if (R.bossOk) R.vague++;
      else if (--R.retour <= 0) { R.bossOk = true; R.vague = M.vagues(); }
      if (rng.chance(T.butin)) gagneArme(false);
      R.phase = 'marche';
      R.t = 0.55;
    }
  }

  function blesse(n, info) {
    const e = R.ennemi;
    if (!e || R.phase !== 'combat') return;
    e.vie -= n;
    mes.cases[mes.i * SRC + (info.ombre === undefined ? 0 : RANG_ESP[S.equipe[info.ombre]])] += n;
    emet('degats', { n, ...info });
    if (e.vie <= 0) meurt();
  }

  function repli() {
    R.phase = 'repli';
    R.t = 1.8;
    R.impact = -1;
    emet('repli');
  }

  function finChoix() {
    R.choix = null;
    if (R.phase === 'choix') { R.phase = 'marche'; R.t = 1; emet('portail', S.portail); }
  }

  function absorbeAme(a, part = 1) {
    const g = Math.max(1, Math.round(M.gainEssence(a) * part));
    S.essence += g;
    emet('absorbe', { a, g });
  }

  const A = {
    ameliore(k) {
      const c = M.cout(k);
      if (S.or < c || S[k] >= T.maxi[k]) return emet('refus');
      S.or -= c;
      const avant = M.vieMax();
      S[k]++;
      R.vie += M.vieMax() - avant;
      emet('ameliore', k);
    },
    forge(id = S.arme) {
      const c = M.coutArme(id);
      if (S.or < c) return emet('refus');
      S.or -= c;
      S.armes[id].niv++;
      emet('ameliore', 'arme');
    },
    equipe(id) { if (S.armes[id]) { S.arme = id; emet('equipe', id); } },
    habille(i) { if (S.tenues.includes(i)) { S.tenue = i; R.vie = Math.min(R.vie, M.vieMax()); emet('equipe', i); } else emet('refus'); },
    // Ombre dans l'équipe ou au repos.
    ombre(id) {
      const i = S.equipe.indexOf(id);
      if (i >= 0) S.equipe.splice(i, 1);
      else {
        if (S.equipe.length >= M.places()) S.equipe.shift();
        S.equipe.push(id);
      }
      emet('equipe', id);
    },
    technique() {
      if (R.charge < 1 || R.phase !== 'combat') return emet('refus');
      R.charge = 0;
      emet('technique');
      blesse(M.attaque() * T.technique, { crit: true, technique: true });
    },
    tape() {
      if (R.phase !== 'combat' || R.tapeT > 0) return;
      R.tapeT = T.tapeAttente;
      R.charge = Math.min(1, R.charge + 0.012);
      blesse(M.attaque() * T.tape, { tape: true });
    },
    defie() { if (!R.bossOk) { R.bossOk = true; R.vague = M.vagues(); emet('equipe'); } },
    // Un essai pour lever l'ombre. À la dernière erreur, il reste la moitié de l'essence.
    leve() {
      const a = R.choix;
      if (!a || a.pause > 0 || S.ombres[a.id]) return;
      a.essais--;
      a.t = T.attenteChoix;
      if (rng.chance(M.chance(a))) {
        S.ombres[a.id] = { niv: 1, xp: 0 };
        if (S.equipe.length < M.places()) S.equipe.push(a.id);
        else {
          const faible = S.equipe.reduce((x, y) => (M.dpsOmbre(y) < M.dpsOmbre(x) ? y : x));
          if (M.dpsOmbre(a.id) > M.dpsOmbre(faible)) S.equipe[S.equipe.indexOf(faible)] = a.id;
        }
        emet('leve', { id: a.id });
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
    // Gardien déjà possédé : son âme nourrit l'ombre, même au repos.
    nourrit() {
      const a = R.choix;
      if (!a || !S.ombres[a.id]) return;
      const n = M.xpRepas(a);
      emet('nourrit', { id: a.id, n });
      xpOmbre(a.id, n);
      finChoix();
    },
    apprend(id) {
      const c = M.prixTalent(id);
      if (c === null || !M.ouvert(id) || S.eclats < c) return emet('refus');
      S.eclats -= c;
      S.talents[id] = (S.talents[id] ?? 0) + 1;
      emet('talent', id);
    },
    // Tout recommencer : restent les ombres et leurs niveaux, les tenues, les éclats et les talents.
    eveille() {
      const n = M.eclats();
      if (!n || R.choix) return emet('refus');
      const arme = tal('heritage') ? S.arme : 'rouille';
      const armes = { rouille: { niv: 0, et: 1 }, ...(arme !== 'rouille' && { [arme]: S.armes[arme] }) };
      const { or, xp, niv, force, vita, agi, crit, portail, record, essence } = neuf();
      Object.assign(S, { or, xp, niv, force, vita, agi, crit, portail, record, essence, armes, arme, ames: [], eclats: S.eclats + n, eveils: S.eveils + 1 });
      S.equipe.length = Math.min(S.equipe.length, M.places());
      Object.assign(R, { phase: 'marche', t: 1.2, vague: 0, ennemi: null, attH: 0, impact: -1, attE: 0, charge: 0, bossOk: true, retour: 0, souffle: false, vie: M.vieMax() });
      mes.cases.fill(0);
      mes.duree = 0;
      emet('eveil', n);
    },
    absorbe() { if (R.choix) { absorbeAme(R.choix); finChoix(); } },
    range() {
      if (!R.choix) return;
      S.ames.push(R.choix.id);
      if (S.ames.length > T.reserveAmes) absorbeAme({ id: S.ames.shift() });
      emet('range');
      finChoix();
    },
    // Reprendre une âme de la réserve (le combat attend).
    sort(i) {
      if (R.choix || R.phase === 'repli' || !S.ames[i]) return;
      R.choix = { id: S.ames.splice(i, 1)[0], essais: T.essais, t: T.attenteChoix };
      emet('choix', R.choix);
    },
  };

  function maj(dt) {
    R.tapeT -= dt;
    if (R.choix) {
      if (R.choix.pause > 0) R.choix.pause -= dt;
      R.choix.t -= dt;
      if (R.choix.t <= 0) A.range();
      return;
    }
    if (R.phase === 'marche') {
      R.t -= dt;
      if (R.t <= 0) apparait();
      return;
    }
    if (R.phase === 'repli') {
      R.t -= dt;
      if (R.t <= 0) {
        R.vie = M.vieMax();
        if (R.ennemi?.boss || R.ennemi?.elite) { R.bossOk = false; R.retour = T.retourBoss; }
        R.vague = 0;
        R.ennemi = null;
        R.phase = 'marche';
        R.t = 0.8;
      }
      return;
    }
    if (R.phase !== 'combat') return;
    avanceMesure(dt);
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
        R.charge = Math.min(1, R.charge + T.chargeCoup * (1 + tal('charge')));
        const crit = rng.chance(M.crit());
        blesse(M.attaque() * rng.range(0.9, 1.1) * (crit ? M.critDegats() : 1), { crit });
      }
    }
    // Ombres
    for (let i = 0; i < S.equipe.length && R.ennemi; i++) {
      R.coupsOmbres[i] -= dt;
      if (R.coupsOmbres[i] <= 0) {
        const id = S.equipe[i];
        const crit = rng.chance(ESP[id].crit);
        R.coupsOmbres[i] += 1 / ESP[id].vit;
        emet('coupOmbre', i);
        blesse(M.degatOmbre(id) * rng.range(0.9, 1.1) * (crit ? M.critDegats() : 1), { ombre: i, crit });
        if (i === 0 && tal('jumelle')) blesse(M.degatOmbre(id) * rng.range(0.9, 1.1), { ombre: i, crit: false });
      }
    }
    // Ennemi
    if (!R.ennemi || R.phase !== 'combat') return;
    R.attE -= dt;
    if (R.attE <= 0) {
      R.attE += R.ennemi.boss ? 1.5 : 1.8;
      const n = R.ennemi.att * rng.range(0.85, 1.15);
      R.vie -= n;
      emet('blesse', n);
      if (R.vie <= 0 && tal('souffle') && !R.souffle) { R.souffle = true; R.vie = M.vieMax() * tal('souffle'); emet('souffle'); }
      if (R.vie <= 0) { R.vie = 0; repli(); }
    }
  }

  // Or gagné pendant l'absence : seulement des monstres ordinaires du portail en cours.
  function absence(secondes) {
    const s = Math.min(secondes, T.absence.max);
    const vie = T.monstreVie * T.monstreVieX ** (S.portail - 1);
    const dps = M.dpsHeros() + S.equipe.reduce((x, id) => x + M.dpsOmbre(id), 0);
    const n = Math.floor((s / (1.4 + vie / dps)) * T.absence.part);
    const or = n * M.orMonstre() * M.multOr();
    S.or += or;
    for (const id of S.equipe) xpOmbre(id, n * M.xpMonstre(null));
    return { s, n, or };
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
