// Le siège : toutes les ombres se battent en même temps contre trois vagues, puis un chef géant. Règles seulement, sans écran.
import { MONDES, ESP, PIEGES } from './donnees.js';

export const SIEGE = {
  pas: 10, // un siège tous les 10 portails
  mondes: [1, 3, 5, 0, 2, 4], // un monde différent à chaque fois
  vagues: [8, 11, 14], cases: 6, // monstres par vague, visibles en même temps
  vie: 2.4, chef: 46, att: 0.105, attChef: 1.4, // par rapport à un monstre du portail
  effectif: [3, 0.95], // ombres attendues au premier siège, puis en plus à chaque siège
  armee: 0.12, repos: 0.12, // vie en plus par ombre, soin entre deux vagues
  assaut: { temps: 13, force: 2.4, chef: 2, tape: 0.012 },
  tape: 0.5, tapeAttente: 0.12,
  seuils: [0.66, 0.33],
  or: 70, xp: 45,
};
// Le coup du chef, version bataille : k comme dans les combats de gardiens.
const AIDES = {
  meute: ['La meute', 'Tes compagnons chassent les loups d’abord'],
  cocon: ['Pluie de cocons', 'Tape pour délivrer tes compagnons'],
  glace: ['Mur de glace', 'Tape ou lance l’assaut pour le briser'],
  duel: ['Défi du chevalier', 'Toi seul : tes coups font ×4'],
  explosion: ['Pluie de feu', 'Tape ou lance l’assaut pour l’arrêter'],
  vol: ['Compagnons volés', 'Tape pour les reprendre'],
};
const DUREE = { meute: 12, cocon: 7, glace: 9, duel: 7, explosion: 5, vol: 7 };
const TAPES = { cocon: 9, glace: 12, explosion: 10, vol: 9 };
// Places des monstres : x et profondeur.
const CASES = [[560, 0.15], [610, 1.7], [700, 0.7], [760, 2.3], [835, 0.1], [860, 1.5]];

export function creerSiege({ S, R, M, T, rng, emet, xpOmbre }) {
  const info = (n = S.sieges + 1) => {
    const p = n * SIEGE.pas;
    const monde = SIEGE.mondes[(n - 1) % SIEGE.mondes.length];
    const base = T.monstreVie * T.monstreVieX ** (p - 1) * Math.min(12, SIEGE.effectif[0] + SIEGE.effectif[1] * (n - 1)) / SIEGE.effectif[0];
    const vie = base * SIEGE.vie;
    const total = vie * SIEGE.vagues.reduce((a, b) => a + b, 0) + base * SIEGE.chef;
    return { n, p, monde, chef: MONDES[monde].boss, vieMonstre: vie, vieChef: base * SIEGE.chef, total, att: T.monstreAtt * T.monstreAttX ** (p - 1) * SIEGE.att };
  };
  const ouvert = () => Math.floor((S.meilleur - 1) / SIEGE.pas) > S.sieges;
  const dpsArmee = () => { let v = M.dpsHeros(); for (const id in S.ombres) v += M.dpsOmbre(id); return v; };
  const vieArmee = () => M.vieMax() * (1 + SIEGE.armee * Object.keys(S.ombres).length);

  function commence() {
    const ids = Object.keys(S.ombres).filter((id) => ESP[id]);
    if (R.siege || !ouvert() || !ids.length || M.occupe() || R.ennemi?.special) return emet('refus');
    const f = info();
    R.siege = {
      ...f, phase: 'leve', t: 1.4 + ids.length * 0.07, duree: 0, vague: -1, reserve: 0, vie: 0, max: 0, charge: 0, tapeT: 0, piege: null, seuil: 0,
      ennemis: CASES.map(([x, z], i) => ({ i, x, z, id: null, vie: 0, max: 1, chef: false, vivant: false, ne: 0, t: 0 })),
      soldats: ids.map((id, i) => ({ i, id, t: 0.3 + rng.next() * 1.2, cible: -1, degats: 0, pris: false })),
      heros: { t: 0.4, impact: -1, cible: -1, degats: 0, combo: 0 }, res: null,
    };
    R.siege.vie = R.siege.max = vieArmee();
    emet('siegeCommence', R.siege);
  }

  function pose(e, id, vie, chef, ne) { Object.assign(e, { id, vie, max: vie, chef, vivant: true, ne, t: 1 + rng.next() * 1.4 }); if (chef) { e.x = 690; e.z = 0.35; } else [e.x, e.z] = CASES[e.i]; }
  function vague(q, v) {
    q.vague = v;
    q.phase = 'combat';
    if (v < SIEGE.vagues.length) {
      q.reserve = SIEGE.vagues[v];
      for (const e of q.ennemis) remplit(q, e, e.i * 0.12);
    } else {
      q.reserve = 0;
      pose(q.ennemis[0], q.chef, q.vieChef, true, 0.6);
    }
    emet('siegeVague', v);
  }
  function remplit(q, e, ne) {
    if (q.reserve <= 0) return;
    q.reserve--;
    pose(e, MONDES[q.monde].monstres[q.vague === 0 ? 0 : q.reserve % 2], q.vieMonstre, false, ne);
  }
  const vivants = (q) => { let n = 0; for (const e of q.ennemis) if (e.vivant) n++; return n; };
  // Cible au hasard parmi les vivants ; pendant la meute, les loups passent avant le chef.
  function vise(q) {
    let n = 0;
    const loups = q.piege?.k === 'meute';
    for (const e of q.ennemis) if (e.vivant && e.ne <= 0 && !(loups && e.chef)) n++;
    if (!n) return -1;
    let k = Math.floor(rng.next() * n);
    for (const e of q.ennemis) if (e.vivant && e.ne <= 0 && !(loups && e.chef) && k-- === 0) return e.i;
    return -1;
  }
  const bonne = (q, i) => i >= 0 && q.ennemis[i].vivant && q.ennemis[i].ne <= 0;

  function touche(q, e, n) {
    if (!e.vivant) return 0;
    if (e.chef && q.piege) n *= q.piege.k === 'glace' ? 0.2 : q.piege.k === 'meute' ? 0.35 : 1;
    n = Math.min(n, e.vie);
    e.vie -= n;
    if (e.vie > e.max * 1e-9) return n;
    e.vivant = false;
    S.tues++;
    emet('siegeMort', e);
    if (e.chef) { gagne(q); return n; }
    if (q.reserve > 0) remplit(q, e, 0.55);
    else if (q.vague < SIEGE.vagues.length && !vivants(q)) {
      q.phase = 'souffle';
      q.t = 1.5;
      q.vie = Math.min(q.max, q.vie + q.max * SIEGE.repos);
    }
    if (q.piege?.k === 'meute' && vivants(q) === 1) finPiege(q, true);
    return n;
  }
  function subit(q, n) {
    q.vie -= n;
    if (q.vie > 0 || q.phase === 'fin') return;
    q.vie = 0;
    q.phase = 'fin';
    q.t = 2;
    q.piege = null;
    q.res = { gagne: false, n: q.n, vague: q.vague, reste: q.vague < 3 ? null : q.ennemis[0].vie / q.ennemis[0].max };
    emet('siegePerdu', q.res);
  }
  function gagne(q) {
    q.phase = 'fin';
    q.t = 3;
    q.piege = null;
    S.sieges = q.n;
    const or = M.orMonstre() * M.multOr() * SIEGE.or;
    S.or += or;
    let montees = 0;
    for (const s of q.soldats) {
      const avant = S.ombres[s.id].niv;
      xpOmbre(s.id, M.xpMonstre(null, q.p) * SIEGE.xp, true);
      if (S.ombres[s.id].niv > avant) montees++;
    }
    q.res = { gagne: true, n: q.n, or, montees, duree: q.duree };
    emet('siegeGagne', q.res);
  }

  function piege(q) {
    const e = q.ennemis[0];
    if (q.piege || q.seuil >= SIEGE.seuils.length || e.vie / e.max > SIEGE.seuils[q.seuil]) return;
    q.seuil++;
    const { k } = PIEGES[q.chef];
    q.piege = { k, nom: AIDES[k][0], aide: AIDES[k][1], t: DUREE[k], max: DUREE[k], tapes: TAPES[k] ?? 0 };
    if (k === 'meute') for (let i = 1; i < 5; i++) pose(q.ennemis[i], MONDES[q.monde].monstres[1], q.vieMonstre, false, i * 0.1);
    if (k === 'cocon' || k === 'vol') q.soldats.forEach((s, i) => { s.pris = i % (k === 'vol' ? 3 : 2) === q.seuil % 2; });
    emet('siegePiege', q.piege);
  }
  function finPiege(q, brise) {
    const g = q.piege;
    q.piege = null;
    for (const s of q.soldats) s.pris = false;
    emet('siegeFinPiege', { k: g.k, brise });
    if (g.k === 'explosion' && !brise) subit(q, q.max * 0.25);
  }

  function tape() {
    const q = R.siege;
    if (!q || q.phase !== 'combat' || q.tapeT > 0) return;
    q.tapeT = SIEGE.tapeAttente;
    q.charge = Math.min(1, q.charge + SIEGE.assaut.tape);
    if (q.piege?.tapes > 0 && --q.piege.tapes <= 0) finPiege(q, true);
    if (q.phase !== 'combat') return;
    const i = bonne(q, q.heros.cible) ? q.heros.cible : vise(q);
    if (i < 0) return;
    const n = touche(q, q.ennemis[i], M.attaque() * SIEGE.tape);
    q.heros.degats += n;
    emet('siegeTape', { e: q.ennemis[i], n });
  }
  // Toute la troupe frappe d'un coup, sur tout ce qui est debout.
  function assaut() {
    const q = R.siege;
    if (!q || q.phase !== 'combat' || q.charge < 1 || !vivants(q)) return emet('refus');
    q.charge = 0;
    if (q.piege?.k === 'glace' || q.piege?.k === 'explosion') finPiege(q, true);
    const dps = dpsArmee();
    emet('siegeAssaut', q);
    for (const s of q.soldats) { s.degats += M.dpsOmbre(s.id) * SIEGE.assaut.force; s.t = Math.max(s.t, 0.55); }
    for (const e of q.ennemis) if (e.vivant && e.ne <= 0 && q.phase === 'combat') { const n = touche(q, e, dps * SIEGE.assaut.force * (e.chef ? SIEGE.assaut.chef : 1)); emet('siegeDegats', { e, n, gros: true }); }
  }
  function quitte() { const q = R.siege; if (q && q.phase !== 'fin') { R.siege = null; emet('siegeFin', null); } }

  function maj(dt) {
    const q = R.siege;
    q.tapeT -= dt;
    if (q.phase !== 'combat') {
      q.t -= dt;
      if (q.t > 0) return;
      if (q.phase === 'fin') { R.siege = null; emet('siegeFin', q.res); } else vague(q, q.vague + 1);
      return;
    }
    q.duree += dt;
    q.charge = Math.min(1, q.charge + dt / SIEGE.assaut.temps);
    if (q.vague === 3) piege(q);
    if (q.piege && (q.piege.t -= dt) <= 0) { finPiege(q, false); if (q.phase !== 'combat') return; }
    const duel = q.piege?.k === 'duel';
    // Héros
    const h = q.heros;
    const d = 1 / M.cadence();
    if (!bonne(q, h.cible)) h.cible = vise(q);
    h.t -= dt;
    if (h.t <= 0 && h.cible >= 0) { h.t = d; h.combo = (h.combo + 1) % 3; h.impact = d * 0.36; emet('siegeFrappe', { duree: d * 0.95, combo: h.combo }); }
    if (h.impact > 0 && (h.impact -= dt) <= 0 && bonne(q, h.cible)) {
      const crit = rng.chance(M.crit());
      const e = q.ennemis[h.cible];
      const n = touche(q, e, M.attaque() * M.elan() * (crit ? M.critDegats() : 1) * (duel ? 4 : 1));
      h.degats += n;
      emet('siegeDegats', { e, n, crit, heros: true });
      if (q.phase !== 'combat') return;
    }
    // Troupe
    for (const s of q.soldats) {
      if (duel || (s.pris && q.piege.k === 'cocon')) continue;
      if (!bonne(q, s.cible)) { s.cible = vise(q); s.t = Math.max(s.t, 0.35); }
      if (s.cible < 0) continue;
      s.t -= dt;
      if (s.t > 0) continue;
      s.t += 1 / ESP[s.id].vit;
      if (s.pris) { emet('siegeVole', s); subit(q, q.max * 0.006); if (q.phase !== 'combat') return; continue; }
      const crit = rng.chance(ESP[s.id].crit);
      const e = q.ennemis[s.cible];
      const n = touche(q, e, M.degatOmbre(s.id) * rng.range(0.9, 1.1) * (crit ? M.critDegats() : 1));
      s.degats += n;
      emet('siegeCoup', { s, e, n, crit });
      if (q.phase !== 'combat') return;
    }
    // Assaillants
    for (const e of q.ennemis) {
      if (!e.vivant) continue;
      if (e.ne > 0) { e.ne -= dt; continue; }
      e.t -= dt;
      if (e.t > 0) continue;
      e.t += e.chef ? 1.6 : 2;
      emet('siegeBlesse', e);
      subit(q, q.att * (e.chef ? SIEGE.attChef * SIEGE.cases : 1) * rng.range(0.85, 1.15));
      if (q.phase !== 'combat') return;
    }
  }
  return { info, ouvert, dpsArmee, vieArmee, commence, tape, assaut, quitte, maj };
}
