// Une palette par monde (couleurs de base), et 3 façons de la peindre.
// Chaque niveau choisit la sienne (champ `look` dans niveaux.js) ; ?look=xxx force la même partout.
import { THREE } from '@kit/three.js';

export const THEMES = {
  jardin: { ciel: '#4db8f0', horizon: '#c9efff', sol: '#7ccb5a', piste1: '#ffe2a8', piste2: '#f7c878', bord: '#ffffff', cote: '#c98a4b', bar1: '#ff8f3f', bar2: '#ffffff', bloc: '#3f9e4d', bloc2: '#5cbf5a', deco1: '#3f9e4d', deco2: '#5cbf5a', tronc: '#9a6239', fleur: '#ff7fb2', sable: '#f2d79b' },
  plage: { ciel: '#2fa8ea', horizon: '#d8f6ff', sol: '#27b8c9', piste1: '#fff0c9', piste2: '#f6cf94', bord: '#ffffff', cote: '#c79257', bar1: '#ff8f3f', bar2: '#ffffff', bloc: '#e0ac62', bloc2: '#efc680', deco1: '#3fae5a', deco2: '#5cc77a', tronc: '#9a6239', fleur: '#ff7fb2', sable: '#f8e2a8' },
  chantier: { ciel: '#ff9e5e', horizon: '#ffe3b8', sol: '#d9a066', piste1: '#cfd3dc', piste2: '#aeb4c2', bord: '#ffcf33', cote: '#6d7387', bar1: '#ffcf33', bar2: '#3a3a4a', bloc: '#8d93a6', bloc2: '#5f667d', deco1: '#c4633a', deco2: '#e7d6c3', tronc: '#7b5236', fleur: '#ff8f3f', sable: '#c98a55' },
  banquise: { ciel: '#5b9df0', horizon: '#e6f4ff', sol: '#2f7fc4', piste1: '#dff5ff', piste2: '#b4e1f7', bord: '#ffffff', cote: '#6fb7e0', bar1: '#ff8f3f', bar2: '#ffffff', bloc: '#6cc3ec', bloc2: '#4a8fcf', deco1: '#9fdcf7', deco2: '#3c8f7c', tronc: '#7b5236', fleur: '#ff7fb2', sable: '#ffffff' },
  espace: { ciel: '#120c3a', horizon: '#4b2a86', sol: null, piste1: '#7d5be0', piste2: '#a07cf5', bord: '#ff9df0', cote: '#4527a0', bar1: '#4ff0e0', bar2: '#ffffff', bloc: '#5a48b8', bloc2: '#8fe9ff', deco1: '#7a68b8', deco2: '#54c7c1', tronc: '#7b5236', fleur: '#ff8ad0', sable: '#ffffff' },
  aimants: { ciel: '#86bdf2', horizon: '#ffeedd', sol: '#dcab74', piste1: '#ffffff', piste2: '#ffffff', bord: '#ffffff', cote: '#ffffff', bar1: '#ff3b4e', bar2: '#ffffff', bloc: '#22b8e6', bloc2: '#9a45e8', deco1: '#2fc25b', deco2: '#ffd21f', tronc: '#d99a5a', fleur: '#ff5fb0', sable: '#f3d3a4' },
  briques: { ciel: '#2f8fe8', horizon: '#d6efff', sol: '#46b04f', piste1: '#c9ced6', piste2: '#b4bbc6', bord: '#f4f1ea', cote: '#8d949f', bar1: '#e23b32', bar2: '#f4f1ea', bloc: '#2f7fd8', bloc2: '#e23b32', deco1: '#2f9640', deco2: '#5cc452', tronc: '#8a5a34', fleur: '#f28a2b', sable: '#f0d9a0' },
  cubes: { ciel: '#5aa2ee', horizon: '#d3e9fb', sol: '#5da23b', piste1: '#cdaa6e', piste2: '#c09b5f', bord: '#a67f4a', cote: '#8a5d3b', bar1: '#b98d55', bar2: '#7a5533', bloc: '#868a90', bloc2: '#48c6e0', deco1: '#4a9632', deco2: '#5fae3a', tronc: '#7a5533', fleur: '#e23b32', sable: '#e6d59a' },
  heros: { ciel: '#0e1238', horizon: '#4a2f78', sol: '#1a1c33', piste1: '#6d769c', piste2: '#626b91', bord: '#ff3148', cote: '#3c4266', bar1: '#ff3148', bar2: '#2f62ff', bloc: '#8d97b5', bloc2: '#2f62ff', deco1: '#39406b', deco2: '#53456a', tronc: '#4a4f6e', fleur: '#ff4f9a', sable: '#f3f5ff' },
  concert: { ciel: '#0c0626', horizon: '#5c1c78', sol: '#4a2f86', piste1: '#2c2350', piste2: '#2c2350', bord: '#ff3fa4', cote: '#3b2a6b', bar1: '#ff3fa4', bar2: '#35e6ff', bloc: '#5a4c86', bloc2: '#9a5bff', deco1: '#ff3fa4', deco2: '#35e6ff', tronc: '#33285a', fleur: '#ff3fa4', sable: '#ffffff' },
  tuyaux: { ciel: '#3f9bff', horizon: '#cfeaff', sol: '#6fd03f', piste1: '#ffdcb4', piste2: '#f5b27c', bord: '#fff3d6', cote: '#b5622d', bar1: '#2fb344', bar2: '#ffffff', bloc: '#c8643a', bloc2: '#2fb344', deco1: '#4cba3d', deco2: '#86dc55', tronc: '#f7e2bd', fleur: '#ff8a3c', sable: '#8a4bd0' },
  dino: { ciel: '#6f9cc0', horizon: '#ffd9a0', sol: '#6b7a34', piste1: '#b98f5c', piste2: '#a67d4d', bord: '#7a6238', cote: '#6a5238', bar1: '#ece2c8', bar2: '#96603a', bloc: '#6d655a', bloc2: '#5a8a3c', deco1: '#3f6f2c', deco2: '#7a9a35', tronc: '#6b4f36', fleur: '#e8743f', sable: '#8a6c48' },
};
const COMMUN = { danger: '#ef3b4f', piece: '#ffc928' };

const c = new THREE.Color(), d = new THREE.Color(), hsl = {};
const mix = (hex, vers, k) => `#${c.set(hex).lerp(d.set(vers), k).getHexString()}`;
const vif = (hex) => { c.set(hex).getHSL(hsl); return `#${c.setHSL(hsl.h, hsl.s < 0.1 ? hsl.s : 1, Math.max(0.55, hsl.l * 0.95)).getHexString()}`; };
const FOND = ['sol', 'deco1', 'deco2', 'tronc', 'sable'];
const PISTE = ['piste1', 'piste2', 'cote'];

const calme = (hex) => { c.set(hex).getHSL(hsl); return `#${c.setHSL(hsl.h, hsl.s * 0.72, hsl.l * 0.86).getHexString()}`; };
const NATUREL = {
  jardin: { ciel: '#3f8fd8', horizon: '#cfe3ee', sol: '#6f9a45', deco1: '#4c7a33', deco2: '#6d9a3f', tronc: '#6e4c33', piste1: '#c4935c', piste2: '#b5834e', bord: '#8a5c36', cote: '#7a5030', bloc: '#3f7a35', bloc2: '#5a9143' },
  plage: { ciel: '#2f86d6', horizon: '#d5e8ef', sol: '#1b8fa8', deco1: '#4b8a3e', deco2: '#6ba34c', tronc: '#80603f', sable: '#e2cb98', piste1: '#cdb48c', piste2: '#bda37b', bord: '#8f7451', cote: '#86694a' },
  chantier: { ciel: '#7a86b8', horizon: '#ffcf9a', sol: '#b98a5a', deco1: '#a3532f', deco2: '#c9bba8', sable: '#a87a4c', tronc: '#6b4a30', piste1: '#b7b5b1', piste2: '#aaa8a5', cote: '#77767a' },
  banquise: { ciel: '#5a8fd0', horizon: '#f3dcd3', sol: '#2c6d9c', deco1: '#a9d3e6', deco2: '#38695a', tronc: '#5f4632', sable: '#f4f8fb', piste1: '#bfe0ef', piste2: '#b0d6ea', bord: '#eef7fb', cote: '#7fb4cf' },
  dino: { ciel: '#5c86a8', horizon: '#f2cfa0', sol: '#66703a', deco1: '#3b662c', deco2: '#728f38', tronc: '#5e4631', sable: '#8a6c48' },
};

export const LOOKS = {
  // Plastique brillant, couleurs franches, piste à damier
  jouet: { motif: 'damier', rugosite: 0.35, plat: false, lueur: 0, boule: ['#1f6feb', '#ffffff', '#ffc928'], peindre: (k, h) => h },
  // Matières naturelles : bois, béton, glace ; couleurs un peu calmées, c'est la lumière qui fait l'ambiance
  naturel: { motif: 'planches', rugosite: 0.5, plat: false, lueur: 0, boule: ['#1f5fd0', '#ffffff', '#ffc928'],
    peindre: (k, h, th) => NATUREL[th]?.[k] || (FOND.includes(k) ? calme(h) : h) },
  // Tuiles de plastique transparent (voir tuiles.js)
  tuile: { motif: 'tuiles', rugosite: 0.2, plat: false, lueur: 0, boule: ['#1f6feb', '#ffffff', '#ffc928'], peindre: (k, h) => h },
  // Plastique brillant, briques à plots (voir briques.js)
  brique: { motif: 'briques', rugosite: 0.25, plat: false, lueur: 0, boule: ['#1f6feb', '#ffffff', '#ffc928'], peindre: (k, h) => h },
  // Tout en blocs carrés, gros pixels (voir cubes.js)
  cube: { motif: 'cubes', rugosite: 0.85, plat: false, lueur: 0, boule: ['#1f6feb', '#ffffff', '#ffc928'], peindre: (k, h) => h },
  // Ville la nuit (voir heros.js) ; dans ce monde, la boule est rouge et bleue avec des fils de toile
  heros: { motif: 'planches', matiere: 'beton', rugosite: 0.5, plat: false, lueur: 0.22, toile: 1, boule: ['#e0182d', '#ffffff', '#1d3fc4'], peindre: (k, h) => h },
  // Concert : piste de danse lumineuse (voir concert.js)
  concert: { motif: 'planches', matiere: 'danse', rugosite: 0.4, plat: false, lueur: 0.3, boule: ['#1f6feb', '#ffffff', '#ffc928'], peindre: (k, h) => h },
  // Nuit : monde sombre, tout ce qui compte brille
  neon: { motif: 'grille', rugosite: 0.6, plat: false, lueur: 0.8, boule: ['#00d9ff', '#ffffff', '#fff04d'],
    peindre: (k, h) => (k === 'ciel' ? mix(h, '#070418', 0.93) : k === 'horizon' ? mix(h, '#3a1590', 0.9) : FOND.includes(k) ? mix(h, '#1a0f55', 0.72) : PISTE.includes(k) ? k === 'piste2' ? vif(h) : mix(h, '#1c0f5c', 0.88) : vif(h)) },
};

export function couleursDe(look, theme) {
  const out = {};
  for (const [k, h] of Object.entries({ ...THEMES[theme], ...COMMUN })) out[k] = h && look.peindre(k, h, theme);
  return out;
}
