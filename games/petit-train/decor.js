// Décor animé et ouvrages le long de la ligne : trains croisés sur la voie d'à côté, passages à niveau
// (barrières, feux, voitures qui attendent), ponts routiers, éoliennes, voitures garées.
// Tout est visuel : l'état du jeu n'en dépend pas. Aléatoire local à graine fixe (rendu reproductible).
import { THREE } from '@kit/three.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { asphaltTexture, barrierTexture } from './textures.js';
import { voiture, COULEURS } from './vehicules.js';

export const TRACK2 = 4.5; // entraxe de la 2e voie : à droite (en Belgique, les trains roulent à gauche)
export const SIDE2 = Math.sign(TRACK2);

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

// Boîte colorée (couleurs de sommets), transformée : briques de base des modèles fusionnés
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
export function box(w, h, d, x, y, z, color, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  g.deleteAttribute('uv');
  _q.setFromEuler(_e.set(rx, ry, rz));
  g.applyMatrix4(_m.compose(new THREE.Vector3(x, y, z), _q, new THREE.Vector3(1, 1, 1)));
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
export function cyl(rt, rb, h, x, y, z, color, seg = 8) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg).toNonIndexed();
  g.deleteAttribute('uv');
  g.translate(x, y, z);
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
export const merge = (list) => {
  const g = mergeGeometries(list);
  for (const l of list) l.dispose();
  return g;
};

// Voiture : longue selon x, roues au sol (y = 0)
export const carGeometry = () => voiture('berline');
export const CAR_COLORS = COULEURS;

export function createDecor({ scene, track, groundHeight, grass, opts = {} }) {
  const F = { x: 0, z: 0, fx: 0, fz: -1, rx: 1, rz: 0, yaw: 0 };
  const tmpM = new THREE.Matrix4();
  const tmpQ = new THREE.Quaternion();
  const tmpP = new THREE.Vector3();
  const tmpS = new THREE.Vector3(1, 1, 1);
  const UP = new THREE.Vector3(0, 1, 0);
  const tmpC = new THREE.Color();
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const vcMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1 });
  const vcMatMatte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  const concrete = new THREE.MeshStandardMaterial({ color: '#a9a69e', roughness: 0.95 });
  const embank = grass || new THREE.MeshStandardMaterial({ color: '#6f8a44', roughness: 1 });
  const asphaltTex = asphaltTexture();
  const asphalt = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const rnd = seeded(opts.seed ?? 7);

  // ---------- Train croisé (voie 2, sens inverse) ----------
  const CARS = 4;
  const CAR_L = 26.4;
  const TR = opts.modeles.train;
  // motrice à chaque bout (cabine vers l'extérieur), voitures au milieu
  const [motrices, voitures] = ['motrice', 'voiture'].map((nom) => {
    const m = new THREE.InstancedMesh(TR.geo[nom], TR.mat, CARS);
    m.frustumCulled = false;
    m.castShadow = !opts.low;
    m.receiveShadow = true;
    m.count = 0;
    scene.add(m);
    return m;
  });
  const traffic = { active: false, u: 0, v: 0, cars: 3, wait: opts.croise ? 0 : 25 + rnd() * 50, near: 1e9, horned: false, arret: null, portes: false, t: 0, vmax: 0 };
  // quai bordé par l'autre voie entre u0 et u1 : le train croisé s'y arrête
  function arretCroise(u0, u1, n) {
    let m = null;
    for (const q of track.line.quais) {
      const a = q.pts[0][0];
      const b = q.pts[q.pts.length - 1][0];
      const c = (a + b) / 2;
      if (b < u0 || a > u1 || (m && c > m.c)) continue;
      const p = q.pts[q.pts.length >> 1];
      const v = track.lat2(p[0]);
      if ((q.bords[0] && Math.abs(p[1] - v) < 2.3) || (q.bords[1] && Math.abs(p[2] - v) < 2.3)) m = { c, u: Math.max(a + 4, Math.min(b - 5 - n * CAR_L, Math.max(u0 + 40, c - (n * CAR_L) / 2))) };
    }
    return m;
  }
  function hide() { motrices.count = voitures.count = 0; traffic.near = 1e9; }
  function updateTraffic(dt, camU) {
    const T = traffic;
    if (!T.active) {
      T.wait -= dt;
      if (T.wait > 3 && arretCroise(camU - 60, camU + 700, 3)) T.wait = 3; // une gare approche : un train y vient en face
      if (T.wait <= 0) {
        // pas de croisement là où les deux sens partagent une voie (entrées de Mons et de Tournai)
        if (!track.voie2Libre(camU - 160, camU + (opts.croise ? 900 : 1850))) { T.wait = 4; return hide(); }
        T.active = true;
        T.cars = 2 + Math.floor(rnd() * 3);
        T.vmax = (100 + rnd() * 40) / 3.6;
        T.u = camU + (opts.croise ? 700 : 1650);
        T.arret = opts.croise === 2 ? null : arretCroise(camU - 60, T.u - 60, T.cars);
        T.t = 24 + rnd() * 18;
        T.portes = false;
        T.v = T.arret ? Math.min(T.vmax, Math.sqrt(1.4 * Math.max(1, T.u - T.arret.u))) : T.vmax;
        T.horned = false;
      }
    } else {
      if (T.arret) { // freinage, arrêt portes ouvertes, départ
        const d = T.u - T.arret.u;
        if (d > 0.4) T.v = Math.min(T.v, Math.max(0.5, Math.sqrt(1.4 * d)));
        else { T.v = 0; T.t -= dt; T.portes = T.t > 4 && T.t < 38; if (T.t <= 0) { T.arret = null; T.portes = false; } }
      } else if (T.v < T.vmax) T.v = Math.min(T.vmax, T.v + 0.65 * dt);
      T.u -= T.v * dt;
      if (T.u + T.cars * CAR_L < camU - 150 || T.u > camU + 2500) {
        T.active = false;
        T.portes = false;
        T.wait = opts.croise ? 0 : 40 + rnd() * 90;
      }
    }
    motrices.count = T.active ? 2 : 0;
    voitures.count = T.active ? T.cars - 2 : 0;
    T.near = 1e9;
    if (!T.active) return;
    const end = T.u + T.cars * CAR_L;
    T.near = camU < T.u ? T.u - camU : camU > end ? camU - end : 0;
    for (let i = 0; i < T.cars; i++) {
      const cu = T.u + (i + 0.5) * CAR_L;
      track.frame(cu, F);
      const l2 = track.lat2(cu);
      const cap = F.yaw - Math.atan((track.lat2(cu + 9) - track.lat2(cu - 9)) / 18);
      tmpQ.setFromAxisAngle(UP, cap + (i === 0 ? Math.PI : 0)); // il roule vers nous : la tête est la plus proche
      tmpP.set(F.x + F.rx * l2, 0, F.z + F.rz * l2);
      tmpM.compose(tmpP, tmpQ, tmpS.set(1, 1, 1));
      if (i === 0) motrices.setMatrixAt(0, tmpM);
      else if (i === T.cars - 1) motrices.setMatrixAt(1, tmpM);
      else voitures.setMatrixAt(i - 1, tmpM);
    }
    motrices.instanceMatrix.needsUpdate = true;
    voitures.instanceMatrix.needsUpdate = true;
  }

  // ---------- Ouvrages : positions (passages à niveau, ponts) selon les gares ----------
  let crossings = [];
  let bridges = [];
  const reel = { routes: [], ponts: null, faits: [] }; // abords.js : passages où la vraie rue est dessinée, vrais ponts routiers, ponts déjà construits
  function layout(route) {
    crossings = [];
    bridges = [];
    for (const v of crossPool) { v.ref = null; v.group.visible = false; }
    for (const v of bridgePool) { v.ref = null; v.group.visible = false; }
    const st = route.allStations || route.stations;
    if (!st.length) return;
    const r = seeded(1234 + Math.round(st[0].u));
    const real = track.line && track.line.crossings.length ? track.line.crossings : null;
    for (let i = 1; i < st.length; i++) {
      const a = st[i - 1].u + 350;
      const b = st[i].u - 650;
      if (b - a < 900) continue;
      const span = b - a;
      const c = a + span * (0.15 + r() * 0.3);
      let br = a + span * (0.6 + r() * 0.3);
      // les culées (-16 m et +11 m) ne doivent toucher aucune voie
      for (let k = 0; k < 40 && track.voies && track.voies(br).some((l) => l < -13 || l > 8); k++) br = a + span * 0.2 + ((br - a - span * 0.2 + 90) % (span * 0.75));
      if (!real) crossings.push({ u: c, ref: null });
      if (real ? !real.some((p) => Math.abs(p - br) < 500) : Math.abs(br - c) > 400) bridges.push({ u: br, ref: null });
    }
    if (reel.ponts) bridges = reel.ponts.filter((u) => !(track.voies && track.voies(u).some((l) => l < -13 || l > 8))).map((u) => ({ u, ref: null }));
    for (const u of (track.line && track.line.ponts) || []) { bridges = bridges.filter((b) => Math.abs(b.u - u) > 500); bridges.push({ u, ref: null }); }
    bridges.sort((p, q) => p.u - q.u);
    // passages à niveau réels (OpenStreetMap), même tout près des quais
    if (real) for (const u of real) if (!track.line.quais.some((q) => u > q.pts[0][0] - 4 && u < q.pts[q.pts.length - 1][0] + 4)) crossings.push({ u, ref: null, rue: reel.routes.some((v) => Math.abs(v - u) < 14) });
    crossings.sort((p, q) => p.u - q.u);
    // une campagne avant la première gare d'arrivée aussi
    for (const c of crossings) { c.cars = 1 + Math.floor(r() * 3); if (c.rue) c.cars = Math.min(c.cars, 2); }
    for (const v of crossPool) { v.ref = null; v.group.visible = false; }
    for (const v of bridgePool) { v.ref = null; v.group.visible = false; }
  }

  // Ruban de route perpendiculaire à la voie, en coordonnées monde. y(s) donné par la fonction hy.
  function roadStrip(mesh, u, s0, s1, width, hy, ds = 4) {
    track.frame(u, F);
    const n = Math.ceil((s1 - s0) / ds) + 1;
    const pos = new Float32Array(n * 2 * 3);
    const uv = new Float32Array(n * 2 * 2);
    const idx = [];
    for (let i = 0; i < n; i++) {
      const s = s0 + ((s1 - s0) * i) / (n - 1);
      for (let k = 0; k < 2; k++) {
        const t = (k ? 1 : -1) * width * 0.5;
        const x = F.x + F.rx * s + F.fx * t;
        const z = F.z + F.rz * s + F.fz * t;
        const j = (i * 2 + k) * 3;
        pos[j] = x;
        pos[j + 1] = hy(s, x, z);
        pos[j + 2] = z;
        uv[(i * 2 + k) * 2] = k;
        uv[(i * 2 + k) * 2 + 1] = s / 12;
      }
      if (i < n - 1) {
        const a = i * 2;
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    // face vers le haut quel que soit le sens de balayage
    if (g.attributes.normal.array[1] < 0) {
      for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
      g.setIndex(idx);
      g.computeVertexNormals();
    }
    mesh.geometry.dispose();
    mesh.geometry = g;
  }
  const lerp = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t));

  // ---------- Passages à niveau (pool de 2) ----------
  const ROAD_W = 6;
  const armGeo = new THREE.BoxGeometry(0.12, 0.12, 4.4).translate(0, 0, 2.3);
  const armMat = new THREE.MeshStandardMaterial({ map: barrierTexture(), roughness: 0.5 });
  {
    // la texture court le long de z : on fait tourner les UV des faces longues
    const uv = armGeo.attributes.uv;
    const p = armGeo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getZ(i) - 0.1) / 4.4, 0.5);
  }
  // supports (repère local : x = latéral, z = -avant), une approche = poteau + croix + feux + coffret
  function approachParts(s, t, face) {
    const z = -t;
    const parts = [
      cyl(0.07, 0.08, 3.4, s, 1.1, z, '#d9d9d6'),
      box(0.25, 0.45, 0.25, s, 2.9, z, '#1b1d1f'),
      box(0.5, 0.8, 0.5, s + face * 0.6, -0.1, z - Math.sign(t) * 0.9, '#c9c9c4'), // socle barrière
      box(0.3, 0.6, 0.3, s + face * 0.6, 0.55, z - Math.sign(t) * 0.9, '#d42a22'),
    ];
    // croix de Saint-André, face à la route
    for (const a of [Math.PI / 4, -Math.PI / 4]) {
      parts.push(box(0.04, 0.2, 1.3, s + face * 0.06, 3.4, z, '#d42a22', a));
      parts.push(box(0.05, 0.13, 1.2, s + face * 0.07, 3.4, z, '#f4f4f1', a));
    }
    // visières des feux
    for (const dz of [-0.3, 0.3]) parts.push(box(0.12, 0.34, 0.34, s + face * 0.12, 2.3, z + dz, '#111'));
    parts.push(box(0.06, 0.4, 1.0, s + face * 0.04, 2.3, z, '#111'));
    return parts;
  }
  const lampGeoA = [];
  const lampGeoB = [];
  function lampDisc(s, y, z, face) {
    const g = new THREE.CircleGeometry(0.11, 12).rotateY(face > 0 ? Math.PI / 2 : -Math.PI / 2);
    g.translate(s + face * 0.19, y, z);
    return g;
  }
  const APPROACH = [
    { s: -SIDE2 * 5.6, t: 3.9, face: -SIDE2 },
    { s: TRACK2 + SIDE2 * 5.6, t: -3.9, face: SIDE2 },
  ];
  for (const A of APPROACH) {
    lampGeoA.push(lampDisc(A.s, 2.3, -A.t - 0.3, A.face));
    lampGeoB.push(lampDisc(A.s, 2.3, -A.t + 0.3, A.face));
  }
  const staticCrossGeo = merge(APPROACH.flatMap((A) => approachParts(A.s, A.t, A.face)));
  const lampA = mergeGeometries(lampGeoA);
  const lampB = mergeGeometries(lampGeoB);
  const crossPool = Array.from({ length: 3 }, () => {
    const group = new THREE.Group();
    const local = new THREE.Group(); // suit le repère de la voie
    const stat = new THREE.Mesh(staticCrossGeo, vcMatMatte);
    const la = new THREE.MeshBasicMaterial({ color: '#2a0606' });
    const lb = new THREE.MeshBasicMaterial({ color: '#2a0606' });
    local.add(stat, new THREE.Mesh(lampA, la), new THREE.Mesh(lampB, lb));
    const arms = APPROACH.map((A) => {
      const pivot = new THREE.Group();
      pivot.rotation.order = 'YXZ';
      pivot.position.set(A.s + A.face * 0.6, 0.95, -A.t - Math.sign(A.t) * 0.9);
      pivot.rotation.y = A.t < 0 ? Math.PI : 0; // la lisse part vers le milieu de la route
      pivot.add(new THREE.Mesh(armGeo, armMat));
      local.add(pivot);
      return pivot;
    });
    const road = new THREE.Mesh(new THREE.BufferGeometry(), asphalt);
    road.receiveShadow = true;
    group.add(local, road);
    group.visible = false;
    scene.add(group);
    return { group, local, la, lb, arms, road, ref: null, k: 0, blink: 0 };
  });
  function crossingY(s, x, z) {
    const a = Math.abs(s - TRACK2 / 2);
    const gh = groundHeight(x, z) + 0.22;
    return a < 6.5 ? 0.715 : lerp(0.715, gh, (a - 6.5) / 9);
  }

  // Voitures : à l'arrêt devant les barrières + garées dans les villages (world les ajoute)
  const carGeo = carGeometry();
  const carMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.4 });
  const crossCars = new THREE.InstancedMesh(carGeo, carMat, 8);
  crossCars.frustumCulled = false;
  crossCars.count = 0;
  scene.add(crossCars);
  for (let i = 0; i < 8; i++) crossCars.setColorAt(i, tmpC.set(CAR_COLORS[i % CAR_COLORS.length]));

  // ---------- Ponts routiers (pool de 2) ----------
  const DECK_Y = 7.6;
  // repère local : x = le long de la route (latéral voie), z = le long de la voie
  const bridgeGeo = merge([
    box(28.6, 1.0, 10, -2.7, DECK_Y - 0.5, 0, '#8e8a82'), // tablier
    box(28.6, 1.0, 0.3, -2.7, DECK_Y + 0.5, 4.85, '#9a968e'), // parapets
    box(28.6, 1.0, 0.3, -2.7, DECK_Y + 0.5, -4.85, '#9a968e'),
    box(1.6, DECK_Y + 1.2, 9, 10.8, DECK_Y / 2 - 0.6, 0, '#86827a'), // culées
    box(1.6, DECK_Y + 1.2, 9, -16.2, DECK_Y / 2 - 0.6, 0, '#86827a'),
  ]);
  const bridgePool = Array.from({ length: 2 }, () => {
    const group = new THREE.Group();
    const deck = new THREE.Mesh(bridgeGeo, vcMatMatte);
    deck.castShadow = true;
    deck.receiveShadow = true;
    const road = new THREE.Mesh(new THREE.BufferGeometry(), asphalt);
    const bank = new THREE.Mesh(new THREE.BufferGeometry(), embank);
    bank.receiveShadow = true;
    group.add(deck, road, bank);
    group.visible = false;
    scene.add(group);
    return { group, deck, road, bank, ref: null };
  });
  // Talus des rampes d'accès : section trapézoïdale qui descend du tablier jusqu'au terrain
  function buildBank(view, u) {
    track.frame(u, F);
    const pos = [];
    const uvs = [];
    const idx = [];
    const prof = [-11, -4.2, 4.2, 11];
    const sides = [[-17, -150], [11.6, 150]];
    let base = 0;
    for (const [sA, sB] of sides) {
      const n = 30;
      for (let i = 0; i <= n; i++) {
        const s = sA + ((sB - sA) * i) / n;
        const top = rampY(s, F.x + F.rx * s, F.z + F.rz * s) - 0.25;
        for (let j = 0; j < 4; j++) {
          const t = prof[j];
          const x = F.x + F.rx * s + F.fx * t;
          const z = F.z + F.rz * s + F.fz * t;
          const g = groundHeight(x, z) - 0.6;
          pos.push(x, j === 0 || j === 3 ? g : Math.max(g, top), z);
          uvs.push(x * 0.12, z * 0.12);
        }
        if (i < n) for (let j = 0; j < 3; j++) {
          const a = base + i * 4 + j;
          idx.push(a, a + 4, a + 1, a + 1, a + 4, a + 5);
        }
      }
      base += (n + 1) * 4;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    view.bank.geometry.dispose();
    view.bank.geometry = g;
  }
  function rampY(s, x, z) {
    const gh = groundHeight(x, z) + 0.15;
    if (s > -17 && s < 11.6) return DECK_Y + 0.02;
    const a = s < 0 ? -17 - s : s - 11.6;
    const k = Math.min(1, a / 110);
    return Math.max(gh, lerp(DECK_Y + 0.02, gh, k * k * (3 - 2 * k)));
  }

  // ---------- Éoliennes (parcs au loin) ----------
  const TURB = 10;
  const white = new THREE.MeshStandardMaterial({ color: '#eef0f1', roughness: 0.5 });
  const towerGeo = mergeGeometries([
    new THREE.CylinderGeometry(1.3, 2.4, 84, 10).translate(0, 42, 0),
    new THREE.BoxGeometry(3.2, 3.4, 10).translate(0, 85.5, -1.5),
  ]);
  const blade = new THREE.BoxGeometry(1.6, 40, 0.35).translate(0, 21, 0);
  const rotorGeo = mergeGeometries([0, 1, 2].map((i) => blade.clone().rotateZ((i * Math.PI * 2) / 3)).concat([new THREE.SphereGeometry(1.4, 10, 8)]));
  const towers = new THREE.InstancedMesh(towerGeo, white, TURB);
  const rotors = new THREE.InstancedMesh(rotorGeo, white, TURB);
  for (const m of [towers, rotors]) {
    m.frustumCulled = false;
    m.count = 0;
    scene.add(m);
  }
  const turbList = [];
  const WIND_YAW = 0.9;
  function updateTurbines(camU, time) {
    let n = 0;
    const k0 = Math.floor((camU - 600) / 4200);
    for (let k = k0; k <= k0 + 1 && n < TURB; k++) {
      const r = seeded(9000 + k);
      if (r() < 0.25) continue; // pas de parc ici
      const side = r() < 0.5 ? -1 : 1;
      const lat = side * (420 + r() * 380);
      const cu = k * 4200 + 2100;
      const count = 3 + Math.floor(r() * 3);
      for (let i = 0; i < count && n < TURB; i++) {
        const u = cu + i * 230 + r() * 40;
        track.frame(u, F);
        const l = lat + side * (r() * 120 + (i % 2) * 90);
        const x = F.x + F.rx * l;
        const z = F.z + F.rz * l;
        const y = groundHeight(x, z) - 1;
        tmpQ.setFromAxisAngle(UP, WIND_YAW);
        tmpM.compose(tmpP.set(x, y, z), tmpQ, tmpS.set(1, 1, 1));
        towers.setMatrixAt(n, tmpM);
        // rotor : devant la nacelle, tourne autour de son axe (z local)
        const ph = r() * 6.28 + time * (1.3 + (i % 3) * 0.08);
        tmpQ.setFromEuler(_e.set(0, WIND_YAW, ph, 'YXZ'));
        tmpP.set(x + Math.sin(WIND_YAW) * 3.8, y + 85.5, z + Math.cos(WIND_YAW) * 3.8);
        tmpM.compose(tmpP, tmpQ, tmpS);
        rotors.setMatrixAt(n, tmpM);
        n++;
      }
    }
    towers.count = rotors.count = n;
    towers.instanceMatrix.needsUpdate = true;
    rotors.instanceMatrix.needsUpdate = true;
    turbList.length = n;
  }

  // ---------- Affectation des pools ----------
  function assign(pool, list, camU, setup) {
    for (const v of pool) {
      if (v.ref && (v.ref.u < camU - 250 || v.ref.u > camU + 1900 || !list.includes(v.ref))) {
        v.ref.view = null;
        v.ref = null;
        v.group.visible = false;
      }
    }
    for (const item of list) {
      if (item.u < camU - 250 || item.u > camU + 1800 || item.view) continue;
      const free = pool.find((v) => !v.ref);
      if (!free) break;
      free.ref = item;
      item.view = free;
      free.group.visible = true;
      setup(free, item);
    }
  }
  function setupCrossing(view, c) {
    track.frame(c.u, F);
    view.local.position.set(F.x, 0, F.z);
    view.local.rotation.set(0, F.yaw, 0);
    view.road.visible = !c.rue;
    if (!c.rue) roadStrip(view.road, c.u, -150, 150, ROAD_W, crossingY, 3);
    view.k = 0;
  }
  function setupBridge(view, b) {
    track.frame(b.u, F);
    view.deck.position.set(F.x, 0, F.z);
    view.deck.rotation.set(0, F.yaw, 0);
    roadStrip(view.road, b.u, -150, 150, ROAD_W, rampY, 3);
    buildBank(view, b.u);
  }

  let lastRoute = null;
  let time = 0;
  // dt : pas d'affichage ; camU : position de la cabine ; trainV : vitesse du train (m/s)
  function update(dt, camU, route, trainV) {
    time += dt;
    if (route !== lastRoute) {
      lastRoute = route;
      layout(route);
    }
    updateTraffic(dt, camU);
    assign(crossPool, crossings, camU, setupCrossing);
    assign(bridgePool, bridges, camU, setupBridge);
    // passages à niveau : fermés quand un train approche (le nôtre ou celui d'en face)
    let nc = 0;
    for (const v of crossPool) {
      if (!v.ref) continue;
      const c = v.ref;
      // fermeture calculée d'après l'heure d'arrivée du train (sans état : fiable même après un saut)
      const d = c.u - camU;
      const eta = d >= 0 ? d / Math.max(3, trainV) : 0;
      let k = d >= -15 ? (eta < 30 ? Math.min(1, (30 - eta) / 8) : 0) : Math.max(0, 1 + (d + 15) / 40);
      const T = traffic;
      if (T.active) {
        const back = T.u + T.cars * CAR_L; // arrière du train d'en face
        if (T.u >= c.u) k = Math.max(k, Math.min(1, (30 - (T.u - c.u) / T.v) / 8));
        else if (back > c.u - 40) k = Math.max(k, back > c.u ? 1 : 1 + (back - c.u) / 40);
      }
      v.k = Math.max(0, k);
      const lit = v.k > 0;
      v.blink += dt;
      const on = Math.floor(v.blink * 1.6) % 2 === 0;
      v.la.color.set(lit && on ? '#ff2a1a' : '#2a0606');
      v.lb.color.set(lit && !on ? '#ff2a1a' : '#2a0606');
      // la lisse descend quelques secondes après les feux
      const a = Math.min(1, Math.max(0, (v.k - 0.35) / 0.65));
      const ease = a * a * (3 - 2 * a);
      for (const p of v.arms) p.rotation.x = -Math.PI / 2 * (1 - ease);
      // voitures en attente : une file de chaque côté pendant la fermeture
      if (v.k > 0.3) {
        track.frame(c.u, F);
        for (const A of APPROACH) {
          const side = A.face;
          for (let i = 0; i < c.cars && nc < 8; i++) {
            const s = A.s + side * (5 + i * 6.2);
            const t = side * 1.6; // voie de droite de la route
            const x = F.x + F.rx * s + F.fx * t;
            const z = F.z + F.rz * s + F.fz * t;
            tmpQ.setFromAxisAngle(UP, F.yaw + (side > 0 ? Math.PI : 0));
            tmpM.compose(tmpP.set(x, crossingY(s, x, z) - 0.02, z), tmpQ, tmpS.set(1, 1, 1));
            crossCars.setMatrixAt(nc++, tmpM);
          }
        }
      }
    }
    crossCars.count = nc;
    if (nc) crossCars.instanceMatrix.needsUpdate = true;
    updateTurbines(camU, time);
  }

  // Zones sans arbres ni maisons (routes) : renvoie vrai si (u, latéral) est sur une route
  function onRoad(u) {
    for (const c of crossings) if (Math.abs(u - c.u) < 9) return true;
    for (const b of bridges) if (Math.abs(u - b.u) < 16) return true;
    for (const b of reel.faits) if (Math.abs(u - b) < 12) return true;
    return false;
  }

  // Passage à niveau le plus proche devant (m), pour la sonnerie
  function nextCrossing(camU) {
    let best = 1e9;
    for (const c of crossings) {
      const d = c.u - camU;
      if (d > -12 && d < best) best = d;
    }
    return best;
  }

  const reels = (o) => { Object.assign(reel, o); if (lastRoute) layout(lastRoute); };
  return { reels, yPassage: (s, gh) => { const a = Math.abs(s - TRACK2 / 2); return a < 6.5 ? 0.715 : lerp(0.715, gh, (a - 6.5) / 9); }, hautPont: DECK_Y, talus: embank, update, onRoad, nextCrossing, traffic, list: (k) => (k === 'pont' ? bridges : crossings), layout: (r) => { lastRoute = r; layout(r); }, ZERO };
}
