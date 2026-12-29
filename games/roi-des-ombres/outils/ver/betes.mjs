// Le Jeune dragon sculpté : une vouivre, deux pattes et des ailes qui servent de bras. C1 écailles, C2 cornes, C7 membranes, C8 ventre, Cg feu et langue, Ce yeux, Cr contre-jour
export const BETES = {
  ver: { u: .56, rayon: 20, corps: 'dragon', pied: [14, 0], tete: [-66, -286], torse: [0, -150], dos: [50, -190], yeux: [[-63, -247, 5]], yeuxA: [[-50, -265, 5]], bouche: [-104, -222], par: {},
    coul: { C1: '#2b8fa6', C2: '#efe2bd', C7: '#f0862e', C8: '#f3dfae', C9: '#7a6a70', C10: '#1b4b68', Cg: '#ff5f2e', Ce: '#ffd62e', Cr: '#a8f4ff' } },
};
export { os, film } from './poses.mjs';
export const vue = [-360, -590, 740, 610];
export const remplace = () => ({});
export const lieu = (B, [x, y], pose, tete) => { if (!pose || !tete) return [x, y]; const a = .16, u = x - 60, v = y + 100; return [60 + u * Math.cos(a) - v * Math.sin(a) - 6, -100 + u * Math.sin(a) + v * Math.cos(a)]; };
