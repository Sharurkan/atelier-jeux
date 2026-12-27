// Le duel : un gardien déjà vaincu, seul à seul. Seule l'adresse compte. Règles seulement, sans écran.
import { MONDES } from './donnees.js';

export const DUEL = {
  coeurs: [6, 4, 3], vitesse: [1.08, 0.88, 0.76], coup: [0.025, 0.0175, 0.0145], // par rang : vies, durée des coups, dégâts d'une frappe
  parade: [0.36, 0.28, 0.25], parfaite: 0.11, attente: 0.42, // fenêtre après le toucher, dont parfaite, puis repos
  esquive: 0.5, frappe: 0.13, // temps passé sur le côté, temps entre deux frappes
  posture: { parade: 0.24, esquive: 0.13, touche: -0.12 },
  ouvert: { parfaite: 1.3, posture: 2.6 },
  rage: [0.35, 0.88], // sous cette vie, il accélère
  salut: 1.6, garde: [0.55, 1],
};
export const TITRES = { croc: 'Dompteur de loups', reine: 'Coupe-fils', colosse: 'Brise-glace', rouge: 'Lame d’honneur', seigneur: 'Marche-braise', neant: 'Tueur de dragons' };

// Un coup : [genre, préparation]. P : à parer. F : feinte puis coup à parer. C, G, D : zone rouge au centre, ou seul abri à gauche / à droite.
// L (lourd) : comme C mais enlève deux vies. Un enchaînement par ligne ; le premier chiffre est le rang où il apparaît.
const STYLES = {
  croc: { aide: 'Il mord en rafale', s: [[1, 'P', 0.95, 'P', 0.5], [1, 'C', 0.95], [1, 'P', 0.9, 'P', 0.5, 'P', 0.5], [2, 'P', 0.8, 'C', 0.6, 'P', 0.6], [3, 'P', 0.8, 'P', 0.42, 'P', 0.42, 'P', 0.42]] },
  reine: { aide: 'Ses fils ferment les côtés', s: [[1, 'G', 1], [1, 'D', 1], [1, 'P', 0.95], [2, 'G', 0.95, 'D', 0.8], [3, 'D', 0.9, 'P', 0.65, 'G', 0.75]] },
  colosse: { aide: 'Lent, mais il écrase', s: [[1, 'L', 1.35], [1, 'P', 1.3], [1, 'P', 1.2, 'L', 1.1], [2, 'G', 1.1, 'L', 1], [3, 'L', 1, 'L', 0.85, 'P', 0.95]] },
  rouge: { aide: 'Il feinte : attends le vrai coup', s: [[1, 'P', 0.9], [1, 'F', 1.45], [1, 'P', 0.85, 'P', 0.6], [2, 'P', 0.8, 'F', 1.3], [3, 'F', 1.2, 'C', 0.6, 'P', 0.6]] },
  seigneur: { aide: 'Ses flammes tombent en série', s: [[1, 'C', 1, 'P', 0.75], [1, 'C', 1], [1, 'P', 0.9, 'P', 0.65], [2, 'G', 0.9, 'P', 0.65, 'D', 0.8], [3, 'C', 0.85, 'G', 0.75, 'P', 0.6, 'P', 0.5]] },
  neant: { aide: 'Son souffle balaie l’arène', s: [[1, 'G', 1, 'D', 0.85], [1, 'P', 0.95], [1, 'D', 1, 'P', 0.75], [2, 'D', 0.95, 'G', 0.8, 'D', 0.8], [3, 'F', 1.2, 'G', 0.75, 'D', 0.72, 'P', 0.6]] },
};
export const aideDuel = (id) => STYLES[id].aide;
const ZONES = { C: [0, 1, 0], L: [0, 1, 0], G: [0, 1, 1], D: [1, 1, 0] }; // gauche, centre, droite

export function creerDuel({ S, R, M, rng, emet }) {
  const gardiens = MONDES.map((m) => m.boss);
  const vaincu = (id) => S.meilleur > (gardiens.indexOf(id) + 1) * 5;
  const rangMax = (id) => Math.min(3, (S.duels[id] ?? 0) + 1);
  const ouvert = () => S.meilleur > 5;

  function commence(id, rang) {
    if (R.duel || !gardiens.includes(id) || !vaincu(id) || rang < 1 || rang > rangMax(id) || M.occupe()) return emet('refus');
    R.duel = {
      id, rang, monde: gardiens.indexOf(id), coeurs: DUEL.coeurs[rang - 1], max: DUEL.coeurs[rang - 1], vie: 1, posture: 0,
      phase: 'salut', t: DUEL.salut, seq: null, i: 0, derniere: null, coup: { k: 'P', t: 0, prep: 1, zones: null, feinte: false },
      voie: 0, voieT: 0, parade: -1, repos: 0, frappe: 0, duree: 0, parfaites: 0, res: null,
    };
    emet('duelCommence', R.duel);
  }
  const v = (q) => DUEL.vitesse[q.rang - 1] * (q.vie < DUEL.rage[0] ? DUEL.rage[1] : 1);
  function garde(q) { q.phase = 'garde'; q.t = rng.range(...DUEL.garde) * v(q); q.seq = null; }
  function prepare(q) {
    const [k, d] = [q.seq[q.i * 2 + 1], q.seq[q.i * 2 + 2]];
    const c = q.coup;
    c.k = k; c.prep = c.t = d * v(q); c.zones = ZONES[k] ?? null; c.feinte = k === 'F';
    emet('duelPrepare', c);
  }
  function enchaine(q) {
    const l = STYLES[q.id].s.filter((x) => x[0] <= q.rang && x !== q.derniere);
    q.seq = q.derniere = rng.pick(l);
    q.i = 0;
    q.phase = 'attaque';
    prepare(q);
  }
  function ouvre(q, t, parfaite) { q.phase = 'ouvert'; q.t = t; q.seq = null; if (!parfaite) q.posture = 0; emet('duelOuvert', { parfaite }); }
  function posture(q, n) { q.posture = Math.max(0, Math.min(1, q.posture + n)); return q.posture >= 1; }

  function impact(q) {
    const c = q.coup;
    const enZone = c.zones ? c.zones[q.voie + 1] : q.voie === 0;
    let plein = false;
    if (!c.zones && q.voie === 0 && q.parade >= 0) {
      const parfaite = q.parade <= DUEL.parfaite;
      q.parade = -1;
      q.repos = 0;
      emet('duelParade', { parfaite });
      if (parfaite) { q.parfaites++; posture(q, DUEL.posture.parade / 2); return ouvre(q, DUEL.ouvert.parfaite * (q.rang === 1 ? 1.15 : 1), true); }
      plein = posture(q, DUEL.posture.parade);
    } else if (enZone) {
      q.coeurs = Math.max(0, q.coeurs - (c.k === 'L' ? 2 : 1));
      posture(q, DUEL.posture.touche);
      emet('duelTouche', c);
      if (!q.coeurs) { fin(q, false); return; }
    } else {
      emet('duelEsquive', c);
      if (c.zones) plein = posture(q, DUEL.posture.esquive);
    }
    if (plein) return ouvre(q, DUEL.ouvert.posture, false);
    q.i++;
    if (q.i * 2 + 1 < q.seq.length) prepare(q); else garde(q);
  }
  function fin(q, gagne) {
    q.phase = 'fin';
    q.t = gagne ? 2.6 : 1.9;
    const neuf = gagne && (S.duels[q.id] ?? 0) < q.rang;
    if (neuf) { S.duels[q.id] = q.rang; S.eclats++; }
    q.res = { gagne, id: q.id, rang: q.rang, neuf, titre: neuf && q.rang === 1 ? TITRES[q.id] : null, duree: q.duree, coeurs: q.coeurs, parfaites: q.parfaites, vie: q.vie };
    emet('duelFini', q.res);
  }
  /** Toucher : frappe si le gardien est ouvert, sinon parade. */
  function touche() {
    const q = R.duel;
    if (!q) return;
    if (q.phase === 'ouvert') {
      if (q.frappe > 0) return;
      q.frappe = DUEL.frappe;
      q.vie = Math.max(0, q.vie - DUEL.coup[q.rang - 1]);
      emet('duelFrappe');
      if (q.vie <= 0) fin(q, true);
      return;
    }
    if ((q.phase !== 'attaque' && q.phase !== 'garde') || q.repos > 0 || q.voie) return;
    q.parade = 0;
    q.repos = DUEL.attente;
    emet('duelGarde');
  }
  function esquive(sens) {
    const q = R.duel;
    if (!q || q.phase === 'fin' || q.phase === 'salut') return;
    q.voie = sens < 0 ? -1 : 1;
    q.voieT = DUEL.esquive;
    q.parade = -1;
    q.repos = 0;
    emet('duelGlisse', q.voie);
  }
  function quitte() { const q = R.duel; if (q && q.phase !== 'fin') { R.duel = null; emet('duelFin', null); } }
  function maj(dt) {
    const q = R.duel;
    q.frappe -= dt;
    q.repos -= dt;
    if (q.phase !== 'salut' && q.phase !== 'fin') q.duree += dt;
    if (q.parade >= 0 && (q.parade += dt) > DUEL.parade[q.rang - 1]) q.parade = -1;
    if (q.voie && (q.voieT -= dt) <= 0) q.voie = 0;
    if (q.phase === 'attaque') { if ((q.coup.t -= dt) <= 0) impact(q); return; }
    if ((q.t -= dt) > 0) return;
    if (q.phase === 'garde') enchaine(q);
    else if (q.phase === 'fin') { R.duel = null; emet('duelFin', q.res); } else garde(q);
  }
  return { gardiens, vaincu, rangMax, ouvert, commence, touche, esquive, quitte, maj };
}
