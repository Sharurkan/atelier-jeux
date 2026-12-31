// Les lieux : portes du donjon, autel de sang, étages de la Tour, cadeau, étendards du siège, et les trois expéditions.
// node sculpteur.mjs lieux p-combat,p-elite <dossier> 4 sans. « genre » choisit la sculpture dans sculpt.glsl. Les expéditions (e-…) se lancent à part : leur cadre est large.
const commun = { pied: [0, 130], tete: [0, 0], torse: [0, 0], dos: [0, 0], yeux: [] };
const q = (genre, incl, lacet, coul) => ({ ...commun, par: { genre, incl, lacet }, coul: { C1: '#4a4270', C2: '#5c3a48', C7: '#352e58', C8: '#6a6490', C9: '#dca03a', C10: '#8a1030', Cg: '#a56bff', Ce: '#ffd23a', Cr: '#b9a0ff', ...coul } });
const etendard = (n, C1, C9, Cg) => q(40 + n, 0, 0, { C1, C9, Cg, C10: C1, Cr: Cg });
export const BETES = {
  'p-combat': q(0, -0.1, 0.24, { Cg: '#8f86ff', Cr: '#c8c0ff' }),
  'p-elite': q(1, -0.1, 0.24, { C1: '#4c3444', C7: '#2c1c2c', Cg: '#ff5a2a', Cr: '#ff9a70' }),
  'p-repos': q(2, -0.1, 0.24, { C1: '#40525c', C7: '#26383e', C10: '#2f9a5c', Cg: '#5cffa6', Cr: '#a8ffd0' }),
  'p-autel': q(3, -0.1, 0.24, { C1: '#3c2c40', C7: '#22162a', C10: '#c4123a', Cg: '#ff2f52', Cr: '#ff7a90' }),
  'p-tresor': q(4, -0.1, 0.24, { C1: '#5a4460', C7: '#3a2a44', Cg: '#ff3f6c', Cr: '#ffdc90' }),
  'p-garde': q(5, -0.1, 0.24, { C1: '#3a3450', C7: '#201a34', Cg: '#ff3a4c', Cr: '#ff8a96' }),
  'p-chef': q(6, -0.1, 0.24, { C1: '#2c2640', C7: '#171226', Cg: '#c04dff', Cr: '#d6a0ff' }),
  't-etage': q(10, 0, 0, { C1: '#443a70', C7: '#2e2654' }),
  't-gardien': q(11, 0, 0, { C1: '#4a3050', C7: '#301c38', Cg: '#ff3a4c', Cr: '#ff9aa8' }),
  't-grand': q(12, 0, 0, { C1: '#3a2438', C7: '#241426', Cg: '#ff3a4c', Cr: '#ffb06a' }),
  autel: q(20, -0.3, 0.5, { C1: '#3a3048', C7: '#241c34', C10: '#c4123a', Cg: '#ff2f52', Cr: '#ff7a90' }),
  cadeau: q(30, -0.42, 0.55, { C1: '#3a2c58', C2: '#48366a', C10: '#8a3cff', Cg: '#c79bff', Cr: '#e0c4ff' }),
  mat: q(46, 0, 0, { C8: '#5c5480' }),
  'b-0': etendard(0, '#2c4a8c', '#c9d2ea', '#8fb8ff'), 'b-1': etendard(1, '#6e1f66', '#e0a24a', '#ff9ae0'), 'b-2': etendard(2, '#1f6a90', '#d8f4ff', '#9fe8ff'),
  'b-3': etendard(3, '#3c1f70', '#b9a8d8', '#c08aff'), 'b-4': etendard(4, '#8a1c14', '#ffa53d', '#ffb45a'), 'b-5': etendard(5, '#221a4c', '#8f7ad8', '#a56bff'),
  'e-mine': q(50, -0.32, 0, { C1: '#5a4038', C2: '#7a5230', C7: '#6a5048', C8: '#6a6078', Cg: '#ffb52a', Cr: '#ffd890' }),
  'e-sanctuaire': q(51, -0.32, 0, { C1: '#4a6890', C2: '#5a7a9c', C7: '#2c4468', Cg: '#5fe3ff', Cr: '#c8f8ff' }),
  'e-morts': q(52, -0.32, 0, { C1: '#5a4c80', C2: '#40305a', C7: '#362a58', C8: '#8a84a8', Cg: '#a56bff', Cr: '#d0b0ff' }),
  'e-faille': q(53, -0.32, 0, { C1: '#4a3a6a', C2: '#40305a', C7: '#2c2450', C8: '#8a84a8', Cg: '#ff5a86', Cr: '#ffc0d0' }),
  'e-forge': q(54, -0.32, 0, { C1: '#54444c', C2: '#5a3a28', C7: '#382c38', C8: '#747088', Cg: '#ff7a2a', Cr: '#ffd8a0' }),
  'e-temple': q(55, -0.32, 0, { C1: '#7a7090', C2: '#948aa8', C7: '#40386a', C8: '#8a84a8', Cg: '#ffd24a', Cr: '#fff0b0' }),
};
export const vue = process.argv[3]?.startsWith('e-') ? [-246, -150, 492, 240] : [-230, -310, 460, 460];
export const lieu = (B, p) => p;
// Une sculpture à la fois pour les lieux lointains : la carte graphique compile bien plus vite.
const SEUL = { 53: 'faille', 54: 'forge', 55: 'temple' };
export const remplace = (B) => (SEUL[B.par.genre] ? { 'vec3 p=repere(w);if(genre<9.)': `vec3 p=repere(w);return ${SEUL[B.par.genre]}(p);}vec2 autres(vec3 p){if(genre<9.)` } : {});
