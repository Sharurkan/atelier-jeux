// Catalogue des sons enregistrés (CC0, voir assets/sons/CREDITS.txt) et choix du son de chaque événement.
// Les choix par défaut sont dans DEFAUTS ; la page sons.html permet de les écouter et de les changer
// (sauvegarde dans le navigateur, clé localStorage 'td-sons'), puis de copier le résultat pour le figer ici.
import kenney from './assets/sons/kenney.json';

/** Morceaux repérés dans les deux fichiers de compilation : [fichier, début (s), durée (s)]. */
const STK = [
  [0, 0.55, 'bip 1'], [1, 0.55, 'bip 2'], [2, 0.7, 'go'], [4, 0.55, 'bip B1'], [5, 0.55, 'bip B2'], [6, 0.75, 'go B'],
  [8, 0.55, 'bip C1'], [9, 0.55, 'bip C2'], [10, 0.75, 'go C'], [12, 0.35, 'son 12 s'], [13, 0.45, 'son 13 s'], [14, 0.35, 'son 14 s'],
  [16, 0.6, 'son 16 s'], [18, 2.2, 'son 18 s (faible)'], [21, 4.0, 'son 21 s (long)'], [25, 5.0, 'son 25 s (long)'], [33, 4.7, 'son 33 s (fort)'],
  [38, 0.8, 'son 38 s'], [40, 0.5, 'tic 40 s'], [40.8, 0.4, 'tic 40,8 s'], [41.4, 0.9, 'son 41,4 s'], [42.5, 0.4, 'tic 42,5 s'], [43.1, 1.2, 'son 43 s'],
  [45.6, 0.3, 'coup 45,6 s'], [46.6, 0.2, 'coup 46,6 s'], [47.4, 0.2, 'coup 47,4 s'], [48.3, 0.45, 'coup 48,3 s'], [49.4, 0.2, 'coup 49,4 s'],
  [51.2, 0.3, 'coup 51,2 s'], [52.6, 0.2, 'coup 52,6 s'], [53.4, 0.2, 'coup 53,4 s'], [54.6, 0.2, 'coup 54,6 s'], [55.5, 0.25, 'coup 55,5 s'],
  [57.6, 0.25, 'coup 57,6 s'], [58.2, 0.2, 'coup 58,2 s'], [58.9, 0.2, 'coup 58,9 s'], [60.1, 0.25, 'coup 60,1 s'], [60.9, 0.25, 'coup 60,9 s'],
  [61.8, 0.2, 'coup 61,8 s'], [63.3, 0.25, 'coup 63,3 s'], [64.0, 0.2, 'coup 64 s'], [64.7, 0.2, 'coup 64,7 s'], [65.3, 0.2, 'coup 65,3 s'],
  [65.9, 0.2, 'coup 65,9 s'], [66.6, 0.35, 'coup 66,6 s'], [67.8, 0.25, 'coup 67,8 s'], [68.9, 0.3, 'coup 68,9 s'], [72.5, 5.4, 'son 72,5 s (long)'],
];
const TREX = [
  [0.22, 1.32, 'grognement'], [2.38, 1.02, 'souffle'], [4.16, 4.9, 'grognement long'], [10.42, 4.0, 'grondement A'], [14.4, 4.4, 'grondement B'],
  [19.46, 2.6, 'mugissement A'], [23.0, 2.6, 'mugissement B'], [26.18, 4.2, 'rugissement A (début)'], [30.4, 4.8, 'rugissement A (fin)'],
  [36.58, 4.2, 'rugissement B (début)'], [40.8, 5.1, 'rugissement B (fin)'],
];
export const FILES = { stk: 'supertuxkart-sfx.mp3', trex: 't-rex-calls.mp3', jaw: 'morsure-air.mp3' };
for (let n = 0; n < 6; n++) FILES['moteur' + n] = `moteur-${['0', '1_0', '2_0', '3_0', '4_0', '5_0'][n]}.wav`;
for (const k of kenney) FILES['k:' + k] = `kenney/${k}.ogg`;

/** id -> { file, at, dur, label } */
export const CLIPS = {};
STK.forEach(([at, dur, label], n) => { CLIPS['stk' + n] = { file: 'stk', at, dur, label: 'SuperTuxKart : ' + label }; });
TREX.forEach(([at, dur, label], n) => { CLIPS['trex' + n] = { file: 'trex', at, dur, label: 'T-rex : ' + label }; });
// (« Jaw or teeth bite at air », Wigglesworth, Freesound, CC0 : 13 claquements de dents)
[8.17, 1.13, 0.11, 2.29, 2.93, 9.03, 5.31, 7.39, 6.83, 1.61].forEach((at, n) => { CLIPS['jaw' + n] = { file: 'jaw', at, dur: 0.4, label: 'Morsure (dents) ' + (n + 1) }; });
for (let n = 0; n < 6; n++) CLIPS['moteur' + n] = { file: 'moteur' + n, at: 0, dur: 0, label: `Moteur (boucle ${n})` };
for (const k of kenney) CLIPS['k:' + k] = { file: 'k:' + k, at: 0, dur: 0, label: 'Kenney : ' + k };

/** Événements du jeu, dans l'ordre de la page sons.html. */
export const EVENTS = {
  moteur: 'Moteur du kart (boucle)', bip: 'Compte à rebours (3, 2, 1)', go: 'Partez !', menu: 'Menu : choisir', clic: 'Menu : retour / clic',
  bonbon: 'Bonbon ramassé', pret: 'Turbo prêt', turbo: 'Turbo lancé', mini: 'Mini-turbo (flèche, dérapage)', derapage: 'Étincelles de dérapage',
  saut: 'Saut (tremplin)', atterrissage: 'Atterrissage', choc: 'Choc contre un mur', rocher: 'Rocher qui tombe', double: 'Dépassement',
  dents_trex: 'Mâchoires du T-rex (CLAC)', dents_requin: 'Mâchoires du mégalodon (CLAC)', trex: 'Rugissement du T-rex', ventre: 'Rugissement du T-rex couché (tunnel)',
  raptors: 'Cris des raptors', mosa: 'Mosasaure dans le tuyau cassé (3e tour)', brachio: 'Brachiosaure qui fait coucou', ptero: 'Cri du ptéranodon', ailes: "Ptéranodons qui s'envolent",
  coquille: 'Coquille qui casse (nids)', bebe: 'Bébé dino qui piaille', tentacule: 'Tentacule qui fouette', bulles: "Entrée sous l'eau",
  plouf: 'Plouf (eau)', meteore: 'Météorite qui arrive', boum: 'Explosion du volcan', volcan: 'Grondement du volcan', arrivee: 'Arrivée',
};
/** Par défaut : id de son (CLIPS), 'synth' (son synthétisé) ou 'aucun' ; vol 0..1, vitesse (hauteur). */
// (choisis par Bryan dans sons.html le 2026-12-01)
export const DEFAUTS = {
  moteur: {clip: "moteur2",vol: 0.5,rate: 1},
  bip: {clip: "stk1",vol: 0.45,rate: 1},
  go: {clip: "stk8",vol: 0.45,rate: 1},
  menu: {clip: "k:select_001",vol: 0.35,rate: 1},
  clic: {clip: "k:click_001",vol: 0.35,rate: 1},
  bonbon: {clip: "k:pluck_001",vol: 0.3,rate: 1.2},
  pret: {clip: "k:maximize_003",vol: 0.25,rate: 1},
  turbo: {clip: "aucun",vol: 0.25,rate: 1},
  mini: {clip: "aucun",vol: 0.5,rate: 1},
  derapage: {clip: "synth",vol: 0.5,rate: 1},
  saut: {clip: "synth",vol: 0.5,rate: 1},
  atterrissage: {clip: "k:impactSoft_medium_000",vol: 0.45,rate: 1},
  choc: {clip: "k:impactSoft_heavy_000",vol: 0.5,rate: 1},
  rocher: {clip: "k:impactPunch_heavy_000",vol: 0.6,rate: 0.45},
  double: {clip: "aucun",vol: 0.3,rate: 1},
  dents_trex: {clip: "jaw0",vol: 1,rate: 0.6},
  dents_requin: {clip: "jaw1",vol: 1,rate: 0.5},
  trex: {clip: "trex9",vol: 0.55,rate: 1},
  ventre: {clip: "aucun",vol: 0.55,rate: 1},
  raptors: {clip: "aucun",vol: 0.5,rate: 1},
  mosa: {clip: "trex7",vol: 0.7,rate: 0.55},
  brachio: {clip: "trex5",vol: 0.4,rate: 0.7},
  ptero: {clip: "synth",vol: 0.5,rate: 1},
  ailes: {clip: "synth",vol: 0.5,rate: 1},
  coquille: {clip: "synth",vol: 0.05,rate: 0.9},
  bebe: {clip: "aucun",vol: 0.05,rate: 1},
  tentacule: {clip: "synth",vol: 0.5,rate: 1},
  bulles: {clip: "aucun",vol: 0.35,rate: 0.7},
  plouf: {clip: "aucun",vol: 0.5,rate: 1},
  meteore: {clip: "synth",vol: 0.5,rate: 1},
  boum: {clip: "synth",vol: 0.5,rate: 1},
  volcan: {clip: "synth",vol: 0.5,rate: 1},
  arrivee: {clip: "synth",vol: 0.5,rate: 1},
};
/** Choix en cours : défaut + réglages de la page sons.html. */
export function choix() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('td-sons') || '{}'); } catch { saved = {}; }
  const out = {};
  for (const k of Object.keys(EVENTS)) out[k] = { ...DEFAUTS[k], ...(saved[k] || {}) };
  return out;
}
