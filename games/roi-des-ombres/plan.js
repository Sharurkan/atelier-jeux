// Plan de talents : une liste d'achats faite une fois. Les éclats la suivent dans l'ordre, dès qu'il y en a assez.
import { TALENTS } from './donnees.js';

const MAX = 99; // lignes gardées
const CONSEILLE = 90; // le conseil laisse un peu de place pour en ajouter à la main
const VUES = 9; // lignes par page à l'écran
// Le meilleur ordre trouvé en simulant des parties entières depuis zéro (DESIGN.md, « Plan conseillé »). Mémoire compte beaucoup : les ombres portent la suite.
const CONSEIL = [['butin', 3], ['lame', 4], ['serment', 4], ['cuir', 3], ['heritage', 1], ['cour', 2], ['moisson', 10], ['serment', 10], ['butin', 10], ['memoire', 5], ['rafale', 3], ['lame', 10], ['traque', 4], ['meute', 5], ['bourreau', 5], ['jumelle', 1], ['oeil', 5], ['precision', 5], ['cuir', 10], ['cour', 5], ['traque', 7], ['garde', 5], ['rabais', 5], ['primes', 5], ['lien', 5], ['revanche', 2], ['sillage', 5], ['rafale', 5], ['charge', 3], ['deferlante', 5], ['elan', 5], ['savoir', 5], ['sangfroid', 3], ['seve', 5], ['epines', 5], ['revanche', 4], ['dormeur', 5], ['corrupteur', 4], ['souffle', 1], ['etoile', 3], ['flair', 5], ['veillee', 3], ['grimpeur', 5]];
// Puis les talents sans limite, tous ensemble, par paliers : rang 10, 30, 50… L'or d'abord, il paie le reste.
const SANS_FIN = ['orSF', 'destinSF', 'ombreSF', 'lameSF', 'vieSF'];
export function creerPlan({ S, M, emet }) {
  const n = (id) => S.talents[id] ?? 0;
  const borne = (id, r) => Math.min(TALENTS[id].max, r);
  const q = S.plan;
  S.plan = { on: q?.on === true, l: (Array.isArray(q?.l) ? q.l : []).filter((e) => e && Object.hasOwn(TALENTS, e.id) && Number.isInteger(e.r) && e.r > 0 && e.r < 1e4).slice(0, MAX).map((e) => ({ id: e.id, r: borne(e.id, e.r) })) };
  const range = () => { S.plan.l = S.plan.l.filter((e) => n(e.id) < e.r); };
  range();
  const prevu = (id) => S.plan.l.reduce((a, e) => (e.id === id ? Math.max(a, e.r) : a), n(id));
  const cout = (id, de, a) => { let s = 0; for (let r = de; r < a; r++) s += TALENTS[id].cout(r); return s; };
  /** Le prochain achat : un talent encore fermé demande d'abord celui d'avant. */
  function prochain() {
    let id = S.plan.l[0]?.id;
    while (id && !M.ouvert(id)) id = TALENTS[id].avant;
    return id;
  }
  function suis() {
    if (!S.plan.on) return 0;
    let fait = 0;
    for (range(); S.plan.l.length && fait < 500; range()) {
      const id = prochain();
      const c = TALENTS[id].cout(n(id));
      if (S.eclats < c) break;
      S.eclats -= c; S.talents[id] = n(id) + 1; fait++;
    }
    if (fait) emet('plan', fait);
    return fait;
  }
  return {
    VUES, prevu, prochain, suis,
    prix: (e, i) => { const de = S.plan.l.slice(0, i).reduce((a, x) => (x.id === e.id ? Math.max(a, x.r) : a), n(e.id)); return cout(e.id, de, e.r); },
    /** Un rang de plus au plan ; les talents qu'il demande passent avant lui. */
    ajoute(id) {
      const r = prevu(id) + 1;
      if (r > TALENTS[id].max) return emet('refus');
      const l = S.plan.l;
      if (l.at(-1)?.id === id) l.at(-1).r = r;
      else {
        const suite = []; for (let a = TALENTS[id].avant; a && !prevu(a); a = TALENTS[a].avant) suite.unshift({ id: a, r: 1 });
        if (l.length + suite.length + 1 > MAX) return emet('refus');
        l.push(...suite, { id, r });
      }
      suis();
    },
    regle(i, d) { // un rang de plus ou de moins ; sous le rang déjà appris, la ligne part
      const e = S.plan.l[i]; if (!e) return;
      e.r = borne(e.id, e.r + d); range(); if (d > 0) suis();
    },
    monte(i) { const l = S.plan.l; if (i > 0 && l[i]) { [l[i - 1], l[i]] = [l[i], l[i - 1]]; suis(); } },
    /** Tout le conseil d'un coup, dix pages : de quoi jouer très longtemps sans y revenir. */
    conseille() {
      const l = S.plan.l = [];
      const ajoute = (id, r) => { if (l.length < CONSEILLE && prevu(id) < r) l.push({ id, r }); };
      for (const [id, r] of CONSEIL) ajoute(id, r);
      for (let r = 10; l.length < CONSEILLE; r += 20) for (const id of SANS_FIN) ajoute(id, r);
      suis();
    },
    active() { S.plan.on = !S.plan.on; suis(); },
  };
}
