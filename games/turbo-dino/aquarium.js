// Vie du bassin de l'aquarium : algues qui ondulent, coraux, bancs de poissons, bulles,
// et un mosasaure géant qui nage à côté du joueur, derrière la vitre, tout le long du tunnel.
import { THREE } from '@kit/three.js';
import { paint, mergeGeometries } from './models.js';
import { makeDino } from './dinos.js';
import { createSpiralMosa, SPIRAL } from './mosaspiral.js';
import { damp } from '@kit/index.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** Géométrie d'un modèle (toutes ses pièces, sauf celles nommées dans skip), posée au sol, hauteur 1, couleur par pièce. */
function modelGeometry(gltf, skip = [], tint = null) {
  const parts = [];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (!o.isMesh || skip.some((s) => o.name.includes(s) || o.material?.name?.includes(s))) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    const c = new THREE.Color(tint ?? o.material.color ?? '#ffffff');
    parts.push(paint(g.index ? g.toNonIndexed() : g, c));
  });
  const g = mergeGeometries(parts);
  g.computeBoundingBox();
  const b = g.boundingBox, h = b.max.y - b.min.y;
  g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2).scale(1 / h, 1 / h, 1 / h);
  g.computeVertexNormals();
  return g;
}

export function createAquarium({ scene, track, look, rng, mosaModel, algaeGltf, coralGltf }) {
  const aq = track.aquarium;
  if (!aq) return { update() {}, render() {} };
  const N = track.N, side = aq.side, len = (track.aqEnd - track.aqStart + N) % N;
  const out = track.wallAt + 0.8;
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3();
  const UP = THREE.Object3D.DEFAULT_UP;
  const uTime = { value: 0 };
  const tmpC = new THREE.Color();
  // une instance (géométrie + matrice) entre-t-elle dans le tuyau ? (quelques sommets testés)
  const tv = new THREE.Vector3();
  const hitsTube = (geo, mat) => {
    const pa = geo.attributes.position, step = Math.max(1, Math.floor(pa.count / 160));
    for (let k = 0; k < pa.count; k += step) {
      tv.fromBufferAttribute(pa, k).applyMatrix4(mat);
      const nr = track.nearest(tv.x, tv.z);
      if (!track.aqua[nr.i] || track.dryTube[nr.i]) continue;
      if (tv.y > track.hill[nr.i] - 0.2 && tv.y < track.hill[nr.i] + track.tunnelH + 0.5 && nr.d < out + 0.4) return true;
    }
    return false;
  };
  /** Pose l'instance ; si elle touche le tuyau, elle rétrécit (3 essais) puis disparaît. */
  const placeSafe = (m, k, pos, q, sc) => {
    for (let t = 0; t < 4; t++) {
      tmpM.compose(pos, q, sc);
      if (!hitsTube(m.geometry, tmpM)) { m.setMatrixAt(k, tmpM); return; }
      sc.multiplyScalar(0.7);
    }
    m.setMatrixAt(k, tmpM.makeScale(0, 0, 0));
  };

  /** Un point au hasard dans l'eau du bassin, de part et d'autre du tunnel. */
  const spot = (margin = 1.5) => {
    const i = (track.aqStart + 2 + Math.floor(rng.range(0, len - 4))) % N;
    const outerSide = rng.chance(0.75); // le côté extérieur est bien plus large
    const lat = outerSide ? rng.range(out + margin, aq.outer - margin) : -rng.range(out + margin, aq.inner - margin);
    const x = track.cx[i] + track.nx[i] * lat * side, z = track.cz[i] + track.nz[i] * lat * side;
    return { i, x, z, y: track.lakeFloor(x, z) };
  };
  const sway = (mat, amount) => {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uTime;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23;
          transformed.x += sin(uTime * 1.3 + ph) * position.y * ${amount.toFixed(2)};
          transformed.z += cos(uTime * 1.1 + ph) * position.y * ${(amount * 0.6).toFixed(2)};`);
    };
    return mat;
  };

  // ---------- Algues (1 draw call, ondulent dans le shader) ----------
  {
    const geo = algaeGltf ? modelGeometry(algaeGltf, [], look.seaweed) : mergeGeometries([
      paint(new THREE.BoxGeometry(0.5, 1, 0.12, 1, 5).translate(0, 0.5, 0), look.seaweed),
      paint(new THREE.BoxGeometry(0.35, 0.8, 0.1, 1, 4).translate(0.3, 0.4, 0.2).rotateY(1.2), look.seaweed2),
    ]);
    const n = 180;
    const m = new THREE.InstancedMesh(geo, sway(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 0.12), n);
    for (let k = 0; k < n; k++) {
      let p = spot();
      if (k % 5 === 0) { // (sous la route de verre : elles restent sous la dalle)
        const i = (track.aqStart + 4 + Math.floor(rng.range(0, len - 8))) % N, lat = rng.range(-track.wallAt, track.wallAt);
        const x = track.cx[i] + track.nx[i] * lat, z = track.cz[i] + track.nz[i] * lat;
        p = { i, x, z, y: Math.min(track.lakeFloor(x, z), track.hill[i] - 11) };
      }
      const roof = k % 5 === 0 ? track.hill[p.i] - 8.5 : aq.surface - 1;
      const h = Math.max(0.01, Math.min(rng.range(2.5, 8), roof - p.y)); // (jamais au-dessus de l'eau ni à travers la route)
      tmpQ.setFromAxisAngle(UP, rng.range(0, Math.PI * 2));
      let w = h * rng.range(0.7, 1.1);
      if (k % 5 !== 0) {
        // (les lames s'écartent d'environ la moitié de la largeur : elles ne doivent pas entrer dans le tuyau)
        const room = track.nearest(p.x, p.z).d - out - 0.6;
        if (room < 0.4) { m.setMatrixAt(k, tmpM.makeScale(0, 0, 0)); continue; }
        w = Math.min(w, room * 2 / 0.95);
      }
      placeSafe(m, k, tmpV.set(p.x, p.y - 0.2, p.z), tmpQ, tmpS.set(w, h, w));
      m.setColorAt(k, tmpC.set(k % 3 ? look.seaweed : look.seaweed2));
    }
    m.computeBoundingSphere();
    scene.add(m);
  }
  // ---------- Coraux et rochers ----------
  {
    const geo = coralGltf ? modelGeometry(coralGltf, ['planes'], '#ffffff') : mergeGeometries([
      paint(new THREE.DodecahedronGeometry(1, 0).scale(1.2, 0.7, 1), '#ffffff'),
      paint(new THREE.ConeGeometry(0.3, 1.6, 5).translate(0.4, 1, 0.2), '#ffffff'),
      paint(new THREE.ConeGeometry(0.25, 1.3, 5).translate(-0.5, 0.8, -0.1), '#ffffff'),
    ]);
    const n = coralGltf ? 90 : 0; // (coraux : modèle libre « Coral Piece », sans son panneau de fond)
    const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, n));
    m.count = n;
    const cols = [look.coral, look.coral2, look.coral3, look.coral4];
    const c = new THREE.Color();
    for (let k = 0; k < n; k++) {
      const p = spot();
      const s = Math.max(0.01, Math.min(rng.range(1.5, 3.6), aq.surface - 1 - p.y, (track.nearest(p.x, p.z).d - out - 0.6) * 1.4));
      tmpQ.setFromAxisAngle(UP, rng.range(0, Math.PI * 2));
      placeSafe(m, k, tmpV.set(p.x, p.y - 0.2, p.z), tmpQ, tmpS.setScalar(s));
      m.setColorAt(k, c.set(cols[k % cols.length]));
    }
    m.computeBoundingSphere();
    scene.add(m);
  }

  // ---------- Bancs de poissons (1 draw call) ----------
  const SCHOOLS = 0, PER = 18; // (petits poissons argentés en plus des bancs de sealife.js)
  const fishGeo = mergeGeometries([
    paint(new THREE.SphereGeometry(0.5, 7, 5).scale(0.35, 0.6, 1.1), '#ffffff'),
    paint(new THREE.ConeGeometry(0.35, 0.6, 4).rotateX(Math.PI / 2).translate(0, 0, -0.75), '#ffffff'),
  ]);
  const fish = new THREE.InstancedMesh(fishGeo, new THREE.MeshLambertMaterial({ vertexColors: true }), SCHOOLS * PER);
  fish.frustumCulled = false;
  scene.add(fish);
  const schools = [];
  {
    const cols = [look.candyB, look.accentFish, look.coral, '#ffffff', look.coral2, look.accentFish, look.candyB, look.coral, '#ffffff'];
    const c = new THREE.Color();
    for (let s = 0; s < SCHOOLS; s++) {
      const outerSide = s % 3 !== 2;
      schools.push({
        lat: outerSide ? rng.range(out + 4, aq.outer - 4) : -rng.range(out + 2.5, aq.inner - 2),
        y: rng.range(1.5, 5.5), speed: rng.range(0.05, 0.11), phase: rng.range(0, 6.3), size: rng.range(0.7, 1.4),
        offs: Array.from({ length: PER }, () => [rng.range(-3, 3), rng.range(-1.5, 1.5), rng.range(-4, 4), rng.range(0, 6.3)]),
      });
      for (let k = 0; k < PER; k++) fish.setColorAt(s * PER + k, c.set(cols[s]));
    }
  }

  // ---------- Bulles (1 draw call) ----------
  const BUB = 70;
  const bubbles = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.18, 1),
    new THREE.MeshLambertMaterial({ color: '#e8fbff', emissive: '#bfefff', emissiveIntensity: 0.4, transparent: true, opacity: 0.7 }),
    BUB,
  );
  bubbles.frustumCulled = false;
  scene.add(bubbles);
  const bub = Array.from({ length: BUB }, () => {
    const p = spot(2);
    return { x: p.x, z: p.z, y0: p.y, y: p.y + rng.range(0, 6), v: rng.range(1.2, 2.6), s: rng.range(0.6, 1.8) };
  });

  // ---------- Méduses (transparentes, qui pulsent et dérivent vers le haut) ----------
  const JELLY = 0; // (remplacées par les méduses de sealife.js)
  const jellyGeo = mergeGeometries([
    paint(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), look.jelly),
    ...Array.from({ length: 6 }, (_, k) => {
      const a = (k / 6) * Math.PI * 2;
      return paint(new THREE.CylinderGeometry(0.05, 0.02, 2.2, 3).translate(Math.cos(a) * 0.55, -1.1, Math.sin(a) * 0.55), look.jelly);
    }),
  ]);
  const jellyMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide });
  // pulsation dans le shader : la cloche se resserre et s'ouvre, les filaments ondulent
  jellyMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float ph = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.3;
        float pulse = 0.85 + 0.15 * sin(uTime * 2.5 + ph);
        if (position.y > -0.05) transformed.xz *= pulse;
        else transformed.x += sin(uTime * 2.0 + position.y * 2.0 + ph) * 0.15 * -position.y;`);
  };
  const jellyMesh = new THREE.InstancedMesh(jellyGeo, jellyMat, JELLY);
  jellyMesh.frustumCulled = false;
  scene.add(jellyMesh);
  const jellies = Array.from({ length: JELLY }, () => {
    const p = spot(3);
    return { x: p.x, z: p.z, y0: p.y + 2, y: rng.range(p.y + 2, aq.surface - 2.5), v: rng.range(0.3, 0.8), s: rng.range(0.6, 1.4) };
  });

  // ---------- Pieuvres posées sur le fond (tentacules qui ondulent) ----------
  const OCTO = 0; // (remplacées par les pieuvres de sealife.js)
  const octoParts = [paint(new THREE.SphereGeometry(1, 12, 8).scale(1, 1.25, 1).translate(0, 1.9, 0), look.octopus)];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const pts = [];
    for (let s = 0; s <= 6; s++) {
      const t = s / 6, r = 0.6 + t * 2.4;
      pts.push(new THREE.Vector3(Math.cos(a) * r, 1.2 - t * 1.0 + Math.sin(t * Math.PI) * 0.4 * (t > 0.7 ? 1 : 0), Math.sin(a) * r));
    }
    octoParts.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.22, 5).toNonIndexed(), look.octopus));
  }
  octoParts.push(paint(new THREE.SphereGeometry(0.18, 6, 4).translate(0.45, 2.1, 0.75), '#1a1410'));
  octoParts.push(paint(new THREE.SphereGeometry(0.18, 6, 4).translate(-0.45, 2.1, 0.75), '#1a1410'));
  const octoMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  octoMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float rr = length(position.xz);
        float ph = atan(position.z, position.x) * 3.0 + instanceMatrix[3].x;
        if (position.y < 1.3) transformed.y += sin(uTime * 1.8 + ph + rr) * 0.25 * rr * 0.4;
        else transformed *= 1.0 + 0.04 * sin(uTime * 1.2 + instanceMatrix[3].z);`);
  };
  const octoMesh = new THREE.InstancedMesh(mergeGeometries(octoParts), octoMat, OCTO);
  for (let k = 0; k < OCTO; k++) {
    const p = spot(4);
    const s = rng.range(0.7, 1.3);
    tmpQ.setFromAxisAngle(UP, rng.range(0, Math.PI * 2));
    octoMesh.setMatrixAt(k, tmpM.compose(tmpV.set(p.x, p.y - 0.2, p.z), tmpQ, tmpS.setScalar(s)));
  }
  octoMesh.computeBoundingSphere();
  scene.add(octoMesh);

  // ---------- Raies manta qui planent (battement des ailes dans le shader) ----------
  const RAYS = 0; // (remplacées par les raies de sealife.js)
  const rayShape = new THREE.Shape();
  rayShape.moveTo(0, 1.6);
  rayShape.quadraticCurveTo(1.2, 0.6, 2.8, -0.3);
  rayShape.quadraticCurveTo(1.2, -0.6, 0.25, -1.2);
  rayShape.lineTo(0.08, -3.6);
  rayShape.lineTo(-0.08, -3.6);
  rayShape.lineTo(-0.25, -1.2);
  rayShape.quadraticCurveTo(-1.2, -0.6, -2.8, -0.3);
  rayShape.quadraticCurveTo(-1.2, 0.6, 0, 1.6);
  const rayGeo = paint(new THREE.ShapeGeometry(rayShape, 6).rotateX(-Math.PI / 2), look.ray);
  const rayMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  rayMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position);\ntransformed.y += sin(uTime * 2.2 + instanceMatrix[3].x * 0.2) * 0.5 * abs(position.x) * abs(position.x) * 0.35;');
  };
  const rayMesh = new THREE.InstancedMesh(rayGeo, rayMat, RAYS);
  rayMesh.frustumCulled = false;
  scene.add(rayMesh);
  const rays = Array.from({ length: RAYS }, (_, k) => ({ lat: (k % 2 ? 22 : 30) + rng.range(-2, 2), y: rng.range(2, 6), speed: rng.range(0.04, 0.07) * (k % 2 ? 1 : -1), phase: rng.range(0, 6.3), s: rng.range(1.2, 1.8) }));

  // ---------- Mosasaure géant ----------
  const MOSA_LEN = SPIRAL.length;
  const mosa = makeDino(mosaModel, MOSA_LEN, rng); // géant : il passe au-dessus de la voûte
  mosa.play('Nager');
  scene.add(mosa.root);
  const spiral = createSpiralMosa({ track, mosa }); // (il s'enroule autour du tuyau ; null si le squelette n'est pas reconnu)
  // circuit fermé du mosasaure (en m) : D = longueur d'une ligne droite, R = rayon des demi-tours
  const LEN_M = len * track.step, MARGIN = 66, AHEAD = 30; // (juste devant, sur le côté : bien visible)
  // (assez loin du tuyau : le corps reste droit alors que le tuyau tourne, et les nageoires sont larges)
  // (le demi-tour du bout est avant le haut-fond de la sortie : la queue ne touche jamais le fond)
  // (virages larges : en pivotant, le corps de 46 m balaie loin derrière lui ; la queue doit rester loin de la vitre)
  const LOOP = { s0: MARGIN, s1: LEN_M - 45, R: 18, latF: 35, latC: 53 }; // (réglé par calcul : loin de la vitre en virage, demi-tour juste avant la sortie)
  LOOP.D = LOOP.s1 - LOOP.s0;
  LOOP.P = 2 * LOOP.D + 2 * Math.PI * LOOP.R;
  const tmpLoop = { x: 0, z: 0, h: 0 };
  /** Point du circuit à la distance p (aller, demi-tour, retour, demi-tour). */
  function loopPoint(p, out) {
    let s, lat;
    const { s0, s1, R, latF, latC, D } = LOOP, half = Math.PI * R;
    if (p < D) { s = s0 + p; lat = latF; }
    else if (p < D + half) { const th = (p - D) / R; s = s1 + R * Math.sin(th); lat = latC - R * Math.cos(th); }
    else if (p < 2 * D + half) { s = s1 - (p - D - half); lat = latC + R; }
    else { const th = (p - 2 * D - half) / R; s = s0 - R * Math.sin(th); lat = latC + R * Math.cos(th); }
    const fs = s / track.step, k = Math.floor(fs), f = fs - k;
    const i = (track.aqStart + k) % N, j = (i + 1) % N;
    out.x = track.cx[i] + (track.cx[j] - track.cx[i]) * f + track.nx[i] * lat * side;
    out.z = track.cz[i] + (track.cz[j] - track.cz[i]) * f + track.nz[i] * lat * side;
    out.h = track.hill[i];
    return out;
  }
  const ms = { p: 0, v: 11, x: 0, y: 0, z: 0, px: 0, pz: 0, ang: 0, t: 0 };
  loopPoint(0, tmpLoop);
  ms.px = tmpLoop.x;
  ms.pz = tmpLoop.z;
  ms.ang = track.ang[track.aqStart] + 0;

  function update(dt, player, t) {
    uTime.value = t;
    // Le mosasaure nage sur un circuit fermé dans la cuve, sans jamais faire marche arrière :
    // aller juste au-dessus de la voûte, demi-tour en douceur au bout, retour côté extérieur.
    // Quand le joueur est dans le tunnel (ou y arrive), il règle sa vitesse pour rester devant lui.
    if (spiral) {
      spiral.update(dt, player);
      mosa.mixer.update(dt);
      Object.assign(ms, { p: spiral.state.p, v: spiral.state.v, x: spiral.state.x, z: spiral.state.z, dbg: spiral.state.dbg });
      for (const b of bub) { b.y += b.v * dt; if (b.y > aq.surface - 0.5) b.y = b.y0; }
      return;
    }
    const ps = ((player.idx - track.aqStart + N) % N) * track.step; // m depuis l'entrée
    const near = ps < LEN_M + 10 || ps > N * track.step - 500; // (il se met en place bien avant que le joueur arrive)
    let v = 11;
    if (ps < LEN_M + 10) {
      // dans le tunnel : il garde sa place, AHEAD m devant le joueur (écart signé le plus court sur le circuit)
      // (vers la fin il se rapproche : on le voit faire son demi-tour juste devant)
      // (le circuit du mosasaure commence à LOOP.s0 m dans le tuyau)
      const want = clamp(ps - LOOP.s0 + AHEAD, 0, LOOP.D);
      let e = ((want - ms.p) % LOOP.P + LOOP.P) % LOOP.P;
      if (e > LOOP.P / 2) e -= LOOP.P;
      v = clamp(player.speed + e * 1.6, 6, 70); // (rattrape vite : même au turbo, le joueur ne le double pas)
      if (ps - LOOP.s0 + AHEAD > LOOP.D) v = Math.max(v, 16); // au bout : il fait son demi-tour devant le joueur, sans ralentir
    } else if (near) {
      // avant l'entrée : il règle sa vitesse pour arriver à AHEAD m au moment où le joueur entre
      const toEntry = N * track.step - ps;
      const T = toEntry / Math.max(10, player.speed);
      let d = ((0 - ms.p) % LOOP.P + LOOP.P) % LOOP.P; // (au début de son circuit quand le joueur entre)
      if (d > LOOP.P - 80) d -= LOOP.P; // (il vient de passer son départ : il nage tout doucement en attendant)
      else if (d / T < 4) d += LOOP.P; // trop lent : il fait un tour de plus (il ne s'arrête jamais)
      v = d < 0 ? 3 : clamp(d / T, 3, 60);
    }
    ms.dbg = [Math.round(ps), near, Math.round(v)];
    ms.v = damp(ms.v, v, 5, dt);
    ms.p = (ms.p + ms.v * dt) % LOOP.P;
    ms.t += dt;
    loopPoint(ms.p, tmpLoop);
    ms.x = tmpLoop.x;
    ms.z = tmpLoop.z;
    ms.y = tmpLoop.h + 5.6 + Math.sin(ms.t * 0.6) * 0.5; // à hauteur des vitres du tuyau (au-dessus du sable)
    // cap : direction du mouvement, lissé
    const dx = ms.x - ms.px, dz = ms.z - ms.pz;
    if (dx * dx + dz * dz > 1e-6) {
      const target = Math.atan2(dx, dz);
      ms.ang += Math.atan2(Math.sin(target - ms.ang), Math.cos(target - ms.ang)) * Math.min(1, dt * 4);
    }
    ms.px = ms.x;
    ms.pz = ms.z;
    mosa.mixer.update(dt);

    // méduses : elles montent doucement et redescendent par le fond
    for (const j of jellies) {
      j.y += j.v * dt * (0.6 + 0.4 * Math.sin(t * 2.5 + j.x));
      if (j.y > aq.surface - 2.5) j.y = j.y0;
    }
    // bulles qui montent
    for (const b of bub) {
      b.y += b.v * dt;
      if (b.y > aq.surface - 0.5) b.y = b.y0;
    }
  }

  function render(t) {
    if (spiral) spiral.pose(t);
    else {
      mosa.root.position.set(ms.x, ms.y, ms.z);
      mosa.root.rotation.set(0, ms.ang, Math.sin(ms.t * 0.7) * 0.08 + clamp((ms.v - 11) * 0.01, -0.1, 0.1), 'YXZ');
    }
    // poissons : chaque banc fait des allers-retours le long du tunnel
    for (let s = 0; s < SCHOOLS; s++) {
      const sc = schools[s];
      const u = Math.sin(t * sc.speed + sc.phase);
      const du = Math.cos(t * sc.speed + sc.phase);
      const i = (track.aqStart + 4 + Math.floor((u * 0.5 + 0.5) * (len - 8))) % N;
      const bx = track.cx[i] + track.nx[i] * sc.lat * side, bz = track.cz[i] + track.nz[i] * sc.lat * side;
      const ang = track.ang[i] + (du < 0 ? Math.PI : 0);
      const fx = Math.sin(ang), fz = Math.cos(ang);
      tmpQ.setFromAxisAngle(UP, ang);
      for (let k = 0; k < PER; k++) {
        const o = sc.offs[k];
        const wig = Math.sin(t * 3 + o[3]) * 0.6;
        tmpV.set(bx + o[0] * fz + o[2] * fx + wig * fz, track.hill[i] + sc.y + o[1] + Math.sin(t * 1.7 + o[3]) * 0.4, bz - o[0] * fx + o[2] * fz - wig * fx);
        fish.setMatrixAt(s * PER + k, tmpM.compose(tmpV, tmpQ, tmpS.setScalar(sc.size)));
      }
    }
    fish.instanceMatrix.needsUpdate = true;
    tmpQ.identity();
    for (let k = 0; k < BUB; k++) {
      const b = bub[k];
      bubbles.setMatrixAt(k, tmpM.compose(tmpV.set(b.x + Math.sin(b.y * 2 + k) * 0.3, b.y, b.z), tmpQ, tmpS.setScalar(b.s)));
    }
    bubbles.instanceMatrix.needsUpdate = true;
    tmpQ.identity();
    for (let k = 0; k < JELLY; k++) {
      const j = jellies[k];
      jellyMesh.setMatrixAt(k, tmpM.compose(tmpV.set(j.x + Math.sin(t * 0.3 + k) * 0.8, j.y, j.z), tmpQ, tmpS.setScalar(j.s)));
    }
    jellyMesh.instanceMatrix.needsUpdate = true;
    for (let k = 0; k < RAYS; k++) {
      const r = rays[k];
      const u = Math.sin(t * r.speed + r.phase), du = Math.cos(t * r.speed + r.phase) * Math.sign(r.speed);
      const i = (track.aqStart + 6 + Math.floor((u * 0.5 + 0.5) * (len - 12))) % N;
      const ang = track.ang[i] + (du < 0 ? Math.PI : 0);
      tmpQ.setFromAxisAngle(UP, ang);
      rayMesh.setMatrixAt(k, tmpM.compose(tmpV.set(track.cx[i] + track.nx[i] * r.lat * side, track.hill[i] + r.y + Math.sin(t * 0.8 + k) * 0.6, track.cz[i] + track.nz[i] * r.lat * side), tmpQ, tmpS.setScalar(r.s)));
    }
    rayMesh.instanceMatrix.needsUpdate = true;
  }

  return { update, render, mosa: ms, mosaRoot: mosa.root, spiralZone: spiral ? [spiral.u0 - 45, spiral.u1 + 45] : null, breach: spiral?.breach ?? null, setBreach: (on) => spiral?.setBreach(on) };
}
