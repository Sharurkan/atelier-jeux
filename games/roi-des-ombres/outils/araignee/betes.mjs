// Les araignées sculptées. C1 poil, C7 carapace sombre, C8 motifs clairs, C3 crochets, Ce yeux, Cg lueur, Cr contre-jour. par : réglages de la sculpture
const base = { bouche: [-104, 74], u: .42, rayon: 11, pied: [40, 152], tete: [-62, -44], torse: [10, 0], dos: [140, -150], yeux: [[-88, -8, 7], [-70, -4, 7]], corps: 'araignee' };
export const BETES = {
  tisseuse: { ...base, par: { reine: 0 }, coul: { C1: '#7a55b0', C2: '#b993dc', C7: '#33225a', C8: '#e6c8f4', C9: '#a08cc0', Cg: '#ff5aa0', Ce: '#ff2f4a', Cr: '#ff9ae0' } },
  reine: { ...base, u: .44, bond: 55, tete: [-62, -204], dos: [150, -170], yeux: [[-80, -186, 3]], par: { reine: 1 }, coul: { C1: '#a02c66', C2: '#d8659c', C7: '#3a0f33', C8: '#ffdcea', C9: '#d99a34', Cg: '#ff4fa6', Ce: '#ffb81c', Cr: '#ffb0d8' } },
};
export { os, film } from './poses.mjs';
export const vue = [-410, -390, 830, 610];
export const remplace = () => ({});
// quand elle se cabre, l'avant monte autour de l'abdomen
export const lieu = (B, [x, y], pose, tete) => { if (!pose || !tete) return [x, y]; const a = .42, u = x - 100, v = y - 30; return [100 + u * Math.cos(a) - v * Math.sin(a), 30 + u * Math.sin(a) + v * Math.cos(a)]; };
