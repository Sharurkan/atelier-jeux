// Paysages de la ligne Mons – Tournai, tronçon par tronçon :
// Borinage (terrils, chevalements), canal Nimy-Blaton et étangs d'Harchies, campagne, carrières et cimenterie
// d'Antoing, l'Escaut, et les repères : gare de Mons (passerelle blanche), beffroi de Mons, cathédrale de Tournai.
// Le relief, l'eau, les bois et les bâtiments sont réels (OpenStreetMap, SRTM : voir track.js et world.js) ;
// ce module place les repères (cathédrale, beffroi, passerelle, cheminées, chevalements) à leurs vraies positions.
import { THREE } from '@kit/three.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, merge } from './decor.js';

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
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;

// Géométrie colorée (couleurs de sommets) à partir d'une géométrie quelconque
function paint(g, color) {
  g = g.index ? g.toNonIndexed() : g;
  if (g.attributes.uv) g.deleteAttribute('uv');
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
const spire = (r, h, x, y, z, color) => paint(new THREE.ConeGeometry(r, h, 4).rotateY(Math.PI / 4).translate(x, y + h / 2, z), color);
// Toit à deux pans (faîte selon x), posé en y
function gable(len, w, h, x, y, z, color) {
  const s = Math.hypot(w / 2, h);
  const a = Math.atan2(h, w / 2);
  return merge([
    box(len, 0.5, s, x, y + h / 2, z - w / 4, color, a),
    box(len, 0.5, s, x, y + h / 2, z + w / 4, color, -a),
  ]);
}

// ---------- Modèles des repères (repère local : x = long du bâtiment, y = haut) ----------
const STONE = '#8f8a7e';
const SLATE = '#434a54';
function cathedralGeometry() {
  const p = [
    box(72, 24, 22, -44, 12, 0, STONE), gable(72, 22, 9, -44, 24, 0, SLATE), // nef romane
    box(24, 27, 64, 0, 13.5, 0, STONE), gable(64, 24, 10, 0, 27, 0, SLATE).rotateY(Math.PI / 2), // transept
    box(52, 33, 28, 38, 16.5, 0, '#9a958a'), gable(52, 28, 11, 38, 33, 0, SLATE), // chœur gothique
    paint(new THREE.CylinderGeometry(14, 14, 33, 12, 1, false, 0, Math.PI).rotateY(-Math.PI / 2).translate(64, 16.5, 0), '#9a958a'),
  ];
  // quatre clochers aux angles du transept + tour lanterne au centre
  for (const [x, z] of [[-13, -21], [13, -21], [-13, 21], [13, 21]]) {
    p.push(box(11, 58, 11, x, 29, z, STONE), spire(8.4, 26, x, 58, z, SLATE));
    for (const y of [20, 34, 46]) p.push(box(11.4, 0.8, 11.4, x, y, z, '#77736a'));
  }
  p.push(box(16, 60, 16, 0, 30, 0, STONE), spire(11.5, 25, 0, 60, 0, SLATE));
  // contreforts du chœur
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) p.push(box(2.2, 26, 3, 18 + i * 10, 13, s * 15, '#86817a'));
  return merge(p);
}
function belfryGeometry() {
  return merge([
    box(15, 40, 15, 0, 20, 0, '#9b917e'),
    box(16, 1.2, 16, 0, 40, 0, '#857c6b'),
    box(12, 18, 12, 0, 49.5, 0, '#a39985'),
    box(13, 1, 13, 0, 58.8, 0, '#857c6b'),
    cyl(5.6, 6.2, 12, 0, 65, 0, '#a39985', 8),
    paint(new THREE.SphereGeometry(6.4, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 71, 0), '#55705e'), // dôme en cuivre
    cyl(1.8, 2.2, 6, 0, 79, 0, '#55705e', 8),
    paint(new THREE.SphereGeometry(2.4, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 82, 0), '#55705e'),
    cyl(0.25, 0.25, 4, 0, 86, 0, '#2f3a32', 6),
    // quatre clochetons d'angle
    ...[[-5, -5], [5, -5], [-5, 5], [5, 5]].flatMap(([x, z]) => [cyl(1.2, 1.2, 5, x, 61.5, z, '#a39985', 6), paint(new THREE.SphereGeometry(1.4, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, 64, z), '#55705e')]),
  ]);
}
// Passerelle blanche de la gare de Mons (x = en travers des voies, z = le long de la voie)
function footbridgeGeometry() {
  const W = '#f3f3f0';
  const p = [
    box(64, 1.4, 11, -3, 9.2, 0, W), // tablier
    box(64, 2.6, 0.3, -3, 11.2, 5.4, '#9fb6c2'), // vitrages
    box(64, 2.6, 0.3, -3, 11.2, -5.4, '#9fb6c2'),
  ];
  // côtes blanches en arc au-dessus de la galerie
  for (let i = 0; i <= 14; i++) {
    const x = -34 + i * 4.4;
    const n = 7;
    for (let k = 0; k < n; k++) {
      const a0 = Math.PI * (k / n);
      const a1 = Math.PI * ((k + 1) / n);
      const z0 = Math.cos(a0) * 6.2;
      const z1 = Math.cos(a1) * 6.2;
      const y0 = 10 + Math.sin(a0) * 6.5;
      const y1 = 10 + Math.sin(a1) * 6.5;
      const len = Math.hypot(z1 - z0, y1 - y0);
      p.push(box(0.45, 0.5, len, x, (y0 + y1) / 2, (z0 + z1) / 2, W, -Math.atan2(y1 - y0, z1 - z0)));
    }
  }
  // poteaux en V hors des voies
  for (const x of [-30, -16, 12, 26]) for (const s of [-1, 1]) p.push(box(0.6, 9.6, 0.6, x + s * 1.2, 4.6, 0, W, 0, 0, s * 0.14));
  // escaliers vers les quais
  p.push(box(3, 0.6, 16, 10.5, 5, 9, '#d8d8d4', -0.55));
  return merge(p);
}
function headframeGeometry() {
  const R = '#5c2b21';
  const p = [];
  const H = 32;
  for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) p.push(box(0.6, H, 0.6, x * 0.75, H / 2, z * 0.75, R, z * 0.03, 0, -x * 0.03));
  for (let y = 4; y < H; y += 5) p.push(box(5.2, 0.35, 0.35, 0, y, -2.3, R), box(5.2, 0.35, 0.35, 0, y, 2.3, R), box(0.35, 0.35, 5.2, -2.3, y, 0, R), box(0.35, 0.35, 5.2, 2.3, y, 0, R));
  p.push(box(7, 1.2, 7, 0, H, 0, R));
  for (const z of [-1.2, 1.2]) p.push(paint(new THREE.TorusGeometry(3.4, 0.25, 6, 18).translate(0, H + 3.4, z), '#3b2a24'));
  // jambe de force inclinée
  p.push(box(0.9, 38, 0.9, 13, 16, 0, R, 0, 0, 0.62), box(0.9, 38, 0.9, 13, 16, 3, R, 0, 0, 0.62));
  // bâtiment des machines en brique
  p.push(box(16, 10, 12, 24, 5, 0, '#8a4a36'), gable(16, 12, 4, 24, 10, 0, '#5b4038'));
  return merge(p);
}
function cementGeometry() {
  const C = '#bdb9ae';
  const p = [];
  for (let i = 0; i < 4; i++) p.push(cyl(6, 6, 38, -30 + i * 13, 19, -22, '#c8c4ba', 14), cyl(6.2, 6.2, 1.5, -30 + i * 13, 38.5, -22, '#a29e94', 14));
  p.push(box(18, 64, 18, 20, 32, 0, C), box(20, 3, 20, 20, 64, 0, '#a6a297'));
  p.push(cyl(2.4, 3.4, 108, 42, 54, -18, '#d6d3cb', 10), cyl(2.45, 2.45, 6, 42, 104, -18, '#b8332a', 10));
  p.push(paint(new THREE.CylinderGeometry(2.8, 2.8, 72, 10).rotateZ(Math.PI / 2 - 0.05).translate(-14, 5, 14), '#7d7a73'));
  p.push(box(96, 18, 28, -10, 9, 34, '#9c998f'), gable(96, 28, 5, -10, 18, 34, '#7f7c74'));
  p.push(box(70, 1.6, 2.4, -35, 20, -8, '#8a877f', 0, 0.3, 0.42));
  return merge(p);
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

// Cheminée d'usine en brique : hauteur 1 (mise à l'échelle), base 3.2 m
function chimneyGeometry() {
  const g = new THREE.CylinderGeometry(1.0, 1.6, 1, 14, 1).translate(0, 0.5, 0);
  return paint(g, '#8a4a36');
}

export function createRegions({ scene, track, line }) {
  const tmpM = new THREE.Matrix4();
  const tmpQ = new THREE.Quaternion();
  const tmpP = new THREE.Vector3();
  const ONE = new THREE.Vector3(1, 1, 1);
  const tmpS = new THREE.Vector3(1, 1, 1);
  const UP = new THREE.Vector3(0, 1, 0);
  const F = { x: 0, z: 0, fx: 0, fz: -1, rx: 1, rz: 0, yaw: 0 };
  const vc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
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
      const s = { type: l.type, u: l.u, x: l.x, z: l.z, yaw: l.type === 'cathedral' ? east : 0.4, scale: l.type === 'chimney' ? l.h : l.type === 'cathedral' ? 1.15 : 1 };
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
      const R = s.type === 'cathedral' ? 80 : s.type === 'belfry' ? 30 : 12;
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
  const models = {
    cathedral: { geo: cathedralGeometry(), mat: vc, max: 1, range: 5200 },
    belfry: { geo: belfryGeometry(), mat: vc, max: 1, range: 4500 },
    footbridge: { geo: footbridgeGeometry(), mat: vcShiny, max: 1, range: 1600 },
    headframe: { geo: headframeGeometry(), mat: vc, max: 6, range: 3200 },
    cement: { geo: cementGeometry(), mat: vc, max: 2, range: 2400 },
    chimney: { geo: chimneyGeometry(), mat: vc, max: 8, range: 3600 },
  };
  for (const k of Object.keys(models)) {
    const M = models[k];
    M.mesh = new THREE.InstancedMesh(M.geo, M.mat, M.max);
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
    const m = vc.clone();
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
