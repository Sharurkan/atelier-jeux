// Animaux de la mer (modèles libres CC-BY, voir assets/CREDITS.txt) : pieuvres, bancs de poissons,
// méduses, tortues, raies et une épave. Certains passent sous la route de verre du tuyau.
// Tout n'est animé et affiché que quand la caméra est près de la mer.
import { THREE } from '@kit/three.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

export const SEALIFE = {
  // count, taille (m, plus grande dimension), animation, vitesse d'animation, lacet du modèle (rad)
  pieuvre: { count: 3, size: 7, anim: 'Swim_Forward', idle: 'Idle_1', speed: 1, yaw: 0 },
  poissons: { count: 5, size: 10, anim: 'Animation', speed: 1, yaw: 0 },
  meduse: { count: 7, size: 3.5, anim: '100', speed: 0.8, yaw: 0 },
  tortue: { count: 3, size: 3.6, anim: 'Swim_cycle', speed: 1, yaw: 0 },
  raie: { count: 4, size: 6.5, anim: 'Swim_F_IP', speed: 1, yaw: 0 },
  showDist: 95, // m : au-delà, un animal est caché et n'est plus animé
};

/** Prépare un modèle : matériaux Lambert (texture couleur), mesure dans sa pose animée. */
function prepare(gltf, animName) {
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const old = o.material;
    const transparent = old.transparent || old.alphaMode === 'BLEND' || old.opacity < 1;
    o.material = new THREE.MeshLambertMaterial({ map: old.map ?? null, color: old.map ? '#ffffff' : old.color, side: THREE.DoubleSide, transparent, opacity: transparent ? Math.min(0.75, old.opacity) : 1, depthWrite: !transparent, alphaTest: old.alphaTest || 0 });
    o.frustumCulled = false;
  });
  const clip = gltf.animations.find((a) => a.name === animName) ?? gltf.animations[0];
  if (clip) {
    const mixer = new THREE.AnimationMixer(gltf.scene);
    mixer.clipAction(clip).play();
    mixer.setTime(0.01);
  }
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (o.isSkinnedMesh) {
      o.skeleton.update();
      o.computeBoundingBox();
    }
  });
  const box = new THREE.Box3().setFromObject(gltf.scene);
  return { scene: gltf.scene, animations: gltf.animations, box, size: box.getSize(new THREE.Vector3()) };
}

export function createSeaLife({ scene, track, rng, heightAt, models }) {
  const aq = track.aquarium;
  if (!aq || track.aqStart < 0) return { update() {} };
  const N = track.N, side = aq.side, len = (track.aqEnd - track.aqStart + N) % N, out = track.wallAt + 0.8;
  const SURF = aq.surface ?? -0.4;
  const all = [];
  const P = (i, lat) => [track.cx[i] + track.nx[i] * lat * side, track.cz[i] + track.nz[i] * lat * side];
  let crossK = 0;
  const crossI = () => {
    const i = (track.aqStart + 25 + Math.round(((crossK++ * 0.618) % 1) * (len - 50))) % N;
    return track.dryTube[i] ? wetI() : i;
  };
  const wetI = () => {
    for (let g = 0; g < 60; g++) {
      const i = (track.aqStart + 15 + Math.floor(rng.next() * (len - 30))) % N;
      if (!track.dryTube[i]) return i;
    }
    return (track.aqStart + (len >> 1)) % N;
  };

  const make = (key) => {
    const S = SEALIFE[key], m = models[key];
    const model = cloneSkinned(m.scene);
    const k = S.size / Math.max(m.size.x, m.size.y, m.size.z);
    model.scale.setScalar(k);
    const c = m.box.getCenter(new THREE.Vector3());
    model.position.set(-c.x * k, -c.y * k, -c.z * k);
    const yawG = new THREE.Group();
    yawG.rotation.y = S.yaw;
    yawG.add(model);
    const root = new THREE.Group();
    root.add(yawG);
    scene.add(root);
    const mixer = new THREE.AnimationMixer(model);
    const clip = m.animations.find((a) => a.name === S.anim) ?? m.animations[0];
    if (clip) {
      const act = mixer.clipAction(clip);
      act.timeScale = S.speed * (0.85 + rng.next() * 0.3);
      act.play();
      mixer.update(rng.next() * 5);
    }
    const a = { key, root, mixer, x: 0, y: 0, z: 0, ang: 0, t: rng.next() * 100 };
    all.push(a);
    return a;
  };

  // trajet qui passe SOUS la route de verre : un aller-retour en travers du tuyau, à l'échantillon i
  const crossing = (a, i, depth, speed, half = 34) => {
    a.move = (t) => {
      const u = Math.sin(t * speed), lat = u * half;
      const [x, z] = P(i, lat);
      a.x = x;
      a.z = z;
      a.y = track.hill[i] - depth + Math.sin(t * 0.7) * 0.4;
      const dir = Math.cos(t * speed) >= 0 ? 1 : -1; // (il regarde dans le sens où il nage)
      a.ang = Math.atan2(track.nx[i] * side * dir, track.nz[i] * side * dir);
    };
  };
  // trajet en rond autour d'un point de la mer (à côté du tuyau)
  const circle = (a, cx, cz, r, y, speed) => {
    a.move = (t) => {
      const th = t * speed;
      a.x = cx + Math.cos(th) * r;
      a.z = cz + Math.sin(th) * r;
      a.y = y + Math.sin(t * 0.5) * 0.6;
      a.ang = Math.atan2(-Math.sin(th) * Math.sign(speed), Math.cos(th) * Math.sign(speed));
    };
  };
  const besideSpot = (latMin, latMax) => {
    const i = wetI(), lat = (rng.next() < 0.7 ? 1 : -1) * (out + latMin + rng.next() * (latMax - latMin));
    const [x, z] = P(i, lat);
    return { i, x, z, floor: heightAt(x, z) };
  };

  // ---------- pieuvres : deux posées sur le fond près du tuyau, deux qui nagent sous la route ----------
  for (let n = 0; n < SEALIFE.pieuvre.count; n++) {
    const a = make('pieuvre');
    if (n < 2) crossing(a, crossI(), 3.4, 0.16 + n * 0.05, 28);
    else {
      const s = besideSpot(3, 10);
      a.move = (t) => { a.x = s.x; a.z = s.z; a.y = s.floor + 0.8; a.ang = t * 0.05 + n; };
      const idle = models.pieuvre.animations.find((c) => c.name === SEALIFE.pieuvre.idle);
      if (idle) { a.mixer.stopAllAction(); a.mixer.clipAction(idle).play(); }
    }
  }
  // ---------- bancs de poissons : en rond à côté du tuyau, deux qui traversent dessous ----------
  for (let n = 0; n < SEALIFE.poissons.count; n++) {
    const a = make('poissons');
    if (n < 2) crossing(a, crossI(), 2.6, 0.22 + n * 0.04, 36);
    else {
      const s = besideSpot(4, 20);
      circle(a, s.x, s.z, 6 + rng.next() * 6, Math.min(SURF - 2, s.floor + 3 + rng.next() * 5), (rng.next() < 0.5 ? -1 : 1) * (0.25 + rng.next() * 0.15));
    }
  }
  // ---------- méduses : elles dérivent lentement vers le haut, puis repartent du fond ----------
  for (let n = 0; n < SEALIFE.meduse.count; n++) {
    const a = make('meduse');
    const under = n % 4 === 0;
    const s = under ? (() => { const i = wetI(), [x, z] = P(i, rng.range(-6, 6)); return { x, z, floor: heightAt(x, z), top: track.hill[i] - 1.5 }; })() : { ...besideSpot(2, 22), top: SURF - 1.5 };
    const h0 = s.floor + 1, span = Math.max(1, s.top - h0), sp = 0.25 + rng.next() * 0.2;
    a.move = (t) => {
      a.x = s.x + Math.sin(t * 0.3) * 0.8;
      a.z = s.z + Math.cos(t * 0.27) * 0.8;
      a.y = h0 + ((t * sp) % span);
      a.ang = t * 0.1;
    };
  }
  // ---------- tortues et raies : grands passages sous la route et le long du tuyau ----------
  for (let n = 0; n < SEALIFE.tortue.count; n++) {
    const a = make('tortue');
    if (n === 0) crossing(a, crossI(), 3, 0.09, 40);
    else { const s = besideSpot(6, 26); circle(a, s.x, s.z, 14, Math.min(SURF - 2.5, s.floor + 4), 0.06 * (n % 2 ? 1 : -1)); }
  }
  for (let n = 0; n < SEALIFE.raie.count; n++) {
    const a = make('raie');
    if (n < 2) crossing(a, crossI(), 4 + n, 0.11 + n * 0.03, 42);
    else { const s = besideSpot(5, 24); circle(a, s.x, s.z, 12, s.floor + 2, 0.09 * (n % 2 ? 1 : -1)); }
  }
  // ---------- épave posée sur le fond, bien visible depuis le tuyau ----------
  if (models.epave) {
    const m = models.epave, g = m.scene.clone();
    const k = 24 / Math.max(m.size.x, m.size.z);
    g.scale.setScalar(k);
    const i = (track.aqStart + Math.round(len * 0.45)) % N, [x, z] = P(i, out + 18);
    g.position.set(x - ((m.box.min.x + m.box.max.x) / 2) * k, heightAt(x, z) - m.box.min.y * k - 0.8, z - ((m.box.min.z + m.box.max.z) / 2) * k);
    g.rotation.y = rng.next() * 6.28;
    scene.add(g);
  }

  for (const a of all) a.move(a.t);
  return {
    dbg: () => all.map((a) => [a.key, Math.round(a.x), Math.round(a.y), Math.round(a.z)]),
    update(dt, cam) {
      // seulement quand la caméra est dans le tuyau ou juste avant (pas depuis la plage ou le départ)
      const near = track.nearest(cam.x, cam.z);
      const k = (near.i - track.aqStart + N) % N, wet = k < len + 15 || (track.aqStart - near.i + N) % N < 50;
      const D2 = SEALIFE.showDist * SEALIFE.showDist;
      for (const a of all) {
        a.t += dt;
        let vis = false, d2 = 0;
        if (wet) {
          a.move(a.t);
          const dx = a.x - cam.x, dy = a.y - cam.y, dz = a.z - cam.z;
          d2 = dx * dx + dy * dy + dz * dz;
          vis = d2 < D2;
        }
        a.root.visible = vis;
        if (!vis) continue;
        a.root.position.set(a.x, a.y, a.z);
        a.root.rotation.y = a.ang;
        // animé de près ; plus loin, une image sur trois (on ne voit pas la différence)
        a.skip = d2 < 45 * 45 ? 0 : ((a.skip ?? 0) + 1) % 3;
        a.acc = (a.acc ?? 0) + dt;
        if (a.skip === 0) { a.mixer.update(a.acc); a.acc = 0; }
      }
    },
  };
}

export { prepare as prepareSeaModel };
