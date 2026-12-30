import { CONTOURS, TRAITS, CHAINE, RIVETS } from './contours.mjs';
export { CONTOURS, TRAITS };
import { posture } from './poses.mjs';
export { os, film } from './poses.mjs';
// Les loups sculptés. u : taille en jeu, coul : couleurs (C1 poil, C7 poil sombre, C8 clair, C2 gorge, C9 fer, Ce oeil, Cg gueule, Cr contre-jour)
const base = { u: .32, rayon: 11, pied: [330, 380], tete: [118, 102], torse: [240, 190], dos: [330, 104], yeux: [[87.5, 134.5, 4]], rotc: -.17, rott: [.0, -.12], jaw: [.12, -.12], corps: 'loup' };
export const BETES = {
  loup: { ...base, par: { givre: 0, croc: 0, mus: 1 }, coul: { C1: '#4d5a80', C2: '#8088a8', C7: '#2f3858', C8: '#b4bdd6', C9: '#8e9ab8', Cg: '#e03a4a', Ce: '#ff3226', Cr: '#8ab4ff' } },
  blanc: { ...base, par: { givre: 1, croc: 0, mus: .82, svelte: 34, bosse: -10 }, appuis: { A: -26, B: -34, D: 22, G: 10 }, tenue: [ // il rampe vers sa proie, le ventre au ras du sol
    { dy: 46, dx: -6, rc: .1, rt: -.1, rq: .06, rb: -12, jaw: .02 },
    { rc: -.12, rt: .02, rq: .12, rb: -12, jaw: -.25, A: [.95, 1.45, 1.35], B: [1.15, 1.5, 1.5], D: [-1, -1.3, -1.25], G: [-.85, -1.35, -1.15], leve: 30 }], coul: { C1: '#a9c4ea', C2: '#c6d9f2', C7: '#6f93c8', C8: '#eef6ff', C9: '#a4b0c8', Cg: '#58d8ff', Ce: '#1f9cff', Cr: '#d8f4ff' } },
  croc: { ...base, lourd: 1, par: { givre: 0, croc: 1, mus: 1.28, bosse: 46 }, appuis: { A: 18, B: 30, D: -26, G: -34 }, tenue: [ // une masse voûtée, la tête sous les épaules
    { dy: -6, dx: 4, rc: -.05, rt: .2, rq: .42, rb: 10, jaw: .08 },
    { rc: -.42, rt: .3, rq: .3, rb: 12, jaw: -.3, A: [.9, .5, .2], B: [1.2, .9, .5], D: [-.25, -.8, -.3], G: [.1, -.7, -.2], leve: 0 }], u: .335, bond: 60, pied: [290, 380], coul: { C1: '#474b5e', C2: '#878a9c', C7: '#262836', C8: '#c6c9d4', C9: '#8a93aa', C10: '#5a4038', Cg: '#ff3a2c', Ce: '#ff2a20', Cr: '#ff2036' } },
};
export const vue = [-40, -200, 820, 620];
export const remplace = () => ({});
const tourne = ([x, y], [a, b], t) => { const c = Math.cos(t), s = Math.sin(t), u = x - a, v = y - b; return [a + c * u - s * v, b + s * u + c * v]; };
export const lieu = (B, q, pose, tete) => B.tenue ? posture(B, pose)[tete ? 'tete' : 'corps'](q) : tourne(tete ? tourne(q, [186, 150], -B.rott[pose]) : q, [510, 215], -B.rotc * pose);
export function plus({ lisse, f, V }) {
// maillons tous les 8,5 points : centre et direction
const ch = []; { const L = lisse(CHAINE, false); let r = 0; for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], n = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / n, (b[1] - a[1]) / n]; while (r < n) { ch.push([a[0] + u[0] * r, a[1] + u[1] * r, ...u]); r += 8.5; } r -= n; } }
return `const int NC=${ch.length};const vec4 CH[NC]=vec4[NC](${ch.map((q) => `vec4(${q.map(f).join(',')})`).join(',')});` + [['1', RIVETS.epaule], ['2', RIVETS.bras]].map(([n, L]) => `const int NR${n}=${L.length};const vec2 RV${n}[NR${n}]=vec2[NR${n}](${L.map(V).join(',')});`).join('') + '\n';
}
