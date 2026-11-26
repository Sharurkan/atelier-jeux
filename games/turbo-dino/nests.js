// Nids de dinosaures le long de la ligne droite après le départ : quand le joueur approche, les œufs
// éclosent (la coquille s'ouvre), des bébés sortent la tête, piaillent et le suivent du regard.
// Une maman tricératops monte la garde. Un œuf d'or au milieu de la route donne un turbo.
// Tout en InstancedMesh (nids, coquilles, chapeaux de coquille, bébés, œuf d'or : 5 draw calls).
import { THREE } from '@kit/three.js';
import { paint, mergeGeometries } from './models.js';
import { makeDino } from './dinos.js';

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

export function createNests({ scene, track, look, rng, from, to, triceModel }) {
  const N = track.N;
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpE = new THREE.Euler();

  // ---------- emplacements : nids en quinconce de part et d'autre de la route ----------
  const span = (to - from + N) % N;
  const NESTS = 6, PER = 4;
  const nests = [];
  for (let n = 0; n < NESTS; n++) {
    const i = (from + Math.round(((n + 0.5) / NESTS) * span)) % N;
    const side = n % 2 ? 1 : -1;
    const lat = side * (track.wallAt + 4.5 + rng.range(0, 2.5));
    const x = track.cx[i] + track.nx[i] * lat, z = track.cz[i] + track.nz[i] * lat;
    nests.push({ i, x, z, y: track.hill[i], r: rng.range(0, 6.28) });
  }

  // ---------- nids (couronnes de branches et de paille) ----------
  const nestGeo = mergeGeometries([
    paint(new THREE.TorusGeometry(2.1, 0.75, 6, 14).rotateX(Math.PI / 2).scale(1, 0.55, 1).translate(0, 0.35, 0), look.nest),
    paint(new THREE.CylinderGeometry(2.0, 1.8, 0.25, 14).translate(0, 0.12, 0), look.nestIn),
    ...Array.from({ length: 10 }, (_, k) => {
      const a = (k / 10) * Math.PI * 2;
      return paint(new THREE.BoxGeometry(2.6, 0.12, 0.12).rotateY(a + 0.6).translate(Math.cos(a) * 2.2, 0.55, Math.sin(a) * 2.2), look.nest);
    }),
  ]);
  const nestMesh = new THREE.InstancedMesh(nestGeo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), NESTS);
  nests.forEach((n, k) => {
    tmpQ.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, n.r);
    nestMesh.setMatrixAt(k, tmpM.compose(tmpV.set(n.x, n.y, n.z), tmpQ, tmpS.setScalar(1)));
  });
  nestMesh.computeBoundingSphere();
  scene.add(nestMesh);

  // ---------- œufs : bas de coquille (reste dans le nid) + chapeau (saute à l'éclosion) ----------
  const EGGS = NESTS * PER;
  const eggS = [0.75, 1.0, 0.75];
  const bottomGeo = new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58).scale(...eggS);
  const capGeo = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI * 0.42).scale(...eggS);
  const eggMat = new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide });
  const bottoms = new THREE.InstancedMesh(bottomGeo, eggMat, EGGS);
  const caps = new THREE.InstancedMesh(capGeo, eggMat, EGGS);
  // bébés : tête ronde, museau, yeux (une couleur par nid)
  const babyGeo = mergeGeometries([
    paint(new THREE.SphereGeometry(0.5, 10, 8), '#ffffff'),
    paint(new THREE.SphereGeometry(0.32, 8, 6).scale(1, 0.8, 1.2).translate(0, -0.1, 0.42), '#ffffff'),
    paint(new THREE.SphereGeometry(0.11, 6, 4).translate(0.22, 0.15, 0.38), '#1a1410'),
    paint(new THREE.SphereGeometry(0.11, 6, 4).translate(-0.22, 0.15, 0.38), '#1a1410'),
    paint(new THREE.CylinderGeometry(0.28, 0.36, 0.6, 8).translate(0, -0.55, -0.05), '#ffffff'),
  ]);
  const babies = new THREE.InstancedMesh(babyGeo, new THREE.MeshLambertMaterial({ vertexColors: true }), EGGS);
  for (const m of [bottoms, caps, babies]) {
    m.frustumCulled = false;
    scene.add(m);
  }
  const col = new THREE.Color();
  const eggs = [];
  for (let n = 0; n < NESTS; n++) {
    const babyCol = look.babies[n % look.babies.length];
    for (let k = 0; k < PER; k++) {
      const a = nests[n].r + (k / PER) * Math.PI * 2, r = k === 0 ? 0 : 1.0;
      const e = { x: nests[n].x + Math.cos(a) * r, z: nests[n].z + Math.sin(a) * r, y: nests[n].y + 0.95, nest: n, delay: k * 0.18 + rng.range(0, 0.15), t: -1, tilt: rng.range(-0.2, 0.2), look: 0 };
      eggs.push(e);
      const id = n * PER + k;
      bottoms.setColorAt(id, col.set(look.egg).offsetHSL(0, 0, rng.range(-0.05, 0.05)));
      caps.setColorAt(id, col);
      babies.setColorAt(id, col.set(babyCol));
    }
  }

  // ---------- maman tricératops qui monte la garde ----------
  const mom = makeDino(triceModel, 4.4, rng);
  mom.play('Idle');
  scene.add(mom.root);
  const momN = nests[2];
  const momAway = { x: momN.x + (momN.x - track.cx[momN.i]) * 0.9, z: momN.z + (momN.z - track.cz[momN.i]) * 0.9 };
  const momSt = { ang: 0, roar: 0 };

  // ---------- œuf d'or sur la route ----------
  const goldI = (from + Math.round(span * 0.55)) % N;
  const gold = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12).scale(0.8, 1.05, 0.8), new THREE.MeshLambertMaterial({ color: look.gold, emissive: look.gold, emissiveIntensity: 0.45 }), 1);
  gold.frustumCulled = false;
  scene.add(gold);
  const goldSt = { x: track.cx[goldI], z: track.cz[goldI], y: track.hill[goldI] + 1.4, taken: false, lap: -1 };

  const events = { crack: 0, chirp: 0, gold: 0, x: 0, z: 0 };

  function reset() {
    for (const e of eggs) e.t = -1;
    goldSt.taken = false;
    goldSt.lap = -1;
  }

  function update(dt, player, time) {
    // éclosion : quand le joueur arrive à ~45 m d'un nid
    for (const e of eggs) {
      if (e.t === -1) {
        const ahead = (nests[e.nest].i - player.idx + N) % N;
        if (ahead * track.step < 45) e.t = -e.delay - 0.001;
      }
    }
    for (const e of eggs) {
      if (e.t === -1) continue;
      const before = e.t;
      e.t += dt;
      if (before < 0 && e.t >= 0) {
        events.crack++;
        events.x = e.x;
        events.z = e.z;
      }
      if (before < 0.6 && e.t >= 0.6 && (e.nest + Math.round(e.delay * 10)) % 2 === 0) events.chirp++;
      // le bébé suit le kart du regard
      const target = Math.atan2(player.x - e.x, player.z - e.z);
      e.look += Math.atan2(Math.sin(target - e.look), Math.cos(target - e.look)) * Math.min(1, dt * 4);
    }
    // maman : regarde le kart, rugit quand il passe devant les nids
    const target = Math.atan2(player.x - momAway.x, player.z - momAway.z);
    momSt.ang += Math.atan2(Math.sin(target - momSt.ang), Math.cos(target - momSt.ang)) * Math.min(1, dt * 2);
    const near = (momN.i - player.idx + N) % N;
    if (near * track.step < 30 && momSt.roar <= 0) {
      momSt.roar = 2.5;
      mom.play('Attack', 0.2);
    }
    if (momSt.roar > 0 && (momSt.roar -= dt) <= 0) mom.play('Idle', 0.4);
    if (near * track.step > 120) momSt.roar = 0;
    mom.mixer.update(dt);
    // œuf d'or : un par tour
    if (goldSt.lap !== player.lap) {
      goldSt.lap = player.lap;
      goldSt.taken = false;
    }
    if (!goldSt.taken && Math.hypot(player.x - goldSt.x, player.z - goldSt.z) < 2.6 && player.y < goldSt.y + 1.5) {
      goldSt.taken = true;
      events.gold++;
      events.x = goldSt.x;
      events.z = goldSt.z;
    }
  }

  function render(time) {
    for (let id = 0; id < EGGS; id++) {
      const e = eggs[id];
      const h = e.t < 0 ? 0 : Math.min(1, e.t / 0.7);
      // œuf qui tremble juste avant d'éclore
      const shake = e.t < 0 && e.t > -1.2 && e.t !== -1 ? Math.sin(time * 40 + id) * 0.08 : 0;
      tmpE.set(e.tilt + shake, 0, shake * 0.6);
      tmpQ.setFromEuler(tmpE);
      bottoms.setMatrixAt(id, tmpM.compose(tmpV.set(e.x, e.y, e.z), tmpQ, tmpS.setScalar(1)));
      // chapeau : saute en l'air et retombe à côté
      const u = smooth(h);
      tmpE.set(e.tilt + u * 2.2, e.look, shake);
      tmpQ.setFromEuler(tmpE);
      const off = u * 1.3;
      caps.setMatrixAt(id, tmpM.compose(tmpV.set(e.x + Math.sin(e.look + 2) * off, e.y + Math.sin(u * Math.PI) * 1.6 - u * 0.9, e.z + Math.cos(e.look + 2) * off), tmpQ, tmpS.setScalar(1)));
      // bébé : sort la tête et dodeline
      const bob = h > 0 ? Math.sin(time * 6 + id) * 0.08 : 0;
      tmpE.set(Math.sin(time * 3 + id) * 0.15 * h, e.look, 0);
      tmpQ.setFromEuler(tmpE);
      babies.setMatrixAt(id, tmpM.compose(tmpV.set(e.x, e.y - 0.6 + u * 1.15 + bob, e.z), tmpQ, tmpS.setScalar(h > 0 ? 0.85 : 0.0001)));
    }
    bottoms.instanceMatrix.needsUpdate = caps.instanceMatrix.needsUpdate = babies.instanceMatrix.needsUpdate = true;
    mom.root.position.set(momAway.x, track.hill[momN.i], momAway.z);
    mom.root.rotation.y = momSt.ang;
    tmpQ.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, time * 1.5);
    gold.setMatrixAt(0, tmpM.compose(tmpV.set(goldSt.x, goldSt.y + Math.sin(time * 3) * 0.25, goldSt.z), tmpQ, tmpS.setScalar(goldSt.taken ? 0.0001 : 1)));
    gold.instanceMatrix.needsUpdate = true;
  }

  return { update, render, reset, events };
}
