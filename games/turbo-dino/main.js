// Turbo Dino : course de karts sur une île à dinosaures.
// Gaz automatique, on tourne et on déclenche le turbo (rempli par les bonbons).
import {
  startGame, createUI, createTouchControls, input, isTouch, juice, sfx, tone, rng, createRng, params, pickLook,
  palettes, applyPalette, store, damp, clamp,
} from '@kit/index.js';
import { THREE, createThree, createParticles3D } from '@kit/three.js';
import '@kit/ui.css';
import './style.css';
import meta from './game.json';
import { buildTrack } from './track.js';
import { kartGeometry, candyGeometry, treeGeometry, palmGeometry, dinoGeometry, blobTexture, paint, mergeGeometries } from './models.js';

// ---------- Réglages ----------
const TUNING = {
  laps: 3,
  countdown: 3,
  vmax: 30, // m/s sur la route
  vBoost: 42,
  accel: 16,
  turn: 1.9, // rad/s à pleine direction
  steerResp: 9, // lissage de la direction
  assist: 0.9, // rad/s : aide au volant sans appui (joueur)
  gravity: 32,
  rampLift: 0.3, // vitesse verticale au décollage = vitesse × rampLift
  kartRadius: 1.1,
  turboTime: 1.3, // s par segment de jauge
  gaugeMax: 3,
  candyFill: 0.34, // part de segment par bonbon (3 bonbons = 1 turbo)
  candyRespawn: 5,
  padBoost: 0.9,
  drift1: 0.7, // s de virage tenu pour les étincelles bleues
  drift2: 1.5, // orange
  mini1: 0.45, // durée du mini-turbo
  mini2: 0.9,
  spinTime: 0.9, // toupie après un rocher
  rocksPerLap: 7,
  rockWarn: 1.2, // s entre l'ombre et l'impact
  aiBase: [0.86, 0.9, 0.93, 0.96], // vitesse des 4 adversaires (× vmax)
  aiLap3: 0.04, // bonus au dernier tour
  rubber: 0.6, // élastique : écart en tours × rubber
  rubberMax: 0.14,
  camDist: 7.5,
  camHeight: 3.3,
  fov: 62,
  fovBoost: 14,
};

// ---------- Variantes visuelles (?look=xxx) ----------
const LOOKS = {
  jurassique: {
    palette: { bg: '#2a1e17', fg: '#fff6e5', primary: '#ff5d3a', secondary: '#ffd23f', accent: '#5ad1e8', danger: '#7a3b22', muted: '#6f8f3a' },
    sky: '#ffcf8a', ground: '#7f9f3c', road: '#c9b28f', roadMark: '#efe2c8', kerbA: '#ff5d3a', kerbB: '#fff6e5',
    wallA: '#8a5a33', wallB: '#c99559', ramp: '#8a5a33', pad: '#5ad1e8', line: '#fff6e5', lineDark: '#2a1e17',
    trunk: '#7a4e2c', leaves: '#3f7a2e', leaves2: '#5c9a35', rock: '#7d6a5a', volcano: '#5a4436', lava: '#ff7a1f',
    dino: '#5f9b6b', dinoBelly: '#b9d98b', mountains: '#9a8a74', candyA: '#ff4f8b', candyB: '#ffd23f',
    karts: ['#ff5d3a', '#3a8dde', '#ffd23f', '#9b5de5', '#2ec4b6'],
    light: [1.7, 2.2],
  },
};
const LOOK = pickLook(LOOKS);
const PAL = applyPalette(LOOK.palette);

// ---------- Circuit ----------
const TRACK_DEF = {
  points: [
    [0, -60], [0, 40], [10, 90], [45, 120], [95, 125], [130, 100], [140, 60], [118, 25], [124, -12],
    [160, -36], [185, -80], [172, -130], [125, -152], [75, -152], [35, -140], [8, -108],
  ],
  samples: 640,
  width: 15,
  wall: 1.6,
  ramps: [{ at: 0.6, len: 14, h: 1.7 }, { at: 0.13, len: 12, h: 1.3 }],
  pads: [{ at: 0.04, side: 1 }, { at: 0.04, side: -1 }, { at: 0.36, side: -1 }, { at: 0.8, side: 1 }],
  // zones où les rochers peuvent tomber (fractions du tour, loin des tremplins)
  rockZones: [[0.2, 0.3], [0.42, 0.55], [0.68, 0.78], [0.86, 0.95]],
};

const VOLCANO = { x: 72, z: -20 };

// ---------- Mise en place ----------
const three = createThree({ background: LOOK.sky, fog: [140, 420], shadows: false, far: 600, fov: TUNING.fov });
const { scene, camera } = three;
three.hemi.intensity = LOOK.light[0];
three.sun.intensity = LOOK.light[1];
three.sun.position.set(60, 100, 30);
const ui = createUI();
const particles = createParticles3D(scene, { max: 1500, size: 0.35 });
createTouchControls({ left: ['left', 'right'], right: ['action'], labels: { action: 'TURBO' } });

const track = buildTrack(TRACK_DEF, LOOK);
scene.add(track.group);
const N = track.N;

// Objets temporaires réutilisés (aucune allocation dans la boucle)
const tmpV = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpS = new THREE.Vector3();
const tmpE = new THREE.Euler();
const fxPos = new THREE.Vector3();
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// ---------- Décor (InstancedMesh, graine fixe : l'île est toujours la même) ----------
const decoRng = createRng(7);
const lambert = (o = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
{
  const ground = new THREE.Mesh(new THREE.CircleGeometry(520, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: LOOK.ground }));
  ground.position.y = -0.02;
  scene.add(ground);

  const place = (count, minDist, maxDist, area) => {
    const out = [];
    let guard = 0;
    while (out.length < count && guard++ < count * 40) {
      const x = decoRng.range(area[0], area[1]), z = decoRng.range(area[2], area[3]);
      const d = track.distToTrack(x, z);
      if (d < minDist || d > maxDist) continue;
      if (Math.hypot(x - VOLCANO.x, z - VOLCANO.z) < 30) continue; // volcan
      out.push([x, z]);
    }
    return out;
  };
  const instanced = (geo, spots, scale) => {
    const m = new THREE.InstancedMesh(geo, lambert({ flatShading: true }), spots.length);
    spots.forEach(([x, z], i) => {
      const k = decoRng.range(scale[0], scale[1]);
      tmpQ.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, decoRng.range(0, Math.PI * 2));
      m.setMatrixAt(i, tmpM.compose(tmpV.set(x, 0, z), tmpQ, tmpS.set(k, k, k)));
    });
    m.computeBoundingSphere();
    scene.add(m);
    return m;
  };
  const area = [-120, 300, -280, 250];
  instanced(treeGeometry(LOOK.trunk, LOOK.leaves, LOOK.leaves2), place(110, track.wallAt + 5, 90, area), [0.8, 1.6]);
  instanced(palmGeometry(LOOK.trunk, LOOK.leaves2), place(60, track.wallAt + 4, 40, area), [0.8, 1.2]);
  instanced(paint(new THREE.DodecahedronGeometry(1.2, 0), LOOK.rock), place(70, track.wallAt + 3, 60, area), [0.6, 2.2]);
  instanced(dinoGeometry(LOOK.dino, LOOK.dinoBelly), place(5, track.wallAt + 18, 45, area), [0.9, 1.3]);

  // Volcan au centre (qui crache les rochers)
  const volcano = new THREE.Mesh(paint(new THREE.CylinderGeometry(9, 30, 34, 12, 1, true).translate(VOLCANO.x, 17, VOLCANO.z), LOOK.volcano), lambert({ flatShading: true }));
  const lava = new THREE.Mesh(new THREE.CircleGeometry(9, 12).rotateX(-Math.PI / 2).translate(VOLCANO.x, 33.5, VOLCANO.z), new THREE.MeshBasicMaterial({ color: LOOK.lava }));
  scene.add(volcano, lava);

  // Montagnes à l'horizon
  const mts = [];
  for (let k = 0; k < 26; k++) {
    const a = (k / 26) * Math.PI * 2, r = decoRng.range(330, 400), h = decoRng.range(40, 90);
    mts.push(paint(new THREE.ConeGeometry(decoRng.range(40, 70), h, 5).translate(VOLCANO.x + Math.cos(a) * r, h / 2 - 2, VOLCANO.z + Math.sin(a) * r), LOOK.mountains));
  }
  const merged = new THREE.Mesh(mergeGeometries(mts), lambert({ flatShading: true, fog: false }));
  scene.add(merged);
}
// ---------- Ombres pastille (karts + rochers) ----------
const MAX_ROCKS = TUNING.rocksPerLap * 2;
const blobs = new THREE.InstancedMesh(
  new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false }),
  5 + MAX_ROCKS,
);
blobs.frustumCulled = false;
scene.add(blobs);

// ---------- Karts ----------
const kartMat = lambert({ flatShading: true });
const NAMES = ['Toi', 'Rex', 'Ptéra', 'Tricé', 'Stégo'];
const karts = LOOK.karts.map((body, n) => {
  const geo = kartGeometry({ body, accent: n === 0 ? PAL.secondary : '#fff6e5', suit: n === 0 ? PAL.accent : body, helmet: n === 0 ? PAL.secondary : '#fff6e5', dark: PAL.bg, tire: '#2a2420' });
  const mesh = new THREE.Mesh(geo, kartMat);
  scene.add(mesh);
  return {
    n, name: NAMES[n], player: n === 0, mesh,
    x: 0, z: 0, y: 0, vy: 0, ang: 0, speed: 0, steer: 0, idx: 0, lat: 0, f: 0, lap: 0,
    air: false, wasRamp: false, spin: 0, boostT: 0, gauge: 0, driftT: 0, driftLvl: 0,
    wallCd: 0, padCd: 0, turboCd: 0, factor: 1, pushX: 0, pushZ: 0, finished: false, time: 0,
    ai: { lane: 0, laneTarget: 0, next: 0, base: 1 },
    squash: 1, tilt: 0, landed: 0,
  };
});
const player = karts[0];

// ---------- Bonbons (rangées en travers de la piste) ----------
const CANDY_ROWS = [0.09, 0.25, 0.33, 0.47, 0.57, 0.72, 0.9];
const candies = [];
for (const at of CANDY_ROWS) {
  const i = Math.round(at * N);
  for (let c = -2; c <= 2; c++) {
    const lat = c * 2.6;
    candies.push({ x: track.cx[i] + track.nx[i] * lat, z: track.cz[i] + track.nz[i] * lat, y: 1 + track.height[i], active: true, t: 0, phase: c });
  }
}
const candyMesh = new THREE.InstancedMesh(candyGeometry(LOOK.candyA, LOOK.candyB), lambert(), candies.length);
candyMesh.frustumCulled = false;
scene.add(candyMesh);

// ---------- Rochers du volcan ----------
const rocks = Array.from({ length: MAX_ROCKS }, () => ({ x: 0, z: 0, y: 0, idx: 0, lat: 0, state: 0, t: 0 })); // state 0 libre, 1 chute, 2 au sol
const rockMesh = new THREE.InstancedMesh(paint(new THREE.DodecahedronGeometry(1.3, 0), LOOK.volcano), lambert({ flatShading: true }), MAX_ROCKS);
rockMesh.frustumCulled = false;
scene.add(rockMesh);

// ---------- État ----------
const game = {
  mode: 'title', // title | count | race | finish | results
  t: 0,
  count: 0,
  raceTime: 0,
  place: 5,
  shownPlace: 5,
  candiesTaken: 0,
  finishOrder: [],
  finishT: 0,
  best: store.get('bestTime', 0),
  newBest: false,
  camAng: 0,
  camX: 0, camY: 0, camZ: 0,
  fov: TUNING.fov,
  rocksLap: 0,
  events: { turbo: 0, mini: 0, candy: 0, jump: 0, wall: 0, rock: 0, pass: 0, ready: 0, drift: 0, quake: 0 },
  engineT: 0,
  stats: { turbo: 0, mini: 0, jump: 0, wall: 0, rock: 0, pass: 0, maxY: 0 },
};

function placeOnGrid() {
  karts.forEach((k, r) => {
    // le joueur part 4e sur 5 : il a des karts à doubler dès le départ
    const slot = [3, 0, 1, 2, 4][r];
    const back = 8 + slot * 5;
    const i = N - back;
    const lat = slot % 2 ? -3.2 : 3.2;
    k.x = track.cx[i] + track.nx[i] * lat;
    k.z = track.cz[i] + track.nz[i] * lat;
    k.y = 0; k.vy = 0; k.ang = track.ang[i]; k.speed = 0; k.steer = 0;
    k.idx = i; k.lat = lat; k.lap = 0; k.air = false; k.spin = 0; k.boostT = 0; k.gauge = 0;
    k.driftT = 0; k.driftLvl = 0; k.finished = false; k.time = 0; k.pushX = k.pushZ = 0;
    k.ai.lane = lat; k.ai.laneTarget = lat; k.ai.next = rng.range(2, 5);
    k.ai.base = k.player ? 1 : TUNING.aiBase[r - 1];
  });
}

function start() {
  placeOnGrid();
  for (const c of candies) c.active = true;
  for (const r of rocks) r.state = 0;
  game.mode = 'count';
  game.count = params.test ? 1 : TUNING.countdown;
  game.raceTime = 0;
  game.candiesTaken = 0;
  game.finishOrder.length = 0;
  game.rocksLap = 0;
  game.newBest = false;
  for (const key in game.stats) game.stats[key] = 0;
  game.camAng = player.ang;
  game.camX = player.x - Math.sin(player.ang) * TUNING.camDist;
  game.camZ = player.z - Math.cos(player.ang) * TUNING.camDist;
  game.camY = TUNING.camHeight;
  ui.hide();
  sfx.select();
}

const progress = (k) => (k.finished ? 100 - game.finishOrder.indexOf(k) : k.lap + k.idx / N);

// ---------- Logique d'un kart ----------
function updateKart(k, dt, steerIn, turbo) {
  const T = TUNING;
  if (k.spin > 0) {
    k.spin -= dt;
    steerIn = 0;
    turbo = false;
  }
  if (k.boostT > 0) k.boostT -= dt;
  if (k.wallCd > 0) k.wallCd -= dt;
  if (k.padCd > 0) k.padCd -= dt;
  k.squash = damp(k.squash, 1, 12, dt);

  // turbo
  if (k.turboCd > 0) k.turboCd -= dt;
  if (turbo && k.gauge >= 1 && k.turboCd <= 0) {
    // se cumule avec un mini-turbo en cours, plafonné à deux segments
    k.gauge -= 1;
    k.turboCd = 0.4;
    k.boostT = Math.min(2 * T.turboTime, Math.max(0, k.boostT) + T.turboTime);
    if (k.player) game.events.turbo++;
  }

  // vitesse : gaz automatique
  let vmax = T.vmax * k.factor;
  if (k.boostT > 0) vmax = T.vBoost * Math.min(1, k.factor + 0.08);
  if (k.spin > 0) vmax = T.vmax * 0.3;
  if (k.speed < vmax) k.speed = Math.min(vmax, k.speed + T.accel * (k.boostT > 0 ? 2.2 : 1 - 0.5 * k.speed / T.vmax) * dt);
  else k.speed = damp(k.speed, vmax, 2.5, dt);

  // direction
  k.steer = damp(k.steer, steerIn, T.steerResp, dt);
  const eff = Math.min(1, k.speed / 6) * (1 - 0.25 * k.speed / T.vBoost);
  if (!k.air) k.ang -= k.steer * T.turn * eff * dt;
  if (k.player && steerIn === 0 && !k.air && k.spin <= 0) {
    // vise un cap qui ramène doucement vers le milieu si on frôle un bord
    const edge = clamp((Math.abs(k.lat) - (track.half - 2)) / 3, 0, 1) * Math.sign(k.lat);
    const d = wrap(track.ang[k.idx] - edge * 0.25 - k.ang);
    if (Math.abs(d) < 1.2) k.ang += Math.sign(d) * Math.min(Math.abs(d), T.assist * dt);
  }

  // déplacement
  k.x += Math.sin(k.ang) * k.speed * dt + k.pushX * dt;
  k.z += Math.cos(k.ang) * k.speed * dt + k.pushZ * dt;
  const am = Math.exp(-dt * 6);
  k.pushX *= am;
  k.pushZ *= am;

  // position sur la piste, tours
  const prev = k.idx;
  const loc = track.locate(k.x, k.z, k.idx);
  k.idx = loc.i;
  k.lat = loc.lateral;
  k.f = loc.f;
  if (prev > N * 0.8 && k.idx < N * 0.2) {
    k.lap++;
    if (k.lap > T.laps && !k.finished) finishKart(k);
  } else if (prev < N * 0.2 && k.idx > N * 0.8) k.lap--;

  // sol et sauts
  const ground = Math.abs(k.lat) < track.half ? track.groundAt(k.idx, k.f) : 0;
  if (k.air) {
    k.vy -= T.gravity * dt;
    k.y += k.vy * dt;
    if (k.y <= ground) {
      k.y = ground;
      k.air = false;
      k.squash = 0.65;
      if (k.player) {
        game.events.jump++;
        k.landed = 1;
      }
    }
  } else if (ground < k.y - 0.3 && k.speed > 5) {
    k.air = true;
    k.vy = k.wasRamp ? k.speed * T.rampLift : 0;
    if (k.wasRamp) k.squash = 1.3;
  } else k.y = ground;
  k.wasRamp = track.isRamp[k.idx] === 1 && Math.abs(k.lat) < track.half;

  // flèches turbo
  if (!k.air) {
    for (let p = 0; p < track.pads.length; p++) {
      const pad = track.pads[p];
      const d = (k.idx - pad.i + N) % N;
      if (d <= pad.len && Math.abs(k.lat - pad.lat) < pad.half) {
        if (k.padCd <= 0 && k.player) game.events.mini++;
        k.boostT = Math.max(k.boostT, T.padBoost);
        k.padCd = 0.5;
      }
    }
  }

  // murs : rebond doux, le kart se remet dans le sens de la piste
  const lim = track.wallAt - T.kartRadius;
  if (Math.abs(k.lat) > lim) {
    const s = Math.sign(k.lat), over = Math.abs(k.lat) - lim;
    k.x -= track.nx[k.idx] * s * over;
    k.z -= track.nz[k.idx] * s * over;
    k.lat = s * lim;
    k.pushX = -track.nx[k.idx] * s * 5;
    k.pushZ = -track.nz[k.idx] * s * 5;
    k.ang += wrap(track.ang[k.idx] - k.ang) * 0.3;
    if (k.wallCd <= 0) {
      k.speed *= 0.82;
      if (k.player) game.events.wall++;
    }
    k.wallCd = 0.3;
  }

  // virage tenu : étincelles puis mini-turbo en sortie
  if (!k.air && k.spin <= 0 && Math.abs(k.steer) > 0.65 && k.speed > T.vmax * 0.55) {
    k.driftT += dt;
    const lvl = k.driftT > T.drift2 ? 2 : k.driftT > T.drift1 ? 1 : 0;
    if (lvl > k.driftLvl && k.player) game.events.drift++;
    k.driftLvl = lvl;
  } else {
    if (k.driftLvl > 0 && !k.air) {
      k.boostT = Math.max(k.boostT, k.driftLvl === 2 ? T.mini2 : T.mini1);
      if (k.player) game.events.mini++;
    }
    k.driftT = 0;
    k.driftLvl = 0;
  }

  // bonbons
  for (let c = 0; c < candies.length; c++) {
    const cd = candies[c];
    if (!cd.active) continue;
    const dx = cd.x - k.x, dz = cd.z - k.z;
    if (dx * dx + dz * dz < 2.6 && Math.abs(cd.y - 1 - k.y) < 1.8) {
      cd.active = false;
      cd.t = T.candyRespawn;
      const before = Math.floor(k.gauge);
      k.gauge = Math.min(T.gaugeMax, k.gauge + T.candyFill);
      if (k.player && Math.floor(k.gauge) > before) game.events.ready++;
      if (k.player) {
        game.candiesTaken++;
        game.events.candy++;
        fxPos.set(cd.x, cd.y, cd.z);
        particles.burst({ position: fxPos, count: 14, colors: [LOOK.candyA, LOOK.candyB, '#ffffff'], speed: [3, 7], lift: 2 });
      }
    }
  }

  // rochers
  for (let r = 0; r < rocks.length; r++) {
    const rk = rocks[r];
    if (rk.state !== 2 || k.spin > 0 || k.air) continue;
    const dx = rk.x - k.x, dz = rk.z - k.z;
    if (dx * dx + dz * dz < 4.4) {
      k.spin = T.spinTime;
      k.speed *= 0.45;
      k.boostT = 0;
      k.driftT = 0;
      k.driftLvl = 0;
      rk.state = 0; // le rocher éclate
      fxPos.set(rk.x, 1, rk.z);
      particles.burst({ position: fxPos, count: 26, colors: [LOOK.volcano, LOOK.rock, LOOK.lava], speed: [4, 9], lift: 4 });
      if (k.player) game.events.rock++;
    }
  }
}

function finishKart(k) {
  k.finished = true;
  k.time = game.raceTime;
  game.finishOrder.push(k);
  if (k.player) {
    game.mode = 'finish';
    game.finishT = 0;
    game.place = game.finishOrder.length;
    const prevBest = store.get('bestTime', 0);
    game.newBest = !prevBest || game.raceTime < prevBest;
    if (game.newBest) store.set('bestTime', +game.raceTime.toFixed(2));
    game.best = store.get('bestTime', 0);
    juiceFinish();
  }
}

// ---------- Pilote automatique (adversaires, et le joueur après l'arrivée) ----------
function aiInput(k, dt) {
  const ai = k.ai;
  ai.next -= dt;
  if (ai.next <= 0) {
    ai.laneTarget = rng.range(-1, 1) * (track.half - 2.5);
    ai.next = rng.range(3, 6);
  }
  // évite les rochers posés devant
  for (let r = 0; r < rocks.length; r++) {
    const rk = rocks[r];
    if (rk.state === 0) continue;
    const ahead = (rk.idx - k.idx + N) % N;
    if (ahead < 30 && Math.abs(ai.laneTarget - rk.lat) < 3) ai.laneTarget = rk.lat + (rk.lat > 0 ? -4 : 4);
  }
  ai.lane = damp(ai.lane, ai.laneTarget, 1.2, dt);
  const look = 7 + k.speed * 0.45;
  const j = (k.idx + Math.round(look / track.step)) % N;
  const tx = track.cx[j] + track.nx[j] * ai.lane, tz = track.cz[j] + track.nz[j] * ai.lane;
  const err = wrap(Math.atan2(tx - k.x, tz - k.z) - k.ang);
  const steer = clamp(-err * 3, -1, 1);
  // turbo dans les lignes droites
  const far = (k.idx + Math.round(40 / track.step)) % N;
  const straight = Math.abs(wrap(track.ang[far] - track.ang[k.idx])) < 0.25;
  aiOut.steer = steer;
  aiOut.turbo = straight && k.gauge >= 1 && rng.chance(0.02);
  return aiOut;
}
const aiOut = { steer: 0, turbo: false };

// ---------- Rochers ----------
function dropRocks() {
  game.events.quake++;
  let n = 0;
  for (const zone of TRACK_DEF.rockZones) {
    for (let m = 0; m < 2 && n < TUNING.rocksPerLap; m++, n++) {
      const rk = rocks.find((r) => r.state === 0);
      if (!rk) return;
      const i = Math.round(rng.range(zone[0], zone[1]) * N);
      rk.idx = i;
      rk.lat = rng.range(-1, 1) * (track.half - 2);
      rk.x = track.cx[i] + track.nx[i] * rk.lat;
      rk.z = track.cz[i] + track.nz[i] * rk.lat;
      rk.state = 1;
      rk.t = TUNING.rockWarn + rng.range(0, 1.5);
      rk.y = 40;
    }
  }
}

function updateRocks(dt) {
  for (const rk of rocks) {
    if (rk.state !== 1) continue;
    rk.t -= dt;
    rk.y = Math.max(0.9, rk.t * 30);
    if (rk.t <= 0) {
      rk.state = 2;
      rk.y = 0.9;
      fxPos.set(rk.x, 0.5, rk.z);
      particles.burst({ position: fxPos, count: 18, colors: [LOOK.rock, LOOK.road], speed: [2, 6], lift: 3 });
      const d = Math.hypot(rk.x - player.x, rk.z - player.z);
      if (d < 50) {
        juice.shake(0.25 * (1 - d / 50));
        tone({ noise: true, freq: 500, to: 60, dur: 0.35, vol: 0.35 * (1 - d / 50) });
      }
    }
  }
}

// ---------- Juice ----------
function juiceFinish() {
  // ralenti sur la ligne
  loop.timeScale = 0.35;
  juice.after(0.45, () => (loop.timeScale = 1));
  sfx.powerup();
  tone({ type: 'square', freq: 523, dur: 0.12, vol: 0.15, delay: 0.25 });
  tone({ type: 'square', freq: 659, dur: 0.12, vol: 0.15, delay: 0.37 });
  tone({ type: 'square', freq: 784, dur: 0.35, vol: 0.15, delay: 0.49 });
  fxPos.set(player.x, 2, player.z);
  particles.burst({ position: fxPos, count: 120, colors: [PAL.primary, PAL.secondary, PAL.accent, '#ffffff'], speed: [4, 12], lift: 8, lifeTime: [0.8, 1.6], gravity: -9 });
}

function playerFeedback(dt) {
  const e = game.events, st = game.stats;
  st.turbo += e.turbo; st.mini += e.mini; st.jump += e.jump; st.wall += e.wall; st.rock += e.rock; st.pass += e.pass;
  st.maxY = Math.max(st.maxY, player.y);
  if (e.turbo) {
    tone({ noise: true, freq: 300, to: 3000, dur: 0.5, vol: 0.35 });
    sfx.powerup();
    juice.shake(0.2);
  }
  if (e.mini) tone({ type: 'sawtooth', freq: 220, to: 660, dur: 0.25, vol: 0.12 });
  if (e.candy) {
    tone({ type: 'square', freq: 880 + (game.candiesTaken % 5) * 110, dur: 0.08, vol: 0.12, vary: 0 });
    juice.punch(game, 'gaugePunch', 0.5);
  }
  if (e.jump) {
    juice.shake(0.18);
    tone({ noise: true, freq: 900, to: 100, dur: 0.18, vol: 0.3 });
    fxPos.set(player.x, 0.3 + player.y, player.z);
    particles.burst({ position: fxPos, count: 16, colors: [LOOK.road, LOOK.ground], speed: [2, 5], lift: 1 });
  }
  if (e.wall) {
    sfx.hit();
    juice.shake(0.15);
  }
  if (e.rock) {
    sfx.hit();
    juice.shake(0.5);
    juice.hitstop(0.06);
    juice.flash(PAL.danger, 0.15, 0.3);
  }
  if (e.pass) sfx.select();
  if (e.ready) {
    tone({ type: 'triangle', freq: 660, dur: 0.1, vol: 0.18, vary: 0 });
    tone({ type: 'triangle', freq: 990, dur: 0.2, vol: 0.18, vary: 0, delay: 0.09 });
  }
  if (e.drift) tone({ type: 'square', freq: player.driftLvl === 2 ? 1200 : 800, dur: 0.06, vol: 0.08 });
  if (e.quake) {
    // le volcan gronde et crache : on voit d'où viennent les rochers
    juice.shake(0.35);
    tone({ noise: true, freq: 220, to: 40, dur: 1.2, vol: 0.45 });
    fxPos.set(VOLCANO.x, 34, VOLCANO.z);
    particles.burst({ position: fxPos, count: 60, colors: [LOOK.lava, PAL.secondary, LOOK.volcano], speed: [6, 16], lift: 14, lifeTime: [1, 2], gravity: -14 });
  }
  e.turbo = e.mini = e.candy = e.jump = e.wall = e.rock = e.pass = e.ready = e.drift = e.quake = 0;

  // moteur : petits coups dont la hauteur suit la vitesse ("teuf-teuf" de kart)
  game.engineT -= dt;
  if (game.mode === 'race' && game.engineT <= 0) {
    const v = player.speed / TUNING.vmax;
    game.engineT = 0.11 - v * 0.05;
    tone({ type: 'sawtooth', freq: 55 + v * 70 + (player.boostT > 0 ? 40 : 0), dur: 0.08, vol: 0.035, vary: 0.03 });
  }

  // effets continus : flammes du turbo, étincelles
  const fwdX = Math.sin(player.ang), fwdZ = Math.cos(player.ang);
  if (player.boostT > 0) {
    fxPos.set(player.x - fwdX * 1.6, player.y + 0.6, player.z - fwdZ * 1.6);
    particles.burst({ position: fxPos, count: 3, colors: [PAL.secondary, PAL.primary, '#ffffff'], speed: [1, 3], lift: 1, lifeTime: [0.15, 0.3], gravity: 0 });
  }
  if (player.driftLvl > 0) {
    const side = player.steer > 0 ? 1 : -1;
    fxPos.set(player.x - fwdX * 1 + fwdZ * 0.9 * side, player.y + 0.2, player.z - fwdZ * 1 - fwdX * 0.9 * side);
    particles.burst({ position: fxPos, count: 2, colors: player.driftLvl === 2 ? [PAL.primary, PAL.secondary] : [PAL.accent, '#ffffff'], speed: [2, 4], lift: 1.5, lifeTime: [0.15, 0.3] });
  }
}
game.gaugePunch = 1;

// ---------- Boucle ----------
const steerOf = () => input.axis('left', 'right');
const turboOf = () => input.pressed('action') || input.pressed('up');

function update(dt) {
  game.t += dt;
  // bonbons qui reviennent
  for (const c of candies) if (!c.active && (c.t -= dt) <= 0) c.active = true;
  track.padMat.color.set(Math.sin(game.t * 10) > 0 ? LOOK.pad : '#ffffff');

  if (game.mode === 'title') {
    if (input.pressed('action')) start();
    return;
  }
  // écran de fin : la course continue derrière, Espace pour rejouer
  if (game.mode === 'results' && input.pressed('action')) {
    start();
    return;
  }
  if (game.mode === 'count') {
    const before = Math.ceil(game.count);
    game.count -= dt;
    if (Math.ceil(game.count) !== before) {
      if (game.count > 0) tone({ type: 'square', freq: 440, dur: 0.15, vol: 0.18 });
      else tone({ type: 'square', freq: 880, dur: 0.4, vol: 0.2 });
    }
    if (game.count <= 0) game.mode = 'race';
    updateCamera(dt);
    return;
  }

  game.raceTime += dt;
  // tours : rochers au 2e tour et après, adversaires au max au dernier
  const lead = Math.max(1, player.lap);
  if (lead >= 2 && game.rocksLap < lead && lead <= TUNING.laps) {
    game.rocksLap = lead;
    dropRocks();
  }
  updateRocks(dt);

  for (const k of karts) {
    if (k.player && game.mode === 'race') {
      updateKart(k, dt, steerOf(), turboOf());
      continue;
    }
    // élastique
    const diff = progress(player) - progress(k);
    const bonus = k.lap >= TUNING.laps ? TUNING.aiLap3 : 0;
    k.factor = k.player ? 0.85 : k.ai.base + bonus + clamp(diff * TUNING.rubber, -TUNING.rubberMax, TUNING.rubberMax);
    const a = aiInput(k, dt);
    updateKart(k, dt, a.steer, a.turbo);
  }
  collideKarts();

  // place du joueur
  if (game.mode === 'race') {
    let place = 1;
    const pp = progress(player);
    for (const k of karts) if (k !== player && progress(k) > pp) place++;
    if (place < game.shownPlace) game.events.pass++;
    if (place !== game.shownPlace) juice.punch(game, 'placePunch', 0.6);
    game.place = game.shownPlace = place;
  } else if (game.mode === 'finish') {
    game.finishT += dt;
    if (game.finishT > 3) showResults();
  }

  playerFeedback(dt);
  updateCamera(dt);
}
game.placePunch = 1;

function collideKarts() {
  for (let a = 0; a < karts.length; a++)
    for (let b = a + 1; b < karts.length; b++) {
      const A = karts[a], B = karts[b];
      const dx = B.x - A.x, dz = B.z - A.z;
      const d2 = dx * dx + dz * dz, min = TUNING.kartRadius * 2;
      if (d2 > min * min || d2 < 1e-6 || Math.abs(A.y - B.y) > 1) continue;
      const d = Math.sqrt(d2), push = (min - d) / 2, ux = dx / d, uz = dz / d;
      A.x -= ux * push; A.z -= uz * push;
      B.x += ux * push; B.z += uz * push;
      A.pushX -= ux * 3; A.pushZ -= uz * 3;
      B.pushX += ux * 3; B.pushZ += uz * 3;
    }
}

function updateCamera(dt) {
  const k = player;
  game.camAng += wrap(k.ang - game.camAng) * (1 - Math.exp(-dt * 5));
  const tx = k.x - Math.sin(game.camAng) * TUNING.camDist;
  const tz = k.z - Math.cos(game.camAng) * TUNING.camDist;
  game.camX = damp(game.camX, tx, 10, dt);
  game.camZ = damp(game.camZ, tz, 10, dt);
  game.camY = damp(game.camY, k.y * 0.6 + TUNING.camHeight, 6, dt);
  game.fov = damp(game.fov, TUNING.fov + (k.boostT > 0 ? TUNING.fovBoost : 0), 4, dt);
}

function showResults() {
  game.mode = 'results';
  const p = game.place;
  const titles = ['Victoire !', 'Deuxième !', 'Troisième !', 'Quatrième', 'Encore une !'];
  const best = game.best;
  ui.show({
    title: titles[p - 1],
    text: `${podium()}\n\nTemps : ${fmt(player.time)}${game.newBest ? '  (record !)' : ''}\nMeilleur temps : ${fmt(best)}\nBonbons : ${game.candiesTaken}`,
    button: 'Rejouer',
    onClick: start,
  });
}
function podium() {
  const order = [...game.finishOrder, ...karts.filter((k) => !k.finished).sort((a, b) => progress(b) - progress(a))];
  return order.slice(0, 3).map((k, i) => `${i + 1}. ${k.name}`).join('    ');
}
const fmt = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`;

// ---------- Dessin ----------
const hud = document.createElement('div');
hud.className = 'td-center';
document.body.appendChild(hud);
let lastCenter = '';

function render() {
  // karts
  for (let n = 0; n < karts.length; n++) {
    const k = karts[n];
    const spin = k.spin > 0 ? (k.spin / TUNING.spinTime) * Math.PI * 4 : 0;
    const roll = -k.steer * 0.08 * Math.min(1, k.speed / TUNING.vmax);
    k.mesh.position.set(k.x, k.y, k.z);
    tmpE.set(k.air ? -k.vy * 0.015 : 0, k.ang + spin, roll, 'YXZ');
    k.mesh.rotation.copy(tmpE);
    k.mesh.scale.set(2 - k.squash, k.squash, 2 - k.squash);
    tmpQ.identity();
    const s = 2.6 - Math.min(1.2, k.y * 0.3);
    blobs.setMatrixAt(n, tmpM.compose(tmpV.set(k.x, 0.06 + groundY(k), k.z), tmpQ, tmpS.set(s, 1, s * 1.3)));
  }
  // rochers et leur ombre (l'ombre grandit avant l'impact : on voit où ça tombe)
  for (let r = 0; r < rocks.length; r++) {
    const rk = rocks[r];
    tmpQ.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, r * 1.7 + rk.y * 0.2);
    const on = rk.state !== 0;
    rockMesh.setMatrixAt(r, tmpM.compose(tmpV.set(rk.x, on ? rk.y : -50, rk.z), tmpQ, tmpS.setScalar(on ? 1 : 0.001)));
    const sz = on ? (rk.state === 1 ? 4.5 - Math.min(2.5, rk.t * 1.5) : 3.4) : 0.001;
    tmpQ.identity();
    blobs.setMatrixAt(5 + r, tmpM.compose(tmpV.set(rk.x, on ? 0.07 : -50, rk.z), tmpQ, tmpS.set(sz, 1, sz)));
  }
  rockMesh.instanceMatrix.needsUpdate = true;
  blobs.instanceMatrix.needsUpdate = true;
  // bonbons qui tournent
  for (let c = 0; c < candies.length; c++) {
    const cd = candies[c];
    tmpQ.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, game.t * 3 + cd.phase);
    const s = cd.active ? 1 : 0.001;
    candyMesh.setMatrixAt(c, tmpM.compose(tmpV.set(cd.x, cd.y + Math.sin(game.t * 4 + cd.phase) * 0.2, cd.z), tmpQ, tmpS.setScalar(s)));
  }
  candyMesh.instanceMatrix.needsUpdate = true;

  // caméra
  const title = game.mode === 'title';
  if (title) {
    const a = game.t * 0.12;
    camera.position.set(VOLCANO.x + Math.cos(a) * 190, 90, VOLCANO.z + Math.sin(a) * 190);
    camera.lookAt(VOLCANO.x, 0, VOLCANO.z);
  } else {
    // en portrait (téléphone), caméra plus haute et plus plongeante : moins de ciel, plus de route
    const tall = camera.aspect < 1 ? 1 : 0;
    camera.position.set(game.camX, game.camY + tall * 3, game.camZ);
    const ahead = 5 + tall * 6;
    tmpV2.set(player.x + Math.sin(game.camAng) * ahead, player.y + 1.2 - tall * 1.2, player.z + Math.cos(game.camAng) * ahead);
    camera.lookAt(tmpV2);
  }
  // un adversaire qui frôle la caméra masquerait l'écran : on le cache un instant
  // (nettement plus près de la caméra que le joueur)
  const pdx = player.x - camera.position.x, pdz = player.z - camera.position.z;
  const near = Math.min(81, (pdx * pdx + pdz * pdz) * 0.6);
  for (let n = 1; n < karts.length; n++) {
    const k = karts[n];
    const cdx = k.x - camera.position.x, cdz = k.z - camera.position.z;
    k.mesh.visible = title || cdx * cdx + cdz * cdz > near;
    if (!k.mesh.visible) {
      blobs.setMatrixAt(n, tmpM.makeScale(0, 0, 0));
      blobs.instanceMatrix.needsUpdate = true;
    }
  }
  const portrait = camera.aspect < 1;
  const fov = (title ? 50 : game.fov) * (portrait ? 1.45 : 1);
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  const o = juice.offset;
  camera.position.x += o.x * 0.02;
  camera.position.y += o.y * 0.02;
  three.render();
  camera.position.x -= o.x * 0.02;
  camera.position.y -= o.y * 0.02;
  ui.syncFlash();

  // HUD
  if (game.mode === 'count' || game.mode === 'race' || game.mode === 'finish') {
    const lap = clamp(player.lap, 1, TUNING.laps);
    const segs = [0, 1, 2].map((i) => `<i style="--f:${clamp(player.gauge - i, 0, 1).toFixed(2)}"></i>`).join('');
    ui.setHud(
      `<div class="td-place" style="transform:scale(${game.placePunch.toFixed(2)})">${game.place}<small>${game.place === 1 ? 'er' : 'e'}</small></div>` +
      `<div class="td-lap">Tour ${lap}/${TUNING.laps}<br><span>${fmt(player.finished ? player.time : game.raceTime)}</span></div>` +
      `<div class="td-gauge${player.gauge >= 1 ? ' ready' : ''}" style="transform:scale(${game.gaugePunch.toFixed(2)})">${segs}<b>TURBO</b></div>`,
    );
  } else ui.setHud('');
  const center = game.mode === 'count' ? `<span class="td-count">${Math.ceil(game.count)}</span>`
    : game.mode === 'race' && game.raceTime < 0.8 ? '<span class="td-count go">Partez !</span>'
    : game.mode === 'finish' ? `<span class="td-count go">Arrivée !</span>` : '';
  if (center !== lastCenter) {
    hud.innerHTML = center;
    lastCenter = center;
  }
}
function groundY(k) {
  return Math.abs(k.lat) < track.half ? track.groundAt(k.idx, k.f) : 0;
}

// ---------- Lancement ----------
placeOnGrid();
const loop = startGame({
  update,
  render,
  debugInfo: three.info,
  state: () => ({
    mode: game.mode,
    look: LOOK.key,
    lap: player.lap,
    place: game.place,
    raceTime: +game.raceTime.toFixed(2),
    speed: +player.speed.toFixed(1),
    gauge: +player.gauge.toFixed(2),
    boost: +player.boostT.toFixed(2),
    air: player.air,
    y: +player.y.toFixed(2),
    lat: +player.lat.toFixed(2),
    idx: player.idx,
    candies: game.candiesTaken,
    stats: game.stats,
    rocks: rocks.filter((r) => r.state !== 0).length,
    trackLength: Math.round(track.length),
    trackMinGap: Math.round(track.minGap),
    ai: karts.slice(1).map((k) => ({ lap: k.lap, idx: k.idx, speed: +k.speed.toFixed(1) })),
  }),
  onPause(paused) {
    if (game.mode !== 'race') return;
    loop.pause(paused);
    if (paused) ui.show({ title: 'Pause', button: 'Reprendre', onClick: () => { loop.pause(false); ui.hide(); } });
    else ui.hide();
  },
});

ui.show({
  title: meta.title,
  text: (isTouch ? 'Le kart accélère tout seul.\n◀ ▶ pour tourner, TURBO pour foncer.' : 'Le kart accélère tout seul.\n← → pour tourner, Espace pour le turbo.') +
    '\nLes bonbons remplissent le turbo !' +(game.best ? `\nRecord : ${fmt(game.best)}` : ''),
  button: 'Jouer',
  onClick: start,
});
if (params.test && params.get('screen') !== 'title') start();
