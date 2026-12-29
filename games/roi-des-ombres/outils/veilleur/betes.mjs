// Le Veilleur blême sculpté : vautour voûté, cape couverte d'yeux, lanterne qui regarde. C1 os, C7 cape, C8 plumes, C2 or, C10 bois, Cg regard, Cr contre-jour
export const BETES = {
  veilleur: { u: .53, rayon: 18, corps: 'spectre', pied: [22, 0], tete: [-60, -286], torse: [16, -170], dos: [40, -262], yeux: [[-60, -234, 6], [-78, -234, 5]], yeuxA: [[-83, -218, 6], [-101, -218, 5]], par: {},
    coul: { C1: '#e2d6ea', C2: '#c0914a', C7: '#40296f', C8: '#6a4aa6', C9: '#9a8cb8', C10: '#4a3444', Cg: '#ffc030', Ce: '#ffc030', Cr: '#c8a0ff' } },
};
export { os, film } from './poses.mjs';
export const vue = [-340, -480, 600, 505];
export const remplace = () => ({});
export const lieu = (B, [x, y], pose, tete) => { if (!pose || !tete) return [x, y]; const a = -.12, u = x - 20, v = y + 110; return [20 + u * Math.cos(a) - v * Math.sin(a) - 10, -110 + u * Math.sin(a) + v * Math.cos(a)]; };
