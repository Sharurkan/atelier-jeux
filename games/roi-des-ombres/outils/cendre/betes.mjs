// Le Démon de cendre sculpté : maigre, brûlé de l'intérieur, ailes calcinées. C1 cendre, C7 charbon, C8 membrane, C10 cornes, Cg braise, Cr contre-jour
export const BETES = {
  cendre: { u: .53, rayon: 16, corps: 'demon', pied: [10, 0], tete: [-50, -282], torse: [6, -196], dos: [40, -236], yeux: [[-44, -243, 5]], yeuxA: [[-70, -231, 5]], bouche: [-92, -214], par: {},
    coul: { C1: '#c4b0ae', C2: '#8a7478', C7: '#46333d', C8: '#7c1f2e', C9: '#7a6a70', C10: '#33252f', Cg: '#ff5a1e', Ce: '#ff7a2b', Cr: '#ffb07a' } },
};
export { os, film } from './poses.mjs';
export const vue = [-330, -560, 680, 580];
export const remplace = () => ({});
export const lieu = (B, [x, y], pose, tete) => { if (!pose || !tete) return [x, y]; const a = -.14, u = x - 20, v = y + 110; return [20 + u * Math.cos(a) - v * Math.sin(a) - 12, -110 + u * Math.sin(a) + v * Math.cos(a)]; };
