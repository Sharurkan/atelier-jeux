// Le Chevalier noir sculpté (id « rouge », gardé pour les sauvegardes) : grand, droit, épée géante, en feu. C9 armure, C2 filets, C7 cape, C1 lame et mailles, Cg regard et runes, Cr contre-jour
export const BETES = {
  rouge: { u: .54, rayon: 15, corps: 'chevalier', pied: [6, 0], tete: [-16, -322], torse: [0, -220], dos: [44, -250], yeux: [[-16, -286, 5]], yeuxA: [[-52, -276, 5]], bond: 60, par: {},
    coul: { C1: '#252231', C2: '#9a56d8', C7: '#3d1a66', C8: '#ff6a1e', C9: '#343346', C10: '#241a30', Cg: '#a63cff', Ce: '#a63cff', Cr: '#c9a0ff' } },
};
export { os, film } from './poses.mjs';
export const vue = [-410, -590, 720, 645];
export const remplace = () => ({});
export const lieu = (B, [x, y], pose, tete) => { if (!pose || !tete) return [x, y]; const a = -.15, u = x - 16, v = y + 150; return [16 + u * Math.cos(a) - v * Math.sin(a) - 19, -150 + u * Math.sin(a) + v * Math.cos(a)]; };
