// Monde extérieur : ciel, relief, voie (ballast, rails, traverses), caténaire, signaux, panneaux, gares, arbres, maisons.
// Les éléments longs sont « balayés » le long du tracé dans une fenêtre qui suit le train (buffers réutilisés).
import { THREE } from '@kit/three.js';
import { createEmprises } from './emprises.js';
import { usure, createAmbiance, fenetres, lumineux, vitreTrain, sombre } from './ambiance.js';
import { createTreeImpostors, ESSENCES } from './trees.js';
import { createForet } from './foret.js';
import { createCampagne } from './campagne.js';
import { createSignalisation } from './signalisation.js';
import { createTags } from './tags.js';
import { NORD } from './facades.js';
import { propSet } from './props.js';
import { createDecor, box, cyl, merge } from './decor.js';
import { createAbords } from './abords.js';
import { createBatiments } from './batiments.js';
import { createBoutiques, enseignes } from './commerces.js';
import { createSol, hash2, vnoise, MAILLE } from './sol.js';
import { createCreux } from './creux.js';
import { createOuvrages } from './ouvrages.js';
import { createVoies } from './voies.js';
import { createBord } from './bord.js';
import { createGares, H_QUAI } from './gares.js';
import { createWagons } from './wagons.js';
import { createChamps, matiereSol, activerPhoto } from './champs.js';
import { createTerrain } from './terrain.js';
import { createPhotoSol } from './photosol.js';
import { createHerbe } from './herbe.js';
import { createVie } from './vie.js';
import { createRegions } from './regions.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  platformEdgeTexture, speedSignTexture, pbrMaterial,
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
  terrainCells: 104, // taille / 25 m (trame de sol.js)
  terrainSnap: 100,
  treeCell: 21,
  treeRadius: 950,
  maxTrees: 2600,
  sunElevation: 32,
  sunAzimuth: 205,
  fogFar: 2200,
  buildAhead: 1700, // m de bâtiments réels devant la cabine
};

export function createWorld({ three, track, line, opts = {} }) {
  const LOC = { u: 0, lat: 0, d: 0 };
  // Qualité : PC = vue plus lointaine et terrain plus grand ; tablette = réglages légers
  if (!opts.low) {
    WORLD.terrainSize = 3400;
    WORLD.terrainCells = WORLD.terrainSize / MAILLE; // trame fixe de 25 m : le terrain ne bouge pas quand on avance
    WORLD.fogFar = 3300;
    WORLD.treeRadius = 1250;
    WORLD.maxTrees = 8000;
    WORLD.buildAhead = 2700;
  }
  const REEL = opts.relief; // PC : relief laser et photo aérienne
  if (REEL) { activerPhoto(); WORLD.fogFar = 7000; if (opts.qualite === 'ultra') { WORLD.treeRadius = 2300; WORLD.maxTrees = 15000; } }
  const CLS = line.classes;
  const { scene, renderer, camera, sun, hemi } = three;
  const F = { x: 0, z: 0, fx: 0, fz: -1, rx: 1, rz: 0, yaw: 0 };
  const tmpM = new THREE.Matrix4();
  const tmpQ = new THREE.Quaternion();
  const tmpS = new THREE.Vector3();
  const tmpP = new THREE.Vector3();
  const tmpC = new THREE.Color();
  const UP = new THREE.Vector3(0, 1, 0);
    const ONE = new THREE.Vector3(1, 1, 1);

  // ---------- Ciel physique + environnement (reflets PBR) ----------
  camera.far = REEL ? 12000 : 6500;
  camera.updateProjectionMatrix();
  // Ciel photo (Poly Haven « Farm Field (Pure Sky) », CC0) : fond et reflets
  const skyTex = new THREE.TextureLoader().load(new URL('./assets/ciel.webp', import.meta.url).href, (t) => {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromEquirectangular(t).texture;
    scene.environmentIntensity = 0.8;
    pmrem.dispose();
  });
  skyTex.mapping = THREE.EquirectangularReflectionMapping;
  skyTex.colorSpace = THREE.SRGBColorSpace;
  scene.fog = new THREE.Fog('#cbd3db', 250, 2200);
  const ambiance = createAmbiance({ three, skyTex, rot: line.rot, portee: WORLD.fogFar, low: opts.low });
  // fenêtres allumées la nuit : maisons, gares, trains
  fenetres(opts.modeles.gares.mat, { part: 1 });
  fenetres(opts.modeles.tournai.mat, { part: 1, taille: 1024 });
  fenetres(opts.modeles.train.mat, { part: 2, vitre: vitreTrain, taille: 1024 });
  hemi.color.set('#dce8f2');
  hemi.groundColor.set('#5d5a48');
  hemi.intensity = 1.5;
  sun.color.set('#ffe7c2');
  sun.intensity = 2.8;
  renderer.toneMappingExposure = 1.1;
  const sc = sun.shadow.camera;
  // ombres longues d'hiver : zone plus grande sur PC
  const OMB = opts.low ? 45 : 100;
  sc.left = -OMB; sc.right = OMB; sc.top = OMB * (opts.low ? 1 : 0.6); sc.bottom = -OMB * (opts.low ? 1 : 0.6); sc.near = 1; sc.far = 340;
  if (!opts.low) sun.shadow.mapSize.set(4096, 2048);
  sc.updateProjectionMatrix();

  // ---------- Matériaux ----------
  const texEdge = platformEdgeTexture();
  const M = {
    ground: matiereSol({ parcelles: true, vertexColors: !REEL }),
    formation: matiereSol({ color: '#6b6a47', poids: [0.2, 0.35, 0] }),
    bank: matiereSol({ color: REEL ? '#504e38' : '#6b6c4c', poids: [0.05, 0.4, 0.05], side: THREE.DoubleSide }),
    ballast: pbrMaterial('ballast', { color: new THREE.Color(1.95, 1.92, 1.86), normalScale: 1.5, envMapIntensity: 0.3 }),
    rail: pbrMaterial('rouille', { color: REEL ? '#6d6f72' : '#a49a92', metal: true, repeat: [1, 0.2] }),
    sleeper: pbrMaterial('quai', { color: new THREE.Color(0.68, 0.82, 1.0), repeat: [0.5, 0.5] }),
    steel: new THREE.MeshStandardMaterial({ color: '#8d9399', metalness: 0.6, roughness: 0.5 }),
    darkSteel: new THREE.MeshStandardMaterial({ color: '#33363a', metalness: 0.5, roughness: 0.6 }),
    wire: sombre(new THREE.LineBasicMaterial({ color: '#2b2b2b', fog: true })),
    platform: pbrMaterial('quai', { color: new THREE.Color(0.62, 0.69, 0.76), side: THREE.DoubleSide }),
    edge: usure(new THREE.MeshStandardMaterial({ map: texEdge, roughness: 0.85, side: THREE.DoubleSide }), 3),
    trunk: new THREE.MeshStandardMaterial({ color: '#4b3a2a', roughness: 1 }),
    leaves: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, flatShading: true }),
    glass: new THREE.MeshStandardMaterial({ color: '#7f97a8', metalness: 0.2, roughness: 0.1, transparent: true, opacity: 0.55 }),
    white: new THREE.MeshStandardMaterial({ color: '#f1f1ee', roughness: 0.6 }),
    signalHead: new THREE.MeshStandardMaterial({ color: '#16181a', roughness: 0.7 }),
  };

  if (REEL) {
    // fils : leur vraie épaisseur (14 mm), donc de plus en plus effacés au loin
    M.wire.transparent = true;
    M.wire.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n#ifdef USE_FOG\ndiffuseColor.a *= clamp( 15.0 / vFogDepth, 0.1, 1.0 );\n#endif'); };
    // ballast : plaques brunies par la poussière de frein, cailloux plus clairs par endroits
    M.ballast.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBal;').replace('#include <project_vertex>', '#include <project_vertex>\nvBal = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBal;').replace('#include <roughnessmap_fragment>', `{
        float a = bosses( vBal.xz * 0.11 ) * 0.6 + bosses( vBal.xz * 0.7 + 3.0 ) * 0.4, b = bosses( vBal.xz * 9.0 ) * 0.5 + bosses( vBal.xz * 23.0 ) * 0.5;
        diffuseColor.rgb *= mix( vec3( 1.02, 1.0, 0.97 ), vec3( 0.8, 0.69, 0.57 ), smoothstep( 0.35, 0.8, a ) ) * ( 0.62 + 0.62 * b );
      }
      #include <roughnessmap_fragment>`);
    };
  }

  // ---------- Sol commun et voies réelles ----------
  const sol = createSol(track, line, REEL);
  const groundHeight = sol.hauteur;
  const voies = createVoies({ scene, track, line, M, opts, avant: WORLD.ahead });
  track.voies = voies.coupe;
  const wagons = createWagons({ scene, line, track, voies, opts });

  // ---------- Relief ----------
  const champs = createChamps({ line, bin: opts.champs, low: opts.low });
  const photoSol = REEL && createPhotoSol({ renderer, line, infos: opts.sol });
  const terrainPC = REEL && createTerrain({ scene, sol, maille: MAILLE, matiere: M.ground });
  const N = REEL ? 1 : WORLD.terrainCells;
  const terrainGeo = new THREE.PlaneGeometry(WORLD.terrainSize, WORLD.terrainSize, N, N).rotateX(-Math.PI / 2);
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array((N + 1) * (N + 1) * 3), 3));
  terrainGeo.setAttribute('aPoids', new THREE.BufferAttribute(new Float32Array((N + 1) * (N + 1) * 3), 3));
  const terrainBase = terrainGeo.attributes.position.array.slice();
  const terrain = new THREE.Mesh(terrainGeo, M.ground);
  if (!REEL) terrain.name = 'terrain'; // repéré par outils/defauts.js
  terrain.receiveShadow = true;
  terrain.frustumCulled = false;
  if (!REEL) scene.add(terrain);

  // Hauteur du sol (hors voie), utilisée aussi pour poser arbres et maisons
  const regions = createRegions({ scene, track, line, modeles: opts.modeles });
  // sol de décembre par classe : couleur, part de terre, de paille, de feuilles mortes (le reste est du pré)
  const SOLS = [];
  const sol1 = (c, hex, ...w) => { SOLS[c] = [new THREE.Color(hex), w]; };
  sol1(CLS.meadow, '#6a704b', 0, 0.15, 0); sol1(CLS.forest, '#5d4b38', 0.1, 0, 0.9); sol1(CLS.scrub, '#6f6747', 0.05, 0.6, 0.15);
  sol1(CLS.water, '#5c5b40', 0.2, 0.5, 0); sol1(CLS.residential, '#686e4a', 0.05, 0.1, 0.05); sol1(CLS.industrial, '#7d786c', 0.9, 0.05, 0);
  sol1(CLS.quarry, '#b3ab98', 1, 0, 0); sol1(CLS.spoil, '#4b463d', 0.8, 0.15, 0); sol1(CLS.wetland, '#776d4b', 0.1, 0.7, 0);
  sol1(CLS.orchard, '#6a704b', 0, 0.2, 0.1); sol1(CLS.cemetery, '#75755c', 0.4, 0.1, 0); sol1(CLS.road, '#5f5f5c', 1, 0, 0); sol1(CLS.rail, '#746e62', 0.8, 0.2, 0);
  sol1(CLS.farmland, '#6e6c4b', 0.1, 0.35, 0); SOLS[CLS.field] = SOLS[CLS.farmland];
  function updateTerrain(cx, cz) {
    const pos = terrainGeo.attributes.position.array;
    const col = terrainGeo.attributes.color.array, poi = terrainGeo.attributes.aPoids.array;
    for (let i = 0; i < pos.length; i += 3) {
      const x = terrainBase[i] + cx;
      const z = terrainBase[i + 2] + cz;
      pos[i] = x;
      pos[i + 1] = sol.noeud(Math.round(x / MAILLE), Math.round(z / MAILLE));
      pos[i + 2] = z;
      // parcelles agricoles (grandes cases bruitées) + nuances
      track.locate(x, z, LOC);
      const cl = track.landAt(LOC.u, LOC.lat);
      const [base, w] = SOLS[cl] || SOLS[CLS.field];
      col[i] = base.r; col[i + 1] = base.g; col[i + 2] = base.b;
      poi[i] = w[0]; poi[i + 1] = w[1]; poi[i + 2] = w[2];
    }
    terrainGeo.attributes.aPoids.needsUpdate = true;
    terrainGeo.attributes.position.needsUpdate = true;
    terrainGeo.attributes.color.needsUpdate = true;
    terrainGeo.computeVertexNormals();
  }

  // ---------- Arbres et maisons ----------
  const forest = createTreeImpostors(WORLD.maxTrees, { low: opts.low });
  scene.add(forest.mesh);
  // Bâtiments réels (OpenStreetMap), construits par batiments.js ; ici, ceux qu'on ne dessine pas
  const B = line.arr.buildings, horsPlan = new Uint8Array(B.length / 8);
  {
    const lm = line.landmarks.filter((l) => ['cathedral', 'belfry', 'cement'].includes(l.type));
    for (let i = 0; i < horsPlan.length; i++) {
      const [x, z, w, d, an] = B.subarray(i * 8 + 1, i * 8 + 6), r = Math.hypot(w, d) / 2;
      for (const l of lm) if (Math.hypot(x - l.x, z - l.z) < ({ cathedral: 75, cement: 80 }[l.type] || 30)) horsPlan[i] = 1;
      if (!B[i * 8 + 6]) { horsPlan[i] = 1; continue; } // retiré : pris dans un voisin
      // bâtiment posé sur une voie (hall de dépôt, abri de quai mal placé) : pas dessiné
      track.locate(x, z, LOC);
      if (Math.abs(LOC.lat) > 450 || (r < 13 && sol.distVoie(x, z) > r + 2.4)) continue;
      const c = Math.cos(an), s = Math.sin(an), n = Math.max(2, Math.ceil(w / 3)), m = Math.max(2, Math.ceil(d / 3));
      for (let a = 0; a <= n && !horsPlan[i]; a++) for (let b = 0; b <= m; b++) { const p = w * (a / n - 0.5), q = d * (b / m - 0.5); if (sol.distVoie(x + c * p - s * q, z + s * p + c * q) < 2) { horsPlan[i] = 1; break; } }
    }
  }

  // Canaux, étangs et rues sous les rails : creusés dans le terrain (creux.js)
  const creux = createCreux({ track, line, sol, scene, data: opts.eau, berge: REEL && (M.berge = matiereSol({ color: '#48482f', poids: [0.06, 0.35, 0.03], part: 0.4, side: THREE.DoubleSide })) });
  const ouvrages = createOuvrages({ scene, track, line, sol, voies, data: opts.eau, sous: opts.abords.sous, creux, herbe: M.bank });

  const decor = createDecor({ ambiance, scene, track, groundHeight, grass: M.bank, opts });
  let stationsForDecor = [];
  function nearStation(u) {
    for (const s of stationsForDecor) if (u > s - 280 && u < s + 60) return true;
    return false;
  }

  let campagne = null;
  let foret = null; // arbres réels, créés après les rues et les maisons
  function updateDecor(cx, cz, camU) {
    let nl = 0;
    const surQuai = (x, z) => { track.locate(x, z, LQ); return line.quais.some((q) => { const b = LQ.u > q.pts[0][0] - 2 && LQ.u < q.pts[q.pts.length - 1][0] + 2 && gares.bords(q, Math.min(q.pts[q.pts.length - 1][0], Math.max(q.pts[0][0], LQ.u))); return b && LQ.lat > b[0] - 1.2 && LQ.lat < b[1] + 1.2; }); };
    const dansGare = (x, z) => gares.batiments.some((b) => { const dx = x - b.x, dz = z - b.z, c = Math.cos(b.ang), s = Math.sin(b.ang); return Math.abs(dx * c + dz * s) < b.w / 2 + 1.5 && Math.abs(dz * c - dx * s) < b.d / 2 + 1.5; });
    const pose = (x, y, z, nom, h, tour, lum, ton, ampleur) => { if (nl < WORLD.maxTrees) forest.poser(nl++, x, y, z, nom, h, tour, lum, ton, ampleur); };
    const place = (x, z, m, v) => sol.distVoie(x, z) > v && !regions.blocked(x, z) && !abords.occupe(x, z) && !creux.occupe(x, z) && dansBat(x, z, m) < 0 && !surQuai(x, z) && !dansGare(x, z);
    foret ||= createForet({ line, bin: opts.arbresReels, track, sol, low: opts.low, libre: (x, z, h) => place(x, z, h < 4 ? 0.3 : 1, h < 3 ? 5.2 : 6.5) });
    campagne ||= createCampagne({ scene, champs, sol, track, low: opts.low, libre: (x, z) => place(x, z, 1.5, 7.5) });
    campagne.update(cx - 250 * F.fx, cz - 250 * F.fz);
    foret.poser(cx, cz, WORLD.treeRadius, WORLD.maxTrees - nl, pose);
    forest.commit(nl);
    forest.ombres(cx - 250 * F.fx, cz - 250 * F.fz, 130);
  }

  const LQ = { u: 0, lat: 0, d: 0 }, terrainVu = { x: 1e9, z: 1e9 };

  // ---------- Signaux lumineux (pool) ----------
  const lampGeo = new THREE.CircleGeometry(0.11, 16);
  const lueur = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), d = g.createRadialGradient(32, 32, 2, 32, 32, 32); d.addColorStop(0, '#fff'); d.addColorStop(0.3, 'rgba(255,255,255,0.45)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })(); // halo rond des feux
  const vcSignal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
  const signalPool = Array.from({ length: 5 }, () => {
    const g = new THREE.Group();
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5.2, 8).translate(0, 2.6, 0), M.steel);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.25, 0.25), M.signalHead);
    head.position.set(0, 5.6, 0);
    head.position.z = 0.1;
    const plate = new THREE.Mesh(merge([box(0.66, 1.62, 0.03, 0, 5.6, 0, '#dcdcd4'), box(0.58, 1.54, 0.04, 0, 5.6, -0.02, '#16181a'), ...[5.98, 5.6, 5.22].map((y) => box(0.26, 0.03, 0.22, 0, y + 0.14, -0.15, '#16181a')), box(0.5, 0.06, 0.6, 0, 4.5, 0.35, '#6d7378'), box(0.05, 4.6, 0.28, 0.2, 2.5, 0.2, '#6d7378')]), vcSignal);
    const ident = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36).rotateY(Math.PI), new THREE.MeshStandardMaterial({ roughness: 0.6 }));
    ident.position.set(0, 4.5, -0.11);
    g.add(mast, head, plate, ident);
    const lamps = {};
    [['green', '#2bff6a', 5.98], ['yellow', '#ffcf2b', 5.6], ['red', '#ff2b1f', 5.22]].forEach(([k, c, y]) => {
      const mat = new THREE.MeshBasicMaterial({ color: '#1a1a1a', fog: true });
      const l = new THREE.Mesh(lampGeo, mat);
      l.position.set(0, y, -0.13);
      l.rotation.y = Math.PI;
      // halo visible de loin
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: lueur, color: c, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      halo.position.set(0, y, -0.2);
      halo.scale.setScalar(0.9);
      g.add(l, halo);
      lamps[k] = { mat, halo, color: new THREE.Color(c) };
    });
    // la tête regarde vers le train (vers +z en repère local)
    g.rotation.order = 'YXZ';
    g.visible = false;
    scene.add(g);
    return { group: g, lamps, ident, ref: null };
  });

  const plaquesSignal = new Map();
  function plaqueSignal(nom) { // nom du signal en noir sur blanc
    if (!plaquesSignal.has(nom)) {
      const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'), [a, b] = nom.split('-');
      g.fillStyle = '#e9e9e2'; g.fillRect(0, 0, 96, 96); g.fillStyle = '#17181a'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `bold ${b ? 42 : 34}px Arial, sans-serif`; g.fillText(a, 48, b ? 30 : 50, 86); if (b) { g.font = 'bold 36px Arial, sans-serif'; g.fillText(b, 48, 70, 86); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; plaquesSignal.set(nom, t);
    }
    return plaquesSignal.get(nom);
  }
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

  // ---------- Gares réelles ----------
  const PLAT_BACK = 240;
  const PLAT_FRONT = 18;
  const gares = createGares({ scene, track, line, M, modeles: opts.modeles, voies, sol, opts });
  const dansBat = createEmprises(line.arr.buildings);
  const privees = new Map(); // voitures dans les allées : remplie par batiments.js, dessinée par abords.js
  const abords = createAbords({ ambiance, scene, track, line, data: opts.abords, sol, voies, decor, creux, pieds: gares.reseau, privees, dansBat, low: opts.low });
  creux.finir();
  NORD.value.set(-line.rot.fe, -line.rot.fn).normalize();
  const buildings = createBatiments({ scene, track, line, infos: opts.modeles.infos, toits: opts.modeles.toits, mat: opts.modeles.facades, sol, passe: horsPlan, occupe: (x, z) => abords.bloque(x, z) || creux.occupe(x, z), pave: abords.pave, dansBat, creuse: (x, z) => creux.occupe(x, z), places: privees, low: opts.low, portee: WORLD.buildAhead,
    boutique: createBoutiques(opts.commerces, opts.retour ? 1 : 0), signe: (S) => enseignes(S, (map) => lumineux(new THREE.MeshStandardMaterial({ map, roughness: 0.5 }), 1), opts.low) });
  const signalisation = createSignalisation({ scene, track, line, voies, data: opts.bord, gares, ambiance, low: opts.low });
  const tags = createTags({ scene, low: opts.low });
  const bord = createBord({ scene, track, line, voies, sol, creux, abords, pk: signalisation, ballast: M.ballast, low: opts.low });
  const herbe = REEL && createHerbe({ scene, renderer, sol, receveurs: [M.ground, M.formation, M.bank, M.berge, abords.talus], cacher: [forest.mesh, bord.herbes], fine: opts.qualite === 'ultra' });
  if (REEL) scene.remove(bord.herbes); // remplacées par l'herbe en volume
  const vie = REEL && createVie({ scene, track, sol, ambiance, portee: WORLD.fogFar });
  // poteaux (signaux, panneaux) : entre les deux voies, sinon à gauche, sinon à droite, jamais sur une autre voie
  const latPoteau = (u, marge = 1.85) => voies.libre(u, [-2.6, -2.9, -2.3, track.lat2(u) / 2, 2.6, 2.9, 2.2], marge) ?? -2.1 /* à gauche, côté de circulation */;

  // Place un objet à (u, latéral, hauteur), tourné face au train si `face`
  function place(obj, u, lat, y = 0, turn = 0) {
    track.frame(u, F);
    obj.position.set(F.x + F.rx * lat, y, F.z + F.rz * lat);
    obj.rotation.set(0, F.yaw + turn, 0);
  }

  // ---------- Objets 3D de quai (chargés après coup) ----------
  let props = null;
  const propMats = Array.from({ length: 48 }, () => new THREE.Matrix4());
  function setProps(models) {
    props = {
      horloge: propSet(scene, models.horloge, 10, { shadow: false }),
    };
    poserObjets(garesProches);
  }
  // aiguilles des horloges de quai : deux par horloge, à l'heure du jeu
  const aiguilles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.26, 0.01).translate(0, 0.12, 0), M.signalHead, 20);
  aiguilles.frustumCulled = false;
  aiguilles.count = 0;
  scene.add(aiguilles);
  let minuteVue = -1;
  function tourner(s) {
    const n = aiguilles.count / 2;
    const minute = Math.floor(s / 10); // pas de 10 s, comme une vraie horloge de gare
    if (!n || minute === minuteVue) return;
    minuteVue = minute;
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) {
      const a = -Math.PI * 2 * (k ? (s / 3600) % 1 : (s / 43200) % 1);
      tmpM.compose(tmpP.set(0, 0.35, 0.07 + k * 0.004), tmpQ.setFromAxisAngle(AXE_Z, a), tmpS.set(1, k ? 1 : 0.7, 1)).premultiply(horloges[i]);
      aiguilles.setMatrixAt(i * 2 + k, tmpM);
    }
    aiguilles.instanceMatrix.needsUpdate = true;
  }
  const AXE_Z = new THREE.Vector3(0, 0, 1);
  const horloges = Array.from({ length: 10 }, () => new THREE.Matrix4());
  let garesProches = [];
  function poserObjets(liste) {
    garesProches = liste;
    if (!props) return;
    for (const [nom, max] of [['horloge', 10]]) {
      let n = 0;
      for (const o of gares.objets) if (o.type === nom && liste.includes(o.gare) && n < max) {
        track.frame(o.u, F);
        tmpQ.setFromAxisAngle(UP, F.yaw + o.tour);
        propMats[n++].compose(tmpP.set(F.x + F.rx * o.l, H_QUAI + (nom === 'horloge' ? 3.25 : 0), F.z + F.rz * o.l), tmpQ, tmpS.set(1, 1, 1));
      }
      props[nom].set(propMats, n);
      if (nom === 'horloge') {
        for (let i = 0; i < n; i++) horloges[i].copy(propMats[i]);
        aiguilles.count = n * 2;
        minuteVue = -1;
      }
    }
  }

  // ---------- Heure et météo ----------
  // etat : heure, jour, pluie, brume, orage, mouille, flash, phares (voir ambiance.js)
  const cible = new THREE.Vector3();
  function eclairer(etat, dt, camU) {
    if (vie) vie.update(dt, camU, etat);
    track.frame(camU, F);
    ambiance.regler(etat, dt, camera, F, cible.set(F.x + F.fx * (OMB * 0.72 - 8), 0, F.z + F.fz * (OMB * 0.72 - 8)));
  }

  // ---------- Fenêtre glissante ----------
  let lastShift = -1e9;
  let lastTerrain = { x: 1e9, z: 1e9 };

  let lastRoute = null;
  function update(camU, route, clockSeconds, dt = 1 / 60, trainV = 0) {
    decor.update(Math.min(dt, 0.1), camU, route, trainV);
    abords.update(dt, camU, WORLD.ahead);
    creux.update(Math.min(dt, 0.1), camU, WORLD.buildAhead);
    ouvrages.update(camU, WORLD.ahead);
    if (route !== lastRoute) {
      lastRoute = route;
      regions.setRoute(route);
      stationsForDecor = (route.allStations || route.stations).map((s) => s.u);
      lastTerrain = { x: 1e9, z: 1e9 };
    }
    if (Math.abs(camU - lastShift) >= WORLD.shift) {
      lastShift = Math.floor(camU / WORLD.shift) * WORLD.shift;
      voies.update(lastShift);
      wagons.update(lastShift);
    }
    bord.update(camU, route);
    signalisation.update(camU);
    tags.update(F.x, F.z);
    buildings.update(camU);
    regions.update(Math.min(dt, 0.1), camU, lastShift - WORLD.behind, WORLD.behind + WORLD.ahead, false, groundHeight);
    track.frame(camU, F);
    const tx = Math.round((F.x + F.fx * WORLD.terrainSize * 0.3) / WORLD.terrainSnap) * WORLD.terrainSnap;
    const tz = Math.round((F.z + F.fz * WORLD.terrainSize * 0.3) / WORLD.terrainSnap) * WORLD.terrainSnap;
    champs.update(tx, tz);
    if (REEL) {
      const saut = Math.hypot(F.x - terrainVu.x, F.z - terrainVu.z) > 400;
      terrainVu.x = F.x; terrainVu.z = F.z;
      terrainPC.update(F.x + F.fx * 60, F.z + F.fz * 60, { tout: saut });
      photoSol.update(F.x + F.fx * 900, F.z + F.fz * 900, performance.now() / 1000);
    }
    if (tx !== lastTerrain.x || tz !== lastTerrain.z) {
      lastTerrain = { x: tx, z: tz };
      if (!REEL) updateTerrain(tx, tz);
      updateDecor(F.x + F.fx * 350, F.z + F.fz * 350, camU);
    }

    // Signaux visibles
    assignPool(signalPool, route.signals, camU, (view, sig) => {
      place(view.group, sig.u, latPoteau(sig.u), 0, Math.PI);
      view.ident.material.map = plaqueSignal(sig.ref || String.fromCharCode(65 + (Math.round(sig.u / 10) % 12)) + (100 + (Math.round(sig.u / 97) % 900)));
      view.ident.material.needsUpdate = true;
    });
    for (const v of signalPool) if (v.ref) {
      setAspect(v, v.ref.aspect);
      const d = v.ref.u - camU;
      if (d > 0 && v.lamps[v.ref.aspect]) { v.lamps[v.ref.aspect].halo.getWorldPosition(tmpP); ambiance.feu(tmpP.x, tmpP.y, tmpP.z, v.lamps[v.ref.aspect].color, d); }
    }
    // Panneaux de vitesse
    assignPool(speedPool, route.limits, camU, (view, lim) => {
      place(view.group, lim.u, latPoteau(lim.u, 1.97), 0, Math.PI);
      view.mat.map = speedSignTexture(lim.kmh);
      view.mat.needsUpdate = true;
    });
    const proches = gares.update(camU, WORLD.ahead + 250, clockSeconds, route);
    if (proches) poserObjets(proches);
    tourner(clockSeconds);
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

  return { terrainPC, photoSol, herbe, buildings, dansBat, update, pointAt, groundHeight, setProps, eclairer, ambiance, decor, regions, abords, creux, ouvrages, bord, signalisation, tags, gares, voies, wagons, sol, PLAT_BACK, PLAT_FRONT };
}
