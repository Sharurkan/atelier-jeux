// Turbo Dino : course de karts sur une île à dinosaures.
// Gaz automatique, on tourne et on déclenche le turbo (rempli par les bonbons).
import {
  startGame, createUI, createTouchControls, input, isTouch, juice, sfx, tone, rng, fxRng, createRng, params, pickLook,
  palettes, applyPalette, store, damp, clamp,
} from '@kit/index.js';
import { THREE, createThree, createParticles3D } from '@kit/three.js';
import '@kit/ui.css';
import './style.css';
import meta from './game.json';
import { buildTrack } from './track.js';
import { candyGeometry, blobTexture, paint, mergeGeometries } from './models.js';
import { buildWorld } from './world.js';
import { createDinos, loadDinoModels } from './dinos.js';
import { createMegalodon } from './megalodon.js';
const MEGA_FACE = Math.PI;
import { createAquarium } from './aquarium.js';
import { createTentacles } from './tentacles.js';
import { createNests } from './nests.js';
import { createBones } from './bones.js';
import { placeTrunk } from './trunk.js';
import { createBelly, INSIDE } from './belly.js';
import { createDesert } from './desert.js';
import { decorateTrunk } from './trunkdeco.js';
import { createSeaDeco } from './seadeco.js';
import { createSeaLife, prepareSeaModel, SEALIFE } from './sealife.js';
import { createCretace } from './cretace.js';
import { createFinishDeco } from './finishdeco.js';
import { water } from './water.js';
import { createBrachio } from './brachio.js';
import { plantVegetation } from './vegetation.js';
import { initLava, resetLava, startLava, updateLava, LAVA } from './lava.js';
import { createMeteorite } from './meteorite.js';
import treeAtlas from './assets/arbres.json'; // (importé : inclus dans le build)
import { PILOTES, KARTS, loadKartAssets, buildKart, setKartTime } from './karts.js';
import { createPicker } from './picker.js';
import { createSky } from './sky.js';
import { createVisit } from './visit.js';
import { createTubeBreach } from './breach.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ---------- Réglages ----------
const TUNING = {
  laps: 3,
  countdown: 3,
  vmax: 30, // m/s sur la route (lignes droites sans scène)
  vBoost: 40,
  scenicSlow: 0.25, // devant les scènes (brachio, nids, T-rex) : vitesse × (1 - scenicSlow)
  tubeSlow: 0.12, // dans le tuyau sous la mer
  scenicRamp: 30, // m pour ralentir / réaccélérer en douceur
  accel: 15,
  turn: 1.85, // rad/s à pleine direction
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
  carryHeight: 22, // hauteur de vol au-dessus du lac (porté par le ptéranodon, au-dessus du saut du mégalodon)
  trexJumpH: 7.2, // m : hauteur du bond à travers la gueule du T-rex (au-dessus de la route)
  trexJumpUp: 17, // m entre le bout du tremplin et la gueule (doit suivre le 3e tremplin de TRACK_DEF)
  trexJumpDown: 12, // m entre la gueule et l'atterrissage
  trexJumpSpeed: 22, // m/s pendant le bond
  slowmo: 0.5, // vitesse du temps pendant le bond (ralenti)
  breakLap: 3, // tour où le mosasaure a cassé le tuyau
  rocksPerLap: 3,
  rockWarn: 1.2, // s entre l'ombre et l'impact
  aiBase: [0.86, 0.9, 0.93, 0.96], // vitesse des 4 adversaires (× vmax)
  aiLap3: 0.04, // bonus au dernier tour
  rubber: 0.6, // élastique : écart en tours × rubber
  rubberMax: 0.14,
  camDist: 6.4, // caméra plus près : la route défile plus vite à l'écran
  camHeight: 3.3,
  fov: 62,
  fovBoost: 14,
  fovSpeed: 6, // champ de vision qui s'ouvre avec la vitesse
  speedLines: 0.7, // lignes de vitesse au bord de l'écran (0 = aucune) dès vmax × speedLines
};

// ---------- Variantes visuelles (?look=xxx) ----------
const LOOKS = {
  jurassique: {
    palette: { bg: '#2a1e17', fg: '#fff6e5', primary: '#ff5d3a', secondary: '#ffd23f', accent: '#5ad1e8', danger: '#7a3b22', muted: '#6f8f3a' },
    sky: '#ffcf8a', skyMid: '#ffe2b0', skyTop: '#3f8fc8', sunColor: '#fff1c9', sunDir: [0.89, 0.2, 0.45], cloud: '#fff6e5', cloudShade: '#e9a97c',
    ground: '#7f9f3c', road: '#c9b28f', roadMark: '#efe2c8', kerbA: '#ff5d3a', kerbB: '#fff6e5',
    wallA: '#8a5a33', wallB: '#c99559', ramp: '#8a5a33', pad: '#5ad1e8', line: '#fff6e5', lineDark: '#2a1e17',
    trunk: '#7a4e2c', leaves: '#3f7a2e', leaves2: '#5c9a35', rock: '#7d6a5a', volcano: '#5a4436', lava: '#ff7a1f',
    dino: '#5f9b6b', dinoBelly: '#b9d98b', mountains: '#9a8a74', candyA: '#ff4f8b', candyB: '#ffd23f',
    karts: ['#ff5d3a', '#3a8dde', '#ffd23f', '#9b5de5', '#2ec4b6'],
    light: [1.7, 2.2],
    ground2: '#5f8a33', dirt: '#a8865c', sand: '#e6cf98', water: '#3fa7c9', shallowWater: '#5fd8cf', smoke: '#8a7d72', volcanoTop: '#3a2a22',
    skirt: '#7f9f3c', basin: '#5d5a52', coping: '#b8a27a', trench: '#8a7a5e', rib: '#cfd9de', glassRoad: '#5fb4d6', glassLine: '#eaf8ff', glassSeam: '#9fc7d6', seabed: '#5e7a6e', lightRay: '#bfefff', seaRock: '#d6cdb6', glass: '#cdeffa', deepWater: '#1f6f96',
    desertSand: '#e2c38f', desertAsh: '#9c8a74', boneDark: '#a8957a',
    // ventre du T-rex couché (et le dehors du tunnel, couleur de sa peau : dos, ventre)
    trexHide: ['#46676c', '#c8bc98'], trexMouth: '#5a1a22',
    // désert : grès des rochers, bois mort, plantes sèches, poussière de sable
    sandstone: '#e0b483', sandstone2: '#c99a6c', deadWood: '#6b5a48', deadWood2: '#9a8670', dryPlant: '#a8642e', sandDust: '#e8d2a6', fossil: '#f2e4c6', signWood: '#b98a55', signEdge: '#5a3a1e', signInk: '#3a2410',
    flesh: '#9c2238', fleshLight: '#c23a58', fleshDark: '#6a1428', fleshPink: '#e0708a', fleshGlow: '#2a0610', bellyFog: '#3d0c18',
    bellyGlow: ['#b2f2bb', '#ffec99', '#ffc9c9', '#d0bfff'],
    nest: '#7a5530', nestIn: '#c9a96b', egg: '#f2ead6', gold: '#ffc531', babies: ['#ff9f43', '#5ad1e8', '#c88bff', '#ffd23f'], mouth: '#5a1a22',
    jelly: '#ffb3d9', octopus: '#c2553a', ray: '#3b4a5a', tentacle: '#7a3d5c', tentacleIn: '#e8b4a8',
    accentFish: '#5ad1e8', seaweed: '#3f8f4a', seaweed2: '#6fbf5a', coral: '#ff7a5c', coral2: '#ffb347', coral3: '#b06ad6', coral4: '#f0c05a',
    finColor: '#4f5f6e', lavaSky: '#8a3a1e', lavaSkyMid: '#6a2a16', lavaSkyTop: '#2a1410', lavaCloud: '#5a3428', lavaCloudShade: '#2e1a14', ash: '#3a3330', dike: '#c9ad7c', dikeTop: '#e2c99a',
    bank: '#6f8a3a', bridge: '#b59a72', bridgeDark: '#6b5640', bone: '#f2e6c9', bannerBg: '#2a1e17', bannerFg: '#ffd23f',
  },
};
const LOOK = pickLook(LOOKS);
const PAL = applyPalette(LOOK.palette);

// ---------- Circuit ----------
// Tracé en 8 : la ligne droite de départ passe sous un pont (points 9 à 11, à 7 m de haut).
const TRACK_DEF = {
  points: [
    [0, -100], [0, -30], [0, 40], [12, 100], [55, 140], [115, 148], [160, 115], [168, 60], [140, 22],
    [90, 6], [30, 0], [-30, 0], [-90, -8], [-135, -40], [-150, -95], [-125, -150], [-70, -178], [-20, -170], [5, -140],
  ],
  samples: 1000,
  // styles (à choisir) : ?road=clair|bitume|pave|terre  ?bridge=actuel|pierre|bois
  roadStyle: params.get('road', 'pave'),
  bridgeStyle: params.get('bridge', 'tronc'),
  trunkZone: [7, 12], // (pont en tronc : portion haute entre ces repères)
  width: 15,
  wall: 1.6,
  elevation: [[7, 0], [9, 10, -12], [11, 10, -14], [11, 0, 25]], // (pont : la route du dessous passe sous le tronc ; redescendu à plat avant le tuyau de la mer)
  // looping + vrille sur des rails
  // aquarium : la grande courbe autour du volcan passe en tranchée, dans un tunnel de verre au fond d'un bassin
  // mer à l'ouest : le rivage passe par a et b ; le tuyau sort de la plage, fait le virage sous la mer et remonte
  aquarium: { sea: { a: [-82, 60], b: [-26, -250], inSea: [-150, -95], midPt: 14 }, beach: 6, slope: 55, depth: 10, outer: 42, inner: 18, side: 1, surface: -0.4 },
  // le lac coupe la ligne droite du haut : tremplin au bord, un ptéranodon porte le kart de l'autre côté
  gap: { x: 85, z: 150, r: 33 },
  // T-rex couché dans le désert : on entre par sa gueule (voie étroite entre les crocs), on ressort sous sa queue
  belly: { pt: 5, off: 48, len: 70, funnel: 22, mouth: 4.4, wideFrom: 13, wideTo: 30 },
  ramps: [{ gap: true, len: 14, h: 2.2 }, { pt: 17, off: 34, len: 14, h: 2.8 }, { pt: 9, off: 40 - 17 - 8, len: 8, h: 1.4, w: 2.2 }], // (le 3e : sur le tronc, le bond dans la gueule du T-rex, 17 m avant lui) // (le dernier : on saute au-dessus d'une meute de raptors)
  pads: [{ pt: 0, off: 12, side: 1 }, { pt: 0, off: 12, side: -1 }, { pt: 8, off: 0, side: 1 }, { pt: 11, off: 30, side: -1 }],
  candies: [[1, 0], [6, 8], [6, -10], [8, 0], [5, 30], [7, 0], [14, 0], [16, 0], [2, 20]],
  // zones où les rochers peuvent tomber (entre deux repères, loin des tremplins)
  rockZones: [[8, 9], [12, 13], [2, 3], [17, 18]],
  raptors: [17, 2], // ligne droite où la meute court à côté du kart
};

// ---------- Mise en place ----------
const three = createThree({ background: LOOK.sky, fog: [160, 520], shadows: false, far: 800, fov: TUNING.fov });
const { scene, camera } = three;
three.hemi.intensity = LOOK.light[0];
three.sun.intensity = LOOK.light[1];
three.sun.position.set(60, 100, 30);
const ui = createUI();
const bellyFogColor = new THREE.Color(LOOK.bellyFog);
const skyColor = new THREE.Color(LOOK.sky), deepColor = new THREE.Color(LOOK.deepWater), lavaSkyColor = new THREE.Color(LOOK.lavaSky);
const sky = createSky({ scene, look: LOOK, horizon: scene.fog.color });
const particles = createParticles3D(scene, { max: 1500, size: 0.35 });
// une flèche de chaque côté (un pouce chacun), le turbo au-dessus de la flèche droite
createTouchControls({ left: ['left'], right: ['action', 'right'], labels: { action: 'TURBO' } });

const track = buildTrack(TRACK_DEF, LOOK);
scene.add(track.group);
const N = track.N;
const visit = createVisit({ camera, track, canvas: three.renderer.domElement });
const visitBtn = document.createElement('button');
visitBtn.className = 'btn td-visit-open';
visitBtn.textContent = 'Visite libre';
visitBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
visitBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  if (!visit.on) toggleVisit();
});
document.body.appendChild(visitBtn);
let visitBtnShown = true;
function syncVisitButton() {
  const show = !visit.on && ((game.mode === 'title' && !picker.open) || game.mode === 'results');
  if (show !== visitBtnShown) {
    visitBtnShown = show;
    visitBtn.style.display = show ? '' : 'none';
  }
}

// Objets temporaires réutilisés (aucune allocation dans la boucle)
const tmpV = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpS = new THREE.Vector3();
const tmpE = new THREE.Euler();
const fxPos = new THREE.Vector3();
const camUp = new THREE.Vector3(), camFwd = new THREE.Vector3(), camUpWorld = new THREE.Vector3(0, 1, 0);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// ---------- Décor (graine fixe : l'île est toujours la même) ----------
const decoRng = createRng(7);
const lambert = (o = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
const url = (f) => new URL(`./assets/${f}`, import.meta.url).href;
const loader = new GLTFLoader();
const texLd = new THREE.TextureLoader();
const [trunkGltf, dinoModels, veg, realGltf, treeInfo, treeTex, volcanoGltf, rockTex, ashTex, lavaTex, headGltf, skelTrex, skelTrice, seaGltfs, kartAssets, babyGltf] = await Promise.all([
  loader.loadAsync(url('tronc.glb')), loadDinoModels(loader, url), loader.loadAsync(url('jurassique.glb')), loader.loadAsync(url('realiste.glb')),
  Promise.resolve(treeAtlas), new THREE.TextureLoader().loadAsync(url('arbres.webp')), loader.loadAsync(url('volcan.glb')),
  texLd.loadAsync(url('roche-volcan.jpg')), texLd.loadAsync(url('cendre-volcan.jpg')), texLd.loadAsync(url('lave.jpg')),
  loader.loadAsync(url('trex-couche.glb')), loader.loadAsync(url('squelette-trex.glb')), loader.loadAsync(url('squelette-trice.glb')),
  Promise.all(['pieuvre', 'poissons', 'meduse', 'tortue', 'raie', 'epave', 'algue', 'corail'].map((k) => loader.loadAsync(url('mer-' + k + '.glb')))),
  loadKartAssets(loader, url),
  loader.loadAsync(url('bebes-dinos.glb')),
]);
// volcan réaliste géant à l'ouest, hors du circuit (r : rayon de son pied) ; lac dans la boucle nord-est
const VOLCANO = { x: 420, z: -10, r: 165 }; // (à l est, dans les terres : la mer reste libre à l ouest)
const LAKE = { x: 85, z: 150, r: 30 }; // sur la piste : voir TRACK_DEF.gap
// ligne de vue du joueur vers un point du lac (les talus et le pont la coupent)
LAKE.seen = (ax, az, ay, bx, bz) => {
  for (let k = 1; k < 8; k++) {
    const t = k / 8, n = track.nearest(ax + (bx - ax) * t, az + (bz - az) * t);
    const hb = track.hill[n.i];
    if (hb < 1 || n.d > track.wallAt + 0.8 + hb * 1.6) continue;
    const top = hb + 0.7 - Math.max(0, n.d - track.wallAt - 0.8) / 1.6; // hauteur du talus ici
    if (top > ay + 3 + 5 * t) return false; // de l'œil (~3 m) au milieu du saut (~8 m)
  }
  return true;
};
// désert du virage est : du virage jusqu'au volcan, sable et cendres, pas de végétation
{
  const d0 = track.at(4, 30), d1 = track.at(8, 30);
  track.desertRange = [d0, d1];
  track.desertAt = (x, z) => {
    if (x > 205) return true; // (vers le volcan)
    if (x < 105) return false;
    const n = track.nearest(x, z);
    return (n.i - d0 + N) % N < (d1 - d0 + N) % N || x > 175;
  };
}
// emprise du T-rex couché (tête, corps, queue) : terrain plat, ni plantes, ni os, ni dinos
{
  const B = track.belly, a = (B.i0 - 6 + N) % N, span = B.n + Math.round(40 / track.step);
  track.bellyAt = (x, z, margin = 0) => {
    const n = track.nearest(x, z);
    return (n.i - a + N) % N < span && n.d < 70 + margin; // (corps, pattes étalées et queue)
  };
}
// clairière des nids : pas de plantes le long de la route entre ces deux repères
{
  const n0 = track.at(1, 20), n1 = track.at(2, 80);
  track.noPlant = (x, z) => {
    const n = track.nearest(x, z);
    return ((n.i - n0 + N) % N < (n1 - n0 + N) % N && n.d < track.wallAt + 14) || track.bellyAt(x, z, 4);
  };
}
// pont en tronc d'arbre : sur toute la portion haute du pont
const trunkMesh = track.trunkFrom >= 0 ? placeTrunk({ scene, track, gltf: trunkGltf, from: track.trunkFrom, to: track.trunkTo }) : null;
const world = buildWorld({ scene, track, look: LOOK, rng: decoRng, spots: { volcano: VOLCANO, lake: LAKE }, veg: veg.scene, volcanoGltf, volcanoTex: { rock: rockTex, ash: ashTex, lava: lavaTex } });
// les effets (météorite, fumée, lave) partent du vrai cratère
VOLCANO.x = world.crater.x;
VOLCANO.z = world.crater.z;
const blobMat = new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false });
const freeSpot = (minC, maxC) => {
  for (let guard = 0; guard < 4000; guard++) {
    const x = world.center.x + decoRng.range(-260, 260), z = world.center.z + decoRng.range(-260, 260);
    const c = track.clearance(x, z) - track.wallAt;
    if (c < minC || c > maxC) continue;
    if (Math.hypot(x - VOLCANO.x, z - VOLCANO.z) < VOLCANO.r + 12 || Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 12) continue;
    if (Math.abs(world.heightAt(x, z)) > 0.5) continue;
    if (track.bellyAt(x, z, 12)) continue;
    return [x, z];
  }
  return [world.center.x, world.center.z];
};
// T-rex debout au pied du pont en tronc : sa tête arrive à hauteur de la route, il croque les karts au passage
const TREX = { i: track.at(9, 40), lat: -(track.wallAt + 16), size: 24 }; // (loin du tronc : pieds et queue ne le touchent jamais)
TREX.x = track.cx[TREX.i] + track.nx[TREX.i] * TREX.lat;
TREX.z = track.cz[TREX.i] + track.nz[TREX.i] * TREX.lat;
const trunkDeco = track.trunkFrom >= 0 ? decorateTrunk({ scene, track, trunkMesh, look: LOOK, rng: decoRng, heightAt: world.heightAt, realGltf, from: track.trunkFrom, to: track.trunkTo }) : { perch: [] };
const jumpIdx = (track.at(17, 34) + Math.round(14 / track.step)) % N;
const finishDeco = createFinishDeco({ scene, track, look: LOOK, rng: decoRng, heightAt: world.heightAt, jumpI: jumpIdx });
// la mer vue depuis la plage de sortie : un point au large (pêcheur, mosasaure qui saute)
const dinos = createDinos({
  scene, track, rng: decoRng, place: freeSpot, blobMat,
  models: dinoModels,
  spots: { jumpI: (track.at(17, 34) + Math.round(14 / track.step)) % N, trexI: TREX.i, trexLat: TREX.lat, trexSize: TREX.size, trexY: world.heightAt(TREX.x, TREX.z), trexMouthY: TUNING.trexJumpH - 1.6, perch: trunkDeco.perch, crowd: finishDeco.crowd, lake: LAKE, lakeAng: Math.PI / 2, volcano: VOLCANO, volcanoTop: world.top },
});
// végétation réaliste : forêt d'imposteurs, cycas, fougères, rochers (hors des zones réservées)
{
  const herds = dinos.all.filter((d) => d.behaviour.type === 'circle').map((d) => d.behaviour);
  const brI = track.at(0, 55);
  const free = (x, z, r) => {
    if (Math.hypot(x - VOLCANO.x, z - VOLCANO.z) < VOLCANO.r + 6 + r) return false;
    if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 4 + r) return false;
    if (track.basinAt(x, z, 20).in) return false; // ni plage ni mer
    if (track.noPlant?.(x, z)) return false;
    if (track.desertAt(x, z)) return false;
    if (Math.hypot(x - track.cx[brI], z - track.cz[brI]) < 40) return false; // queue et cou du brachio
    if (Math.hypot(x - TREX.x, z - TREX.z) < 16 + r) return false; // place du T-rex
    if (finishDeco.crowd.some((c) => Math.hypot(x - c.x, z - c.z) < 5 + r)) return false; // (le public de l'arrivée reste visible)
    if (track.rails) {
      // la vue de côté du looping doit rester dégagée
      const b = track.rails.iB;
      if (Math.hypot(x - (track.cx[b] + track.nx[b] * 20), z - (track.cz[b] + track.nz[b] * 20)) < 26) return false;
    }
    for (const h of herds) if (Math.hypot(x - h.cx, z - h.cz) < h.radius + 9) return false;
    return true;
  };
  plantVegetation({ scene, track, rng: decoRng, heightAt: world.heightAt, free, info: treeInfo, texture: treeTex, realGltf, center: world.center });
}
const brachio = createBrachio({ scene, track, model: dinoModels.sauro, iAv: track.at(0, 55) });
initLava({ url, track, center: world.center });
resetLava(VOLCANO.x, VOLCANO.z);
// où le volcan est bien en face de la route (à 120..300 m) : c'est là qu'on lance la chute
let meteorI = 0;
{
  let best = 9;
  for (let i = 0; i < N; i += 2) {
    const dx = VOLCANO.x - track.cx[i], dz = VOLCANO.z - track.cz[i], d = Math.hypot(dx, dz);
    if (d < 150 || d > 520 || track.aqua[i] || track.hill[i] < -1) continue;
    const a = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - track.ang[i]), Math.cos(Math.atan2(dx, dz) - track.ang[i])));
    if (a < best) {
      best = a;
      meteorI = i;
    }
  }
  // la chute dure 3 s : on la lance un peu avant, pour que l'impact tombe en face
  meteorI = (meteorI - Math.round((3 * 26) / track.step) + N) % N;
}
const meteor = createMeteorite({ scene, volcano: VOLCANO, top: world.top, realGltf, from: { x: track.cx[meteorI], z: track.cz[meteorI] } });
const mega = createMegalodon({ scene, lake: LAKE, model: dinoModels.mega, rng: decoRng });
// nids de dinos sur la ligne droite après le départ (où était le diplodocus)
const nests = createNests({ scene, track, look: LOOK, rng: decoRng, from: track.at(1, 30), to: track.at(2, 70), triceModel: dinoModels.trice, babyGltf, open: params.test && params.get('nids') === 'ouverts' });
createBones({ scene, track, look: LOOK, rng: decoRng, from: track.desertRange[0], to: track.desertRange[1], heightAt: world.heightAt, isDesert: (x, z) => track.desertAt(x, z) && Math.hypot(x - LAKE.x, z - LAKE.z) > LAKE.r + 14, avoid: (x, z) => track.bellyAt(x, z, 4), trexGltf: skelTrex, triceGltf: skelTrice });
const belly = createBelly({ scene, track, look: LOOK, gltf: headGltf, center: world.center });
const desert = createDesert({
  scene, track, look: LOOK, rng: decoRng, heightAt: world.heightAt, realGltf, funnelSpots: belly.funnelSpots,
  isDesert: (x, z) => track.desertAt(x, z) && world.heightAt(x, z) < 3 && Math.hypot(x - VOLCANO.x, z - VOLCANO.z) > VOLCANO.r + 15,
  avoid: (x, z, m = 8) => track.bellyAt(x, z, m), from: track.desertRange[0], to: track.desertRange[1],
  farFromWater: (x, z) => Math.hypot(x - LAKE.x, z - LAKE.z) > LAKE.r + 30,
});
const tentacles = createTentacles({ scene, look: LOOK, lake: LAKE });
const aquarium = createAquarium({ scene, track, look: LOOK, rng: decoRng, mosaModel: dinoModels.mosa, algaeGltf: seaGltfs[6], coralGltf: seaGltfs[7] });
const seaModels = {};
['pieuvre', 'poissons', 'meduse', 'tortue', 'raie', 'epave'].forEach((k, n) => (seaModels[k] = prepareSeaModel(seaGltfs[n], SEALIFE[k]?.anim)));
const seaLife = createSeaLife({ scene, track, rng: decoRng, heightAt: world.heightAt, models: seaModels, avoid: aquarium.spiralZone });
const seaDeco = createSeaDeco({ scene, track, look: LOOK, rng: decoRng, heightAt: world.heightAt, realGltf });
// faune et flore du Crétacé dans la mer (ammonites, plésiosaures, crinoïdes...)
const cretace = createCretace({ scene, track, rng: decoRng, heightAt: world.heightAt, avoid: aquarium.spiralZone });
// 3e tour : le mosasaure a cassé le tuyau (sa tête passe à travers la vitre, l'eau gicle) ; ?casse : dès le 1er tour
const tubeBreach = aquarium.breach ? createTubeBreach({ scene, track, look: LOOK, breach: aquarium.breach }) : null;
if (params.debug) window.__td = { THREE, scene, dinos, camera, mega, track, aquarium, world, seaLife, renderer: three.renderer };
// plots orange et blancs de l'entonnoir avant le looping
if (track.rails) {
  const cones = [];
  for (let k = 2; k <= track.railFunnel; k += 2) {
    const i = (track.rails.iR - k + N) % N, l = track.limitAt(i) + 0.5;
    for (const s of [1, -1]) cones.push([track.cx[i] + track.nx[i] * s * l, track.cz[i] + track.nz[i] * s * l, track.hill[i]]);
  }
  const cg = mergeGeometries([paint(new THREE.ConeGeometry(0.45, 1.1, 10).translate(0, 0.55, 0), LOOK.kerbA), paint(new THREE.CylinderGeometry(0.33, 0.37, 0.18, 10).translate(0, 0.6, 0), '#ffffff')]);
  const cm = new THREE.InstancedMesh(cg, lambert(), cones.length);
  cones.forEach(([x, z, y], n) => cm.setMatrixAt(n, tmpM.compose(tmpV.set(x, y, z), tmpQ.identity(), tmpS.set(1, 1, 1))));
  cm.computeBoundingSphere();
  scene.add(cm);
}
const raptorSeg = [track.at(TRACK_DEF.raptors[0]), track.at(TRACK_DEF.raptors[1])];
// tremplin du T-rex : rampe en planches rayées jaune et rouge, avec des chevrons qui clignotent dessus
// (on comprend tout de suite qu'on va sauter, et vers où : la gueule)
{
  const parts = [], arrows = [];
  const iEnd = (TREX.i - Math.round(TUNING.trexJumpUp / track.step) + N) % N, n = Math.round(8 / track.step);
  const W = 2.2; // (tremplin étroit, au milieu : à côté, on passe sous la tête du T-rex)
  const P = (i, lat, y) => new THREE.Vector3(track.cx[i] + track.nx[i] * lat, y, track.cz[i] + track.nz[i] * lat);
  const quad = (a, b, c, d, col) => {
    const g = new THREE.BufferGeometry().setFromPoints([a, b, c, b, d, c]);
    g.computeVertexNormals();
    parts.push(paint(g, col));
  };
  for (let k = 0; k < n; k++) {
    const i = (iEnd - n + k + N) % N, j = (i + 1) % N, yi = track.height[i] + 0.08, yj = track.height[j] + 0.08;
    // planches en travers, rayées
    quad(P(i, -W, yi), P(i, W, yi), P(j, -W, yj), P(j, W, yj), k % 2 ? PAL.secondary : PAL.primary);
    for (const s of [1, -1]) quad(P(i, s * W, yi), P(i, s * W, track.hill[i] - 0.2), P(j, s * W, yj), P(j, s * W, track.hill[j] - 0.2), LOOK.wallA);
  }
  { const i = iEnd; quad(P(i, -W, track.height[i] + 0.08), P(i, W, track.height[i] + 0.08), P(i, -W, track.hill[i] - 0.2), P(i, W, track.hill[i] - 0.2), LOOK.wallA); }
  scene.add(new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  // chevrons blancs qui clignotent : sur la rampe et juste avant
  for (let c = 0; c < 4; c++) {
    const i = (iEnd - 1 - c * 3 + N) % N, a = track.ang[i], y = track.height[i] + 0.14;
    for (const s of [1, -1]) {
      const g = new THREE.PlaneGeometry(2.2, 0.6).rotateX(-Math.PI / 2).rotateY(s * 0.55).translate(s * 0.85, 0, -0.4);
      g.rotateY(a).translate(track.cx[i], y, track.cz[i]);
      arrows.push(paint(g, '#ffffff'));
    }
  }
  scene.add(new THREE.Mesh(mergeGeometries(arrows), track.padMat));
}

// Zones « panorama » : le kart (et les adversaires) ralentit tout seul devant les scènes,
// et file sur les parties sans rien (0 = pleine vitesse ; TUNING.scenicSlow = ralenti max).
const scenic = new Float32Array(N);
{
  const m = (x) => Math.round(x / track.step);
  const raw = new Float32Array(N);
  const zone = (a, b, k) => {
    for (let i = (a + N) % N, n = 0; n < N; i = (i + 1) % N, n++) {
      raw[i] = Math.max(raw[i], k);
      if (i === (b + N) % N) break;
    }
  };
  const brachioI = track.at(0, 55);
  zone(brachioI - m(60), brachioI + m(15), TUNING.scenicSlow); // brachio qui fait coucou
  zone(track.at(1, 20), track.at(2, 70), TUNING.scenicSlow); // nids de bébés dinos
  zone(TREX.i - m(55), TREX.i + m(15), TUNING.scenicSlow); // T-rex qui croque
  if (track.aqStart >= 0) zone(track.aqStart, track.aqEnd, TUNING.tubeSlow); // tuyau sous la mer
  // entrée et sortie en douceur : moyenne glissante
  const r = Math.max(1, m(TUNING.scenicRamp / 2));
  for (let i = 0; i < N; i++) {
    let s = 0;
    for (let j = -r; j <= r; j++) s += raw[(i + j + N) % N];
    scenic[i] = s / (2 * r + 1);
  }
}

// ---------- Ombres pastille (karts + rochers) ----------
const MAX_ROCKS = TUNING.rocksPerLap * 2;
const blobs = new THREE.InstancedMesh(
  new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  blobMat,
  5 + MAX_ROCKS,
);
blobs.frustumCulled = false;
scene.add(blobs);

// ---------- Karts ----------
// pilotes et karts de Super Kart Famille : le joueur choisit (mémorisé), les autres prennent le reste
const choice = {
  pilot: params.get('pilote') ?? store.get('pilote', PILOTES[0].id),
  kart: params.get('kart') ?? store.get('kart', KARTS[0].id),
};
if (!PILOTES.some((p) => p.id === choice.pilot)) choice.pilot = PILOTES[0].id;
if (!KARTS.some((k) => k.id === choice.kart)) choice.kart = KARTS[0].id;
const karts = [0, 1, 2, 3, 4].map((n) => {
  const mesh = new THREE.Group(); // (contient le kart habillé : voir dressKarts)
  scene.add(mesh);
  return {
    n, name: '', player: n === 0, mesh, rig: null, pilot: '', kartType: '', roll: 0,
    x: 0, z: 0, y: 0, vy: 0, ang: 0, speed: 0, steer: 0, idx: 0, lat: 0, f: 0, lap: 0,
    air: false, wasRamp: false, spin: 0, boostT: 0, gauge: 0, driftT: 0, driftLvl: 0,
    wallCd: 0, padCd: 0, turboCd: 0, factor: 1, pushX: 0, pushZ: 0, finished: false, time: 0,
    ai: { lane: 0, laneTarget: 0, next: 0, base: 1 },
    squash: 1, tilt: 0, landed: 0,
    rails: false, railPhase: 0, railG: 0, railLat0: 0, railPitch: 0, railRoll: 0, roadX: 0, roadZ: 0,
    carry: false, carryT: 0, carryS: 0, carryS0: 0, carryS1: 0, carryLat0: 0, carryY0: 0, carrySpeed: 0,
  };
});
const player = karts[0];

// ---------- Bonbons (rangées en travers de la piste) ----------
const candies = [];
for (const [pt, off] of TRACK_DEF.candies) {
  const i = track.at(pt, off);
  for (let c = -2; c <= 2; c++) {
    const lat = c * 2.6;
    candies.push({ x: track.cx[i] + track.nx[i] * lat, z: track.cz[i] + track.nz[i] * lat, y: 1 + track.height[i], active: true, t: 0, phase: c });
  }
}
const candyMesh = new THREE.InstancedMesh(candyGeometry(LOOK.candyA, LOOK.candyB), lambert(), candies.length);
candyMesh.frustumCulled = false;
scene.add(candyMesh);

// ---------- Rochers du volcan ----------
const rocks = Array.from({ length: MAX_ROCKS }, () => ({ x: 0, z: 0, y: 0, g: 0, idx: 0, lat: 0, state: 0, t: 0 })); // state 0 libre, 1 chute, 2 au sol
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
  underwater: 0, // 0..1 : la caméra est dans le tunnel de l'aquarium
  camLift: 0,
  camSide: 0, // 0..1 : caméra de côté pendant le looping // 0..1 : caméra reculée et en hauteur pendant la traversée du lac
  rocksLap: 0,
  events: { turbo: 0, mini: 0, candy: 0, jump: 0, wall: 0, rock: 0, pass: 0, ready: 0, drift: 0, quake: 0, grab: 0, clac: 0, loop: 0, lava: 0, raptorJump: 0 },
  lavaSky: 0,
  ashT: 0,
  engineT: 0,
  stats: { turbo: 0, mini: 0, jump: 0, wall: 0, rock: 0, pass: 0, maxY: 0, roar: 0, raptors: 0, splash: 0, mega: 0, clac: 0, carried: 0, aquarium: 0, loops: 0, impact: 0, raptorJumps: 0, gold: 0 },
  wasUnderwater: false,
  wakeT: 0,
  jumpLog: [],
  erupt: 0,
  passCd: 0,
  slow: 1, // vitesse du temps (ralenti du bond dans la gueule du T-rex)
  slowTarget: 1,
};

function placeOnGrid() {
  karts.forEach((k, r) => {
    // le joueur part 4e sur 5 : il a des karts à doubler dès le départ
    const slot = [3, 0, 1, 2, 4][r];
    // grille juste après la ligne (le dernier tremplin est juste avant) : le 1er tour est déjà commencé
    const i = (26 - slot * 5 + (params.test ? params.num('at', 0) : 0)) % N; // (?at=N : départ ailleurs, pour les tests)
    const lat = slot % 2 ? -3.2 : 3.2;
    k.x = track.cx[i] + track.nx[i] * lat;
    k.z = track.cz[i] + track.nz[i] * lat;
    k.y = track.height[i]; k.vy = 0; k.ang = track.ang[i]; k.speed = 0; k.steer = 0;
    k.idx = i; k.lat = lat; k.lap = 1; k.air = false; k.spin = 0; k.boostT = 0; k.gauge = 0;
    k.carry = false;
    k.tj = false;
    k.tjLap = -1;
    game.slowTarget = 1;
    k.rails = false;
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
  meteor.reset();
  nests.reset();
  if (!params.num('at', 0)) dinos.startCrossing(32); // la meute traverse juste devant la grille
  resetLava(VOLCANO.x, VOLCANO.z);
  game.lavaSky = 0;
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
  game.camY = player.y + TUNING.camHeight;
  ui.hide();
  sfx.select();
}

const progress = (k) => (k.finished ? 100 - game.finishOrder.indexOf(k) : k.lap + k.idx / N);

// ---------- Logique d'un kart ----------
function updateKart(k, dt, steerIn, turbo) {
  const T = TUNING;
  // au bord du lac : un ptéranodon attrape le kart et le porte de l'autre côté
  if (k.carry) return carryKart(k, dt);
  // flèche-tremplin du T-rex : bond guidé entre ses mâchoires (joueur seulement, une fois par tour)
  if (k.tj) return trexJumpKart(k, dt);
  // (déclenché sur les 3 derniers mètres du tremplin, dès qu'une roue est dessus : on ne peut pas le « traverser »)
  if (k.player && game.mode === 'race' && k.tjLap !== k.lap && Math.abs(k.lat) < 2.2 + 0.9 && (TREX.i - Math.round(T.trexJumpUp / track.step) - k.idx + N) % N <= 2) return startTrexJump(k);
  // looping + vrille : le kart est pris sur des rails jusqu'à la sortie
  if (k.rails) return railKart(k, dt);
  if (track.rails && (k.idx - track.rails.iR + N) % N <= 1 && !k.air) return startRails(k);
  if (track.gapStart >= 0 && (track.gap[k.idx] || (track.gapStart - k.idx + N) % N <= 1)) return startCarry(k);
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
  const sc = scenic[k.idx]; // zone panorama : on ralentit devant les scènes
  let vmax = T.vmax * k.factor * (1 - sc);
  if (k.boostT > 0) vmax = T.vBoost * Math.min(1, k.factor + 0.08) * (1 - sc * 0.5);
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
    if (k.player) finishDeco.confetti(particles, k, [PAL.primary, PAL.secondary, PAL.accent, '#ffffff', LOOK.candyA]); // (confettis à chaque passage de ligne)
    if (k.lap > T.laps && !k.finished) finishKart(k);
  } else if (prev < N * 0.2 && k.idx > N * 0.8) k.lap--;

  // sol et sauts
  const ground = track.groundAt(k.idx, k.f, k.lat);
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
  } else if (ground < k.y - (k.wasRamp ? 0.3 : 1.2) && k.speed > 5) { // (descente : le kart colle à la route, il ne décolle que des tremplins ou d'une vraie marche)
    k.air = true;
    k.vy = k.wasRamp ? k.speed * T.rampLift : 0;
    if (k.wasRamp) k.squash = 1.3;
    if (k.player && k.wasRamp && dinos.overJump(k.idx)) {
      game.events.raptorJump++;
    }
  } else k.y = ground;
  k.wasRamp = track.isRamp[k.idx] === 1 && Math.abs(k.lat) < (track.rampW[k.idx] ? track.rampW[k.idx] + 0.9 : track.half); // (tremplin étroit : il suffit qu'une roue soit dessus)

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

  // 3e tour : la tête du mosasaure dans le tuyau est un obstacle (on ne passe pas au travers : on rebondit dessus)
  if (game.broken && !k.air) {
    const d = ((k.idx - tubeBreach.i0 + N + N / 2) % N) - N / 2;
    const hl = tubeBreach.headLat - T.kartRadius;
    if (Math.abs(d) <= tubeBreach.headHalf && tubeBreach.side * k.lat > hl) {
      const over = tubeBreach.side * k.lat - hl;
      k.x -= track.nx[k.idx] * tubeBreach.side * over;
      k.z -= track.nz[k.idx] * tubeBreach.side * over;
      k.lat = tubeBreach.side * hl;
      k.pushX = -track.nx[k.idx] * tubeBreach.side * 6;
      k.pushZ = -track.nz[k.idx] * tubeBreach.side * 6;
      if (k.wallCd <= 0) {
        k.speed *= 0.8;
        if (k.player) { game.events.wall++; juice.shake(0.3); }
      }
      k.wallCd = 0.3;
    }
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
      fxPos.set(rk.x, rk.g + 1, rk.z);
      particles.burst({ position: fxPos, count: 26, colors: [LOOK.volcano, LOOK.rock, LOOK.lava], speed: [4, 9], lift: 4 });
      if (k.player) game.events.rock++;
    }
  }
}

function startRails(k) {
  k.rails = true;
  k.railG = 0;
  k.railLat0 = clamp(k.lat, -2, 2);
  k.speed = Math.max(k.speed, 18);
  k.boostT = k.spin = k.driftT = k.driftLvl = 0;
  if (k.player) game.events.loop++;
}

/** Point de la route à s mètres après le début des rails (interpolé). */
const roadPt = { x: 0, z: 0, nx: 0, nz: 0, h: 0, ang: 0, i: 0, f: 0 };
function roadAt(s) {
  const R = track.rails, fs = s / track.step, i0 = Math.floor(fs), f = fs - i0;
  const i = (R.iR + i0) % N, j = (i + 1) % N;
  roadPt.x = track.cx[i] + (track.cx[j] - track.cx[i]) * f;
  roadPt.z = track.cz[i] + (track.cz[j] - track.cz[i]) * f;
  roadPt.nx = track.nx[i];
  roadPt.nz = track.nz[i];
  roadPt.h = track.hill[i] + (track.hill[j] - track.hill[i]) * f;
  roadPt.ang = track.ang[i];
  roadPt.i = i;
  roadPt.f = f;
  return roadPt;
}

/** Pose sur les rails à la distance g : position, cap, tangage (looping), roulis (vrille). */
const railOut = { x: 0, y: 0, z: 0, ang: 0, pitch: 0, roll: 0, lat: 0, i: 0, f: 0, rx: 0, rz: 0 };
function railPose(g, lat0, out) {
  const R = track.rails, sm = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  g = Math.max(0, g);
  let s, lat = 0, y = 0, pitch = 0, roll = 0;
  const gLoop = R.ELAN, gAfter = R.ELAN + R.LB, gV = gAfter + R.AVANT, gOut = gV + R.LONGV;
  if (g < gLoop) {
    s = g;
    lat = lat0 + (R.VOIE - lat0) * sm(g / R.ELAN);
  } else if (g < gAfter) {
    const th = R.thetaOf(g - gLoop);
    s = R.ELAN + R.RR * Math.sin(th);
    lat = R.latLoop(th);
    y = R.RR * (1 - Math.cos(th));
    pitch = -th;
  } else if (g < gV) {
    s = R.ELAN + (g - gAfter);
    lat = -R.VOIE * (1 - sm((g - gAfter) / R.AVANT));
  } else if (g < gOut) {
    const u = (g - gV) / R.LONGV, ph = Math.PI * 2 * sm(u);
    s = R.ELAN + R.AVANT + (g - gV);
    lat = R.AXE * Math.sin(ph);
    y = R.AXE * (1 - Math.cos(ph));
    roll = ph;
  } else s = R.ELAN + R.AVANT + R.LONGV + (g - gOut);
  const p = roadAt(s);
  out.rx = p.x;
  out.rz = p.z;
  out.x = p.x + p.nx * lat;
  out.z = p.z + p.nz * lat;
  out.y = p.h + y;
  out.ang = p.ang;
  out.pitch = pitch;
  out.roll = roll;
  out.lat = lat;
  out.i = p.i;
  out.f = p.f;
  return out;
}

function railKart(k, dt) {
  const R = track.rails;
  const v = Math.max(16, Math.min(k.speed, TUNING.vmax));
  k.speed = v;
  k.railG += v * dt;
  const g = k.railG;
  const gLoop = R.ELAN, gAfter = R.ELAN + R.LB, gV = gAfter + R.AVANT, gOut = gV + R.LONGV;
  k.railPhase = g > gLoop - 9 && g < gAfter + 4 ? 1 : g >= gV && g < gOut ? 2 : 0;
  const o = railPose(g, k.railLat0, railOut);
  const p = { x: o.rx, z: o.rz, nx: 0, nz: 0, h: 0, ang: o.ang, i: o.i, f: o.f };
  const lat = o.lat, y = 0, pitch = o.pitch, roll = o.roll;
  k.roadX = p.x;
  k.roadZ = p.z;
  k.x = o.x;
  k.z = o.z;
  k.y = o.y;
  void y;
  k.lat = lat;
  k.ang = p.ang;
  k.railPitch = pitch;
  k.railRoll = roll;
  k.steer = 0;
  k.air = true; // (pas de collisions avec les autres ni avec les rochers sur les rails)
  k.vy = 0;
  const prev = k.idx;
  k.idx = p.i;
  k.f = p.f;
  if (prev > N * 0.8 && k.idx < N * 0.2) k.lap++;
  if (g >= R.total) {
    k.rails = false;
    k.railPhase = 0;
    k.air = false;
    k.railPitch = k.railRoll = 0;
    k.speed += 3; // petit coup de vitesse à la sortie
    k.boostT = Math.max(k.boostT, 0.5);
    if (k.player) game.events.mini++;
  }
}

function startCarry(k) {
  k.carry = true;
  k.carryT = 0;
  k.carryS0 = k.carryS = k.idx + k.f;
  k.carryS1 = k.idx + ((track.gapEnd - k.idx + N) % N) + 5;
  k.carryLat0 = k.lat;
  k.carryY0 = k.y;
  k.carrySpeed = clamp(k.speed, 20, 32);
  k.boostT = k.spin = k.driftT = k.driftLvl = 0;
  if (k.player) {
    game.events.grab++;
    game.stats.carried++;
    // le mégalodon vise le milieu de la traversée, quand le kart y passera
    // il jaillit un peu devant le kart (bien visible de la caméra) au moment où le kart passe la moitié du lac
    const sMid = (k.carryS0 + k.carryS1) / 2, iMid = Math.floor(sMid) % N;
    const lat = k.carryLat0 * 0.5;
    tentacles.attack(k.x, k.z, track.ang[k.idx], ((k.carryS1 - k.carryS0) * track.step) / k.carrySpeed, k.carrySpeed);
    mega.attack(track.cx[iMid] + track.nx[iMid] * lat, track.cz[iMid] + track.nz[iMid] * lat, track.ang[iMid] + MEGA_FACE, // (gueule tournée vers le kart qui arrive)
      k.carryY0 * 0.5 + TUNING.carryHeight, ((sMid - k.carryS0) * track.step) / k.carrySpeed);
  }
}

function carryKart(k, dt) {
  k.carryT += dt;
  k.carryS += (k.carrySpeed * dt) / track.step;
  const u = Math.min(1, (k.carryS - k.carryS0) / (k.carryS1 - k.carryS0));
  const i = Math.floor(k.carryS) % N;
  k.idx = i;
  k.f = k.carryS - Math.floor(k.carryS);
  k.lat = k.carryLat0 * (1 - u * u * (3 - 2 * u));
  k.x = track.cx[i] + track.nx[i] * k.lat;
  k.z = track.cz[i] + track.nz[i] * k.lat;
  k.y = k.carryY0 * (1 - u) + TUNING.carryHeight * Math.sin(Math.PI * u);
  k.ang = track.ang[i];
  k.speed = k.carrySpeed;
  k.steer = 0;
  k.air = true;
  k.vy = 0;
  if (k.player) mega.follow(k.x + Math.sin(k.ang) * 9, k.z + Math.cos(k.ang) * 9); // devant : le kart passe au-dessus de la gueule
  if (u >= 1) {
    // lâché juste après la rive : petite chute, atterrissage normal
    k.carry = false;
    k.vy = -1;
    k.wasRamp = false;
  }
}


// ---------- Bond à travers la gueule du T-rex (joueur seulement) ----------
// Sur la flèche-tremplin, le kart est lancé dans un bond guidé : il se recentre, passe entre les mâchoires
// (le T-rex a posé sa tête en travers de la route, gueule grande ouverte), et le T-rex claque juste derrière.
const smoothstep = (u) => u * u * (3 - 2 * u);
function startTrexJump(k) {
  k.tj = true;
  k.tjLap = k.lap;
  k.tjClosed = false;
  k.tjS0 = k.tjS = k.idx + k.f;
  k.tjSA = k.tjS0 + ((TREX.i - k.idx + N) % N); // (sommet du bond : pile au point de la gueule)
  k.tjS1 = k.tjSA + TUNING.trexJumpDown / track.step;
  k.tjLat0 = k.lat;
  k.tjV = clamp(k.speed, 16, TUNING.trexJumpSpeed); // (même vitesse qu'en arrivant : pas d'à-coup)
  k.tjY0 = k.y;
  k.boostT = k.spin = k.driftT = k.driftLvl = 0;
  game.slowTarget = 1;
  game.events.jump++;
  game.stats.trexMouth = (game.stats.trexMouth ?? 0) + 1;
  sfx.jump();
}
function trexJumpKart(k, dt) {
  const T = TUNING;
  k.tjS += (k.tjV * dt) / track.step;
  const u = Math.min(1, (k.tjS - k.tjS0) / (k.tjS1 - k.tjS0));
  k.tjU = u;
  // ralenti en cloche : il s'installe à la montée, au plus fort dans la gueule, et repart en douceur
  game.slowTarget = 1 - (1 - T.slowmo) * Math.sin(Math.PI * Math.min(1, u * 1.15));
  const i = Math.floor(k.tjS) % N, i1 = Math.floor(k.tjS1) % N;
  k.idx = i;
  k.f = k.tjS - Math.floor(k.tjS);
  k.lat = k.tjLat0 * (1 - smoothstep(Math.min(1, u * 2.2))); // (recentré avant la gueule)
  // (position interpolée entre deux points de la piste : sinon le kart avance par bonds d'un mètre)
  const j = (i + 1) % N, f = k.f;
  const nx = track.nx[i] + (track.nx[j] - track.nx[i]) * f, nz = track.nz[i] + (track.nz[j] - track.nz[i]) * f;
  k.x = track.cx[i] + (track.cx[j] - track.cx[i]) * f + nx * k.lat;
  k.z = track.cz[i] + (track.cz[j] - track.cz[i]) * f + nz * k.lat;
  // montée depuis le tremplin jusqu'au sommet (dans la gueule), puis descente jusqu'à la route
  const base = track.height[i] + (track.height[j] - track.height[i]) * f;
  const yA = track.height[Math.floor(k.tjSA) % N] + T.trexJumpH;
  let y;
  if (k.tjS < k.tjSA) { const r = (k.tjS - k.tjS0) / (k.tjSA - k.tjS0); y = k.tjY0 + (yA - k.tjY0) * (1 - (1 - r) * (1 - r)); }
  else { const r = Math.min(1, (k.tjS - k.tjSA) / (k.tjS1 - k.tjSA)); y = yA + (track.height[i1] - yA) * r * r; }
  k.vy = (y - k.y) / Math.max(dt, 1e-4); // (pour l'inclinaison du kart)
  k.y = Math.max(y, base);
  k.ang = track.ang[i] + wrap(track.ang[j] - track.ang[i]) * f;
  k.speed = k.tjV;
  k.steer = 0;
  k.air = true;
  // la gueule se referme juste derrière le kart
  if (!k.tjClosed && k.tjS > k.tjSA + 3.5) {
    k.tjClosed = true;
    dinos.trexClose();
  }
  if (u >= 1) {
    k.tj = false;
    k.vy = -2;
    k.wasRamp = false;
    game.slowTarget = 1;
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
  if (track.diplo[(k.idx + 25) % N] || track.diplo[k.idx]) ai.laneTarget = 0;
  if (track.rails && (track.rails.iR - k.idx + N) % N < track.railFunnel + 10) ai.laneTarget = 0;
  {
    const lim = Math.max(0, Math.min(track.limitAt((k.idx + 20) % N), track.limitAt(k.idx)) - TUNING.kartRadius - 1.2);
    if (Math.abs(ai.laneTarget) > lim) ai.laneTarget = Math.sign(ai.laneTarget) * lim;
    // (3e tour : ils contournent la tête du mosasaure)
    if (game.broken && ((tubeBreach.i0 - k.idx + N) % N) < 40 && tubeBreach.side * ai.laneTarget > tubeBreach.headLat - 2.5) ai.laneTarget = tubeBreach.side * (tubeBreach.headLat - 2.5);
  }
  ai.lane = damp(ai.lane, ai.laneTarget, track.diplo[k.idx] || track.covered[(k.idx + 20) % N] ? 4 : 1.2, dt);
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
// vu du ventre du T-rex : seulement la route, les karts, les bonbons, les effets et le sol (tout le reste est caché)
for (const o of [track.group, blobs, candyMesh, particles.points, three.hemi, three.sun, world.ground]) o?.traverse((c) => c.layers.enable(INSIDE));

/** Habille les karts selon le choix du joueur (les adversaires prennent les autres pilotes et karts). */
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
    k.rig.group.traverse((c) => c.layers.enable(INSIDE));
    k.mesh.add(k.rig.group);
  });
}
dressKarts();

// ---------- Choix du pilote puis du kart (avant chaque course depuis l'écran titre) ----------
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
    if (next) sfx.select();
    else sfx.click();
  },
  onDone() {
    store.set('pilote', choice.pilot);
    store.set('kart', choice.kart);
    start();
  },
});
function openPicker() {
  ui.hide();
  placeOnGrid(); // (le kart du joueur attend sur la grille, la caméra tourne autour)
  picker.show();
  sfx.select();
}

// ---------- Rochers ----------
function dropRocks() {
  game.events.quake++;
  let n = 0;
  for (const zone of TRACK_DEF.rockZones) {
    for (let m = 0; m < 2 && n < TUNING.rocksPerLap; m++, n++) {
      const rk = rocks.find((r) => r.state === 0);
      if (!rk) return;
      const a = track.at(zone[0]), b = track.at(zone[1]);
      const i = (a + Math.floor(rng.range(0, (b - a + N) % N))) % N;
      rk.idx = i;
      rk.lat = rng.range(-1, 1) * (track.half - 2);
      rk.x = track.cx[i] + track.nx[i] * rk.lat;
      rk.z = track.cz[i] + track.nz[i] * rk.lat;
      rk.g = track.hill[i];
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
    rk.y = rk.g + Math.max(0.9, rk.t * 30);
    if (rk.t <= 0) {
      rk.state = 2;
      rk.y = rk.g + 0.9;
      fxPos.set(rk.x, rk.g + 0.5, rk.z);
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
    game.erupt = 3;
    fxPos.set(VOLCANO.x, world.top, VOLCANO.z);
    particles.burst({ position: fxPos, count: 60, colors: [LOOK.lava, PAL.secondary, LOOK.volcano], speed: [6, 16], lift: 14, lifeTime: [1, 2], gravity: -14 });
  }
  if (e.grab) {
    // le ptéranodon attrape le kart : cri aigu, petite secousse
    tone({ type: 'square', freq: 1300, to: 2300, dur: 0.14, vol: 0.12 });
    tone({ type: 'square', freq: 2000, to: 900, dur: 0.3, vol: 0.12, delay: 0.14 });
    juice.shake(0.25);
  }
  if (e.clac) {
    // CLAC ! les mâchoires du mégalodon se referment juste sous le kart
    tone({ noise: true, freq: 3000, to: 300, dur: 0.12, vol: 0.5 });
    tone({ type: 'sine', freq: 90, to: 40, dur: 0.5, vol: 0.45 });
    juice.shake(0.6);
    juice.hitstop(0.06);
    juice.flash('#ffffff', 0.12, 0.35);
    game.stats.clac++;
  }
  if (e.loop) {
    // entrée dans le looping : « wiiii » qui monte
    tone({ type: 'triangle', freq: 300, to: 1200, dur: 1.2, vol: 0.15 });
    game.stats.loops++;
  }
  if (e.lava) {
    // la vague de lave part du volcan : grondement long
    tone({ noise: true, freq: 160, to: 40, dur: 2.5, vol: 0.45 });
    juice.shake(0.5);
  }
  if (e.raptorJump) {
    for (let k = 0; k < 4; k++) tone({ type: 'square', freq: 1000 + k * 150, to: 1700, dur: 0.1, vol: 0.09, delay: k * 0.1 });
    game.stats.raptorJumps++;
  }
  e.turbo = e.mini = e.candy = e.jump = e.wall = e.rock = e.pass = e.ready = e.drift = e.quake = e.grab = e.clac = e.loop = e.lava = e.raptorJump = 0;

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
  // ralenti (bond dans la gueule du T-rex) : tout le jeu tourne moins vite un instant
  game.slow = damp(game.slow, game.slowTarget, 5, dt);
  dt *= game.slow;
  game.t += dt;
  // visite libre (V, ou bouton) : la course s'arrête, le décor continue de vivre
  if (input.pressed('visit') && !picker.open) toggleVisit();
  if (visit.on) visit.update(dt);
  // en visite, les scènes réagissent au visiteur (au plus près de la caméra) au lieu du kart
  const who = visit.on ? visit.viewer : player;
  // décor vivant (visuel) : fumée, lave, dinos
  if (game.erupt > 0) game.erupt -= dt;
  world.update(dt, game.t, game.erupt > 0, mega.events.wake ? mega.finPos() : null);
  water.tick(dt);
  seaDeco.update(dt);
  seaLife.update(dt, camera.position);
  cretace.update(dt, camera.position);
  desert.update(dt, camera.position);
  belly.update(dt, who.idx);
  if (belly.events.roar) {
    belly.events.roar = 0;
    if (game.mode === 'race') {
      // le T-rex couché rugit : gueule grande ouverte devant nous
      tone({ type: 'sawtooth', freq: 120, to: 45, dur: 1.4, vol: 0.32 });
      tone({ noise: true, freq: 700, to: 100, dur: 1.2, vol: 0.35 });
      juice.shake(0.5);
    }
  }
  dinos.update(dt, who, camera, raptorSeg, karts);
  const broken = game.broken = !!tubeBreach && (params.get('casse') !== null || (game.mode !== 'title' && player.lap >= TUNING.breakLap));
  aquarium.setBreach(broken);
  aquarium.update(dt, who, game.t);
  if (tubeBreach) {
    tubeBreach.update(dt, broken);
    // on roule dans la flaque : ça éclabousse
    if (broken && game.mode === 'race' && Math.abs(((player.idx - tubeBreach.i0 + N + N / 2) % N) - N / 2) < tubeBreach.half && (game.splashT = (game.splashT ?? 0) - dt) <= 0) {
      game.splashT = 0.05;
      fxPos.set(player.x, player.y + 0.2, player.z);
      particles.burst({ position: fxPos, count: 6, colors: [LOOK.shallowWater, '#ffffff', '#bfe9f5'], speed: [2, 5], lift: 4, lifeTime: [0.3, 0.6], gravity: -14 });
    }
  }
  tentacles.update(dt, game.t);
  nests.update(dt, who, game.t);
  const ne = nests.events;
  if (ne.crack) tone({ noise: true, freq: 2600, to: 900, dur: 0.07, vol: 0.18 }); // crac de coquille
  if (ne.chirp) tone({ type: 'square', freq: 1600, to: 2400, dur: 0.07, vol: 0.06, vary: 0.15 }); // piou !
  if (ne.gold && !visit.on) {
    // œuf d'or : turbo complet
    player.gauge = Math.min(TUNING.gaugeMax, player.gauge + 1);
    game.events.ready++;
    sfx.powerup();
    fxPos.set(ne.x, player.y + 1.5, ne.z);
    particles.burst({ position: fxPos, count: 40, colors: [LOOK.gold, '#ffffff', PAL.secondary], speed: [3, 8], lift: 4 });
    juice.punch(game, 'gaugePunch', 0.7);
    game.stats.gold++;
  }
  ne.crack = ne.chirp = ne.gold = 0;
  const te = tentacles.events;
  if (te.splash) splash(te.x, te.z, 0.8);
  if (te.grab) tone({ noise: true, freq: 700, to: 120, dur: 0.35, vol: 0.3 }); // fouettement dans l'air
  te.splash = te.grab = 0;
  brachio.update(dt, who);
  if (brachio.events.coucou) {
    dinos.events.coucou++;
    brachio.events.coucou = 0;
  }
  // entrée dans le tunnel de l'aquarium : « bloup » étouffé et petites bulles
  const inWater = game.underwater > 0.5;
  if (inWater !== game.wasUnderwater) {
    game.wasUnderwater = inWater;
    if (inWater && game.mode !== 'title') {
      game.stats.aquarium++;
      tone({ type: 'sine', freq: 420, to: 140, dur: 0.35, vol: 0.25 });
      for (let k = 0; k < 4; k++) tone({ type: 'sine', freq: 700 + k * 180, to: 1100 + k * 200, dur: 0.06, vol: 0.08, delay: 0.25 + k * 0.09 });
    }
  }
  const de = dinos.events;
  if (de.flap) {
    de.flap = 0;
    if (game.mode === 'race') tone({ noise: true, freq: 1400, to: 500, dur: 0.5, vol: 0.18 }); // (envol : battements d'ailes)
  }
  if (de.roar) {
    game.stats.roar++;
    // rugissement : grondement grave + souffle, la caméra tremble
    tone({ type: 'sawtooth', freq: 140, to: 55, dur: 1.1, vol: 0.3 });
    tone({ noise: true, freq: 900, to: 120, dur: 1.0, vol: 0.35 });
    juice.shake(0.45);
  }
  if (de.raptors) {
    game.stats.raptors++;
    for (let k = 0; k < 3; k++) tone({ type: 'square', freq: 900, to: 1500, dur: 0.12, vol: 0.08, delay: k * 0.14 });
  }
  if (de.splash) splash(de.splashX, de.splashZ, 1);
  // mégalodon : aileron qui fend l'eau (sillage), saut gueule ouverte
  mega.update(dt, who);
  const me = mega.events;
  if (me.clac) {
    game.events.clac++;
    me.clac = 0;
  }
  if (me.splash) {
    if (mega.state.jump >= 0) game.jumpLog.push(game.t.toFixed(1));
    splash(me.x, me.z, 1.4);
    me.splash = 0;
    game.stats.mega++;
  }
  if (me.wake && (game.wakeT -= dt) <= 0) {
    game.wakeT = 0.08;
    const f = mega.finPos();
    fxPos.set(f.x, -0.2, f.z);
    particles.burst({ position: fxPos, count: 2, colors: ['#ffffff', '#bfe9f5'], speed: [0.5, 1.5], lift: 1.2, lifeTime: [0.4, 0.8], gravity: -4 });
  }
  if (de.clac) game.events.clac++; // le T-rex claque des mâchoires au-dessus du kart
  if (de.coucou) {
    // le brachio baisse la tête : grand « hou-hou » grave et doux
    tone({ type: 'sine', freq: 180, to: 120, dur: 0.5, vol: 0.25 });
    tone({ type: 'sine', freq: 200, to: 140, dur: 0.6, vol: 0.25, delay: 0.55 });
  }
  de.roar = de.raptors = de.splash = de.clac = de.coucou = 0;
  // bonbons qui reviennent
  for (const c of candies) if (!c.active && (c.t -= dt) <= 0) c.active = true;
  track.padMat.color.set(Math.sin(game.t * 10) > 0 ? LOOK.pad : '#ffffff');

  if (visit.on) {
    // sous l'eau (mer, lac, tuyau) : brouillard bleu comme dans le tuyau
    game.underwater = damp(game.underwater, visit.pos.y < -1.5 ? 1 : 0, 4, dt);
    return;
  }
  if (game.mode === 'title') {
    if (picker.open) {
      if (input.pressed('left')) picker.move(-1);
      if (input.pressed('right')) picker.move(1);
      if (input.pressed('action')) picker.confirm();
      else if (input.pressed('action2')) picker.back();
    } else if (input.pressed('action')) openPicker();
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
    // « Partez ! » seulement quand la route est libre
    if (game.count <= 0 && !dinos.startClear()) game.count = 0.0001;
    if (game.count <= 0) game.mode = 'race';
    updateCamera(dt);
    return;
  }

  game.raceTime += dt;
  // tours : rochers au 2e tour et après, adversaires au max au dernier
  const lead = Math.max(1, player.lap);
  if (lead >= 2 && game.rocksLap < lead && lead <= TUNING.laps) {
    game.rocksLap = lead;
    // 2e tour : la météorite tombe sur le volcan (les rochers partent à l'impact) ;
    // 3e tour : nouvelle éruption et le monde passe en lave
    if (lead !== 2) {
      startLava();
      game.events.lava++;
    }
  }
  // la météorite tombe pendant le 2e tour, quand le joueur arrive sur le pont, face au volcan
  if (player.lap === 2 && (player.idx - meteorI + N) % N < 30) meteor.fall();
  meteor.update(dt, player.lap <= 1 ? (player.lap === 1 ? player.idx / N : 0) : 1);
  const me2 = meteor.events;
  if (me2.whoosh) {
    tone({ noise: true, freq: 200, to: 2600, dur: 3, vol: 0.3 });
    tone({ type: 'sawtooth', freq: 90, to: 260, dur: 3, vol: 0.12 });
  }
  if (me2.impact) {
    game.stats.impact++;
    juice.flash('#fff3d6', 0.6, 0.85);
    juice.shake(0.9);
    juice.hitstop(0.08);
    sfx.explode();
    tone({ type: 'sine', freq: 70, to: 30, dur: 1.6, vol: 0.5 });
    fxPos.set(VOLCANO.x, world.top + 4, VOLCANO.z);
    particles.burst({ position: fxPos, count: 220, colors: [LOOK.lava, PAL.secondary, '#ffffff', LOOK.volcano], speed: [10, 30], lift: 18, lifeTime: [1.2, 2.6], gravity: -12 });
    game.erupt = 12;
  }
  me2.whoosh = me2.impact = 0;
  // monde en lave : la vague avance, le ciel rougit, des cendres tombent
  updateLava(dt, 130, player.x, player.z);
  const lavaOn = LAVA.uniforms.uLavaR.value > 0;
  game.lavaSky = damp(game.lavaSky, lavaOn ? 1 : 0, 0.6, dt);
  if (lavaOn) {
    game.erupt = Math.max(game.erupt, 0.5);
    if ((game.ashT -= dt) <= 0) {
      game.ashT = 0.06;
      fxPos.set(player.x + fxRng.range(-15, 15), player.y + 14, player.z + fxRng.range(-15, 15));
      particles.burst({ position: fxPos, count: 3, colors: [LOOK.ash, '#6a5f58', LOOK.lava], speed: [0.2, 1], lift: 0, lifeTime: [1.5, 2.5], gravity: -3 });
    }
  }
  updateRocks(dt);
  for (const k of karts) k.roll = (k.roll + (k.speed * dt) / k.rig.rayon) % (Math.PI * 2);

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

  playerFeedback(dt);
  updateCamera(dt);
}
game.placePunch = 1;

/** Gerbe d'eau dans le lac (mosasaure, mégalodon), plus ou moins grosse. */
function splash(x, z, big) {
  fxPos.set(x, 0.5, z);
  particles.burst({ position: fxPos, count: Math.round(70 * big), colors: [LOOK.water, '#ffffff', '#bfe9f5'], speed: [4, 12 * big], lift: 10 * big, lifeTime: [0.8, 1.6], gravity: -16 });
  const d = Math.hypot(x - player.x, z - player.z);
  if (d < 170) {
    const v = 1 - d / 170;
    tone({ noise: true, freq: 1600, to: 150, dur: 0.9, vol: 0.4 * v });
    if (big > 1) tone({ type: 'sine', freq: 110, to: 45, dur: 0.7, vol: 0.35 * v }); // gros plouf grave
  }
  game.stats.splash++;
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
  game.camLift = damp(game.camLift, k.carry ? 1 : 0, 2.5, dt);
  // sous l'eau : la caméra (un peu derrière le kart) est dans le tunnel
  const behind = (k.idx - 5 + N) % N;
  game.underwater = damp(game.underwater, track.aqua[behind] && k.y < -3 ? 1 : 0, 4, dt);
  // sur les rails : caméra reculée et haute, on voit le looping en entier
  // looping : caméra derrière, reculée et un peu plus haute (on voit le kart faire le tour)
  game.camSide = damp(game.camSide, k.rails ? 1 : 0, 2.5, dt);
  const dist = TUNING.camDist + game.camLift * 6;
  // sur les rails, la caméra suit la route (pas le kart qui fait le tour) : on voit tout le looping
  const fx = k.rails ? k.roadX : k.x, fz = k.rails ? k.roadZ : k.z;
  // bond dans la gueule du T-rex : la caméra glisse en douceur vers un point fixe juste avant sa tête,
  // regarde le kart y plonger, puis le rattrape (sinon elle traverserait la tête)
  game.tjCam = damp(game.tjCam ?? 0, k.tj ? 1 : 0, k.tj ? 2.6 : 1.6, dt);
  const tjI = (TREX.i - Math.round(15 / track.step) + N) % N, tjW = game.tjCam * game.tjCam * (3 - 2 * game.tjCam);
  let tx = fx - Math.sin(game.camAng) * dist;
  let tz = fz - Math.cos(game.camAng) * dist;
  tx += (track.cx[tjI] - tx) * tjW;
  tz += (track.cz[tjI] - tz) * tjW;
  game.camX = damp(game.camX, tx, 10, dt);
  game.camZ = damp(game.camZ, tz, 10, dt);
  const g = k.carry || k.tj ? k.y : k.rails ? track.hill[k.idx] : track.groundAt(k.idx, k.f, k.lat);
  const ky = k.rails ? g : k.y;
  const cy = g + (ky - g) * 0.5 + TUNING.camHeight - game.camLift * 1.6; // (sous les ailes du ptéranodon)
  game.camY = damp(game.camY, cy + (track.height[tjI] + 5.5 - cy) * tjW, 6, dt);
  game.fov = damp(game.fov, TUNING.fov + (k.boostT > 0 ? TUNING.fovBoost : 0) + TUNING.fovSpeed * clamp(k.speed / TUNING.vmax, 0, 1), 4, dt);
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
// lignes de vitesse : traits fins qui filent vers les bords de l'écran (le centre reste libre)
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
    const u = (slOff[n] + game.t * (1.2 + a * 1.5)) % 1; // part du bord intérieur, file vers l'extérieur
    const r0 = R * (0.6 + u * 0.45), r1 = r0 + R * slLen[n] * (0.5 + a);
    const c = Math.cos(slAng[n]), s = Math.sin(slAng[n]);
    speedCtx.moveTo(cx + c * r0, cy + s * r0);
    speedCtx.lineTo(cx + c * r1, cy + s * r1);
  }
  speedCtx.stroke();
  speedCtx.globalAlpha = 1;
}
let lastCenter = '';
// sous l'eau : voile bleuté et lueurs qui ondulent par-dessus la 3D (on se sent dans l'eau, sans cacher le bout du tuyau)
const waterTint = document.createElement('div');
waterTint.className = 'td-water';
document.body.appendChild(waterTint);
let waterShown = -1;
// crédits des modèles 3D (CC-BY 4.0 : attribution obligatoire), affichés sur l'écran titre
const credits = document.createElement('div');
credits.className = 'td-credits';
credits.textContent = 'Modèles 3D (CC-BY 4.0) : CaptCaviness (kart), quander, Ferocious Industries, ichigo15, Legendary Claws, Zinaida Kovrova, DogexorRexUwU, Alexey Zaika, Sealife Fan 3, Valykor, Julian Malik, Rigsters, HighPolyDensity, LasquetiSpice, n-, Ra_in_coat, kenchoo, compost the second, Sharon Kunne, rkuhlf · Arbres, rochers : Poly Haven (CC0) · Plantes, bébés dinos : Quaternius (CC0)';
document.body.appendChild(credits);
let creditsShown = true;

function render() {
  // karts
  for (let n = 0; n < karts.length; n++) {
    const k = karts[n];
    const spin = k.spin > 0 ? (k.spin / TUNING.spinTime) * Math.PI * 4 : 0;
    const roll = -k.steer * 0.08 * Math.min(1, k.speed / TUNING.vmax);
    k.mesh.position.set(k.x, k.y, k.z);
    if (k.rails) tmpE.set(k.railPitch, k.ang, k.railRoll, 'YXZ');
    else tmpE.set(k.air ? -k.vy * 0.015 : -Math.atan(track.slopeAt(k.idx)), k.ang + spin, roll, 'YXZ');
    k.mesh.rotation.copy(tmpE);
    k.mesh.scale.set(2 - k.squash, k.squash, 2 - k.squash);
    const rig = k.rig;
    for (const w of rig.wheels.rear) w.rotation.x = k.roll;
    for (const w of rig.wheels.front) { w.rotation.x = k.roll; w.rotation.y = k.steer * 0.35; }
    if (rig.steer) rig.steer.rotation.z = -k.steer * 1.4;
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
    blobs.setMatrixAt(5 + r, tmpM.compose(tmpV.set(rk.x, on ? rk.g + 0.07 : -50, rk.z), tmpQ, tmpS.set(sz, 1, sz)));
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
  if (visit.on) visit.sync();
  else if (title) {
    const a = game.t * 0.12;
    const c = world.center;
    const view = params.get('view');
    if (picker.open) {
      // choix du pilote / du kart : la caméra tourne lentement autour du kart du joueur
      // (point visé sous le kart : il apparaît dans le haut de l'écran, au-dessus du bandeau de choix)
      // (de face, en balançant un peu : jamais de profil, les pilotes sont des dessins)
      const tall = camera.aspect < 1, r = tall ? 7 : 6.2, b = player.ang + Math.sin(game.t * 0.4) * 0.45;
      camera.position.set(player.x + Math.sin(b) * r, player.y + (tall ? 3.4 : 2.8), player.z + Math.cos(b) * r);
      camera.lookAt(player.x, player.y - (tall ? 3.2 : 0.8), player.z);
    } else if (view === 'top') {
      camera.position.set(c.x, 430, c.z + 1);
      camera.lookAt(c.x, 0, c.z);
    } else if (view === 'bridge') {
      // caméra de contrôle : le pont vu de trois quarts depuis le bas, là où il enjambe la route
      let bi = -1, lj = 0, bd = 1e9;
      for (let i = 0; i < N; i += 2) {
        if (!track.bridge[i]) continue;
        for (let j = 0; j < N; j += 2) {
          if (track.hill[j] > 1) continue;
          const d = (track.cx[i] - track.cx[j]) ** 2 + (track.cz[i] - track.cz[j]) ** 2;
          if (d < bd) { bd = d; bi = i; lj = j; }
        }
      }
      const c0 = (lj - params.num('k', 28) + N) % N, sd = params.num('s', -11);
      camera.position.set(track.cx[c0] + track.nx[c0] * sd, 4.5, track.cz[c0] + track.nz[c0] * sd);
      camera.lookAt(track.cx[bi], 4, track.cz[bi]);
    } else if (view === 'cam') {
      // caméra de contrôle libre : depuis l'échantillon ?i (décalé de ?lat m, à ?y m) vers l'échantillon ?j
      const i = params.num('i', 0) % N, j = params.num('j', i + 20) % N, lat = params.num('lat', 0), lj = params.num('latj', 0);
      camera.position.set(track.cx[i] + track.nx[i] * lat, track.hill[i] + params.num('y', 3), track.cz[i] + track.nz[i] * lat);
      camera.lookAt(track.cx[j] + track.nx[j] * lj, track.hill[j] + params.num('yj', 1), track.cz[j] + track.nz[j] * lj);
    } else if (view === 'mega') {
      const s = mega.state;
      camera.position.set(s.x + Math.cos(s.ang) * 26, Math.max(s.y, 0) + 9, s.z - Math.sin(s.ang) * 26);
      camera.lookAt(s.x, Math.max(s.y, 0) + 1, s.z);
    } else if (view === 'cretace') {
      // caméra de contrôle : un animal du Crétacé (?i = espèce), vu de trois quarts
      const f = cretace.focus(params.num('i', 0)), r = params.num('r', 9) * f[4], a = f[3] + params.num('a', 2.2);
      camera.position.set(f[0] + Math.sin(a) * r, f[1] + r * 0.25, f[2] + Math.cos(a) * r);
      camera.lookAt(f[0], f[1], f[2]);
      ui.hide();
    } else if (view === 'dino') {
      // caméra de contrôle : regarde le dino n° ?i de trois quarts
      const d = dinos.dbg()[params.num('i', 0)];
      camera.position.set(d[0] + 24, Math.max(d[2], 0) + 12, d[1] + 24);
      camera.lookAt(d[0], d[2] + 3, d[1]);
    } else {
      camera.position.set(c.x + Math.cos(a) * 240, 110, c.z + Math.sin(a) * 240);
      camera.lookAt(c.x, 0, c.z);
    }
  } else {
    // en portrait (téléphone), caméra plus haute et plus plongeante : moins de ciel, plus de route
    const tall = camera.aspect < 1 ? 1 : 0;
    camera.position.set(game.camX, game.camY + tall * 3, game.camZ);
    const ahead = 5 + tall * 6;
    const lx = player.x, lz = player.z;
    // sur les rails, la caméra vise le kart lui-même (elle lève les yeux pour le suivre dans la boucle)
    const ly = player.y;
    const ah = ahead * (1 - game.camSide);
    tmpV2.set(lx + Math.sin(game.camAng) * ah, ly + 1.2 - tall * 1.2 - game.camLift * 1.5, lz + Math.cos(game.camAng) * ah);
    camera.lookAt(tmpV2);
  }
  if (false && game.camSide > 0.001 && track.rails) { // (ancienne vue de côté, retirée)
    // vue de côté sur le looping (centre de la boucle à R m au-dessus de sa base)
    const R = track.rails, b = R.iB, w = game.camSide * game.camSide * (3 - 2 * game.camSide);
    const tx = -track.nz[b], tz = track.nx[b];
    const ccx = track.cx[b], ccz = track.cz[b], ccy = track.hill[b] + R.RR;
    const side = R.VOIE + 30;
    tmpV.set(ccx + track.nx[b] * side - tx * 3, ccy + 3, ccz + track.nz[b] * side - tz * 3);
    camera.position.lerp(tmpV, w);
    tmpV2.set(tmpV2.x + (ccx - tmpV2.x) * w, tmpV2.y + (ccy - tmpV2.y) * w, tmpV2.z + (ccz - tmpV2.z) * w);
    camera.lookAt(tmpV2);
  }
  if (player.rails && game.mode !== 'title' && !visit.on) {
    railPose(player.railG - 7, player.railLat0, railOut);
    // (inclinaison : celle du kart, pas celle du point de derrière : la caméra tourne avec lui dans la vrille)
    tmpE.set((railOut.pitch + player.railPitch) / 2, railOut.ang, player.railRoll, 'YXZ');
    tmpQ.setFromEuler(tmpE);
    camUp.set(0, 1, 0).applyQuaternion(tmpQ);
    tmpE.set(player.railPitch, player.ang, player.railRoll, 'YXZ');
    tmpQ.setFromEuler(tmpE);
    camFwd.set(0, 0, 1).applyQuaternion(tmpQ);
    // looping : la caméra reste sur la boucle derrière le kart ; vrille (axe droit) : derrière lui dans son repère
    const cp = player.railPhase === 1
      ? tmpV.set(railOut.x, railOut.y, railOut.z).addScaledVector(camUp, 2.8)
      : tmpV.set(player.x, player.y, player.z).addScaledVector(camFwd, -7).addScaledVector(camUp, 2.8);
    // (entrée et sortie des rails : on part de la caméra normale)
    const w = game.camSide * game.camSide * (3 - 2 * game.camSide);
    camera.position.lerp(cp, w);
    camera.up.copy(camUpWorld).lerp(camUp, w).normalize();
    tmpE.set(player.railPitch, player.ang, player.railRoll, 'YXZ');
    tmpQ.setFromEuler(tmpE);
    camFwd.set(0, 0, 1).applyQuaternion(tmpQ);
    tmpV2.set(player.x, player.y, player.z).addScaledVector(camUp, 1.2).addScaledVector(camFwd, 4);
    camera.lookAt(tmpV2);
  } else camera.up.copy(camUpWorld);
  // un adversaire qui frôle la caméra masquerait l'écran : on le cache un instant
  // (nettement plus près de la caméra que le joueur)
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
  // pilotes : de face ou de dos selon la caméra (une fois la caméra placée)
  setKartTime(game.t);
  for (const k of karts) {
    if (!k.mesh.visible) continue;
    const spin = k.spin > 0 ? (k.spin / TUNING.spinTime) * Math.PI * 4 : 0;
    k.rig.pilot.orient(camera, k.ang + spin);
  }
  const portrait = camera.aspect < 1;
  const fov = (visit.on ? TUNING.fov : title ? 50 : game.fov) * (portrait ? 1.45 : 1);
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  // brouillard : ciel normal, bleu profond dans le tuyau de la mer, rouge sombre dans le ventre du T-rex
  const w = game.underwater;
  const bd = visit.on ? (visit.viewer.d < 10 && visit.pos.y < visit.viewer.y + 8 ? belly.dOf(visit.viewer.idx) : -1e3) : title ? -1e3 : belly.dOf(player.idx) - TUNING.camDist * 0.8, amb = belly.ambiance(bd), bf = amb.f;
  scene.fog.color.copy(skyColor).lerp(lavaSkyColor, game.lavaSky * 0.85).lerp(deepColor, w).lerp(bellyFogColor, bf);
  three.hemi.intensity = LOOK.light[0] * (1 - 0.35 * game.lavaSky) * (1 - 0.35 * bf);
  three.sun.intensity = LOOK.light[1] * (1 - 0.3 * game.lavaSky) * (1 - 0.8 * bf);
  scene.fog.near = 160 + (6 - 160) * w + (35 - 160) * bf; // (ventre : brouillard léger, on voit la sortie)
  scene.fog.far = 520 + (230 - 520) * w + (220 - 520) * bf; // (tuyau : on voit jusqu'au bout)
  camera.layers.set(amb.deep ? INSIDE : 0); // (dans le ventre : le reste du monde n'est pas dessiné)
  if (amb.deep) camera.layers.enable(INSIDE);
  else camera.layers.enableAll();
  belly.render(game.t, bf > 0);
  scene.background.copy(scene.fog.color);
  const o = juice.offset;
  camera.position.x += o.x * 0.02;
  camera.position.y += o.y * 0.02;
  sky.render(camera, game.t, game.lavaSky, scene.fog.color, Math.max(w, bf));
  dinos.render();
  nests.render(game.t);
  tentacles.render();
  meteor.render(game.t);
  aquarium.render(game.t);
  if (tubeBreach) tubeBreach.render();
  mega.render();
  three.render();
  camera.position.x -= o.x * 0.02;
  camera.position.y -= o.y * 0.02;
  ui.syncFlash();

  const wt = Math.round(game.underwater * 20) / 20;
  if (wt !== waterShown) { waterShown = wt; waterTint.style.opacity = wt; }
  // lignes de vitesse (course seulement)
  const vs = TUNING.vmax * TUNING.speedLines;
  const racing = !visit.on && TUNING.speedLines > 0 && (game.mode === 'race' || game.mode === 'finish');
  drawSpeedLines(racing ? clamp((player.speed - vs) / (TUNING.vBoost - vs), 0, 1) : 0);

  // HUD
  if (!visit.on && (game.mode === 'count' || game.mode === 'race' || game.mode === 'finish')) {
    const lap = clamp(player.lap, 1, TUNING.laps);
    const segs = [0, 1, 2].map((i) => `<i style="--f:${clamp(player.gauge - i, 0, 1).toFixed(2)}"></i>`).join('');
    ui.setHud(
      `<div class="td-place" style="transform:scale(${game.placePunch.toFixed(2)})">${game.place}<small>${game.place === 1 ? 'er' : 'e'}</small></div>` +
      `<div class="td-lap">Tour ${lap}/${TUNING.laps}<br><span>${fmt(player.finished ? player.time : game.raceTime)}</span></div>` +
      `<div class="td-gauge${player.gauge >= 1 ? ' ready' : ''}" style="transform:scale(${game.gaugePunch.toFixed(2)})">${segs}<b>TURBO</b></div>`,
    );
  } else ui.setHud('');
  const center = visit.on ? '' : game.mode === 'count' ? `<span class="td-count">${Math.ceil(game.count)}</span>`
    : game.mode === 'race' && game.raceTime < 0.8 ? '<span class="td-count go">Partez !</span>'
    : game.mode === 'finish' ? `<span class="td-count go">Arrivée !</span>` : '';
  syncVisitButton();
  if ((game.mode === 'title' && !visit.on) !== creditsShown) {
    creditsShown = game.mode === 'title' && !visit.on;
    credits.style.display = creditsShown ? '' : 'none';
  }
  if (center !== lastCenter) {
    hud.innerHTML = center;
    lastCenter = center;
  }
}
function groundY(k) {
  return track.groundAt(k.idx, k.f, k.lat);
}

// ---------- Lancement ----------
placeOnGrid();
{
  const hidden = [];
  scene.traverse((o) => {
    if (!o.visible) {
      hidden.push(o);
      o.visible = true;
    }
  });
  three.renderer.compile(scene, camera);
  for (const o of hidden) o.visible = false;
}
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
    bridge: track.bridge.reduce((a, b) => a + b, 0),
    volcanoR: Math.round(VOLCANO.r),
    lakeR: Math.round(LAKE.r),
    dinos: dinos.count,
    meteor: meteor.state.phase,
    meteorI,
    mosa: { p: Math.round(aquarium.mosa.p), v: +aquarium.mosa.v.toFixed(1), d: Math.round(Math.hypot(aquarium.mosa.x - player.x, aquarium.mosa.z - player.z)), dbg: aquarium.mosa.dbg },
    aqLen: Math.round(((track.aqEnd - track.aqStart + N) % N) * track.step),
    aqStart: track.aqStart, aqEnd: track.aqEnd, N, cretace: cretace.counts, breachI: tubeBreach ? tubeBreach.i0 : -1,
    belly: track.belly ? { i0: track.belly.i0, len: Math.round(track.belly.len) } : null,
    railsAt: track.rails ? Math.round(track.rails.iR * track.step) : 0,
    lavaR: Math.round(LAVA.uniforms.uLavaR.value),
    trex: { lean: +dinos.trex.behaviour.lean.toFixed(2), ahead: (dinos.trex.behaviour.i - player.idx + N) % N },
    splashes: game.stats.splash,
    megaJumps: game.jumpLog,
    roars: game.stats.roar,
    visit: visit.on ? visit.state() : null,
    pilot: player.pilot, kart: player.kartType,
    ai: karts.slice(1).map((k) => ({ pilot: k.pilot, kart: k.kartType, lap: k.lap, idx: k.idx, speed: +k.speed.toFixed(1) })),
  }),
  onPause(paused) {
    if (game.mode !== 'race' || visit.on) return;
    loop.pause(paused);
    if (paused) ui.show({ title: 'Pause', button: 'Reprendre', onClick: () => { loop.pause(false); ui.hide(); } });
    else ui.hide();
  },
});

function showTitle() {
  ui.show({
    title: meta.title,
    text: (isTouch ? 'Le kart accélère tout seul.\n◀ ▶ pour tourner, TURBO pour foncer.' : 'Le kart accélère tout seul.\n← → pour tourner, Espace pour le turbo.') +
      '\nLes bonbons remplissent le turbo !' + (game.best ? `\nRecord : ${fmt(game.best)}` : ''),
    button: 'Jouer',
    onClick: openPicker,
  });
}

// ---------- Visite libre ----------
// On y entre avec V (n'importe quand) ou le bouton « Visite libre » (titre, fin de course).
// En sortant, la course reprend là où elle était.
function toggleVisit() {
  if (visit.on) {
    visit.exit();
    if (game.mode === 'title') showTitle();
    else if (game.mode === 'results') showResults();
    return;
  }
  visit.enter();
  // depuis l'écran titre : on part de la ligne de départ, à hauteur de kart
  if (game.mode === 'title') visit.placeOnTrack(player.idx - 8);
  ui.hide();
}
visit.onQuit = toggleVisit;

showTitle();
if (params.get('screen') === 'pick') {
  openPicker();
  if (params.num('pickstep', 0)) picker.confirm();
}
if (params.test && !['title', 'pick'].includes(params.get('screen'))) start();
// ?visite : arrive directement en visite libre (?visite&at=N : à l'échantillon N de la piste)
if (params.get('visite') !== null) {
  toggleVisit();
  visit.placeOnTrack(params.num('at', player.idx - 8));
  // ?visite&vx=..&vy=..&vz=..&yaw=..&pitch=.. : caméra à un endroit précis (yaw : 0 = vers +z)
  if (params.get('vx') !== null) visit.placeAt(params.num('vx', 0), params.num('vy', 5), params.num('vz', 0), params.num('yaw', 0), params.num('pitch', -0.1));
}
