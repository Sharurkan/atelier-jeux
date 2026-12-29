// Le Roi creux sculpté : squelette-roi à quatre bras, auréole d'épées, une âme dans la cage. C1 os, C2 or, C7 manteau, C8 doublure, C9 lames, C10 poignées, Cg âme, Cr contre-jour
export const BETES = {
  creux: { u: .5, rayon: 18, corps: 'spectre', pied: [26, 0], tete: [-30, -372], torse: [4, -236], dos: [50, -290], yeux: [[-31, -317, 4], [-49, -317, 4]], yeuxA: [[-51, -313, 4], [-69, -313, 4]], par: {},
    coul: { C1: '#eadfc4', C2: '#dda43a', C7: '#332843', C8: '#7a2240', C9: '#b4b0cf', C10: '#2a2032', Cg: '#3df08a', Ce: '#8dffb0', Cr: '#a8ffd0' } },
};
export { os, film } from './poses.mjs';
export const vue = [-460, -690, 880, 710];
export const remplace = () => ({});
export const lieu = (B, [x, y], pose, tete) => { if (!pose || !tete) return [x, y]; const a = -.07, u = x - 20, v = y + 130; return [20 + u * Math.cos(a) - v * Math.sin(a) - 10, -130 + u * Math.sin(a) + v * Math.cos(a)]; };
