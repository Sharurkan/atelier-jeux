// Exporter et importer une partie : un code texte, le même dans un fichier ou dans un message.
// ROI1.<longueur>.<contrôle>.<partie en base64> : on retrouve le code même au milieu d'un message ou coupé en lignes.
import { creerPartie } from './logique.js';
import { ESP, ARMES, TENUES, TALENTS } from './donnees.js';

const JEU = 'roi-des-ombres';
const VERSION = 2; // S.v
const TAILLE_MAX = 1e6;
const NIVEAU_MAX = 1e6;

function controle(s) { // FNV-1a : repère un code coupé ou abîmé
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
}
function enBase64(texte) {
  let s = '';
  for (const o of new TextEncoder().encode(texte)) s += String.fromCharCode(o);
  return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}
const deBase64 = (b) => new TextDecoder().decode(Uint8Array.from(atob(b.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0)));

export function encode(partie, date = Date.now()) {
  const b = enBase64(JSON.stringify({ jeu: JEU, date, partie }));
  return `ROI1.${b.length}.${controle(b)}.${b}`;
}
export const nomFichier = (partie, date = new Date()) => `roi-des-ombres-portail${partie.portail}-${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}.txt`;

const refus = (erreur) => ({ erreur });
const nombre = (x, max = Number.MAX_VALUE) => typeof x === 'number' && x >= 0 && x <= max; // refuse aussi NaN et l'infini
const objet = (x) => !!x && typeof x === 'object' && !Array.isArray(x);

/** Lit un code. Renvoie { partie, date } ou { erreur } : ne touche jamais à la partie en cours. */
export function decode(texte) {
  if (typeof texte !== 'string' || !texte.trim()) return refus('Rien à lire : colle le code ou choisis un fichier.');
  if (texte.length > TAILLE_MAX) return refus('Ce fichier est trop gros pour être une sauvegarde.');
  const m = /ROI1\.(\d{1,7})\.([a-z0-9]{1,7})\.([\w-]+)/.exec(texte.replace(/\s+/g, ''));
  if (!m) return refus('Ce n’est pas une sauvegarde de Dompteur de dieux.');
  const b = m[3].slice(0, +m[1]);
  if (b.length !== +m[1] || controle(b) !== m[2]) return refus('Le code est incomplet ou abîmé. Exporte-le une nouvelle fois.');
  let d;
  try { d = JSON.parse(deBase64(b)); } catch { return refus('Le code est abîmé.'); }
  if (!objet(d) || d.jeu !== JEU || !objet(d.partie)) return refus('Ce n’est pas une sauvegarde de Dompteur de dieux.');
  const erreur = verifie(d.partie);
  return erreur ? refus(erreur) : { partie: d.partie, date: nombre(d.date) ? d.date : 0 };
}

/** Message d'erreur, ou null si la partie se joue vraiment. */
function verifie(p) {
  const abime = 'Cette sauvegarde est abîmée.';
  if (nombre(p.v) && p.v > VERSION) return 'Cette sauvegarde vient d’une version plus récente. Recharge le jeu puis réessaie.';
  if (!nombre(p.or) || !['niv', 'portail'].every((k) => nombre(p[k], NIVEAU_MAX) && p[k] >= 1)) return abime;
  if (!objet(p.armes) || !objet(p.ombres) || !Array.isArray(p.tenues) || !Array.isArray(p.equipe)) return abime;
  if (!Object.values(p.ombres).every((o) => objet(o) && nombre(o.niv, NIVEAU_MAX) && nombre(o.xp))) return abime;
  const armes = new Set(ARMES.map((a) => a.id));
  const connus = Object.keys(p.ombres).every((i) => Object.hasOwn(ESP, i)) && p.equipe.every((i) => Object.hasOwn(p.ombres, i))
    && Object.keys(p.armes).every((i) => armes.has(i)) && Object.hasOwn(p.armes, p.arme) && p.tenues.every((i) => TENUES[i]) && p.tenues.includes(p.tenue)
    && Object.keys(p.talents ?? {}).every((i) => Object.hasOwn(TALENTS, i));
  if (!connus) return 'Cette sauvegarde contient des choses inconnues ici. Recharge le jeu puis réessaie.';
  try { // essai pour de vrai, sur une copie
    let g = 1;
    const next = () => { g = (g * 16807) % 2147483647; return g / 2147483647; };
    const rng = { next, range: (a, b) => a + (b - a) * next(), pick: (a) => a[Math.floor(next() * a.length)], chance: (c) => next() < c };
    const P = creerPartie({ rng, sauve: structuredClone(p) });
    for (let i = 0; i < 300; i++) P.maj(1 / 60);
    if (![P.M.attaque(), P.M.vieMax(), P.M.multOr(), P.M.puissance(), P.R.vie].every(Number.isFinite)) return abime;
  } catch { return abime; }
  return null;
}

/** Ce qu'on montre pour comparer deux parties. */
export const resume = (p) => [
  ['Portail', p.portail], ['Record', Math.max(p.meilleur ?? 1, p.record ?? 1, p.portail)], ['Niveau du héros', p.niv],
  ['Compagnons', Object.keys(p.ombres).length], ['Meilleur compagnon', Object.values(p.ombres).reduce((m, o) => Math.max(m, o.niv), 0) || '–'],
  ['Éveils', p.eveils ?? 0], ['Étage de la Tour', p.tour ?? 0],
];
