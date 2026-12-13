// Paysages de la ligne Mons – Tournai, tronçon par tronçon :
// Borinage (terrils, chevalements), canal Nimy-Blaton et étangs d'Harchies, campagne, carrières et cimenterie
// d'Antoing, l'Escaut, et les repères : gare de Mons (passerelle blanche), beffroi de Mons, cathédrale de Tournai.
// Le relief, l'eau, les bois et les bâtiments sont réels (OpenStreetMap, SRTM : voir track.js et world.js) ;
// ce module place les repères (cathédrale, beffroi, passerelle, cheminées, chevalements) à leurs vraies positions.
import { THREE } from '@kit/three.js';
import { box, merge } from './decor.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function bargeGeometry() {
  return merge([
    box(6.4, 2.2, 36, 0, 0.5, 0, '#22262b'), // coque (x = largeur, z = longueur)
    box(6.6, 0.25, 36.2, 0, 1.65, 0, '#a0332a'), // liston
    box(6.0, 1.4, 25, 0, 2.2, 3, '#3e4a3c'), // bâches de cale
    box(5.0, 2.6, 5.2, 0, 3.0, -14.5, '#efefea'), // timonerie
    box(5.4, 0.3, 5.6, 0, 4.4, -14.5, '#2b3036'),
    box(4.8, 0.7, 0.1, 0, 3.6, -11.85, '#2c3a46'),
  ]);
}

export function createRegions({ scene, track, line, modeles }) {
  const tmpM = new THREE.Matrix4();
  const tmpQ = new THREE.Quaternion();
  const tmpP = new THREE.Vector3();
  const ONE = new THREE.Vector3(1, 1, 1);
  const tmpS = new THREE.Vector3(1, 1, 1);
  const UP = new THREE.Vector3(0, 1, 0);
  const F = { x: 0, z: 0, fx: 0, fz: -1, rx: 1, rz: 0, yaw: 0 };
  const vcShiny = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.15 });
  const water = new THREE.MeshStandardMaterial({ color: '#14232a', roughness: 0.28, metalness: 0.0, envMapIntensity: 0.45, side: THREE.DoubleSide });

  let zones = []; // { u0, u1, zone }
  let terrils = [];
  let hills = [];
  let ponds = [];
  let pits = [];
  let ways = [];
  let sites = [];
  const tmpColor = new THREE.Color();
  const COL = { terril: new THREE.Color('#3e3c36'), pit: new THREE.Color('#d6d2c4'), bank: new THREE.Color('#5d6f3c') };

  function setRoute(route) {
    const S = route.allStations || route.stations;
    zones = [];
    terrils = []; hills = []; ponds = []; pits = []; ways = []; sites = [];
    if (!S.length) return;
    for (let i = 0; i < S.length; i++) zones.push({ u0: i ? S[i].u : -1e9, u1: i < S.length - 1 ? S[i + 1].u : 1e9, zone: S[i].zone || 'campagne' });
    const first = S[0];
    const last = S[S.length - 1];
    // Repères réels (positions OpenStreetMap) : cathédrale de Tournai, beffroi de Mons, passerelle de la gare de Mons,
    // cheminées et puits de mine (chevalements) proches de la ligne
    const east = Math.atan2(line.rot.fe, line.rot.fn); // cap de l'est dans le repère du jeu
    for (const l of line.landmarks) {
      if (l.type === 'footbridge') { sites.push({ type: 'footbridge', u: l.u, lat: 0, yaw: 0 }); continue; }
      const s = { type: l.type, u: l.u, x: l.x, z: l.z, yaw: l.type === 'cathedral' ? east : 0.4, scale: l.type === 'chimney' ? l.h / 45 : 1 };
      if (l.type === 'cement') { track.frame(l.u, F); s.yaw = F.yaw + Math.PI / 2; } // silos le long de la voie
      if (models[s.type]) sites.push(s);
    }
    // faubourgs de Tournai : la ville commence avant la gare
    if (line.sens === 'retour') zones.push({ u0: -1e9, u1: first.u + 2300, zone: 'ville' });
    else zones.push({ u0: last.u - 2300, u1: 1e9, zone: 'ville' });
    const r = seeded(4242);
    zones.sort((a, b) => b.u0 - a.u0);
    // barges sur les voies d'eau
    barges.forEach((b, i) => {
      b.way = ways.length ? ways[i % ways.length] : null;
      b.phase = r();
      b.v = (r() < 0.5 ? -1 : 1) * (2 + r() * 1.5);
      b.side = (r() < 0.5 ? -1 : 1) * 0.18;
    });
    lastWater = -1e9;
  }

  function zoneAt(u) {
    for (const z of zones) if (u >= z.u0 && u < z.u1) return z.zone; // trié : la zone la plus récente d'abord
    return 'campagne';
  }

  // Modifie la hauteur du terrain h au point (x, z)
  function shape(x, z, h) {
    return h;
  }
  // Couleur de terrain particulière (terrils, carrières, berges) ou null
  function tint() {
    return null;
  }
  // Pas d'arbres ni de maisons ici (r : aléa 0..1 de l'emplacement, pour laisser quelques bouleaux sur les terrils)
  function blocked(x, z) {
    for (const s of sites) {
      if (s.x === undefined) continue;
      const R = s.type === 'cathedral' ? 80 : s.type === 'cement' ? 85 : s.type === 'belfry' ? 30 : 12;
      if (Math.abs(x - s.x) < R && Math.abs(z - s.z) < R) return true;
    }
    return false;
  }
  // ---------- Eau : rubans (voies d'eau) et disques (étangs) ----------
  const WATER_STEP = 8;
  const WATER_N = 260;
  function makeWaterMesh() {
    const pos = new Float32Array(WATER_N * 2 * 3);
    const idx = [];
    for (let i = 0; i < WATER_N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    const nrm = new Float32Array(WATER_N * 2 * 3);
    for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1;
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, water);
    m.frustumCulled = false;
    m.receiveShadow = true;
    m.visible = false;
    scene.add(m);
    return m;
  }
  const wayMeshes = [makeWaterMesh(), makeWaterMesh()];
  const pondMesh = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), water, 16);
  pondMesh.frustumCulled = false;
  pondMesh.count = 0;
  scene.add(pondMesh);
  let lastWater = -1e9;
  function updateWater(u0, len) {
    ways.forEach((w, k) => {
      const m = wayMeshes[k];
      if (!m) return;
      const a = Math.max(u0, w.u0);
      const b = Math.min(u0 + len, w.u1);
      if (b <= a) { m.visible = false; return; }
      m.visible = true;
      const pos = m.geometry.attributes.position.array;
      const n = Math.min(WATER_N, Math.ceil((b - a) / WATER_STEP) + 1);
      for (let i = 0; i < WATER_N; i++) {
        const u = a + Math.min(i, n - 1) * ((b - a) / Math.max(1, n - 1));
        track.frame(u, F);
        const c = w.lat(u);
        for (let s = 0; s < 2; s++) {
          const l = c + (s ? -1 : 1) * w.w / 2;
          const j = (i * 2 + s) * 3;
          pos[j] = F.x + F.rx * l;
          pos[j + 1] = w.y;
          pos[j + 2] = F.z + F.rz * l;
        }
      }
      m.geometry.attributes.position.needsUpdate = true;
    });
    for (let k = ways.length; k < wayMeshes.length; k++) wayMeshes[k].visible = false;
    let n = 0;
    for (const p of ponds) {
      if (p.u < u0 - 200 || p.u > u0 + len + 200 || n >= 16) continue;
      track.frame(p.u, F);
      tmpP.set(F.x + F.rx * p.lat, -2.0, F.z + F.rz * p.lat);
      pondMesh.setMatrixAt(n++, tmpM.compose(tmpP, tmpQ.identity(), new THREE.Vector3(p.R, 1, p.R * 0.8)));
    }
    pondMesh.count = n;
    pondMesh.instanceMatrix.needsUpdate = true;
  }

  // ---------- Péniches ----------
  const barges = Array.from({ length: 6 }, () => ({ way: null, phase: 0, v: 2, side: 0 }));
  const bargeMesh = new THREE.InstancedMesh(bargeGeometry(), vcShiny, barges.length);
  bargeMesh.frustumCulled = false;
  bargeMesh.count = 0;
  scene.add(bargeMesh);
  function updateBarges(camU, time) {
    let n = 0;
    for (const b of barges) {
      const w = b.way;
      if (!w) continue;
      const L = w.u1 - w.u0 - 200;
      if (L < 200) continue;
      let p = (b.phase * L + time * b.v) % L;
      if (p < 0) p += L;
      const u = w.u0 + 100 + p;
      if (u < camU - 300 || u > camU + 1800) continue;
      track.frame(u, F);
      const l = w.lat(u) + b.side * w.w;
      tmpQ.setFromAxisAngle(UP, F.yaw + (b.v > 0 ? Math.PI : 0));
      tmpP.set(F.x + F.rx * l, w.y - 0.6, F.z + F.rz * l);
      bargeMesh.setMatrixAt(n++, tmpM.compose(tmpP, tmpQ, ONE));
    }
    bargeMesh.count = n;
    if (n) bargeMesh.instanceMatrix.needsUpdate = true;
  }

  // ---------- Repères (chargés une fois, placés quand on s'en approche) ----------
  const G = modeles.monuments.geo;
  const models = {
    cathedral: { geo: G.cathedrale, max: 1, range: 5200 },
    belfry: { geo: G.beffroi, max: 1, range: 4500 },
    footbridge: { geo: G.passerelle, max: 1, range: 1600 },
    headframe: { geo: G.chevalement, max: 6, range: 3200 },
    cement: { geo: G.cimenterie, max: 2, range: 2800 },
    chimney: { geo: G.cheminee, max: 8, range: 3600 },
  };
  for (const k of Object.keys(models)) {
    const M = models[k];
    M.mesh = new THREE.InstancedMesh(M.geo, modeles.monuments.mat, M.max);
    M.mesh.frustumCulled = false;
    M.mesh.count = 0;
    M.mesh.castShadow = k !== 'cathedral' && k !== 'belfry';
    M.mesh.receiveShadow = true;
    scene.add(M.mesh);
  }
  function updateSites(camU, groundHeight) {
    for (const k of Object.keys(models)) models[k].n = 0;
    for (const s of sites) {
      const M = models[s.type];
      if (s.u < camU - 400 || s.u > camU + M.range || M.n >= M.max) continue;
      track.frame(s.u, F);
      const x = s.x !== undefined ? s.x : F.x + F.rx * s.lat;
      const z = s.z !== undefined ? s.z : F.z + F.rz * s.lat;
      const y = s.type === 'footbridge' ? 0 : groundHeight(x, z) - 0.5;
      tmpQ.setFromAxisAngle(UP, (s.x !== undefined ? 0 : F.yaw) + s.yaw);
      const sc = s.scale || 1;
      if (s.type === 'chimney') tmpS.set(1, sc, 1);
      else tmpS.set(sc, sc, sc);
      M.mesh.setMatrixAt(M.n++, tmpM.compose(tmpP.set(x, y, z), tmpQ, tmpS));
    }
    for (const k of Object.keys(models)) {
      const M = models[k];
      M.mesh.count = M.n;
      M.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  let time = 0;
  // shifted : le monde vient de recaler sa fenêtre (u0 = début de la fenêtre, len = longueur)
  function update(dt, camU, u0, len, shifted, groundHeight) {
    time += dt;
    if (shifted || Math.abs(u0 - lastWater) > 1) {
      lastWater = u0;
      updateWater(u0, len);
      updateSites(camU, groundHeight);
    }
    updateBarges(camU, time);
  }

  // Berges : appelle cb(u, latéral) tous les step m le long des voies d'eau (pour planter des peupliers)
  function banks(uA, uB, step, cb) {
    for (const w of ways) {
      const a = Math.max(uA, w.u0);
      const b = Math.min(uB, w.u1);
      for (let u = Math.ceil(a / step) * step; u < b; u += step) {
        const c = w.lat(u);
        cb(u, c - w.w / 2 - 7);
        cb(u, c + w.w / 2 + 7);
      }
    }
  }

  // Matériau des grands repères : brouillard atténué (on les voit de loin, comme en vrai)
  for (const k of ['cathedral', 'belfry']) {
    const m = modeles.monuments.mat.clone();
    m.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', `#ifdef USE_FOG
        float fogF = smoothstep( fogNear, fogFar * 2.2, vFogDepth ) * 0.8;
        gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogF );
      #endif`);
    };
    models[k].mesh.material = m;
  }

  return { setRoute, zoneAt, shape, tint, blocked, banks, update };
}
