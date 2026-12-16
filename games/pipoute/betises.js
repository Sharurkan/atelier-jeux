// Les bêtises de Pipou : de temps en temps, quand tout est calme, il fait l'andouille. Rien à faire, juste à regarder.
import { P, accessoires } from './personnages.js';
const { rond, lisse, peindre, remplir, ligne } = accessoires;

/** duree en secondes, dit : [à quel moment, quoi], eau : possible sous l'eau. */
export const BETISES = {
  glisse: { duree: 3.6, dit: [1.7, 'C\'était voulu.'] },
  ronfle: { duree: 6.5, dit: [4.3, 'Je dormais pas !'], eau: true },
  queue: { duree: 4.6, dit: [3.1, 'Elle est rapide !'], eau: true },
  atchoum: { duree: 4, dit: [2, 'Pardon, l\'étage.'], eau: true },
  panier: { duree: 5.2, dit: [1.6, 'Qui a éteint la lune ?'], eau: true },
  danse: { duree: 5, dit: [3.2, 'Personne n\'a vu ?'], eau: true },
  prout: { duree: 3.8, dit: [1.3, 'C\'est l\'arbre qui craque.'], eau: true },
};
const borne = (v) => Math.max(0, Math.min(1, v));
/** Dessine Pipou en pleine bêtise. loup(x, y, s, pose, options) le dessine avec sa cape du moment. */
export function dessinerBetise(c, b, x, y, s, t, loup) {
  const u = b.t;
  if (b.id === 'glisse') {
    const k = borne(u / 0.9); c.globalAlpha = borne(BETISES.glisse.duree - u); remplir(c, rond(x - b.sens * 50, y + 1, 40, 7), '#8fd4ea'); remplir(c, rond(x - b.sens * 60, y - 1, 12, 2.4), '#ffffff'); c.globalAlpha = 1;
    c.save(); c.translate(x, y - Math.sin(k * Math.PI) * 46 - 34 * s); c.rotate(b.sens * k * Math.PI * 2); loup(0, 34 * s, s, k < 1 ? 'joie' : 'assis', { sansOmbre: true }); c.restore();
    if (k === 1 && u < 2) for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; accessoires.etoile(c, x + Math.cos(a) * 34, y - 124 * s + Math.sin(a) * 8, 7, P.miel, a, 2); }
  } else if (b.id === 'ronfle') {
    const dort = u < 4; loup(x, y, s, dort ? 'dodo' : 'joie', {});
    if (dort) { const r = 5 + (u % 2) * 8; c.globalAlpha = 0.8; peindre(c, rond(x - 14 * s - r, y - 34 * s, r), '#c8ecff', '#ffffff', 2.4); c.globalAlpha = 1; }
  } else if (b.id === 'queue') {
    const tourne = u < 3; loup(x + (tourne ? Math.cos(u * 11) * 14 : 0), y, s, tourne ? 'marche' : 'assis', { miroir: tourne && Math.sin(u * 11) > 0 });
    if (!tourne) for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; accessoires.etoile(c, x + Math.cos(a) * 32, y - 122 * s + Math.sin(a) * 8, 6, P.miel, a, 2); }
  } else if (b.id === 'atchoum') {
    const recul = u > 1.5 && u < 2.2 ? (2.2 - u) / 0.7 : 0, prepare = u < 1.5 ? u / 1.5 : 0;
    c.save(); c.translate(x - b.sens * recul * 26, y); c.scale(1 - prepare * 0.05, 1 + prepare * 0.09); loup(0, 0, s, 'assis', { penche: -prepare * 0.22 + recul * 0.35 }); c.restore();
    if (u > 1.5 && u < 2.4) for (let i = 0; i < 9; i++) { const k = (u - 1.5) / 0.9, a = (i - 4) * 0.2; c.globalAlpha = 1 - k; peindre(c, lisse([[x + b.sens * (20 + Math.cos(a) * 110 * k), y - 62 + Math.sin(a) * 90 * k, 1], [x + b.sens * (27 + Math.cos(a) * 110 * k), y - 70 + Math.sin(a) * 90 * k], [x + b.sens * (34 + Math.cos(a) * 110 * k), y - 62 + Math.sin(a) * 90 * k, 1]]), ['#8fd08a', P.miel, P.rose][i % 3], P.encre, 1.8); } c.globalAlpha = 1;
  } else if (b.id === 'panier') {
    const tombe = borne(u / 0.4), part = borne((u - 4.3) / 0.6), marche = u > 0.8 && u < 4; loup(x, y, s, marche ? 'marche' : 'assis', { miroir: marche && Math.cos((u - 0.8) * 2) < 0 });
    c.save(); c.translate(x + (marche ? (Math.cos((u - 0.8) * 2) < 0 ? -1 : 1) * 31 * s : 0) + part * 60, y - 108 * s - (1 - tombe) * 90 - part * 40); c.rotate(Math.sin(u * 8) * 0.06 + part * 2); c.globalAlpha = 1 - part;
    peindre(c, lisse([[-38, 22, 1], [-32, -26], [0, -38], [32, -26], [38, 22, 1]]), P.mielFonce, P.encre, 3.4); for (const z of [-14, 2]) ligne(c, [[-32, z], [0, z + 4], [32, z]], P.boisFonce, 2.6); for (const z of [-18, 0, 18]) ligne(c, [[z * 0.6, -32], [z, 18]], P.boisFonce, 2.2); ligne(c, [[-40, 22], [40, 22]], P.encre, 8); ligne(c, [[-40, 22], [40, 22]], P.miel, 4.4); c.restore();
  } else if (b.id === 'danse') {
    const d = u < 3; c.save(); c.translate(x + (d ? Math.sin(u * 5) * 18 : 0), y); c.rotate(d ? Math.sin(u * 10) * 0.16 : 0); loup(0, 0, s, d ? 'joie' : 'assis', { miroir: d && Math.sin(u * 5) < 0 }); c.restore();
    if (d) for (let i = 0; i < 3; i++) { const k = (u * 0.6 + i / 3) % 1, X = x - 46 + i * 46, Y = y - 90 - k * 50; c.globalAlpha = Math.sin(k * Math.PI); ligne(c, [[X + 5, Y], [X + 5, Y - 18], [X + 13, Y - 14]], P.creme, 3); remplir(c, rond(X, Y, 6, 4.6, -0.3), P.creme); } c.globalAlpha = 1;
  } else { // prout : il saute, surpris, puis regarde ailleurs
    const k = borne((u - 0.5) / 0.5); loup(x, y - Math.sin(k * Math.PI) * 40, s, u < 0.5 ? 'assis' : k < 1 ? 'joie' : 'assis', { regard: u > 1 ? -b.sens : 0 });
  }
}
