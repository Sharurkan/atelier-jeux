// Le palais des ombres : une salle à décorer où vivent les ombres. Règles seulement, sans écran.
import { ESP } from './donnees.js';

export const PALAIS = {
  portail: 8, // il s'ouvre après ce portail
  xp: 0.15, // part d'XP gagnée par les ombres au repos
  cadeau: { or: [12, 25, 60], essence: 0.08 }, // en monstres, par rareté ; chance d'une essence
  etapes: [0, 3, 6, 12], final: 3, // éclats quand tout est posé
};
export const ETAPES = ['Ruine', 'Vieille salle', 'Grand hall', 'Palais des ombres'];
export const STYLES = ['Nuit', 'Royal', 'Cristal'];
// prix : en or, styles Nuit et Royal, les mêmes à tous les portails. Nuit se paie des portails 9 à 32, Royal de 38 à 72. si : ce qui offre le style Cristal [quoi, combien].
export const MEUBLES = [
  { id: 'trone', nom: 'Le trône', prix: [1.2e8, 6e15], si: ['sieges', 3] },
  { id: 'tapis', nom: 'Le tapis', prix: [12000, 6e9], si: ['duels', 2] },
  { id: 'vitrail', nom: 'Le vitrail', prix: [1e7, 1.5e14], si: ['tour', 20] },
  { id: 'statues', nom: 'Les statues', prix: [2e7, 6e14], si: ['duels', 6] },
  { id: 'tentures', nom: 'Les tentures', prix: [25000, 2e10], si: ['sieges', 1] },
  { id: 'lustre', nom: 'Les lustres', prix: [300000, 1e12], si: ['tour', 10] },
  { id: 'cheminee', nom: 'La cheminée', prix: [1.5e6, 1e13], si: ['duels', 4] },
  { id: 'coussin', nom: 'Le grand coussin', prix: [4000, 1.5e9], si: ['ombres', 12] },
  { id: 'armes', nom: 'Le râtelier d’armes', prix: [60000, 8e10], si: ['duels', 9] },
  { id: 'bibliotheque', nom: 'La bibliothèque', prix: [3e6, 3e13], si: ['tour', 30] },
  { id: 'table', nom: 'La table du conseil', prix: [120000, 2.5e11], si: ['sieges', 2] },
  { id: 'fontaine', nom: 'La fontaine', prix: [600000, 3e12], si: ['tour', 5] },
];
const MEUBLE = Object.fromEntries(MEUBLES.map((m) => [m.id, m]));

export function creerPalais({ S, M, tal, rng, emet, xpOmbre, horloge }) {
  const P = S.palais;
  const jour = () => { const d = new Date(horloge()); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); };
  const compte = { sieges: () => S.sieges, tour: () => S.tour, ombres: () => Object.keys(S.ombres).length, duels: () => Object.values(S.duels).reduce((a, b) => a + b, 0) };
  const ouvert = () => S.meilleur > PALAIS.portail;
  const poses = () => Object.keys(P.meubles).length;
  const etape = (n = poses()) => PALAIS.etapes.filter((x) => n >= x).length - 1;
  const eu = (id, s) => !!P.eus[id]?.includes(s);
  const prix = (id, s) => MEUBLE[id].prix[s];
  /** Style Cristal : où en est l'exploit demandé. */
  const exploit = (id) => { const [k, n] = MEUBLE[id].si; const a = compte[k](); return { k, n, a, ok: a >= n }; };
  const auRepos = (id) => !!S.ombres[id] && !S.equipe.includes(id) && !M.enMission(id); // celles-là vivent au palais
  const cadeau = (id) => ouvert() && auRepos(id) && jour() > (P.cadeaux[id] ?? -1);
  const reposent = () => Object.keys(S.ombres).filter(auRepos);

  function pose(id, s) {
    if (!ouvert() || !MEUBLE[id] || !STYLES[s]) return emet('refus');
    if (!eu(id, s)) {
      if (s === 2) { if (!exploit(id).ok) return emet('refus'); } else {
        const c = prix(id, s);
        if (S.or < c) return emet('refus');
        S.or -= c;
      }
      (P.eus[id] ??= []).push(s);
    } else if (P.meubles[id] === s) return;
    const avant = etape();
    P.meubles[id] = s;
    emet('palaisPose', { id, s });
    if (etape() > avant) {
      const fini = etape() === ETAPES.length - 1 && !P.fini;
      if (fini) { P.fini = true; S.eclats += PALAIS.final; }
      emet('palaisEtape', { e: etape(), fini });
    }
  }
  function caresse(id) {
    if (!auRepos(id)) return;
    let don = null;
    if (cadeau(id)) {
      P.cadeaux[id] = jour();
      don = rng.chance(PALAIS.cadeau.essence) ? { essence: 1 } : { or: PALAIS.cadeau.or[ESP[id].rar] * M.orMonstre() * M.multOr() };
      if (don.or) S.or += don.or; else S.essence += 1;
    }
    emet('palaisCaresse', { id, don });
  }
  /** Les ombres au repos apprennent un peu en écoutant les autres. */
  function repos(n) { if (ouvert()) for (const id of reposent()) xpOmbre(id, n * (PALAIS.xp + tal('veillee')), true); }
  return { ouvert, poses, etape, eu, prix, exploit, cadeau, auRepos, reposent, pose, caresse, repos };
}
