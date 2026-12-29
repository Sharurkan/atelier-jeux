// Le Rôdeur du vide sculpté : mante sans visage, des étoiles dans la peau. C1 peau, C7 ventre, C8 intérieur, C9 lames, C10 carapace, Cg lueur du vide, Cr contre-jour
export const BETES = {
  vide: { u: .58, rayon: 16, corps: 'demon', pied: [10, 0], tete: [-60, -204], torse: [4, -160], dos: [50, -190], yeux: [[-45, -191, 4]], yeuxA: [[-43, -209, 4]], bouche: [-92, -178], par: {},
    coul: { C1: '#40389c', C2: '#7f7ad8', C7: '#28205f', C8: '#7a45cc', C9: '#8f8bdc', C10: '#221b52', Cg: '#3fe9e0', Ce: '#6ffff0', Cr: '#b3a6ff' } },
};
export { os, film } from './poses.mjs';
export const vue = [-400, -560, 760, 580];
export const remplace = () => ({});
export const lieu = (B, [x, y], pose, tete) => { if (!pose || !tete) return [x, y]; const a = .10, u = x - 60, v = y + 120; return [60 + u * Math.cos(a) - v * Math.sin(a) - 14, -120 + u * Math.sin(a) + v * Math.cos(a)]; };
