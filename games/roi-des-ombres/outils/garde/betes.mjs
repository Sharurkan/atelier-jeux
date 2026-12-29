// Le Garde creux sculpté : une armure vide, tenue par le feu. C9 acier, C1 mailles, C7 étoffe, C2 dorures, C10 bois et cuir, Cg flamme intérieure, Cr contre-jour
export const BETES = {
  garde: { u: .55, rayon: 16, corps: 'chevalier', pied: [0, 0], tete: [-36, -286], torse: [0, -180], dos: [44, -214], yeux: [[-49, -250, 6]], yeuxA: [[-76, -255, 6]], par: {},
    coul: { C1: '#3c3f5a', C2: '#b08c4c', C7: '#8c2038', C8: '#c4cade', C9: '#545b7e', C10: '#4a3038', Cg: '#ff2c40', Ce: '#ff2c40', Cr: '#c8d4ff' } },
};
export { os, film } from './poses.mjs';
export const vue = [-390, -540, 710, 570];
export const remplace = () => ({});
export const lieu = (B, [x, y], pose, tete) => { if (!pose || !tete) return [x, y]; const a = -.13, u = x - 10, v = y + 120; return [10 + u * Math.cos(a) - v * Math.sin(a) - 12, -120 + u * Math.sin(a) + v * Math.cos(a)]; };
