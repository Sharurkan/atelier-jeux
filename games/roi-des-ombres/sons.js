// Les sons du jeu : assets/sons.bin (petits Ogg mis bout à bout) et assets/sons.json, fabriqués par outils/sons/.
// son('coup') joue une variante au hasard, jamais deux fois la même de suite. Les gros sons font baisser les petits un instant.
import { params, isMuted } from '@kit/index.js';
import table from './assets/sons.json';

const REGLAGE = {
  volume: 0.95, apres: 0.5, // avant et après le compresseur, qui remonte tout de 8 dB à lui seul
  voix: 14, // sons en même temps, au plus
  long: 1.4, // au-delà (secondes), un son n'est préparé que quand on en a besoin
  garde: 45, // secondes de longs sons gardées en mémoire
  recul: 0.5, // volume des petits sons pendant un gros
  // écart minimum entre deux fois le même son, en secondes : à grande vitesse, le combat reste lisible
  ecart: { lame: 0.12, coup: 0.1, critique: 0.18, tape: 0.05, melee: 0.11, mort: 0.12, piece: 0.07, clic: 0.03, serie: 0.08, blesse: 0.2, vide: 0.15, garde: 0.1, niveau: 0.8, succes: 0.6, foudre: 0.4, defaite: 1, chef: 0.8, dieuVent: 0.6, dieuRonces: 0.6, dieuSerpent: 0.6, dieuSabres: 0.6, dieuFaux: 0.6, dieuLumiere: 0.6 },
  ecartAutres: 0.15,
  souvent: 0.75, presse: 0.4, // les bruits de fond du combat : leur volume, et le minimum quand ils s'enchaînent vite
};
const SOUVENT = new Set(['lame', 'coup', 'mort', 'piece', 'melee', 'tape', 'dieuVent', 'dieuRonces', 'dieuSerpent', 'dieuSabres', 'dieuFaux', 'dieuLumiere']);
let ctx = null; let petits = null; let sortie = null; let muet = null;
let octets = null; // tout le fichier, encore compressé
const prets = new Map(); // « coup-2 » : AudioBuffer, ou la promesse qui le prépare
const longs = []; // du plus ancien au plus récent
const passe = new Map(); // nom : [dernière fois, dernière variante]
const voix = [];
export const joues = []; // en mode test, rien ne sonne : la liste de ce qui aurait sonné
let temps = 0;
const horloge = () => (params.test ? temps : performance.now() / 1000);

if (!params.mute) {
  fetch(new URL('./assets/sons.bin', import.meta.url)).then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => { octets = b; prepare(); }).catch(() => { /* hors ligne sans copie : le jeu reste muet */ });
  const reveille = () => { // les navigateurs n'autorisent le son qu'après un toucher
    if (!ctx) ouvre();
    if (ctx.state !== 'running' && document.visibilityState === 'visible') ctx.resume().catch(() => {});
  };
  addEventListener('pointerdown', reveille, { capture: true });
  addEventListener('pointerup', reveille, { capture: true });
  addEventListener('keydown', reveille, { capture: true });
  document.addEventListener('visibilitychange', () => { if (ctx) (document.visibilityState === 'visible' ? ctx.resume() : ctx.suspend()).catch(() => {}); });
}
function ouvre() {
  ctx = new AudioContext({ latencyHint: 'interactive' });
  sortie = ctx.createGain();
  const presse = ctx.createDynamicsCompressor(); // retient l'ensemble quand tout arrive en même temps
  presse.threshold.value = -16; presse.knee.value = 10; presse.ratio.value = 5; presse.attack.value = 0.004; presse.release.value = 0.16;
  petits = ctx.createGain();
  const fin = ctx.createGain(); fin.gain.value = REGLAGE.apres;
  petits.connect(sortie); sortie.connect(presse).connect(fin).connect(ctx.destination);
  surveilleSon();
  prepare();
}
async function prepare() {
  if (!ctx || !octets || prepare.fait) return;
  prepare.fait = true;
  for (const [nom, q] of Object.entries(table)) for (let v = 0; v < q.v.length; v++) if (q.v[v][2] <= REGLAGE.long) await charge(nom, v); // un à la fois : le jeu ne saccade pas
}
function charge(nom, v) {
  const cle = `${nom}-${v}`;
  const deja = prets.get(cle);
  if (deja) return deja;
  const [de, l, d] = table[nom].v[v];
  const p = ctx.decodeAudioData(octets.slice(de, de + l)).then((b) => {
    prets.set(cle, b);
    if (d > REGLAGE.long) { longs.push([cle, d]); let s = longs.reduce((a, q) => a + q[1], 0); while (s > REGLAGE.garde && longs.length > 1) { const [k, x] = longs.shift(); prets.delete(k); s -= x; } }
    return b;
  }).catch(() => null);
  prets.set(cle, p);
  return p;
}
/** À chaque image : suit le réglage du son (bouton ou touche M). */
export function surveilleSon(dt = 0) {
  temps += dt;
  if (!ctx || muet === isMuted()) return;
  muet = isMuted();
  sortie.gain.setTargetAtTime(muet ? 0 : REGLAGE.volume, ctx.currentTime, 0.015);
}
/** Joue un son. vol : volume (1 = celui prévu), hauteur : 2 = une octave plus haut, delai : secondes d'attente. */
export function son(nom, { vol = 1, hauteur = 1, delai = 0 } = {}) {
  const q = table[nom];
  if (!q) { if (params.test) console.error('son inconnu : ' + nom); return; }
  const t = horloge() + delai;
  const p = passe.get(nom);
  if (p && Math.abs(t - p[0]) < (REGLAGE.ecart[nom] ?? REGLAGE.ecartAutres)) return;
  const nb = q.v.length;
  let v = nb > 1 ? Math.floor(Math.random() * nb) : 0; // jamais du gameplay : le hasard du son ne touche pas aux règles
  if (nb > 1 && p && v === p[1]) v = (v + 1) % nb;
  if (SOUVENT.has(nom)) vol *= REGLAGE.souvent * (p ? Math.min(1, Math.max(REGLAGE.presse, (t - p[0]) / 0.6)) : 1); // en vitesse ×3, on entend le combat sans qu'il mitraille
  passe.set(nom, [t, v]);
  if (params.test) { joues.push([nom, v, +temps.toFixed(3), vol, hauteur, delai]); if (joues.length > 4000) joues.shift(); return; }
  if (!ctx || !octets || isMuted()) return;
  const voulu = ctx.currentTime + delai;
  const b = prets.get(`${nom}-${v}`);
  if (b && !b.then) joue(q, b, voulu, vol, hauteur);
  else charge(nom, v)?.then((x) => { if (x && ctx.currentTime - voulu < 0.25) joue(q, x, voulu, vol, hauteur); }); // trop tard : mieux vaut rien qu'un son décalé
}
function joue(q, b, quand, vol, hauteur) {
  if (voix.length >= REGLAGE.voix) { if (!q.g) return; voix.shift()?.stop(); } // un gros son passe toujours
  const s = ctx.createBufferSource(); const g = ctx.createGain();
  s.buffer = b;
  s.playbackRate.value = hauteur * (q.v.length > 1 ? 0.96 + Math.random() * 0.08 : 1);
  g.gain.value = vol;
  s.connect(g).connect(q.g ? sortie : petits);
  const t = Math.max(ctx.currentTime, quand);
  if (q.g) { const p = petits.gain; p.cancelScheduledValues(t); p.setTargetAtTime(REGLAGE.recul, t, 0.02); p.setTargetAtTime(1, t + 0.45, 0.25); }
  s.start(t);
  voix.push(s);
  s.onended = () => { const i = voix.indexOf(s); if (i >= 0) voix.splice(i, 1); g.disconnect(); };
}

/** La clochette du dompteur, faite en direct : quatre notes pures qui s'éteignent, sans fichier. */
export function sonCloche({ vol = 1, hauteur = 1 } = {}) {
  if (params.test) { joues.push(['cloche', 0, +temps.toFixed(3), vol, hauteur, 0]); return; }
  if (!ctx || isMuted()) return;
  const t = ctx.currentTime;
  for (const [f, v, d] of [[1046, 0.16, 1.5], [2510, 0.1, 1], [3870, 0.06, 0.6], [5630, 0.03, 0.35]]) {
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.frequency.value = f * hauteur;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(sortie); o.start(t); o.stop(t + d);
    o.onended = () => g.disconnect();
  }
}

// ---------- Qui fait quel bruit ----------
const CORPS = { loup: 'Loup', araignee: 'Araignee', golem: 'Golem', chevalier: 'Chevalier', demon: 'Demon', dragon: 'Dragon', spectre: 'Spectre', gobelin: 'Gobelin' };
const ATTAQUES = { souffle: 'attSouffle', feu: 'attFeu', fil: 'attFil', seisme: 'attSeisme', spectre: 'attSpectre', vent: 'dieuVent', ronces: 'dieuRonces', serpent: 'dieuSerpent', sabres: 'dieuSabres', faux: 'dieuFaux', lumiere: 'dieuLumiere' };
export const sonAttaque = (type, o) => { if (ATTAQUES[type]) son(ATTAQUES[type], o); };
export const sonEntree = (corps, o) => { if (table[`entre${CORPS[corps]}`]) son(`entre${CORPS[corps]}`, o); };
export const sonCri = (corps, o) => son(table[`rugit${CORPS[corps]}`] ? `rugit${CORPS[corps]}` : 'carGobelin', o);
export const sonCaresse = (corps, o) => { if (table[`car${CORPS[corps]}`]) son(`car${CORPS[corps]}`, o); };
/** L'arrivée d'un dieu : un seul long son, dont l'éclat tombe avec celui du film. Il est préparé d'avance : trop gros pour l'être au dernier moment. */
const arrivee = (id) => `arrive${id[0].toUpperCase()}${id.slice(1)}`;
export const sonArrivee = (id, o) => son(arrivee(id), o);
export const prepareArrivee = (id) => { if (ctx && octets) charge(arrivee(id), 0); };
/** Achats en rafale : la note monte dans la gamme du jeu, sans jamais grincer. */
const GAMME = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24];
export const sonSerie = (n) => son('serie', { hauteur: 2 ** (GAMME[Math.min(GAMME.length - 1, Math.floor(n / 6))] / 12) });
