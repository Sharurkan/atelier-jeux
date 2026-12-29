// Le Pilleur des bois sculpté. C1 peau, C8 peau claire, C7 capuche et tunique, C10 cuir, C2 or, C9 lames, Ce yeux, Cr contre-jour
export const BETES = {
  pilleur: { u: .55, rayon: 17, corps: 'gobelin', pied: [-8, 0], tete: [-26, -212], torse: [0, -120], dos: [62, -168], yeux: [[-49, -169, 7]], par: {},
    coul: { C1: '#8c8c68', C2: '#ffc63a', C7: '#6e2740', C8: '#bdb88c', C9: '#b4c2e2', C10: '#74452c', Cg: '#c02860', Ce: '#ffb03a', Cr: '#e8f0b0' } },
};
export { os, film } from './poses.mjs';
export const vue = [-330, -380, 560, 440];
export const remplace = () => ({});
// il plonge en avant autour du bassin
export const lieu = (B, [x, y], pose, tete) => { if (!pose || !tete) return [x, y]; const a = -.17, u = x - 19, v = y + 82; return [19 + u * Math.cos(a) - v * Math.sin(a) - 15, -82 + u * Math.sin(a) + v * Math.cos(a)]; };
