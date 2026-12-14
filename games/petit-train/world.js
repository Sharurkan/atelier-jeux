// Monde extérieur : ciel, relief, voie (ballast, rails, traverses), caténaire, signaux, panneaux, gares, arbres, maisons.
// Les éléments longs sont « balayés » le long du tracé dans une fenêtre qui suit le train (buffers réutilisés).
import { THREE } from '@kit/three.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { createTreeImpostors, ESSENCES } from './trees.js';
import { propSet } from './props.js';
import { createDecor } from './decor.js';
import { createAbords } from './abords.js';
import { createSol, hash2, vnoise, MAILLE, plancher } from './sol.js';
import { createCreux } from './creux.js';
import { createOuvrages } from './ouvrages.js';
import { createVoies } from './voies.js';
import { createBord } from './bord.js';
import { createGares } from './gares.js';
import { createWagons } from './wagons.js';
import { createRegions } from './regions.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  platformEdgeTexture, speedSignTexture, pbrMaterial, facadeTexture,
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
  maxHouses: 4200, // bâtiments réels affichés (tablette : voir opts.low)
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

  // ---------- Sol commun et voies réelles ----------
  const sol = createSol(track, line);
  const groundHeight = sol.hauteur;
  const voies = createVoies({ scene, track, line, M, opts, avant: WORLD.ahead });
  track.voies = voies.coupe;
  const wagons = createWagons({ scene, line, track, voies, opts });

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
      pos[i + 1] = sol.noeud(Math.round(x / MAILLE), Math.round(z / MAILLE));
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
      // bâtiment posé sur une voie (hall de dépôt, abri de quai mal placé) : pas dessiné
      const [x, z, w, d, an] = B.subarray(i * 8 + 1, i * 8 + 6), r = Math.hypot(w, d) / 2;
      if (Math.abs(LOC.lat) > 450 || (r < 13 && sol.distVoie(x, z) > r + 2.4)) continue;
      const c = Math.cos(an), s = Math.sin(an), n = Math.max(2, Math.ceil(w / 3)), m = Math.max(2, Math.ceil(d / 3));
      for (let a = 0; a <= n && !skip[i]; a++) for (let b = 0; b <= m; b++) { const p = w * (a / n - 0.5), q = d * (b / m - 0.5); if (sol.distVoie(x + c * p - s * q, z + s * p + c * q) < 2) { skip[i] = 1; break; } }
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
      m.castShadow = false; // ombres : volumes simples des bâtiments proches (ombres)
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
    // soubassement : du plancher jusqu'au point le plus bas du terrain
    const cotes = box.clone(); // sans dessus ni dessous
    cotes.setIndex([...box.index.array].filter((_, i) => i < 12 || i >= 24));
    const ombres = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), 260);
    ombres.frustumCulled = false;
    ombres.castShadow = true;
    scene.add(ombres);
    const socles = new THREE.InstancedMesh(cotes, new THREE.MeshStandardMaterial({ color: '#77736b', roughness: 0.95 }), MAXB);
    socles.frustumCulled = false;
    socles.receiveShadow = true;
    scene.add(socles);
    const mm = [0, 0];
    function update(camU) {
      let ns = 0;
      let no = 0;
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
          const x = B[i * 8 + 1];
          const z = B[i * 8 + 2];
          const w = B[i * 8 + 3];
          const dep = B[i * 8 + 4];
          const kf = B[i * 8 + 7];
          const kind = Math.floor(kf);
          const hh = B[i * 8 + 6];
          tmpQ.setFromAxisAngle(UP, -B[i * 8 + 5]);
          sol.sous(x, z, w, dep, B[i * 8 + 5], mm);
          const y = plancher(mm);
          if (y - mm[0] > 0.12 && (!opts.low || al < 130)) socles.setMatrixAt(ns++, tmpM.compose(tmpP.set(x, mm[0] - 0.3, z), tmpQ, tmpS.set(w + 0.16, y - mm[0] + 0.32, dep + 0.16)));
          if (al < 75 && no < 260 && B[i * 8] < camU + 230) ombres.setMatrixAt(no++, tmpM.compose(tmpP.set(x, y, z), tmpQ, tmpS.set(w - 0.6, hh + 0.6, dep - 0.6)));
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
      socles.count = ns;
      ombres.count = no;
      ombres.instanceMatrix.needsUpdate = true;
      socles.instanceMatrix.needsUpdate = true;
      walls.count = n.w; halls.count = n.h; caps.count = n.c; facades.count = n.f;
      for (const m of maisons) if (m.instanceColor) m.instanceColor.needsUpdate = true;
      for (const m of all) m.instanceMatrix.needsUpdate = true;
    }
    return { update, count: () => n.w + n.h + n.m };
  })();

  // Canaux, étangs et rues sous les rails : creusés dans le terrain (creux.js)
  const creux = createCreux({ track, line, sol, scene, data: opts.eau });
  const ouvrages = createOuvrages({ scene, track, line, sol, voies, data: opts.eau, sous: opts.abords.sous, creux, herbe: M.bank });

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
    const reels = abords.arbres(); // arbres réels des abords de la gare
    for (let i = 0; i < reels.length && nl < WORLD.maxTrees; i += 2) {
      const x = reels[i], z = reels[i + 1], h = hash2(Math.round(x), Math.round(z));
      forest.set(nl++, x, groundHeight(x, z), z, forest.pick(ESSENCES.feuillu, h), h * 0.6, h * 40, 0.95 + h * 0.1);
    }
    bord.buissons(camU, (u, l) => TREE_DENS[track.landAt(u, l)] ?? 0.02, (x, y, z, ess, t, rot, lum) => { if (nl < WORLD.maxTrees) forest.set(nl++, x, y, z, ess, t, rot, lum); });
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const h = hash2(gx, gz);
        const x = (gx + hash2(gz, gx + 9)) * C;
        const z = (gz + hash2(gx + 3, gz - 5)) * C;
        track.locate(x, z, LOC);
        const u = LOC.u;
        const d = LOC.d;
        if (u < camU - 150 || d < 12 || sol.distVoie(x, z) < 9 || decor.onRoad(u) || regions.blocked(x, z) || abords.occupe(x, z) || creux.occupe(x, z)) continue;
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
  const lueur = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), d = g.createRadialGradient(32, 32, 2, 32, 32, 32); d.addColorStop(0, '#fff'); d.addColorStop(0.3, 'rgba(255,255,255,0.45)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })(); // halo rond des feux
  const signalPool = Array.from({ length: 5 }, () => {
    const g = new THREE.Group();
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5.2, 8).translate(0, 2.6, 0), M.steel);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.25, 0.25), M.signalHead);
    head.position.set(0, 5.6, 0);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.4, 0.02), M.signalHead);
    plate.position.set(0, 5.6, 0.14);
    g.add(mast, head, plate);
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

  // ---------- Gares réelles ----------
  const PLAT_BACK = 240;
  const PLAT_FRONT = 18;
  const gares = createGares({ scene, track, line, M, modeles: opts.modeles, voies, sol, opts });
  const abords = createAbords({ scene, track, line, data: opts.abords, sol, voies, decor, creux, pieds: gares.reseau, low: opts.low });
  creux.finir();
  const bord = createBord({ scene, track, line, voies, sol, creux, abords, low: opts.low });
  // poteaux (signaux, panneaux) : entre les deux voies, sinon à gauche, sinon à droite, jamais sur une autre voie
  const latPoteau = (u, marge = 1.85) => voies.libre(u, [track.lat2(u) / 2, -2.5, 2.5, -2.8, 2.8, -2.2, 2.2], marge) ?? -2.1;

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
        propMats[n++].compose(tmpP.set(F.x + F.rx * o.l, 1.45 + (nom === 'horloge' ? 3.25 : 0), F.z + F.rz * o.l), tmpQ, tmpS.set(1, 1, 1));
      }
      props[nom].set(propMats, n);
      if (nom === 'horloge') {
        for (let i = 0; i < n; i++) horloges[i].copy(propMats[i]);
        aiguilles.count = n * 2;
        minuteVue = -1;
      }
    }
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
    regions.update(Math.min(dt, 0.1), camU, lastShift - WORLD.behind, WORLD.behind + WORLD.ahead, false, groundHeight);
    track.frame(camU, F);
    const tx = Math.round((F.x + F.fx * WORLD.terrainSize * 0.3) / WORLD.terrainSnap) * WORLD.terrainSnap;
    const tz = Math.round((F.z + F.fz * WORLD.terrainSize * 0.3) / WORLD.terrainSnap) * WORLD.terrainSnap;
    if (tx !== lastTerrain.x || tz !== lastTerrain.z) {
      lastTerrain = { x: tx, z: tz };
      updateTerrain(tx, tz);
      updateDecor(F.x + F.fx * 350, F.z + F.fz * 350, camU);
      buildings.update(camU);
    }

    // Signaux visibles
    assignPool(signalPool, route.signals, camU, (view, sig) => {
      place(view.group, sig.u, latPoteau(sig.u), 0, Math.PI);
    });
    for (const v of signalPool) if (v.ref) setAspect(v, v.ref.aspect);
    // Panneaux de vitesse
    assignPool(speedPool, route.limits, camU, (view, lim) => {
      place(view.group, lim.u, latPoteau(lim.u, 1.97), 0, Math.PI);
      view.mat.map = speedSignTexture(lim.kmh);
      view.mat.needsUpdate = true;
    });
    const proches = gares.update(camU, WORLD.ahead + 250, clockSeconds, route);
    if (proches) poserObjets(proches);
    tourner(clockSeconds);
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

  return { update, pointAt, groundHeight, setProps, setWeather, decor, regions, abords, creux, ouvrages, bord, gares, voies, wagons, sol, PLAT_BACK, PLAT_FRONT };
}
