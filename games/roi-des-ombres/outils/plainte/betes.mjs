// La Plainte gelée sculptée : une dame blanche qui hurle, cheveux et robe au vent. C1 peau, C7 robe, C8 cheveux, Cg glace, Ce yeux, Cr contre-jour
export const BETES = {
  plainte: { u: .54, rayon: 18, corps: 'spectre', pied: [18, 0], tete: [-44, -272], torse: [0, -180], dos: [50, -220], yeux: [[-36, -238, 5], [-56, -240, 5]], par: {},
    coul: { C1: '#a9d6ee', C2: '#ffffff', C7: '#2f62a8', C8: '#e4f4ff', C9: '#c8dcf0', C10: '#1f4480', Cg: '#6fe4ff', Ce: '#6fe4ff', Cr: '#d8f8ff' } },
};
export { os, film } from './poses.mjs';
export const vue = [-290, -400, 580, 440];
export const remplace = () => ({});
// elle se jette en avant autour de la taille
export const lieu = (B, [x, y], pose, tete) => { if (!pose || !tete) return [x, y]; const a = -.14, u = x - 14, v = y + 120; return [14 + u * Math.cos(a) - v * Math.sin(a) - 15, -120 + u * Math.sin(a) + v * Math.cos(a)]; };
