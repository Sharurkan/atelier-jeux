// Règles du jeu, sans écran : jouable aussi depuis node pour régler l'équilibre (outils/equilibre.mjs).
import { ARMES, TENUES, ESPECES, ESP, MONDES } from './donnees.js';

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
  ombreMob: 0.16, ombreBoss: 0.5, ombreEtoile: 0.4, ombreCadence: 1.3,
  places: [1, 6, 14], // portail qui ouvre chaque place d'ombre
  chargeCoup: 0.045, technique: 9, // multiplicateur de la technique
  tape: 0.3, tapeAttente: 0.12,
  attenteChoix: 20, reserveAmes: 12, retourBoss: 12,
  absence: { part: 0.5, max: 8 * 3600 },
};
const T = TUNING;

export const neuf = () => ({
  v: 1, or: 0, xp: 0, niv: 1, force: 0, vita: 0, agi: 0, crit: 0, portail: 1, record: 1,
  armes: { rouille: { niv: 0, et: 1 } }, arme: 'rouille', tenues: [0], tenue: 0,
  ombres: {}, equipe: [], ames: [], essence: 0, tues: 0, heure: 0,
});
export const ARME = Object.fromEntries(ARMES.map((a) => [a.id, a]));

export function creerPartie({ rng, emet = () => {}, sauve = null }) {
  const S = { ...neuf(), ...(sauve ?? {}) };
  const R = {
    phase: 'marche', t: 0.8, vague: 0, ennemi: null, vie: 0, attH: 0, impact: -1, attE: 0, combo: 0,
    charge: 0, tapeT: 0, bossOk: true, retour: 0, choix: null, coupsOmbres: [0.4, 0.8, 1.2],
  };

  const don = (k) => S.equipe.reduce((s, id) => s + (ESP[id].don[0] === k ? ESP[id].don[1] * (1 + 0.25 * (S.ombres[id].et - 1)) : 0), 0);
  const tn = (i) => S.tenue === i;
  const tout = () => (tn(7) ? 1.5 : 1);
  const M = {
    monde: (p = S.portail) => MONDES[Math.floor((p - 1) / 5) % MONDES.length],
    cycle: (p = S.portail) => Math.floor((p - 1) / 30),
    vraiBoss: (p = S.portail) => p % 5 === 0,
    multArme(id, w = S.armes[id]) {
      const i = ARMES.indexOf(ARME[id]);
      return T.armeX ** ARME[id].rang * (i % 2 ? 1.22 : 1) * (1 + T.armeNiv * (w?.niv ?? 0)) * (1 + T.armeEtoile * ((w?.et ?? 1) - 1));
    },
    attaque: () => T.attaqueBase * T.forceX ** S.force * M.multArme(S.arme) * (1 + 0.02 * (S.niv - 1)) * (1 + T.essencePas * S.essence)
      * (1 + don('attaque')) * (tn(4) ? 1.2 : tn(5) ? 1.35 : 1) * tout(),
    vieMax: () => T.vieBase * T.vitaX ** S.vita * (1 + 0.02 * (S.niv - 1)) * (1 + don('vie')) * (tn(3) ? 1.2 : 1) * tout(),
    cadence: () => T.cadence * (1 + T.agiPas * S.agi) * (1 + don('vitesse')),
    crit: () => T.critBase + T.critPas * S.crit + don('crit') + (tn(2) ? 0.05 : 0),
    multOr: () => (1 + don('or')) * (tn(1) ? 1.1 : 1) * tout(),
    multOmbre: () => (1 + don('ombre')) * (tn(6) ? 1.6 : 1) * tout(),
    degatOmbre: (id) => M.attaque() * (ESP[id].boss ? T.ombreBoss : T.ombreMob) * (1 + T.ombreEtoile * (S.ombres[id].et - 1)) * M.multOmbre(),
    puissance: () => Math.round(M.attaque() * M.cadence() * (1 + M.crit() * (T.critDegats - 1)) + S.equipe.reduce((s, id) => s + M.degatOmbre(id) / T.ombreCadence, 0) + M.vieMax() / 10),
    cout: (k) => Math.ceil(T.cout[k][0] * T.cout[k][1] ** S[k]),
    coutArme: (id) => Math.ceil(T.coutArme[0] * T.coutArme[1] ** (ARME[id].rang * 1.9) * T.coutArme[2] ** S.armes[id].niv),
    xpMax: () => Math.round(12 * 1.16 ** (S.niv - 1)),
    places: () => T.places.filter((p) => S.record >= p).length,
    orMonstre: (p = S.portail) => T.monstreOr * T.monstreOrX ** (p - 1),
    chance: (a) => Math.min(0.95, (ESP[a.id].boss ? T.extraction.boss : T.extraction.elite) + (tn(6) ? 0.1 : 0)),
    gainEssence: (a) => (ESP[a.id].boss ? T.essence.boss : T.essence.elite),
  };
  R.vie = M.vieMax();

  function apparait() {
    const p = S.portail;
    const finale = R.vague >= T.vagues && R.bossOk;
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
    gagneXp(chef ? 5 : 1);
    R.vie = Math.min(M.vieMax(), R.vie + M.vieMax() * 0.15);
    R.ennemi = null;
    R.impact = -1;
    if (chef) {
      R.vague = 0;
      R.vie = M.vieMax();
      S.portail++;
      S.record = Math.max(S.record, S.portail);
      R.choix = { id: e.id, essais: T.essais, t: T.attenteChoix };
      R.phase = 'choix';
      gagneArme(true);
      emet('choix', R.choix);
    } else {
      if (R.bossOk) R.vague++;
      else if (--R.retour <= 0) { R.bossOk = true; R.vague = T.vagues; }
      if (rng.chance(T.butin)) gagneArme(false);
      R.phase = 'marche';
      R.t = 0.55;
    }
  }

  function blesse(n, info) {
    const e = R.ennemi;
    if (!e || R.phase !== 'combat') return;
    e.vie -= n;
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
    defie() { if (!R.bossOk) { R.bossOk = true; R.vague = T.vagues; emet('equipe'); } },
    // Un essai pour lever l'ombre. À la dernière erreur, il reste la moitié de l'essence.
    leve() {
      const a = R.choix;
      if (!a || a.pause > 0) return;
      a.essais--;
      a.t = T.attenteChoix;
      if (rng.chance(M.chance(a))) {
        const deja = S.ombres[a.id];
        if (deja) deja.et++;
        else S.ombres[a.id] = { et: 1 };
        if (!deja && S.equipe.length < M.places()) S.equipe.push(a.id);
        else if (!deja) {
          const faible = S.equipe.reduce((x, y) => (M.degatOmbre(y) < M.degatOmbre(x) ? y : x));
          if (M.degatOmbre(a.id) > M.degatOmbre(faible)) S.equipe[S.equipe.indexOf(faible)] = a.id;
        }
        emet('leve', { id: a.id, et: S.ombres[a.id].et });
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
        R.charge = Math.min(1, R.charge + T.chargeCoup);
        const crit = rng.chance(M.crit());
        blesse(M.attaque() * rng.range(0.9, 1.1) * (crit ? T.critDegats : 1), { crit });
      }
    }
    // Ombres
    for (let i = 0; i < S.equipe.length && R.ennemi; i++) {
      R.coupsOmbres[i] -= dt;
      if (R.coupsOmbres[i] <= 0) {
        R.coupsOmbres[i] += T.ombreCadence;
        emet('coupOmbre', i);
        blesse(M.degatOmbre(S.equipe[i]) * rng.range(0.9, 1.1), { ombre: i });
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
      if (R.vie <= 0) { R.vie = 0; repli(); }
    }
  }

  // Or gagné pendant l'absence : seulement des monstres ordinaires du portail en cours.
  function absence(secondes) {
    const s = Math.min(secondes, T.absence.max);
    const vie = T.monstreVie * T.monstreVieX ** (S.portail - 1);
    const dps = M.attaque() * M.cadence() * (1 + M.crit() * (T.critDegats - 1)) + S.equipe.reduce((x, id) => x + M.degatOmbre(id) / T.ombreCadence, 0);
    const n = Math.floor((s / (1.4 + vie / dps)) * T.absence.part);
    const or = n * M.orMonstre() * M.multOr();
    S.or += or;
    return { s, n, or };
  }

  return { S, R, M, A, maj, absence };
}

const SUF = ['', 'k', 'M', 'Md', 'T', 'aa', 'ab', 'ac', 'ad', 'ae', 'af', 'ag'];
export function court(n) {
  if (n < 1000) return String(Math.floor(n));
  let i = 0;
  while (n >= 1000 && i < SUF.length - 1) { n /= 1000; i++; }
  return (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : String(Math.floor(n))).replace('.', ',') + SUF[i];
}
