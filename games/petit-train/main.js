// Conducteur de train : simulation de conduite d'un train régional électrique, vue cabine.
import {
  startGame, createUI, createTouchControls, input, juice, rng, fxRng, params, store, clamp, damp, isTouch,
} from '@kit/index.js';
import { THREE, createThree } from '@kit/three.js';
import '@kit/ui.css';
import './style.css';
import meta from './game.json';
import { createTrack, loadLine } from './track.js';
import { createWorld } from './world.js';
import { createCab } from './cab.js';
import { createTrainAudio } from './sounds.js';
import { loadProps } from './props.js';
import { loadModeles } from './modeles.js';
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
  rainGrip: 0.18, // part de freinage perdue sous la pluie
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
  startClock: 7 * 3600 + 2 * 60, // 07:02:00
  librePower: 3, // mode sans limite : puissance multipliée (environ 350 km/h au maximum)
  libreBrake: 1.5, // et freinage renforcé (patins magnétiques)
  missedFine: 30, // gare dépassée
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
});
input.bindPointer(three.renderer.domElement);
createTouchControls({
  left: ['up', 'down'],
  right: ['action', 'action2', 'wipers'],
  labels: { up: 'Traction +', down: 'Frein −', action: 'VA / Portes', action2: 'Avertisseur', wipers: 'Essuie-glace' },
});

// textures (ciel, briques, arbres…) : on attend leur chargement avant de démarrer (max 10 s)
const [lineData, modeles] = await Promise.all([loadLine(SENS), loadModeles({ low: isTouch })]);
const texturesReady = new Promise((r) => { THREE.DefaultLoadingManager.onLoad = r; });
// tracé, relief, sol et bâtiments réels (outils/ligne-reelle.mjs)
const track = createTrack(lineData);
const world = createWorld({ three, track, line: lineData, opts: { croise: params.test && params.get('croise') !== null, low: isTouch, modeles } });
if (params.test) { window.__world = world; window.__three = three; window.__track = track; window.__ligne = lineData; window.__cam = camera; window.__THREE = THREE; window.__route = () => game.route; }
const cab = createCab({ modele: modeles.cabine });
// Objets 3D de quai (banc, lampadaire, poubelle, horloge, buisson) : chargés en arrière-plan
loadProps().then((models) => world.setProps(models)).catch((e) => console.error('Modèles de quai :', e));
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

// ---------- Voyageurs sur les quais (InstancedMesh) ----------
const PEOPLE = 90;
const bodyGeo = new THREE.CapsuleGeometry(0.21, 0.7, 4, 8).translate(0, 1.1, 0);
const headGeo = new THREE.SphereGeometry(0.115, 10, 8).translate(0, 1.66, 0);
const legGeo = new THREE.BoxGeometry(0.3, 0.8, 0.18).translate(0, 0.4, 0);
const bodies = new THREE.InstancedMesh(bodyGeo, new THREE.MeshStandardMaterial({ roughness: 0.85 }), PEOPLE);
const heads = new THREE.InstancedMesh(headGeo, new THREE.MeshStandardMaterial({ color: '#d9b096', roughness: 0.8 }), PEOPLE);
const legs = new THREE.InstancedMesh(legGeo, new THREE.MeshStandardMaterial({ color: '#2b2f3a', roughness: 0.9 }), PEOPLE);
const COATS = ['#2f3b4d', '#5a2e2e', '#3d4a3a', '#8a7a62', '#1f1f24', '#6d6f73', '#3a5a7a', '#7a3b52', '#b8a27a'];
const coat = new THREE.Color();
for (let i = 0; i < PEOPLE; i++) bodies.setColorAt(i, coat.set(COATS[i % COATS.length]));
for (const m of [bodies, heads, legs]) {
  m.frustumCulled = false;
  m.castShadow = true;
  scene.add(m);
}
const people = Array.from({ length: PEOPLE }, () => ({ on: false, u: 0, lat: 0, side: 1, mode: 'wait', path: 0, walk: 0, h: 1, yaw: 0 }));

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
  rain: 0, // météo voulue (0 sec, 1 pluie)
  rainK: 0, // intensité actuelle (transition douce)
  horn: 0,
  va: 0,
  vaWarn: false,
  vaBeepT: 0,
  clock: TUNING.startClock,
  onboard: 0,
  route: { stations: [], signals: [], limits: [] },
  stationIdx: 0,
  spad: 0,
  overspeedT: 0,
  chrono: 0, // s depuis le premier départ (mode sans limite)
  vMax: 0, // km/h, pointe du service
  missed: 0, // gares dépassées
  but: { d: 1e9, gare: true, freine: false }, // prochain point d'arrêt obligatoire (mode sans limite)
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
    r.allStations.push({ u, name: L.name, zone: L.zone, big: !!L.big, side: real?.side || 1, quai: real?.quai || '1', quaiId: real?.quaiId ?? -1, arr: 0, dep: 0, waiting: [], waitingCount: 0, departed: false, idx: 0, boardT: 0, beeped: false });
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
  let t = TUNING.startClock + 40;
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
    r.signals.push({ u: st.u + 30, kind: 'exit', station: st, aspect: 'red', red: true });
    if (i === n - 1) break;
    const next = r.stations[i + 1];
    let su = st.u + 30 + rng.range(TUNING.signalGap[0], TUNING.signalGap[1]);
    while (su < next.u - 500) {
      const red = rng.chance(TUNING.redChance + game.services * 0.03);
      r.signals.push({ u: su, kind: 'block', aspect: 'green', red, clearIn: rng.range(18, 40), timer: -1 });
      su += rng.range(TUNING.signalGap[0], TUNING.signalGap[1]);
    }
  }
  // gares traversées : signal de sortie ouvert (vert ou jaune selon la suite)
  for (const st of r.allStations) if (!stops.has(st.name) && st.u > r.stations[0].u && st.u < r.stations[n - 1].u) {
    for (let k = r.signals.length - 1; k >= 0; k--) if (r.signals[k].kind === 'block' && Math.abs(r.signals[k].u - st.u - 30) < 400) r.signals.splice(k, 1);
    r.signals.push({ u: st.u + 30, kind: 'block', aspect: 'green', red: false, clearIn: 0, timer: -1 });
  }
  r.signals.sort((a, b) => a.u - b.u);
  if (libre) {
    r.limits.length = 0; // plus de panneaux de vitesse
    r.stations[0].dep = TUNING.startClock + 8;
  }
  return r;
}

// Distance d'arrêt au freinage de service (m), avec le temps de serrage
function stopDist(v) {
  return v * TUNING.brakeApply + (v * v) / (2 * brakeForce() * 0.8);
}
// Décélération au cran F6 (m/s²) : améliorations, pluie, mode sans limite
function brakeForce() {
  return TUNING.brakeMax * brakeGain();
}
function brakeGain() {
  return (1 + game.brakes * TUNING.brakePerLevel) * (1 - TUNING.rainGrip * game.rainK) * (libre ? TUNING.libreBrake : 1);
}
// Mode sans limite : la cabine annonce le prochain arrêt (gare ou signal rouge), car à 300 km/h on le voit trop tard
function updateBut() {
  const b = game.but;
  const st = game.route.stations[game.stationIdx];
  const S = track.stretch(game.u);
  b.gare = true;
  b.d = st ? (st.u - game.u) * S : 1e9;
  for (const s of game.route.signals) {
    if (s.u <= game.u) continue;
    const d = (s.u - game.u) * S;
    if (d >= b.d) break;
    if (s.aspect === 'red') { b.d = d; b.gare = false; break; }
  }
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
    if (s.kind === 'exit') s.red = !s.station.departed;
    else if (s.red) {
      // canton occupé : se libère un certain temps après que le train approche
      if (s.timer < 0 && s.u - game.u < (libre ? Math.max(1300, stopDist(game.v) * 0.75) : 1300)) s.timer = s.clearIn;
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

function freePerson() {
  for (const p of people) if (!p.on) return p;
  return null;
}

// Latéral maximal d'un voyageur : le bord arrière du vrai quai, moins 50 cm
function bordQuai(st, u) {
  const q = lineData.quais[st.quaiId];
  const b = q && world.gares.bords(q, u);
  if (!b) return 2.9;
  return Math.max(2.1, (st.side > 0 ? b[1] : -b[0]) - 0.5);
}

function placeWaiting(st) {
  const n = rng.int(6, 22 + game.services * 2);
  st.waitingCount = n;
  st.waiting.length = 0;
  for (let i = 0; i < Math.min(n, 14); i++) {
    const p = freePerson();
    if (!p) break;
    p.on = true;
    p.mode = 'wait';
    p.u = st.u - 4 - rng.range(0, 70);
    p.lat = Math.min(2.9 + rng.range(0, 2.8), bordQuai(st, p.u));
    p.side = st.side || 1;
    p.h = rng.range(0.92, 1.08);
    p.yaw = rng.range(-0.6, 0.6);
    p.walk = 0;
    p.path = 0;
    st.waiting.push(p);
  }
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
  for (const p of people) p.on = false;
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
  game.clock = TUNING.startClock;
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
  // météo : pluie une fois sur quatre (adhérence réduite au freinage)
  game.rain = params.get('pluie') !== null ? 1 : rng.chance(0.25) ? 1 : 0;
  game.rainK = game.rain;
  for (const st of game.route.stations) if (st.idx > 0) placeWaiting(st);
}

function start() {
  game.mode = 'play';
  newService();
  ui.hide();
  message(`Départ de ${game.route.stations[0].name} à ${fmt(game.route.stations[0].dep)}. Attends le signal de sortie.` + (game.rain ? ' Pluie : rails glissants, freine plus tôt.' : ''), '', 6);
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
  const k = (1 + game.engine * TUNING.enginePerLevel) * (libre ? m / TUNING.massBase : 1);
  // Traction (coupée portes ouvertes, en urgence ou en freinage)
  let tr = 0;
  if (game.notch > 0 && !game.doors && !game.emergency) tr = game.notch / 5;
  game.traction = damp(game.traction, tr, 2.5, dt);
  const force = Math.min(TUNING.tractionMax * k, (TUNING.powerMax * k * (libre ? TUNING.librePower : 1)) / Math.max(game.v, 1)) * game.traction; // kN
  // Freinage : la décélération suit la consigne avec un retard (premier ordre)
  // pluie : adhérence réduite, le freinage est moins fort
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
  const push = force / m; // kN / t = m/s²
  // pente réelle de la ligne : la gravité aide en descente, freine en montée
  game.grade = track.grade(game.u);
  const grav = 9.81 * game.grade * TUNING.gravity;
  if (game.v > 0.001) game.v = Math.max(0, game.v + (push - res - grav - game.brakeP) * dt);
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

  if (input.pressed('meteo')) {
    game.rain = game.rain ? 0 : 1;
    message(game.rain ? 'La pluie arrive : rails glissants, freine plus tôt.' : "La pluie s'arrête.", '', 3);
  }
  game.rainK = damp(game.rainK, game.rain, 0.25, dt);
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

  // Veille automatique (VA)
  if (game.v > 1) game.va += dt;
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
    curve: clamp((game.v * game.v) / Math.abs(track.radius(game.u)) / 0.6, 0, 1) * clamp(game.v / 8, 0, 1),
    traction: game.traction,
    bell: bellLevel(),
    pass: passLevel(),
    brakeFlow: clamp(Math.abs(game.brakeP - brakeTarget) * 1.5 + (game.v > 0.5 && game.brakeP > 0.2 ? 0.1 : 0), 0, 1),
  });
}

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
  const A = 0.55 * (1 - TUNING.rainGrip * game.rainK);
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
      SFX.chime();
      message('Signal de sortie au vert : départ autorisé', 'good', 3);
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
    st.boardT -= dt;
    if (st.boardT <= 0) {
      st.boardT = 0.6;
      const w = st.waiting.find((q) => q.mode === 'wait');
      if (w) { w.mode = 'board'; w.path = 0; }
    }
    if (game.dwellT <= 3 && !st.beeped) {
      st.beeped = true;
      SFX.doorBeep();
    }
    if (game.dwellT <= 0) {
      game.doors = false;
      st.departed = true;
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
  st.boardT = 1;
  game.va = 0;
  SFX.gong();
  const last = game.stationIdx === game.route.stations.length - 1;
  const down = last ? game.onboard : Math.round(game.onboard * rng.range(0.3, 0.6));
  game.onboard -= down;
  const up = last ? 0 : Math.min(st.waitingCount, capacity() - game.onboard);
  game.onboard += up;
  game.stats.passengers += down;
  for (let i = 0; i < Math.min(down, 12); i++) {
    const p = freePerson();
    if (!p) break;
    p.on = true;
    p.mode = 'leave';
    p.path = 0;
    p.u = st.u - 8 - i * 4.5;
    p.lat = 1.95;
    p.fond = Math.min(7, bordQuai(st, p.u));
    p.side = st.side || 1;
    p.h = rng.range(0.92, 1.08);
    p.walk = i * 0.7;
  }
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
  const step = 1.35 * dt;
  for (const p of people) {
    if (!p.on || p.mode === 'wait') continue;
    p.walk += dt * 7;
    if (p.mode === 'board') {
      if (p.path === 0) {
        p.lat -= step;
        if (p.lat <= 2.0) p.path = 1;
      } else {
        p.u -= step;
        if (p.u < game.u - 12 || p.lat < 2.1) p.on = false;
      }
    } else if (p.mode === 'leave') {
      if (p.path === 0) {
        p.lat += step;
        if (p.lat >= Math.min(3.6, p.fond)) p.path = 1;
      } else {
        p.u += step;
        p.lat = Math.min(p.lat + step * 0.25, p.fond);
        p.reste = (p.reste ?? 14) - step;
        if (p.reste < 0) { p.on = false; p.reste = undefined; }
      }
    }
  }
}

// ---------- Fin de service, dépôt ----------
function endService(fired) { // fired : raison d'un service interrompu, vide si tout va bien
  game.mode = 'over';
  game.phase = 'ready';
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
function mountStops(root) {
  const slot = root && root.querySelector('.pt-stops-slot');
  if (!slot) return;
  const pre = presetOf();
  const served = LINE.filter((l) => stops.has(l.name)).map((l) => l.name);
  slot.innerHTML = `<div class="pt-stops"><div class="pt-presets pt-sens">${[['aller', 'Mons → Tournai'], ['retour', 'Tournai → Mons']].map(([k, t]) => `<button type="button" class="pt-pre${SENS === k ? ' on' : ''}" data-sens="${k}">${t}</button>`).join('')}</div><div class="pt-presets">${Object.keys(PRESETS).map((k) => `<button type="button" class="pt-pre${pre === k ? ' on' : ''}" data-p="${k}">${PRESET_LABEL[k]}</button>`).join('')}<span class="pt-pre-perso${pre ? '' : ' on'}">Personnalisé</span></div>
    <div class="pt-grid">${LINE.map((l) => `<label class="${stops.has(l.name) ? 'on' : ''}"><input type="checkbox" data-s="${l.name}"${stops.has(l.name) ? ' checked' : ''}>${l.name}</label>`).join('')}</div>
    <div class="pt-route">Départ : <b>${served[0]}</b> · Terminus : <b>${served[served.length - 1]}</b> · ${served.length} arrêts</div>
    <div class="pt-presets pt-vitesse">${[['', 'Vitesse limitée'], ['1', 'Sans limite de vitesse']].map(([k, t]) => `<button type="button" class="pt-pre${libre === !!k ? ' on' : ''}" data-libre="${k}">${t}</button>`).join('')}</div>
    ${libre ? `<div class="pt-route">Jusqu'à environ 350 km/h, sans amende de vitesse. Les signaux rouges et les arrêts comptent toujours.${store.get(CHRONO_KEY, {})[chronoId()] ? ` Record : <b>${fmtChrono(store.get(CHRONO_KEY, {})[chronoId()])}</b>` : ''}</div>` : ''}</div>`;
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

  // Voyageurs
  for (let i = 0; i < PEOPLE; i++) {
    const p = people[i];
    if (!p.on) {
      bodies.setMatrixAt(i, ZERO);
      heads.setMatrixAt(i, ZERO);
      legs.setMatrixAt(i, ZERO);
      continue;
    }
    world.pointAt(p.u, p.lat * p.side, 1.45, tmpV);
    track.frame(p.u, F);
    const moving = p.mode !== 'wait';
    let heading = Math.PI / 2 + p.yaw; // attente : face à la voie
    if (p.mode === 'board') heading = p.path === 0 ? Math.PI / 2 : 0;
    else if (p.mode === 'leave') heading = p.path === 0 ? -Math.PI / 2 : Math.PI;
    tmpQ.setFromAxisAngle(UPV, F.yaw + (p.side < 0 ? -heading : heading));
    if (moving) tmpV.y += Math.abs(Math.sin(p.walk)) * 0.03;
    tmpM.compose(tmpV, tmpQ, tmpS.set(p.h, p.h, p.h));
    bodies.setMatrixAt(i, tmpM);
    heads.setMatrixAt(i, tmpM);
    legs.setMatrixAt(i, tmpM);
  }
  for (const m of [bodies, heads, legs]) m.instanceMatrix.needsUpdate = true;

  // Instruments
  const st = game.route.stations[game.stationIdx];
  const lim = limitAt(u);
  const nl = nextLimitChange(u);
  const atStart = game.stationIdx === 0;
  const dist = st ? Math.max(0, (st.u - u) * track.stretch(u)) : 0;
  const delay = st ? game.clock - (atStart ? st.dep : st.arr) : 0;
  const bk = TUNING.brakeEmergency * (1 + game.brakes * TUNING.brakePerLevel);
  const s = cabState;
  s.kmh = kmh;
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
  s.nextLimit = libre ? (game.but.gare || game.but.d > 9000 ? '' : `Signal rouge ${fmtDist(game.but.d)}`) : nl ? `${nl.kmh} dans ${Math.round((nl.u - u) * track.stretch(u))} m` : '';
  s.msg = game.doors ? `Portes ouvertes · ${Math.ceil(game.dwellT)} s` : game.emergency ? 'FREINAGE D\'URGENCE' : libre && game.but.freine ? `FREINE : ${game.but.gare ? 'gare' : 'signal rouge'} à ${fmtDist(game.but.d)}` : '';
  s.alerte = libre && game.but.freine;
  cab.update(Math.min(delta || 1 / 60, 0.1), s);

  world.setWeather(game.rainK);
  camera.getWorldPosition(camPos);
  track.frame(u, F);
  rain.update(Math.min(delta || 1 / 60, 0.1), camPos, F.fx, F.fz, game.v, game.rainK);
  three.render();
  ui.syncFlash();
  ui.setHud(
    game.mode === 'play'
      ? `<span class="pt-h">${fmt(game.clock)}</span>` +
        `<span class="pt-h${kmh > lim + TUNING.overspeedTol ? ' over' : ''}">${libre ? Math.round(kmh) : `${Math.round(kmh)} / ${lim}`} km/h</span>` +
        `<span class="pt-h">${Math.round(game.money)} €</span>` + (libre && game.but.freine ? `<span class="pt-h over">Freine : ${game.but.gare ? 'gare' : 'signal rouge'} à ${fmtDist(game.but.d)}</span>` : '')
      : '',
  );
}

// ---------- Lancement ----------
await Promise.race([texturesReady, new Promise((r) => setTimeout(r, 10000))]);
const loop = startGame({
  update,
  render,
  debugInfo: three.info,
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
      va: +game.va.toFixed(1),
      cars: game.cars,
      look: { yaw: +game.look.yaw.toFixed(2), pitch: +game.look.pitch.toFixed(2) },
    };
  },
  onPause(paused) {
    if (game.mode !== 'play') return;
    loop.pause(paused);
    if (paused) ui.show({ title: 'Pause', text: controlsText(), button: 'Reprendre', onClick: () => { loop.pause(false); ui.hide(); } });
    else ui.hide();
  },
});

function controlsText() {
  return isTouch
    ? 'Traction + / Frein − : manipulateur par crans<br>VA / Portes : acquitter la veille, ouvrir les portes à l\'arrêt<br>Glisser sur l\'écran : regarder autour'
    : '↑ / ↓ : manipulateur (traction T1–T5, freinage F1–F6, urgence)<br>Espace : acquitter la veille (VA), ouvrir les portes à l\'arrêt<br>X : avertisseur · E : essuie-glaces · R : pluie · glisser ou ← → : regarder';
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
