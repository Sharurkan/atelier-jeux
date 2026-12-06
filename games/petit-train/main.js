// Petit Train : vue cabine, on conduit, on s'arrête pile aux gares, on gagne des pièces, on améliore le train.
import {
  startGame, createUI, createTouchControls, input, juice, sfx, tone, rng, fxRng, params, pickLook,
  palettes, applyPalette, store, clamp, damp, isTouch,
} from '@kit/index.js';
import { THREE, createThree, createParticles3D } from '@kit/three.js';
import '@kit/ui.css';
import './style.css';
import meta from './game.json';

// ---------- Réglages (unités : mètres, secondes) ----------
const TUNING = {
  accel: 1.6, // m/s² (moteur niveau 0)
  accelPerEngine: 0.45,
  wagonDrag: 0.08, // chaque wagon réduit un peu l'accélération
  maxSpeed: 11, // m/s
  speedPerEngine: 2.5,
  brake: 4,
  friction: 0.3,
  reverseSpeed: 2,
  zoneHalf: 4, // demi-longueur de la zone d'arrêt (la cabine doit s'y arrêter)
  perfectTol: 1, // écart max pour un arrêt PILE (assez large pour des petits)
  missDist: 30, // au-delà de la zone : gare ratée
  firstGap: 70,
  gapStart: 150,
  gapGrow: 12,
  gapMax: 320,
  seatsPerWagon: 4,
  coinPerPassenger: 2,
  perfectBonus: 5,
  stepTime: 0.45, // une personne descend / monte toutes les N s
  garageEvery: 3,
  maxWagons: 4,
  maxEngine: 4,
  wagonCost: [0, 15, 30, 45],
  engineCost: [12, 24, 36, 48],
  hardBrake: 7, // vitesse au-dessus de laquelle l'arrêt secoue
  approach: 100, // le cadran de distance montre les N derniers mètres
  eyeHeight: 3,
  walkSpeed: 2.2,
  // Sensations
  chuffEvery: 2.4, // m entre deux « tchff » de la vapeur
  clackEvery: 12, // m entre deux jonctions de rail (ta-tam)
  brakeShake: 0.2,
  bob: 0.025, // balancement de la cabine (m) à pleine vitesse
  bellDist: 60, // la cloche sonne quand la gare est à N m
  tutoStations: 2, // conseils de conduite pendant les N premières gares
};

// ---------- Variantes visuelles (?look=xxx) ----------
// Look retenu : vapeur rétro (choisi sur la planche le 2026-12-06).
const LOOKS = {
  // Vapeur rétro : loco noire et rouge, ciel doré de fin de journée
  vapeur: {
    palette: { bg: '#2a1a12', fg: '#fff1d6', primary: '#c1272d', secondary: '#e8b04a', accent: '#f6e27a', danger: '#c1272d', muted: '#6b4a32' },
    sky: '#f2b45a', fog: [50, 210], ground: '#a7893f', ballast: '#6e5a48', rail: '#3a3330', wood: '#4a3122', dark: '#1c1716',
    loco: '#1c1716', trim: '#c1272d', leaves: '#5e6b2a', hill: '#8a6a3a', platform: '#c9a77a', wall: '#e3c79a',
    roofBar: '#2a1a12',
  },
};
const LOOK = pickLook(LOOKS);
const PAL = applyPalette(LOOK.palette);

// ---------- Mise en place ----------
const three = createThree({ background: LOOK.sky, fog: LOOK.fog, fov: 60 });
const { scene, camera } = three;
const ui = createUI();
const particles = createParticles3D(scene, { size: 0.32 });
input.bindPointer(three.renderer.domElement);
createTouchControls({ left: ['left'], right: ['action2', 'right'], labels: { left: '◀\nFreiner', right: '▶\nAvancer', action2: 'Tchou !' } });

const tmpV = new THREE.Vector3();
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpS = new THREE.Vector3(1, 1, 1);
const tmpC = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);

const mat = (color, extra) => new THREE.MeshStandardMaterial({ color, flatShading: true, ...extra });
const M = {
  ground: mat(LOOK.ground),
  ballast: mat(LOOK.ballast),
  rail: mat(LOOK.rail, { metalness: 0.3, roughness: 0.6 }),
  wood: mat(LOOK.wood),
  loco: mat(LOOK.loco),
  dark: mat(LOOK.dark),
  trim: mat(LOOK.trim),
  leaves: mat(LOOK.leaves),
  hill: mat(LOOK.hill),
  platform: mat(LOOK.platform),
  roof: mat(PAL.danger),
  wall: mat(LOOK.wall),
  zone: mat(PAL.accent, { transparent: true, opacity: 0.75 }),
  gold: mat(PAL.secondary, { emissive: PAL.secondary, emissiveIntensity: 0.4 }),
  white: mat('#ffffff'),
  skin: mat('#ffd9b8'),
  person: mat('#ffffff'),
};

// ---------- Décor qui se répète (suit le train par pas fixes) ----------
// Sol, ballast, rails
const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), M.ground);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
const ballast = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 600), M.ballast);
ballast.position.y = 0.06;
ballast.receiveShadow = true;
const railGeo = new THREE.BoxGeometry(0.12, 0.16, 600);
const railL = new THREE.Mesh(railGeo, M.rail);
const railR = new THREE.Mesh(railGeo, M.rail);
railL.position.set(-0.72, 0.3, 0);
railR.position.set(0.72, 0.3, 0);
const trackBase = new THREE.Group();
trackBase.add(ground, ballast, railL, railR);
scene.add(trackBase);

// Traverses : InstancedMesh, recalées tous les SLEEPER mètres
const SLEEPER = 1.2;
const SLEEPERS = 280;
const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 0.12, 0.3), M.wood, SLEEPERS);
for (let i = 0; i < SLEEPERS; i++) {
  tmpM.makeTranslation(0, 0.18, 40 - i * SLEEPER);
  sleepers.setMatrixAt(i, tmpM);
}
sleepers.receiveShadow = true;
sleepers.computeBoundingSphere();
scene.add(sleepers);

// Poteaux, arbres, collines : motif de PERIOD mètres répété 3 fois
const PERIOD = 240;
const scenery = new THREE.Group();
scene.add(scenery);
{
  const POLE_GAP = 30;
  const perPeriod = PERIOD / POLE_GAP;
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.12, 5, 6).translate(0, 2.5, 0), M.wood, perPeriod * 3);
  const arms = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 0.12, 0.12), M.wood, perPeriod * 3);
  for (let c = 0; c < 3; c++) {
    for (let i = 0; i < perPeriod; i++) {
      const z = PERIOD - c * PERIOD - i * POLE_GAP;
      tmpM.makeTranslation(-4, 0, z);
      poles.setMatrixAt(c * perPeriod + i, tmpM);
      tmpM.makeTranslation(-4, 4.6, z);
      arms.setMatrixAt(c * perPeriod + i, tmpM);
    }
  }
  const TREES = 46;
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.26, 1.2, 6).translate(0, 0.6, 0);
  const leafGeo = new THREE.ConeGeometry(1.3, 3.2, 7).translate(0, 2.6, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, M.wood, TREES * 3);
  const leaves = new THREE.InstancedMesh(leafGeo, M.leaves, TREES * 3);
  const HILLS = 6;
  const hills = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.hill, HILLS * 3);
  const layout = [];
  for (let i = 0; i < TREES; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (side > 0 ? rng.range(11, 60) : rng.range(7, 60));
    layout.push({ x, z: -rng.range(0, PERIOD), k: rng.range(0.7, 1.5), a: rng.range(0, 6.28) });
  }
  const hillLayout = [];
  for (let i = 0; i < HILLS; i++) hillLayout.push({ x: (i % 2 ? 1 : -1) * rng.range(90, 160), z: -rng.range(0, PERIOD), r: rng.range(25, 50), h: rng.range(10, 22) });
  for (let c = 0; c < 3; c++) {
    const off = PERIOD - c * PERIOD;
    layout.forEach((t, i) => {
      tmpQ.setFromAxisAngle(UP, t.a);
      tmpM.compose(tmpV.set(t.x, 0, t.z + off), tmpQ, tmpS.set(t.k, t.k, t.k));
      trunks.setMatrixAt(c * TREES + i, tmpM);
      leaves.setMatrixAt(c * TREES + i, tmpM);
    });
    hillLayout.forEach((h, i) => {
      tmpQ.identity();
      tmpM.compose(tmpV.set(h.x, -1, h.z + off), tmpQ, tmpS.set(h.r, h.h, h.r));
      hills.setMatrixAt(c * HILLS + i, tmpM);
    });
  }
  tmpS.set(1, 1, 1);
  for (const m of [poles, arms, trunks, leaves, hills]) {
    m.computeBoundingSphere();
    scenery.add(m);
  }
  poles.castShadow = trunks.castShadow = leaves.castShadow = true;
}

// ---------- Gares (3 décors réutilisés) ----------
const PLATFORM_BACK = 24; // le quai s'étend derrière le panneau (là où sont les wagons)
const PLATFORM_FRONT = 12;
function makeLabel() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { canvas, tex };
}
function drawLabel(label, text, bg, fg) {
  const c = label.canvas.getContext('2d');
  c.fillStyle = bg;
  c.fillRect(0, 0, 256, 64);
  c.fillStyle = fg;
  c.font = 'bold 40px system-ui, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 128, 34);
  label.tex.needsUpdate = true;
}
const stopLabel = makeLabel();
drawLabel(stopLabel, 'STOP', PAL.danger, '#ffffff');

const stationGeo = {
  platform: new THREE.BoxGeometry(3.4, 0.9, PLATFORM_BACK + PLATFORM_FRONT),
  edge: new THREE.BoxGeometry(0.25, 0.92, PLATFORM_BACK + PLATFORM_FRONT),
  zone: new THREE.BoxGeometry(1.2, 0.04, TUNING.zoneHalf * 2),
  gold: new THREE.BoxGeometry(1.25, 0.05, TUNING.perfectTol * 2),
  pole: new THREE.CylinderGeometry(0.07, 0.07, 3.2, 6).translate(0, 1.6, 0),
  sign: new THREE.PlaneGeometry(2, 0.85),
  house: new THREE.BoxGeometry(8, 4, 10),
  roof: new THREE.ConeGeometry(7.5, 2.5, 4).rotateY(Math.PI / 4),
  shelterRoof: new THREE.BoxGeometry(2.6, 0.15, 6),
  shelterPost: new THREE.CylinderGeometry(0.07, 0.07, 2.4, 6).translate(0, 1.2, 0),
  garage: new THREE.BoxGeometry(7, 4.5, 9),
  door: new THREE.PlaneGeometry(4.5, 3.6),
  name: new THREE.PlaneGeometry(3.6, 0.9),
};
function makeStationView() {
  const g = new THREE.Group();
  const platform = new THREE.Mesh(stationGeo.platform, M.platform);
  platform.position.set(3.2, 0.45, (PLATFORM_BACK - PLATFORM_FRONT) / 2);
  platform.receiveShadow = true;
  const edge = new THREE.Mesh(stationGeo.edge, M.white);
  edge.position.set(1.6, 0.46, platform.position.z);
  const zone = new THREE.Mesh(stationGeo.zone, M.zone);
  zone.position.y = 0.2;
  const gold = new THREE.Mesh(stationGeo.gold, M.gold);
  gold.position.y = 0.21;
  // Même repère sur le bord du quai (visible de loin, la chaudière cache le milieu de la voie)
  const zoneP = new THREE.Mesh(stationGeo.zone, M.zone);
  zoneP.position.set(1.95, 0.74, 0);
  zone.add(zoneP);
  const goldP = new THREE.Mesh(stationGeo.gold, M.gold);
  goldP.position.set(1.95, 0.74, 0);
  gold.add(goldP);
  const pole = new THREE.Mesh(stationGeo.pole, M.dark);
  pole.position.set(2.4, 0.9, 0);
  const sign = new THREE.Mesh(stationGeo.sign, new THREE.MeshBasicMaterial({ map: stopLabel.tex, side: THREE.DoubleSide }));
  sign.position.set(2.4, 4.4, 0);
  const house = new THREE.Mesh(stationGeo.house, M.wall);
  house.position.set(10, 2.9, 4);
  house.castShadow = true;
  const roof = new THREE.Mesh(stationGeo.roof, M.roof);
  roof.position.set(10, 6.15, 4);
  const label = makeLabel();
  const name = new THREE.Mesh(stationGeo.name, new THREE.MeshBasicMaterial({ map: label.tex }));
  name.position.set(5.98, 3.6, 4);
  name.rotation.y = -Math.PI / 2;
  const shelter = new THREE.Group();
  const sRoof = new THREE.Mesh(stationGeo.shelterRoof, M.roof);
  sRoof.position.set(0, 2.5, 0);
  shelter.add(sRoof);
  for (const z of [-2.6, 2.6]) {
    const p = new THREE.Mesh(stationGeo.shelterPost, M.dark);
    p.position.set(0.9, 0, z);
    shelter.add(p);
  }
  shelter.position.set(3.8, 0.9, -6);
  const garage = new THREE.Group();
  const gBox = new THREE.Mesh(stationGeo.garage, M.wood);
  gBox.position.y = 2.25;
  gBox.castShadow = true;
  const gDoor = new THREE.Mesh(stationGeo.door, M.dark);
  gDoor.position.set(3.51, 1.8, 0);
  gDoor.rotation.y = Math.PI / 2;
  garage.add(gBox, gDoor);
  garage.position.set(-9, 0, -14);
  g.add(platform, edge, zone, gold, pole, sign, house, roof, name, shelter, garage);
  g.visible = false;
  scene.add(g);
  return { group: g, zone, gold, garage, label, station: null };
}
const stationViews = [makeStationView(), makeStationView(), makeStationView()];

// ---------- Passagers (InstancedMesh, pool) ----------
const PEOPLE = 40;
const bodies = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.28, 0.6, 3, 8).translate(0, 0.65, 0), M.person, PEOPLE);
const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, 10, 8).translate(0, 1.45, 0), M.skin, PEOPLE);
bodies.castShadow = true;
bodies.frustumCulled = heads.frustumCulled = false;
scene.add(bodies, heads);
const COLORS = [PAL.primary, PAL.secondary, PAL.accent, PAL.danger, '#ffffff'];
const people = Array.from({ length: PEOPLE }, (_, i) => ({ on: false, x: 0, z: 0, tx: 0, tz: 0, path: 0, mode: 'wait', walk: 0, color: i }));
for (let i = 0; i < PEOPLE; i++) bodies.setColorAt(i, tmpC.set(COLORS[i % COLORS.length]));

function spawnPerson(x, z) {
  const p = people.find((q) => !q.on);
  if (!p) return null;
  p.on = true;
  p.x = x;
  p.z = z;
  p.mode = 'wait';
  p.walk = 0;
  return p;
}

// ---------- Cabine (tableau de bord attaché à la caméra) ----------
const cab = new THREE.Group();
scene.add(cab);
cab.add(camera);
camera.position.set(-0.6, TUNING.eyeHeight, 0);
camera.rotation.set(-0.07, 0, 0);
// Devant la cabine : chaudière et cheminée
{
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 3.8, 14).rotateX(Math.PI / 2), M.loco);
  boiler.position.set(0.1, 1.2, -4.4);
  const front = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.15, 14).rotateX(Math.PI / 2), M.trim);
  front.position.set(0.1, 1.2, -6.3);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.12, 14).rotateX(Math.PI / 2), M.trim);
  band.position.set(0.1, 1.2, -4.6);
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.6, 10), M.dark);
  chimney.position.set(0.1, 1.85, -5.7);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.gold);
  dome.position.set(0.1, 1.65, -3.8);
  const bell = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 0.1), M.trim);
  bell.position.set(0, 1.2, -1.4);
  cab.add(boiler, front, band, chimney, dome, bell);
  boiler.castShadow = chimney.castShadow = true;
}
const dash = new THREE.Group();
camera.add(dash);
const dashPanel = new THREE.Mesh(new THREE.BoxGeometry(1, 0.2, 0.05), M.wood);
const dashRoof = new THREE.Mesh(new THREE.BoxGeometry(1, 0.08, 0.05), mat(LOOK.roofBar));
// Compteur de vitesse
const speedo = new THREE.Group();
speedo.add(new THREE.Mesh(new THREE.CircleGeometry(0.085, 24), M.white));
const needle = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.07, 0.004).translate(0, 0.032, 0.003), M.roof);
speedo.add(needle);
// Distance de la gare : barre + petit train qui glisse vers la bande dorée
const distBar = new THREE.Group();
const BAR_W = 0.36;
const barBg = new THREE.Mesh(new THREE.PlaneGeometry(BAR_W + 0.04, 0.05), M.dark);
const barZone = new THREE.Mesh(new THREE.PlaneGeometry(BAR_W * (TUNING.zoneHalf * 2) / TUNING.approach, 0.05), M.white);
barZone.position.set(BAR_W / 2 - (BAR_W * TUNING.zoneHalf) / TUNING.approach, 0, 0.001);
const barGold = new THREE.Mesh(new THREE.PlaneGeometry(0.01, 0.06), M.gold);
barGold.position.set(BAR_W / 2 - (BAR_W * TUNING.zoneHalf) / TUNING.approach, 0, 0.002);
const barTrain = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.01), M.trim);
barTrain.position.z = 0.004;
distBar.add(barBg, barZone, barGold, barTrain);
// Levier
const lever = new THREE.Group();
const leverStick = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6).translate(0, 0.08, 0), M.dark);
const leverKnob = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), M.roof);
leverKnob.position.y = 0.16;
lever.add(leverStick, leverKnob);
const leverBase = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.04), M.dark);
dash.add(dashPanel, dashRoof, speedo, distBar, lever, leverBase);
dash.position.z = -1.2;

let dashTouch = null; // boutons tactiles affichés lors du dernier placement
function layoutDash() {
  // Hauteur / largeur visibles à 1.2 m de l'œil
  const hh = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.2;
  const hw = hh * camera.aspect;
  dashTouch = document.body.classList.contains('has-touch');
  // Écran étroit avec boutons tactiles : on remonte les cadrans au-dessus des boutons
  const lift = dashTouch && camera.aspect < 1.2 ? (120 / (innerHeight || 1)) * 2 * hh : 0;
  const k = (0.2 + lift) / 0.2;
  dashPanel.scale.set(hw * 2 + 0.2, k, 1);
  dashPanel.position.set(0, -hh + 0.16 + lift - 0.1 * k, 0); // le haut du panneau reste à -hh + 0.16 + lift
  dashRoof.scale.set(hw * 2 + 0.2, 1, 1);
  dashRoof.position.set(0, hh - 0.01, 0);
  const s = Math.min(1, Math.max(lift ? 0.75 : 0.5, hw));
  const base = -hh + lift;
  speedo.scale.setScalar(s);
  speedo.position.set(-hw * (lift ? 0.68 : 0.45), base + 0.13 * s, 0.03);
  distBar.scale.setScalar(s);
  distBar.position.set(hw * 0.1, base + 0.08 * s, 0.03);
  lever.scale.setScalar(s);
  leverBase.scale.setScalar(s);
  // En paysage tactile, le levier se pousse pour ne pas finir sous les boutons
  lever.position.set(dashTouch && !lift ? hw * 0.55 : hw * 0.75, base + 0.16 * s, 0.03);
  leverBase.position.copy(lever.position);
}
addEventListener('resize', layoutDash);
layoutDash();

// ---------- DOM : messages et garage ----------
const toastEl = document.createElement('div');
toastEl.className = 'pt-toast';
const hintEl = document.createElement('div');
hintEl.className = 'pt-hint';
const garageEl = document.createElement('div');
garageEl.className = 'pt-garage';
garageEl.innerHTML = '<h2>Garage</h2><div class="pt-cards"></div><div class="pt-msg"></div>';
document.body.append(toastEl, hintEl, garageEl);
const cardsEl = garageEl.querySelector('.pt-cards');
const garageMsg = garageEl.querySelector('.pt-msg');
const cardEls = [0, 1, 2].map((i) => {
  const b = document.createElement('button');
  b.addEventListener('click', () => { game.garage.sel = i; game.garage.click = i; });
  cardsEl.appendChild(b);
  return b;
});

function toast(text) {
  toastEl.textContent = text;
  toastEl.classList.remove('on');
  void toastEl.offsetWidth;
  toastEl.classList.add('on');
}

// ---------- État ----------
const SAVE_KEY = 'save';
const save = Object.assign({ coins: 0, wagons: 1, engine: 0, served: 0 }, params.test ? {} : store.get(SAVE_KEY, {}));
if (params.get('garage') !== null) save.coins = params.num('garage', save.coins); // tests : ?garage=40 (1re gare = garage, 40 pièces)

const game = {
  mode: 'title', // title | play
  phase: 'drive', // drive | boarding | garage
  coins: save.coins,
  wagons: save.wagons,
  engine: save.engine,
  served: save.served,
  perfects: 0,
  s: 0, // distance parcourue (position de la cabine)
  v: 0,
  onboard: 0,
  gas: false,
  brake: false,
  leverA: 0,
  stations: [],
  next: null,
  board: { off: 0, timer: 0, reversed: false, pile: false },
  garage: { sel: 0, click: -1 },
  hint: { text: '', t: 0 },
  lastStop: '',
  smokeT: 0,
  sparkT: 0,
  chuffD: 0,
  clackD: 0,
  squealT: 0,
  streak: 0, // arrêts PILE d'affilée
  bestStreak: params.test ? 0 : store.get('bestPile', 0),
  t: 0,
};

// ---------- Sons du train (synthétisés) ----------
const snd = {
  chuff: (k) => tone({ noise: true, freq: 1500, to: 280, dur: 0.13, vol: 0.05 + 0.07 * k, vary: 0.15 }),
  clack: () => {
    tone({ noise: true, freq: 3200, to: 1400, dur: 0.04, vol: 0.07 });
    tone({ noise: true, freq: 3200, to: 1400, dur: 0.04, vol: 0.07, delay: 0.1 });
  },
  squeal: () => tone({ type: 'sawtooth', freq: 1900, to: 1750, dur: 0.24, vol: 0.035, vary: 0.04 }),
  bell: () => {
    tone({ type: 'triangle', freq: 1320, dur: 0.35, vol: 0.16 });
    tone({ type: 'triangle', freq: 1320, dur: 0.35, vol: 0.16, delay: 0.4 });
  },
  dingdong: () => {
    tone({ type: 'sine', freq: 784, dur: 0.4, vol: 0.25, vary: 0 });
    tone({ type: 'sine', freq: 622, dur: 0.6, vol: 0.25, vary: 0, delay: 0.35 });
  },
  pile: () => [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'square', freq: f, dur: 0.15, vol: 0.13, vary: 0, delay: i * 0.09 })),
  coin: (n) => {
    const f = 880 * Math.pow(1.07, Math.min(n, 12));
    tone({ type: 'square', freq: f, dur: 0.07, vol: 0.12, vary: 0.01 });
    tone({ type: 'square', freq: f * 1.33, dur: 0.14, vol: 0.12, vary: 0.01, delay: 0.07 });
  },
  whistle: () => {
    tone({ type: 'sine', freq: 1480, to: 1440, dur: 0.5, vol: 0.12, vary: 0 });
    tone({ type: 'sine', freq: 1180, to: 1150, dur: 0.5, vol: 0.08, vary: 0 });
  },
};

// ---------- Pièces qui volent vers le compteur (DOM, pool) ----------
const coinEls = Array.from({ length: 10 }, () => {
  const c = document.createElement('div');
  c.className = 'pt-coin';
  document.body.appendChild(c);
  return c;
});
let coinCursor = 0;
function flyCoin(delay = 0) {
  const c = coinEls[coinCursor];
  coinCursor = (coinCursor + 1) % coinEls.length;
  const target = ui.hud.firstElementChild;
  const r = target ? target.getBoundingClientRect() : { left: 20, top: 20, width: 40, height: 20 };
  const x0 = innerWidth * 0.72;
  const y0 = innerHeight * 0.55;
  const x1 = r.left + 10;
  const y1 = r.top + r.height / 2;
  const a = c.animate([
    { transform: `translate(${x0}px, ${y0}px) scale(0.4)`, opacity: 0 },
    { transform: `translate(${x0}px, ${y0 - 60}px) scale(1.2)`, opacity: 1, offset: 0.25 },
    { transform: `translate(${x1}px, ${y1}px) scale(0.6)`, opacity: 1 },
  ], { duration: 650, delay, easing: 'ease-in', fill: 'both' });
  a.onfinish = () => {
    c.style.opacity = 0;
    a.cancel();
    const t = ui.hud.firstElementChild;
    if (t) t.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease-out' });
  };
}

const capacity = () => game.wagons * TUNING.seatsPerWagon;
const maxSpeed = () => TUNING.maxSpeed + game.engine * TUNING.speedPerEngine;
const accel = () => (TUNING.accel + game.engine * TUNING.accelPerEngine) / (1 + TUNING.wagonDrag * game.wagons);

let stationNum = 0;
function addStation() {
  const last = game.stations[game.stations.length - 1];
  const gap = last ? Math.min(TUNING.gapStart + stationNum * TUNING.gapGrow, TUNING.gapMax) : TUNING.firstGap;
  const num = ++stationNum;
  game.stations.push({
    num,
    at: (last ? last.at : game.s) + gap, // point d'arrêt de la cabine
    waiting: [], // personnes sur le quai
    garage: num % TUNING.garageEvery === 0 || (num === 1 && params.get('garage') !== null),
    done: false,
    missed: false,
    view: null,
  });
}

function placeWaiting(st) {
  const n = rng.int(2, Math.min(3 + Math.floor(st.num / 2), 9));
  for (let i = 0; i < n; i++) {
    // Devant la cabine (visibles depuis la cabine à l'arrêt)
    const p = spawnPerson(2.6 + (i % 2) * 1.1, -(st.at + 6 + Math.floor(i / 2) * 1.5));
    if (p) st.waiting.push(p);
  }
}

function syncStationViews() {
  for (const v of stationViews) {
    if (v.station && !game.stations.includes(v.station)) {
      for (const p of v.station.waiting) p.on = false;
      v.station.view = null;
      v.station = null;
      v.group.visible = false;
    }
  }
  for (const st of game.stations) {
    if (st.view) continue;
    const v = stationViews.find((q) => !q.station);
    if (!v) break;
    v.station = st;
    st.view = v;
    v.group.visible = true;
    v.group.position.set(0, 0, -st.at);
    v.garage.visible = st.garage;
    drawLabel(v.label, st.garage ? `Gare ${st.num} · Garage` : `Gare ${st.num}`, '#ffffff', '#222222');
    placeWaiting(st);
  }
}

function nextTarget() {
  while (game.stations.length > 1 && game.stations[0].done && game.stations[1].done) game.stations.shift();
  let ahead = 0;
  for (const s of game.stations) if (!s.done) ahead++;
  for (; ahead < 2; ahead++) addStation();
  game.next = game.stations.find((s) => !s.done);
  syncStationViews();
  for (const v of stationViews) {
    const target = v.station === game.next;
    v.zone.visible = v.gold.visible = target;
  }
}

function persist() {
  if (params.test) return;
  store.set(SAVE_KEY, { coins: game.coins, wagons: game.wagons, engine: game.engine, served: game.served });
}

function setHint(text, t = 2) {
  game.hint.text = text;
  game.hint.t = t;
}

function start() {
  game.mode = 'play';
  game.phase = 'drive';
  game.s = 0;
  game.v = 0;
  game.onboard = Math.min(2, capacity());
  game.perfects = 0;
  game.lastStop = '';
  for (const p of people) p.on = false;
  for (const v of stationViews) { v.station = null; v.group.visible = false; }
  game.stations.length = 0;
  stationNum = game.served;
  nextTarget();
  ui.hide();
  sfx.select();
  setHint('Arrête la cabine au panneau STOP !', 3);
}

const smokePos = new THREE.Vector3();
function puff(count, big) {
  smokePos.set(0.1, 2.25, -game.s - 5.7);
  // La vapeur disparaît avant que la cabine ne la rattrape (sinon gros ronds devant les yeux)
  const k = Math.min(1.6, 4.5 / Math.max(0.1, game.v));
  particles.burst({ position: smokePos, count, speed: big ? [0.6, 2] : [0.2, 0.8], lift: big ? 2.5 : 1.6, lifeTime: [0.6 * k, k], colors: ['#ffffff', '#e6e6e6', '#cfcfcf'], gravity: 0.6 });
}

function honk() {
  tone({ type: 'square', freq: 520, to: 500, dur: 0.16, vol: 0.18 });
  tone({ type: 'square', freq: 440, to: 420, dur: 0.24, vol: 0.18, delay: 0.2 });
  puff(14, true);
}

// ---------- Arrivée en gare ----------
function dock(st) {
  const err = Math.abs(game.s - st.at);
  const b = game.board;
  b.reversed = st.missed;
  b.pile = err <= TUNING.perfectTol;
  b.off = game.onboard;
  b.timer = 0.6;
  b.count = 0;
  game.phase = 'boarding';
  game.lastStop = b.pile ? 'pile' : b.reversed ? 'recul' : 'ok';
  if (b.pile) {
    const bonus = b.reversed ? Math.ceil(TUNING.perfectBonus / 2) : TUNING.perfectBonus;
    game.coins += bonus;
    game.perfects++;
    game.streak++;
    if (game.streak > game.bestStreak) {
      game.bestStreak = game.streak;
      if (!params.test) store.set('bestPile', game.bestStreak);
    }
    toast(game.streak >= 2 ? `PILE ! +${bonus} · ${game.streak} d'affilée` : `PILE ! +${bonus}`);
    tmpV.set(1.5, 2.2, -st.at - 4);
    particles.burst({ position: tmpV, count: 40, colors: [PAL.secondary, PAL.accent, '#ffffff'], speed: [2, 6] });
    juice.flash(PAL.secondary, 0.25, 0.35);
    flyCoin(0);
    snd.pile();
  } else {
    game.streak = 0;
    toast(b.reversed ? 'En gare (en reculant)' : 'En gare !');
    snd.dingdong();
  }
  if (game.served < TUNING.tutoStations) setHint('Les passagers descendent : 2 pièces chacun !', 2.4);
}

function depart() {
  game.phase = 'drive';
  setHint('En voiture ! On repart', 1.6);
  snd.whistle();
  puff(16, true);
}

function updateBoarding(dt) {
  const st = game.next;
  const b = game.board;
  b.timer -= dt;
  if (b.timer > 0) return;
  b.timer = TUNING.stepTime;
  if (b.off > 0) {
    b.off--;
    game.onboard--;
    const gain = b.reversed ? Math.ceil(TUNING.coinPerPassenger / 2) : TUNING.coinPerPassenger;
    game.coins += gain;
    // Il descend d'un wagon (derrière) et part vers la gare
    const p = spawnPerson(2.2, -(st.at - 6));
    if (p) { p.mode = 'leave'; p.path = 0; }
    b.count = (b.count || 0) + 1;
    snd.coin(b.count);
    flyCoin(0);
    return;
  }
  if (st.waiting.length > 0 && game.onboard < capacity()) {
    const p = st.waiting.shift();
    p.mode = 'board';
    p.path = 0;
    game.onboard++;
    sfx.click();
    return;
  }
  // Fini
  st.done = true;
  game.served++;
  if (st.waiting.length > 0) setHint(`${st.waiting.length} attendront : il faut un wagon de plus !`, 2.5);
  persist();
  if (st.garage) openGarage();
  else depart();
  nextTarget();
}

// Déplacement des passagers (logique déterministe, sans aléatoire)
function updatePeople(dt) {
  for (const p of people) {
    if (!p.on || p.mode === 'wait') continue;
    p.walk += dt * 8;
    const step = TUNING.walkSpeed * dt;
    if (p.mode === 'board') {
      // vers le bord du quai, puis vers l'arrière (porte du wagon)
      if (p.path === 0) {
        p.x = Math.max(2.1, p.x - step);
        if (p.x <= 2.1) p.path = 1;
      } else {
        p.z += step * 1.6;
        if (p.z > -game.s + 6) p.on = false;
      }
    } else if (p.mode === 'leave') {
      if (p.path === 0) {
        p.x = Math.min(4.3, p.x + step);
        if (p.x >= 4.3) p.path = 1;
      } else {
        p.z -= step;
        p.x += step * 0.25;
        if (p.x > 6) p.on = false;
      }
    }
  }
}

// ---------- Garage ----------
function garageItems() {
  const wMax = game.wagons >= TUNING.maxWagons;
  const eMax = game.engine >= TUNING.maxEngine;
  return [
    { id: 'wagon', title: 'Wagon', text: '+4 places', cost: wMax ? 0 : TUNING.wagonCost[game.wagons], max: wMax },
    { id: 'engine', title: 'Moteur', text: 'plus rapide', cost: eMax ? 0 : TUNING.engineCost[game.engine], max: eMax },
    { id: 'go', title: 'Repartir', text: '▶', cost: 0, max: false },
  ];
}

function refreshGarage(msg) {
  const items = garageItems();
  items.forEach((it, i) => {
    const b = cardEls[i];
    b.innerHTML = `<b>${it.title}</b><span>${it.text}</span>${it.id === 'go' ? '' : `<span>${it.max ? 'MAX' : `${it.cost} pièces`}</span>`}`;
    b.classList.toggle('sel', game.garage.sel === i);
    b.classList.toggle('off', it.id !== 'go' && (it.max || game.coins < it.cost));
  });
  if (msg !== undefined) garageMsg.textContent = msg;
}

function openGarage() {
  game.phase = 'garage';
  game.garage.sel = 0;
  game.garage.click = -1;
  garageEl.classList.add('on');
  refreshGarage(`Tu as ${game.coins} pièces`);
  sfx.powerup();
}

function chooseGarage(i) {
  const it = garageItems()[i];
  if (it.id === 'go') {
    garageEl.classList.remove('on');
    depart();
    return;
  }
  if (it.max) { refreshGarage('Déjà au maximum !'); sfx.click(); return; }
  if (game.coins < it.cost) { refreshGarage(`Il manque ${it.cost - game.coins} pièces`); sfx.click(); return; }
  game.coins -= it.cost;
  if (it.id === 'wagon') game.wagons++;
  else game.engine++;
  persist();
  sfx.powerup();
  juice.flash(PAL.secondary, 0.2, 0.3);
  cardEls[i].animate([{ transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
  refreshGarage(it.id === 'wagon' ? 'Nouveau wagon ! +4 places' : 'Moteur amélioré ! Plus rapide');
}

function updateGarage() {
  const g = game.garage;
  let moved = false;
  if (input.pressed('left')) { g.sel = (g.sel + 2) % 3; moved = true; }
  if (input.pressed('right')) { g.sel = (g.sel + 1) % 3; moved = true; }
  if (moved) { sfx.click(); refreshGarage(); }
  if (input.pressed('action')) chooseGarage(g.sel);
  if (g.click >= 0) { const i = g.click; g.click = -1; chooseGarage(i); }
}

// ---------- Conduite ----------
function updateDrive(dt) {
  const st = game.next;
  const gas = input.down('right') || input.down('up') || input.down('action');
  const brake = !gas && (input.down('left') || input.down('down'));
  game.gas = gas;
  game.brake = brake;
  const prevV = game.v;

  if (game.v < 0) {
    if (brake) game.v = damp(game.v, -TUNING.reverseSpeed, 3, dt);
    else game.v = Math.min(0, game.v + TUNING.brake * dt);
  } else if (gas) {
    game.v = Math.min(maxSpeed(), game.v + accel() * dt);
  } else if (brake) {
    if (game.v > 0) game.v = Math.max(0, game.v - TUNING.brake * dt);
    else if (game.s > st.at + TUNING.zoneHalf) game.v = -0.01; // on commence à reculer
  } else {
    game.v = Math.max(0, game.v - TUNING.friction * dt);
  }
  game.s = Math.max(0, game.s + game.v * dt);

  if (prevV > TUNING.hardBrake && game.v < TUNING.hardBrake && brake) juice.shake(TUNING.brakeShake);

  // Rythme de la vapeur et des rails
  const moved = Math.abs(game.v) * dt;
  game.chuffD += moved;
  if (game.chuffD >= TUNING.chuffEvery) { game.chuffD = 0; snd.chuff(clamp(game.v / maxSpeed(), 0, 1)); }
  game.clackD += moved;
  if (game.clackD >= TUNING.clackEvery) { game.clackD = 0; snd.clack(); }
  game.squealT -= dt;
  if (brake && game.v > 3 && game.squealT <= 0) { game.squealT = 0.22; snd.squeal(); }

  // La gare approche : cloche, et conseils pour les premières gares
  const toGo = st.at - game.s;
  if (!st.bell && toGo < TUNING.bellDist) {
    st.bell = true;
    snd.bell();
    if (game.served < TUNING.tutoStations) setHint('Gare en vue ! Regarde le petit train en bas', 2.2);
  }
  const brakeDist = (game.v * game.v) / (2 * TUNING.brake);
  if (!st.tip && game.served < TUNING.tutoStations && gas && toGo > 0 && toGo < brakeDist + 8) {
    st.tip = true;
    setHint('Freine maintenant ! ◀', 2);
  }

  // Vapeur
  game.smokeT -= dt;
  if (game.smokeT <= 0 && (gas || Math.abs(game.v) > 0.5)) {
    game.smokeT = gas ? 0.15 : 0.4;
    puff(gas ? 3 : 1, false);
  }
  // Étincelles au freinage
  game.sparkT -= dt;
  if (brake && game.v > 3 && game.sparkT <= 0) {
    game.sparkT = 0.05;
    tmpV.set(fxRng.sign() * 0.72, 0.4, -game.s - 2);
    particles.burst({ position: tmpV, count: 2, colors: [PAL.secondary, '#ffffff'], speed: [1, 3], lift: 1, lifeTime: [0.2, 0.4] });
  }

  const d = game.s - st.at;
  if (game.v === 0 && !gas && Math.abs(d) <= TUNING.zoneHalf) { dock(st); return; }
  if (d > TUNING.zoneHalf) st.missed = true;
  if (game.v === 0 && d < -TUNING.zoneHalf && d > -TUNING.zoneHalf - 25 && !gas && game.hint.t <= 0) setHint('Encore un peu, avance !', 1.2);
  if (game.v === 0 && d > TUNING.zoneHalf && game.hint.t <= 0) setHint('Trop loin ! Recule avec Freiner', 1.5);
  if (d > TUNING.zoneHalf + TUNING.missDist) {
    st.done = true;
    setHint('Gare ratée : les passagers attendront le prochain train', 2.5);
    sfx.lose();
    nextTarget();
  }
}

// ---------- Logique (pas fixe) ----------
function update(dt) {
  game.t += dt;
  if (game.mode !== 'play') {
    if (input.pressed('action')) start();
    return;
  }
  if (input.pressed('action2')) honk();
  if (game.hint.t > 0) game.hint.t -= dt;

  if (game.phase === 'drive') updateDrive(dt);
  else {
    game.gas = game.brake = false;
    if (game.phase === 'boarding') updateBoarding(dt);
    else updateGarage();
  }
  updatePeople(dt);
  game.leverA = damp(game.leverA, game.gas ? -0.6 : game.brake ? 0.6 : 0, 10, dt);
}

// ---------- Dessin ----------
function render() {
  const s = game.s;
  // Décor recalé sur la position (pas d'état modifié : seulement les objets 3D)
  cab.position.z = -s;
  trackBase.position.z = -Math.floor(s / 10) * 10 - 150;
  sleepers.position.z = -Math.floor(s / SLEEPER) * SLEEPER;
  scenery.position.z = -Math.floor(s / PERIOD) * PERIOD;

  // Passagers
  for (let i = 0; i < PEOPLE; i++) {
    const p = people[i];
    if (!p.on) {
      tmpM.makeScale(0, 0, 0);
    } else {
      const bob = p.mode === 'wait' ? 0 : Math.abs(Math.sin(p.walk)) * 0.08;
      tmpM.makeTranslation(p.x, 0.9 + bob, p.z);
    }
    bodies.setMatrixAt(i, tmpM);
    heads.setMatrixAt(i, tmpM);
  }
  bodies.instanceMatrix.needsUpdate = true;
  heads.instanceMatrix.needsUpdate = true;

  // Tableau de bord
  needle.rotation.z = 2.2 - (Math.abs(game.v) / (TUNING.maxSpeed + TUNING.maxEngine * TUNING.speedPerEngine)) * 4.4;
  lever.rotation.z = game.leverA;
  const st = game.next;
  const toGo = st ? st.at - s : TUNING.approach;
  barTrain.position.x = BAR_W / 2 - clamp(toGo + TUNING.zoneHalf, 0, TUNING.approach) / TUNING.approach * BAR_W;

  tmpV.set(0, 0, -s - 20);
  three.followShadow(tmpV);
  // Shake + balancement selon la vitesse (appliqués puis retirés)
  const o = juice.offset;
  const sway = clamp(Math.abs(game.v) / 6, 0, 1) * TUNING.bob;
  const bx = o.x * 0.01 + Math.sin(s * 0.9) * sway;
  const by = o.y * 0.01 + Math.abs(Math.sin(s * 1.8)) * sway;
  const rz = Math.sin(s * 0.45) * sway * 0.15;
  camera.position.x += bx;
  camera.position.y += by;
  camera.rotation.z += rz;
  three.render();
  camera.position.x -= bx;
  camera.position.y -= by;
  camera.rotation.z -= rz;

  hintEl.classList.toggle('on', game.hint.t > 0 && game.phase !== 'garage');
  if (hintEl.textContent !== game.hint.text) hintEl.textContent = game.hint.text;

  ui.syncFlash();
  const dist = st ? Math.max(0, Math.round(toGo)) : 0;
  ui.setHud(`<span>Pièces ${game.coins}</span><span>Passagers ${game.onboard}/${capacity()}</span><span>${game.phase === 'drive' ? `Gare dans ${dist} m` : game.phase === 'boarding' ? 'En gare' : 'Garage'}</span>`);
}

// ---------- Lancement ----------
const loop = startGame({
  update,
  render,
  debugInfo: three.info,
  state: () => ({
    mode: game.mode,
    phase: game.phase,
    look: LOOK.key,
    coins: game.coins,
    served: game.served,
    perfects: game.perfects,
    lastStop: game.lastStop,
    speed: +game.v.toFixed(2),
    s: +game.s.toFixed(2),
    nextStation: game.next ? game.next.num : null,
    toStation: game.next ? +(game.next.at - game.s).toFixed(2) : null,
    onboard: game.onboard,
    capacity: capacity(),
    waiting: game.next ? game.next.waiting.length : 0,
    peopleVisible: people.filter((p) => p.on).length,
    wagons: game.wagons,
    engine: game.engine,
    garageSel: game.garage.sel,
    streak: game.streak,
    bestStreak: game.bestStreak,
    hint: game.hint.t > 0 ? game.hint.text : '',
  }),
  onPause(paused) {
    if (game.mode !== 'play') return;
    loop.pause(paused);
    if (paused) {
      ui.show({
        title: 'Pause',
        text: `Pièces : ${game.coins} · Gares servies : ${game.served}\nRecord : ${game.bestStreak} arrêts PILE d'affilée`,
        button: 'Reprendre',
        onClick: () => { loop.pause(false); ui.hide(); },
      });
    } else ui.hide();
  },
});

function titleText() {
  const lines = [
    'Tu es le conducteur du petit train !',
    isTouch ? 'Bouton Avancer ▶ pour rouler, Freiner ◀ pour t’arrêter' : 'Avancer : → ou Espace · Freiner : ← · Tchou : X',
    'Arrête la cabine pile au panneau STOP,',
    'les passagers te donnent des pièces pour améliorer ton train.',
  ];
  if (game.served > 0) lines.push(`\nGares servies : ${game.served} · Pièces : ${game.coins} · Wagons : ${game.wagons}`);
  if (game.bestStreak > 0) lines.push(`Record : ${game.bestStreak} arrêts PILE d'affilée`);
  return lines.join('\n');
}

// Décor visible derrière l'écran titre
nextTarget();
ui.show({ title: meta.title, text: titleText(), button: 'En voiture !', onClick: start });
if (params.test && params.get('screen') !== 'title') start();
