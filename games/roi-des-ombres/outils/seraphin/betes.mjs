// Le Séraphin déchu, première ombre mythique : armure d'ivoire et d'or, masque sans visage, six ailes de nuit aux pointes de feu, auréole de lames, lance de l'aube. Il flotte.
// C9 armure, C2 or, C1 mailles et petites plumes, C8 grandes plumes, C7 étoffe, Cg feu, Ce regard, Cr contre-jour
export const BETES = {
  seraphin: { u: .5, rayon: 16, corps: 'ange', pied: [8, 0], tete: [-16, -322], torse: [0, -220], dos: [44, -250], yeux: [[-16, -286, 5]], yeuxA: [[-52, -276, 5]], bond: 60, par: {},
    coul: { C1: '#4a3f92', C2: '#f2b233', C7: '#7a1636', C8: '#2a2358', C9: '#ece6f4', C10: '#5a3a1c', Cg: '#ffae26', Ce: '#fff0b0', Cr: '#ffd98a' } },
};
export { os, film } from './poses.mjs';
export const vue = [-500, -730, 1040, 780];
export const remplace = () => ({});
export const lieu = (B, [x, y], pose, tete) => { if (!pose || !tete) return [x, y]; const a = -.15, u = x - 16, v = y + 150; return [16 + u * Math.cos(a) - v * Math.sin(a) - 19, -150 + u * Math.sin(a) + v * Math.cos(a)]; };
