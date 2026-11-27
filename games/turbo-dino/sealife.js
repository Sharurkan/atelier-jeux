// Animaux de la mer (modèles libres CC-BY, voir assets/CREDITS.txt) : pieuvres, bancs de poissons,
// méduses, tortues, raies et une épave. Certains passent sous la route de verre du tuyau.
// Tout n'est animé et affiché que quand la caméra est près de la mer.
import { THREE } from '@kit/three.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

export const SEALIFE = {
  // count, taille (m, plus grande dimension), animation, vitesse d'animation, lacet du modèle (rad)
  pieuvre: { count: 6, size: 9, anim: 'Swim_Forward', idle: 'Idle_1', speed: 1, yaw: 0 },
  poissons: { count: 5, size: 10, anim: 'Animation', speed: 1, yaw: 0 },
  meduse: { count: 16, size: 5, anim: '100', speed: 0.8, yaw: 0 },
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

export function createSeaLife({ scene, track, rng, heightAt, models, avoid = null }) {
  // méduses plus visibles (lueur rosée), pieuvres plus claires que le fond
  models.meduse.scene.traverse((o) => { if (o.isMesh) { o.material.opacity = 0.88; o.material.emissive = new THREE.Color('#d98cc8'); o.material.emissiveIntensity = 0.55; } });
  models.pieuvre.scene.traverse((o) => { if (o.isMesh) { o.material.emissive = new THREE.Color('#7a2a1e'); o.material.emissiveIntensity = 0.5; } });
  const aq = track.aquarium;
  if (!aq || track.aqStart < 0) return { update() {} };
  const N = track.N, side = aq.side, len = (track.aqEnd - track.aqStart + N) % N, out = track.wallAt + 0.8;
  const SURF = aq.surface ?? -0.4;
  const all = [];
  const P = (i, lat) => [track.cx[i] + track.nx[i] * lat * side, track.cz[i] + track.nz[i] * lat * side];
  let crossK = 0;
  // zone où le mosasaure s'enroule autour du tuyau (en m depuis l'entrée) : rien ne passe sous la route ni sur la voûte
  const inZone = (k) => avoid && k * track.step > avoid[0] && k * track.step < avoid[1];
  const freeK = [];
  for (let k = 8; k < len - 8; k++) if (!track.dryTube[(track.aqStart + k) % N] && !inZone(k)) freeK.push(k);
  const freeI = (f) => (track.aqStart + (freeK.length ? freeK[Math.min(freeK.length - 1, Math.floor(f * freeK.length))] : len >> 1)) % N;
  const crossI = () => freeI((crossK++ * 0.618) % 1);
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
    root.name = key;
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
    if (n < 2) crossing(a, crossI(), 6.5, 0.16 + n * 0.05, 28);
    else {
      const s = besideSpot(7.5, 10);
      const iy = track.nearest(s.x, s.z).i;
      a.move = (t) => { a.x = s.x; a.z = s.z; a.y = Math.max(s.floor + 1.5, track.hill[iy] + 1.5) + Math.sin(t * 0.8 + n) * 0.4; a.ang = Math.atan2(track.cx[iy] - s.x, track.cz[iy] - s.z); }; // (elle regarde le tuyau)
      const idle = models.pieuvre.animations.find((c) => c.name === SEALIFE.pieuvre.idle);
      if (idle) { a.mixer.stopAllAction(); a.mixer.clipAction(idle).play(); }
    }
  }
  // deux pieuvres agrippées sur le dessus du tuyau (on les voit à travers la voûte en passant dessous)
  for (const f of [0.15, 0.85]) {
    const a = make('pieuvre');
    a.root.scale.setScalar(0.7);
    const i = freeI(f);
    a.move = (t) => {
      a.x = track.cx[i]; a.z = track.cz[i];
      a.y = track.hill[i] + track.tunnelH + 3.8 + Math.sin(t * 0.9) * 0.2;
      a.ang = track.ang[i] + Math.sin(t * 0.3) * 0.3;
    };
    const idle = models.pieuvre.animations.find((c) => c.name === SEALIFE.pieuvre.idle);
    if (idle) { a.mixer.stopAllAction(); a.mixer.clipAction(idle).play(); }
  }
  // méduses au-dessus de la voûte, tout le long (bien visibles devant nous)
  for (let n = 0; n < 8; n++) {
    const a = make('meduse');
    const i = freeI((n + 0.5) / 8);
    const lat0 = (n % 2 ? 1 : -1) * rng.range(2, 7);
    // (assez haut : les tentacules pendent sous la cloche ; là où l'eau est trop basse, sur le côté du tuyau)
    const deep = SURF - 2.5 - (track.hill[i] + track.tunnelH) > 6.5;
    const base = deep ? track.hill[i] + track.tunnelH + 6.5 : track.hill[i] + 3;
    const deepI = SURF - 2.5 - (track.hill[i] + track.tunnelH) > 6.5;
    const [x, z] = P(i, deepI ? lat0 : Math.sign(lat0) * (out + 6));
    a.move = (t) => {
      a.x = x + Math.sin(t * 0.3 + n) * 0.8; a.z = z + Math.cos(t * 0.25 + n) * 0.8;
      a.y = Math.min(SURF - 2.5, base + Math.sin(t * 0.4 + n) * 1.2); a.ang = t * 0.1;
    };
  }
  // ---------- bancs de poissons : en rond à côté du tuyau, deux qui traversent dessous ----------
  for (let n = 0; n < SEALIFE.poissons.count; n++) {
    const a = make('poissons');
    if (n < 2) crossing(a, crossI(), 4.5, 0.22 + n * 0.04, 36);
    else {
      const s = besideSpot(16, 28); // (le banc tourne en rond : assez loin pour ne jamais toucher le tuyau)
      circle(a, s.x, s.z, 4 + rng.next() * 4, Math.min(SURF - 2, s.floor + 3 + rng.next() * 5), (rng.next() < 0.5 ? -1 : 1) * (0.25 + rng.next() * 0.15));
    }
  }
  // ---------- méduses : elles dérivent lentement vers le haut, puis repartent du fond ----------
  for (let n = 0; n < SEALIFE.meduse.count; n++) {
    const a = make('meduse');
    const under = n % 4 === 0;
    const s = under ? (() => { const i = wetI(), [x, z] = P(i, rng.range(-6, 6)); return { x, z, floor: heightAt(x, z), top: track.hill[i] - 5.5 }; })() : { ...besideSpot(4.5, 13), top: SURF - 2 };
    const h0 = Math.max(s.floor + 1, under ? s.floor + 1 : -12), span = Math.max(1, s.top - h0), sp = 0.22 + rng.next() * 0.18;
    a.move = (t) => {
      a.x = s.x + Math.sin(t * 0.3) * 0.8;
      a.z = s.z + Math.cos(t * 0.27) * 0.8;
      a.y = h0 + ((t * sp) % span);
      a.ang = t * 0.1;
    };
  }
  // ---------- tortues et raies : grands passages sous la route et le long du tuyau ----------
  // (centre du cercle à plus de rayon + 5 m du tuyau : elles ne le traversent jamais)
  for (let n = 0; n < SEALIFE.tortue.count; n++) {
    const a = make('tortue');
    if (n === 0) crossing(a, crossI(), 3, 0.09, 40);
    else { const s = besideSpot(14 + 5, 34); circle(a, s.x, s.z, 14, Math.min(SURF - 2.5, s.floor + 4), 0.06 * (n % 2 ? 1 : -1)); }
  }
  for (let n = 0; n < SEALIFE.raie.count; n++) {
    const a = make('raie');
    if (n < 2) crossing(a, crossI(), 4 + n, 0.11 + n * 0.03, 42);
    else { const s = besideSpot(12 + 5, 32); circle(a, s.x, s.z, 12, s.floor + 2, 0.09 * (n % 2 ? 1 : -1)); }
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
