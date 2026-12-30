// Le coffre abandonné, et la Mimique qui s'y cache : bois noirci, fer et or, crocs, langue. Images « g » : gueule de fermée (0) à grande ouverte, puis trois du vrai coffre, plein d'or.
export const OUVRE = [0, 0.42, 0.52, 0.62, 0.86, 1.12];
export const BETES = {
  mimique: { pied: [0, 92], tete: [0, 0], torse: [0, 0], dos: [0, 0], yeux: [], par: { langue: 0, tresor: 0 }, jaw: [0, 0.6], coul: { C1: '#54303f', C2: '#6a3b48', C7: '#3a2030', C8: '#5f5880', C9: '#dca03a', C10: '#c42a55', Cg: '#ff2f4c', Ce: '#ffd23a', Cr: '#ffb08a' } },
};
export const vue = [-230, -310, 460, 460];
export const lieu = (B, q) => q;
export const remplace = () => ({});
const TRESOR = [0.42, 0.9, 1.3];
export const film = () => ({ g: [...OUVRE, ...TRESOR].map((jaw, i) => ({ uni: { pose: 0, jaw, langue: [0, 0.35, 0.5, 0.6, 0.8, 1][i] ?? 0, tresor: i > 5 ? 1 : 0 }, tete: (q) => q, corps: (q) => q, tour: 0 })) });
