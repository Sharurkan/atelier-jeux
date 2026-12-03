// La vie autour des Abysses, en vrais modèles 3D (Sketchfab CC-BY, voir assets/CREDITS.txt) :
// - dehors : mouettes posées sur les poteaux du ponton, qui s'envolent quand on passe près d'elles,
//   petits crabes qui dansent au bord de la route, oiseaux qui tournent dans le ciel, bateau de pêche ;
// - dessous : un groupe d'orques qui tourne autour du mont, un sous-marin phares allumés au-dessus du gouffre.
import { THREE } from '@kit/three.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries as mergeBuffers } from 'three/addons/utils/BufferGeometryUtils.js';
import { prepare, farSight, glowSkin } from './abyssdeco.js';
import { paint, mergeGeometries } from './models.js';
import { createEscort, faceMotion } from './abyssescort.js';

export const LIFE_MODELS = ['mouette', 'crabe', 'bateau', 'orque', 'sous-marin'];

const T = {
  gulls: 5, // posées sur le ponton
  gullSize: 1.6, // m d'envergure
  scareDist: 15, // m : elles s'envolent quand le joueur arrive à cette distance
  birds: 2, // dans le ciel
  crabs: 3,
  crabSize: 0.9,
  boatSize: 17,
  orcas: 3,
  orcaSize: 8,
  orcaR: 112, // rayon de leur cercle autour du mont
  orcaSpeed: 0.11, // rad/s
  orcaCallCd: 14,
  subSize: 16,
  subSpeed: 0.045,
  subPingCd: 9,
};

/** Fusionne les morceaux d'un modèle animé qui partagent le même squelette (1 draw call au lieu de 5). */
function mergeSkinned(root) {
  const list = [];
  root.traverse((o) => { if (o.isSkinnedMesh) list.push(o); });
  if (list.length < 2) return;
  const a = list[0];
  const same = list.every((o) => o.parent === a.parent && o.skeleton.bones.length === a.skeleton.bones.length && o.skeleton.bones.every((b, n) => b === a.skeleton.bones[n]) && o.bindMatrix.equals(a.bindMatrix));
  if (!same) return;
  const geos = list.map((o) => {
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'skinIndex', 'skinWeight'].includes(k)) g.deleteAttribute(k);
    const c = o.material.color ?? new THREE.Color('#ffffff'), n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) arr.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  });
  const merged = new THREE.SkinnedMesh(mergeBuffers(geos), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  merged.frustumCulled = false;
  a.parent.add(merged);
  merged.bind(a.skeleton, a.bindMatrix);
  for (const o of list) o.removeFromParent();
}

/** Modèle centré, mis à l'échelle (grand côté = size), dans un groupe ; yaw : pour regarder vers +z. */
function fit(m, size, yaw = 0, src = m.scene) {
  const k = size / Math.max(m.size.x, m.size.y, m.size.z);
  const c = m.box.getCenter(new THREE.Vector3());
  const inner = new THREE.Group();
  inner.rotation.y = yaw;
  src.scale.setScalar(k);
  src.position.set(-c.x * k, -c.y * k, -c.z * k);
  inner.add(src);
  const root = new THREE.Group();
  root.add(inner);
  return { root, k, h: m.size.y * k };
}

/**
 * surface : hauteur de la mer ; boatAt : {x, z} du bateau ; subC : centre et rayon du cercle du sous-marin.
 */
export function createLife({ scene, track, rng, gltfs, surface, boatAt, subC, colors }) {
  const { N, cx, cz, nx, nz, hill } = track;
  const events = { takeoff: 0, orca: 0, ping: 0 };
  const glowTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(cv);
  })();
  const deck = [];
  for (let i = 0; i < N; i++) if (hill[i] >= surface - 0.5) deck.push(i);

  // ---------- Mouettes (posées, puis envolées) et oiseaux du ciel ----------
  mergeSkinned(gltfs['mouette'].scene);
  const gullM = prepare(gltfs['mouette']);
  gullM.scene.traverse((o) => { if (o.isMesh && o.geometry.attributes.color) o.material.vertexColors = true; });
  const flap = gullM.animations[0];
  const makeGull = (scale) => {
    const g = cloneSkinned(gullM.scene);
    const f = fit(gullM, T.gullSize * scale, -Math.PI / 2, g); // (la tête du modèle est vers +x)
    const mixer = new THREE.AnimationMixer(g);
    const act = mixer.clipAction(flap);
    act.play();
    scene.add(f.root);
    return { root: f.root, inner: f.root.children[0], mixer, act, h: f.h };
  };
  const gulls = [];
  {
    const posts = [];
    for (const i of deck) if (i % 4 === 0) for (const s of [1, -1]) posts.push([i, s]);
    for (let q = 0; q < T.gulls && posts.length; q++) {
      const [i, s] = posts.splice(Math.floor(rng.next() * posts.length), 1)[0];
      const lat = s * (track.wallAt + 0.4);
      const g = makeGull(rng.range(0.9, 1.15));
      const home = new THREE.Vector3(cx[i] + nx[i] * lat, hill[i] + 1.1 + g.h * 0.3, cz[i] + nz[i] * lat);
      g.inner.scale.z = 0.3; // (ailes repliées le long du corps)
      gulls.push({ ...g, home, yaw0: rng.range(0, Math.PI * 2), state: 0, t: 0, vel: new THREE.Vector3(), peck: rng.range(1, 4) });
    }
  }
  const birds = [];
  for (let q = 0; q < T.birds; q++) {
    const g = makeGull(rng.range(1.1, 1.5));
    g.act.timeScale = rng.range(0.7, 1);
    g.mixer.setTime(rng.next());
    birds.push({ ...g, r: rng.range(28, 75), y: surface + rng.range(16, 34), th: rng.range(0, Math.PI * 2), w: rng.range(0.18, 0.32) * (rng.next() < 0.3 ? -1 : 1) });
  }
  const birdC = { x: cx[deck[0] ?? 0], z: cz[deck[0] ?? 0] };

  // ---------- Petits crabes au bord de la route du ponton ----------
  const crabs = [];
  {
    const src = gltfs['crabe'].scene;
    const floor = [];
    src.traverse((o) => { if (o.isMesh && /floor/i.test(o.material?.name ?? '')) floor.push(o); });
    for (const o of floor) o.removeFromParent();
    const m = prepare(gltfs['crabe']);
    m.scene.traverse((o) => { if (o.isMesh) { o.material.color.set(colors.crab); o.material.emissive = new THREE.Color(colors.crabGlow); } });
    for (let q = 0; q < T.crabs && deck.length; q++) {
      const i = deck[Math.floor(rng.next() * deck.length)];
      const s = rng.next() < 0.5 ? 1 : -1;
      const g = cloneSkinned(m.scene);
      const f = fit(m, T.crabSize * rng.range(0.8, 1.2), 0, g);
      const mixer = new THREE.AnimationMixer(g);
      const act = mixer.clipAction(m.animations[0]);
      act.play();
      act.timeScale = rng.range(0.8, 1.3);
      mixer.setTime(rng.next() * 2);
      scene.add(f.root);
      const lat = s * (track.wallAt - 0.9);
      crabs.push({ root: f.root, mixer, i, lat, h: f.h, ph: rng.range(0, 6), dir: s });
    }
  }

  // ---------- Bateau de pêche qui flotte (fusionné : 1 draw call) ----------
  const boat = (() => {
    const src = gltfs['bateau'];
    const parts = [];
    src.scene.updateMatrixWorld(true);
    const tint = (mat) => {
      const n = mat.name ?? '';
      if (/glass/i.test(n)) return colors.boatGlass;
      if (/hull/i.test(n)) return colors.boatHull;
      if (/cabin/i.test(n)) return colors.boatCabin;
      return mat.color ?? '#ffffff';
    };
    src.scene.traverse((o) => { if (o.isMesh) parts.push(paint(o.geometry.clone().applyMatrix4(o.matrixWorld), tint(o.material))); });
    const geo = mergeGeometries(parts);
    geo.computeBoundingBox();
    const b = geo.boundingBox, sz = b.getSize(new THREE.Vector3());
    const k = T.boatSize / Math.max(sz.x, sz.z);
    // la coque : un peu plus d'un tiers sous l'eau
    geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y - sz.y * 0.24, -(b.min.z + b.max.z) / 2).scale(k, k, k);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    farSight(mat, 0.5);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(boatAt.x, surface, boatAt.z);
    mesh.rotation.y = boatAt.yaw ?? 0;
    scene.add(mesh);
    return mesh;
  })();

  // ---------- Orques : un groupe qui tourne autour du mont ----------
  const orcas = [];
  {
    const m = prepare(gltfs['orque']);
    const swim = m.animations.find((a) => a.name.endsWith('Swim')) ?? m.animations[0];
    for (let q = 0; q < T.orcas; q++) {
      const g = cloneSkinned(m.scene);
      g.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); glowSkin(o.material, '#bfe8ff', 0.3, 0.15); } });
      const f = fit(m, T.orcaSize * (q === 0 ? 1.15 : rng.range(0.75, 0.95)), 0, g);
      const mixer = new THREE.AnimationMixer(g);
      const act = mixer.clipAction(swim);
      act.play();
      act.timeScale = rng.range(0.9, 1.1);
      mixer.setTime(rng.next());
      scene.add(f.root);
      // en formation : décalés sur le cercle, en hauteur et sur le côté
      orcas.push({ root: f.root, mixer, th: -q * 0.09, dr: q === 0 ? 0 : (q % 2 ? 7 : -7), dy: q * 2.5, ph: rng.range(0, 6), prev: { x: 0, z: 0, yaw: 0 }, off: { ahead: -q * 7, lat: q === 0 ? 0 : (q % 2 ? 6 : -5), up: q * 2.5 } });
    }
  }
  const pod = { th: rng.range(0, Math.PI * 2), cd: 6, x: 0, z: 0 };
  // (elles viennent nager à côté du kart quand il passe près d'elles)
  const podEscort = createEscort(track, { near: 130, dur: 15, cd: 28, ahead: 20, lat: 15, up: 1.5 });
  const homeV = new THREE.Vector3();

  // ---------- Sous-marin aux phares allumés ----------
  const sub = (() => {
    // (sans la mine accrochée ni la torpille : juste le sous-marin)
    const bombs = [];
    gltfs['sous-marin'].scene.traverse((o) => { if (o.isMesh && /bomb/i.test(o.material?.name ?? '')) bombs.push(o); });
    for (const o of bombs) o.removeFromParent();
    const m = prepare(gltfs['sous-marin']);
    m.scene.traverse((o) => { if (o.isMesh) { o.material.emissive = new THREE.Color(colors.subGlow); farSight(o.material, 0.4); } });
    const f = fit(m, T.subSize, Math.PI, m.scene); // (le nez du modèle est vers −x)
    const mixer = m.animations[0] ? new THREE.AnimationMixer(m.scene) : null;
    if (mixer) mixer.clipAction(m.animations[0]).play();
    // phares : deux halos à l'avant et un cône de lumière
    const nose = new THREE.Group();
    nose.position.set(-T.subSize * 0.5, -T.subSize * 0.04, 0);
    nose.rotation.y = Math.PI;
    f.root.children[0].add(nose);
    const spr = (size, op) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: colors.subLight, transparent: true, opacity: op, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
      s.scale.setScalar(size);
      nose.add(s);
      return s;
    };
    spr(7, 0.9);
    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 7, 34, 16, 1, true).translate(0, -17, 0).rotateZ(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: colors.subLight, transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }),
    );
    cone.rotation.z = -0.25; // (le faisceau éclaire un peu vers le bas)
    nose.add(cone);
    scene.add(f.root);
    return { root: f.root, mixer, th: rng.range(0, Math.PI * 2), cd: 4, x: 0, z: 0 };
  })();

  const tmpV = new THREE.Vector3();
  let scared = 0;
  return {
    events,
    boat,
    sub,
    pod,
    /** pl : {x, y, z, cx, cy, cz} du joueur et de la caméra ; under : caméra sous l'eau. */
    update(dt, time, pl, under) {
      const above = !under;
      // mouettes : posées (petits coups de bec), elles s'envolent devant le joueur
      for (const g of gulls) {
        if (g.state === 0) {
          const dx = g.home.x - pl.x, dz = g.home.z - pl.z;
          g.root.position.copy(g.home);
          g.peck -= dt;
          const bob = g.peck < 0 ? Math.sin(-g.peck * 12) * 0.25 : 0;
          if (g.peck < -0.5) g.peck = rng.range(1.5, 4);
          g.root.rotation.set(bob, g.yaw0, 0);
          if (pl.moving && dx * dx + dz * dz < T.scareDist * T.scareDist && Math.abs(pl.y - g.home.y) < 8) {
            // envol : en s'éloignant du joueur, vers le haut
            const d = Math.hypot(dx, dz) || 1;
            g.vel.set((dx / d) * 5 + rng.range(-1.5, 1.5), 4.5, (dz / d) * 5 + rng.range(-1.5, 1.5));
            g.state = 1;
            g.t = 0;
            g.act.timeScale = 1.6;
            events.takeoff++;
            scared++;
          }
        } else if (g.state === 1) {
          g.t += dt;
          g.vel.y += dt * 1.5;
          g.vel.x *= 1 + dt * 0.3;
          g.vel.z *= 1 + dt * 0.3;
          g.root.position.addScaledVector(g.vel, dt);
          g.root.rotation.set(-0.35, Math.atan2(g.vel.x, g.vel.z), 0);
          if (g.t > 9) g.state = 2;
        }
        // de retour à leur poteau quand le joueur est sous l'eau
        if (g.state === 2 && pl.y < surface - 8) { g.state = 0; g.act.timeScale = 1; g.inner.scale.z = 0.3; }
        const gx = g.root.position.x - pl.cx, gz = g.root.position.z - pl.cz;
        g.root.visible = above && g.state !== 2 && gx * gx + gz * gz < 90 * 90;
        if (g.root.visible) {
          if (g.state === 1) g.mixer.update(dt);
          else g.mixer.setTime(0.42); // (ailes à plat, repliées par l'échelle)
          const wz = g.state === 1 ? 1 : 0.3;
          g.inner.scale.z += (wz - g.inner.scale.z) * Math.min(1, dt * 8);
        }
      }
      // oiseaux qui planent en cercle au-dessus du ponton
      for (const b of birds) {
        b.th += b.w * dt;
        b.root.position.set(birdC.x + Math.cos(b.th) * b.r, b.y + Math.sin(time * 0.5 + b.r) * 2, birdC.z + Math.sin(b.th) * b.r);
        const sd = b.w > 0 ? 1 : -1;
        b.root.rotation.set(0, Math.atan2(-Math.sin(b.th) * sd, Math.cos(b.th) * sd), -0.25 * sd);
        b.root.visible = above;
        if (above) b.mixer.update(dt * (0.6 + 0.5 * Math.max(0, Math.sin(time * 0.7 + b.r)))); // (battements, puis vol plané)
      }
      // crabes : pas chassés, sur le côté, en dansant
      for (const c of crabs) {
        const s = Math.sin(time * 0.8 + c.ph) * 1.6;
        const i = (c.i + Math.round(s / track.step) + N) % N;
        c.root.position.set(cx[i] + nx[i] * c.lat, hill[i] + c.h * 0.5, cz[i] + nz[i] * c.lat);
        c.root.rotation.y = Math.atan2(nx[i] * c.dir, nz[i] * c.dir); // (face à la route)
        const dx = c.root.position.x - pl.cx, dz = c.root.position.z - pl.cz;
        c.root.visible = above && dx * dx + dz * dz < 45 * 45;
        if (c.root.visible) c.mixer.update(dt);
      }
      // bateau : tangage
      boat.position.y = surface + Math.sin(time * 0.9) * 0.25;
      boat.rotation.x = Math.sin(time * 0.7) * 0.04;
      boat.rotation.z = Math.sin(time * 0.9 + 1) * 0.05;

      // orques
      pod.th += T.orcaSpeed * dt;
      for (const o of orcas) {
        const th = pod.th + o.th, r = T.orcaR + o.dr;
        const y = 21 + o.dy + Math.sin(time * 0.8 + o.ph) * 2.5;
        homeV.set(Math.cos(th) * r, y, Math.sin(th) * r);
        const k = podEscort.update(dt, pl, homeV, o.off, o === orcas[0], under);
        if (k > 0) homeV.y = Math.min(homeV.y + Math.sin(time * 0.8 + o.ph) * 1.2, surface - 4); // (sous l'eau)
        o.root.position.copy(homeV);
        faceMotion(o.root, o.prev, dt, 4);
        o.root.rotation.x = Math.cos(time * 0.8 + o.ph) * 0.15;
        const dx = o.root.position.x - pl.cx, dz = o.root.position.z - pl.cz;
        o.root.visible = under && (k > 0 || dx * dx + dz * dz < 160 * 160);
        if (o.root.visible) o.mixer.update(dt);
      }
      pod.x = Math.cos(pod.th) * T.orcaR;
      pod.z = Math.sin(pod.th) * T.orcaR;
      if (pod.cd > 0) pod.cd -= dt;
      if (under && pod.cd <= 0 && (pod.x - pl.x) ** 2 + (pod.z - pl.z) ** 2 < 45 * 45) { pod.cd = T.orcaCallCd; events.orca = 1; }

      // sous-marin : il tourne au-dessus du gouffre, dans l'autre sens que la baleine
      sub.th -= T.subSpeed * dt;
      sub.x = subC.x + Math.cos(sub.th) * subC.r;
      sub.z = subC.z + Math.sin(sub.th) * subC.r;
      sub.root.position.set(sub.x, subC.y + Math.sin(time * 0.4) * 1, sub.z);
      // le nez (+x) dans le sens de la marche
      tmpV.set(Math.sin(sub.th), 0, -Math.cos(sub.th));
      sub.root.rotation.y = Math.atan2(-tmpV.z, tmpV.x);
      const sx = sub.x - pl.cx, sz = sub.z - pl.cz;
      sub.root.visible = under && sx * sx + sz * sz < 120 * 120;
      if (under && sub.mixer) sub.mixer.update(dt);
      if (sub.cd > 0) sub.cd -= dt;
      if (under && sub.cd <= 0 && (sub.x - pl.x) ** 2 + (sub.z - pl.z) ** 2 < 60 * 60) { sub.cd = T.subPingCd; events.ping = 1; }
    },
    state: () => ({ gullsFlying: gulls.filter((g) => g.state === 1).length, scared, crabs: crabs.length, sub: [Math.round(sub.x), Math.round(sub.z)], pod: [Math.round(pod.x), Math.round(pod.z)], orcaEscorts: podEscort.st.count }),
    gulls,
    focus: { boat, sub: sub.root, orca: orcas[0].root, gull: gulls[0]?.root, bird: birds[0].root, crab: crabs[0]?.root },
  };
}
