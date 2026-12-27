// Joue la partie toute seule et dit quand chaque portail tombe : node games/roi-des-ombres/outils/equilibre.mjs [heures] [portails des Éveils, ex : 25,32,40]
import { creerPartie } from '../logique.js';
import { TALENTS } from '../donnees.js';
const eveils = (process.argv[3] ?? '').split(',').filter(Boolean).map(Number);
let debut = 0;
let g = 7;
const next = () => { g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rng = { next, range: (a, b) => a + (b - a) * next(), pick: (a) => a[Math.floor(next() * a.length)], chance: (p) => next() < p };
let replis = 0;
let essaiTour = 0; // la Tour : un essai toutes les 90 s, dit quand chaque dizaine tombe
const TOUR = process.argv[4] === 'tour';
let t = 0;
const P = creerPartie({ rng, emet: (k, d) => {
  if (k === 'repli') replis++;
  if (k === 'tourGagne' && d.n % 10 === 0) console.log(`   ${(t / 60).toFixed(1)} min  TOUR ${d.n}  (portail ${P.S.portail})`);
  if (k === 'arme') console.log(`   ${(t / 60).toFixed(1)} min  arme ${d.id}`);
  if (k === 'portail') console.log(`${(t / 60).toFixed(1).padStart(7)} min  portail ${d}  niv ${P.S.niv}  force ${P.S.force} vita ${P.S.vita} agi ${P.S.agi}  replis ${replis}  ombres ${Object.keys(P.S.ombres).length}  essence ${P.S.essence}  équipe ${P.S.equipe.map((i) => i + P.S.ombres[i].niv).join(' ')}`);
} });
const fin = (+process.argv[2] || 3) * 3600;
for (; t < fin; t += 1 / 20) {
  P.maj(1 / 20);
  if (P.R.choix && !(P.R.choix.pause > 0)) P.S.ombres[P.R.choix.id] ? (P.S.portail % 2 ? P.A.nourrit() : P.A.absorbe()) : P.A.leve();
  if (P.R.rencontre) P.A.repond(P.R.rencontre.type === 'marchand' ? -1 : 0);
  if (TOUR && P.S.meilleur >= 8 && t > essaiTour && P.R.phase === 'combat' && !P.R.ennemi.special) { P.A.monte(); essaiTour = t + 90; }
  if (P.R.ennemi?.regle === 'doigt') P.A.tape();
  if (Math.round(t * 20) % 20 === 0) {
    if (eveils.length && P.S.portail >= eveils[0] && !P.R.choix) {
      eveils.shift();
      P.A.eveille();
      for (let ok = true; ok;) { // achète toujours le talent accessible le moins cher
        const [id] = Object.keys(TALENTS).filter((i) => P.M.ouvert(i) && (P.M.prixTalent(i) ?? 1e9) <= P.S.eclats).sort((a, b) => P.M.prixTalent(a) - P.M.prixTalent(b));
        ok = !!id;
        if (id) P.A.apprend(id);
      }
      console.log(`=== Éveil ${P.S.eveils} à ${(t / 60).toFixed(0)} min (tour de ${((t - debut) / 60).toFixed(0)} min), talents ${JSON.stringify(P.S.talents)}`);
      debut = t;
    }
    if (P.R.charge >= 1) P.A.technique();
    const c = ['force', 'vita', 'agi', 'crit'].filter((k) => P.S[k] < 50 || k === 'force' || k === 'vita').map((k) => [P.M.cout(k), () => P.A.ameliore(k)]);
    c.push([P.M.coutArme(P.S.arme), () => P.A.forge()]);
    for (let i = 0; i < 5; i++) { c.sort((a, b) => a[0] - b[0]); if (P.S.or >= c[0][0]) { c[0][1](); c[0][0] *= 1.15; } }
  }
}
