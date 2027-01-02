// Ce qui se recalcule en jouant : dégâts par seconde, or par seconde, places libres, « mieux disponible ».
import { juice } from '@kit/index.js';
import { son } from './sons.js';
import { ESP } from './donnees.js';
import { S, M, R, A } from './etat.js';
import { systeme } from './effets.js';
import { eveilVisible, eveilUtile, cadeaux, nbPrets, MENU } from './navigation.js';
import { comparePuissance, ecart } from './comparaisons.js';
import { tour } from './scene.js';
import { journal } from './lieux.js';

export let utile = false;
export let cadeauPret = false;
export let queteAttend = false;
export let guildeAttend = false;
export let menuAttend = false;
// Compteur de dégâts : relu 4 fois par seconde pour rester lisible.
export const compteur = { t: 0, total: 0, max: 1, n: 1, lignes: Array.from({ length: 7 }, () => ({ id: null, v: 0 })) };
// Or gagné par seconde, lissé sur une vingtaine de secondes de combat : sert à dire quand un achat sera possible.
export const revenu = { gagne: 0, v: 0, poids: 0 };
/** Attente avant de pouvoir payer, ou null si on ne sait pas encore. */
export function attente(cout) {
  if (revenu.poids < 0.15 || !(revenu.v > 0)) return null;
  const s = (cout - S.or) / (revenu.v / revenu.poids);
  return s < 10 ? `${Math.max(1, Math.ceil(s))} s` : s < 60 ? `${Math.ceil(s / 5) * 5} s` : s < 3600 ? `${Math.ceil(s / 60)} min` : s < 86400 ? `${Math.ceil(s / 3600)} h` : null;
}
// Places dans l'équipe : une fête quand il s'en ouvre une, un rappel tant qu'il en reste à remplir.
export const place = { nb: -1, libres: 0, rentrees: 0 };
export const auRepos = (id) => !!ESP[id] && !S.equipe.includes(id) && !M.enMission(id);
function majPlaces() {
  S.amesVues = Math.min(S.amesVues, S.ames.length);
  place.rentrees = 0;
  for (let l = 0; l < S.missions.length; l++) if (S.missions[l] && M.reste(l) <= 0) place.rentrees++;
  const n = M.places();
  place.libres = Math.min(n - S.equipe.length, Object.keys(S.ombres).filter(auRepos).length);
  if (place.nb >= 0 && n > place.nb && !R.siege && !R.donjon) {
    journal.ecris('ombres', `Nouvelle place dans l’équipe : ${n}`);
    systeme('Une place de plus !', `TU PEUX SORTIR ${n} COMPAGNONS`, '#8dffb0', 2.6);
    juice.flash('#8dffb0', 0.3, 0.5);
    son('succes');
  }
  place.nb = n;
}
// Plus fort et déjà à toi, mais pas porté : pointe verte sur l'onglet.
export const mieux = { arme: false, equipe: 0, tenue: false, cle: '', t: 0 };
function majMieux() {
  const m = M.multArme(S.arme);
  mieux.arme = Object.keys(S.armes).some((id) => M.multArme(id) > m * 1.02);
  comparePuissance();
  mieux.tenue = !S.choix.bonus && ecart.t.some((d) => d > 0.02); // un bonus choisi exprès (l'or, la vie) n'est pas une erreur
  if (--mieux.t > 0 || M.occupe() || R.piege) return; // l'équipe se cherche au plus toutes les 5 s, et seulement si quelque chose a changé
  let niv = 0;
  for (const id in S.ombres) niv += S.ombres[id].niv;
  const cle = `${S.equipe.join()}|${niv}|${S.portail}|${S.bonus}|${M.places()}|${S.missions.map((q) => (q ? 1 : 0)).join('')}|${S.favoris.join()}`;
  if (cle === mieux.cle) return;
  mieux.cle = cle;
  mieux.t = 20;
  const g = A.meilleure(true);
  mieux.equipe = g && !g.pareil && g.gain > 0.05 ? g.gain : 0;
}
export function majCompteur(dt) {
  compteur.t -= dt;
  if (compteur.t > 0) return;
  compteur.t = 0.25;
  majPlaces();
  if (!tour() && !R.donjon) majMieux();
  revenu.v += (revenu.gagne / 0.25 - revenu.v) * 0.0125;
  revenu.poids += (1 - revenu.poids) * 0.0125;
  revenu.gagne = 0;
  utile = eveilVisible() && eveilUtile();
  queteAttend = M.quetes.attend();
  guildeAttend = M.guilde.attend();
  cadeauPret = cadeaux().length > 0;
  menuAttend = nbPrets() > 0 || MENU.some((q) => q.id !== 'siege' && q.ouvert() && q.point());
  const l = compteur.lignes;
  compteur.n = 1 + S.equipe.length;
  l[0].id = null;
  l[0].v = M.mesure();
  for (let i = 1; i < l.length; i++) { l[i].id = S.equipe[i - 1] ?? null; l[i].v = l[i].id ? M.mesure(l[i].id) : -1; }
  l.sort((a, z) => z.v - a.v);
  compteur.max = Math.max(1, l[0].v);
  compteur.total = 0;
  for (let i = 0; i < compteur.n; i++) compteur.total += l[i].v;
}
