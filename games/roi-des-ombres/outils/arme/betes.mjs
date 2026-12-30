// Les armes sculptées, encrées comme les monstres (../bestiaire/anime.glsl). Lame vers le haut, 0 : le milieu de la garde.
// C9 acier, C1 plat sombre, C8 tranchant, C7 garde, C10 cuir, Cg éclat, Cr contre-jour
const base = { pied: [0, 0], tete: [0, 0], torse: [0, 0], dos: [0, 0], yeux: [] };
export const BETES = {
  serment: { ...base, par: { casse: 1 }, coul: { C1: '#5b3a9c', C2: '#8a63cf', C7: '#2c2148', C8: '#d9c4ff', C9: '#a98be0', C10: '#4b2a4e', Cg: '#b45cff', Ce: '#e2a8ff', Cr: '#d9b8ff' } },
};
export const vue = [-160, -450, 320, 640];
export const lieu = (B, q) => q;
export const remplace = () => ({});
