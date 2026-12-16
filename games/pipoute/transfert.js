// Exporter et importer la partie, pour passer d'un appareil à l'autre. Le code = la sauvegarde compressée en texte.
import { store } from '@kit/index.js';
import { NB_SOEURS } from './mondes.js';
import { game, sauver } from './partie.js';

const TETE = 'PIPOUTE1.';
const passer = async (octets, flux) => new Uint8Array(await new Response(new Blob([octets]).stream().pipeThrough(flux)).arrayBuffer());

/** Le code de la partie en cours, ou '' s'il n'y en a pas. gzip contient une somme de contrôle : un code abîmé est refusé. */
export async function exporter() {
  sauver();
  const s = store.get('partie');
  if (!s) return '';
  const o = await passer(new TextEncoder().encode(JSON.stringify(s)), new CompressionStream('gzip'));
  let t = ''; for (const b of o) t += String.fromCharCode(b);
  return TETE + btoa(t).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

const objet = (v) => v && typeof v === 'object' && !Array.isArray(v), entier = (v) => Number.isInteger(v) && v >= 0, nombre = (v) => Number.isFinite(v) && v >= 0;
const etagesOk = (v) => Array.isArray(v) && v.length < 5000 && v.every((e) => objet(e) && entier(e.niveau) && typeof e.aide === 'boolean');
const noelOk = (w) => w === null || (objet(w) && nombre(w.lueurs) && entier(w.lunes) && etagesOk(w.etages) && w.etages.length <= 24 && Array.isArray(w.voeux) && objet(w.choix) && nombre(w.duree) && objet(w.decos) && entier(w.annee) && typeof w.fini === 'boolean' && nombre(w.date));
// Ce qu'une partie peut contenir. Le reste est ignoré.
const pagesOk = (v) => Array.isArray(v) && v.length <= 5 && v.every((q) => typeof q === 'string' && /^[0-9a-z;]+$/.test(q));
const FORME = {
  livre: (v) => objet(v) && pagesOk(v.pages) && v.pages.length < 5 && typeof v.brouillon === 'string' && /^[0-9a-z;]*$/.test(v.brouillon),
  livres: (v) => Array.isArray(v) && v.every((l) => objet(l) && entier(l.recit) && typeof l.titre === 'string' && Array.isArray(l.textes) && l.textes.every((q) => q === null || typeof q === 'string') && pagesOk(l.pages) && l.pages.length === 5),
  mer: entier, v: entier, lueurs: nombre, lunes: entier, duree: nombre, poussieres: nombre, exauces: entier, tirages: entier, promenade: nombre, date: nombre,
  etages: etagesOk, noel: noelOk, la: (v) => typeof v === 'boolean', depart: nombre,
  ciel: objet, album: objet, faits: objet, recettes: objet, choix: objet, vus: objet, maison: (v) => objet(v) && objet(v.achats) && objet(v.pieces) && entier(v.robe) && entier(v.cape),
  voeux: Array.isArray, oracle: Array.isArray, souvenirs: Array.isArray, mots: (v) => Array.isArray(v) && v.every(entier), corse: (v) => typeof v === 'boolean', vitrail: (v) => v === null || Array.isArray(v),
};
/** Lit un code collé. Renvoie la partie, ou null si ce n'est pas un bon code. */
export async function lire(texte) {
  const code = texte.replace(/\s+/g, ''), i = code.indexOf(TETE);
  if (i < 0) return null;
  try {
    const t = atob(code.slice(i + TETE.length).replaceAll('-', '+').replaceAll('_', '/'));
    const s = JSON.parse(new TextDecoder().decode(await passer(Uint8Array.from(t, (c) => c.charCodeAt(0)), new DecompressionStream('gzip'))));
    const p = {};
    for (const cle in FORME) if (s[cle] !== undefined) { if (!FORME[cle](s[cle])) return null; p[cle] = s[cle]; }
    if (!p.etages || p.lueurs === undefined || p.lunes === undefined || p.date === undefined) return null;
    p.date = Math.min(p.date, Date.now());
    if (!p.noel) p.la = false;
    return p;
  } catch { return null; }
}
export const resume = (s) => `${Math.min(s.lunes, 999)} lune${s.lunes > 1 ? 's' : ''}${s.lunes < NB_SOEURS ? ` sur ${NB_SOEURS}` : ''}, ${s.etages.length} étage${s.etages.length > 1 ? 's' : ''}, ${s.oracle?.length ?? 0} carte${(s.oracle?.length ?? 0) > 1 ? 's' : ''}`;
export const quand = (s) => new Date(s.date).toLocaleString('fr', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
export const partieIci = () => { sauver(); return store.get('partie'); };
export const partieAvant = () => store.get('partie-avant');
/** Met cette partie à la place de l'actuelle, qui reste gardée à côté, puis relance le jeu. */
export function remplacer(s) {
  store.set('partie-avant', partieIci());
  store.set('partie', s);
  game.mode = 'titre'; // la fermeture de la page ne réécrit pas l'ancienne partie
  location.reload();
}
