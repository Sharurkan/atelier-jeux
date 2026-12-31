// Un joueur parfait, toujours depuis une partie neuve : suit le plan conseillé, s'éveille à la première défaite au record, se couronne dès qu'il peut.
// node games/roi-des-ombres/outils/joueur.mjs [heures] [graine]   SANS=1 : sans les dieux.   REGLAGE='{"mythe":{"pantheon":5}}' : autres valeurs.
import { creerPartie, TUNING, ACHATS } from '../logique.js';
import { creerMoment } from '../moment.js';
import { ESP, MYTHES, LIEUX } from '../donnees.js';
const H = +process.argv[2] || 8, G = +process.argv[3] || 7;
for (const [k, v] of Object.entries(JSON.parse(process.env.REGLAGE ?? '{}'))) Object.assign(TUNING[k], v);
if (process.env.SANS) for (const id of MYTHES) ESP[id].mythe = -1;
if (process.env.ATT) for (const id of MYTHES) ESP[id].att = +process.env.ATT;
let g = G;
const next = () => { g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rng = { next, range: (a, b) => a + (b - a) * next(), pick: (a) => a[Math.floor(next() * a.length)], chance: (p) => next() < p };
let t = 0; let mom = null; let combat = 0; let essais = {};
const dieux = [], cours = [], heures = [];
const P = creerPartie({ rng, horloge: () => 1.7e12 + t * 1000, emet: (k, d) => {
  mom?.note(k, d);
  if (k === 'apparait' && d.mythe) { combat = t; essais[d.id] = (essais[d.id] ?? 0) + 1; }
  if (k === 'mythe') dieux.push(`${d.id} ${(t / 3600).toFixed(1)} h, niv ${d.niv}, essai ${essais[d.id]}, ${(t - combat).toFixed(0)} s`);
} });
const { S, M, A, R } = P; mom = creerMoment({ S, M, T: TUNING });
S.reglages.achats = Object.fromEntries(ACHATS.map((k) => [k, true]));
S.reglages.rencontres = { marchand: 'etoile', rouge: 'pret', coffre: 'ouvre', rival: 'bat' };
S.plan.on = true; A.plan.conseille();
if (!S.plan.l.length) throw new Error('plan vide');
let cran = 0; let pas = 0;
for (; t < H * 3600; t += 1 / 20 / M.vitesse()) {
  pas++; S.joue += 1 / 20 / M.vitesse();
  if (t >= cran) { heures.push(S.meilleur); cran += 3600; }
  P.maj(1 / 20);
  if (R.choix && !M.auto() && !(R.choix.pause > 0)) S.ombres[R.choix.id] ? A.nourrit() : A.leve();
  if (R.rencontre && !M.autoRencontre()) A.repond(R.rencontre.type === 'marchand' ? -1 : 0);
  if (R.ennemi?.regle === 'doigt') A.tape();
  if (pas % 20) continue;
  if (R.charge >= 1) A.technique();
  if (pas % 1200 === 0) {
    A.meilleure();
    if (process.env.EXPE) for (let l = 0; l < LIEUX.length; l++) { // EXPE=1 : des expéditions d'une heure partout, les plus à l'aise d'abord
      if (S.missions[l] && M.reste(l) <= 0) A.rentre(l);
      if (S.missions[l] || !M.lieuOuvert(l)) continue;
      const ids = Object.keys(S.ombres).filter((id) => !S.equipe.includes(id) && !M.enMission(id) && !ESP[id].mythe).sort((a, z) => M.aise(z, l) - M.aise(a, l)).slice(0, 3);
      if (ids.length) A.part(l, +process.env.EXPE, ids);
    }
  }
  if (mom.conseil()?.v === 'oui' && M.eclats() > 0 && !M.occupe() && S.portail >= 20) {
    if (M.couronnable()) { cours.push((t / 3600).toFixed(1)); A.couronne(); } else A.eveille();
    if (S.renait) { if (S.faveur == null) A.faveur('ombres'); if (S.eveils >= 5 && !S.faveur2) A.faveur('lame'); }
  }
}
console.log(`graine ${G} : portail par heure ${[...heures.slice(1), S.meilleur].join(' ')} | couronnes ${cours.join(' ')} | équipe ${S.equipe.map((i) => i + S.ombres[i].niv).join(' ')}`);
console.log(`   grands nombres (limite 1e308) : force ${S.force}, vitalité ${S.vita}, or ${S.or.toExponential(1)}, vie ${M.vieMax().toExponential(1)}, ennemi ${(R.ennemi?.max ?? 0).toExponential(1)}`);
for (const d of dieux) console.log('   ' + d);
