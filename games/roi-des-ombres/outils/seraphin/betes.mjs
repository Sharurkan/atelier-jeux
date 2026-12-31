// Le Séraphin déchu, première ombre mythique : archange torse nu, cheveux d'argent, six ailes de nuit aux pointes de feu, auréole de lames, lance de l'aube. Il flotte.
// C1 peau, C2 or, C7 étoffe, C8 grandes plumes, C9 cheveux et ivoire, C10 petites plumes, Cg feu, Ce regard, Cr contre-jour
export const BETES = {
  seraphin: { u: .5, rayon: 16, corps: 'ange', pied: [8, 0], tete: [-16, -322], torse: [0, -220], dos: [44, -250], yeux: [[-16, -286, 5]], yeuxA: [[-52, -276, 5]], bond: 60, par: {},
    coul: { C1: '#eeb48c', C2: '#f2b233', C7: '#8c1a3e', C8: '#2a2358', C9: '#ece6f4', C10: '#4a3f92', Cg: '#ffae26', Ce: '#ffe486', Cr: '#ffd98a' } },
};
export { os, film } from './poses.mjs';
export const vue = [-500, -730, 1040, 780];
export const remplace = () => ({});
export const lieu = (B, [x, y], pose, tete) => { if (!pose || !tete) return [x, y]; const a = -.15, u = x - 16, v = y + 150; return [16 + u * Math.cos(a) - v * Math.sin(a) - 19, -150 + u * Math.sin(a) + v * Math.cos(a)]; };
