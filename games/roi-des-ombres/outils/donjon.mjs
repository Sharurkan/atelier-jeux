// Joue des descentes toutes seules : node games/roi-des-ombres/outils/donjon.mjs [descentes par case]
// Trois façons de jouer : au hasard, en réfléchissant un peu, et en réfléchissant avec le doigt (tapes et sceaux brisés).
import { creerPartie } from '../logique.js';
import { DONJON, POUVOIR } from '../donjon.js';
const N = +process.argv[2] || 60;
Object.assign(DONJON, JSON.parse(process.env.REGLAGE ?? '{}'));
let g = 1;
const next = () => { g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rng = { next, range: (a, b) => a + (b - a) * next(), pick: (a) => a[Math.floor(next() * a.length)], chance: (p) => next() < p };
const base = { v: 2, or: 0, armes: { rouille: { niv: 4, et: 2 } }, arme: 'rouille', tenues: [0], tenue: 0, ames: [], essence: 20, sansSurprise: 0 };
export const PROFILS = {
  'portail 12': { ...base, niv: 12, force: 43, vita: 43, agi: 12, crit: 12, portail: 12, record: 12, meilleur: 12, ombres: { croc: { niv: 12, xp: 0 }, loup: { niv: 8, xp: 0 } }, equipe: ['croc', 'loup'] },
  'portail 60': { ...base, niv: 45, force: 190, vita: 190, agi: 45, crit: 45, portail: 60, record: 60, meilleur: 64, ombres: Object.fromEntries(['croc', 'reine', 'rouge', 'neant', 'loup'].map((i) => [i, { niv: 60, xp: 0, pal: 1 }])), equipe: ['croc', 'reine', 'rouge', 'neant', 'loup'] },
  'juste après un Éveil': { ...base, niv: 1, force: 5, vita: 5, agi: 0, crit: 0, portail: 1, record: 1, meilleur: 64, eveils: 4, ombres: { neant: { niv: 60, xp: 0, pal: 1 } }, equipe: ['neant'] },
};
/** Une descente. Renvoie { gagne, salle, duree }. */
export function joue(sauve, diff, style) {
  const P = creerPartie({ rng, sauve: structuredClone(sauve) });
  const { S, R, M, A } = P;
  S.donjon.max = diff - 1;
  A.donjon(diff);
  let t = 0;
  let tape = 0;
  const note = (id) => { const p = POUVOIR[id]; const d = R.donjon; const pv = R.vie / M.vieMax(); return p.r * 2 + ((d.fam[p.f] === 2) ? 3 : d.fam[p.f] * 0.5) + (p.f === 'sang' ? (pv < 0.5 ? 3 : 0) : 1) + (id === 'fiole' ? (pv < 0.45 ? 4 : -4) : 0); };
  for (let i = 0; i < 60 * 1200 && R.donjon; i++) {
    const d = R.donjon;
    const sage = style > 0;
    const pv = R.vie / M.vieMax();
    if (d.phase === 'pouvoirs') { t += 4; A.donjonPouvoir(sage ? d.cartes.indexOf([...d.cartes].sort((a, z) => note(z) - note(a))[0]) : Math.floor(next() * d.cartes.length)); continue; }
    if (d.phase === 'autel') { t += 3; A.donjonAutel(sage ? pv > 0.6 : next() < 0.5); continue; }
    if (d.phase === 'portes') { t += 3; const v = { repos: pv < 0.6 ? 5 : 0, elite: pv > 0.7 ? 4 : 1, combat: 3, autel: pv > 0.7 ? 3.5 : 0, tresor: 1 }; A.donjonPorte(sage && d.portes.length > 1 ? +(v[d.portes[1]] > v[d.portes[0]]) : Math.floor(next() * d.portes.length)); continue; }
    if (d.phase === 'fin') return { gagne: d.res.gagne, salle: d.res.salle, duree: t, essence: d.res.essence };
    if (R.charge >= 1) A.technique();
    if (style === 2 && (tape += 1 / 60) > 0.25) { tape = 0; A.tape(); }
    P.maj(1 / 60);
    t += 1 / 60;
  }
  return { gagne: false, salle: -1, duree: t, essence: 0 };
}
if (process.argv[1].endsWith('donjon.mjs') && process.argv[1].includes('outils')) {
  for (const [nom, p] of Object.entries(PROFILS)) for (const style of [0, 1, 2]) {
    const cases = [1, 3, 5, 8, 12].map((diff) => {
      const r = Array.from({ length: N }, () => joue(p, diff, style));
      const v = r.filter((x) => x.gagne);
      return `d${diff} ${String(Math.round((v.length / N) * 100)).padStart(3)} % (salle ${(r.reduce((a, x) => a + x.salle, 0) / N).toFixed(1)}, ${Math.round(r.reduce((a, x) => a + x.duree, 0) / N)} s)`;
    });
    console.log(`${nom.padEnd(21)} ${['hasard  ', 'réfléchi', 'au doigt'][style]}  ${cases.join('  ')}`);
  }
}
