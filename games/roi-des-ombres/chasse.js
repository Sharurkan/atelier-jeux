// Chasser une ombre manquante : retourner au portail où vit son maître, puis revenir au portail quitté, au même point.
import { MONDES, ESP } from './donnees.js';

export function creerChasse({ S, R, M, emet, enTour }) {
  const lieu = (id) => (ESP[id]?.mythe ? Math.floor((ESP[id].mythe - 1) / 5) % MONDES.length : MONDES.findIndex((m) => m.boss === id || m.monstres.includes(id)));
  /** Portails du premier voyage où cette âme se gagne. */
  function portails(id) {
    if (ESP[id]?.mythe) return [ESP[id].mythe]; // passé dans une vie d'avant sans le voir : on peut revenir le battre
    const base = lieu(id) * 5;
    const m = MONDES[lieu(id)];
    return m.boss === id ? [base + 5] : [1, 2, 3, 4].map((k) => base + k).filter((p) => m.monstres[p % 2] === id);
  }
  const enReserve = (id) => S.ames.some((a) => a.replace('!', '') === id);
  /** 'eue', 'reserve', 'loin' (pas encore passé), 'attend' (occupé ailleurs) ou 'ok'. */
  function etat(id) {
    if (S.ombres[id]) return 'eue';
    if (enReserve(id)) return 'reserve';
    if (S.portail <= portails(id)[0]) return 'loin';
    return S.chasse || M.occupe() || enTour() || R.rouge || R.phase === 'repli' || R.phase === 'choix' ? 'attend' : 'ok';
  }
  const place = (vague, bossOk, retour, evt) => Object.assign(R, { vague, bossOk, retour, evt, ennemi: null, impact: -1, piege: null, phase: 'marche', t: 1, vie: M.vieMax() });
  function pars(id) {
    if (!ESP[id] || etat(id) !== 'ok') return emet('refus');
    S.chasse = { id, de: S.portail, vague: R.vague, bossOk: R.bossOk, retour: R.retour, evt: R.evt };
    S.portail = portails(id)[0];
    place(M.vagues(), true, 0, null); // son maître attend déjà
    emet('chasse', S.chasse.de);
  }
  /** Retour au portail quitté. Sans bruit au chargement et pendant une absence. */
  function rentre(muet = false) {
    const c = S.chasse;
    if (!c) return;
    const p = S.portail;
    S.chasse = null;
    S.portail = c.de;
    if (R.choix && !R.choix.main) Object.assign(R, { vague: c.vague, bossOk: c.bossOk, retour: c.retour, evt: c.evt });
    else place(c.vague, c.bossOk, c.retour, c.evt);
    if (!muet) emet('chasseFin', p);
  }
  return { portails, etat, pars, rentre, lieu };
}
