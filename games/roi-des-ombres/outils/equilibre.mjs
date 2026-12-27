// Joue la partie toute seule et dit quand chaque portail tombe : node games/roi-des-ombres/outils/equilibre.mjs [heures]
import { creerPartie } from '../logique.js';
let g = 7;
const next = () => { g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rng = { next, range: (a, b) => a + (b - a) * next(), pick: (a) => a[Math.floor(next() * a.length)], chance: (p) => next() < p };
let replis = 0;
let t = 0;
const P = creerPartie({ rng, emet: (k, d) => {
  if (k === 'repli') replis++;
  if (k === 'arme') console.log(`   ${(t / 60).toFixed(1)} min  arme ${d.id}`);
  if (k === 'portail') console.log(`${(t / 60).toFixed(1).padStart(7)} min  portail ${d}  niv ${P.S.niv}  force ${P.S.force} vita ${P.S.vita} agi ${P.S.agi}  replis ${replis}  ombres ${Object.keys(P.S.ombres).length}  essence ${P.S.essence}  équipe ${P.S.equipe.map((i) => i + P.S.ombres[i].niv).join(' ')}`);
} });
const fin = (+process.argv[2] || 3) * 3600;
for (; t < fin; t += 1 / 20) {
  P.maj(1 / 20);
  if (P.R.choix && !(P.R.choix.pause > 0)) P.S.ombres[P.R.choix.id] ? (P.S.portail % 2 ? P.A.nourrit() : P.A.absorbe()) : P.A.leve();
  if (Math.round(t * 20) % 20 === 0) {
    if (P.R.charge >= 1) P.A.technique();
    const c = ['force', 'vita', 'agi', 'crit'].filter((k) => P.S[k] < 50 || k === 'force' || k === 'vita').map((k) => [P.M.cout(k), () => P.A.ameliore(k)]);
    c.push([P.M.coutArme(P.S.arme), () => P.A.forge()]);
    for (let i = 0; i < 5; i++) { c.sort((a, b) => a[0] - b[0]); if (P.S.or >= c[0][0]) { c[0][1](); c[0][0] *= 1.15; } }
  }
}
