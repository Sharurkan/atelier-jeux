// Décor animé et ouvrages le long de la ligne : trains croisés sur la voie d'à côté, passages à niveau
// (barrières, feux, voitures qui attendent), ponts routiers, éoliennes, voitures garées.
// Tout est visuel : l'état du jeu n'en dépend pas. Aléatoire local à graine fixe (rendu reproductible).
import { THREE } from '@kit/three.js';
import { flaques } from './ambiance.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { barrierTexture } from './textures.js';
import { voiture, COULEURS, matiereVehicule } from './vehicules.js';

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
export const carGeometry = (low) => voiture('berline', low);
export const CAR_COLORS = COULEURS;

export function createDecor({ ambiance, scene, track, groundHeight, grass, opts = {} }) {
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
  const embank = grass || new THREE.MeshStandardMaterial({ color: '#6f8a44', roughness: 1 });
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
    m.userData.roulant = true;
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
  const reel = { croisements: [], faits: [] }; // abords.js : passages où la vraie rue est dessinée, vrais ponts routiers
  function layout(route) {
    crossings = [];
    for (const v of crossPool) { v.ref = null; v.group.visible = false; }
    const st = route.allStations || route.stations;
    if (!st.length) return;
    // passages à niveau réels (OpenStreetMap), même tout près des quais
    for (const u of track.line.crossings) if (!track.line.quais.some((q) => u > q.pts[0][0] - 4 && u < q.pts[q.pts.length - 1][0] + 4)) { const cr = reel.croisements.find((c) => c.u === u); if (cr) crossings.push({ u, ref: null, cr }); }
    crossings.sort((p, q) => p.u - q.u);
    for (const v of crossPool) { v.ref = null; v.group.visible = false; }
  }

  // ---------- Passages à niveau (pool de 2) ----------
  const armGeo = new THREE.BoxGeometry(0.12, 0.12, 4.4).translate(0, 0, 2.3);
  const armMat = new THREE.MeshStandardMaterial({ map: barrierTexture(), roughness: 0.5 });
  {
    // la texture court le long de z : on fait tourner les UV des faces longues
    const uv = armGeo.attributes.uv;
    const p = armGeo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getZ(i) - 0.1) / 4.4, 0.5);
  }
  // une approche, repère local : x = le long de la rue, vers l'extérieur ; z = la gauche du conducteur qui arrive ; origine = poteau, à sa droite
  const PIED = 0.5; // m : la barrière est un peu plus loin de la rue que le poteau
  const lampDisc = (y, z) => new THREE.CircleGeometry(0.11, 12).rotateY(Math.PI / 2).translate(0.19, y, z);
  const staticCrossGeo = (() => {
    const parts = [
      cyl(0.07, 0.08, 4.2, 0, 1.5, 0, '#d9d9d6'),
      box(0.5, 1.2, 0.5, 0.6, -0.3, -PIED, '#c9c9c4'), // socle barrière
      box(0.3, 0.6, 0.3, 0.6, 0.55, -PIED, '#d42a22'),
    ];
    for (const a of [Math.PI / 4, -Math.PI / 4]) parts.push(box(0.04, 0.2, 1.3, 0.1, 3.3, 0, '#d42a22', a), box(0.05, 0.13, 1.2, 0.11, 3.3, 0, '#f4f4f1', a)); // croix de Saint-André, face à la route
    for (const dz of [-0.3, 0.3]) parts.push(box(0.12, 0.34, 0.34, 0.12, 2.3, dz, '#111')); // visières des feux
    parts.push(box(0.06, 0.4, 1, 0.04, 2.3, 0, '#111'));
    return merge(parts);
  })();
  const lampA = lampDisc(2.3, -0.3), lampB = lampDisc(2.3, 0.3);
  const crossPool = Array.from({ length: 4 }, () => {
    const group = new THREE.Group();
    const la = new THREE.MeshBasicMaterial({ color: '#2a0606' });
    const lb = new THREE.MeshBasicMaterial({ color: '#2a0606' });
    const cotes = [1, -1].map(() => {
      const g = new THREE.Group(), lisse = new THREE.Group();
      lisse.rotation.order = 'YXZ';
      lisse.position.set(0.6, 0.95, -PIED);
      lisse.add(new THREE.Mesh(armGeo, armMat));
      g.add(new THREE.Mesh(staticCrossGeo, vcMatMatte), new THREE.Mesh(lampA, la), new THREE.Mesh(lampB, lb), lisse);
      group.add(g);
      return g;
    });
    const arms = cotes.map((g) => g.children[3]);
    group.visible = false;
    scene.add(group);
    return { group, cotes, la, lb, arms, ref: null, k: 0, blink: 0 };
  });
  const DECK_Y = 8.3; // dessus des ponts routiers réels (abords.js) : le dessous passe au-dessus de la caténaire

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
    const cr = c.cr;
    [0, 1].forEach((i) => { // barrière et feux de chaque côté, à droite du conducteur qui arrive
      const { o: O, x: X, z: Z } = cr.cotes[i], x = X + O[1] * cr.bout, z = Z - O[0] * cr.bout, g = view.cotes[i];
      g.position.set(x, Math.max(cr.y(x, z) ?? -1e9, groundHeight(x, z)) - 0.08, z);
      g.rotation.y = Math.atan2(-O[1], O[0]);
      view.arms[i].scale.z = (cr.bout + PIED - cr.cotes[i].dedans) / 4.4;
    });
    view.k = 0;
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
    if (traffic.active && ambiance.lampes > 0.02 && traffic.u > camU - 5) { // phares du train d'en face
      track.frame(traffic.u, F);
      const l = track.lat2(traffic.u), p = 1.2 + 1.6 * ambiance.nuit;
      for (const [s, y, t] of [[-0.85, 1.75, p], [0.85, 1.75, p], [0, 3.75, p * 0.7]]) ambiance.mobile(F.x + F.rx * (l + s) - F.fx * 0.3, y, F.z + F.rz * (l + s) - F.fz * 0.3, 1, 0.96, 0.86, t);
    }
    assign(crossPool, crossings, camU, setupCrossing);
    // passages à niveau : fermés quand un train approche (le nôtre ou celui d'en face)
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
    }
    updateTurbines(camU, time);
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

  // fermeture (0 à 1) du passage à niveau à l'abscisse u
  const ferme = (u) => { for (const v of crossPool) if (v.ref && Math.abs(v.ref.u - u) < 14) return v.k; return 0; };
  const reels = (o) => { Object.assign(reel, o); if (lastRoute) layout(lastRoute); };
  return { reels, ferme, hautPont: DECK_Y, talus: embank, update, nextCrossing, traffic, list: (k) => (k === 'pont' ? reel.faits.map((u) => ({ u })) : crossings), layout: (r) => { lastRoute = r; layout(r); }, ZERO };
}
