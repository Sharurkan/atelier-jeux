// Le coffre du Système : bois sombre et fer, serrure de lumière. Pose 0 fermé, pose 1 ouvert.
const base = { pied: [0, 90], tete: [0, 0], torse: [0, 0], dos: [0, 0], yeux: [], par: {} };
export const BETES = {
  coffre: { ...base, coul: { C1: '#2a4a86', C2: '#3a68b0', C7: '#1c2a52', C8: '#c4dcff', C9: '#8ea8d8', C10: '#223a6e', Cg: '#4fc8ff', Ce: '#a8ecff', Cr: '#9fe0ff' } },
  dore: { ...base, coul: { C1: '#7a4326', C2: '#a86a34', C7: '#4a2618', C8: '#fff0b8', C9: '#f0b63c', C10: '#5c3020', Cg: '#ffc23a', Ce: '#fff0b0', Cr: '#ffe9a0' } },
};
export const vue = [-190, -230, 380, 380];
export const lieu = (B, q) => q;
export const remplace = () => ({});
