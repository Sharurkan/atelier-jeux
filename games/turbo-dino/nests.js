// Nids de dinosaures le long de la ligne droite après le départ : quand le joueur approche, les œufs
// éclosent (la coquille s'ouvre), des bébés sortent la tête, piaillent et le suivent du regard.
// Une maman tricératops monte la garde. Un œuf d'or au milieu de la route donne un turbo.
// Tout en InstancedMesh (nids, coquilles, chapeaux de coquille, bébés (1 par espèce), œuf d'or : 7 draw calls).
import { THREE } from '@kit/three.js';
import { paint, mergeGeometries } from './models.js';
import { makeDino } from './dinos.js';

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
// sortie avec un petit rebond (dépasse puis revient)
const backOut = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2);

// réglages des nids
const NEST = {
  hatchDist: 85, // m devant le kart : les œufs commencent à trembler
  shakeTime: 0.9, // s de tremblement avant l'éclosion
  popTime: 0.55, // s pour que le bébé sorte de l'œuf
  babyRise: 1.3, // m de sortie hors de l'œuf
  nestScale: 1.2,
  roadGap: 3.6, // m entre le mur et le centre du nid (+ jusqu'à 1.2 m au hasard)
};

export function createNests({ scene, track, look, rng, from, to, triceModel, babyGltf, open = false }) {
  const N = track.N;
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpE = new THREE.Euler();

  // ---------- emplacements : nids en quinconce de part et d'autre de la route ----------
  const span = (to - from + N) % N;
  const NESTS = 6, PER = 4;
  const nests = [];
  for (let n = 0; n < NESTS; n++) {
    const i = (from + Math.round(((n + 0.5) / NESTS) * span)) % N;
    const side = n % 2 ? 1 : -1;
    const lat = side * (track.wallAt + NEST.roadGap + rng.range(0, 1.2));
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
    nestMesh.setMatrixAt(k, tmpM.compose(tmpV.set(n.x, n.y, n.z), tmpQ, tmpS.setScalar(NEST.nestScale)));
  });
  nestMesh.computeBoundingSphere();
  scene.add(nestMesh);

  // ---------- œufs : bas de coquille (reste dans le nid) + chapeau (saute à l'éclosion) ----------
  const EGGS = NESTS * PER;
  const eggS = [0.95, 1.25, 0.95];
  const bottomGeo = new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58).scale(...eggS);
  const capGeo = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI * 0.42).scale(...eggS);
  const eggMat = new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide });
  const bottoms = new THREE.InstancedMesh(bottomGeo, eggMat, EGGS);
  const caps = new THREE.InstancedMesh(capGeo, eggMat, EGGS);
  // bébés dinos : modèles low-poly Quaternius (CC0) mis en pose « bébé » dans Blender (grosse tête, queue courte,
  // redressés ; voir assets/bebes-dinos-blender.py). Une pose fixe par espèce, couleurs de la palette cuites
  // dans les sommets : 1 InstancedMesh par espèce. Nids 0 et 3 : T-rex, 1 et 4 : raptors, 2 et 5 : tricératops (près de la maman).
  const dark = '#1a1410';
  const eyes = { EyeWhite: '#ffffff', Pupil: dark }; // gros yeux ajoutés dans Blender
  const SPECIES = [
    { name: 'bebe-trex', h: 2.5, sink: 0.95, colors: { Green: look.babies[0], LightGreen: look.babies[3], Black: dark, Red: look.mouth, LightYellow: '#ffffff', ...eyes } },
    { name: 'bebe-raptor', h: 2.5, sink: 0.95, colors: { Brown: look.babies[1], LightBrown: look.babies[3], Black: dark, ...eyes } },
    { name: 'bebe-trice', h: 2.3, sink: 0.85, colors: { Purple: look.babies[2], Brown: look.babies[3], LightBrown: look.bone, ...eyes } },
  ];
  const babyMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  babyGltf.scene.updateMatrixWorld(true);
  const babyMeshes = SPECIES.map((sp) => {
    const parts = [];
    babyGltf.scene.getObjectByName(sp.name).traverse((o) => {
      if (!o.isMesh) return;
      const g = new THREE.BufferGeometry().setAttribute('position', o.geometry.attributes.position.clone());
      if (o.geometry.index) g.setIndex(o.geometry.index.clone());
      g.applyMatrix4(o.matrixWorld);
      parts.push(paint(g, sp.colors[o.material.name.replace(/\.\d+$/, '')] ?? look.babies[0]));
    });
    const geo = mergeGeometries(parts);
    // pieds à l'origine, centré, hauteur sp.h
    geo.computeBoundingBox();
    const bb = geo.boundingBox, s = sp.h / (bb.max.y - bb.min.y);
    geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2).scale(s, s, s);
    const m = new THREE.InstancedMesh(geo, babyMat, (NESTS / SPECIES.length) * PER);
    m.userData.n = 0;
    m.userData.sink = sp.sink; // profondeur des pieds sous le centre de l'œuf
    return m;
  });
  for (const m of [bottoms, caps, ...babyMeshes]) {
    m.frustumCulled = false;
    scene.add(m);
  }
  const col = new THREE.Color();
  const eggs = [];
  for (let n = 0; n < NESTS; n++) {
    const sp = n % SPECIES.length;
    for (let k = 0; k < PER; k++) {
      const a = nests[n].r + (k / PER) * Math.PI * 2, r = 1.3;
      const e = { x: nests[n].x + Math.cos(a) * r, z: nests[n].z + Math.sin(a) * r, y: nests[n].y + 1.15, nest: n, delay: k * 0.18 + rng.range(0, 0.15), t: open ? 5 : -1, tilt: rng.range(-0.2, 0.2), look: 0 };
      e.mesh = babyMeshes[sp];
      e.slot = e.mesh.userData.n++;
      eggs.push(e);
      const id = n * PER + k;
      bottoms.setColorAt(id, col.set(look.egg).offsetHSL(0, 0, rng.range(-0.05, 0.05)));
      caps.setColorAt(id, col);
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
    for (const e of eggs) e.t = open ? 5 : -1; // (?nids=ouverts : déjà éclos, pour les tests)
    goldSt.taken = false;
    goldSt.lap = -1;
  }

  function update(dt, player, time) {
    // éclosion : les œufs tremblent quand le joueur arrive à ~85 m d'un nid, puis s'ouvrent
    for (const e of eggs) {
      if (e.t === -1) {
        const ahead = (nests[e.nest].i - player.idx + N) % N;
        if (ahead * track.step < NEST.hatchDist) e.t = -NEST.shakeTime - e.delay - 0.001;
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
      const h = e.t < 0 ? 0 : Math.min(1, e.t / NEST.popTime);
      // œuf qui tremble juste avant d'éclore (de plus en plus fort)
      const shake = e.t < 0 && e.t !== -1 ? Math.sin(time * 40 + id) * 0.1 * smooth(1 + e.t / NEST.shakeTime) : 0;
      tmpE.set(e.tilt + shake, 0, shake * 0.6);
      tmpQ.setFromEuler(tmpE);
      bottoms.setMatrixAt(id, tmpM.compose(tmpV.set(e.x, e.y, e.z), tmpQ, tmpS.setScalar(1)));
      // chapeau : saute en l'air et retombe à côté
      const u = smooth(h);
      tmpE.set(e.tilt + u * 2.2, e.look, shake);
      tmpQ.setFromEuler(tmpE);
      const off = u * 1.6;
      caps.setMatrixAt(id, tmpM.compose(tmpV.set(e.x + Math.sin(e.look + 2) * off, e.y + Math.sin(u * Math.PI) * 2 - u * 1.1, e.z + Math.cos(e.look + 2) * off), tmpQ, tmpS.setScalar(1)));
      // bébé : jaillit de l'œuf avec un rebond, dodeline et piaille (petits coups de tête vers le haut)
      const pop = backOut(h);
      const bob = h > 0 ? Math.abs(Math.sin(time * 5 + id)) * 0.1 : 0;
      const chirp = Math.max(0, Math.sin(time * 1.6 + id * 2.1)) * Math.abs(Math.sin(time * 14 + id));
      tmpE.set(-0.25 * chirp * h + Math.sin(time * 3 + id) * 0.08 * h, e.look, Math.sin(time * 2.3 + id * 1.7) * 0.12 * h);
      tmpQ.setFromEuler(tmpE);
      tmpV.set(e.x, e.y - e.mesh.userData.sink - (1 - pop) * NEST.babyRise + bob, e.z);
      e.mesh.setMatrixAt(e.slot, tmpM.compose(tmpV, tmpQ, tmpS.setScalar(h > 0 ? 0.7 + 0.3 * pop : 0.0001)));
    }
    for (const m of babyMeshes) m.instanceMatrix.needsUpdate = true;
    bottoms.instanceMatrix.needsUpdate = caps.instanceMatrix.needsUpdate = true;
    mom.root.position.set(momAway.x, track.hill[momN.i], momAway.z);
    mom.root.rotation.y = momSt.ang;
    tmpQ.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, time * 1.5);
    gold.setMatrixAt(0, tmpM.compose(tmpV.set(goldSt.x, goldSt.y + Math.sin(time * 3) * 0.25, goldSt.z), tmpQ, tmpS.setScalar(goldSt.taken ? 0.0001 : 1)));
    gold.instanceMatrix.needsUpdate = true;
  }

  return { update, render, reset, events };
}
