// Monde extérieur : ciel, relief, voie (ballast, rails, traverses), caténaire, signaux, panneaux, gares, arbres, maisons.
// Les éléments longs sont « balayés » le long du tracé dans une fenêtre qui suit le train (buffers réutilisés).
import { THREE } from '@kit/three.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { createTreeImpostors, ESSENCES } from './trees.js';
import { propSet } from './props.js';
import { createDecor, TRACK2, SIDE2 } from './decor.js';
import { createRegions } from './regions.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  ballastTexture, grassTexture, concreteTexture, platformEdgeTexture, speedSignTexture, plateTexture,
  clockFaceTexture, brickTexture, pbrMaterial, facadeTexture,
} from './textures.js';

export const WORLD = {
  behind: 120, // m de voie gardés derrière la cabine
  ahead: 1500, // m de voie devant
  railAhead: 800,
  sleeperAhead: 420,
  sleeperGap: 0.6,
  step: 2, // pas d'échantillonnage du tracé
  shift: 40, // on reconstruit quand la cabine a avancé de N m
  poleGap: 55,
  terrainSize: 2600,
  terrainCells: 104,
  terrainSnap: 100,
  treeCell: 21,
  treeRadius: 950,
  maxTrees: 2600,
  maxHouses: 4200, // bâtiments réels affichés (tablette : voir opts.low)
  sunElevation: 32,
  sunAzimuth: 205,
  fogFar: 2200,
  buildAhead: 1700, // m de bâtiments réels devant la cabine
};

// ---------- Bruit déterministe (décor) ----------
function hash2(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y) {
  return vnoise(x, y) * 0.55 + vnoise(x * 2.03, y * 2.03) * 0.28 + vnoise(x * 4.1, y * 4.1) * 0.17;
}
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function createWorld({ three, track, line, opts = {} }) {
  const LOC = { u: 0, lat: 0, d: 0 };
  // Qualité : PC = vue plus lointaine et terrain plus grand ; tablette = réglages légers
  if (!opts.low) {
    WORLD.terrainSize = 3400;
    WORLD.terrainCells = 128;
    WORLD.fogFar = 3300;
    WORLD.treeRadius = 1250;
    WORLD.maxTrees = 4000;
    WORLD.buildAhead = 2700;
  }
  const CLS = line.classes;
  const { scene, renderer, camera, sun, hemi } = three;
  const F = { x: 0, z: 0, fx: 0, fz: -1, rx: 1, rz: 0, yaw: 0 };
  const tmpM = new THREE.Matrix4();
  const tmpQ = new THREE.Quaternion();
  const tmpS = new THREE.Vector3();
  const tmpP = new THREE.Vector3();
  const tmpC = new THREE.Color();
  const UP = new THREE.Vector3(0, 1, 0);
  const tmpQ2 = new THREE.Quaternion();
  const QY90 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
  const QY180 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
  const ONE = new THREE.Vector3(1, 1, 1);

  // ---------- Ciel physique + environnement (reflets PBR) ----------
  camera.far = 6500;
  camera.updateProjectionMatrix();
  const sky = new Sky();
  sky.scale.setScalar(6000);
  const su = sky.material.uniforms;
  su.turbidity.value = 4;
  su.rayleigh.value = 1.4;
  su.mieCoefficient.value = 0.004;
  su.mieDirectionalG.value = 0.8;
  const sunDir = new THREE.Vector3().setFromSphericalCoords(
    1,
    THREE.MathUtils.degToRad(90 - WORLD.sunElevation),
    THREE.MathUtils.degToRad(WORLD.sunAzimuth),
  );
  su.sunPosition.value.copy(sunDir);
  // Ciel photo (Poly Haven « Farm Field (Pure Sky) », CC0) : fond et reflets
  const skyTex = new THREE.TextureLoader().load(new URL('./assets/ciel.webp', import.meta.url).href, (t) => {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromEquirectangular(t).texture;
    scene.environmentIntensity = 0.8;
    pmrem.dispose();
  });
  skyTex.mapping = THREE.EquirectangularReflectionMapping;
  skyTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = skyTex;
  const horizon = new THREE.Color('#cbd3db');
  scene.fog = new THREE.Fog(horizon, 250, 2200);
  hemi.color.set('#dce8f2');
  hemi.groundColor.set('#5d5a48');
  hemi.intensity = 1.5;
  sun.color.set('#ffe7c2');
  sun.intensity = 2.8;
  renderer.toneMappingExposure = 1.1;
  const sc = sun.shadow.camera;
  sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.far = 200;
  sc.updateProjectionMatrix();

  // ---------- Matériaux ----------
  const texBallast = ballastTexture();
  const texGrass = grassTexture();
  const texConcrete = concreteTexture();
  const texSleeper = concreteTexture('#6d6a64', 41);
  const texEdge = platformEdgeTexture();
  const M = {
    ground: pbrMaterial('herbe', { vertexColors: true, repeat: [320, 320], color: '#e4f2c4' }),
    formation: pbrMaterial('herbe', { color: '#cfe8a0' }),
    bank: pbrMaterial('herbe', { color: '#b8d890', side: THREE.DoubleSide }),
    ballast: pbrMaterial('ballast', { color: '#e2e2e2', normalScale: 1.5, envMapIntensity: 0.3 }),
    rail: pbrMaterial('rouille', { color: '#a49a92', metal: true, repeat: [1, 0.2] }),
    sleeper: pbrMaterial('quai', { color: '#9a958d', repeat: [0.5, 0.5] }),
    steel: new THREE.MeshStandardMaterial({ color: '#8d9399', metalness: 0.6, roughness: 0.5 }),
    darkSteel: new THREE.MeshStandardMaterial({ color: '#33363a', metalness: 0.5, roughness: 0.6 }),
    wire: new THREE.LineBasicMaterial({ color: '#2b2b2b', fog: true }),
    platform: pbrMaterial('quai', { side: THREE.DoubleSide }),
    edge: new THREE.MeshStandardMaterial({ map: texEdge, roughness: 0.8, side: THREE.DoubleSide }),
    trunk: new THREE.MeshStandardMaterial({ color: '#4b3a2a', roughness: 1 }),
    leaves: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, flatShading: true }),
    brick: pbrMaterial('brique', { repeat: [3, 2] }),
    glass: new THREE.MeshStandardMaterial({ color: '#7f97a8', metalness: 0.2, roughness: 0.1, transparent: true, opacity: 0.55 }),
    white: new THREE.MeshStandardMaterial({ color: '#f1f1ee', roughness: 0.6 }),
    signalHead: new THREE.MeshStandardMaterial({ color: '#16181a', roughness: 0.7 }),
  };
  texBallast.repeat.set(1, 1);

  // ---------- Rubans balayés le long du tracé ----------
  // profile : liste de [latéral (m, + = droite), hauteur (m)]
  function makeRibbon(profile, material, length, { uScale = 0.25, vScale = 1, cast = false, receive = true } = {}) {
    const samples = Math.ceil(length / WORLD.step) + 1;
    const P = profile.length;
    const pos = new Float32Array(samples * P * 3);
    const uv = new Float32Array(samples * P * 2);
    const idx = [];
    for (let i = 0; i < samples - 1; i++) {
      for (let j = 0; j < P - 1; j++) {
        const a = i * P + j;
        const b = a + P;
        idx.push(a, a + 1, b, a + 1, b + 1, b); // faces vers le haut
      }
    }
    // v cumulé le long du profil
    const vAcc = [0];
    for (let j = 1; j < P; j++) vAcc.push(vAcc[j - 1] + Math.hypot(profile[j][0] - profile[j - 1][0], profile[j][1] - profile[j - 1][1]));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, material);
    mesh.receiveShadow = receive;
    mesh.castShadow = cast;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return {
      mesh,
      update(u0) {
        for (let i = 0; i < samples; i++) {
          const u = u0 + i * WORLD.step;
          track.frame(u, F);
          for (let j = 0; j < P; j++) {
            const k = (i * P + j) * 3;
            const lat = profile[j][0];
            pos[k] = F.x + F.rx * lat;
            pos[k + 1] = profile[j][1];
            pos[k + 2] = F.z + F.rz * lat;
            const t = (i * P + j) * 2;
            uv[t] = vAcc[j] * vScale;
            uv[t + 1] = u * uScale;
          }
        }
        geo.attributes.position.needsUpdate = true;
        geo.attributes.uv.needsUpdate = true;
        geo.computeVertexNormals();
      },
    };
  }

  const formation = makeRibbon([
    [-18.5, -0.5], [-11.5, -0.15], [-9.7, -0.6], [-8.3, -0.1], [3.8, -0.1], [5.2, -0.6], [7, -0.15], [14, -0.5],
  ], M.formation, WORLD.behind + WORLD.ahead, { uScale: 0.12, vScale: 0.12 });
  const ballast = makeRibbon([
    [-7.7, -0.1], [-6.25, 0.5], [1.75, 0.5], [3.2, -0.1],
  ], M.ballast, WORLD.behind + WORLD.ahead, { uScale: 0.5, vScale: 0.5 });
  const railProfile = (c) => [
    [c - 0.075, 0.55], [c - 0.075, 0.57], [c - 0.01, 0.585], [c - 0.01, 0.66], [c - 0.036, 0.67], [c - 0.036, 0.72],
    [c + 0.036, 0.72], [c + 0.036, 0.67], [c + 0.01, 0.66], [c + 0.01, 0.585], [c + 0.075, 0.57], [c + 0.075, 0.55],
  ];
  const railL = makeRibbon(railProfile(-0.7175), M.rail, WORLD.behind + WORLD.railAhead, { receive: true });
  const railR = makeRibbon(railProfile(0.7175), M.rail, WORLD.behind + WORLD.railAhead, { receive: true });
  const railL2 = makeRibbon(railProfile(TRACK2 - 0.7175), M.rail, WORLD.behind + WORLD.railAhead, { receive: true });
  // champignon poli par les roues : une seule bande pour les 4 rails (liaisons cachées sous le ballast)
  const tops = [TRACK2 - 0.7175, TRACK2 + 0.7175, -0.7175, 0.7175];
  const topProfile = [];
  tops.forEach((c, i) => {
    if (i) topProfile.push([c - 0.034, 0.3]);
    topProfile.push([c - 0.034, 0.7215], [c + 0.034, 0.7215]);
    if (i < 3) topProfile.push([c + 0.034, 0.3]);
  });
  const railTop = makeRibbon(topProfile, new THREE.MeshStandardMaterial({ color: '#d4d7da', metalness: 1, roughness: 0.22 }), WORLD.behind + WORLD.railAhead, { receive: false });
  const railR2 = makeRibbon(railProfile(TRACK2 + 0.7175), M.rail, WORLD.behind + WORLD.railAhead, { receive: true });

  // Traverses béton (InstancedMesh)
  const SLEEPERS = Math.ceil((WORLD.behind + WORLD.sleeperAhead) / WORLD.sleeperGap);
  const sleeperGeo = new THREE.BoxGeometry(2.6, 0.2, 0.28);
  const sleepers = new THREE.InstancedMesh(sleeperGeo, M.sleeper, SLEEPERS * 2);
  sleepers.receiveShadow = true;
  sleepers.frustumCulled = false;
  scene.add(sleepers);

  // Caténaire : poteaux + consoles (instanced), fils (lignes)
  const POLES = Math.ceil((WORLD.behind + WORLD.ahead) / WORLD.poleGap) + 2;
  const poleGeo = new THREE.BoxGeometry(0.26, 8, 0.2).translate(0, 4, 0);
  const armGeo = new THREE.BoxGeometry(8.4, 0.09, 0.09).translate(SIDE2 * 4.2, 0, 0);
  const braceGeo = new THREE.BoxGeometry(7.8, 0.05, 0.05).translate(-3.9, 0, 0);
  const insulatorGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6);
  const poles = new THREE.InstancedMesh(poleGeo, M.steel, POLES);
  const arms = new THREE.InstancedMesh(armGeo, M.darkSteel, POLES);
  const braces = new THREE.InstancedMesh(braceGeo, M.darkSteel, POLES);
  const insul = new THREE.InstancedMesh(insulatorGeo, M.white, POLES * 2);
  for (const m of [poles, arms, braces, insul]) {
    m.frustumCulled = false;
    scene.add(m);
  }
  poles.castShadow = true;
  const WIRE_N = Math.ceil((WORLD.behind + WORLD.ahead) / WORLD.step) + 1;
  function makeLine() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(WIRE_N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    const l = new THREE.Line(g, M.wire);
    l.frustumCulled = false;
    scene.add(l);
    return l;
  }
  const contact = makeLine();
  const messenger = makeLine();
  const contact2 = makeLine();
  const messenger2 = makeLine();
  const POLE_LAT = -SIDE2 * 3.4; // poteaux du côté opposé à la 2e voie

  function updateCatenary(u0) {
    const first = Math.ceil(u0 / WORLD.poleGap);
    for (let i = 0; i < POLES; i++) {
      const pu = (first + i) * WORLD.poleGap;
      track.frame(pu, F);
      tmpQ.setFromAxisAngle(UP, F.yaw);
      tmpP.set(F.x + F.rx * POLE_LAT, -0.1, F.z + F.rz * POLE_LAT);
      tmpM.compose(tmpP, tmpQ, tmpS.set(1, 1, 1));
      poles.setMatrixAt(i, tmpM);
      tmpP.y = 7.0;
      tmpM.compose(tmpP, tmpQ, tmpS);
      arms.setMatrixAt(i, tmpM);
      tmpP.y = 6.1;
      tmpM.compose(tmpP, tmpQ, tmpS);
      braces.setMatrixAt(i, tmpM);
      const st = ((first + i) % 2 ? 0.2 : -0.2) - 0.1;
      tmpP.set(F.x + F.rx * st, 6.5, F.z + F.rz * st);
      tmpM.compose(tmpP, tmpQ, tmpS);
      insul.setMatrixAt(i, tmpM);
      tmpP.set(F.x + F.rx * (st + TRACK2), 6.5, F.z + F.rz * (st + TRACK2));
      tmpM.compose(tmpP, tmpQ, tmpS);
      insul.setMatrixAt(i + POLES, tmpM);
    }
    for (const m of [poles, arms, braces, insul]) m.instanceMatrix.needsUpdate = true;
    const cp = contact.geometry.attributes.position.array;
    const mp = messenger.geometry.attributes.position.array;
    const cp2 = contact2.geometry.attributes.position.array;
    const mp2 = messenger2.geometry.attributes.position.array;
    for (let i = 0; i < WIRE_N; i++) {
      const u = u0 + i * WORLD.step;
      track.frame(u, F);
      const span = u / WORLD.poleGap;
      const n = Math.floor(span);
      const t = span - n;
      // zigzag du fil de contact entre deux poteaux
      const s0 = (n % 2 ? 0.2 : -0.2) - 0.1;
      const s1 = ((n + 1) % 2 ? 0.2 : -0.2) - 0.1;
      const lat = s0 + (s1 - s0) * t;
      cp[i * 3] = F.x + F.rx * lat;
      cp[i * 3 + 1] = 5.6;
      cp[i * 3 + 2] = F.z + F.rz * lat;
      mp[i * 3] = F.x + F.rx * lat;
      mp[i * 3 + 1] = 6.75 - 0.75 * 4 * t * (1 - t);
      mp[i * 3 + 2] = F.z + F.rz * lat;
      const l2 = lat + TRACK2;
      cp2[i * 3] = mp2[i * 3] = F.x + F.rx * l2;
      cp2[i * 3 + 1] = 5.6;
      mp2[i * 3 + 1] = mp[i * 3 + 1];
      cp2[i * 3 + 2] = mp2[i * 3 + 2] = F.z + F.rz * l2;
    }
    contact.geometry.attributes.position.needsUpdate = true;
    messenger.geometry.attributes.position.needsUpdate = true;
    contact2.geometry.attributes.position.needsUpdate = true;
    messenger2.geometry.attributes.position.needsUpdate = true;
  }

  function updateSleepers(u0) {
    const first = Math.ceil(u0 / WORLD.sleeperGap);
    for (let i = 0; i < SLEEPERS; i++) {
      const u = (first + i) * WORLD.sleeperGap;
      track.frame(u, F);
      tmpQ.setFromAxisAngle(UP, F.yaw);
      tmpP.set(F.x, 0.45, F.z);
      tmpM.compose(tmpP, tmpQ, tmpS.set(1, 1, 1));
      sleepers.setMatrixAt(i, tmpM);
      tmpP.set(F.x + F.rx * TRACK2, 0.45, F.z + F.rz * TRACK2);
      tmpM.compose(tmpP, tmpQ, tmpS);
      sleepers.setMatrixAt(i + SLEEPERS, tmpM);
    }
    sleepers.instanceMatrix.needsUpdate = true;
  }

  // ---------- Relief ----------
  const N = WORLD.terrainCells;
  const terrainGeo = new THREE.PlaneGeometry(WORLD.terrainSize, WORLD.terrainSize, N, N).rotateX(-Math.PI / 2);
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array((N + 1) * (N + 1) * 3), 3));
  const terrainBase = terrainGeo.attributes.position.array.slice();
  const terrain = new THREE.Mesh(terrainGeo, M.ground);
  terrain.receiveShadow = true;
  terrain.frustumCulled = false;
  scene.add(terrain);

  // Hauteur du sol (hors voie), utilisée aussi pour poser arbres et maisons
  const regions = createRegions({ scene, track, line, modeles: opts.modeles });
  // Relief réel (SRTM) relatif à la voie ; plateforme de la voie à -0.55, raccord en talus ou en tranchée
  function groundHeight(x, z) {
    track.locate(x, z, LOC);
    const d = LOC.d;
    let h = track.reliefAt(LOC.u, LOC.lat) + (fbm(x * 0.02, z * 0.02) - 0.5) * 1.2;
    if (d < 1500 && track.landAt(LOC.u, LOC.lat) === CLS.water) h -= 2.6;
    return -0.55 + (h + 0.55) * smooth(14, 70, d);
  }
  const fieldCols = ['#5a8a34', '#68963a', '#4f8030', '#78a040', '#4a7a2e', '#86a848', '#9aa850', '#7a6646', '#a8a85a', '#5e8a36', '#63903a'].map((c) => new THREE.Color(c));
  const landCols = [];
  landCols[CLS.meadow] = new THREE.Color('#5e8c36');
  landCols[CLS.forest] = new THREE.Color('#3d6128');
  landCols[CLS.scrub] = new THREE.Color('#587a34');
  landCols[CLS.water] = new THREE.Color('#4a5a3c');
  landCols[CLS.residential] = new THREE.Color('#6d8650');
  landCols[CLS.industrial] = new THREE.Color('#8a8a80');
  landCols[CLS.quarry] = new THREE.Color('#cfcbbd');
  landCols[CLS.spoil] = new THREE.Color('#3f3d37');
  landCols[CLS.wetland] = new THREE.Color('#5d7a44');
  landCols[CLS.orchard] = new THREE.Color('#6a9a3e');
  landCols[CLS.cemetery] = new THREE.Color('#6f8a58');
  landCols[CLS.road] = new THREE.Color('#5f5f5c');
  landCols[CLS.rail] = new THREE.Color('#77736a');
  function updateTerrain(cx, cz) {
    const pos = terrainGeo.attributes.position.array;
    const col = terrainGeo.attributes.color.array;
    for (let i = 0; i < pos.length; i += 3) {
      const x = terrainBase[i] + cx;
      const z = terrainBase[i + 2] + cz;
      pos[i] = x;
      pos[i + 1] = groundHeight(x, z);
      pos[i + 2] = z;
      // parcelles agricoles (grandes cases bruitées) + nuances
      track.locate(x, z, LOC);
      const cl = track.landAt(LOC.u, LOC.lat);
      let base = landCols[cl];
      if (!base) {
        // champs : grandes parcelles bruitées, orientées le long de la voie
        const fx = Math.floor((LOC.lat + vnoise(x * 0.01, z * 0.01) * 60) / 160);
        const fz = Math.floor((LOC.u + vnoise(z * 0.01, x * 0.01) * 60) / 230);
        base = fieldCols[Math.floor(hash2(fx, fz) * fieldCols.length)];
      }
      const v = 0.85 + vnoise(x * 0.05, z * 0.05) * 0.3;
      col[i] = base.r * v * 3.0;
      col[i + 1] = base.g * v * 3.0;
      col[i + 2] = base.b * v * 3.0;
    }
    terrainGeo.attributes.position.needsUpdate = true;
    terrainGeo.attributes.color.needsUpdate = true;
    terrainGeo.computeVertexNormals();
  }

  // ---------- Voies annexes des gares (OSM) : faisceaux, voies de garage, 2e voie à quai ----------
  const sidings = (() => {
    const S = line.arr.sidings; // [x1, z1, x2, z2, u] par tronçon (<= 8 m)
    const NS = S.length / 5;
    const CH = 1500;
    const buckets = new Map();
    for (let i = 0; i < NS; i++) { const k = Math.floor(S[i * 5 + 4] / CH); if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(i); }
    // texture de voie vue de dessus : ballast + une traverse (une répétition = 0,6 m)
    const cv = document.createElement('canvas');
    cv.width = 64; cv.height = 32;
    const c = cv.getContext('2d');
    c.fillStyle = '#8c867c'; c.fillRect(0, 0, 64, 32);
    for (let i = 0; i < 260; i++) { c.fillStyle = (i % 3) ? '#6f6a62' : '#a8a296'; c.fillRect((i * 37) % 64, (i * 53) % 32, 2, 2); }
    c.fillStyle = '#5b4d40'; c.fillRect(7, 9, 50, 13);
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const bedMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 });
    const railMat = new THREE.MeshStandardMaterial({ color: '#9a938a', metalness: 0.7, roughness: 0.35 });
    const chunks = new Map();
    function build(k) {
      const ids = buckets.get(k) || [];
      const bed = [], buv = [], rail = [];
      const quad = (arr, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz) => arr.push(ax, ay, az, bx, by, bz, cx, cy, cz, ax, ay, az, cx, cy, cz, dx, dy, dz);
      for (const i of ids) {
        const x1 = S[i * 5], z1 = S[i * 5 + 1], x2 = S[i * 5 + 2], z2 = S[i * 5 + 3];
        const L = Math.hypot(x2 - x1, z2 - z1) || 1;
        const nx = -(z2 - z1) / L, nz = (x2 - x1) / L;
        const y = Math.max(0, groundHeight((x1 + x2) / 2, (z1 + z2) / 2) + 0.45);
        const w = 1.6;
        const yb = y + 0.3;
        // ballast + traverses (deux sens de face : visible des deux côtés)
        quad(bed, x1 - nx * w, yb, z1 - nz * w, x1 + nx * w, yb, z1 + nz * w, x2 + nx * w, yb, z2 + nz * w, x2 - nx * w, yb, z2 - nz * w);
        const v1 = (S[i * 5 + 4] - L / 2) / 0.6, v2 = v1 + L / 0.6;
        buv.push(0, v1, 1, v1, 1, v2, 0, v1, 1, v2, 0, v2);
        for (const s of [-0.7175, 0.7175]) {
          const a = s - 0.035, b = s + 0.035, yr = yb + 0.16;
          quad(rail, x1 + nx * a, yr, z1 + nz * a, x1 + nx * b, yr, z1 + nz * b, x2 + nx * b, yr, z2 + nz * b, x2 + nx * a, yr, z2 + nz * a);
          quad(rail, x1 + nx * a, yb, z1 + nz * a, x1 + nx * a, yr, z1 + nz * a, x2 + nx * a, yr, z2 + nz * a, x2 + nx * a, yb, z2 + nz * a);
          quad(rail, x1 + nx * b, yr, z1 + nz * b, x1 + nx * b, yb, z1 + nz * b, x2 + nx * b, yb, z2 + nz * b, x2 + nx * b, yr, z2 + nz * b);
        }
      }
      const group = new THREE.Group();
      if (bed.length) {
        const gb = new THREE.BufferGeometry();
        gb.setAttribute('position', new THREE.Float32BufferAttribute(bed, 3));
        gb.setAttribute('uv', new THREE.Float32BufferAttribute(buv, 2));
        const nrm = new Float32Array(bed.length); for (let j = 1; j < nrm.length; j += 3) nrm[j] = 1;
        gb.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
        const mb = new THREE.Mesh(gb, bedMat); mb.receiveShadow = true;
        const gr = new THREE.BufferGeometry();
        gr.setAttribute('position', new THREE.Float32BufferAttribute(rail, 3));
        gr.computeVertexNormals();
        const mr = new THREE.Mesh(gr, railMat);
        group.add(mb, mr);
      }
      scene.add(group);
      return group;
    }
    function update(camU) {
      const k0 = Math.floor((camU - 300) / CH), k1 = Math.floor((camU + WORLD.buildAhead + 300) / CH);
      for (const [k, gr] of chunks) if (k < k0 || k > k1) { scene.remove(gr); gr.traverse((o) => o.geometry && o.geometry.dispose()); chunks.delete(k); }
      for (let k = k0; k <= k1; k++) if (!chunks.has(k)) chunks.set(k, build(k));
    }
    return { update };
  })();

  // Quais réels (OSM), numéros de voie
  {
    const T = line.arr.platforms;
    const pos = new Float32Array(T.length);
    const uv = new Float32Array((T.length / 3) * 2);
    for (let i = 0, j = 0; i < T.length; i += 3, j += 2) {
      pos[i] = T[i]; pos[i + 1] = T[i + 1] > 1 ? 1.4 : -0.3; pos[i + 2] = T[i + 2];
      uv[j] = T[i] * 0.25; uv[j + 1] = T[i + 2] * 0.25 + T[i + 1] * 0.25;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, M.platform);
    m.receiveShadow = true;
    m.frustumCulled = false;
    scene.add(m);
    const postGeo = new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6).translate(0, 1.3, 0);
    const plateGeo = new THREE.PlaneGeometry(0.9, 0.62);
    for (const s of line.platSigns) {
      const tx = plateTexture(s.ref, { w: 192, h: 132, bg: '#1d3a6e', fg: '#ffffff', font: 'bold 84px Arial, sans-serif', border: '#ffffff' }).tex;
      const grp = new THREE.Group();
      const post = new THREE.Mesh(postGeo, M.darkSteel);
      const plate = new THREE.Mesh(plateGeo, new THREE.MeshStandardMaterial({ map: tx, roughness: 0.5, side: THREE.DoubleSide }));
      plate.position.y = 2.75;
      grp.add(post, plate);
      track.frame(s.u, F);
      grp.position.set(s.x, 1.4, s.z);
      grp.rotation.y = F.yaw;
      scene.add(grp);
    }
  }

  // ---------- Arbres et maisons ----------
  const forest = createTreeImpostors(WORLD.maxTrees);
  scene.add(forest.mesh);
  // Bâtiments réels (OpenStreetMap) : murs, toits à deux pans (maisons, églises), toits plats (halls, immeubles)
  const buildings = (() => {
    const B = line.arr.buildings; // [u, x, z, largeur, profondeur, angle, hauteur, type + remplissage/2]
    const NB = B.length / 8;
    const MAXB = opts.low ? 1600 : WORLD.maxHouses;
    const lat = new Float32Array(NB);
    const skip = new Uint8Array(NB);
    const lm = line.landmarks.filter((l) => ['cathedral', 'belfry', 'cement'].includes(l.type));
    for (let i = 0; i < NB; i++) {
      track.locate(B[i * 8 + 1], B[i * 8 + 2], LOC);
      lat[i] = LOC.lat;
      for (const l of lm) if (Math.hypot(B[i * 8 + 1] - l.x, B[i * 8 + 2] - l.z) < ({ cathedral: 75, cement: 80 }[l.type] || 30)) skip[i] = 1;
    }
    const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    // Texture à l'échelle réelle sur les grands bâtiments, quelle que soit la taille de l'instance (tuile : m)
    const alEchelle = (mat, calcul) => {
      mat.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
          vec3 tailleI = vec3( length( instanceMatrix[0].xyz ), length( instanceMatrix[1].xyz ), length( instanceMatrix[2].xyz ) );
          vec2 faceI = abs( normal.x ) > 0.5 ? tailleI.zy : tailleI.xy;
          vec2 uvI = ${calcul};
          #ifdef USE_MAP
            vMapUv = uvI;
          #endif
          #ifdef USE_NORMALMAP
            vNormalMapUv = uvI;
          #endif
          #ifdef USE_ROUGHNESSMAP
            vRoughnessMapUv = uvI;
          #endif
          #ifdef USE_METALNESSMAP
            vMetalnessMapUv = uvI;
          #endif
          #ifdef USE_AOMAP
            vAoMapUv = uvI;
          #endif`);
      };
      mat.customProgramCacheKey = () => calcul;
      return mat;
    };
    const walls = new THREE.InstancedMesh(box, alEchelle(M.brick.clone(), 'uv * faceI / 2.2'), MAXB);
    const halls = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7, metalness: 0.25 }), MAXB);
    // maisons, garages, églises : modèles Blender (faîte selon z), [géométrie, largeur, hauteur du mur, longueur]
    const MG = opts.modeles.maisons.geo;
    const VAR = {
      a: ['maison_a', 6, 7.2, 10], b: ['maison_b', 7, 7.2, 11], c: ['maison_c', 5.6, 7.2, 9], d: ['maison_d', 9, 7.2, 14],
      rang: ['maison_rang', 7, 7.2, 22], garage: ['garage', 3.5, 2.6, 6], eglise: ['eglise', 10, 8, 24],
    };
    const maisons = Object.values(VAR).map((v, k) => {
      const m = new THREE.InstancedMesh(MG[v[0]], opts.modeles.maisons.mat, k > 5 ? 60 : MAXB);
      v.push(m);
      return m;
    });
    // nuances de brique et de tuile, propres à chaque maison
    const TONS = ['#ffffff', '#f3e6da', '#e2d5c8', '#fff6ec', '#d9cfc8', '#f0dccf', '#cfc9c4'].map((c) => new THREE.Color(c));
    const caps = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.35, 1).translate(0, 0.175, 0), new THREE.MeshStandardMaterial({ color: '#4a4b4d', roughness: 0.95 }), MAXB);
    const facadeTex = facadeTexture();
    facadeTex.wrapS = THREE.RepeatWrapping;
    const facadeGeo = mergeGeometries([
      new THREE.PlaneGeometry(1, 1).rotateY(Math.PI / 2).translate(0.505, 0.5, 0),
      new THREE.PlaneGeometry(1, 1).rotateY(-Math.PI / 2).translate(-0.505, 0.5, 0),
      new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0.505),
      new THREE.PlaneGeometry(1, 1).rotateY(Math.PI).translate(0, 0.5, -0.505),
    ]);
    const facades = new THREE.InstancedMesh(facadeGeo, alEchelle(new THREE.MeshStandardMaterial({ map: facadeTex, alphaTest: 0.5, roughness: 0.4, metalness: 0.1 }), 'vec2( uv.x * max( 1.0, floor( faceI.x / 11.0 + 0.5 ) ), uv.y )'), MAXB);
    const BRICKS = ['#ffffff', '#f2d6c4', '#d9b8a0', '#ffffff', '#f6efe6', '#c99c84', '#e8e0d4'].map((c) => new THREE.Color(c));
    const HALLS = ['#c9ccc8', '#a9b0b4', '#d8d2c0', '#8f9aa0', '#b8b0a0', '#9aa49a'].map((c) => new THREE.Color(c));
    for (let i = 0; i < MAXB; i++) {
      walls.setColorAt(i, BRICKS[i % BRICKS.length]);
      halls.setColorAt(i, HALLS[(i * 5) % HALLS.length]);
    }
    const all = [walls, halls, caps, facades, ...maisons];
    for (const m of all) {
      m.frustumCulled = false;
      m.castShadow = m !== facades;
      m.receiveShadow = true;
      m.count = 0;
      scene.add(m);
    }
    // premier bâtiment dont u >= v (recherche dichotomique)
    function first(v) {
      let lo = 0, hi = NB;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (B[mid * 8] < v) lo = mid + 1; else hi = mid; }
      return lo;
    }
    const n = { w: 0, h: 0, c: 0, f: 0, m: 0 };
    function update(camU, stations) {
      n.w = n.h = n.c = n.f = n.m = 0;
      for (const m of maisons) m.count = 0;
      const i0 = first(camU - 160);
      const i1 = first(camU + WORLD.buildAhead);
      for (let pass = 0; pass < 2; pass++) {
        for (let i = i0; i < i1; i++) {
          if (skip[i]) continue;
          const al = Math.abs(lat[i]);
          if ((pass === 0) !== (al < 260)) continue;
          if (n.w + n.h + n.m >= MAXB) break;
          const u = B[i * 8];
          if (al < 12) continue;
          if (al < 30 && stations.some((s) => u > s - 260 && u < s + 80)) continue;
          const x = B[i * 8 + 1];
          const z = B[i * 8 + 2];
          const w = B[i * 8 + 3];
          const dep = B[i * 8 + 4];
          const kf = B[i * 8 + 7];
          const kind = Math.floor(kf);
          const hh = B[i * 8 + 6];
          const y = groundHeight(x, z) - 0.4;
          tmpQ.setFromAxisAngle(UP, -B[i * 8 + 5]);
          const big = kind === 2 || kind === 5 || w * dep > 450 || (hh > 12 && kind !== 3);
          if (kind === 2) {
            halls.setMatrixAt(n.h++, tmpM.compose(tmpP.set(x, y, z), tmpQ, tmpS.set(w, hh, dep)));
            caps.setMatrixAt(n.c++, tmpM.compose(tmpP.set(x, y + hh, z), tmpQ, tmpS.set(w * 1.01, 1, dep * 1.01)));
            continue;
          }
          if (big) {
            walls.setMatrixAt(n.w++, tmpM.compose(tmpP.set(x, y, z), tmpQ, tmpS.set(w, hh, dep)));
            facades.setMatrixAt(n.f++, tmpM);
            caps.setMatrixAt(n.c++, tmpM.compose(tmpP.set(x, y + hh, z), tmpQ, tmpS.set(w * 1.01, 1, dep * 1.01)));
            continue;
          }
          // modèle choisi selon les proportions réelles, faîte dans le sens de la plus grande longueur
          const along = w > dep;
          const rw = along ? dep : w;
          const rd = along ? w : dep;
          const h = hash2(i, 7);
          const V = kind === 3 && rw > 6 ? VAR.eglise : kind === 4 || rw < 3.6 ? VAR.garage
            : rd / rw > 2.1 ? VAR.rang : rw > 8 ? VAR.d : h < 0.4 ? VAR.a : h < 0.7 ? VAR.b : VAR.c;
          const m = V[4];
          if (m.count >= m.instanceMatrix.count) continue;
          const rq = tmpQ2.copy(tmpQ);
          if (along) rq.multiply(QY90);
          if (hash2(i, 3) < 0.5) rq.multiply(QY180);
          m.setMatrixAt(m.count, tmpM.compose(tmpP.set(x, y, z), rq, tmpS.set(rw / V[1], kind === 3 ? Math.min(hh / V[2], (rw / V[1]) * 1.4) : hh / V[2], rd / V[3])));
          m.setColorAt(m.count++, TONS[Math.floor(hash2(i, 5) * TONS.length)]);
          n.m++;
        }
      }
      walls.count = n.w; halls.count = n.h; caps.count = n.c; facades.count = n.f;
      for (const m of maisons) if (m.instanceColor) m.instanceColor.needsUpdate = true;
      for (const m of all) m.instanceMatrix.needsUpdate = true;
    }
    return { update, count: () => n.w + n.h + n.m };
  })();

  // Eau réelle (canal Nimy-Blaton, Haine, étangs, Escaut) : un seul maillage, préparé hors ligne
  {
    const W = line.arr.water;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(W), 3));
    const nrm = new Float32Array(W.length);
    for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1;
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    const water = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#1b2d36', roughness: 0.22, metalness: 0, envMapIntensity: 0.5, side: THREE.DoubleSide }));
    water.receiveShadow = true;
    water.frustumCulled = false;
    scene.add(water);
  }

  const decor = createDecor({ scene, track, groundHeight, grass: M.bank, opts });
  let stationsForDecor = [];
  function nearStation(u) {
    for (const s of stationsForDecor) if (u > s - 280 && u < s + 60) return true;
    return false;
  }

  const TREE_DENS = [];
  TREE_DENS[CLS.field] = 0.02; TREE_DENS[CLS.farmland] = 0.008; TREE_DENS[CLS.meadow] = 0.08;
  TREE_DENS[CLS.forest] = 0.9; TREE_DENS[CLS.scrub] = 0.4; TREE_DENS[CLS.wetland] = 0.22;
  TREE_DENS[CLS.residential] = 0.1; TREE_DENS[CLS.orchard] = 0.55; TREE_DENS[CLS.cemetery] = 0.18;
  TREE_DENS[CLS.spoil] = 0.12; TREE_DENS[CLS.water] = 0; TREE_DENS[CLS.road] = 0; TREE_DENS[CLS.rail] = 0;
  TREE_DENS[CLS.industrial] = 0.015; TREE_DENS[CLS.quarry] = 0.01;
  function updateDecor(cx, cz, camU) {
    let nl = 0;
    let nh = 0;
    const C = WORLD.treeCell;
    const R = WORLD.treeRadius;
    const gx0 = Math.floor((cx - R) / C);
    const gx1 = Math.floor((cx + R) / C);
    const gz0 = Math.floor((cz - R) / C);
    const gz1 = Math.floor((cz + R) / C);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const h = hash2(gx, gz);
        const x = (gx + hash2(gz, gx + 9)) * C;
        const z = (gz + hash2(gx + 3, gz - 5)) * C;
        track.locate(x, z, LOC);
        const u = LOC.u;
        const d = LOC.d;
        if (u < camU - 150 || d < 20 || decor.onRoad(u) || regions.blocked(x, z)) continue;
        const cl = track.landAt(u, LOC.lat);
        if (nearStation(u) && d < 40) continue;
        const dens = TREE_DENS[cl] ?? 0.02;
        if (h > dens) continue;
        const y = groundHeight(x, z);
        const conifer = hash2(gx * 11, gz * 13) < (cl === CLS.forest ? 0.3 : 0.12);
        if (nl >= WORLD.maxTrees) continue;
        const ess = forest.pick(conifer ? ESSENCES.conifere : ESSENCES.feuillu, hash2(gx * 5, gz));
        forest.set(nl++, x, y, z, ess, hash2(gx * 3, gz * 5), h * 40, 0.95 + hash2(gz, gx * 7) * 0.15);
      }
    }
    forest.commit(nl);
  }

  // ---------- Signaux lumineux (pool) ----------
  const lampGeo = new THREE.CircleGeometry(0.11, 16);
  const signalPool = Array.from({ length: 5 }, () => {
    const g = new THREE.Group();
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5.2, 8).translate(0, 2.6, 0), M.steel);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.25, 0.25), M.signalHead);
    head.position.set(0, 5.6, 0);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.4, 0.02), M.signalHead);
    plate.position.set(0, 5.6, 0.14);
    g.add(mast, head, plate);
    const lamps = {};
    [['green', '#2bff6a', 5.98], ['yellow', '#ffcf2b', 5.6], ['red', '#ff2b1f', 5.22]].forEach(([k, c, y]) => {
      const mat = new THREE.MeshBasicMaterial({ color: '#1a1a1a', fog: true });
      const l = new THREE.Mesh(lampGeo, mat);
      l.position.set(0, y, -0.13);
      l.rotation.y = Math.PI;
      // halo visible de loin
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      halo.position.set(0, y, -0.2);
      halo.scale.setScalar(0.9);
      g.add(l, halo);
      lamps[k] = { mat, halo, color: new THREE.Color(c) };
    });
    // la tête regarde vers le train (vers +z en repère local)
    g.rotation.order = 'YXZ';
    g.visible = false;
    scene.add(g);
    return { group: g, lamps, ref: null };
  });

  function setAspect(view, aspect) {
    for (const k of ['green', 'yellow', 'red']) {
      const L = view.lamps[k];
      const on = k === aspect;
      L.mat.color.copy(on ? L.color : tmpC.set('#1a1a1a'));
      L.halo.material.opacity = on ? 0.55 : 0;
    }
  }

  // ---------- Panneaux de vitesse (pool) ----------
  const speedPool = Array.from({ length: 6 }, () => {
    const g = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6).translate(0, 1.3, 0), M.steel);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.6 });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75), mat);
    board.position.set(0, 2.9, -0.03);
    board.rotation.y = Math.PI; // face au train
    g.add(post, board);
    g.visible = false;
    scene.add(g);
    return { group: g, mat, ref: null };
  });

  // ---------- Gares (pool) ----------
  const PLAT_BACK = 240; // le quai s'étend derrière le repère d'arrêt
  const PLAT_FRONT = 18;
  const clockTex = clockFaceTexture();
  function makePlatformRibbon(profile, material) {
    const samples = Math.ceil((PLAT_BACK + PLAT_FRONT) / WORLD.step) + 1;
    return makeRibbonFixed(profile, material, samples);
  }
  function makeRibbonFixed(profile, material, samples) {
    const P = profile.length;
    const pos = new Float32Array(samples * P * 3);
    const uv = new Float32Array(samples * P * 2);
    const idx = [];
    for (let i = 0; i < samples - 1; i++) for (let j = 0; j < P - 1; j++) {
      const a = i * P + j;
      idx.push(a, a + P, a + 1, a + 1, a + P, a + P + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, material);
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return {
      mesh,
      build(u0, vScale = 0.2, uScale = 0.2, mirror = 1) {
        let vAcc = 0;
        for (let i = 0; i < samples; i++) {
          const u = u0 + i * WORLD.step;
          track.frame(u, F);
          vAcc = 0;
          for (let j = 0; j < P; j++) {
            if (j > 0) vAcc += Math.hypot(profile[j][0] - profile[j - 1][0], profile[j][1] - profile[j - 1][1]);
            const k = (i * P + j) * 3;
            pos[k] = F.x + F.rx * profile[j][0] * mirror;
            pos[k + 1] = profile[j][1];
            pos[k + 2] = F.z + F.rz * profile[j][0] * mirror;
            uv[(i * P + j) * 2] = vAcc * vScale;
            uv[(i * P + j) * 2 + 1] = u * uScale;
          }
        }
        geo.attributes.position.needsUpdate = true;
        geo.attributes.uv.needsUpdate = true;
        geo.computeVertexNormals();
      },
    };
  }

  const shelterGeo = {
    roof: new THREE.BoxGeometry(3.4, 0.12, 9),
    post: new THREE.BoxGeometry(0.1, 2.8, 0.1).translate(0, 1.4, 0),
    back: new THREE.BoxGeometry(0.05, 2.2, 8.6).translate(0, 1.3, 0),
    lamp: new THREE.CylinderGeometry(0.05, 0.06, 4.5, 6).translate(0, 2.25, 0),
    lampHead: new THREE.BoxGeometry(0.25, 0.12, 0.6),
    sign: new THREE.PlaneGeometry(2.4, 0.5),
    marker: new THREE.PlaneGeometry(0.5, 0.7),
    clock: new THREE.CircleGeometry(0.35, 24),
    hand: new THREE.BoxGeometry(0.03, 0.26, 0.01).translate(0, 0.12, 0),
  };
  const markerTex = plateTexture('ARRÊT', { w: 128, h: 180, bg: '#f2f2ee', fg: '#111', font: 'bold 34px Arial, sans-serif', border: '#111' }).tex;

  const stationPool = Array.from({ length: 3 }, () => {
    const g = new THREE.Group();
    const top = makePlatformRibbon([[1.66, 0.0], [1.66, 1.43], [1.74, 1.45], [7.5, 1.45], [7.5, 0.0]], M.platform);
    const edge = makePlatformRibbon([[1.7, 1.452], [2.3, 1.452]], M.edge);
    // quai de la 2e voie (à gauche)
    const L = -Math.abs(TRACK2); // repère d'origine : quai à droite, 2e voie à gauche (miroir à la construction)
    const top2 = makePlatformRibbon([[L - 1.66, 0.0], [L - 1.66, 1.43], [L - 1.74, 1.45], [L - 6.5, 1.45], [L - 6.5, 0.0]], M.platform);
    const edge2 = makePlatformRibbon([[L - 2.3, 1.452], [L - 1.7, 1.452]], M.edge);
    g.add(top.mesh, edge.mesh, top2.mesh, edge2.mesh);
    const signTex = plateTexture('', { w: 512, h: 112, bg: '#1d3a6e', fg: '#ffffff', font: 'bold 60px Arial, sans-serif' });
    const signMat = new THREE.MeshStandardMaterial({ map: signTex.tex, roughness: 0.5 });
    const parts = { shelters: [], lamps: [], signs: [] };
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Group();
      const roof = new THREE.Mesh(shelterGeo.roof, M.darkSteel);
      roof.position.set(0, 2.9, 0);
      roof.castShadow = true;
      const back = new THREE.Mesh(shelterGeo.back, M.glass);
      back.position.set(1.3, 0, 0);
      s.add(roof, back);
      for (const z of [-4, 0, 4]) {
        const p = new THREE.Mesh(shelterGeo.post, M.darkSteel);
        p.position.set(1.3, 0, z);
        s.add(p);
      }
      g.add(s);
      parts.shelters.push(s);
    }
    for (let i = 0; i < 13; i++) {
      const l = new THREE.Group();
      const post = new THREE.Mesh(shelterGeo.lamp, M.darkSteel);
      const head = new THREE.Mesh(shelterGeo.lampHead, M.darkSteel);
      head.position.set(-0.25, 4.5, 0);
      l.add(post, head);
      g.add(l);
      parts.lamps.push(l);
    }
    for (let i = 0; i < 3; i++) {
      const sg = new THREE.Group();
      const p1 = new THREE.Mesh(shelterGeo.lamp, M.darkSteel);
      p1.scale.y = 0.62;
      p1.position.x = -1.1;
      const p2 = p1.clone();
      p2.position.x = 1.1;
      const board = new THREE.Mesh(shelterGeo.sign, signMat);
      board.position.y = 2.75;
      const boardBack = board.clone();
      boardBack.rotation.y = Math.PI;
      sg.add(p1, p2, board, boardBack);
      g.add(sg);
      parts.signs.push(sg);
    }
    // repère d'arrêt + horloge
    const marker = new THREE.Group();
    const mpost = new THREE.Mesh(shelterGeo.lamp, M.darkSteel);
    mpost.scale.y = 0.45;
    const mboard = new THREE.Mesh(shelterGeo.marker, new THREE.MeshStandardMaterial({ map: markerTex, roughness: 0.6 }));
    mboard.position.y = 2.2;
    marker.add(mpost, mboard);
    g.add(marker);
    const clock = new THREE.Group();
    const cpost = new THREE.Mesh(shelterGeo.lamp, M.darkSteel);
    cpost.scale.y = 0.75;
    const face = new THREE.Mesh(shelterGeo.clock, new THREE.MeshBasicMaterial({ map: clockTex }));
    face.position.y = 3.6;
    const back = face.clone();
    back.rotation.y = Math.PI;
    const hHand = new THREE.Mesh(shelterGeo.hand, M.signalHead);
    hHand.scale.y = 0.7;
    hHand.position.set(0, 3.6, 0.07);
    const mHand = new THREE.Mesh(shelterGeo.hand, M.signalHead);
    mHand.position.set(0, 3.6, 0.072);
    clock.add(cpost, face, back, hHand, mHand);
    g.add(clock);
    // bâtiment de gare
    const building = new THREE.Mesh(opts.modeles.maisons.geo.gare, opts.modeles.maisons.mat);
    building.castShadow = true;
    g.add(building);
    g.visible = false;
    scene.add(g);
    return { group: g, top, edge, top2, edge2, signTex, parts, marker, clock, clockFace: face, clockBack: back, hHand, mHand, building, ref: null };
  });

  // Place un objet à (u, latéral, hauteur), tourné face au train si `face`
  let MIR = 1; // miroir latéral de la gare en construction (quai à gauche : -1)
  function place(obj, u, lat, y = 0, turn = 0) {
    track.frame(u, F);
    obj.position.set(F.x + F.rx * lat * MIR, y, F.z + F.rz * lat * MIR);
    obj.rotation.set(0, F.yaw + turn + (MIR < 0 ? Math.PI : 0), 0);
  }

  function buildStation(view, st) {
    const u0 = st.u - PLAT_FRONT;
    // Le quai va de u - PLAT_BACK (derrière) à u + PLAT_FRONT (devant) ; ruban construit de u+FRONT vers l'arrière
    MIR = st.side || 1;
    view.top.build(st.u - PLAT_BACK, 0.25, 0.25, MIR);
    view.edge.build(st.u - PLAT_BACK, 1 / 0.6, 0.25, MIR);
    view.top2.build(st.u - PLAT_BACK, 0.25, 0.25, MIR);
    view.edge2.build(st.u - PLAT_BACK, 1 / 0.6, 0.25, MIR);
    void u0;
    const sp = view.parts;
    place(sp.shelters[0], st.u - 40, 4.8, 1.45);
    place(sp.shelters[1], st.u - 120, 4.8, 1.45);
    const T2 = -Math.abs(TRACK2);
    place(sp.shelters[2], st.u - 70, T2 - 4.4, 1.45, Math.PI);
    sp.lamps.forEach((l, i) => (i < 9 ? place(l, st.u + 10 - i * 28, 6.6, 1.45) : place(l, st.u - 10 - (i - 9) * 55, T2 - 5.6, 1.45, Math.PI)));
    sp.signs.forEach((s, i) => place(s, st.u - 15 - i * 85, 5.4, 1.45, Math.PI / 2));
    // le panneau est vu depuis la voie : face au côté gauche (rotation de 90°)
    place(view.marker, st.u, 2.4, 1.45);
    place(view.clock, st.u - 70, 5.6, 1.45);
    // Mons : la passerelle sert de gare ; Tournai : grande gare ; ailleurs : gare de village
    const grande = st.name === 'Tournai';
    const fam = grande ? opts.modeles.monuments : opts.modeles.maisons;
    view.building.geometry = grande ? fam.geo.gare_tournai : fam.geo.gare;
    view.building.material = fam.mat;
    view.building.userData.absent = st.name === 'Mons';
    place(view.building, st.u - 80, grande ? 18.4 : 13.6);
    const t = view.signTex;
    t.ctx.fillStyle = '#1d3a6e';
    t.ctx.fillRect(0, 0, 512, 112);
    t.ctx.fillStyle = '#fff';
    t.ctx.font = 'bold 60px Arial, sans-serif';
    const fit = Math.min(60, Math.floor((60 * 480) / t.ctx.measureText(st.name).width));
    t.ctx.font = 'bold ' + fit + 'px Arial, sans-serif';
    t.ctx.fillText(st.name, 256, 60);
    t.tex.needsUpdate = true;
    view.group.visible = true;
    mergeStation(view);
    MIR = 1;
  }

  // Fusionne les pièces fixes d'une gare par matériau (moins de draw calls). Les originaux restent cachés
  // et servent de modèle à la prochaine construction.
  function mergeStation(view) {
    if (view.merged) for (const m of view.merged) { view.group.remove(m); m.geometry.dispose(); }
    view.merged = [];
    const skip = new Set([view.top.mesh, view.edge.mesh, view.top2.mesh, view.edge2.mesh, view.hHand, view.mHand, view.clockFace, view.clockBack]);
    view.originals ??= [];
    if (!view.originals.length) view.group.traverse((o) => { if (o.isMesh && !skip.has(o)) view.originals.push(o); });
    view.group.updateMatrixWorld(true);
    const byMat = new Map();
    for (const o of view.originals) {
      if (o.userData.absent) { o.visible = false; continue; }
      o.visible = true;
      o.updateWorldMatrix(true, false);
      if (!byMat.has(o.material)) byMat.set(o.material, []);
      byMat.get(o.material).push(o);
    }
    for (const [mat, list] of byMat) {
      const geos = list.map((o) => {
        const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
        for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
        return g;
      });
      const merged = mergeGeometries(geos);
      for (const g of geos) g.dispose();
      if (!merged) continue;
      for (const o of list) o.visible = false;
      const m = new THREE.Mesh(merged, mat);
      m.castShadow = list.some((o) => o.castShadow);
      m.receiveShadow = true;
      m.frustumCulled = false;
      view.group.add(m);
      view.merged.push(m);
    }
  }

  // ---------- Objets 3D de quai (chargés après coup) ----------
  let props = null;
  const propMats = Array.from({ length: 40 }, () => new THREE.Matrix4());
  const tmpE = new THREE.Euler();
  function setProps(models) {
    props = {
      banc: propSet(scene, models.banc, 24, { shadow: false }),
      lampadaire: propSet(scene, models.lampadaire, 9, { shadow: false }),
      poubelle: propSet(scene, models.poubelle, 12, { shadow: false }),
      horloge: propSet(scene, models.horloge, 3, { shadow: false }),
      buisson: propSet(scene, models.buisson, 24, { shadow: false }),
    };
    for (const v of stationPool) {
      v.clockFace.visible = false;
      v.clockBack.visible = false;
    }
    lastPropKey = '';
  }
  // matrice d'un objet posé le long de la voie : (u, latéral, hauteur), tourné de turn par rapport au cap
  let PMIR = 1;
  function propMatrix(m, u, lat, y, turn, s = 1) {
    track.frame(u, F);
    tmpQ.setFromEuler(tmpE.set(0, F.yaw + turn + (PMIR < 0 ? Math.PI : 0), 0));
    return m.compose(tmpP.set(F.x + F.rx * lat * PMIR, y, F.z + F.rz * lat * PMIR), tmpQ, tmpS.set(s, s, s));
  }
  let lastPropKey = '';
  function rebuildProps() {
    const active = stationPool.filter((v) => v.ref);
    const key = active.map((v) => v.ref.u).join(',');
    if (!props || key === lastPropKey) return;
    lastPropKey = key;
    const put = (name, fill) => {
      let n = 0;
      for (const v of active) { PMIR = v.ref.side || 1; n = fill(v.ref.u, n); }
      PMIR = 1;
      props[name].set(propMats, n);
    };
    const L = -Math.PI / 2; // face à la voie
    put('lampadaire', (u, n) => {
      // lanternes sur la façade du bâtiment de gare (côté quai)
      for (const du of [-68, -80, -92]) propMatrix(propMats[n++], u + du, 8.85, 3.3, L);
      return n;
    });
    put('banc', (u, n) => {
      for (const du of [-28, -52, -100, -128, -170, -200]) propMatrix(propMats[n++], u + du, 5.6, 1.45, L);
      return n;
    });
    put('poubelle', (u, n) => {
      for (const du of [-24, -96, -165, -205]) propMatrix(propMats[n++], u + du, 6.2, 1.45, L + 0.4);
      return n;
    });
    put('horloge', (u, n) => {
      propMatrix(propMats[n++], u - 70, 5.6, 1.45 + 3.6 - 0.35, 0, 1);
      return n;
    });
    put('buisson', (u, n) => {
      for (let i = 0; i < 8; i++) {
        const du = 20 - i * 30 + hash2(u, i) * 10;
        if (du > -95 && du < -60) continue; // bâtiment de gare
        if (n < 24) propMatrix(propMats[n++], u + du, 8.4 + hash2(i, u) * 2.5, 0, hash2(u + i, 3) * 6, 0.8 + hash2(i, 7) * 0.6);
      }
      return n;
    });
  }

  // ---------- Météo : 0 = beau temps, 1 = pluie (ciel gris, brouillard proche, lumière douce) ----------
  const fogSun = new THREE.Color('#cbd3db');
  const fogRain = new THREE.Color('#8e979f');
  let weather = -1;
  function setWeather(k) {
    if (Math.abs(k - weather) < 0.002) return;
    weather = k;
    scene.fog.color.lerpColors(fogSun, fogRain, k);
    scene.fog.near = 250 - 200 * k;
    scene.fog.far = WORLD.fogFar - (WORLD.fogFar - 700) * k;
    scene.background = k > 0.5 ? scene.fog.color : skyTex;
    sun.intensity = 2.8 * (1 - 0.8 * k);
    hemi.intensity = 1.5 * (1 - 0.25 * k);
    scene.environmentIntensity = 0.8 * (1 - 0.4 * k);
  }

  // ---------- Fenêtre glissante ----------
  let lastShift = -1e9;
  let lastTerrain = { x: 1e9, z: 1e9 };

  let lastRoute = null;
  function update(camU, route, clockSeconds, dt = 1 / 60, trainV = 0) {
    decor.update(Math.min(dt, 0.1), camU, route, trainV);
    if (route !== lastRoute) {
      lastRoute = route;
      regions.setRoute(route);
      stationsForDecor = (route.allStations || route.stations).map((s) => s.u);
      lastTerrain = { x: 1e9, z: 1e9 };
    }
    if (Math.abs(camU - lastShift) >= WORLD.shift) {
      lastShift = Math.floor(camU / WORLD.shift) * WORLD.shift;
      const u0 = lastShift - WORLD.behind;
      formation.update(u0);
      ballast.update(u0);
      railL.update(u0);
      railR.update(u0);
      railL2.update(u0);
      railR2.update(u0);
      railTop.update(u0);
      updateSleepers(u0);
      updateCatenary(u0);
    }
    regions.update(Math.min(dt, 0.1), camU, lastShift - WORLD.behind, WORLD.behind + WORLD.ahead, false, groundHeight);
    track.frame(camU, F);
    const tx = Math.round((F.x + F.fx * WORLD.terrainSize * 0.3) / WORLD.terrainSnap) * WORLD.terrainSnap;
    const tz = Math.round((F.z + F.fz * WORLD.terrainSize * 0.3) / WORLD.terrainSnap) * WORLD.terrainSnap;
    if (tx !== lastTerrain.x || tz !== lastTerrain.z) {
      lastTerrain = { x: tx, z: tz };
      updateTerrain(tx, tz);
      updateDecor(F.x + F.fx * 350, F.z + F.fz * 350, camU);
      buildings.update(camU, stationsForDecor);
      sidings.update(camU);
    }

    // Signaux visibles
    assignPool(signalPool, route.signals, camU, (view, sig) => {
      place(view.group, sig.u, TRACK2 / 2, 0, Math.PI);
    });
    for (const v of signalPool) if (v.ref) setAspect(v, v.ref.aspect);
    // Panneaux de vitesse
    assignPool(speedPool, route.limits, camU, (view, lim) => {
      place(view.group, lim.u, TRACK2 / 2, 0, Math.PI);
      view.mat.map = speedSignTexture(lim.kmh);
      view.mat.needsUpdate = true;
    });
    // Gares
    assignPool(stationPool, route.allStations || route.stations, camU, buildStation, 300);
    rebuildProps();
    // Horloges : aiguilles à l'heure du jeu
    const h = (clockSeconds / 3600) % 12;
    const m = (clockSeconds / 60) % 60;
    for (const v of stationPool) {
      if (!v.ref) continue;
      v.hHand.rotation.z = -(h / 12) * Math.PI * 2;
      v.mHand.rotation.z = -(m / 60) * Math.PI * 2;
    }
    const target = tmpP.set(F.x + F.fx * 25, 0, F.z + F.fz * 25);
    three.followShadow(target);
  }

  // Affecte les objets d'un pool aux éléments de la liste proches de la cabine
  function assignPool(pool, list, camU, setup, behindMargin = 60) {
    for (const v of pool) {
      if (v.ref && (v.ref.u < camU - behindMargin || v.ref.u > camU + WORLD.ahead + 260 || !list.includes(v.ref))) {
        v.ref = null;
        v.group.visible = false;
      }
    }
    for (const item of list) {
      if (item.u < camU - behindMargin || item.u > camU + WORLD.ahead + 250) continue;
      if (pool.some((v) => v.ref === item)) continue;
      const free = pool.find((v) => !v.ref);
      if (!free) break;
      free.ref = item;
      free.group.visible = true;
      setup(free, item);
    }
  }

  // Position d'un point de la voie (pour poser des passagers, etc.)
  function pointAt(u, lat, y, out) {
    track.frame(u, F);
    return out.set(F.x + F.rx * lat, y, F.z + F.rz * lat);
  }

  return { update, pointAt, groundHeight, setProps, setWeather, decor, regions, PLAT_BACK, PLAT_FRONT };
}
