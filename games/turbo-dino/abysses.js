// Turbo Dino, map « Abysses » : départ sur un ponton au soleil, la route plonge en spirale autour
// d'un mont sous-marin jusqu'au fond de l'océan, fait une grande boucle dans le noir et remonte au ponton.
// Le calmar géant et les créatures viendront ensuite (voir DESIGN.md, section Abysses).
// Même course que l'île (gaz auto, turbo, karts et pilotes), décor tout dessiné en code.
import {
  startGame, createUI, createTouchControls, input, isTouch, juice, rng, fxRng, createRng, params, pickLook,
  applyPalette, store, damp, clamp,
} from '@kit/index.js';
import { THREE, createThree, createParticles3D, createGLTFLoader } from '@kit/three.js';
import '@kit/ui.css';
import './style.css';
import { buildTrack } from './track.js';
import { blobTexture, paint, mergeGeometries } from './models.js';
import { PILOTES, KARTS, loadKartAssets, buildKart, setKartTime } from './karts.js';
import { createPicker } from './picker.js';
import { createSky } from './sky.js';
import { snd } from './sounds.js';
import { createMapButton } from './maps.js';
import { createSquid } from './squid.js';
import { createAbyssDeco, ABYSS_MODELS } from './abyssdeco.js';
import { createBeasts, BEAST_MODELS } from './abyssbeasts.js';
import { createGlassTube } from './abysstube.js';
import { createWreck } from './abysswreck.js';
import { createAbyssFx } from './abyssfx.js';
import { createLife, LIFE_MODELS } from './abysslife.js';
import { createRampNeon, createSpinRibbon } from './abyssneon.js';
import { createWow } from './abysswow.js';

// ---------- Réglages ----------
const TUNING = {
  laps: 3,
  countdown: 3,
  vmax: 30,
  vBoost: 40,
  accel: 15,
  turn: 1.85,
  steerResp: 9,
  assist: 0.9,
  gravity: 32,
  rampLift: 0.3,
  kartRadius: 1.1,
  turboTime: 1.3,
  gaugeMax: 3,
  pearlFill: 0.34, // part de segment par perle (3 perles = 1 turbo)
  pearlRespawn: 5,
  padBoost: 0.9,
  drift1: 0.7,
  drift2: 1.5,
  mini1: 0.45,
  mini2: 0.9,
  aiBase: [0.86, 0.9, 0.93, 0.96],
  aiLap3: 0.04,
  rubber: 0.6,
  rubberMax: 0.14,
  camDist: 6.4,
  camHeight: 3.3,
  fov: 62,
  fovBoost: 14,
  fovSpeed: 6,
  speedLines: 0.7,
  surface: 36, // hauteur de la surface de la mer (le fond est à 0)
  pontoon: 37, // hauteur de la route sur le ponton
  headlight: 70, // intensité des phares (au fond)
  abyss: 140,
  abyssEdge: 20, // échantillons de route posée, avant et après le verre, au bord du gouffre
  spinLen: 52, // m de la vrille dans le tube
  spinW: 3.3, // m : demi-largeur de la route de la vrille (le tube se resserre en haut)
  spinR: 3.6, // m : rayon du tour (centre au-dessus de la route) // m de gouffre sous la route de verre
  lampStep: 26, // m entre deux projecteurs (de chaque côté)
  beaconStep: 9, // m entre deux balises lumineuses au bord de la route
};

// ---------- Palette ----------
const LOOKS = {
  abysses: {
    palette: { bg: '#04101f', fg: '#e8f6ff', primary: '#ff6b4a', secondary: '#ffd23f', accent: '#2fd4ff', danger: '#7a2a4a', muted: '#1d4466' },
    // surface : ciel d'été au-dessus de la mer
    sky: '#9fdcf2', skyMid: '#c9ecf7', skyTop: '#2f86c8', sunColor: '#fff6d8', sunDir: [0.4, 0.55, 0.7], cloud: '#ffffff', cloudShade: '#bcd6e6',
    lavaSkyMid: '#000000', lavaSkyTop: '#000000', lava: '#000000', lavaCloud: '#000000', lavaCloudShade: '#000000',
    // eau : de la surface au fond
    shallow: '#1f7fb0', mid: '#0b3a66', deep: '#020a18', surfaceTop: '#2fa3cf', surfaceUnder: '#7fd8f0',
    // route et circuit (track.js)
    road: '#c9b28f', roadMark: '#efe2c8', kerbA: '#2fd4ff', kerbB: '#e8f6ff', wallA: '#2a4a5e', wallB: '#4f7d8f',
    ramp: '#2a4a5e', pad: '#2fd4ff', line: '#e8f6ff', lineDark: '#04101f', bank: '#3b4f5a', bridge: '#3b4f5a', bridgeDark: '#22323c',
    trench: '#3b4f5a', coping: '#4f6670', water: '#1f7fb0', deepWater: '#0b3a66', glass: '#cdeffa', glassRoad: '#5fb4d6', glassLine: '#eaf8ff',
    glassSeam: '#9fc7d6', rib: '#cfd9de', dike: '#3b4f5a', dikeTop: '#4f6670', flesh: '#9c2238', fleshDark: '#6a1428',
    // fond de la mer
    sand: '#8a8a78', sand2: '#5e6b6a', rock: '#2f3f48', rock2: '#46596a', deck: '#9a6a3c', deckDark: '#5a3a20',
    squid: { skin: '#5e1d52', belly: '#b0507e', spot: '#ff5fd0', fin: '#7a2a68', eye: '#fff3a0', eyeGlow: '#ffd84a', sucker: '#ffc2e0', glow: '#3a0c32', rock: '#2f3f48', rock2: '#46596a' },
    pearl: '#fff4fa', pearlGlow: '#ffc2e0', beacon: '#2fd4ff', beacon2: '#ffd23f', lamp: '#fff6d8', lampPool: '#3f8fb0', lampBeam: '#9fdcff',
    karts: ['#ff6b4a', '#3a8dde', '#ffd23f', '#9b5de5', '#2ec4b6'],
    light: [1.7, 2.2],
  },
};
const LOOK = pickLook(LOOKS);
const PAL = applyPalette(LOOK.palette);

// ---------- Circuit ----------
// Mont sous-marin au centre (0, 0). Le ponton est au sommet (point 0, ligne d'arrivée).
// 1) spirale qui descend en tournant (sens horaire) sur 270°, en s'écartant du centre ;
// 2) grande boucle en goutte au fond, dans le quart libre ; 3) remontée en ligne droite vers le ponton.
const SPIRAL_PTS = 9;
function circuitPoints() {
  const P = (r, deg) => [Math.round(r * Math.cos((deg * Math.PI) / 180)), Math.round(r * Math.sin((deg * Math.PI) / 180))];
  const pts = [];
  for (let k = 0; k < SPIRAL_PTS; k++) {
    const t = k / (SPIRAL_PTS - 1);
    pts.push(P(48 + 82 * t, 90 - 270 * t));
  }
  // vers le large, puis demi-tour au fond et retour (la goutte)
  pts.push(P(185, 172), P(255, 170), P(320, 162), P(350, 145), P(330, 124), P(265, 112), P(195, 108), P(130, 104), P(80, 100));
  return pts;
}
const POINTS = circuitPoints();
const LAST = POINTS.length - 1;
const TRACK_DEF = {
  points: POINTS,
  samples: 1300,
  roadStyle: 'clair',
  bridgeStyle: 'actuel',
  width: 15,
  wall: 1.6,
  // ponton plat, descente en spirale jusqu'au fond, fond plat, remontée vers le ponton
  elevation: [[0, TUNING.pontoon], [1, TUNING.pontoon, -12], [SPIRAL_PTS - 1, 0, 20], [SPIRAL_PTS + 4, 0], [LAST, TUNING.pontoon, 10], [0, TUNING.pontoon]],
  ramps: [{ pt: SPIRAL_PTS + 1, off: 20, len: 14, h: 2.6 }],
  // toute la course : route de verre dans un tube (la boucle du fond est suspendue au-dessus du gouffre)
  glass: 'all',
  pads: [{ pt: 0, off: 14, side: 1 }, { pt: 0, off: 14, side: -1 }, { pt: SPIRAL_PTS + 6, off: 0, side: 1 }, { pt: LAST - 1, off: 0, side: -1 }],
  pearls: [[1, 30], [3, 0], [5, 10], [7, 0], [SPIRAL_PTS + 2, 0], [SPIRAL_PTS + 3, 20], [SPIRAL_PTS + 5, 0], [SPIRAL_PTS + 7, 0]],
};

// ---------- Mise en place ----------
const three = createThree({ background: LOOK.sky, fog: [160, 520], shadows: false, far: 800, fov: TUNING.fov });
const { scene, camera } = three;
const ui = createUI();
const sky = createSky({ scene, look: LOOK, horizon: scene.fog.color });
const particles = createParticles3D(scene, { max: 1200, size: 0.35 });
createTouchControls({ left: ['left'], right: ['action', 'right'], labels: { action: 'TURBO' } });

const track = buildTrack(TRACK_DEF, LOOK);
scene.add(track.group);
const N = track.N;
const SURF = TUNING.surface;

const tmpV = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpS = new THREE.Vector3();
const tmpE = new THREE.Euler();
const fxPos = new THREE.Vector3();
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const decoRng = createRng(11);
const lambert = (o = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
const url = (f) => new URL(`./assets/${f}`, import.meta.url).href;
const loader = createGLTFLoader();
const SEA_MODELS = [...ABYSS_MODELS, ...BEAST_MODELS, ...LIFE_MODELS];
const [kartAssets, ...seaGltfs] = await Promise.all([loadKartAssets(loader, url), ...SEA_MODELS.map((f) => loader.loadAsync(url(f + '.glb')))]);
const gltfs = Object.fromEntries(SEA_MODELS.map((f, n) => [f, seaGltfs[n]]));

// ---------- Fond de la mer ----------
// Grande grille à couleurs de sommets : mont sous-marin au centre, dunes ailleurs,
// toujours sous la route (le talus de track.js fait les flancs sous la chaussée).
const smooth = (t) => t * t * (3 - 2 * t);
function noise2(x, z) {
  return Math.sin(x * 0.031 + 1.7) * Math.cos(z * 0.027 - 0.4) + 0.5 * Math.sin(x * 0.083 - z * 0.061 + 2.1) + 0.25 * Math.cos(x * 0.17 + z * 0.13);
}
// Gouffre sous la boucle de verre : le fond descend de TUNING.abyss m là où la route de verre
// est plus proche que la route posée (la spirale, la remontée) ; plateau gardé pour le rocher du calmar.
const glassIdx = [], solidIdx = [];
// (le gouffre reste sous la boucle du fond : de la fin de la spirale au début de la remontée)
const GULF = new Uint8Array(N);
for (let i = track.at(SPIRAL_PTS - 1, 4), e = track.at(SPIRAL_PTS + 4, 36); i !== e; i = (i + 1) % N) GULF[i] = 1;
// (la route posée juste avant et juste après le verre ne compte pas : le gouffre va jusqu'au bout du tube)
const nearGlass = (i) => { for (let d = -TUNING.abyssEdge; d <= TUNING.abyssEdge; d += 4) if (GULF[(i + d + N) % N]) return true; return false; };
for (let i = 0; i < N; i += 4) {
  if (GULF[i]) glassIdx.push(i);
  else if (!nearGlass(i)) solidIdx.push(i);
}
const SQ_ROCK = (() => {
  const i = track.at(SPIRAL_PTS + 3, 0), ox = track.cx[i] + track.nx[i] * 30, oz = track.cz[i] + track.nz[i] * 30;
  const out = Math.hypot(ox, oz) > Math.hypot(track.cx[i], track.cz[i]) ? 1 : -1, d = track.wallAt + 17;
  return { x: track.cx[i] + track.nx[i] * out * d, z: track.cz[i] + track.nz[i] * out * d };
})();
function abyssAt(x, z) {
  let dg = 1e9, ds = Math.hypot(x - SQ_ROCK.x, z - SQ_ROCK.z) - 14;
  for (const i of glassIdx) dg = Math.min(dg, (x - track.cx[i]) ** 2 + (z - track.cz[i]) ** 2);
  for (const i of solidIdx) ds = Math.min(ds, Math.hypot(x - track.cx[i], z - track.cz[i]));
  return smooth(clamp((ds - Math.sqrt(dg) - 6) / 28, 0, 1));
}
function seabedAt(x, z) {
  const r = Math.hypot(x, z);
  let h = -0.5 + noise2(x, z) * 0.8;
  // mont sous-marin (sous le ponton et la spirale)
  h = Math.max(h, (TUNING.pontoon - 3) * Math.pow(clamp((118 - r) / 76, 0, 1), 1.2) - 1.5);
  // dunes et rochers loin de la route
  const n = track.nearest(x, z);
  const free = n.d - track.wallAt - track.hill[n.i] * 1.6;
  if (free > 6) h += Math.min(9, (free - 6) * 0.06) * (0.6 + 0.4 * noise2(x * 1.7, z * 1.7));
  // jamais au-dessus de la route (ni de ses bords)
  // (route de verre : le fond s'écarte un peu sous la chaussée, on voit qu'elle flotte)
  if (n.d < track.wallAt + 12) h = Math.min(h, track.hill[n.i] - 0.6 - 3.5 * smooth(clamp((track.wallAt + 12 - n.d) / 10, 0, 1)));
  return h - TUNING.abyss * abyssAt(x, z);
}
const seabed = (() => {
  const S = 1100, R = 150, g = new THREE.PlaneGeometry(S, S, R, R).rotateX(-Math.PI / 2).translate(60, 0, 40);
  const pos = g.attributes.position, cols = new Float32Array(pos.count * 3);
  const c = new THREE.Color(), a = new THREE.Color(LOOK.sand), b = new THREE.Color(LOOK.sand2), rk = new THREE.Color(LOOK.rock);
  for (let v = 0; v < pos.count; v++) {
    const x = pos.getX(v), z = pos.getZ(v), h = seabedAt(x, z);
    pos.setY(v, h);
    c.copy(a).lerp(b, 0.5 + 0.5 * noise2(x * 2.3, z * 2.3)).lerp(rk, clamp(h / 18, 0, 0.8));
    cols.set([c.r, c.g, c.b], v * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, lambert());
  scene.add(m);
  return m;
})();
// rochers épars sur le fond (1 draw call)
{
  const geo = paint(new THREE.DodecahedronGeometry(1, 0), LOOK.rock2);
  const n = 160, mesh = new THREE.InstancedMesh(geo, lambert({ flatShading: true }), n);
  let placed = 0;
  for (let guard = 0; guard < 4000 && placed < n; guard++) {
    const x = decoRng.range(-420, 520), z = decoRng.range(-460, 520);
    const c = track.clearance(x, z) - track.wallAt;
    if (c < 6) continue;
    const s = decoRng.range(1.2, 5.5);
    tmpQ.setFromEuler(tmpE.set(decoRng.range(0, 3), decoRng.range(0, 3), 0));
    mesh.setMatrixAt(placed++, tmpM.compose(tmpV.set(x, seabedAt(x, z) + s * 0.3, z), tmpQ, tmpS.set(s, s * decoRng.range(0.5, 1), s)));
  }
  mesh.count = placed;
  mesh.computeBoundingSphere();
  scene.add(mesh);
}

// tube de verre de la boucle du fond, lueurs dans le gouffre
// vrille (pour de faux) : dans le tube, le kart fait un tour complet le long du verre ;
// la caméra tourne avec lui, c'est le monde qui tourne à l'écran (la course ne change pas)
const VR0 = track.at(SPIRAL_PTS + 3, 30), VRN = Math.round(TUNING.spinLen / track.step);
const spinAxis = new THREE.Vector3(), spinC = new THREE.Vector3(), spinQ = new THREE.Quaternion();
/** Angle de la vrille (0 à 2π) pour un kart à l'échantillon idx + f ; 0 hors de la vrille. */
function spinAngle(idx, f) {
  const u = ((idx - VR0 + N) % N + f) / VRN;
  return u > 0 && u < 1 ? Math.PI * 2 * u * u * (3 - 2 * u) : 0;
}
/** Prépare la rotation de la vrille autour de l'axe du tube à l'échantillon idx. */
function spinAround(idx, phi) {
  const a = track.ang[idx];
  spinAxis.set(Math.sin(a), 0, Math.cos(a));
  spinC.set(track.cx[idx], track.hill[idx] + TUNING.spinR, track.cz[idx]);
  spinQ.setFromAxisAngle(spinAxis, phi);
}
const spinRot = (v) => v.sub(spinC).applyQuaternion(spinQ).add(spinC);
createGlassTube({ scene, track, rng: decoRng, depth: TUNING.abyss, gulf: GULF, spin: { i0: VR0, n: VRN }, colors: { spin: ['#ff7ad8', '#ffd76a', '#5ff2ff'], glass: LOOK.glass, rib: '#3b5a6a', ribGlow: '#0a1a22', ribLamp: '#9ff7ff', glows: ['#5ff2ff', '#ff7ad8', '#b0ff6a', '#ffd76a', '#7fa8ff'] } });
createRampNeon({ scene, track, colors: { panel: '#ff8a2a', chevron: '#fff27a', edge: '#ffd24f' } });
createSpinRibbon({
  scene, track, i0: VR0, n: VRN, R: TUNING.spinR, w: TUNING.spinW,
  angle: (k) => { const u = k / VRN; return Math.PI * 2 * u * u * (3 - 2 * u); },
  colors: { roadA: '#ff4fd8', roadB: '#7f4fff', edge: '#4ff2ff', chevron: '#fff27a' },
});

// ---------- Surface de la mer et ponton ----------
const surfaceTop = new THREE.Mesh(
  new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2).translate(0, SURF, 0),
  new THREE.MeshLambertMaterial({ color: LOOK.surfaceTop, transparent: true, opacity: 0.82, side: THREE.FrontSide, depthWrite: false }),
);
const surfaceUnder = new THREE.Mesh(
  new THREE.PlaneGeometry(2400, 2400).rotateX(Math.PI / 2).translate(0, SURF, 0),
  new THREE.MeshBasicMaterial({ color: LOOK.surfaceUnder, transparent: true, opacity: 0.55, depthWrite: false }),
);
scene.add(surfaceTop, surfaceUnder);
// ponton : poteaux de bois sous la route du sommet, tant qu'elle est au-dessus de l'eau
{
  const parts = [];
  for (let i = 0; i < N; i += 4) {
    if (track.hill[i] < SURF - 0.5) continue;
    for (const s of [1, -1]) {
      const x = track.cx[i] + track.nx[i] * s * (track.wallAt + 0.4), z = track.cz[i] + track.nz[i] * s * (track.wallAt + 0.4);
      const top = track.hill[i] + 1.1, bot = seabedAt(x, z) - 0.5;
      parts.push(paint(new THREE.CylinderGeometry(0.28, 0.32, top - bot, 6).translate(x, (top + bot) / 2, z), LOOK.deck));
    }
  }
  if (parts.length) scene.add(new THREE.Mesh(mergeGeometries(parts), lambert()));
}

// ---------- Projecteurs sur le mur, tournés vers l'extérieur (la route reste aux phares) ----------
// 3 draw calls : têtes de projecteur, flaques de lumière sur le fond, faisceaux qui montent en biais.
(() => {
  const list = [];
  const every = Math.max(1, Math.round(TUNING.lampStep / track.step));
  for (let i = 0; i < N; i += every) {
    if (track.hill[i] > SURF - 8) continue;
    for (const s of [1, -1]) {
      const lw = s * (track.wallAt + 0.3), lp = s * (track.wallAt + 8);
      const px = track.cx[i] + track.nx[i] * lp, pz = track.cz[i] + track.nz[i] * lp;
      const near = track.nearest(px, pz);
      if (near.d < track.wallAt + 2) continue; // (pas au-dessus d'une autre portion de route)
      const gy = track.hill[near.i] > 0.5 ? Math.max(seabedAt(px, pz), track.hill[near.i] + 0.7 - Math.max(0, near.d - track.wallAt - 0.8) / 1.6) : seabedAt(px, pz);
      list.push({ i, s, hx: track.cx[i] + track.nx[i] * lw, hz: track.cz[i] + track.nz[i] * lw, hy: track.hill[i] + 1.3, px, pz, gy, beam: list.length % 4 < 2 });
    }
  }
  const glow = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,0.8)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0.3)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(cv);
  })();
  const heads = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.3, 0.3), new THREE.MeshBasicMaterial({ color: LOOK.lamp, fog: false }), list.length);
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glow, color: LOOK.lampPool, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), list.length);
  const beamGeo = new THREE.CylinderGeometry(0.2, 4, 40, 12, 1, true).translate(0, 20, 0);
  const beams = new THREE.InstancedMesh(beamGeo, new THREE.MeshBasicMaterial({ color: LOOK.lampBeam, transparent: true, opacity: 0.045, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), list.length);
  let nb = 0;
  list.forEach((l, n) => {
    tmpQ.setFromAxisAngle(tmpV.set(0, 1, 0), track.ang[l.i]);
    heads.setMatrixAt(n, tmpM.compose(tmpV.set(l.hx, l.hy, l.hz), tmpQ, tmpS.setScalar(1)));
    pools.setMatrixAt(n, tmpM.compose(tmpV.set(l.px, l.gy + 0.12, l.pz), tmpQ.identity(), tmpS.setScalar(l.gy < track.hill[l.i] - 5 ? 0 : 17)));
    if (l.beam) {
      // faisceau penché vers l'extérieur (rotation autour de l'axe de la route)
      const tx = Math.sin(track.ang[l.i]), tz = Math.cos(track.ang[l.i]);
      const k = l.s * Math.sign(-track.nx[l.i] * tz + track.nz[l.i] * tx); // (vers l'extérieur de la route)
      const tilt = tmpQ.setFromAxisAngle(tmpV.set(tx, 0, tz), 0.55 * k);
      const len = Math.min(1, (SURF - 3 - l.hy) / 34); // (le faisceau ne sort pas de l'eau)
      if (len > 0.25) beams.setMatrixAt(nb++, tmpM.compose(tmpV.set(l.hx, l.hy, l.hz), tilt, tmpS.set(1, len, 1)));
    }
  });
  beams.count = nb;
  for (const m of [heads, pools, beams]) { m.computeBoundingSphere(); scene.add(m); }
})();

// ---------- Balises lumineuses (on voit la route dans le noir) ----------
const beacons = (() => {
  const list = [];
  const every = Math.max(1, Math.round(TUNING.beaconStep / track.step));
  for (let i = 0; i < N; i += every) {
    if (track.hill[i] > SURF - 2) continue; // (au soleil : pas besoin)
    for (const s of [1, -1]) {
      const l = s * (track.wallAt + 0.2);
      list.push([track.cx[i] + track.nx[i] * l, track.hill[i] + 0.9, track.cz[i] + track.nz[i] * l, (i / every) % 4 === 0]);
    }
  }
  const geo = new THREE.SphereGeometry(0.22, 8, 6);
  const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false });
  const mesh = new THREE.InstancedMesh(geo, mat, list.length);
  const ca = new THREE.Color(LOOK.beacon), cb = new THREE.Color(LOOK.beacon2);
  list.forEach(([x, y, z, gold], n) => {
    mesh.setMatrixAt(n, tmpM.compose(tmpV.set(x, y, z), tmpQ.identity(), tmpS.setScalar(1)));
    mesh.setColorAt(n, gold ? cb : ca);
  });
  mesh.computeBoundingSphere();
  scene.add(mesh);
  return mesh;
})();

// ---------- Kraken, la pieuvre géante (au bout de la boucle, dans le noir) ----------
const SQ_I = track.at(SPIRAL_PTS + 3, 0);
const squid = (() => {
  const i = SQ_I, ox = track.cx[i] + track.nx[i] * 30, oz = track.cz[i] + track.nz[i] * 30;
  const out = Math.hypot(ox, oz) > Math.hypot(track.cx[i], track.cz[i]) ? 1 : -1; // côté extérieur de la boucle
  const outward = { x: track.nx[i] * out, z: track.nz[i] * out };
  const rockDist = track.wallAt + 17;
  const zone = { x: track.cx[i], z: track.cz[i], rockDist };
  return createSquid({ scene, colors: LOOK.squid, zone, outward, surface: SURF, rockY: seabedAt(zone.x + outward.x * rockDist, zone.z + outward.z * rockDist) - 1 });
})();
// trois moments : poisson-lanterne géant, baleine, forêt d'anguilles
const beasts = (() => {
  const ai = track.at(SPIRAL_PTS + 1, 30);
  // côté du poisson-lanterne : l'extérieur du virage (en face de la caméra quand on arrive)
  const free = (sd) => {
    const x = track.cx[ai] + track.nx[ai] * sd * 20, z = track.cz[ai] + track.nz[ai] * sd * 20, a = (ai + 30) % N, b = (ai - 30 + N) % N;
    return Math.hypot(x - track.cx[a], z - track.cz[a]) + Math.hypot(x - track.cx[b], z - track.cz[b]);
  };
  const gp = POINTS.slice(SPIRAL_PTS);
  const whaleC = { x: gp.reduce((t, p) => t + p[0], 0) / gp.length, z: gp.reduce((t, p) => t + p[1], 0) / gp.length };
  whaleC.r = gp.reduce((t, p) => t + Math.hypot(p[0] - whaleC.x, p[1] - whaleC.z), 0) / gp.length; // (son cercle croise la route)
  return createBeasts({
    scene, track, rng: decoRng, gltfs, heightAt: seabedAt, surface: SURF,
    anglerI: ai, anglerSide: free(1) >= free(-1) ? 1 : -1, whaleC,
    eelFrom: track.at(SPIRAL_PTS + 4, 62), eelTo: track.at(SPIRAL_PTS + 6, 0),
    colors: { lure: '#9ff7ff', anglerSkin: '#6a2a24', whaleSkin: '#2c4258', eelGlow: '#0c2a1c', eels: ['#5fbf6a', '#9acd52', '#3f9f8a', '#c8b84a'] },
  });
})();
// épave géante que la route traverse (sur la remontée)
const wreck = createWreck({
  scene, track, rng: decoRng, i0: track.at(SPIRAL_PTS + 6, 10), len: 50,
  colors: { wood: '#5a4632', wood2: '#4a3828', plank: '#6b5238', woodGlow: '#140d06', lamp: '#ffb347' },
});
// fumeurs noirs (cheminées qui sortent du gouffre) + geysers sur la route, plancton de la spirale
const fx = (() => {
  const vent = (pt, off, lat) => {
    const i = track.at(pt, off);
    const room = (sd) => track.clearance(track.cx[i] + track.nx[i] * sd * (track.wallAt + 9), track.cz[i] + track.nz[i] * sd * (track.wallAt + 9));
    return { i, side: room(1) >= room(-1) ? 1 : -1, lat };
  };
  return createAbyssFx({
    scene, track, rng: decoRng, depth: TUNING.abyss,
    vents: [vent(SPIRAL_PTS + 2, 25, 3), vent(SPIRAL_PTS + 2, 62, -3)],
    plankFrom: track.at(1, 30), plankTo: track.at(SPIRAL_PTS - 1, 20),
    colors: { vent: '#2a2622', vent2: '#3a332c', ventTop: '#4a2a1a', ventGlow: '#ff7a2a', ventEmissive: '#0c0806', grate: '#2b3a40', grateRim: '#ffb347', plankDim: '#1d4f8a', plankLit: '#5ff2ff' },
  });
})();
// la vie autour : mouettes, crabes, oiseaux et bateau dehors ; orques et sous-marin dessous
const life = (() => {
  const gp = POINTS.slice(SPIRAL_PTS);
  const c = { x: gp.reduce((t, p) => t + p[0], 0) / gp.length, z: gp.reduce((t, p) => t + p[1], 0) / gp.length };
  const r = gp.reduce((t, p) => t + Math.hypot(p[0] - c.x, p[1] - c.z), 0) / gp.length;
  const ba = (40 * Math.PI) / 180;
  return createLife({
    scene, track, rng: decoRng, gltfs, surface: SURF,
    boatAt: { x: Math.cos(ba) * 90, z: Math.sin(ba) * 90, yaw: 0.6 },
    subC: { x: c.x, z: c.z, r: r * 0.5, y: 16 },
    colors: { crab: '#e8673c', crabGlow: '#3a1208', boatHull: '#c8432f', boatCabin: '#f2efe6', boatGlass: '#9fd0e0', orcaGlow: '#10161c', subGlow: '#1a1a10', subLight: '#fff2b0' },
  });
})();
const inWreck = (x, z) => { const n = track.nearest(x, z); return n.d < track.wallAt + 14 && (n.i - wreck.i0 + N) % N <= (wreck.i1 - wreck.i0 + N) % N + 4; };
// décor proche en modèles 3D (coraux, algues, épave, animaux)
const deco = createAbyssDeco({
  scene, track, rng: decoRng, heightAt: seabedAt, gltfs, surface: SURF,
  colors: { fluo: ['#e4ff3a', '#9dff4f', '#ffffff', '#f6ff9a', '#c8ff1f', '#eafff0'], coral: ['#ff7a5c', '#ffb347', '#c77dff', '#5ae0c8', '#ff5fa2'], coralGlow: '#2a0c1a', seaweed: ['#3f8f6a', '#2f6f7a', '#5aa05a'], jellyGlow: '#ff9ad8' },
  deep: (i) => track.hill[i] < SURF - 10,
  avoid: (x, z) => Math.hypot(x - squid.rock.x, z - squid.rock.z) < 22 || Math.hypot(x - beasts.angler.x, z - beasts.angler.z) < 18 || inWreck(x, z),
});
// les « wow » de la balade : requin géant, pieuvre géante sur le tube, méduses, tornade de poissons, squelette de baleine
const wow = (() => {
  /** Un point à lat m de la route, du côté opposé au mont (dehors). */
  const outside = (i, lat) => {
    const s = Math.hypot(track.cx[i] + track.nx[i], track.cz[i] + track.nz[i]) > Math.hypot(track.cx[i], track.cz[i]) ? 1 : -1;
    return { x: track.cx[i] + track.nx[i] * s * lat, z: track.cz[i] + track.nz[i] * s * lat, yaw: track.ang[i] };
  };
  return createWow({
    scene, track, rng: decoRng, gltfs, heightAt: seabedAt, surface: SURF,
    sharkI: track.at(SPIRAL_PTS + 2, 0), octoI: track.at(SPIRAL_PTS + 2, 90), chargeI: track.at(SPIRAL_PTS + 5, 0),
    jellyFrom: track.at(3, 0), jellyTo: track.at(SPIRAL_PTS - 1, 0),
    fishAt: outside(track.at(SPIRAL_PTS + 5, 20), 30), boneAt: outside(track.at(SPIRAL_PTS - 2, 30), 32),
    colors: { shark: '#9fd8ff', octo: '#ff4fd8', jellies: ['#e4ff3a', '#ffffff', '#9dff4f', '#7ff7ff'], fish: '#dff4ff', bone: '#e8f0e0', boneGlow: '#d8ff7a' },
  });
})();
const strikePts = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];
/** Deux points de frappe sur la route devant le joueur : en face d'abord, puis de son côté, plus loin. */
function squidTargets() {
  const k = player, side = k.lat > 0.5 ? 1 : k.lat < -0.5 ? -1 : (rng.chance(0.5) ? 1 : -1);
  const ja = (k.idx + Math.round((k.speed * 1.0 + 6) / track.step)) % N;
  const jb = (ja + Math.round((k.speed * 0.9 + 4) / track.step)) % N;
  const set = (p, j, lat) => { p.x = track.cx[j] + track.nx[j] * lat; p.z = track.cz[j] + track.nz[j] * lat; p.y = track.height[j]; };
  set(strikePts[0], ja, -side * 5.4);
  set(strikePts[1], jb, side * 5.4);
  return strikePts;
}

// ---------- Ombres pastille ----------
const blobMat = new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false });
const blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), blobMat, 5);
blobs.frustumCulled = false;
scene.add(blobs);

// ---------- Karts ----------
const choice = {
  pilot: params.get('pilote') ?? store.get('pilote', PILOTES[0].id),
  kart: params.get('kart') ?? store.get('kart', KARTS[0].id),
};
if (!PILOTES.some((p) => p.id === choice.pilot)) choice.pilot = PILOTES[0].id;
if (!KARTS.some((k) => k.id === choice.kart)) choice.kart = KARTS[0].id;
const karts = [0, 1, 2, 3, 4].map((n) => {
  const mesh = new THREE.Group();
  scene.add(mesh);
  return {
    n, name: '', player: n === 0, mesh, rig: null, pilot: '', kartType: '', roll: 0,
    x: 0, z: 0, y: 0, vy: 0, ang: 0, speed: 0, steer: 0, idx: 0, lat: 0, f: 0, lap: 0,
    air: false, wasRamp: false, boostT: 0, gauge: 0, driftT: 0, driftLvl: 0,
    wallCd: 0, padCd: 0, hitCd: 0, turboCd: 0, factor: 1, pushX: 0, pushZ: 0, finished: false, time: 0,
    ai: { lane: 0, laneTarget: 0, next: 0, base: 1 },
    squash: 1, landed: 0,
  };
});
const player = karts[0];

// phares du joueur : une lampe qui éclaire la route devant lui (s'allume en descendant)
const headlight = new THREE.SpotLight('#e8f6ff', 0, 75, 0.62, 0.55, 1);
scene.add(headlight, headlight.target);

// ---------- Perles (rangées en travers de la piste) ----------
const pearls = [];
for (const [pt, off] of TRACK_DEF.pearls) {
  const i = track.at(pt, off);
  for (let c = -2; c <= 2; c++) {
    const lat = c * 2.6;
    pearls.push({ x: track.cx[i] + track.nx[i] * lat, z: track.cz[i] + track.nz[i] * lat, y: 1 + track.height[i], active: true, t: 0, phase: c });
  }
}
const pearlMesh = (() => {
  const geo = mergeGeometries([paint(new THREE.SphereGeometry(0.55, 14, 10), LOOK.pearl), paint(new THREE.SphereGeometry(0.2, 8, 6).translate(-0.2, 0.25, 0.38), '#ffffff')]);
  const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), pearls.length);
  m.frustumCulled = false;
  scene.add(m);
  return m;
})();
// halo rose autour de chaque perle
const pearlHalo = (() => {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)');
  gr.addColorStop(0.35, 'rgba(255,255,255,0.35)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cv);
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: tex, color: LOOK.pearlGlow, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }), pearls.length);
  m.frustumCulled = false;
  scene.add(m);
  return m;
})();

// ---------- État ----------
const game = {
  mode: 'title',
  t: 0,
  count: 0,
  raceTime: 0,
  place: 5,
  shownPlace: 5,
  pearlsTaken: 0,
  finishOrder: [],
  finishT: 0,
  best: store.get('bestTime-abysses', 0),
  newBest: false,
  camAng: 0,
  camX: 0, camY: 0, camZ: 0,
  fov: TUNING.fov,
  depth: 0, // 0 à la surface, 1 au fond (pour la caméra)
  wasUnder: false,
  events: { turbo: 0, mini: 0, pearl: 0, jump: 0, wall: 0, pass: 0, ready: 0, drift: 0 },
  stats: { turbo: 0, mini: 0, jump: 0, wall: 0, pass: 0, dives: 0, minY: 99, squidCross: 0, squidHits: 0, squidBumps: 0, anglerBites: 0, whaleSongs: 0, geyserJumps: 0, gulls: 0, orcaCalls: 0, pings: 0, spins: 0, bigShark: 0 },
  passCd: 0,
  gaugePunch: 1,
  placePunch: 1,
};

function placeOnGrid() {
  karts.forEach((k, r) => {
    const slot = [3, 0, 1, 2, 4][r];
    const i = (26 - slot * 5 + (params.test ? params.num('at', 0) : 0) + N) % N;
    const lat = slot % 2 ? -3.2 : 3.2;
    k.x = track.cx[i] + track.nx[i] * lat;
    k.z = track.cz[i] + track.nz[i] * lat;
    k.y = track.height[i]; k.vy = 0; k.ang = track.ang[i]; k.speed = 0; k.steer = 0;
    k.idx = i; k.lat = lat; k.lap = params.test ? params.num('lap', 1) : 1; // (?lap=N : départ au tour N, pour les tests) k.air = false; k.boostT = 0; k.gauge = 0;
    k.driftT = 0; k.driftLvl = 0; k.finished = false; k.time = 0; k.pushX = k.pushZ = 0;
    k.ai.lane = lat; k.ai.laneTarget = lat; k.ai.next = rng.range(2, 5);
    k.ai.base = k.player ? 1 : TUNING.aiBase[r - 1];
  });
}

function start() {
  placeOnGrid();
  for (const c of pearls) c.active = true;
  game.mode = 'count';
  game.count = params.test ? 1 : TUNING.countdown;
  game.raceTime = 0;
  game.pearlsTaken = 0;
  game.finishOrder.length = 0;
  game.newBest = false;
  for (const key in game.stats) game.stats[key] = 0;
  game.stats.minY = 99;
  game.camAng = player.ang;
  game.camX = player.x - Math.sin(player.ang) * TUNING.camDist;
  game.camZ = player.z - Math.cos(player.ang) * TUNING.camDist;
  game.camY = player.y + TUNING.camHeight;
  ui.hide();
  snd.select();
}

const progress = (k) => (k.finished ? 100 - game.finishOrder.indexOf(k) : k.lap + k.idx / N);

// ---------- Logique d'un kart (comme sur l'île, sans les scènes) ----------
function updateKart(k, dt, steerIn, turbo) {
  const T = TUNING;
  if (k.boostT > 0) k.boostT -= dt;
  if (k.wallCd > 0) k.wallCd -= dt;
  if (k.padCd > 0) k.padCd -= dt;
  k.squash = damp(k.squash, 1, 12, dt);

  if (k.turboCd > 0) k.turboCd -= dt;
  if (turbo && k.gauge >= 1 && k.turboCd <= 0) {
    k.gauge -= 1;
    k.turboCd = 0.4;
    k.boostT = Math.min(2 * T.turboTime, Math.max(0, k.boostT) + T.turboTime);
    if (k.player) game.events.turbo++;
  }

  let vmax = T.vmax * k.factor;
  if (k.boostT > 0) vmax = T.vBoost * Math.min(1, k.factor + 0.08);
  if (k.speed < vmax) k.speed = Math.min(vmax, k.speed + T.accel * (k.boostT > 0 ? 2.2 : 1 - 0.5 * k.speed / T.vmax) * dt);
  else k.speed = damp(k.speed, vmax, 2.5, dt);

  k.steer = damp(k.steer, steerIn, T.steerResp, dt);
  const eff = Math.min(1, k.speed / 6) * (1 - 0.25 * k.speed / T.vBoost);
  if (!k.air) k.ang -= k.steer * T.turn * eff * dt;
  if (k.player && steerIn === 0 && !k.air) {
    const edge = clamp((Math.abs(k.lat) - (track.half - 2)) / 3, 0, 1) * Math.sign(k.lat);
    const d = wrap(track.ang[k.idx] - edge * 0.25 - k.ang);
    if (Math.abs(d) < 1.2) k.ang += Math.sign(d) * Math.min(Math.abs(d), T.assist * dt);
  }

  k.x += Math.sin(k.ang) * k.speed * dt + k.pushX * dt;
  k.z += Math.cos(k.ang) * k.speed * dt + k.pushZ * dt;
  const am = Math.exp(-dt * 6);
  k.pushX *= am;
  k.pushZ *= am;

  const prev = k.idx;
  const loc = track.locate(k.x, k.z, k.idx);
  k.idx = loc.i;
  k.lat = loc.lateral;
  k.f = loc.f;
  if (prev > N * 0.8 && k.idx < N * 0.2) {
    k.lap++;
    if (k.lap > T.laps && !k.finished) finishKart(k);
  } else if (prev < N * 0.2 && k.idx > N * 0.8) k.lap--;

  const ground = track.groundAt(k.idx, k.f, k.lat);
  if (k.air) {
    k.vy -= T.gravity * dt;
    k.y += k.vy * dt;
    if (k.y <= ground) {
      k.y = ground;
      k.air = false;
      k.squash = 0.65;
      if (k.player) game.events.jump++;
    }
  } else if (ground < k.y - (k.wasRamp ? 0.3 : 1.2) && k.speed > 5) {
    k.air = true;
    k.vy = k.wasRamp ? k.speed * T.rampLift : 0;
    if (k.wasRamp) k.squash = 1.3;
  } else k.y = ground;
  k.wasRamp = track.isRamp[k.idx] === 1 && Math.abs(k.lat) < track.half;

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

  const lim = track.limitAt(k.idx) - T.kartRadius;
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

  if (!k.air && Math.abs(k.steer) > 0.65 && k.speed > T.vmax * 0.55) {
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

  for (let c = 0; c < pearls.length; c++) {
    const cd = pearls[c];
    if (!cd.active) continue;
    const dx = cd.x - k.x, dz = cd.z - k.z;
    if (dx * dx + dz * dz < 2.6 && Math.abs(cd.y - 1 - k.y) < 1.8) {
      cd.active = false;
      cd.t = T.pearlRespawn;
      const before = Math.floor(k.gauge);
      k.gauge = Math.min(T.gaugeMax, k.gauge + T.pearlFill);
      if (k.player && Math.floor(k.gauge) > before) game.events.ready++;
      if (k.player) {
        game.pearlsTaken++;
        game.events.pearl++;
        fxPos.set(cd.x, cd.y, cd.z);
        particles.burst({ position: fxPos, count: 14, colors: [LOOK.pearl, LOOK.pearlGlow, PAL.accent], speed: [3, 7], lift: 2 });
      }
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
    const prevBest = store.get('bestTime-abysses', 0);
    game.newBest = !prevBest || game.raceTime < prevBest;
    if (game.newBest) store.set('bestTime-abysses', +game.raceTime.toFixed(2));
    game.best = store.get('bestTime-abysses', 0);
    snd.finish();
    fxPos.set(player.x, player.y + 2, player.z);
    particles.burst({ position: fxPos, count: 120, colors: [PAL.primary, PAL.secondary, PAL.accent, '#ffffff'], speed: [4, 12], lift: 8, lifeTime: [0.8, 1.6], gravity: -9 });
  }
}

// ---------- Pilote automatique ----------
const aiOut = { steer: 0, turbo: false };
function aiInput(k, dt) {
  const ai = k.ai;
  ai.next -= dt;
  if (ai.next <= 0) {
    ai.laneTarget = rng.range(-1, 1) * (track.half - 2.5);
    ai.next = rng.range(3, 6);
  }
  ai.lane = damp(ai.lane, ai.laneTarget, 1.2, dt);
  const look = 7 + k.speed * 0.45;
  const j = (k.idx + Math.round(look / track.step)) % N;
  const tx = track.cx[j] + track.nx[j] * ai.lane, tz = track.cz[j] + track.nz[j] * ai.lane;
  const err = wrap(Math.atan2(tx - k.x, tz - k.z) - k.ang);
  const far = (k.idx + Math.round(85 / track.step)) % N;
  const straight = Math.abs(wrap(track.ang[far] - track.ang[k.idx])) < 0.25;
  aiOut.steer = clamp(-err * 3, -1, 1);
  aiOut.turbo = straight && k.gauge >= 1 && rng.chance(0.02);
  return aiOut;
}

function dressKarts() {
  const pilots = [choice.pilot, ...PILOTES.map((p) => p.id).filter((id) => id !== choice.pilot)];
  const types = [choice.kart, ...KARTS.map((k) => k.id).filter((id) => id !== choice.kart)];
  karts.forEach((k, n) => {
    if (k.pilot === pilots[n] && k.kartType === types[n]) return;
    if (k.rig) k.mesh.remove(k.rig.group);
    k.pilot = pilots[n];
    k.kartType = types[n];
    k.name = n === 0 ? 'Toi' : PILOTES.find((p) => p.id === k.pilot).nom;
    k.rig = buildKart(kartAssets, k.kartType, k.pilot);
    k.mesh.add(k.rig.group);
  });
}
dressKarts();

// ---------- Choix du pilote puis du kart ----------
const KART_ICONS = { fusee: '🚀', dino: '🦖', pompier: '🚒', licorne: '🦄', baignoire: '🛁', classique: '🏁' };
const picker = createPicker({
  steps: [
    { title: 'Choisis ton pilote', value: choice.pilot, items: PILOTES.map((p) => ({ id: p.id, label: p.nom, img: url(`pilote-${p.id}_face_volant.webp`) })) },
    { title: 'Choisis ton kart', value: choice.kart, items: KARTS.map((k) => ({ id: k.id, label: k.nom, icon: KART_ICONS[k.id], color: k.color })) },
  ],
  onChange(step, id) {
    if (step === 0) choice.pilot = id;
    else choice.kart = id;
    dressKarts();
  },
  onMove(next) {
    if (next) snd.select();
    else snd.click();
  },
  onDone() {
    store.set('pilote', choice.pilot);
    store.set('kart', choice.kart);
    start();
  },
});
function openPicker() {
  ui.hide();
  placeOnGrid();
  picker.show();
  snd.select();
}

// ---------- Retours du joueur ----------
function playerFeedback() {
  const e = game.events, st = game.stats;
  st.turbo += e.turbo; st.mini += e.mini; st.jump += e.jump; st.wall += e.wall; st.pass += e.pass;
  st.minY = Math.min(st.minY, +player.y.toFixed(1));
  if (e.turbo) { snd.turbo(); juice.shake(0.2); }
  if (e.mini) snd.mini();
  if (e.pearl) { snd.candy(game.pearlsTaken); juice.punch(game, 'gaugePunch', 0.5); }
  if (e.jump) {
    juice.shake(0.18);
    snd.land();
    fxPos.set(player.x, 0.3 + player.y, player.z);
    particles.burst({ position: fxPos, count: 16, colors: [LOOK.road, LOOK.sand], speed: [2, 5], lift: 1 });
  }
  if (e.wall) { snd.hit(); juice.shake(0.15); }
  if (e.pass) snd.pass();
  if (e.ready) snd.ready();
  if (e.drift) snd.drift(player.driftLvl);
  e.turbo = e.mini = e.pearl = e.jump = e.wall = e.pass = e.ready = e.drift = 0;

  snd.engine(clamp(player.speed / TUNING.vBoost, 0, 1), player.boostT > 0, game.mode === 'race' || game.mode === 'count');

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
  // sous l'eau : petites bulles qui montent derrière le kart
  if (player.y < SURF - 1 && (game.bubbleT = (game.bubbleT ?? 0) - 1 / 60) <= 0) {
    game.bubbleT = player.boostT > 0 ? 0.03 : 0.08;
    fxPos.set(player.x - fwdX * 1.4, player.y + 0.8, player.z - fwdZ * 1.4);
    particles.burst({ position: fxPos, count: 1, colors: ['#cfefff', '#ffffff'], speed: [0.2, 0.6], lift: 2.5, lifeTime: [0.8, 1.4], gravity: 2 });
  }
}

// ---------- Boucle ----------
const steerOf = () => input.axis('left', 'right');
const turboOf = () => input.pressed('action') || input.pressed('up');

function update(dt) {
  game.t += dt;
  for (const c of pearls) if (!c.active && (c.t -= dt) <= 0) c.active = true;
  updateSquid(dt);
  deco.update(dt, game.t, camera.position, camera.position.y < SURF);
  updateBeasts(dt);
  updateLife(dt);
  wow.update(dt, game.t, camera.position, beastIn, camera.position.y < SURF);
  if (wow.events.shark) { snd.mosa(0.6); juice.shake(0.2); game.stats.bigShark++; wow.events.shark = 0; }
  if (wow.events.charge) { snd.mosa(0.9); wow.events.charge = 0; }
  // (le requin nous « mange » : on passe au travers, comme un fantôme)
  if (wow.events.eat) { snd.mosa(1); juice.shake(0.6); juice.flash('#bfe8ff', 0.5, 0.55); game.stats.sharkEat = (game.stats.sharkEat ?? 0) + 1; wow.events.eat = 0; }
  if (wow.events.octo) { snd.mosa(0.4); if (player.y < SURF) juice.shake(0.25); game.stats.octoHits = (game.stats.octoHits ?? 0) + 1; wow.events.octo = 0; }
  updateFx(dt);
  track.padMat.color.set(Math.sin(game.t * 10) > 0 ? LOOK.pad : '#ffffff');

  if (game.mode === 'title') {
    if (picker.open) {
      if (input.pressed('left')) picker.move(-1);
      if (input.pressed('right')) picker.move(1);
      if (input.pressed('action')) picker.confirm();
      else if (input.pressed('action2')) picker.back();
    } else if (input.pressed('action')) openPicker();
    return;
  }
  if (game.mode === 'results' && input.pressed('action')) {
    start();
    return;
  }
  if (game.mode === 'count') {
    const before = Math.ceil(game.count);
    game.count -= dt;
    if (Math.ceil(game.count) !== before) snd.countdown(game.count <= 0);
    if (game.count <= 0) game.mode = 'race';
    updateCamera(dt);
    return;
  }

  game.raceTime += dt;
  for (const k of karts) k.roll = (k.roll + (k.speed * dt) / k.rig.rayon) % (Math.PI * 2);
  for (const k of karts) {
    if (k.player && game.mode === 'race') {
      updateKart(k, dt, steerOf(), turboOf());
      continue;
    }
    const diff = progress(player) - progress(k);
    const bonus = k.lap >= TUNING.laps ? TUNING.aiLap3 : 0;
    k.factor = k.player ? 0.85 : k.ai.base + bonus + clamp(diff * TUNING.rubber, -TUNING.rubberMax, TUNING.rubberMax);
    const a = aiInput(k, dt);
    updateKart(k, dt, a.steer, a.turbo);
  }
  collideKarts();

  if (game.mode === 'race') {
    let place = 1;
    const pp = progress(player);
    for (const k of karts) if (k !== player && progress(k) > pp) place++;
    if (game.passCd > 0) game.passCd -= dt;
    if (place < game.shownPlace && game.passCd <= 0) {
      game.events.pass++;
      game.passCd = 0.8;
    }
    if (place !== game.shownPlace) juice.punch(game, 'placePunch', 0.6);
    game.place = game.shownPlace = place;
  } else if (game.mode === 'finish') {
    game.finishT += dt;
    if (game.finishT > 3) showResults();
  }

  // vrille : souffle et petite secousse en entrant
  const inSpin = spinAngle(player.idx, player.f) > 0;
  if (inSpin && !game.wasSpin && game.mode === 'race') {
    snd.loop();
    juice.shake(0.15);
    game.stats.spins++;
  }
  game.wasSpin = inSpin;

  // plongée : « bloup » en passant sous la surface
  const under = player.y < SURF - 1.5;
  if (under !== game.wasUnder) {
    game.wasUnder = under;
    if (under) {
      snd.bloop();
      game.stats.dives++;
      fxPos.set(player.x, SURF, player.z);
      particles.burst({ position: fxPos, count: 40, colors: ['#ffffff', '#cfefff', LOOK.surfaceTop], speed: [2, 6], lift: 5, lifeTime: [0.5, 1], gravity: -10 });
    }
  }

  playerFeedback();
  updateCamera(dt);
}

function updateFx(dt) {
  fx.update(dt, game.t, player, three.renderer.domElement.height);
  const R2 = fx.radius * fx.radius;
  for (const g of fx.geysers) {
    const dc = Math.hypot(g.x - camera.position.x, g.z - camera.position.z);
    if (dc > 140) continue;
    // fumée noire qui sort de la cheminée, bulles du geyser quand il jaillit
    if (fxRng.next() < 0.5) particles.burst({ position: g.mouth, count: 1, colors: ['#0a0806', '#1a1410', '#2a2018'], speed: [0.5, 1.5], lift: 3, lifeTime: [1.5, 2.5], gravity: 1.5 });
    if (g.on) {
      fxPos.set(g.x, g.y + 0.3, g.z);
      particles.burst({ position: fxPos, count: 4, colors: ['#ffffff', '#cfefff', '#9fdcff'], speed: [0.5, 2], lift: 9, lifeTime: [0.5, 1.1], gravity: 4 });
      for (const k of karts) {
        if (k.air || k.geyCd > 0) continue;
        const dx = k.x - g.x, dz = k.z - g.z;
        if (dx * dx + dz * dz > R2) continue;
        // le jet soulève le kart
        k.air = true;
        k.vy = 9.5;
        k.squash = 1.3;
        k.geyCd = 1;
        if (k.player) {
          snd.bloop();
          juice.shake(0.25);
          game.stats.geyserJumps++;
        }
      }
    }
  }
  for (const k of karts) if (k.geyCd > 0) k.geyCd -= dt;
  if (fx.events.jet) {
    const g = fx.events.jetAt;
    if (Math.hypot(g.x - player.x, g.z - player.z) < 50) snd.bloop();
    fx.events.jet = 0;
  }
}

const beastIn = { x: 0, z: 0, cx: 0, cz: 0, idx: 0, racing: false };
function updateBeasts(dt) {
  beastIn.x = player.x; beastIn.z = player.z; beastIn.cx = camera.position.x; beastIn.cz = camera.position.z; beastIn.idx = player.idx; beastIn.racing = game.mode === 'race'; beastIn.lap = player.lap; beastIn.lat = player.lat;
  beasts.update(dt, game.t, beastIn, camera.position.y < SURF);
  const e = beasts.events;
  if (e.bite) {
    // CLAC du poisson-lanterne juste à côté de la route
    snd.clac(2);
    const a = beasts.angler, d = Math.hypot(a.x - player.x, a.z - player.z);
    juice.shake(0.45 * Math.max(0.2, 1 - d / 50));
    fxPos.set(a.x + (player.x - a.x) * 0.4, player.y + 3, a.z + (player.z - a.z) * 0.4);
    particles.burst({ position: fxPos, count: 30, colors: ['#ffffff', '#cfefff', '#9ff7ff'], speed: [2, 6], lift: 3, lifeTime: [0.5, 1], gravity: 2 });
    game.stats.anglerBites++;
  }
  if (e.song) { snd.whale(); game.stats.whaleSongs++; }
  e.bite = e.song = 0;
}

const lifeIn = { x: 0, y: 0, z: 0, cx: 0, cz: 0, moving: false, idx: 0, racing: false };
function updateLife(dt) {
  lifeIn.x = player.x; lifeIn.y = player.y; lifeIn.z = player.z; lifeIn.cx = camera.position.x; lifeIn.cz = camera.position.z; lifeIn.moving = player.speed > 2; lifeIn.idx = player.idx; lifeIn.racing = game.mode === 'race';
  life.update(dt, game.t, lifeIn, camera.position.y < SURF);
  const e = life.events;
  if (e.takeoff) {
    // envol des mouettes : cris, battements d'ailes et quelques plumes
    snd.gulls(Math.min(3, e.takeoff));
    for (const g of life.gulls) if (g.state === 1 && g.t === 0) particles.burst({ position: g.home, count: 6, colors: ['#ffffff', '#e8e8e8', '#cfd8dc'], speed: [1, 3], lift: 2, lifeTime: [0.6, 1.2], gravity: 2 });
    game.stats.gulls += e.takeoff;
  }
  if (e.orca) { snd.orca(); game.stats.orcaCalls++; }
  if (e.ping) { snd.ping(); game.stats.pings++; }
  e.takeoff = e.orca = e.ping = 0;
}

// tour 1 : le kraken nage à côté du joueur dans la boucle du fond, à l'extérieur du virage, au-dessus du gouffre
const LOOP_C = (() => { let x = 0, z = 0, n = 0; for (let i = 0; i < N; i += 4) if (GULF[i]) { x += track.cx[i]; z += track.cz[i]; n++; } return { x: x / n, z: z / n }; })();
function krakenEscort(out) {
  const i = (player.idx + Math.round(85 / track.step)) % N;
  if (!GULF[i] || !GULF[player.idx]) return false;
  const s = (LOOP_C.x - track.cx[i]) * track.nx[i] + (LOOP_C.z - track.cz[i]) * track.nz[i] > 0 ? -1 : 1; // (côté extérieur du virage : devant la caméra)
  out.set(track.cx[i] + track.nx[i] * s * 42, track.hill[i] + 4, track.cz[i] + track.nz[i] * s * 42);
  return true;
}
const squidIn = { lap: 1, racing: false, dAhead: 999, aheadPoint: squidTargets, escort: krakenEscort, px: 0, pz: 0 };
function updateSquid(dt) {
  let d = (SQ_I - player.idx + N) % N;
  if (d > N * 0.8) d -= N; // (juste passé : négatif)
  squidIn.lap = player.lap;
  squidIn.racing = game.mode === 'race';
  squidIn.dAhead = d * track.step;
  squidIn.px = player.x; squidIn.pz = player.z;
  squid.update(dt, game.t, squidIn);
  const e = squid.events;
  if (e.cross) {
    // il passe au-dessus de la route : grondement sourd, nuage de bulles
    snd.rumble(2.6, 0.35);
    juice.shake(0.25);
    game.stats.squidCross++;
  }
  if (e.swing) snd.whip();
  if (e.impact) {
    fxPos.set(e.ix, e.iy + 0.3, e.iz);
    particles.burst({ position: fxPos, count: 50, colors: [LOOK.sand, LOOK.sand2, '#cfefff'], speed: [3, 10], lift: 7, lifeTime: [0.6, 1.2], gravity: -12 });
    const dd = Math.hypot(e.ix - player.x, e.iz - player.z);
    if (dd < 60) {
      snd.rockLand(1);
      juice.shake(0.6 * (1 - dd / 60) + 0.1);
    }
    game.stats.squidHits++;
  }
  if (e.ink) {
    // il lâche un nuage d'encre en se retirant
    const h = squid.head();
    fxPos.set(h.x, h.y - 2, h.z);
    particles.burst({ position: fxPos, count: 90, colors: ['#05040a', '#140c22', '#24163a'], speed: [2, 7], lift: 1, lifeTime: [1.5, 2.6], gravity: 0.5 });
  }
  e.cross = e.swing = e.impact = e.ink = 0;
  // un kart qui passe sous un tentacule posé sur la route fait un bond et ralentit
  for (const k of karts) {
    if (k.hitCd > 0) { k.hitCd -= dt; continue; }
    for (const h of squid.hits) {
      if (!h.on || k.air) continue;
      const dx = h.x - k.x, dz = h.z - k.z;
      if (dx * dx + dz * dz < 2.1 * 2.1) {
        k.hitCd = 1.5;
        k.speed *= 0.55;
        k.boostT = 0;
        k.air = true;
        k.vy = 7;
        k.squash = 1.35;
        if (k.player) {
          snd.hit();
          juice.shake(0.5);
          juice.flash(PAL.danger, 0.15, 0.3);
          game.stats.squidBumps++;
        }
      }
    }
  }
}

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
  const g = track.groundAt(k.idx, k.f, k.lat);
  game.camY = damp(game.camY, g + (k.y - g) * 0.5 + TUNING.camHeight, 6, dt);
  game.fov = damp(game.fov, TUNING.fov + (k.boostT > 0 ? TUNING.fovBoost : 0) + TUNING.fovSpeed * clamp(k.speed / TUNING.vmax, 0, 1), 4, dt);
}

function showResults() {
  game.mode = 'results';
  const titles = ['Victoire !', 'Deuxième !', 'Troisième !', 'Quatrième', 'Encore une !'];
  ui.show({
    title: titles[game.place - 1],
    text: `${podium()}\n\nTemps : ${fmt(player.time)}${game.newBest ? '  (record !)' : ''}\nMeilleur temps : ${fmt(game.best)}\nPerles : ${game.pearlsTaken}`,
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
const speedCv = document.createElement('canvas');
speedCv.className = 'td-speed';
document.body.appendChild(speedCv);
const speedCtx = speedCv.getContext('2d');
const SL = 46, slAng = new Float32Array(SL), slLen = new Float32Array(SL), slOff = new Float32Array(SL);
for (let n = 0; n < SL; n++) {
  slAng[n] = (n / SL) * Math.PI * 2 + fxRng.range(-0.06, 0.06);
  slLen[n] = fxRng.range(0.08, 0.2);
  slOff[n] = fxRng.range(0, 1);
}
let speedShown = 0;
function drawSpeedLines(a) {
  const w = Math.round(innerWidth / 2), h = Math.round(innerHeight / 2);
  if (speedCv.width !== w || speedCv.height !== h) {
    speedCv.width = w;
    speedCv.height = h;
    speedShown = 1;
  }
  if (a < 0.02 && speedShown === 0) return;
  speedCtx.clearRect(0, 0, w, h);
  speedShown = a >= 0.02 ? 1 : 0;
  if (!speedShown) return;
  const cx = w / 2, cy = h * 0.46, R = Math.hypot(w, h) / 2;
  speedCtx.strokeStyle = PAL.fg;
  speedCtx.lineWidth = 2;
  speedCtx.globalAlpha = 0.6 * a;
  speedCtx.beginPath();
  for (let n = 0; n < SL; n++) {
    const u = (slOff[n] + game.t * (1.2 + a * 1.5)) % 1;
    const r0 = R * (0.6 + u * 0.45), r1 = r0 + R * slLen[n] * (0.5 + a);
    const c = Math.cos(slAng[n]), s = Math.sin(slAng[n]);
    speedCtx.moveTo(cx + c * r0, cy + s * r0);
    speedCtx.lineTo(cx + c * r1, cy + s * r1);
  }
  speedCtx.stroke();
  speedCtx.globalAlpha = 1;
}
let lastCenter = '';
const waterTint = document.createElement('div');
waterTint.className = 'td-water';
document.body.appendChild(waterTint);
let waterShown = -1;
const showMapBtn = createMapButton();

// couleurs de l'eau selon la profondeur
const skyColor = new THREE.Color(LOOK.sky), shallowC = new THREE.Color(LOOK.shallow), midC = new THREE.Color(LOOK.mid), deepC = new THREE.Color(LOOK.deep);
function waterColor(d, out) {
  return d < 0.45 ? out.copy(shallowC).lerp(midC, d / 0.45) : out.copy(midC).lerp(deepC, (d - 0.45) / 0.55);
}

function render() {
  for (let n = 0; n < karts.length; n++) {
    const k = karts[n];
    const roll = -k.steer * 0.08 * Math.min(1, k.speed / TUNING.vmax);
    k.mesh.position.set(k.x, k.y, k.z);
    tmpE.set(k.air ? -k.vy * 0.015 : -Math.atan(track.slopeAt(k.idx)), k.ang, roll, 'YXZ');
    k.mesh.rotation.copy(tmpE);
    k.mesh.scale.set(2 - k.squash, k.squash, 2 - k.squash);
    const phi = spinAngle(k.idx, k.f);
    if (phi) {
      // (le kart se rapproche du milieu : la route de la vrille est plus étroite)
      const pull = k.lat * Math.min(1, Math.sin(phi / 2) * 3) * (1 - TUNING.spinW / track.half * 0.8);
      k.mesh.position.x -= track.nx[k.idx] * pull;
      k.mesh.position.z -= track.nz[k.idx] * pull;
      spinAround(k.idx, phi);
      spinRot(k.mesh.position);
      k.mesh.quaternion.premultiply(spinQ);
    }
    const rig = k.rig;
    for (const w of rig.wheels.rear) w.rotation.x = k.roll;
    for (const w of rig.wheels.front) { w.rotation.x = k.roll; w.rotation.y = k.steer * 0.35; }
    if (rig.steer) rig.steer.rotation.z = -k.steer * 1.4;
    tmpQ.identity();
    const s = phi > 0.4 && phi < 5.9 ? 0 : 2.6 - Math.min(1.2, (k.y - track.groundAt(k.idx, k.f, k.lat)) * 0.3);
    blobs.setMatrixAt(n, tmpM.compose(tmpV.set(k.x, 0.06 + track.groundAt(k.idx, k.f, k.lat), k.z), tmpQ, tmpS.set(s, 1, s * 1.3)));
  }
  blobs.instanceMatrix.needsUpdate = true;

  const title = game.mode === 'title';
  if (title) {
    if (picker.open) {
      const tall = camera.aspect < 1, r = tall ? 7 : 6.2, b = player.ang + Math.sin(game.t * 0.4) * 0.45;
      camera.position.set(player.x + Math.sin(b) * r, player.y + (tall ? 3.4 : 2.8), player.z + Math.cos(b) * r);
      camera.lookAt(player.x, player.y - (tall ? 3.2 : 0.8), player.z);
    } else if (params.get('view') === 'top') {
      camera.position.set(40, 620, 41);
      camera.lookAt(40, 0, 40);
    } else if (params.get('view') === 'squid') {
      // caméra de contrôle : le calmar de trois quarts (?r distance, ?a angle)
      const f = squid.focus(), r = params.num('r', 34), a = params.num('a', 0.6) + game.t * 0.05;
      camera.position.set(f.x + Math.sin(a) * r, f.y + params.num('y', 4), f.z + Math.cos(a) * r);
      camera.lookAt(f.x, f.y - 4, f.z);
    } else if (params.get('view') === 'angler' || params.get('view') === 'whale' || life.focus[params.get('view')] || wow.focus[params.get('view')]) {
      // caméra de contrôle : le poisson-lanterne ou la baleine (?r distance, ?a angle, ?y hauteur)
      const o = params.get('view') === 'angler' ? beasts.angler.root : params.get('view') === 'whale' ? beasts.whale.root : life.focus[params.get('view')] ?? wow.focus[params.get('view')];
      const r = params.num('r', 40), a = params.num('a', 0.6);
      camera.position.set(o.position.x + Math.sin(a) * r, o.position.y + params.num('y', 2), o.position.z + Math.cos(a) * r);
      camera.lookAt(o.position.x, o.position.y, o.position.z);
    } else if (params.get('view') === 'cam') {
      // caméra de contrôle : depuis l'échantillon ?i (décalé de ?lat m, à ?y m) vers l'échantillon ?j
      const i = params.num('i', 0) % N, j = params.num('j', i + 20) % N, lat = params.num('lat', 0);
      camera.position.set(track.cx[i] + track.nx[i] * lat, track.hill[i] + params.num('y', 3), track.cz[i] + track.nz[i] * lat);
      camera.lookAt(track.cx[j], track.hill[j] + params.num('yj', 1), track.cz[j]);
    } else {
      // le kraken, personnage principal : la caméra tourne lentement autour de lui, puis le tour du ponton
      const u = (game.t % 40) / 40;
      if (u < 0.6) {
        const f = squid.focus(), a = game.t * 0.1;
        camera.position.set(f.x + Math.sin(a) * 95, Math.min(SURF - 3, f.y + 6), f.z + Math.cos(a) * 95);
        camera.lookAt(f.x, f.y - 10, f.z);
      } else {
        const a = game.t * 0.12;
        camera.position.set(Math.cos(a) * 120, SURF + 22, Math.sin(a) * 120);
        camera.lookAt(0, SURF - 6, 0);
      }
    }
  } else {
    const tall = camera.aspect < 1 ? 1 : 0;
    camera.position.set(game.camX, game.camY + tall * 3, game.camZ);
    const ahead = 5 + tall * 6;
    tmpV2.set(player.x + Math.sin(game.camAng) * ahead, player.y + 1.2 - tall * 1.2, player.z + Math.cos(game.camAng) * ahead);
    const phi = spinAngle(player.idx, player.f);
    if (phi) {
      // la caméra fait le tour avec le kart
      spinAround(player.idx, phi);
      spinRot(camera.position);
      spinRot(tmpV2);
      camera.up.set(0, 1, 0).applyQuaternion(spinQ);
    }
    camera.lookAt(tmpV2);
    camera.up.set(0, 1, 0);
  }
  // un adversaire qui frôle la caméra masquerait l'écran : on le cache un instant
  const pdx = player.x - camera.position.x, pdz = player.z - camera.position.z;
  const near = Math.min(81, (pdx * pdx + pdz * pdz) * 0.8);
  for (let n = 1; n < karts.length; n++) {
    const k = karts[n];
    const cdx = k.x - camera.position.x, cdz = k.z - camera.position.z;
    k.mesh.visible = title || cdx * cdx + cdz * cdz > near;
    if (!k.mesh.visible) {
      blobs.setMatrixAt(n, tmpM.makeScale(0, 0, 0));
      blobs.instanceMatrix.needsUpdate = true;
    }
  }
  setKartTime(game.t);
  for (const k of karts) if (k.mesh.visible) k.rig.pilot.orient(camera, k.ang);

  // perles qui tournent et flottent
  for (let c = 0; c < pearls.length; c++) {
    const cd = pearls[c];
    const s = cd.active ? 1 : 0.001, y = cd.y + Math.sin(game.t * 3 + cd.phase) * 0.2;
    tmpQ.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, game.t * 2 + cd.phase);
    pearlMesh.setMatrixAt(c, tmpM.compose(tmpV.set(cd.x, y, cd.z), tmpQ, tmpS.setScalar(s)));
    pearlHalo.setMatrixAt(c, tmpM.compose(tmpV, camera.quaternion, tmpS.setScalar(s * (1 + 0.15 * Math.sin(game.t * 5 + cd.phase)))));
  }
  pearlMesh.instanceMatrix.needsUpdate = true;
  pearlHalo.instanceMatrix.needsUpdate = true;

  const portrait = camera.aspect < 1;
  const fov = (title ? 50 : game.fov) * (portrait ? 1.45 : 1);
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }

  // ambiance : la lumière s'éteint en descendant, le brouillard se resserre et fonce
  const camY = camera.position.y;
  const under = camY < SURF;
  const d = clamp((SURF - camY) / (SURF - 2), 0, 1);
  game.depth = under ? d : 0;
  if (under) {
    waterColor(d, scene.fog.color);
    scene.fog.near = 6 - 4 * d;
    scene.fog.far = 170 - 95 * d;
  } else {
    scene.fog.color.copy(skyColor);
    scene.fog.near = 160;
    scene.fog.far = 700;
  }
  scene.background.copy(scene.fog.color);
  const lightK = under ? 1 - 0.75 * smooth(d) : 1;
  three.hemi.intensity = LOOK.light[0] * lightK;
  three.sun.intensity = LOOK.light[1] * (under ? 1 - smooth(Math.min(1, d * 1.4)) : 1);
  // phares : s'allument sous l'eau, plus forts au fond
  const hk = smooth(clamp((SURF - 2 - player.y) / 14, 0, 1));
  headlight.intensity = TUNING.headlight * hk * (title && !picker.open ? 0 : 1);
  headlight.position.set(player.x + Math.sin(player.ang) * 0.8, player.y + 2.2, player.z + Math.cos(player.ang) * 0.8);
  headlight.target.position.set(player.x + Math.sin(player.ang) * 26, player.y - 1, player.z + Math.cos(player.ang) * 26);
  headlight.target.updateMatrixWorld();
  surfaceTop.visible = !under && !(title && params.get('view') === 'top');
  surfaceUnder.visible = under;

  const o = juice.offset;
  camera.position.x += o.x * 0.02;
  camera.position.y += o.y * 0.02;
  squid.render(camera);
  wreck.render(camera);
  sky.render(camera, game.t, 0, scene.fog.color, under ? 1 : 0);
  three.render();
  camera.position.x -= o.x * 0.02;
  camera.position.y -= o.y * 0.02;
  ui.syncFlash();

  const wt = under ? Math.round((0.35 + 0.4 * d) * 20) / 20 : 0;
  if (wt !== waterShown) { waterShown = wt; waterTint.style.opacity = wt; }
  const vs = TUNING.vmax * TUNING.speedLines;
  const racing = TUNING.speedLines > 0 && (game.mode === 'race' || game.mode === 'finish');
  drawSpeedLines(racing ? clamp((player.speed - vs) / (TUNING.vBoost - vs), 0, 1) : 0);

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
    : game.mode === 'finish' ? '<span class="td-count go">Arrivée !</span>' : '';
  if (center !== lastCenter) {
    hud.innerHTML = center;
    lastCenter = center;
  }
  showMapBtn((title && !picker.open) || game.mode === 'results');
}

// ---------- Lancement ----------
placeOnGrid();
three.renderer.compile(scene, camera);
const loop = startGame({
  update,
  render,
  debugInfo: three.info,
  state: () => ({
    map: 'abysses',
    mode: game.mode,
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
    N,
    depth: +game.depth.toFixed(2),
    pearls: game.pearlsTaken,
    stats: game.stats,
    trackLength: Math.round(track.length),
    squid: squid.state(),
    deco: { n: deco.count(), seen: deco.seen() },
    beasts: beasts.state(),
    life: life.state(),
    wow: wow.state(),
    spin: [VR0, VRN],
    wreckI: wreck.i0, geyserI: fx.geysers.map((g) => g.i),
    pilot: player.pilot, kart: player.kartType,
    ai: karts.slice(1).map((k) => ({ pilot: k.pilot, lap: k.lap, idx: k.idx, speed: +k.speed.toFixed(1) })),
  }),
  onPause(paused) {
    if (game.mode !== 'race') return;
    loop.pause(paused);
    if (paused) ui.show({ title: 'Pause', button: 'Reprendre', onClick: () => { loop.pause(false); ui.hide(); } });
    else ui.hide();
  },
});

function showTitle() {
  ui.show({
    title: 'Turbo Dino : Abysses',
    text: (isTouch ? 'Le kart accélère tout seul.\n◀ ▶ pour tourner, TURBO pour foncer.' : 'Le kart accélère tout seul.\n← → pour tourner, Espace pour le turbo.') +
      '\nLes perles remplissent le turbo !' + (game.best ? `\nRecord : ${fmt(game.best)}` : ''),
    button: 'Jouer',
    onClick: openPicker,
  });
}

showTitle();
if (params.get('view')) ui.hide(); // (caméras de contrôle : sans l'écran titre)
if (params.get('screen') === 'pick') {
  openPicker();
  if (params.num('pickstep', 0)) picker.confirm();
}
if (params.test && !['title', 'pick'].includes(params.get('screen'))) start();
