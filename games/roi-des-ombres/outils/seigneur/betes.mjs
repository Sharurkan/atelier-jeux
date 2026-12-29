// Le Seigneur du brasier sculpté : taureau-démon colossal, ailes de feu, marteau d'obsidienne. C1 peau, C2 or, C7 étoffe, C10 obsidienne et cornes, Cg feu, Cr contre-jour
export const BETES = {
  seigneur: { u: .5, rayon: 20, corps: 'demon', pied: [10, 0], tete: [-50, -312], torse: [0, -220], dos: [50, -260], yeux: [[-42, -261, 5]], yeuxA: [[-64, -253, 5]], par: {},
    coul: { C1: '#a8242f', C2: '#e0a23c', C7: '#3a0f1e', C8: '#d8483a', C9: '#5a4650', C10: '#33232e', Cg: '#ff7414', Ce: '#ffb02b', Cr: '#ffb060' } },
};
export { os, film } from './poses.mjs';
export const vue = [-420, -690, 780, 710];
export const remplace = () => ({});
export const lieu = (B, [x, y], pose, tete) => { if (!pose || !tete) return [x, y]; const a = -.10, u = x - 20, v = y + 120; return [20 + u * Math.cos(a) - v * Math.sin(a) - 10, -120 + u * Math.sin(a) + v * Math.cos(a)]; };
