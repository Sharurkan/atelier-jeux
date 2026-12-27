// Les trouvailles : obstacles et surprises qui n'existent que dans UN seul monde (demande de Bryan : pas de redondance).
// Chaque trouvaille est une fonction (x) => objet, avec x = { s, a (réglages), piste, W, c, barrieres, ySol, maille, instances, pose, mat, brille, clair, ponts }.
// L'objet rendu peut avoir :
//   maj(J, dt, t)      logique, appelée quand la boule est à moins de `portee` ; J = la boule et les outils du jeu (voir main.js)
//   dessine(t, sBoule) dessin, appelé quand elle est visible
//   cout(u, t)         pour le pilote automatique : à éviter à cet endroit, au temps t
//   cible(b, t) / vmax(b, t)   pour le pilote : où viser, à quelle vitesse au plus
//   remise()           la boule repart d'un point de passage
import { MONDES_A } from './trouvailles-a.js';
import { MONDES_B } from './trouvailles-b.js';
import { MONDES_C } from './trouvailles-c.js';

export const TROUVAILLES = { ...MONDES_A, ...MONDES_B, ...MONDES_C };

export function creerTrouvailles(liste, outils) {
  const L = liste.map(([t, s, ...a]) => {
    const meshes = [], suivi = (f) => (...k) => { const o = f(...k); meshes.push(o); return o; };
    const g = TROUVAILLES[t]({ ...outils, s, a, W: outils.piste.largeur(s), maille: suivi(outils.maille), instances: suivi(outils.instances) });
    return { t, s, long: 0, portee: 12, ...g, meshes };
  });
  return {
    liste: L,
    maj(J, dt, t) {
      for (const g of L) if (g.maj && J.b.s > g.s - g.portee && J.b.s < g.s + g.long + g.portee) g.maj(J, dt, t);
    },
    dessine(t, s, pos) {
      for (const g of L) {
        const vu = s > g.s - 130 && s < g.s + g.long + 25;
        for (const o of g.meshes) o.visible = vu;
        if (vu) g.dessine?.(t, s, pos);
      }
    },
    remise() { for (const g of L) g.remise?.(); },
  };
}
