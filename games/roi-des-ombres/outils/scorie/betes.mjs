// Le Golem de scorie sculpté : un volcan qui marche. C1 roche, C7 roche du fond, C8 cendre, C10 obsidienne, Cg lave, Cr contre-jour
export const BETES = {
  scorie: { u: .5, rayon: 26, corps: 'golem', pied: [6, 0], tete: [-46, -228], torse: [20, -170], dos: [60, -262], yeux: [[-31, -182, 5], [-70, -183, 5]], yeuxA: [[-24, -189, 5], [-64, -190, 5]], par: {},
    coul: { C1: '#64505a', C2: '#8d7a78', C7: '#483943', C8: '#9c8784', C9: '#7a6a70', C10: '#2a2030', Cg: '#ff6a14', Ce: '#ff9a2b', Cr: '#ffa05a' } },
};
export { os, film } from './poses.mjs';
export const vue = [-330, -560, 600, 590];
export const remplace = () => ({});
export const lieu = (B, [x, y], pose, tete) => { if (!pose || !tete) return [x, y]; const a = .08, u = x - 20, v = y + 100; return [20 + u * Math.cos(a) - v * Math.sin(a), -100 + u * Math.sin(a) + v * Math.cos(a)]; };
