// Conducteur de train : simulation de conduite d'un train régional électrique, vue cabine.
import {
  startGame, createUI, createTouchControls, input, juice, rng, fxRng, params, store, clamp, damp, isTouch,
} from '@kit/index.js';
import { THREE, createThree } from '@kit/three.js';
import '@kit/ui.css';
import './style.css';
import meta from './game.json';
import { createTrack, loadLine } from './track.js';
import { creerRelief } from './relief.js';
import { createImage } from './image.js';
import { createWorld } from './world.js';
import { createFoule } from './foule.js';
import { sieges } from './commerces.js';
import { createRames } from './rames.js';
import { poserAcces } from './acces.js';
import { createCab } from './cab.js';
import { createTrainAudio } from './sounds.js';
import { loadProps } from './props.js';
import { loadModeles } from './modeles.js';
import { loadGens } from './gens.js';
import { createRain } from './rain.js';

// ---------- Réglages (unités SI : m, s, t, kN) ----------
const TUNING = {
  massBase: 115, // t, rame de 2 voitures
  massPerCar: 48,
  carsStart: 2,
  seatsPerCar: 90,
  tractionMax: 150, // kN au démarrage
  powerMax: 1250, // kW à la jante
  enginePerLevel: 0.15,
  brakeMax: 1.0, // m/s² au cran F6
  brakeEmergency: 1.35,
  brakeApply: 1.6, // s : constante de temps de serrage
  brakeRelease: 2.8,
  brakePerLevel: 0.12,
  lineSpeed: 120, // km/h (ligne 78)
  stationSpeed: 60, // km/h dans les grandes gares (Mons, Saint-Ghislain, Tournai)
  gravity: 1, // part de la pente réelle ressentie (0 = ligne plate)
  adherence: 1.35, // m/s² : traction ou freinage au plus sur rail sec ; au-delà, les roues patinent ou s'enrayent
  glissePerte: 0.72, // effort restant quand les roues glissent
  sable: 0.35, // adhérence rendue par le sable
  sableT: 5, // s de sablage par appui
  stopTol: 2, // m : tolérance au repère d'arrêt
  stopPerfect: 0.5,
  dwell: 18, // s portes ouvertes
  passSpeed: 100, // km/h en traversant une gare sans arrêt
  vaDelay: 55, // s sans action avant l'alerte de veille
  vaGrace: 5,
  overspeedTol: 3, // km/h
  overspeedTrip: 15, // km/h au-dessus : freinage d'urgence
  fare: 3.2, // € par voyageur déposé
  punctualBonus: 15,
  precisionBonus: 10,
  overspeedFine: 2, // € par seconde
  badStopFine: 10,
  spadFine: 150,
  lateFinePerMin: 4,
  signalGap: [950, 1400],
  redChance: 0.22,
  jointGap: 27, // m entre deux joints de rail
  notchRepeat: 0.2,
  lookSpeed: 0.0045,
  lookKeys: 1.4, // rad/s
  bob: 0.012,
  librePower: 3, // mode sans limite : puissance multipliée (environ 400 km/h au maximum)
  libreBrake: 1.5, // et freinage renforcé (patins magnétiques)
  missedFine: 30, // gare dépassée
};

// Heure du service : le soleil suit l'heure (12 décembre, sauf « heure réelle » : date du jour)
const HEURES = {
  aube: ['Aube', 8, 22], jour: ['Jour', 11, 2], soir: ['Crépuscule', 16, 47], nuit: ['Nuit', 23, 2], reelle: ['Heure réelle'],
};
// Temps : pluie, brume, orage (0 à 1), adhérence des rails (la bruine les rend plus gras que l'averse)
const METEOS = {
  hasard: { nom: 'Au hasard' },
  sec: { nom: 'Sec', pluie: 0, brume: 0, orage: 0, adh: 1, msg: 'Le temps redevient sec.' },
  bruine: { nom: 'Bruine', pluie: 0.28, brume: 0.12, orage: 0, adh: 0.62, msg: 'Bruine : rails gras, doucement sur la traction et les freins.' },
  averse: { nom: 'Averse', pluie: 0.7, brume: 0, orage: 0, adh: 0.72, msg: 'Averse : rails glissants, freine plus tôt.' },
  orage: { nom: 'Orage', pluie: 1, brume: 0, orage: 1, adh: 0.67, msg: 'Orage : rails très glissants, freine plus tôt.' },
  brouillard: { nom: 'Brouillard', pluie: 0, brume: 1, orage: 0, adh: 0.85, msg: 'Brouillard : les signaux se voient tard.' },
};

// Ligne Mons – Tournai (L97 puis L78), train omnibus. Positions réelles (OpenStreetMap) dans assets/ligne.json ;
// km : secours si une gare manque dans les données. zone : paysage du tronçon suivant
const LINE_ALLER = [
  { name: 'Mons', km: 0, zone: 'borinage', big: true },
  { name: 'Jemappes', km: 4.0, zone: 'borinage' },
  { name: 'Quaregnon', km: 6.8, zone: 'borinage' },
  { name: 'Saint-Ghislain', km: 10.9, zone: 'canal', big: true },
  { name: 'Ville-Pommeroeul', km: 16.2, zone: 'canal' },
  { name: 'Harchies', km: 19.0, zone: 'canal' },
  { name: 'Blaton', km: 22.5, zone: 'campagne' },
  { name: 'Péruwelz', km: 29.0, zone: 'campagne' },
  { name: 'Callenelle', km: 32.2, zone: 'campagne' },
  { name: 'Maubray', km: 35.6, zone: 'carrieres' },
  { name: 'Antoing', km: 40.0, zone: 'escaut' },
  { name: 'Tournai', km: 45.5, zone: 'ville', big: true },
];
// Sens de marche : aller Mons -> Tournai, retour Tournai -> Mons (autre voie, quais réels de ce sens)
const SENS = ['aller', 'retour'].includes(params.get('sens')) ? params.get('sens') : params.test ? 'aller' : store.get('sens', 'aller');
const LINE = SENS === 'retour'
  ? LINE_ALLER.slice().reverse().map((l, i, a) => ({ ...l, km: 45.5 - l.km, zone: (a[i + 1] || l).zone }))
  : LINE_ALLER;
const FROM = LINE[0].name, TO = LINE[LINE.length - 1].name;

// Dessertes réelles (horaire iRail des trains Mons -> Tournai) : P = omnibus de pointe (12 gares),
// L = omnibus (8 gares), IC = InterCity (3 gares)
const PRESETS = {
  P: LINE.map((l) => l.name),
  L: ['Mons', 'Jemappes', 'Quaregnon', 'Saint-Ghislain', 'Blaton', 'Péruwelz', 'Antoing', 'Tournai'],
  IC: ['Mons', 'Saint-Ghislain', 'Tournai'],
};
const PRESET_LABEL = { P: 'Omnibus P · 12 gares', L: 'Train L · 8 gares', IC: 'IC direct · 3 gares' };

// ---------- Mise en place ----------
// Qualité de l'image : ultra et haute sur PC ; tablette = version légère
const QUALITES = { ultra: 'Ultra', haute: 'Haute', tablette: 'Légère' };
const QUALITE = isTouch ? 'tablette' : [params.get('qualite'), params.test ? 'ultra' : store.get('qualite', 'ultra')].find((q) => q in QUALITES) || 'ultra';
const LEGER = QUALITE === 'tablette';
const three = createThree({ background: '#c3cfd8', fog: [250, 2200], fov: 62, near: 0.04, far: 4000 });
const { scene, camera } = three;
if (params.test) { window.__scene = scene; window.__three = three; }
// Champ de vision horizontal constant : en portrait, on élargit la vue verticale
let fovBase = 62;
function fitFov() {
  const h = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(62) / 2) * (16 / 9));
  const v = camera.aspect >= 16 / 9 ? 62 : THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(h / 2) / camera.aspect));
  fovBase = camera.fov = Math.min(v, 105);
  camera.updateProjectionMatrix();
}
addEventListener('resize', fitFov);
fitFov();
const ui = createUI();
input.setMap({
  left: ['ArrowLeft', 'KeyA', 'KeyQ'],
  right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  action: ['Space', 'Enter'],
  action2: ['KeyX', 'KeyH'],
  wipers: ['KeyE'],
  meteo: ['KeyR'],
  sable: ['KeyG'],
  phares: ['KeyL'],
  plafonnier: ['KeyC'],
});
input.bindPointer(three.renderer.domElement);
createTouchControls({
  left: ['up', 'down'],
  right: ['action', 'action2', 'wipers', 'sable'],
  labels: { up: 'Traction +', down: 'Frein −', action: 'VA / Portes', action2: 'Avertisseur', wipers: 'Essuie-glace', sable: 'Sable' },
});

async function chargerSol() {
  const l = (f) => fetch(new URL(`./assets/sol/${f}`, import.meta.url));
  const [infos, a, b] = await Promise.all([l('index.json').then((r) => r.json()), l('relief.bin').then((r) => r.arrayBuffer()), l('relief-loin.bin').then((r) => r.arrayBuffer())]);
  return { infos, relief: await creerRelief(infos, a, b) };
}
// textures (ciel, briques, arbres…) : on attend leur chargement avant de démarrer (max 10 s)
const [lineData, modeles, abords, eau, commerces, voyageurs, champs, arbresReels, bordReel, solReel] = await Promise.all([
  loadLine(SENS),
  loadModeles({ low: LEGER, sens: SENS }),
  fetch(new URL('./assets/abords.json', import.meta.url)).then((r) => r.json()), // rues, ponts, parkings, commerces réels
  fetch(new URL('./assets/eau.json', import.meta.url)).then((r) => r.json()), // canaux, étangs, ponts et tunnel de la ligne
  fetch(new URL('./assets/commerces.json', import.meta.url)).then((r) => r.json()), // commerces réels et leur bâtiment
  loadGens({ low: LEGER }),
  fetch(new URL('./assets/champs.bin', import.meta.url)).then((r) => r.arrayBuffer()), // vraies parcelles agricoles
  fetch(new URL('./assets/arbres-reels.bin', import.meta.url)).then((r) => r.arrayBuffer()), // chaque arbre, d'après le relevé laser
  fetch(new URL('./assets/bord.json', import.meta.url)).then((r) => r.json()), // signaux, panneaux, repères d'arrêt et bornes réels
  LEGER ? null : chargerSol(), // PC : relief laser et photo aérienne
]);
const texturesReady = new Promise((r) => { THREE.DefaultLoadingManager.onLoad = r; });
// tracé, relief, sol et bâtiments réels (outils/ligne-reelle.mjs)
const track = createTrack(lineData);
// Dans les trois grandes gares, le train s'arrête au milieu du quai, juste avant les escaliers (et non tout au bout) ;
// le signal de sortie, lui, reste au bout du quai (bout).
{
  const acces = poserAcces(lineData, track);
  for (const s of lineData.stations) {
    s.bout = s.u;
    const q = lineData.quais[s.quaiId];
    if (!['Mons', 'Saint-Ghislain', 'Tournai'].includes(s.name) || !q) continue;
    const V = acces[s.name].esc.map((e) => e.b).filter((b) => Math.abs(b.l) < 12 && Math.sign(b.l) === (s.side || 1));
    if (V.length) s.u = Math.min(s.u, Math.max(q.pts[0][0] + 82, Math.min(...V.map((b) => b.u)) - 14));
  }
}
const world = createWorld({ three, track, line: lineData, opts: { croise: params.test && params.get('croise') !== null, low: LEGER, relief: solReel?.relief, sol: solReel?.infos, qualite: QUALITE, modeles, abords, eau, commerces, champs, arbresReels, bord: bordReel, retour: SENS === 'retour' } });
if (params.test) { window.__world = world; window.__three = three; window.__track = track; window.__ligne = lineData; window.__modeles = modeles; window.__cam = camera; window.__THREE = THREE; window.__route = () => game.route; }
const image = LEGER ? null : createImage({ three, ambiance: world.ambiance, qualite: QUALITE }); // PC : ombres de contact, éblouissement, couleurs d'appareil photo
if (params.test) window.__image = image;
const cab = createCab({ modele: modeles.cabine });
// Objets 3D de quai (horloge, buisson) : chargés en arrière-plan
loadProps().then((models) => world.setProps(models)).catch((e) => console.error('Modèles de quai :', e));
cab.group.userData.roulant = true; // notre train : ignoré par outils/gabarit.js
scene.add(cab.group);
cab.eye.add(camera);
camera.position.set(0, 0, 0);
camera.rotation.order = 'YXZ';
const audio = createTrainAudio();
const SFX = audio.sfx;

const F = { x: 0, z: 0, fx: 0, fz: -1, rx: 1, rz: 0, yaw: 0 };
const tmpV = new THREE.Vector3();
const camPos = new THREE.Vector3();
const rain = createRain(scene);
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpS = new THREE.Vector3();
const UPV = new THREE.Vector3(0, 1, 0);
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

// ---------- Voyageurs ----------
const rames = createRames({ scene, line: lineData, track, gares: world.gares, modeles, low: LEGER });
const foule = createFoule({ scene, modele: voyageurs, rames, track, line: lineData, gares: world.gares, decor: world.decor, rue: { abords: world.abords, sol: world.sol, matiere: world.abords.matiere, sieges, dansBat: world.dansBat }, low: LEGER });
if (params.test) { window.__foule = foule; window.__rames = rames; }
const jeuFoule = { portes: false, u: 0, voitures: 3, dessert: (nom) => game.route.stations.some((s) => s.name === nom) };

// ---------- État ----------
const SAVE_KEY = 'save';
const saved = Object.assign(
  { money: 0, engine: 0, brakes: 0, cars: TUNING.carsStart, services: 0, best: 0 },
  params.test ? {} : store.get(SAVE_KEY, {}),
);
if (params.get('argent')) saved.money = Number(params.get('argent')) || 0;
const STOPS_KEY = 'arrets';
let stops = new Set(PRESETS[params.get('arrets')] || (params.test ? PRESETS.P : store.get(STOPS_KEY, PRESETS.L)));
if ([...stops].filter((n) => PRESETS.P.includes(n)).length < 2) stops = new Set(PRESETS.L);

// Mode sans limite de vitesse : ni limitations ni amendes, l'horaire devient un chrono
const choix = (cle, liste, defaut) => { const p = params.get(cle); if (p in liste) return p; const v = params.test ? defaut : store.get(cle, defaut); return v in liste ? v : defaut; };
let heure = choix('heure', HEURES, 'jour');
let meteo = params.get('pluie') !== null ? 'averse' : choix('meteo', METEOS, 'hasard');
let cycle = params.test ? params.get('cycle') !== null : store.get('cycle', false) === true; // une journée entière pendant le trajet
let depart = 0; // s : heure de prise de service
let saison = { jour: 346, ete: false };
function reglerDepart() {
  if (heure !== 'reelle') { const [, h, min] = HEURES[heure]; depart = h * 3600 + min * 60; saison = { jour: 346, ete: false }; return; }
  const d = new Date();
  depart = d.getHours() * 3600 + d.getMinutes() * 60;
  saison = { jour: Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5), ete: -d.getTimezoneOffset() >= 120 };
}
reglerDepart();
let libre = params.test ? params.get('libre') !== null : store.get('libre', false) === true;
const CHRONO_KEY = 'chronos'; // meilleur temps par sens et par desserte
const chronoId = () => `${SENS}:${LINE.filter((l) => stops.has(l.name)).map((l) => l.name).join(',')}`;
const fmtDist = (d) => (d < 1000 ? `${Math.round(d / 10) * 10} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`);
const fmtChrono = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const game = {
  mode: 'title', // title | play | over | depot
  phase: 'ready', // ready (à quai, attente départ) | run | stopped | doors
  money: saved.money,
  engine: saved.engine,
  brakes: saved.brakes,
  cars: saved.cars,
  services: saved.services,
  best: saved.best,
  serviceMoney: 0,
  u: 0, // position de la cabine le long de la voie
  v: 0, // m/s
  acc: 0,
  notch: -6, // -7 urgence, -6..-1 freinage, 0 neutre, 1..5 traction
  brakeP: 1, // décélération de freinage actuelle (m/s²)
  emergency: false,
  emergencyT: 0,
  traction: 0,
  doors: false,
  dwellT: 0,
  wipers: false,
  meteo: 'sec', // temps voulu (METEOS) ; valeurs actuelles en transition douce :
  rainK: 0,
  brume: 0,
  orage: 0,
  adh: 1, // adhérence des rails
  mouille: 0, // sol mouillé : sèche lentement
  meteoT: 1e9, // s avant le prochain changement (temps au hasard)
  eclairT: 8,
  flash: 0,
  flashT: 9,
  trait: false, // éclair visible (sinon lueur dans les nuages)
  sableT: 0,
  patine: 0, // 0..1 patinage (traction)
  enraye: 0, // 0..1 enrayage (freinage)
  conseilT: 0,
  pleins: false, // pleins phares
  plafonnier: false,
  horn: 0,
  va: 0,
  vaWarn: false,
  vaBeepT: 0,
  clock: depart,
  onboard: 0,
  route: { stations: [], signals: [], limits: [] },
  stationIdx: 0,
  spad: 0,
  overspeedT: 0,
  chrono: 0, // s depuis le premier départ (mode sans limite)
  vMax: 0, // km/h, pointe du service
  missed: 0, // gares dépassées
  but: { d: 1e9, freine: false }, // prochain point d'arrêt obligatoire (mode sans limite)
  fines: 0,
  lastErr: null,
  lastDelay: null,
  jointD: 0,
  notchT: 0,
  look: { yaw: 0, pitch: -0.2 },
  lastPointer: { x: 0, y: 0, down: false },
  msgT: 0,
  pendingMsg: null,
  pendingT: 0,
  stats: { perfect: 0, onTime: 0, passengers: 0 },
};

const capacity = () => game.cars * TUNING.seatsPerCar;
const mass = () => TUNING.massBase + (game.cars - 2) * TUNING.massPerCar;

// ---------- Ligne et horaire ----------
function buildRoute() {
  const r = { stations: [], allStations: [], signals: [], limits: [] };
  for (let i = 0; i < LINE.length; i++) {
    const L = LINE[i];
    const real = lineData.stations.find((s) => s.name === L.name);
    const u = real && real.u != null ? real.u : lineData.u0 + L.km * 1000;
    r.allStations.push({ u, bout: real?.bout ?? u, name: L.name, zone: L.zone, big: !!L.big, side: real?.side || 1, quai: real?.quai || '1', quaiId: real?.quaiId ?? -1, arr: 0, dep: 0, waitingCount: 0, departed: false, idx: 0, beeped: false });
  }
  // gares desservies (choisies au départ) ; les autres se traversent sans arrêt
  r.stations = r.allStations.filter((s) => stops.has(s.name));
  r.stations.forEach((s, i) => { s.idx = i; });
  const n = r.stations.length;
  // Limitations : selon le rayon de courbe (zones de 200 m)
  const end = r.stations[n - 1].u + 400;
  let last = -1;
  for (let zu = 0; zu < end; zu += 200) {
    let minR = 1e9;
    for (let k = -100; k <= 400; k += 25) minR = Math.min(minR, Math.abs(track.radius(zu + k)));
    let kmh = minR < 450 ? 60 : minR < 650 ? 80 : minR < 950 ? 100 : TUNING.lineSpeed;
    // limitation réelle de la ligne (OpenStreetMap)
    let real = TUNING.lineSpeed;
    for (const l of lineData.limits) if (l.u <= zu + 200) real = l.kmh;
    kmh = Math.min(kmh, Math.max(40, real));
    // aiguillages réels franchis (changement de voie) : 40 km/h
    for (const s of lineData.switches) if (zu + 200 > s - 150 && zu < s + 60) kmh = Math.min(kmh, 40);
    // grandes gares : vitesse réduite aux abords (aiguillages)
    for (const st of r.allStations) if (st.big && zu > st.u - 900 && zu < st.u + 500) kmh = Math.min(kmh, TUNING.stationSpeed);
    // gare traversée sans arrêt : 100 km/h le long du quai
    for (const st of r.allStations) if (!stops.has(st.name) && zu > st.u - 500 && zu < st.u + 100) kmh = Math.min(kmh, TUNING.passSpeed);
    if (kmh !== last) {
      r.limits.push({ u: zu, kmh });
      last = kmh;
    }
  }
  // Horaire : temps de parcours tiré des limitations (90 % de la limite), + démarrage et freinage,
  // un peu plus serré à chaque service
  const marge = 0.9 + Math.min(0.06, game.services * 0.012);
  const lim = (u) => { let k = TUNING.lineSpeed; for (const l of r.limits) { if (l.u > u) break; k = l.kmh; } return k; };
  let t = depart + 40;
  r.stations[0].dep = t;
  for (let i = 1; i < n; i++) {
    let run = 0;
    for (let u = r.stations[i - 1].u; u < r.stations[i].u; u += 50) run += 50 / ((Math.min(lim(u), TUNING.lineSpeed) * marge) / 3.6);
    t += run + 45 + ((r.stations[i].u - r.stations[i - 1].u) / 1000) * 6; // + réserve (signaux fermés) de 6 s/km
    t = Math.ceil(t / 30) * 30;
    r.stations[i].arr = t;
    t += TUNING.dwell + 22;
    r.stations[i].dep = t;
  }
  // Signaux : signal de sortie de chaque gare + cantons
  for (let i = 0; i < n; i++) {
    const st = r.stations[i];
    r.signals.push({ u: st.bout + 30, kind: 'exit', station: st, aspect: 'red', red: true });
    if (i === n - 1) break;
    const next = r.stations[i + 1];
    let su = st.bout + 30 + rng.range(TUNING.signalGap[0], TUNING.signalGap[1]);
    while (su < next.u - 500) {
      const red = rng.chance(TUNING.redChance + game.services * 0.03);
      r.signals.push({ u: su, kind: 'block', aspect: 'green', red, clearIn: rng.range(18, 40), timer: -1 });
      su += rng.range(TUNING.signalGap[0], TUNING.signalGap[1]);
    }
  }
  // gares traversées : signal de sortie ouvert (vert ou jaune selon la suite)
  for (const st of r.allStations) if (!stops.has(st.name) && st.u > r.stations[0].u && st.u < r.stations[n - 1].u) {
    for (let k = r.signals.length - 1; k >= 0; k--) if (r.signals[k].kind === 'block' && Math.abs(r.signals[k].u - st.bout - 30) < 400) r.signals.splice(k, 1);
    r.signals.push({ u: st.bout + 30, kind: 'block', aspect: 'green', red: false, clearIn: 0, timer: -1 });
  }
  // un signal tout près d'un vrai grand signal de notre voie prend sa place et son nom
  for (const s of r.signals) {
    const v = world.signalisation.elements.filter((q) => q.t === 'G' && q.notre && (s.kind === 'block' ? Math.abs(q.u - s.u) < 600 : q.u - s.u > -20 && q.u - s.u < 100)).sort((a, b) => Math.abs(a.u - s.u) - Math.abs(b.u - s.u))[0];
    if (!v || r.signals.some((q) => q !== s && Math.abs(q.u - v.u) < 400)) continue;
    s.u = v.u;
    s.ref = v.txt;
  }
  r.signals.sort((a, b) => a.u - b.u);
  if (libre) {
    r.limits.length = 0; // plus de panneaux de vitesse
    r.stations[0].dep = depart; // départ quand on veut
  }
  return r;
}

// Distance d'arrêt au freinage de service (m), avec le temps de serrage
function stopDist(v) {
  return v * TUNING.brakeApply + (v * v) / (2 * Math.min(brakeForce() * 0.8, limiteFrein() * 0.85));
}
// Adhérence (m/s²) : effort au plus avant que les roues glissent
const adherence = () => TUNING.adherence * Math.min(1, game.adh + (game.sableT > 0 ? TUNING.sable : 0)) * (libre ? 3 : 1);
// niveau du moteur ou des freins : au maximum d'office sans limite de vitesse (la sauvegarde ne change pas)
const niveau = (id) => (libre ? UPGRADES.find((u) => u.id === id).max : game[id]);
const limiteTraction = () => adherence() * (1 + niveau('engine') * 0.1);
const limiteFrein = () => adherence() * (1 + niveau('brakes') * TUNING.brakePerLevel);
// Décélération au cran F6 (m/s²) : améliorations, mode sans limite
function brakeForce() {
  return TUNING.brakeMax * brakeGain();
}
function brakeGain() {
  return (1 + niveau('brakes') * TUNING.brakePerLevel) * (libre ? TUNING.libreBrake : 1);
}
// Mode sans limite : la cabine annonce le prochain arrêt (gare), car à 300 km/h on le voit trop tard
function updateBut() {
  const b = game.but;
  const st = game.route.stations[game.stationIdx];
  const S = track.stretch(game.u);
  b.d = st ? (st.u - game.u) * S : 1e9;
  const avant = b.freine;
  b.freine = game.phase === 'run' && game.v > 5 && b.d > 0 && b.d < stopDist(game.v) * 1.1 + 60;
  if (b.freine && !avant && game.v > 30 && game.brakeP < 0.3) SFX.vaBeep();
}

function limitAt(u) {
  if (libre) return Infinity;
  const L = game.route.limits;
  let k = TUNING.lineSpeed;
  for (let i = 0; i < L.length && L[i].u <= u; i++) k = L[i].kmh;
  return k;
}
function nextLimitChange(u) {
  const cur = limitAt(u);
  for (const l of game.route.limits) if (l.u > u && l.kmh !== cur) return l;
  return null;
}
function nextSignal(u) {
  for (const s of game.route.signals) if (s.u > u - 1) return s;
  return null;
}

function updateSignals(dt) {
  const S = game.route.signals;
  for (let i = 0; i < S.length; i++) {
    const s = S[i];
    if (libre) s.red = false; // sans limite : tout est toujours ouvert
    else if (s.kind === 'exit') s.red = !s.station.departed;
    else if (s.red) {
      // canton occupé : se libère un certain temps après que le train approche
      if (s.timer < 0 && s.u - game.u < 1300) s.timer = s.clearIn;
      if (s.timer > 0) {
        s.timer -= dt;
        if (s.timer <= 0) s.red = false;
      }
    }
  }
  for (let i = 0; i < S.length; i++) {
    const s = S[i];
    const nx = S[i + 1];
    s.aspect = s.red ? 'red' : nx && nx.red ? 'yellow' : 'green';
  }
}

function placeWaiting(st) {
  st.waitingCount = rng.int(6, 22 + game.services * 2);
}

function persist() {
  if (params.test) return;
  store.set(SAVE_KEY, { money: Math.round(game.money), engine: game.engine, brakes: game.brakes, cars: game.cars, services: game.services, best: game.best });
}

// ---------- Messages (bandeau sobre) ----------
const msgEl = document.createElement('div');
msgEl.className = 'pt-msg';
document.body.appendChild(msgEl);
function message(text, kind = '', t = 3) {
  msgEl.textContent = text;
  msgEl.className = `pt-msg on ${kind}`;
  game.msgT = t;
}
function earn(amount, why) {
  game.money += amount;
  game.serviceMoney += amount;
  if (amount < 0) game.fines -= amount;
  message(`${amount >= 0 ? '+' : '−'}${Math.abs(amount).toFixed(0)} € · ${why}`, amount >= 0 ? 'good' : 'bad', 3.5);
}

const fmt = (t) => {
  const s = Math.floor(t) % 86400;
  return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
const fmtHM = (t) => fmt(t).slice(0, 5);
const fmtDelay = (d) => `${d >= 0 ? '+' : '−'}${Math.floor(Math.abs(d) / 60)}:${String(Math.floor(Math.abs(d)) % 60).padStart(2, '0')}`;

// ---------- Démarrage d'un service ----------
function newService() {
  reglerDepart();
  game.route = buildRoute();
  game.stationIdx = 0;
  game.u = game.route.stations[0].u;
  game.v = 0;
  game.acc = 0;
  game.notch = -6;
  game.brakeP = TUNING.brakeMax;
  game.emergency = false;
  game.doors = false;
  game.phase = 'ready';
  game.clock = depart;
  game.onboard = Math.round(capacity() * 0.25);
  game.spad = 0;
  game.chrono = 0;
  game.vMax = 0;
  game.missed = 0;
  game.fines = 0;
  game.serviceMoney = 0;
  game.va = 0;
  game.lastErr = null;
  game.lastDelay = null;
  game.stats = { perfect: 0, onTime: 0, passengers: 0 };
  game.look.yaw = 0;
  game.look.pitch = -0.2;
  // météo : au hasard, mauvais temps une fois sur trois environ, puis il change en route
  const r = rng.next();
  game.meteo = meteo !== 'hasard' ? meteo : r < 0.1 ? 'bruine' : r < 0.2 ? 'averse' : r < 0.25 ? 'orage' : r < 0.31 ? 'brouillard' : 'sec';
  game.meteoT = meteo === 'hasard' && !params.test ? rng.range(420, 900) : 1e9;
  const T = METEOS[game.meteo];
  game.rainK = T.pluie;
  game.brume = T.brume;
  game.orage = T.orage;
  game.adh = T.adh;
  game.mouille = T.pluie > 0 ? 1 : 0;
  game.flash = 0;
  game.sableT = game.patine = game.enraye = 0;
  game.pleins = heure === 'nuit';
  game.wipers = T.pluie > 0;
  for (const st of game.route.stations) if (st.idx > 0) placeWaiting(st);
}

function start() {
  game.mode = 'play';
  newService();
  ui.hide();
  message((libre ? `Départ de ${game.route.stations[0].name}. Signal de sortie au vert : pars quand tu veux.` : `Départ de ${game.route.stations[0].name} à ${fmt(game.route.stations[0].dep)}. Attends le signal de sortie.`) + (game.meteo !== 'sec' ? ` ${METEOS[game.meteo].msg}` : ''), '', 6);
  // Raccourcis de test : ?gare=<m> (en approche de la 2e gare, à <m> mètres, à 60 km/h)
  // ?rouge=<m> (signal rouge à <m> mètres devant, à 80 km/h), ?ecran=depot
  const R = game.route;
  const gare = params.num('gare', -1);
  const rouge = params.num('rouge', -1);
  if (gare >= 0 || rouge >= 0) {
    R.stations[0].departed = true;
    game.stationIdx = 1;
    game.phase = 'run';
    game.notch = 0;
    game.brakeP = 0;
    game.clock = R.stations[1].arr - 60;
  }
  if (gare >= 0) {
    game.u = R.stations[1].u - gare;
    game.v = gare > 0 ? Math.min(60, limitAt(game.u)) / 3.6 : 0;
    if (gare === 0) game.notch = -6;
    game.look.yaw = params.num('regard', 0);
  } else if (rouge >= 0) {
    const sig = R.signals.find((s) => s.kind === 'block');
    sig.red = true;
    sig.clearIn = 999;
    game.u = sig.u - rouge;
    game.v = 80 / 3.6;
  }
  // ?depart=<i> : à quai dans la gare n° i, prêt à partir (pour tester chaque tronçon)
  const dep = params.num('depart', -1);
  if (dep > 0 && dep < R.stations.length - 1) {
    for (let i = 0; i < dep; i++) R.stations[i].departed = true;
    game.stationIdx = dep;
    game.u = R.stations[dep].u;
    game.clock = R.stations[dep].dep - 20;
    game.look.yaw = params.num('regard', 0);
  }
  // ?pos=<m> : n'importe où sur la ligne, à 80 km/h
  const pos = params.num('pos', -1);
  if (pos >= 0) {
    R.stations[0].departed = true;
    game.stationIdx = Math.max(1, R.stations.findIndex((s) => s.u > pos));
    for (let i = 1; i < game.stationIdx; i++) R.stations[i].departed = true;
    game.phase = 'run';
    game.notch = 0;
    game.brakeP = 0;
    game.u = pos;
    game.v = Math.min(80, limitAt(pos)) / 3.6;
    game.clock = R.stations[game.stationIdx].arr - 120;
    game.look.yaw = params.num('regard', 0);
  }
  // ?ouvrage=pn|pont&avant=<m> : à <m> mètres du premier passage à niveau / pont, à 80 km/h
  const ouv = params.get('ouvrage');
  if (ouv) {
    world.decor.layout(R);
    const o = world.decor.list(ouv)[0];
    if (o) {
      R.stations[0].departed = true;
      game.stationIdx = R.stations.findIndex((s) => s.u > o.u);
      game.phase = 'run';
      game.notch = 0;
      game.brakeP = 0;
      game.u = o.u - params.num('avant', 300);
      game.v = 80 / 3.6;
      game.clock = R.stations[game.stationIdx].arr - 120;
      game.look.yaw = params.num('regard', 0);
    }
  }
  if (params.get('ecran') === 'depot') openDepot();
}

// ---------- Physique ----------
function updateTrain(dt) {
  const m = mass();
  // sans limite : puissance renforcée, gardée par tonne quand on ajoute des voitures
  const k = (1 + niveau('engine') * TUNING.enginePerLevel) * (libre ? m / TUNING.massBase : 1);
  // Traction (coupée portes ouvertes, en urgence ou en freinage)
  let tr = 0;
  if (game.notch > 0 && !game.doors && !game.emergency) tr = game.notch / 5;
  game.traction = damp(game.traction, tr, 2.5, dt);
  const force = Math.min(TUNING.tractionMax * k, (TUNING.powerMax * k * (libre ? TUNING.librePower : 1)) / Math.max(game.v, 1)) * game.traction; // kN
  // Freinage : la décélération suit la consigne avec un retard (premier ordre)
  const bk = brakeGain();
  let target = 0;
  if (game.emergency || game.notch === -7) target = TUNING.brakeEmergency * bk;
  else if (game.notch < 0) target = (-game.notch / 6) * TUNING.brakeMax * bk;
  const tau = (target > game.brakeP ? TUNING.brakeApply : TUNING.brakeRelease) / bk;
  game.brakeP += (target - game.brakeP) * (1 - Math.exp(-dt / tau));
  // Résistance à l'avancement (formule de Davis), en m/s²
  const kmh = game.v * 3.6;
  const res = game.v > 0.01 ? 0.012 + 0.00012 * kmh + 0.0000022 * kmh * kmh : 0;
  const prev = game.v;
  let push = force / m; // kN / t = m/s²
  // adhérence : trop d'effort sur rail glissant, les roues patinent (traction) ou s'enrayent (freinage)
  const aT = limiteTraction();
  const aF = limiteFrein();
  const glisse = (k, effort, lim) => damp(k, effort > lim * (k > 0.3 ? 0.9 : 1) && (game.v > 0.4 || k === game.patine) ? 1 : 0, 6, dt);
  game.patine = glisse(game.patine, push, aT);
  game.enraye = game.v > 0.4 && game.brakeP > aF * (game.enraye > 0.3 ? 0.9 : 1) ? damp(game.enraye, 1, 6, dt) : damp(game.enraye, 0, 6, dt);
  push = Math.min(push, aT * (1 - (1 - TUNING.glissePerte) * game.patine));
  const frein = Math.min(game.brakeP, aF * (1 - (1 - TUNING.glissePerte) * game.enraye));
  // pente réelle de la ligne : la gravité aide en descente, freine en montée
  game.grade = track.grade(game.u);
  const grav = 9.81 * game.grade * TUNING.gravity;
  if (game.v > 0.001) game.v = Math.max(0, game.v + (push - res - grav - frein) * dt);
  else if (push > game.brakeP + Math.max(0, grav) + 0.01) game.v = (push - game.brakeP - Math.max(0, grav)) * dt; // démarrage
  else if (grav < -0.02 && game.brakeP < 0.05 && push < 0.01) game.v = -grav * dt; // ça part tout seul en descente
  else game.v = 0;
  game.acc = (game.v - prev) / dt;
  game.u += (game.v * dt) / track.stretch(game.u);
  if (game.u > track.length - 80) { game.u = track.length - 80; game.v = 0; } // bout de la voie
}

function changeNotch(d) {
  if (game.emergency) return;
  const n = clamp(game.notch + d, -7, 5);
  if (n === game.notch) return;
  game.notch = n;
  game.va = 0;
  SFX.notch();
  if (n === -7) triggerEmergency('Freinage d\'urgence');
}

function triggerEmergency(why) {
  if (game.emergency) return;
  game.emergency = true;
  game.emergencyT = 0;
  game.notch = -7;
  SFX.alarm();
  juice.shake(0.35);
  message(why, 'bad', 4);
}

// ---------- Météo ----------
function changerMeteo(k) {
  game.meteo = k;
  message(METEOS[k].msg, '', 4);
}
function updateMeteo(dt) {
  const noms = Object.keys(METEOS).slice(1);
  if (input.pressed('meteo')) changerMeteo(noms[(noms.indexOf(game.meteo) + 1) % noms.length]);
  game.meteoT -= dt;
  if (game.meteoT <= 0) {
    game.meteoT = rng.range(420, 900);
    changerMeteo(game.meteo === 'sec' ? rng.pick(['bruine', 'averse', 'averse', 'orage', 'brouillard']) : game.meteo === 'bruine' ? rng.pick(['sec', 'averse']) : 'sec');
  }
  const T = METEOS[game.meteo];
  game.rainK = damp(game.rainK, T.pluie, 0.2, dt);
  game.brume = damp(game.brume, T.brume, 0.08, dt);
  game.orage = damp(game.orage, T.orage, 0.15, dt);
  game.mouille = damp(game.mouille, game.rainK > 0.05 ? 1 : 0, game.rainK > 0.05 ? 0.08 : 0.01, dt);
  game.adh = damp(game.adh, Math.min(T.adh, T.pluie ? 1 : 1 - 0.2 * game.mouille), 0.2, dt);
  // éclairs : lueur tout de suite, tonnerre après le temps du son
  game.flashT += dt;
  const t = game.flashT;
  game.flash = t > 1 ? 0 : Math.max(0, Math.exp(-t * 16), t > 0.11 ? 0.75 * Math.exp(-(t - 0.11) * 12) : 0, t > 0.3 ? 0.4 * Math.exp(-(t - 0.3) * 8) : 0);
  if (game.orage > 0.5) {
    game.eclairT -= dt;
    if (game.eclairT <= 0) {
      game.eclairT = fxRng.range(5, 22);
      game.flashT = 0;
      const dist = fxRng.range(500, 3800);
      game.trait = dist < 2600 && fxRng.chance(0.7);
      track.frame(game.u, F);
      world.ambiance.tracerEclair(F.x, F.z, Math.atan2(F.fz, F.fx) + fxRng.range(-0.85, 0.85), Math.max(900, dist), () => fxRng.next());
      SFX.tonnerre(dist);
    }
  }
  // roues qui glissent : conseil au conducteur
  game.conseilT -= dt;
  if (game.conseilT <= 0 && (game.patine > 0.7 || game.enraye > 0.7)) {
    game.conseilT = 25;
    message(game.patine > 0.7 ? `Les roues patinent : baisse la traction ou mets du sable${isTouch ? '' : ' (G)'}` : `Les roues s'enrayent : desserre un peu ou mets du sable${isTouch ? '' : ' (G)'}`, 'bad', 4);
  }
}

// ---------- Logique (pas fixe) ----------
function update(dt) {
  if (game.mode !== 'play') {
    if (game.mode === 'title' && input.pressed('action')) start();
    return;
  }
  game.clock += dt;
  if (game.msgT > 0) {
    game.msgT -= dt;
    if (game.msgT <= 0) msgEl.classList.remove('on');
  }
  if (game.pendingMsg) {
    game.pendingT -= dt;
    if (game.pendingT <= 0) {
      message(game.pendingMsg, 'bad', 3);
      game.pendingMsg = null;
    }
  }

  // Regard libre : glisser (souris / doigt) ou flèches gauche / droite
  const p = input.pointer;
  if (p.down && game.lastPointer.down) {
    game.look.yaw -= (p.x - game.lastPointer.x) * TUNING.lookSpeed;
    game.look.pitch -= (p.y - game.lastPointer.y) * TUNING.lookSpeed;
  }
  game.lastPointer.x = p.x;
  game.lastPointer.y = p.y;
  game.lastPointer.down = p.down;
  game.look.yaw -= input.axis('left', 'right') * TUNING.lookKeys * dt;
  game.look.yaw = clamp(game.look.yaw, -1.9, 1.9);
  game.look.pitch = clamp(game.look.pitch, -0.9, 0.5);

  if (AUTO) autopilot();
  // Manipulateur : un cran par appui, répétition si on garde la touche
  game.notchT -= dt;
  const dir = input.down('up') ? 1 : input.down('down') ? -1 : 0;
  if (input.pressed('up')) { changeNotch(1); game.notchT = 0.4; }
  else if (input.pressed('down')) { changeNotch(-1); game.notchT = 0.4; }
  else if (dir && game.notchT <= 0) { changeNotch(dir); game.notchT = TUNING.notchRepeat; }

  updateMeteo(dt);
  if (input.pressed('phares')) { game.pleins = !game.pleins; SFX.click(); message(game.pleins ? 'Pleins phares' : 'Feux de croisement', '', 1.5); }
  if (input.pressed('plafonnier')) { game.plafonnier = !game.plafonnier; SFX.click(); }
  if (input.pressed('sable')) { game.sableT = TUNING.sableT; game.va = 0; SFX.sable(); }
  if (game.sableT > 0) game.sableT -= dt;
  if (input.pressed('wipers')) { game.wipers = !game.wipers; SFX.click(); game.va = 0; }
  if (input.pressed('action2')) { SFX.horn(); game.horn = 1.1; game.va = 0; }
  if (game.horn > 0) game.horn -= dt;

  const prevU = game.u;
  updateTrain(dt);
  updateSignals(dt);

  // Franchissement d'un signal rouge
  for (const s of game.route.signals) {
    if (s.u > prevU && s.u <= game.u && s.aspect === 'red') {
      game.spad++;
      earn(-TUNING.spadFine, 'Signal rouge franchi');
      game.emergency = false;
      triggerEmergency(game.spad >= 2 ? 'Deuxième signal rouge franchi : fin de service' : 'Signal rouge franchi : freinage d\'urgence');
    }
  }

  // Urgence : se relâche 3 s après l'arrêt complet
  if (game.emergency && game.v === 0) {
    game.emergencyT += dt;
    if (game.emergencyT > 3) {
      game.emergency = false;
      game.notch = -6;
      if (game.spad >= 2) return endService('Deux signaux rouges franchis : tu es relevé de ton service.');
      message('Urgence relâchée. Manipulateur en F6.', '', 3);
    }
  }

  // Survitesse
  const kmh = game.v * 3.6;
  game.vMax = Math.max(game.vMax, kmh);
  if (libre) {
    if (game.chrono > 0 || game.v > 0) game.chrono += dt;
    updateBut();
  }
  const lim = limitAt(game.u);
  if (kmh > lim + TUNING.overspeedTol) {
    game.overspeedT += dt;
    if (game.overspeedT >= 1) {
      game.overspeedT -= 1;
      game.money -= TUNING.overspeedFine;
      game.serviceMoney -= TUNING.overspeedFine;
      game.fines += TUNING.overspeedFine;
      message(`Survitesse : ${Math.round(kmh)} km/h pour ${lim}`, 'bad', 1.2);
      SFX.vaBeep();
    }
    if (kmh > lim + TUNING.overspeedTrip) triggerEmergency(`Survitesse importante (${Math.round(kmh)} pour ${lim}) : freinage d'urgence`);
  } else game.overspeedT = 0;

  // Veille automatique (VA), coupée en mode sans limite
  if (libre) game.va = 0;
  else if (game.v > 1) game.va += dt;
  if (input.pressed('action') && game.vaWarn) { game.va = 0; SFX.click(); }
  game.vaWarn = game.va > TUNING.vaDelay;
  if (game.vaWarn) {
    game.vaBeepT -= dt;
    if (game.vaBeepT <= 0) { game.vaBeepT = 0.6; SFX.vaBeep(); }
    if (game.va > TUNING.vaDelay + TUNING.vaGrace) {
      game.va = 0;
      triggerEmergency('Veille non acquittée : freinage d\'urgence');
    }
  }

  // Joints de rail
  game.jointD += game.v * dt;
  if (game.jointD >= TUNING.jointGap) {
    game.jointD = 0;
    SFX.joint(kmh);
  }

  updateStation(dt);
  updatePeople(dt);
  const brakeTarget = game.notch < 0 ? (-game.notch / 6) * TUNING.brakeMax : 0;
  audio.update({
    v: game.v,
    rain: game.rainK,
    glisse: Math.max(game.patine, game.enraye),
    patine: game.patine,
    gare: foule.presence(game.u),
    portes: game.doors,
    aiguille: aiguilles(),
    frein: game.v > 0.3 ? clamp(game.brakeP / TUNING.brakeMax, 0, 1.3) : 0,
    curve: clamp((game.v * game.v) / Math.abs(track.radius(game.u)) / 0.6, 0, 1) * clamp(game.v / 8, 0, 1),
    traction: game.traction,
    bell: bellLevel(),
    gens: foule.presence(game.u) * clamp(1 - game.v / 12, 0, 1) * (game.doors ? 1 : 0.55),
    pass: passLevel(),
    brakeFlow: clamp(Math.abs(game.brakeP - brakeTarget) * 1.5 + (game.v > 0.5 && game.brakeP > 0.2 ? 0.1 : 0), 0, 1),
  });
}

// Nombre d'essieux passés sur un aiguillage depuis le dernier pas (claquements)
let aigU = 0;
function aiguilles() {
  const a = aigU, b = game.u;
  aigU = b;
  if (b - a <= 0 || b - a > 5) return 0;
  let n = 0;
  for (const s of lineData.switches) for (const d of ESSIEUX) if (s + d > a && s + d <= b) n++;
  return n;
}
const ESSIEUX = [2, 4.6, 19.5, 22.1, 28.4, 31];

// Sonnerie du passage à niveau le plus proche (0..1) et souffle du train croisé (0..1)
function bellLevel() {
  const d = world.decor.nextCrossing(game.u);
  return d > 700 ? 0 : clamp(1 - Math.abs(d) / 700, 0, 1) ** 1.5;
}
function passLevel() {
  const T = world.decor.traffic;
  if (!T.active) return 0;
  // avertisseur du train d'en face à l'approche
  if (!T.horned && T.u - game.u < 450 && T.u > game.u) {
    T.horned = true;
    if (fxRng.chance(0.5)) SFX.hornFar();
  }
  return clamp(1 - T.near / 60, 0, 1);
}

// ---------- Pilote automatique (tests seulement : ?test&auto) ----------
// Joue un service entier pour vérifier les règles : courbes de freinage vers le repère, les signaux rouges
// et les limitations, veille acquittée. Pose directement le cran du manipulateur.
const AUTO = params.test && params.get('auto') !== null;
function autopilot() {
  game.va = Math.min(game.va, 30);
  if (game.emergency) return;
  const v = game.v;
  const st = game.route.stations[game.stationIdx];
  if (game.phase !== 'run') {
    game.notch = game.phase === 'ready' && st && st.departed ? 5 : -6;
    if (game.phase === 'ready' && st && st.departed && game.u > st.u + 31) game.notch = 5;
    return;
  }
  const S = track.stretch(game.u);
  // point d'arrêt le plus proche : repère de gare ou signal rouge (20 m avant)
  let stopD = st ? (st.u - game.u) * S : 1e9;
  for (const s of game.route.signals) if (s.u > game.u && s.aspect === 'red') { stopD = Math.min(stopD, (s.u - game.u) * S - 20); break; }
  // vitesse permise : limitation actuelle, prochaine limitation, courbe de freinage
  const A = 0.55 * (game.adh < 0.8 ? 0.85 : 1);
  let vMax = (limitAt(game.u) - 4) / 3.6;
  const nl = nextLimitChange(game.u);
  if (nl) vMax = Math.min(vMax, Math.sqrt(Math.max(0, ((nl.kmh - 4) / 3.6) ** 2 + 2 * A * ((nl.u - game.u) * S - 30))));
  // en avance : rouler juste assez vite pour arriver à l'heure
  const tLeft = st && !libre ? st.arr - game.clock : 0;
  if (tLeft > 20 && stopD > 600) vMax = Math.min(vMax, Math.max(50 / 3.6, (stopD / tLeft) * 1.35));
  const vStop = Math.sqrt(2 * A * Math.max(0, stopD - 0.3));
  const target = Math.min(vMax, vStop);
  if (stopD < 0.5 && v < 1) { game.notch = -6; return; }
  if (v > target + 0.3) {
    const need = (v * v) / (2 * Math.max(0.5, stopD - 0.3));
    const dec = v > vMax + 0.3 && vStop > vMax ? 0.5 : Math.min(1.2, need * 1.1);
    game.notch = -clamp(Math.ceil((dec / TUNING.brakeMax) * 6), 1, 6);
  } else if (v < target - 1.5) game.notch = target - v > 4 ? 5 : 3;
  else if (game.notch > 0 || v < target - 0.6) game.notch = Math.min(game.notch, 2);
  else game.notch = 0;
  if (stopD < 40 && stopD > 1 && v < Math.min(3, vStop) - 0.5) game.notch = 1;
}

// ---------- Gares ----------
function updateStation(dt) {
  const R = game.route;
  const st = R.stations[game.stationIdx];
  if (!st) return;
  if (game.phase === 'ready') {
    // À quai : le signal de sortie passe au vert à l'heure de départ
    if (!st.departed && game.clock >= st.dep) {
      st.departed = true;
      if (!libre) {
        SFX.chime();
        message('Signal de sortie au vert : départ autorisé', 'good', 3);
      }
    }
    if (st.departed && game.u > st.u + 40) {
      game.phase = 'run';
      game.stationIdx++;
    }
    return;
  }
  if (game.phase === 'run') {
    const err = (game.u - st.u) * track.stretch(st.u);
    // gare dépassée : on ne recule pas, les voyageurs attendront le train suivant
    if (err >= 40) {
      if (game.stationIdx === R.stations.length - 1) {
        if (game.v === 0) endService(`Terminus dépassé de ${Math.round(err)} m.`);
        return;
      }
      st.departed = true;
      game.missed++;
      game.stationIdx++;
      game.money -= TUNING.missedFine;
      game.serviceMoney -= TUNING.missedFine;
      game.fines += TUNING.missedFine;
      game.pendingMsg = `Gare de ${st.name} dépassée : −${TUNING.missedFine} €`;
      game.pendingT = 4.2;
      return;
    }
    if (game.v === 0 && err > -60 && err < 40 && !game.emergency) {
      if (err < -TUNING.stopTol) {
        if (game.msgT <= 0) message(`Arrêt ${Math.abs(err).toFixed(1)} m avant le repère : avance jusqu'au repère`, '', 2);
        return;
      }
      game.phase = 'stopped';
      game.lastErr = err;
      if (Math.abs(err) <= TUNING.stopPerfect) {
        game.stats.perfect++;
        earn(TUNING.precisionBonus, `Arrêt précis (${err >= 0 ? '+' : ''}${err.toFixed(2)} m). Ouvre les portes.`);
      } else if (err > TUNING.stopTol) {
        earn(-TUNING.badStopFine, `Arrêt trop loin (+${err.toFixed(1)} m). Ouvre les portes.`);
      } else message(`Arrêt à ${err >= 0 ? '+' : ''}${err.toFixed(1)} m du repère. Ouvre les portes (Espace).`, '', 4);
    }
    return;
  }
  if (game.phase === 'stopped') {
    if (game.v > 0.1) { game.phase = 'run'; return; }
    if ((input.pressed('action') || AUTO) && !game.vaWarn) openDoors(st);
    return;
  }
  if (game.phase === 'doors') {
    game.dwellT -= dt;
    if (game.dwellT <= 3 && !st.beeped) {
      st.beeped = true;
      SFX.doorBeep();
    }
    if (game.dwellT <= 0) {
      game.doors = false;
      st.departed = true;
      SFX.portes(false);
      SFX.chime();
      if (game.stationIdx === R.stations.length - 1) {
        message('Terminus. Service terminé.', 'good', 3);
        endService('');
        return;
      }
      game.phase = 'ready';
      message('Portes fermées. Signal de sortie au vert.', 'good', 3);
    }
  }
}

function openDoors(st) {
  game.doors = true;
  game.phase = 'doors';
  game.dwellT = TUNING.dwell;
  st.beeped = false;
  game.va = 0;
  SFX.portes(true);
  SFX.gong();
  const last = game.stationIdx === game.route.stations.length - 1;
  SFX.annonce(last ? `${st.name}. Terminus. Tous les voyageurs sont invités à descendre du train.` : `Voie ${st.quai}. Train à destination de ${game.route.stations[game.route.stations.length - 1].name}. Attention à la fermeture des portes.`);
  const down = last ? game.onboard : Math.round(game.onboard * rng.range(0.3, 0.6));
  game.onboard -= down;
  const up = last ? 0 : Math.min(st.waitingCount, capacity() - game.onboard);
  game.onboard += up;
  game.stats.passengers += down;
  let gain = down * TUNING.fare;
  const delay = game.clock - st.arr;
  game.lastDelay = delay;
  let why = `${down} voyageurs déposés`;
  if (libre) why += ` · chrono ${fmtChrono(game.chrono)}`;
  else if (Math.abs(delay) <= 30) {
    gain += TUNING.punctualBonus;
    game.stats.onTime++;
    why += ', à l\'heure';
  } else if (delay > 60) {
    gain -= Math.floor(delay / 60) * TUNING.lateFinePerMin;
    why += `, retard ${fmtDelay(delay)}`;
  } else if (delay < -30) why += `, en avance ${fmtDelay(delay)}`;
  earn(gain, why);
  if (up < st.waitingCount && !last) {
    game.pendingMsg = `${st.waitingCount - up} voyageurs restent à quai : rame complète`;
    game.pendingT = 3.6;
  }
}

function updatePeople(dt) {
  jeuFoule.portes = game.doors;
  jeuFoule.u = game.u;
  jeuFoule.voitures = game.cars;
  foule.update(dt, game.u, jeuFoule);
}

// ---------- Fin de service, dépôt ----------
function endService(fired) { // fired : raison d'un service interrompu, vide si tout va bien
  game.mode = 'over';
  game.phase = 'ready';
  audio.silence();
  if (!fired) {
    game.services += 1;
    game.best = Math.max(game.best, Math.round(game.serviceMoney));
  }
  let chrono = '';
  if (libre) {
    chrono = `Vitesse de pointe : ${Math.round(game.vMax)} km/h`;
    if (!fired) {
      const tous = store.get(CHRONO_KEY, {});
      const ancien = tous[chronoId()];
      const record = !game.missed && !(ancien <= game.chrono);
      chrono = `Chrono : ${fmtChrono(game.chrono)}${record ? ' · nouveau record !' : ancien ? ` (record ${fmtChrono(ancien)})` : ''} · ${chrono}`;
      if (game.missed) chrono += `<br>Gares dépassées : ${game.missed} (pas de record)`;
      else if (record && !params.test) store.set(CHRONO_KEY, { ...tous, [chronoId()]: Math.round(game.chrono) });
    }
  }
  persist();
  const S = game.route.stations;
  ui.show({
    title: fired ? 'Fin de service' : 'Service terminé',
    text: [
      fired || `Ligne ${S[0].name} – ${S[S.length - 1].name}`,
      `Voyageurs déposés : ${game.stats.passengers}`,
      ...(libre ? [chrono, `Arrêts précis : ${game.stats.perfect}`] : [`Arrivées à l'heure : ${game.stats.onTime} · Arrêts précis : ${game.stats.perfect}`]),
      `Pénalités : ${Math.round(game.fines)} €`,
      `Bilan du service : ${Math.round(game.serviceMoney)} € · Caisse : ${Math.round(game.money)} €`,
      `Meilleur service : ${game.best} €`,
    ].join('<br>'),
    button: 'Aller au dépôt',
    onClick: openDepot,
  });
}

const depotEl = document.createElement('div');
depotEl.className = 'pt-depot';
document.body.appendChild(depotEl);
const UPGRADES = [
  { id: 'engine', title: 'Moteur', text: 'Plus de puissance et d\'accélération', max: 4, base: 0, cost: (l) => 120 + l * 90 },
  { id: 'brakes', title: 'Freins', text: 'Serrage plus rapide, freinage plus fort', max: 4, base: 0, cost: (l) => 100 + l * 80 },
  { id: 'cars', title: 'Voiture supplémentaire', text: `+${TUNING.seatsPerCar} places, rame plus lourde`, max: 5, base: 2, cost: (l) => 250 + (l - 2) * 150 },
];
// Choix des arrêts : préréglages (dessertes réelles) ou cases à cocher
function presetOf() {
  for (const k of Object.keys(PRESETS)) if (PRESETS[k].length === stops.size && PRESETS[k].every((s) => stops.has(s))) return k;
  return null;
}
// Sources affichées sur l'écran titre (demandé par les licences ODbL et CC-BY) ; le détail est dans assets/CREDITS.txt
const lien = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const CREDITS = `<details class="pt-credits"><summary>© les contributeurs OpenStreetMap · Service public de Wallonie · autres crédits</summary>
  <p>Ligne, gares, rues, bâtiments : ${lien('https://www.openstreetmap.org/copyright', '© les contributeurs OpenStreetMap')}, licence ODbL.</p>
  <p>Relief laser, photos aériennes, parcelles, arbres : ${lien('https://geoportail.wallonie.be', 'Service public de Wallonie (SPW)')}, ${lien('https://creativecommons.org/licenses/by/4.0/', 'CC-BY 4.0')}, données modifiées. Relief lointain : NASA SRTM.</p>
  <p>Matières, ciel, objets : ${lien('https://polyhaven.com', 'Poly Haven')} (CC0). Voyageurs : ${lien('http://www.makehumancommunity.org', 'MakeHuman')} (CC0).</p>
  <p>Sons, via Wikimedia Commons, modifiés : Work With Sounds / Torsten Nilsson et Werstas (CC-BY 4.0), RHumphries (${lien('https://creativecommons.org/licenses/by/3.0/', 'CC-BY 3.0')}), TheFrog001 et Ural-66 (CC0), stephan (domaine public).</p>
  <p>${lien(new URL('./assets/CREDITS.txt', import.meta.url).href, 'Liste complète')}. Jeu amateur, sans lien avec la SNCB ni Infrabel.</p></details>`;
function mountStops(root) {
  const slot = root && root.querySelector('.pt-stops-slot');
  if (!slot) return;
  const pre = presetOf();
  const served = LINE.filter((l) => stops.has(l.name)).map((l) => l.name);
  slot.innerHTML = `<div class="pt-stops"><div class="pt-presets pt-sens">${[['aller', 'Mons → Tournai'], ['retour', 'Tournai → Mons']].map(([k, t]) => `<button type="button" class="pt-pre${SENS === k ? ' on' : ''}" data-sens="${k}">${t}</button>`).join('')}</div><div class="pt-presets">${Object.keys(PRESETS).map((k) => `<button type="button" class="pt-pre${pre === k ? ' on' : ''}" data-p="${k}">${PRESET_LABEL[k]}</button>`).join('')}<span class="pt-pre-perso${pre ? '' : ' on'}">Personnalisé</span></div>
    <div class="pt-grid">${LINE.map((l) => `<label class="${stops.has(l.name) ? 'on' : ''}"><input type="checkbox" data-s="${l.name}"${stops.has(l.name) ? ' checked' : ''}>${l.name}</label>`).join('')}</div>
    <div class="pt-route">Départ : <b>${served[0]}</b> · Terminus : <b>${served[served.length - 1]}</b> · ${served.length} arrêts</div><div class="pt-presets"><span class="pt-nom">Heure</span>${Object.entries(HEURES).map(([k, [t]]) => `<button type="button" class="pt-pre${heure === k ? ' on' : ''}" data-heure="${k}">${t}</button>`).join('')}<button type="button" class="pt-pre${cycle ? ' on' : ''}" data-cycle title="Une journée entière pendant le trajet">Cycle rapide</button></div><div class="pt-presets"><span class="pt-nom">Temps</span>${Object.entries(METEOS).map(([k, o]) => `<button type="button" class="pt-pre${meteo === k ? ' on' : ''}" data-meteo="${k}">${o.nom}</button>`).join('')}</div>${isTouch ? '' : `<div class="pt-presets"><span class="pt-nom">Image</span>${Object.entries(QUALITES).map(([k, t]) => `<button type="button" class="pt-pre${QUALITE === k ? ' on' : ''}" data-qualite="${k}">${t}</button>`).join('')}</div>`}<div class="pt-presets pt-vitesse">${[['', 'Vitesse limitée'], ['1', 'Sans limite de vitesse']].map(([k, t]) => `<button type="button" class="pt-pre${libre === !!k ? ' on' : ''}" data-libre="${k}">${t}</button>`).join('')}</div>
    ${libre ? `<div class="pt-route">Jusqu'à environ 400 km/h, moteur et freins au maximum d'office, sans amende de vitesse. Signaux toujours verts, pas de veille (VA). Seuls les arrêts comptent.${store.get(CHRONO_KEY, {})[chronoId()] ? ` Record : <b>${fmtChrono(store.get(CHRONO_KEY, {})[chronoId()])}</b>` : ''}</div>` : ''}</div>${CREDITS}`;
  slot.addEventListener('pointerdown', (e) => e.stopPropagation());
  slot.querySelectorAll('[data-sens]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    if (b.dataset.sens === SENS) return;
    SFX.click();
    if (!params.test) store.set('sens', b.dataset.sens);
    // autre voie, autres données : on recharge le jeu dans l'autre sens
    const q = new URLSearchParams(location.search);
    q.set('sens', b.dataset.sens);
    if (params.test) q.set('screen', 'title');
    location.search = q.toString();
  }));
  slot.querySelectorAll('[data-qualite]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    if (b.dataset.qualite === QUALITE) return;
    SFX.click();
    if (!params.test) store.set('qualite', b.dataset.qualite);
    // autres données à charger : on recharge le jeu
    const q = new URLSearchParams(location.search);
    q.set('qualite', b.dataset.qualite);
    if (params.test) q.set('screen', 'title');
    location.search = q.toString();
  }));
  const regler = (sel, f) => slot.querySelectorAll(sel).forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); f(b); SFX.click(); mountStops(root); }));
  regler('[data-heure]', (b) => { heure = b.dataset.heure; if (!params.test) store.set('heure', heure); reglerDepart(); game.clock = depart; game.route = buildRoute(); });
  regler('[data-meteo]', (b) => { meteo = b.dataset.meteo; if (!params.test) store.set('meteo', meteo); const T = METEOS[meteo === 'hasard' ? 'sec' : meteo]; Object.assign(game, { rainK: T.pluie, brume: T.brume, orage: T.orage, mouille: T.pluie ? 1 : 0, adh: T.adh }); });
  regler('[data-cycle]', () => { cycle = !cycle; if (!params.test) store.set('cycle', cycle); });
  monterSons(slot);
  slot.querySelectorAll('[data-libre]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    libre = b.dataset.libre === '1';
    if (!params.test) store.set('libre', libre);
    saveStops(); SFX.click(); mountStops(root);
  }));
  slot.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    stops = new Set(PRESETS[b.dataset.p]);
    saveStops(); SFX.click(); mountStops(root);
  }));
  slot.querySelectorAll('[data-s]').forEach((c) => c.addEventListener('change', (e) => {
    e.stopPropagation();
    const name = c.dataset.s;
    if (c.checked) stops.add(name);
    else if (stops.size > 2) stops.delete(name);
    saveStops(); SFX.click(); mountStops(root);
  }));
}
// Réglage du volume par catégorie (écran titre, dépôt, pause)
function monterSons(el) {
  const d = document.createElement('div');
  d.className = 'pt-sons';
  d.innerHTML = Object.entries(audio.CATEGORIES).map(([k, t]) => `<label>${t}<input type="range" min="0" max="100" step="5" value="${Math.round(audio.volume(k) * 100)}" data-vol="${k}"></label>`).join('');
  d.addEventListener('pointerdown', (e) => e.stopPropagation());
  d.querySelectorAll('[data-vol]').forEach((i) => i.addEventListener('input', () => audio.reglerVolume(i.dataset.vol, i.value / 100)));
  el.appendChild(d);
}
function saveStops() {
  if (!params.test) store.set(STOPS_KEY, [...stops]);
  game.route = buildRoute();
}

function openDepot() {
  game.mode = 'depot';
  ui.hide();
  msgEl.classList.remove('on');
  renderDepot('');
  depotEl.classList.add('on');
}
function renderDepot(msg) {
  const rows = UPGRADES.map((u) => {
    const lvl = game[u.id];
    const maxed = lvl >= u.max;
    const c = u.cost(lvl);
    return `<button data-id="${u.id}" class="pt-up${maxed || game.money < c ? ' off' : ''}">
      <b>${u.title}</b><span>${u.text}</span><span class="pt-lvl">Niveau ${lvl - u.base} / ${u.max - u.base}</span>
      <em>${maxed ? 'Maximum' : `${c} €`}</em></button>`;
  }).join('');
  depotEl.innerHTML = `<div class="pt-depot-box"><h2>Dépôt</h2>
    <p class="pt-cash">Caisse : <b>${Math.round(game.money)} €</b> · Rame : ${game.cars} voitures, ${capacity()} places</p>
    <div class="pt-upgrades">${rows}</div><p class="pt-depot-msg">${msg}</p>
    <div class="pt-stops-slot"></div>
    <button class="btn pt-go">Prendre le service suivant</button></div>`;
  mountStops(depotEl);
  depotEl.querySelectorAll('[data-id]').forEach((b) => b.addEventListener('click', () => buy(b.dataset.id)));
  depotEl.querySelector('.pt-go').addEventListener('click', () => {
    depotEl.classList.remove('on');
    start();
  });
}
function buy(id) {
  const u = UPGRADES.find((x) => x.id === id);
  const lvl = game[id];
  if (lvl >= u.max) return renderDepot('Déjà au maximum.');
  const c = u.cost(lvl);
  if (game.money < c) return renderDepot(`Il manque ${Math.ceil(c - game.money)} €.`);
  game.money -= c;
  game[id]++;
  persist();
  SFX.chime();
  renderDepot(`${u.title} : amélioration installée.`);
}

// ---------- Dessin (ne modifie pas l'état du jeu) ----------
const cabState = {};
const etatCiel = {};
function render(alpha, delta) {
  const u = game.u;
  track.frame(u, F);
  cab.group.position.set(F.x, 0, F.z);
  // léger roulis dans les courbes (accélération latérale non compensée)
  const lat = (game.v * game.v) / track.radius(u) / 9.81;
  cab.group.rotation.set(0, F.yaw, clamp(lat, -0.08, 0.08) * -0.3);
  world.update(u, game.route, game.clock, Math.min(delta || 1 / 60, 0.1), game.v);

  // Tête : balancement, vibrations, poussée à l'accélération et au freinage
  const kmh = game.v * 3.6;
  const sv = clamp(kmh / 120, 0, 1);
  const gv = clamp((kmh - 130) / 200, 0, 1); // grande vitesse : vibrations, champ plus large
  const secousse = 0.0015 * (sv + gv * 2.2);
  const fov = fovBase + gv * 8;
  if (Math.abs(camera.fov - fov) > 0.02) { camera.fov = fov; camera.updateProjectionMatrix(); }
  const o = juice.offset;
  camera.position.set(
    Math.sin(u * 0.37) * TUNING.bob * sv + Math.sin(u * 5.1) * secousse + o.x * 0.004,
    Math.sin(u * 0.83) * TUNING.bob * 0.6 * sv + Math.sin(u * 7.3) * secousse * 0.8 + o.y * 0.004,
    clamp(-game.acc * 0.03, -0.04, 0.04),
  );
  camera.rotation.set(game.look.pitch, game.look.yaw, Math.sin(u * 0.21) * 0.002 * sv);

  foule.render(u);

  // Instruments
  const st = game.route.stations[game.stationIdx];
  const lim = limitAt(u);
  const nl = nextLimitChange(u);
  const atStart = game.stationIdx === 0;
  const dist = st ? Math.max(0, (st.u - u) * track.stretch(u)) : 0;
  const delay = st ? game.clock - (atStart ? st.dep : st.arr) : 0;
  const bk = TUNING.brakeEmergency * (1 + niveau('brakes') * TUNING.brakePerLevel);
  const s = cabState;
  s.kmh = kmh * (1 - 0.35 * game.enraye * (0.6 + 0.4 * Math.sin(game.clock * 9))) + game.patine * (9 + 4 * Math.sin(game.clock * 7)); // le compteur lit la vitesse des roues
  s.glisse = Math.max(game.patine, game.enraye) > 0.4;
  s.plafonnier = game.plafonnier;
  s.flash = game.flash;
  s.horloge = game.clock;
  s.ambiance = world.ambiance;
  s.libre = libre;
  s.limit = libre ? 0 : lim;
  s.cg = game.emergency ? 0.3 : 5 - (game.notch < 0 ? (-game.notch / 6) * 1.5 : 0);
  s.cf = (game.brakeP / bk) * 3.8;
  s.amps = game.traction * (game.v > 0.2 ? 1000 : 600);
  s.notch = game.notch;
  s.vaWarn = game.vaWarn && Math.floor(game.clock * 3) % 2 === 0;
  s.doors = game.doors;
  s.emergency = game.emergency;
  s.horn = game.horn > 0;
  s.wipers = game.wipers;
  s.rain = game.rainK;
  s.clock = fmt(game.clock);
  s.notchLabel = game.notch === -7 ? 'URGENCE' : game.notch < 0 ? `F${-game.notch}` : game.notch === 0 ? 'Neutre' : `T${game.notch}`;
  s.nextName = st ? st.name : '—';
  s.nextTime = libre ? `Chrono ${fmtChrono(game.chrono)}` : !st ? '' : `Prévu ${atStart ? 'dép.' : 'arr.'} ${fmtHM(atStart ? st.dep : st.arr)}`;
  s.delay = st && !atStart && !libre ? fmtDelay(delay) : '';
  s.delayColor = delay > 60 ? '#ff8a80' : delay > 30 ? '#ffcf2b' : '#9be7a8';
  s.dist = atStart ? '' : dist > 1000 ? `${(dist / 1000).toFixed(1)} km` : `${Math.round(dist)} m`;
  s.nextLimit = !libre && nl ? `${nl.kmh} dans ${Math.round((nl.u - u) * track.stretch(u))} m` : '';
  s.msg = game.doors ? `Portes ouvertes · ${Math.ceil(game.dwellT)} s` : game.emergency ? 'FREINAGE D\'URGENCE' : libre && game.but.freine ? `FREINE : gare à ${fmtDist(game.but.d)}` : '';
  s.alerte = libre && game.but.freine;
  const e = etatCiel;
  e.heure = (cycle ? game.clock + (game.clock - depart) * 23 : game.clock) % 86400;
  e.jour = saison.jour; e.ete = saison.ete;
  e.pluie = game.rainK; e.brume = game.brume; e.orage = game.orage; e.mouille = game.mouille;
  e.flash = game.flash; e.trait = game.trait; e.phares = game.pleins ? 2 : 1;
  world.eclairer(e, Math.min(delta || 1 / 60, 0.1), u);
  cab.update(Math.min(delta || 1 / 60, 0.1), s);

  camera.getWorldPosition(camPos);
  track.frame(u, F);
  rain.update(Math.min(delta || 1 / 60, 0.1), camPos, F.fx, F.fz, game.v, game.rainK, world.ambiance, game.pleins ? 2 : 1);
  world.herbe?.update(camera, Math.min(delta || 1 / 60, 0.1), game.v, e);
  if (image) image.rendre(camera); else three.render();
  ui.syncFlash();
  ui.setHud(
    game.mode === 'play'
      ? `<span class="pt-h">${fmt(game.clock)}</span>` +
        `<span class="pt-h${kmh > lim + TUNING.overspeedTol ? ' over' : ''}">${libre ? Math.round(kmh) : `${Math.round(kmh)} / ${lim}`} km/h</span>` +
        `<span class="pt-h">${Math.round(game.money)} €</span>` + (libre && game.but.freine ? `<span class="pt-h over">Freine : gare à ${fmtDist(game.but.d)}</span>` : '')
      : '',
  );
}

// ---------- Lancement ----------
await Promise.race([texturesReady, new Promise((r) => setTimeout(r, 10000))]);
const loop = startGame({
  update,
  render,
  debugInfo: () => image?.info || three.info(),
  state: () => {
    const st = game.route.stations[game.stationIdx];
    const sig = nextSignal(game.u);
    return {
      mode: game.mode,
      phase: game.phase,
      u: +game.u.toFixed(2),
      kmh: +(game.v * 3.6).toFixed(1),
      notch: game.notch,
      brake: +game.brakeP.toFixed(2),
      limit: libre ? null : limitAt(game.u),
      libre,
      chrono: Math.round(game.chrono),
      vMax: Math.round(game.vMax),
      fines: game.fines,
      missed: game.missed,
      signal: sig ? { dist: Math.round(sig.u - game.u), aspect: sig.aspect, kind: sig.kind } : null,
      station: st ? { name: st.name, dist: +(st.u - game.u).toFixed(2), arr: fmt(st.arr), dep: fmt(st.dep) } : null,
      stationIdx: game.stationIdx,
      clock: fmt(game.clock),
      doors: game.doors,
      onboard: game.onboard,
      money: Math.round(game.money),
      lastErr: game.lastErr === null ? null : +game.lastErr.toFixed(2),
      lastDelay: game.lastDelay === null ? null : Math.round(game.lastDelay),
      spad: game.spad,
      emergency: game.emergency,
      foule: foule.etat(),
      va: +game.va.toFixed(1),
      meteo: game.meteo,
      adh: +game.adh.toFixed(2),
      patine: +game.patine.toFixed(2),
      enraye: +game.enraye.toFixed(2),
      soleil: +world.ambiance.hauteur.toFixed(1),
      cars: game.cars,
      look: { yaw: +game.look.yaw.toFixed(2), pitch: +game.look.pitch.toFixed(2) },
    };
  },
  onPause(paused) {
    if (game.mode !== 'play') return;
    loop.pause(paused);
    if (paused) {
      ui.show({ title: 'Pause', text: controlsText(), button: 'Reprendre', onClick: () => { loop.pause(false); ui.hide(); } });
      monterSons(document.querySelector('.panel p'));
      audio.silence();
    } else ui.hide();
  },
});

function controlsText() {
  return isTouch
    ? 'Traction + / Frein − : manipulateur par crans<br>VA / Portes : acquitter la veille, ouvrir les portes à l\'arrêt<br>Glisser sur l\'écran : regarder autour'
    : '↑ / ↓ : manipulateur (traction T1–T5, freinage F1–F6, urgence)<br>Espace : acquitter la veille (VA), ouvrir les portes à l\'arrêt<br>X : avertisseur · E : essuie-glaces · L : pleins phares · C : lumière de cabine<br>G : sable (roues qui glissent) · R : changer le temps · glisser ou ← → : regarder';
}

// Décor visible derrière l'écran titre
game.route = buildRoute();
ui.show({
  title: meta.title,
  text: `Train régional électrique · ligne ${FROM} – ${TO}, ${LINE.length} gares<span class="pt-stops-slot"></span><br>${controlsText()}<br><br>Respecte la signalisation, les limitations et l'horaire. Arrête-toi au repère (±${TUNING.stopTol} m).` +
    (game.services > 0 ? `<br><br>Services effectués : ${game.services} · Caisse : ${Math.round(game.money)} €` : ''),
  button: 'Prendre le service',
  onClick: start,
});
mountStops(document.querySelector('.panel p'));
if (params.test && params.get('screen') !== 'title') start();
