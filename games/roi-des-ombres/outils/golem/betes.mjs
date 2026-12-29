// Les golems sculptés en blocs taillés. C1 roche, C7 roche du fond, C8 neige, Cg glace et lueur, Ce yeux, Cr contre-jour
export const BETES = {
  colosse: { u: .5, rayon: 26, corps: 'golem', pied: [10, 0], tete: [-58, -262], torse: [0, -180], dos: [60, -262], yeux: [[-78, -226, 7]], par: {},
    coul: { C1: '#4d7db6', C2: '#9cc6ea', C7: '#345a94', C8: '#eef8ff', C9: '#a9c0de', C10: '#26406e', Cg: '#5fdcff', Ce: '#8ff2ff', Cr: '#d0f6ff' } },
};
export { os, film } from './poses.mjs';
export const vue = [-330, -560, 600, 590];
export const remplace = () => ({});
export const lieu = (B, [x, y], pose, tete) => { if (!pose || !tete) return [x, y]; const a = .1, u = x - 20, v = y + 100; return [20 + u * Math.cos(a) - v * Math.sin(a), -100 + u * Math.sin(a) + v * Math.cos(a)]; };
