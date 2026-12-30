// Vroum Ville : une petite ville, plein de véhicules, un métier par véhicule.
import {
  startGame, createUI, createTouchControls, input, juice, sfx, tone, rng, fxRng, createRng, params, pickLook,
  applyPalette, store, damp, clamp, isTouch, createQuality, QUALITY_PROFILES,
} from '@kit/index.js';
import { THREE, createThree, createParticles3D, createFinish } from '@kit/three.js';
import '@kit/ui.css';
import './style.css';
import meta from './game.json';
import { buildTown } from './town.js';
import { chargerMatieres } from './matieres.js';
import { chargerArbres } from './arbres.js';
import { creerCiel, reflets, SOLEIL } from './ciel.js';
import { VEHICLES, VEHICLE, createModels, loadRealModels } from './vehicles.js';
import { createMissions } from './missions.js';
import { createGps } from './gps.js';
import { createMinimap } from './minimap.js';
import { createSpeedo } from './speedo.js';

// ---------- Réglages ----------
const TUNING = {
  gravity: 24,
  releaseStop: 0.7, // pédale lâchée à fond de vitesse : arrêt complet en 0,7 s (tous les véhicules)
  trainStop: 0.8, // pareil pour le train
  trainBack: 7, // gare dépassée, pédale lâchée : le train recule tout seul (m/s)
  trainBackMax: 60, // au-delà de cette distance (m), on refait le tour
  stuckTime: 0.7, // pédale enfoncée sans avancer : au bout de ce temps, on recule tout seul
  stuckDist: 0.8, // « sans avancer » = moins que ça (m)
  backMin: 0.45, // durée du recul automatique (s) : jusqu'à être le long du mur
  backMax: 1.6,
  wallAlign: 4, // mur touché de biais : le nez se remet le long du mur (rad/s)
  backSpeed: 5, // vitesse du recul automatique (m/s)
  brakeMul: 2.2,
  reverseMul: 0.35,
  stepMax: 0.7, // marche plus haute = mur (dos des tremplins)
  bumpSpeed: 6, // vitesse d'impact pour un "boum"
  // Au-delà de la vitesse de ville : seulement si la route est libre et droite devant, et on ralentit seul avant le bout
  viewMax: 340, // distance de route regardée devant (m)
  viewMin: 28, // en dessous : vitesse de ville
  viewGain: 0.5, // m/s gagnés par mètre de route libre
  topAccel: 0.75, // accélération au-delà de la vitesse de ville (part de accel)
  laneAssist: 0.9, // flèches lâchées à grande vitesse : le nez se remet dans l'axe de la route (1/s)
  colStep: 0.6, // chocs vérifiés au moins tous les 0,6 m, même à 400 km/h
  camDist: 9,
  camHeight: 4.6,
  camLag: 4,
  fovBase: 60,
  fovSpeed: 14,
  fovFast: 6, // en plus au-delà de 115 km/h
  timeMul: 1.6, // temps donné par les missions x 1,6 : les joueurs sont petits et s'arrêtent souvent
  between: 2.2, // pause entre deux missions (s)
  sprayRate: 3, // particules d'eau par pas
};

// ---------- Looks ----------
const BASE = {
  red: '#e63946', blue: '#2f6fd6', yellow: '#ffc93c', green: '#3a9d4f', greenDark: '#2b6b3a', orange: '#ff8c32',
  white: '#f4f1ea', black: '#2a2a33', grey: '#9aa0a8', purple: '#6b3fa0', glass: '#6f9cc4', tire: '#1d1d22',
  rim: '#c9ccd2', skin: '#f2c49b', light: '#fff4c2', smoke: '#cfcfcf', trunk: '#8a5a36', wheat: '#e8c450',
  grass: '#79b84a', grass2: '#5f9a3b', grassLight: '#9bd162', path: '#e2d3a8', soil: '#a8743f', soilDark: '#8a5a30',
  dirt: '#c08a52', dirtDark: '#9b6a3a', sand: '#ecd9a0', gravel: '#9c968c', sidewalk: '#d6d2c8', road: '#4a4d57',
  line: '#f4f1ea', stone: '#c7c2b8', water: '#3fa7d6', rail: '#7c7f86', ramp: '#ff8c32', window: '#5a7fb0',
  roofFlat: '#8c8c94', doorDark: '#3b3b44', signBg: '#f4f1ea', signFg: '#2a2a33',
  houses: ['#f4e3c1', '#f7c9b6', '#cfe3f0', '#f2efe6', '#d9e8c8', '#fbe29a'],
  roofs: ['#c8553d', '#a63d40', '#5b6c8f', '#8c5a3c'],
  leaves: ['#3f8f3f', '#4fa64a', '#2f7a3a'],
};
const LOOKS = {
  // Ville réaliste : plein été, soleil franc, vraies matières (bitume, brique, herbe)
  reel: {
    palette: { bg: '#23314f', fg: '#ffffff', primary: '#ff5a4e', secondary: '#ffc93c', accent: '#4fc3f7', danger: '#ff4d4d', muted: '#3b4a6b' },
    sky: '#b4c9dc', fog: [140, 560], flat: true, sun: '#fff0d6', sunI: 3.3, hemiSky: '#cfe0f5', hemiGround: '#6f6a55', hemiI: 0.7, env: 0.72,
    c: BASE,
  },
};
const LOOK = pickLook(LOOKS);
const PAL = applyPalette(LOOK.palette);
const C = LOOK.c;

// ---------- Mise en place ----------
// Captures automatiques sans carte graphique (npm run snap) : version tablette, sinon chaque image prend des secondes
const logiciel = params.test && (() => {
  const gl = document.createElement('canvas').getContext('webgl2'), e = gl?.getExtension('WEBGL_debug_renderer_info');
  const nom = e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : '';
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return /swiftshader|llvmpipe|software/i.test(nom);
})();
const quality = createQuality({ profiles: logiciel ? { haute: { ...QUALITY_PROFILES.tablette, label: 'Haute' } } : {} });
const low = quality.finish === 'direct'; // tablette : matières plus petites, pas de relief
const three = createThree({ background: LOOK.sky, fog: LOOK.fog, near: 0.3, far: 900, fov: TUNING.fovBase, quality });
createFinish(three, { look: 'naturel', contrast: 1.04, saturation: 1.1, warmth: 0.12 });
const { scene, camera, sun } = three;
sun.color.set(LOOK.sun);
sun.intensity = LOOK.sunI;
three.hemi.color.set(LOOK.hemiSky);
three.hemi.groundColor.set(LOOK.hemiGround);
three.hemi.intensity = LOOK.hemiI;
sun.shadow.camera.left = sun.shadow.camera.bottom = -45;
sun.shadow.camera.right = sun.shadow.camera.top = 45;
sun.shadow.camera.far = 200;
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.normalBias = 0.05;
scene.environment = reflets(three.renderer); // le ciel se reflète dans les carrosseries et les vitres
scene.environmentIntensity = LOOK.env;
const ciel = creerCiel(scene, { low });
// Soleil qui suit le joueur, calé sur les points de la carte d'ombre : les ombres ne tremblent pas en roulant
const solD = new THREE.Vector3(0, 1, 0).cross(SOLEIL).normalize(), solH = SOLEIL.clone().cross(solD);
const pasOmbre = 90 / sun.shadow.mapSize.x;
function suivreSoleil(p) {
  const u = Math.round(p.dot(solD) / pasOmbre) * pasOmbre, v = Math.round(p.dot(solH) / pasOmbre) * pasOmbre;
  sun.target.position.copy(solD).multiplyScalar(u).addScaledVector(solH, v).addScaledVector(SOLEIL, p.dot(SOLEIL));
  sun.position.copy(sun.target.position).addScaledVector(SOLEIL, 100);
}
const ui = createUI();
const particles = createParticles3D(scene, { max: 2500, size: 0.35 });
const [realModels, mat, arbres] = await Promise.all([loadRealModels({ low }), chargerMatieres({ low }), chargerArbres()]); // ~12 Mo de modèles, ~3 Mo de matières
const town = buildTown(scene, LOOK, createRng(7), { mat, arbres, low, aniso: quality.anisotropy }); // même ville à chaque partie
document.getElementById('vv-load')?.remove();
const models = createModels(C, LOOK.flat, realModels);
const minimap = createMinimap({ town, C });
const speedo = createSpeedo({ C });
const gps = createGps({ town, scene, C });
// Une seule pédale : on appuie, ça avance ; on lâche, ça freine. Le clavier garde ↓ en plus.
const touchEl = createTouchControls({ left: ['left', 'right'], right: ['up', 'action'], labels: { up: '', action: 'A' } });
touchEl.classList.add('vv-touch');
touchEl.addEventListener('contextmenu', (e) => e.preventDefault()); // appui long sur Android
const btnA = touchEl.querySelector('.touch-right .touch-btn:nth-child(2)'); // clignote quand la mission l'attend
touchEl.querySelector('.touch-right .touch-btn').setAttribute('aria-label', 'Accélérer');

const tmpV = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();
const railOut = { x: 0, z: 0, dx: 0, dz: 1 };

// Point de départ de chaque véhicule (devant son bâtiment)
const HOMES = {
  pompier: { x: -38, z: -26, a: Math.PI / 2 },
  police: { x: 58, z: -21, a: -Math.PI / 2 },
  poubelle: { x: 36, z: 75, a: -Math.PI / 2 },
  camion: { x: 42, z: 58, a: 0 },
  tracteur: { x: -76, z: -135, a: Math.PI / 2 },
  cross: { x: 129, z: -18, a: 0 },
  f1: { x: -36, z: 73, a: Math.PI / 2 },
  sportive: { x: -36, z: 73, a: Math.PI / 2 },
  supercar: { x: -36, z: 73, a: Math.PI / 2 },
  moto: { x: -36, z: 73, a: Math.PI / 2 },
};

const player = {
  veh: VEHICLES[0], id: '', model: null,
  x: 0, z: 0, a: 0, y: 0, vy: 0, air: false, speed: 0, steer: 0, s: 0, lean: 0, squash: 1,
  allow: 0, brakeFrom: 0, axisOff: null, // vitesse permise par la route, vitesse au lâcher de pédale, écart à l'axe de la route
  stuckT: 0, stuckX: 0, stuckZ: 0, backT: 0, backSide: 1, backAt: -99, wallX: 0, wallZ: 0, wallAt: -99, // recul automatique contre un mur
};
const modelCache = {};
const wagons = [models.build('wagon', C.yellow), models.build('wagon', C.green)];
for (const w of wagons) {
  w.root.visible = false;
  scene.add(w.root);
}

const game = {
  mode: 'title', // title | pick | play
  t: 0,
  stars: store.get('vv-stars', 0),
  levels: store.get('vv-levels', {}),
  mission: null,
  mTime: 0,
  mMax: 1,
  between: 0,
  done: 0,
  failed: 0,
  siren: false,
  spraying: false,
  bumps: 0,
  jumps: 0,
  backs: 0,
  starPop: 0,
  wasGas: false,
};

// ---------- Crédits (écran titre) ----------
const creditsEl = document.createElement('div');
creditsEl.className = 'vv-credits';
creditsEl.textContent = 'Véhicules 3D (CC-BY 4.0, Sketchfab) : Phobos, Daniel Zhabotinsky, iedalton, silentsheri, Mona x Supercars, Arion Digital, yanix, Nikcore, vicent091036, Karol Miklas, Hari Prasath R, SDC PERFORMANCE, Artem P, Kai Xiang, ViktorKom, SeKali, lazercar, LiteBeet, Max Hordin, Noah, moto man 135, 8sianDude, Michael_P';
document.body.appendChild(creditsEl);

const versionEl = document.createElement('div'); // discret : permet de voir si la nouvelle version est bien chargée
versionEl.className = 'vv-version';
versionEl.textContent = `v${meta.version}`;
document.body.appendChild(versionEl);

// ---------- Messages ----------
const toastEl = document.createElement('div');
toastEl.className = 'vv-toast';
document.body.appendChild(toastEl);
const popEl = document.createElement('div');
popEl.className = 'vv-pop';
document.body.appendChild(popEl);
function toast(html) {
  toastEl.innerHTML = html;
  toastEl.classList.remove('on');
  void toastEl.offsetWidth;
  toastEl.classList.add('on');
}
function pop(text) {
  popEl.textContent = text;
  popEl.classList.remove('on');
  void popEl.offsetWidth;
  popEl.classList.add('on');
}

// ---------- Missions ----------
let fxTick = 0;
const ctx = {
  scene, town, models, particles, C, rng, sfx, tone, juice, player, input, pop,
  t: 0, fxTick: 0, fxR: () => fxRng.next(), spraying: false, wagons,
  addTime(s) {
    game.mTime = clamp(game.mTime + s, 0.5, game.mMax);
  },
  attachCargo(obj) {
    player.model.body.add(obj);
    obj.position.set(0, player.model.extra.cargoY ?? 4.6, -1);
    obj.rotation.set(0, 0, 0);
  },
  detachCargo(obj) {
    if (obj.parent !== scene) scene.attach(obj);
  },
};
const missions = createMissions(ctx);

function level() {
  return game.levels[player.id] ?? 0;
}

function startMission() {
  // plusieurs types de mission par véhicule (missions.js) ; ?mission=xxx force un type (tests)
  game.mission = missions.pick(player.id, level(), params.get('mission'));
  game.mMax = game.mTime = Math.max(15, game.mission.start(level())) * TUNING.timeMul;
  game.between = 0;
  pop(game.mission.title);
  tone({ type: 'triangle', freq: 523, dur: 0.1, vol: 0.14 });
  tone({ type: 'triangle', freq: 784, dur: 0.16, vol: 0.14, delay: 0.1 });
}

function stopMission() {
  game.mission?.stop();
  game.mission = null;
}

function missionDone() {
  const k = game.mTime / game.mMax;
  const stars = k > 0.5 ? 3 : k > 0.25 ? 2 : 1;
  game.stars += stars;
  game.starPop = 0.5;
  game.levels[player.id] = level() + 1;
  game.done++;
  store.set('vv-stars', game.stars);
  store.set('vv-levels', game.levels);
  sfx.powerup();
  juice.shake(0.25);
  tmpV.set(player.x, player.y + 3, player.z);
  particles.burst({ position: tmpV, count: 80, colors: [C.yellow, C.white, PAL.primary, C.orange], speed: [4, 12], lift: 6 });
  toast(`<b>${game.mission.doneText ?? 'Bravo !'}</b><span class="vv-stars">${'★'.repeat(stars)}<i>${'★'.repeat(3 - stars)}</i></span>`);
  game.mission.stop();
  game.mission = null;
  game.between = TUNING.between;
}

function missionFail(text = 'Temps écoulé !') {
  game.failed++;
  sfx.lose();
  toast(`<b>${text}</b><span>On recommence</span>`);
  game.mission.stop();
  game.mission = null;
  game.between = TUNING.between;
}

// ---------- Véhicules ----------
function useVehicle(id) {
  stopMission();
  if (player.model) player.model.root.visible = false;
  const v = VEHICLE[id] ?? VEHICLES[0];
  player.veh = v;
  player.id = v.id;
  if (!modelCache[v.id]) {
    modelCache[v.id] = models.build(v.id);
    scene.add(modelCache[v.id].root);
  }
  player.model = modelCache[v.id];
  player.model.root.visible = true;
  player.speed = player.vy = player.y = player.steer = player.lean = 0;
  player.air = false;
  player.stuckT = player.backT = 0;
  player.allow = v.maxSpeed;
  player.brakeFrom = 0;
  touchEl.classList.toggle('rail', !!v.rail); // le train ne tourne pas : flèches estompées
  game.siren = false;
  for (const w of wagons) w.root.visible = !!v.rail;
  if (v.rail) {
    const south = town.stations[2];
    player.s = south.s - 70;
    placeOnRail();
  } else {
    const h = HOMES[v.id] ?? HOMES.supercar;
    player.x = h.x;
    player.z = h.z;
    player.a = h.a;
  }
  store.set('vv-veh', v.id);
  snapCamera();
  startMission();
}

function placeOnRail() {
  town.rail.sample(player.s, railOut);
  player.x = railOut.x;
  player.z = railOut.z;
  player.a = Math.atan2(railOut.dx, railOut.dz);
}

// ---------- Garage (choix du véhicule) ----------
const pickEl = document.createElement('div');
pickEl.className = 'vv-pick hidden';
document.body.appendChild(pickEl);
let thumbs = null;
let pickSel = 0;
function makeThumbs() {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(240, 150);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  const sc = new THREE.Scene();
  sc.environment = reflets(r);
  sc.add(new THREE.HemisphereLight('#ffffff', '#6b5a48', 0.7));
  const sl = new THREE.DirectionalLight('#fff3dc', 2.4);
  sl.position.set(5, 8, 6);
  sc.add(sl);
  const cam = new THREE.PerspectiveCamera(32, 240 / 150, 0.1, 100);
  const out = {};
  for (const v of VEHICLES) {
    const m = models.build(v.id);
    m.root.rotation.y = -0.7;
    sc.add(m.root);
    const box = new THREE.Box3().setFromObject(m.root);
    const size = box.getSize(new THREE.Vector3()).length();
    const c = box.getCenter(new THREE.Vector3());
    cam.position.set(c.x + size * 0.14, c.y + size * 0.38, c.z + size * 1.03);
    cam.lookAt(c);
    r.render(sc, cam);
    out[v.id] = r.domElement.toDataURL();
    sc.remove(m.root);
  }
  r.dispose();
  return out;
}
function openPicker() {
  if (!thumbs) thumbs = makeThumbs();
  game.mode = 'pick';
  ui.hide();
  pickSel = Math.max(0, VEHICLES.findIndex((v) => v.id === (player.id || store.get('vv-veh', 'pompier'))));
  drawPicker();
  pickEl.classList.remove('hidden');
}
function drawPicker() {
  pickEl.innerHTML =
    '<div class="vv-pick-panel"><h2>Le garage</h2><div class="vv-pick-grid">' +
    VEHICLES.map((v, i) => `<button class="vv-card${i === pickSel ? ' on' : ''}" data-i="${i}"><img src="${thumbs[v.id]}" alt=""><b>${v.name}</b><small>${Math.round(v.top * 3.6)} km/h · niv. ${(game.levels[v.id] ?? 0) + 1}</small></button>`).join('') +
    `</div>${isTouch ? '' : '<p class="vv-pick-help">Flèches pour choisir, Espace pour partir</p>'}</div>`;
  pickEl.querySelector('.vv-card.on')?.scrollIntoView({ block: 'nearest' });
  for (const b of pickEl.querySelectorAll('.vv-card')) {
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const i = +b.dataset.i;
      if (i === pickSel) choose();
      else {
        pickSel = i;
        sfx.click();
        drawPicker();
      }
    });
  }
}
function choose() {
  pickEl.classList.add('hidden');
  sfx.select();
  game.mode = 'play';
  useVehicle(VEHICLES[pickSel].id);
}
function pickerInput() {
  const cols = getComputedStyle(pickEl.querySelector('.vv-pick-grid')).gridTemplateColumns.split(' ').length;
  let d = 0;
  if (input.pressed('right')) d = 1;
  if (input.pressed('left')) d = -1;
  if (input.pressed('down')) d = cols;
  if (input.pressed('up')) d = -cols;
  if (d) {
    pickSel = (pickSel + d + VEHICLES.length) % VEHICLES.length;
    sfx.click();
    drawPicker();
  }
  if (input.pressed('action')) choose();
}

const garageBtn = document.createElement('button');
garageBtn.className = 'vv-garage hidden';
garageBtn.textContent = isTouch ? 'Garage' : 'Garage (X)';
garageBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
garageBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  if (game.mode === 'play') openPicker();
});
document.body.appendChild(garageBtn);

// ---------- Flèche vers l'objectif ----------
const arrow = new THREE.Group();
{
  const sh = new THREE.Shape();
  [[0, 1.6], [1.2, 0.2], [0.45, 0.2], [0.45, -1.1], [-0.45, -1.1], [-0.45, 0.2], [-1.2, 0.2]].forEach(([x, z], i) => (i ? sh.lineTo(x, z) : sh.moveTo(x, z)));
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.25, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 1 });
  geo.rotateX(Math.PI / 2);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: C.yellow, emissive: C.yellow, emissiveIntensity: 0.45 }));
  mesh.castShadow = true;
  arrow.add(mesh);
  scene.add(arrow);
}
// Colonne lumineuse sur l'objectif (visible de loin)
const beacon = new THREE.Mesh(
  new THREE.CylinderGeometry(1.4, 1.4, 60, 16, 1, true).translate(0, 30, 0),
  new THREE.MeshBasicMaterial({ color: C.yellow, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }),
);
scene.add(beacon);

// Jet d'eau : petites gouttes instanciées avec leur propre vitesse
const WATER_N = 160;
const water = {
  p: new Float32Array(WATER_N * 3), v: new Float32Array(WATER_N * 3), life: new Float32Array(WATER_N), next: 0,
  mesh: new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 6, 4), new THREE.MeshStandardMaterial({ color: '#dff0fa', roughness: 0.1, transparent: true, opacity: 0.42, depthWrite: false }), WATER_N),
};
water.mesh.frustumCulled = false;
scene.add(water.mesh);
const wM = new THREE.Matrix4();
function updateWater(dt) {
  for (let k = 0; k < WATER_N; k++) {
    if (water.life[k] <= 0) continue;
    water.life[k] -= dt;
    water.v[k * 3 + 1] -= TUNING.gravity * dt;
    water.p[k * 3] += water.v[k * 3] * dt;
    water.p[k * 3 + 1] += water.v[k * 3 + 1] * dt;
    water.p[k * 3 + 2] += water.v[k * 3 + 2] * dt;
    if (water.life[k] <= 0 || water.p[k * 3 + 1] < 0) {
      water.life[k] = 0;
      if (fxRng.next() < 0.15) {
        tmpV2.set(water.p[k * 3], Math.max(0.2, water.p[k * 3 + 1]), water.p[k * 3 + 2]);
        particles.burst({ position: tmpV2, count: 2, colors: [C.white, C.water], speed: [0.5, 2], lift: 1.5, lifeTime: [0.2, 0.4] });
      }
    }
  }
}
function drawWater() {
  for (let k = 0; k < WATER_N; k++) {
    const s = water.life[k] > 0 ? 0.55 + ((k * 7) % 10) * 0.09 : 0;
    wM.makeScale(s, s, s).setPosition(water.p[k * 3], water.p[k * 3 + 1], water.p[k * 3 + 2]);
    water.mesh.setMatrixAt(k, wM);
  }
  water.mesh.instanceMatrix.needsUpdate = true;
}

// ---------- Sons ----------
function horn() {
  const id = player.id;
  if (id === 'train') {
    tone({ type: 'sine', freq: 740, dur: 0.6, vol: 0.25 });
    tone({ type: 'sine', freq: 932, dur: 0.6, vol: 0.18 });
  } else if (id === 'tracteur') {
    tone({ type: 'square', freq: 220, dur: 0.3, vol: 0.18 });
  } else if (player.veh.moto) {
    tone({ type: 'square', freq: 620, dur: 0.15, vol: 0.15 });
    tone({ type: 'square', freq: 620, dur: 0.15, vol: 0.15, delay: 0.2 });
  } else {
    tone({ type: 'square', freq: 392, dur: 0.28, vol: 0.18 });
    tone({ type: 'square', freq: 494, dur: 0.28, vol: 0.14 });
  }
}
let sirenT = 0;

// ---------- Logique ----------
function update(dt) {
  game.t += dt;
  ctx.t = game.t;
  ctx.fxTick = ++fxTick;
  if (game.mode === 'title') {
    if (input.pressed('action')) openPicker();
    orbitCamera(dt);
    return;
  }
  if (game.mode === 'pick') {
    pickerInput();
    orbitCamera(dt);
    return;
  }
  if (input.pressed('action2')) {
    openPicker();
    return;
  }

  const v = player.veh;
  const m = player.model;
  // Action du véhicule
  const act = input.down('action');
  const own = !!game.mission?.ownsAction; // la mission utilise Espace (échelle, radar)
  game.spraying = ctx.spraying = player.id === 'pompier' && act && !own;
  if (input.pressed('action') && !own) {
    if (player.id === 'police') {
      game.siren = !game.siren;
      sfx.click();
    } else if (player.id !== 'pompier') {
      horn();
      juice.punch(player, 'squash', 0.15);
    }
  }
  ctx.siren = game.siren;
  if (game.siren) {
    sirenT -= dt;
    if (sirenT <= 0) {
      sirenT = 0.7;
      tone({ type: 'sawtooth', freq: 700, to: 950, dur: 0.33, vol: 0.07 });
      tone({ type: 'sawtooth', freq: 950, to: 700, dur: 0.33, vol: 0.07, delay: 0.35 });
    }
  }

  if (v.rail) driveTrain(dt);
  else drive(dt);

  // Jet d'eau
  if (game.spraying) spray();
  updateWater(dt);

  // Gyrophares
  const flash = Math.sin(game.t * 14) > 0;
  const lightsOn = player.id === 'poubelle' || (player.id === 'pompier' && !!game.mission) || game.siren;
  m.lights.forEach((mat, i) => (mat.emissiveIntensity = lightsOn && (flash ? i % 2 === 0 : i % 2 === 1) ? 3 : 0.2));

  // Roues
  for (const w of m.wheels) w.obj.rotation.x += (player.speed * dt) / w.r;
  for (const s of m.steer) s.rotation.y = -player.steer * 0.45; // steer > 0 = à droite, l'angle diminue

  // Mission
  if (game.mission) {
    const res = game.mission.update(dt);
    if (res === 'done') missionDone();
    else if (res === 'fail') missionFail(game.mission.failText);
    else {
      game.mTime -= dt;
      if (game.mTime <= 0) {
        game.mTime = 0;
        missionFail();
      }
    }
  } else if (game.between > 0) {
    game.between -= dt;
    if (game.between <= 0) startMission();
  }

  if (!v.rail) gps.update(dt, player, game.mission?.target ?? null);

  updateCamera(dt);
}

function drive(dt) {
  const v = player.veh;
  const surf = town.surfaceAt(player.x, player.z);
  if (surf !== 'road' && !player.air && !v.rail && Math.abs(player.speed) > 0.5) town.fouler(player.x, player.z, v.width * 0.6); // les plantes se couchent
  const sf = surf === 'road' ? 1 : surf === 'dirt' ? 0.55 + v.offroad * 0.45 : 0.5 + v.offroad * 0.5;
  if (surf !== 'road') player.allow = v.maxSpeed;
  const maxS = surf === 'road' ? vitesseLibre(dt) : v.maxSpeed * sf;
  const gas = input.down('up');
  updateStuck(dt, gas);
  const backing = player.backT > 0;
  if (gas || backing) player.brakeFrom = Math.abs(player.speed);
  const stopRate = Math.max(v.maxSpeed, player.brakeFrom) / TUNING.releaseStop; // 0,7 s jusqu'à l'arrêt, même à 400 km/h
  // recul automatique : le nez tourne du côté demandé, sinon vers l'objectif
  const steerIn = input.axis('left', 'right') || (backing ? player.backSide : 0);
  player.steer = damp(player.steer, steerIn, 10, dt);

  game.starPop -= dt;
  if (gas && !game.wasGas && player.speed < v.maxSpeed * 0.4) {
    const low = player.id === 'tracteur' || player.id === 'camion' || player.id === 'poubelle' || player.id === 'pompier';
    tone({ type: 'sawtooth', freq: low ? 60 : 95, to: low ? 110 : 210, dur: 0.45, vol: 0.09 });
    tmpV.set(player.x - Math.sin(player.a) * v.len * 0.5, 0.5, player.z - Math.cos(player.a) * v.len * 0.5);
    particles.burst({ position: tmpV, count: 6, colors: [C.smoke, C.grey], speed: [0.5, 1.5], lift: 1.5, gravity: 1 });
  }
  game.wasGas = gas;
  if (!player.air && !gas && player.speed > 12) {
    if (fxTick % 2 === 0) {
      for (const sx of [-1, 1]) {
        tmpV.set(player.x - Math.sin(player.a) * v.len * 0.4 + Math.cos(player.a) * sx * v.width * 0.4, 0.2, player.z - Math.cos(player.a) * v.len * 0.4 - Math.sin(player.a) * sx * v.width * 0.4);
        particles.burst({ position: tmpV, count: 1, colors: [C.smoke, C.white], speed: [0.2, 1], lift: 1, gravity: 0.5, lifeTime: [0.4, 0.7] });
      }
    }
    if (fxTick % 10 === 0) tone({ type: 'sawtooth', freq: 900, to: 700, dur: 0.12, vol: 0.04, noise: 0.6 });
  }
  if (!player.air) {
    if (backing) {
      player.speed = Math.max(player.speed - v.accel * TUNING.brakeMul * dt, -TUNING.backSpeed);
    } else if (gas) {
      player.speed += v.accel * (player.speed < 0 ? TUNING.brakeMul : player.speed > v.maxSpeed ? TUNING.topAccel : 1) * dt;
    } else if (input.down('down')) {
      if (player.speed > 0.5) releaseBrake(stopRate, dt);
      else player.speed = Math.max(player.speed - v.accel * 0.6 * dt, -v.maxSpeed * TUNING.reverseMul);
    } else releaseBrake(stopRate, dt);
    if (player.speed > maxS) player.speed = damp(player.speed, maxS, 2.5, dt);
    if (player.speed > v.top) player.speed = v.top;
    // recul automatique : on pivote même si l'arrière touche aussi quelque chose
    const grip = (backing ? 1 : clamp(Math.abs(player.speed) / 5, 0, 1)) * (1 - 0.35 * clamp(Math.abs(player.speed) / v.maxSpeed, 0, 1));
    // plus on va vite, plus la direction est douce (mais assez pour tenir un virage de 80 m de rayon)
    let turn = v.turn * grip;
    if (player.speed > v.maxSpeed) turn = Math.max((turn * v.maxSpeed) / player.speed, Math.min(player.speed, 60) / 80);
    player.a -= player.steer * turn * (backing ? 1 : Math.sign(player.speed)) * dt;
    if (gas && !steerIn && surf === 'road' && player.axisOff !== null && player.speed > v.maxSpeed) player.a += player.axisOff * Math.min(1, TUNING.laneAssist * dt);
  }

  const steps = Math.max(1, Math.ceil((Math.abs(player.speed) * dt) / TUNING.colStep));
  for (let i = 0; i < steps; i++) avance(dt / steps);
  const dx = Math.sin(player.a), dz = Math.cos(player.a);

  // Poussière hors route
  if (!player.air && surf !== 'road' && Math.abs(player.speed) > 6 && fxTick % 3 === 0) {
    tmpV.set(player.x - dx * v.len * 0.45, 0.3, player.z - dz * v.len * 0.45);
    particles.burst({ position: tmpV, count: 2, colors: [surf === 'dirt' ? C.dirt : C.soil, C.sand], speed: [0.5, 2], lift: 2, gravity: -3, lifeTime: [0.4, 0.8] });
  }

  // Inclinaison (motos) / roulis
  const speedK = clamp(Math.abs(player.speed) / v.maxSpeed, 0, 1);
  player.lean = damp(player.lean, player.steer * speedK * (v.moto ? 0.55 : 0.06), 8, dt);
}

// Vitesse permise par la route : on regarde loin devant, dans quelques directions proches du nez.
// Route libre et droite : jusqu'à v.top. Virage, bout de rue ou objectif tout près : retour doux à la vitesse de ville.
const VIEW = [0, -0.035, 0.035, -0.08, 0.08, -0.14, 0.14];
function vitesseLibre(dt) {
  const v = player.veh;
  if (v.top <= v.maxSpeed) return v.maxSpeed;
  let best = 0, sum = 0, n = 0;
  for (let i = 0; i < VIEW.length; i++) {
    const sx = Math.sin(player.a + VIEW[i]), sz = Math.cos(player.a + VIEW[i]);
    let d = 8;
    while (d < TUNING.viewMax && town.surfaceAt(player.x + sx * d, player.z + sz * d) === 'road') d += 8;
    if (d > best + 12) {
      best = d;
      sum = VIEW[i];
      n = 1;
    } else if (d > best - 12) {
      sum += VIEW[i];
      n++;
    }
  }
  player.axisOff = best > 90 ? sum / n : null;
  const tg = game.mission?.target;
  if (tg) {
    // objectif juste devant : on arrive doucement dessus
    const tx = tg.x - player.x, tz = tg.z - player.z, d = Math.hypot(tx, tz);
    if (d < best && tx * Math.sin(player.a) + tz * Math.cos(player.a) > d * 0.94) best = d;
  }
  let want = clamp(v.maxSpeed + (best - TUNING.viewMin) * TUNING.viewGain, v.maxSpeed, v.top);
  if (Math.abs(player.steer) > 0.6) want = Math.min(want, Math.max(v.maxSpeed, player.speed * 0.8)); // on tourne : on lève le pied
  player.allow = want > player.allow ? want : damp(player.allow, want, 4, dt);
  return player.allow;
}

// Un petit pas : déplacement, hauteur, chocs
function avance(dt) {
  const v = player.veh;
  const ox = player.x, oz = player.z;
  const dx = Math.sin(player.a), dz = Math.cos(player.a);
  player.x += dx * player.speed * dt;
  player.z += dz * player.speed * dt;

  // Hauteur (tremplins)
  const gh = town.heightAt(player.x, player.z);
  if (gh - player.y > TUNING.stepMax) {
    // dos ou côté d'un tremplin : mur
    player.x = ox;
    player.z = oz;
    player.wallX = -dx;
    player.wallZ = -dz;
    player.wallAt = game.t;
    if (Math.abs(player.speed) > 3) bump(Math.abs(player.speed));
    player.speed = player.speed > 3 ? player.speed * -0.3 : 0; // petit rebond, sauf si on pousse déjà contre
  } else if (!player.air) {
    if (gh < player.y - 0.05) {
      player.air = true; // le sol se dérobe : on décolle
      game.jumps++;
      tone({ type: 'triangle', freq: 300, to: 600, dur: 0.2, vol: 0.12 });
    } else {
      player.vy = clamp((gh - player.y) / dt, -2, 14);
      player.y = gh;
    }
  }
  if (player.air) {
    player.vy -= TUNING.gravity * dt;
    player.y += player.vy * dt;
    if (player.y <= gh) {
      const impact = -player.vy;
      player.y = gh;
      player.vy = 0;
      player.air = false;
      land(impact);
    }
  }

  // Collisions : un ou deux cercles selon la longueur
  const r = v.width * 0.55;
  const half = Math.max(0, v.len / 2 - r);
  let hit = null;
  for (const k of half > 0.3 ? [-1, 1] : [0]) {
    tmpV.set(player.x + dx * half * k, 0, player.z + dz * half * k);
    const h = town.collide(tmpV, r, player.y);
    if (h) {
      player.x = tmpV.x - dx * half * k;
      player.z = tmpV.z - dz * half * k;
      const vn = (dx * h.nx + dz * h.nz) * player.speed;
      if (vn < 0) {
        hit = vn;
        if (player.speed > 0) {
          player.wallX = h.nx;
          player.wallZ = h.nz;
          player.wallAt = game.t;
        }
      }
    }
    // obstacles de la mission (poubelles) : solides aussi
    const obs = game.mission?.obstacles;
    if (obs) {
      for (const o of obs) {
        const ox2 = tmpV.x - o.x, oz2 = tmpV.z - o.z;
        const d = Math.hypot(ox2, oz2), min = r + o.r;
        if (d >= min || d < 1e-4) continue;
        const nx = ox2 / d, nz = oz2 / d;
        player.x += nx * (min - d);
        player.z += nz * (min - d);
        tmpV.x += nx * (min - d);
        tmpV.z += nz * (min - d);
        const vn = (dx * nx + dz * nz) * player.speed;
        if (vn < 0) {
          player.wallX = nx;
          player.wallZ = nz;
          player.wallAt = game.t;
          game.mission.bumped?.(o, -vn);
          player.speed *= 0.3;
        }
      }
    }
  }
  if (hit !== null) {
    if (-hit > TUNING.bumpSpeed) bump(-hit);
    // de face on s'arrête, de biais on glisse le long du mur
    const face = Math.min(1, -hit / Math.max(0.01, Math.abs(player.speed)));
    player.speed *= 1 - 0.45 * face;
    if (player.speed > 0 && face < 0.8) {
      const turn = Math.cos(player.a) * player.wallX - Math.sin(player.a) * player.wallZ;
      player.a += Math.sign(turn) * Math.min(face, TUNING.wallAlign * dt);
    }
  }
}

// Pédale lâchée : gros coup de frein, jusqu'à l'arrêt net.
function releaseBrake(decel, dt) {
  const r = decel * dt;
  player.speed = Math.abs(player.speed) < r ? 0 : player.speed - Math.sign(player.speed) * r;
}

// Sans marche arrière sur la tablette : coincé contre un mur, le véhicule recule et se retourne tout seul.
function updateStuck(dt, gas) {
  if (!gas || player.air) {
    player.stuckT = player.backT = 0;
    return;
  }
  if (player.backT > 0) {
    player.backT -= dt;
    player.stuckT = 0;
    // le nez n'est plus vers le mur : on repart
    const off = Math.sin(player.a) * player.wallX + Math.cos(player.a) * player.wallZ;
    if (off > 0.1 && player.backT < TUNING.backMax - TUNING.backMin) player.backT = 0;
    return;
  }
  if (player.speed < -0.5 || game.t - player.wallAt > 1.5) {
    player.stuckT = 0; // pas de choc récent : on n'est pas coincé, on démarre
    return;
  }
  if (player.stuckT === 0 || Math.hypot(player.x - player.stuckX, player.z - player.stuckZ) > TUNING.stuckDist) {
    player.stuckX = player.x;
    player.stuckZ = player.z;
    player.stuckT = dt;
    return;
  }
  player.stuckT += dt;
  if (player.stuckT < TUNING.stuckTime) return;
  // encore coincé juste après : on garde le même côté, pour faire le tour de l'obstacle
  if (game.t - player.backAt > 4) {
    let turn = Math.cos(player.a) * player.wallX - Math.sin(player.a) * player.wallZ; // côté le plus court pour longer le mur
    if (Math.abs(turn) < 0.25) {
      const tg = game.mission?.target; // de face : du côté de l'objectif
      turn = tg ? Math.sin(Math.atan2(tg.x - player.x, tg.z - player.z) - player.a) : 1;
    }
    player.backSide = turn > 0 ? -1 : 1;
  }
  player.backAt = game.t;
  player.backT = TUNING.backMax;
  game.backs++;
  tone({ type: 'square', freq: 880, dur: 0.12, vol: 0.06 }); // bip de recul
  tone({ type: 'square', freq: 880, dur: 0.12, vol: 0.06, delay: 0.3 });
}

function driveTrain(dt) {
  const v = player.veh;
  // plus vite entre les gares, vitesse calme à l'approche
  const gap = game.mission?.st ? game.mission.gap() : 0;
  const vmax = clamp(v.maxSpeed + (gap - 70) * 0.25, v.maxSpeed, v.top);
  if (input.down('up')) player.speed = player.speed > vmax ? damp(player.speed, vmax, 3, dt) : Math.min(vmax, player.speed + v.accel * dt);
  else if (input.down('down')) {
    if (player.speed > 0.3) releaseBrake(v.maxSpeed / TUNING.trainStop, dt);
    else player.speed = Math.max(player.speed - v.accel * 0.5 * dt, -6);
  } else {
    // gare dépassée : une fois arrêté, le train revient doucement au quai
    const over = game.mission?.st ? -game.mission.gap() : 0;
    if (player.speed <= 0 && over > (player.speed < 0 ? 1 : 5) && over < TUNING.trainBackMax) {
      const want = -Math.min(TUNING.trainBack, 1 + over * 1.5);
      player.speed = Math.max(want, player.speed - v.accel * 2 * dt);
    } else {
      if (player.speed > 12) {
        if (fxTick % 2 === 0) {
          tmpV.set(player.x, 0.2, player.z);
          particles.burst({ position: tmpV, count: 2, colors: [C.yellow, C.white], speed: [1, 4], lift: 1, lifeTime: [0.2, 0.4] });
        }
        if (fxTick % 10 === 0) tone({ type: 'sawtooth', freq: 1100, to: 800, dur: 0.14, vol: 0.04, noise: 0.6 });
      }
      releaseBrake(v.maxSpeed / TUNING.trainStop, dt);
    }
  }
  player.speed = clamp(player.speed, -TUNING.trainBack, v.top);
  player.s += player.speed * dt;
  placeOnRail();
  player.steer = 0;
  player.lean = 0;
  // Fumée de la cheminée
  if (fxTick % (player.speed > 2 ? 3 : 8) === 0) {
    const ch = v.len / 2 - 2; // cheminée vers l'avant de la locomotive
    tmpV.set(player.x + Math.sin(player.a) * ch, 4, player.z + Math.cos(player.a) * ch);
    particles.burst({ position: tmpV, count: 2, colors: [C.smoke, C.white], speed: [0.3, 1], lift: 3, gravity: 1.5, lifeTime: [1, 1.8] });
  }
}

function bump(force) {
  game.bumps++;
  sfx.hit();
  juice.shake(clamp(force / 30, 0.15, 0.6));
  juice.hitstop(0.05);
  juice.punch(player, 'squash', 0.2);
  tmpV.set(player.x + Math.sin(player.a) * player.veh.len * 0.5, 1, player.z + Math.cos(player.a) * player.veh.len * 0.5);
  particles.burst({ position: tmpV, count: 16, colors: [C.yellow, C.white, C.orange], speed: [2, 7] });
}

function land(impact) {
  if (impact < 3) return;
  juice.punch(player, 'squash', clamp(impact / 25, 0.15, 0.4));
  juice.shake(clamp(impact / 30, 0.1, 0.35));
  sfx.hit();
  tmpV.set(player.x, 0.3, player.z);
  particles.burst({ position: tmpV, count: 22, colors: [C.dirt, C.sand, C.soil], speed: [2, 6], lift: 2 });
}

function spray() {
  const m = player.model;
  const n = m.extra.nozzle;
  n.getWorldPosition(tmpV);
  const aim = game.mission?.aim;
  let tx, tz, ty;
  if (aim) {
    tx = aim.x - tmpV.x;
    tz = aim.z - tmpV.z;
    ty = aim.h * 0.9 - tmpV.y;
  } else {
    tx = Math.sin(player.a) * 12;
    tz = Math.cos(player.a) * 12;
    ty = 1;
  }
  const d = Math.hypot(tx, tz) || 1;
  const t = clamp(d / 18, 0.3, 1.2); // durée du vol de l'eau
  for (let i = 0; i < TUNING.sprayRate; i++) {
    const k = water.next;
    water.next = (k + 1) % WATER_N;
    const j = 1 + (fxRng.next() - 0.5) * 0.12;
    water.p[k * 3] = tmpV.x;
    water.p[k * 3 + 1] = tmpV.y;
    water.p[k * 3 + 2] = tmpV.z;
    water.v[k * 3] = (tx / t) * j + (fxRng.next() - 0.5);
    water.v[k * 3 + 1] = ty / t + 0.5 * TUNING.gravity * t * j;
    water.v[k * 3 + 2] = (tz / t) * j + (fxRng.next() - 0.5);
    water.life[k] = t * 1.1;
  }
  if (fxTick % 6 === 0) tone({ type: 'sine', freq: 200, dur: 0.12, vol: 0.05, noise: 1 });
}

// ---------- Caméra ----------
let camA = 0;
function snapCamera() {
  camA = player.a;
  const v = player.veh;
  const dist = v.rail ? 21 : TUNING.camDist + v.len * 0.55;
  camera.position.set(player.x - Math.sin(camA) * dist, v.rail ? 11 : TUNING.camHeight + v.len * 0.25, player.z - Math.cos(camA) * dist);
}
function updateCamera(dt) {
  const v = player.veh;
  let da = (game.mission?.regard?.() ?? player.a) - camA; // la mission peut montrer quelque chose (sauvetage, chat)
  da = Math.atan2(Math.sin(da), Math.cos(da));
  camA += da * Math.min(1, TUNING.camLag * dt);
  const dist = v.rail ? 21 : TUNING.camDist + v.len * 0.55;
  const h = v.rail ? 11 : TUNING.camHeight + v.len * 0.25;
  tmpV2.set(player.x - Math.sin(camA) * dist, h + player.y * 0.6, player.z - Math.cos(camA) * dist);
  // un bâtiment entre le véhicule et la caméra : on rapproche la caméra
  for (let k = 1; k <= 12; k++) {
    const f = k / 12;
    const cx = player.x + (tmpV2.x - player.x) * f, cz = player.z + (tmpV2.z - player.z) * f;
    if (town.blocked(cx, cz, 0.6)) {
      const g = Math.max(0.15, (k - 1.5) / 12);
      tmpV2.x = player.x + (tmpV2.x - player.x) * g;
      tmpV2.z = player.z + (tmpV2.z - player.z) * g;
      tmpV2.y += (1 - g) * 3;
      break;
    }
  }
  // à grande vitesse la caméra ne décroche pas : 2 m de recul en plus, pas davantage
  const fast = Math.max(0, Math.abs(player.speed) - 32);
  const lead = Math.max(0, fast / 8 - 2 * clamp(fast / 50, 0, 1));
  tmpV2.x += Math.sin(player.a) * lead;
  tmpV2.z += Math.cos(player.a) * lead;
  camera.position.x = damp(camera.position.x, tmpV2.x, 8, dt);
  camera.position.y = damp(camera.position.y, tmpV2.y, 6, dt);
  camera.position.z = damp(camera.position.z, tmpV2.z, 8, dt);
  const fov = TUNING.fovBase + TUNING.fovSpeed * clamp(Math.abs(player.speed) / 35, 0, 1) + TUNING.fovFast * clamp(fast / 60, 0, 1);
  if (Math.abs(camera.fov - fov) > 0.05) {
    camera.fov = damp(camera.fov, fov, 3, dt);
    camera.updateProjectionMatrix();
  }
}
function orbitCamera(dt) {
  const a = game.t * 0.08;
  camera.position.set(Math.sin(a) * 110, 60, Math.cos(a) * 110);
  player.x = player.z = 0;
}

// ---------- Dessin ----------
let shownMode = null;
const mapArgs = { visible: false, x: 0, z: 0, a: 0, mission: null, t: 0 }; // réutilisé à chaque image
function render() {
  const m = player.model;
  if (m) {
    m.root.position.set(player.x, player.y, player.z);
    m.root.rotation.y = player.a;
    m.body.rotation.z = player.veh.moto ? player.lean : -player.lean; // une moto penche vers l'intérieur du virage, une voiture vers l'extérieur
    // tangage sur la pente / en l'air
    m.body.rotation.x = player.air ? clamp(-player.vy * 0.03, -0.3, 0.3) : player.y > 0.05 ? -0.26 : 0;
    m.body.scale.set(1 + (1 - player.squash) * 0.5, player.squash, 1 + (1 - player.squash) * 0.5);
    if (player.veh.rail) {
      for (let i = 0; i < wagons.length; i++) {
        // wagons collés à la locomotive (longueurs tirées des modèles)
        const lw = wagons[0].extra.size ? wagons[0].extra.size.z : 5.4;
        town.rail.sample(player.s - (VEHICLE.train.len + lw) / 2 - 0.6 - i * (lw + 0.6), railOut);
        wagons[i].root.position.set(railOut.x, 0, railOut.z);
        wagons[i].root.rotation.y = Math.atan2(railOut.dx, railOut.dz);
      }
    }
  }
  drawWater();
  // Flèche et colonne
  const tg = game.mode === 'play' && game.mission ? game.mission.target : null;
  arrow.visible = beacon.visible = !!tg;
  if (tg) {
    // flèche posée au sol devant le véhicule (comme un GPS)
    const ahead = player.veh.len * 0.5 + 4.5;
    arrow.position.set(player.x + Math.sin(camA) * ahead, player.y + 0.5 + Math.sin(game.t * 5) * 0.12, player.z + Math.cos(camA) * ahead);
    const vers = player.veh.rail ? tg : gps.dir; // suit les rues
    arrow.rotation.y = Math.atan2(vers.x - player.x, vers.z - player.z);
    const near = Math.hypot(tg.x - player.x, tg.z - player.z) < 10;
    arrow.visible = !near;
    beacon.position.set(tg.x, 0, tg.z);
    beacon.material.opacity = 0.16 + Math.sin(game.t * 3) * 0.06;
  }

  gps.draw(game.t, !!tg && !player.veh.rail);

  suivreSoleil(tmpV.set(player.x, 0, player.z));
  if (game.mode === 'play') camera.lookAt(player.x + Math.sin(camA) * 4, player.y + 1.2, player.z + Math.cos(camA) * 4);
  else camera.lookAt(0, 0, 0);
  const o = juice.offset;
  camera.position.x += o.x * 0.03;
  camera.position.y += o.y * 0.03;
  town.animer(camera, game.t);
  ciel.suivre(camera, game.t);
  three.render();
  camera.position.x -= o.x * 0.03;
  camera.position.y -= o.y * 0.03;

  ui.syncFlash();
  if (game.mode !== shownMode) {
    shownMode = game.mode; // le DOM ne change qu'au changement d'écran
    garageBtn.classList.toggle('hidden', game.mode !== 'play');
    creditsEl.classList.toggle('hidden', game.mode !== 'title');
    versionEl.classList.toggle('hidden', game.mode !== 'title');
  }
  mapArgs.visible = game.mode === 'play';
  mapArgs.x = player.x;
  mapArgs.z = player.z;
  mapArgs.a = camA;
  mapArgs.mission = game.mission;
  mapArgs.t = game.t;
  minimap.draw(mapArgs);
  speedo.draw(mapArgs.visible, player.speed, player.veh ? player.veh.top : 30);
  if (game.mode === 'play') {
    const label = game.mission ? game.mission.label() : '...';
    const t = game.mission ? Math.ceil(game.mTime) : '';
    const warn = game.mission && game.mTime < 10 ? ' warn' : '';
    ui.setHud(
      `<span class="vv-veh">${player.veh.name}<small>niveau ${level() + 1}</small></span>` +
        `<span class="vv-mis"><i>${game.mission ? missions.PICTOS[game.mission.key] ?? '' : ''}</i>${label}${jauge(game.mission)}</span>` +
        `<span class="vv-right"><span class="vv-time${warn}">${t}</span><span class="vv-star${game.starPop > 0 ? ' pop' : ''}">★ ${game.stars}</span></span>`,
    );
    btnA?.classList.toggle('appel', !!game.mission?.wants?.() && !input.down('action'));
  } else ui.setHud('');
}
// Avancement sans lire : un rond par chose à faire, ou une barre s'il y en a beaucoup
function jauge(m) {
  const p = m?.progress?.();
  if (!p || p[1] < 1) return '';
  const [k, n] = p;
  if (n <= 8 && Number.isInteger(n)) return `<span class="vv-ronds">${'<b class="on"></b>'.repeat(Math.floor(k))}${'<b></b>'.repeat(Math.max(0, n - Math.floor(k)))}</span>`;
  return `<span class="vv-barre"><b style="width:${Math.round((k / n) * 50) * 2}%"></b></span>`;
}

// ---------- Lancement ----------
const loop = startGame({
  update,
  render,
  debugInfo: three.info,
  state: () => ({
    mode: game.mode,
    look: LOOK.key,
    veh: player.id,
    x: +player.x.toFixed(1),
    z: +player.z.toFixed(1),
    y: +player.y.toFixed(2),
    a: +player.a.toFixed(2),
    speed: +player.speed.toFixed(1),
    air: player.air,
    surface: town.surfaceAt(player.x, player.z),
    mission: game.mission ? game.mission.key : null,
    mi: game.mission?.info?.() ?? null,
    label: game.mission ? game.mission.label() : null,
    missionTime: +game.mTime.toFixed(1),
    level: level(),
    stars: game.stars,
    done: game.done,
    failed: game.failed,
    bumps: game.bumps,
    jumps: game.jumps,
    backs: game.backs,
    target: game.mission?.target ? { x: +game.mission.target.x.toFixed(1), z: +game.mission.target.z.toFixed(1) } : null,
  }),
  onPause(paused) {
    if (game.mode !== 'play') return;
    loop.pause(paused);
    if (paused) ui.show({ title: 'Pause', button: 'Reprendre', onClick: () => { loop.pause(false); ui.hide(); } });
    else ui.hide();
  },
});

camera.position.set(0, 60, 110);
// Accès pour les tests automatiques (téléporter, lire l'état interne)
if (params.test) window.__vv = { use: useVehicle, vehicles: VEHICLES.map((v) => v.id), player, game, town, missions, scene, camera, three, tp(x, z, a = player.a) { Object.assign(player, { x, z, a, speed: 0 }); } };
if (params.test && params.get('screen') !== 'title') {
  if (params.get('reset') !== null) {
    game.stars = 0;
    game.levels = {};
  }
  game.mode = 'play';
  useVehicle(params.get('veh') || 'pompier');
} else {
  ui.show({
    title: meta.title,
    text: 'Choisis un véhicule et fais son métier !\n' + (isTouch ? 'Appuie sur la pédale pour avancer, lâche pour freiner' : '↑ avancer (lâche pour freiner) · ← → tourner · Espace = action · X = garage'),
    button: 'Au garage',
    onClick: openPicker,
  });
}
