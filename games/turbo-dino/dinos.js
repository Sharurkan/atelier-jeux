// Dinosaures animés, modèles réalistes texturés repris de Super Kart Famille (CC-BY 4.0, voir assets/CREDITS.txt).
// - herbivores qui broutent ou marchent en rond, brachio géant près du pont ;
// - meute de raptors qui court à côté du kart sur la ligne droite de départ ;
// - T-rex qui rugit quand on passe devant lui ;
// - mosasaure qui nage dans le lac et saute hors de l'eau ;
// - ptéranodons qui tournent autour du volcan.
import { THREE } from '@kit/three.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * Point d'un cercle (centre cx, cz, rayon R) le plus en face du joueur, pour qu'un saut
 * hors du lac se passe dans son champ de vision. Renvoie la phase, ou null si rien n'est visible.
 */
export function phaseInView(cx, cz, R, player, seen, maxAngle = 0.72, minD = 30, maxD = 200) {
  let best = null, bestA = maxAngle;
  for (let k = 0; k < 32; k++) {
    const p = (k / 32) * Math.PI * 2;
    const x = cx + Math.cos(p) * R, z = cz + Math.sin(p) * R;
    const dx = x - player.x, dz = z - player.z, dist = Math.hypot(dx, dz);
    if (dist < minD || dist > maxD) continue;
    const a = Math.abs(wrap(Math.atan2(dx, dz) - player.ang));
    if (a < bestA && (!seen || seen(player.x, player.z, player.y, x, z))) {
      bestA = a;
      best = p;
    }
  }
  return best;
}

// Réglages par espèce (repris de l'original) : hauteur en m (le kart fait ~2,5 m de long),
// force du relief (normal map), os racine dont la marche avance (remise sur place),
// alias : animation absente → [animation jouée à la place, vitesse], measure : instant de Idle mesuré.
export const SPECIES = {
  trex: { file: 'trex-realiste.glb', far: 'trex-realiste-loin.glb', height: 7, relief: 1, alias: { Walk: ['Run', 0.55] } },
  stego: { file: 'stego-realiste.glb', far: 'stego-realiste-loin.glb', height: 4.2, relief: 1 },
  para: { file: 'para-realiste.glb', far: 'para-realiste-loin.glb', height: 3.6, relief: 0.8, alias: { Walk: ['Idle', 1], Run: ['Idle', 1] } },
  sauro: { file: 'sauropode-troupeau.glb', far: 'sauropode-troupeau-loin.glb', height: 9, relief: 0.8, measure: 7, alias: { Walk: ['Idle', 1], Run: ['Idle', 1], Attack: ['Idle', 1] } },
  raptor: { file: 'velociraptor-pbr.glb', height: 2.2, relief: 1 },
  trice: { file: 'triceratops-lp.glb', height: 3.6, relief: 0.25, root: 'Root001_01' },
  mosa: { file: 'mosasaure.glb', length: 16, relief: 1 },
  ptero: { file: 'pteranodon.glb', span: 13, relief: 1 },
};

// Marche « sur place » : sur l'os racine, la composante de position qui varie le plus est figée.
function inPlace(clip, root) {
  const tr = clip.tracks.find((t) => t.name === root + '.position');
  if (!tr) return;
  const v = tr.values, n = v.length / 3;
  let axis = 0, spread = -1;
  for (let c = 0; c < 3; c++) {
    let mn = Infinity, mx = -Infinity;
    for (let i = 0; i < n; i++) {
      mn = Math.min(mn, v[i * 3 + c]);
      mx = Math.max(mx, v[i * 3 + c]);
    }
    if (mx - mn > spread) {
      spread = mx - mn;
      axis = c;
    }
  }
  let sum = 0;
  for (let i = 0; i < n; i++) sum += v[i * 3 + axis];
  for (let i = 0; i < n; i++) v[i * 3 + axis] = sum / n;
}

/** Prépare un modèle : matériaux Phong (texture + relief, sans reflets métalliques) et mesures. */
function prepare(gltf, sp) {
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const old = o.material;
    o.material = new THREE.MeshPhongMaterial({
      map: old.map, normalMap: old.normalMap, shininess: 12, specular: 0x1a1a1a, side: old.side,
      flatShading: !o.geometry.attributes.normal,
    });
    if (old.normalMap) o.material.normalScale.setScalar(sp.relief);
    old.dispose();
    o.frustumCulled = false; // les squelettes animés sortent de leur boîte
  });
  if (sp.root) for (const c of gltf.animations) if (c.name === 'Walk' || c.name === 'Run') inPlace(c, sp.root);
  if (sp.span) for (const c of gltf.animations) c.tracks = c.tracks.filter((t) => t.name.endsWith('.quaternion'));
  // mesure dans la pose de repos animée (la pose de liaison n'est pas debout sur le sol)
  const pose = gltf.animations.find((a) => a.name === 'Idle' || a.name === 'Nager' || a.name === 'plane') ?? gltf.animations[0];
  const mixer = new THREE.AnimationMixer(gltf.scene);
  if (pose) mixer.clipAction(pose).play();
  mixer.setTime(sp.measure ?? 0);
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (o.isSkinnedMesh) {
      o.skeleton.update(); // sinon les matrices des os sont vides et la mesure est fausse
      o.computeBoundingBox();
    }
  });
  const box = new THREE.Box3().setFromObject(gltf.scene);
  mixer.stopAllAction();
  mixer.uncacheRoot(gltf.scene);
  const size = box.getSize(new THREE.Vector3());
  return { scene: gltf.scene, animations: gltf.animations, box, size, sp };
}

/** Charge tous les modèles (version complète + version « loin »). */
export async function loadDinoModels(loader, url) {
  const out = {};
  await Promise.all(Object.entries(SPECIES).map(async ([key, sp]) => {
    out[key] = prepare(await loader.loadAsync(url(sp.file)), sp);
    if (sp.far) out[key + 'Far'] = prepare(await loader.loadAsync(url(sp.far)), sp);
  }));
  return out;
}

/** Une copie animée. size : hauteur (dinos), longueur (mosasaure) ou envergure (ptéro), en m. */
export function makeDino(m, size, rng) {
  const model = cloneSkinned(m.scene);
  const sp = m.sp;
  const ref = sp.span ? m.size.x : sp.length ? Math.max(m.size.x, m.size.z) : m.size.y;
  const k = size / ref;
  model.scale.setScalar(k);
  model.position.y = sp.length || sp.span ? -((m.box.min.y + m.box.max.y) / 2) * k : -m.box.min.y * k;
  model.rotation.y = sp.yaw ?? 0;
  const root = new THREE.Group();
  root.add(model);
  const mixer = new THREE.AnimationMixer(model);
  const find = (n) => m.animations.find((a) => a.name === n);
  const d = { root, model, mixer, current: null, action: null, length: Math.max(m.size.x, m.size.z) * k, x: 0, y: 0, z: 0, ang: 0, pitch: 0 };
  d.play = (name, fade = 0.3) => {
    if (d.current === name) return;
    let clipName = name, speed = 1;
    if (!find(name) && sp.alias?.[name]) [clipName, speed] = sp.alias[name];
    const clip = find(clipName) ?? find('Idle') ?? m.animations[0];
    const next = mixer.clipAction(clip);
    next.timeScale = speed;
    next.reset().play();
    if (d.action && d.action !== next) d.action.crossFadeTo(next, fade, false);
    d.action = next;
    d.current = name;
  };
  d.desync = () => mixer.update(rng.range(0, 4));
  return d;
}

/**
 * models : résultat de loadDinoModels
 * place : (minClear, maxClear) -> [x, z] libre près de la piste
 * spots : { giant, trex, lake: {x, z, r}, lakeAng, volcano: {x, z}, volcanoTop }
 */
export function createDinos({ scene, track, models, rng, place, spots, blobMat }) {
  const all = [];
  const add = (key, size, x, z, ang, behaviour, anim = 'Idle') => {
    const d = makeDino(models[key], size, rng);
    Object.assign(d, { x, z, y: 0, ang, behaviour, key });
    d.play(anim);
    d.desync();
    scene.add(d.root);
    all.push(d);
    return d;
  };
  const faceTrack = (x, z) => {
    const n = track.nearest(x, z);
    return Math.atan2(track.cx[n.i] - x, track.cz[n.i] - z);
  };
  const H = (key) => SPECIES[key].height;

  // Brachio géant près du pont : il regarde passer les karts
  add('sauro', 18, spots.giant.x, spots.giant.z, faceTrack(spots.giant.x, spots.giant.z), { type: 'idle' });
  // Troupeau de sauropodes de l'autre côté du lac (version allégée)
  for (let n = 0; n < 3; n++) {
    const a = spots.lakeAng + Math.PI + (n - 1) * 0.45;
    const r = spots.lake.r + 14 + n * 4;
    const x = spots.lake.x + Math.cos(a) * r, z = spots.lake.z + Math.sin(a) * r;
    add('sauroFar', H('sauro') * rng.range(0.9, 1.15), x, z, Math.atan2(spots.lake.x - x, spots.lake.z - z), { type: 'idle' }, n === 1 ? 'Eat' : 'Idle');
  }
  // Herbivores qui marchent en rond
  const herd = (key, count, radius, speed, minC, maxC, anim) => {
    const [cx, cz] = place(minC, maxC);
    for (let n = 0; n < count; n++) {
      const phase = (n / count) * Math.PI * 2;
      add(key, H(key.replace('Far', '')) * rng.range(0.85, 1.1), cx, cz, 0, { type: 'circle', cx, cz, radius: radius + n * 2, speed, phase }, anim);
    }
  };
  herd('trice', 3, 7, 0.1, 12, 20, 'Walk');
  herd('stegoFar', 2, 8, 0.09, 12, 22, 'Walk');
  herd('trice', 2, 6, 0.12, 12, 22, 'Walk');
  herd('stego', 2, 7, 0.09, 12, 24, 'Walk');
  // Parasaurolophus qui boivent au lac
  for (let n = 0; n < 3; n++) {
    const a = spots.lakeAng + (n - 1) * 0.3;
    const x = spots.lake.x + Math.cos(a) * (spots.lake.r + 2), z = spots.lake.z + Math.sin(a) * (spots.lake.r + 2);
    add('para', H('para') * rng.range(0.9, 1.1), x, z, Math.atan2(spots.lake.x - x, spots.lake.z - z), { type: 'idle' }, n === 1 ? 'Eat' : 'Idle');
  }
  // T-rex au bord de la piste
  const trex = add('trex', 8, spots.trex.x, spots.trex.z, faceTrack(spots.trex.x, spots.trex.z), { type: 'trex', roared: false, timer: 0 });
  // Meute de raptors (cachés tant que le joueur n'est pas sur leur ligne droite)
  const pack = [];
  for (let n = 0; n < 5; n++) {
    const d = add('raptor', 2.4, 0, 0, 0, { type: 'raptor', s: 0, lat: 0, speed: 0, active: false, k: n }, 'Run');
    d.root.visible = false;
    pack.push(d);
  }
  // Mosasaure dans le lac
  const mosa = add('mosa', 16, spots.lake.x, spots.lake.z, 0, { type: 'mosa', phase: 0, jump: -1, wait: 4 }, 'Nager');
  // Ptéranodons autour du volcan
  for (let n = 0; n < 4; n++) {
    add('ptero', SPECIES.ptero.span * rng.range(0.85, 1.15), 0, 0, 0, {
      type: 'ptero', phase: (n / 4) * Math.PI * 2, radius: 50 + n * 22, h: 24 + n * 7, speed: 0.12 + n * 0.02,
    }, n % 2 ? 'battement' : 'plane');
  }

  // Ptéranodons porteurs : un par kart, cachés tant qu'ils ne portent personne
  const carriers = [];
  for (let n = 0; n < 5; n++) {
    const d = add('ptero', 8.5, 0, -100, 0, { type: 'carrier', away: 0 }, 'battement');
    d.root.visible = false;
    d.action.timeScale = 1.6; // battements énergiques : il porte un kart !
    carriers.push(d);
  }

  // Ombres pastille (dinos au sol seulement)
  const grounded = all.filter((d) => !['ptero', 'mosa', 'carrier'].includes(d.behaviour.type));
  const blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), blobMat, grounded.length);
  blobs.frustumCulled = false;
  scene.add(blobs);

  const events = { roar: 0, raptors: 0, splash: 0, splashX: 0, splashZ: 0 };
  let armed = true; // la meute repart à chaque passage sur sa ligne droite
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3();
  const UP = THREE.Object3D.DEFAULT_UP;

  function update(dt, player, camera, raptorSeg, karts) {
    const N = track.N;
    // porteurs : au-dessus de leur kart (piqué au début), puis s'envolent quand ils le lâchent
    for (let n = 0; n < carriers.length && karts; n++) {
      const d = carriers[n], k = karts[n], b = d.behaviour;
      if (k.carry) {
        const swoop = 1 - Math.min(1, k.carryT / 0.45);
        d.root.visible = true;
        d.x = k.x - Math.sin(k.ang) * swoop * 10;
        d.z = k.z - Math.cos(k.ang) * swoop * 10;
        d.y = k.y + 2.6 + swoop * swoop * 14;
        d.ang = k.ang;
        d.pitch = -0.15;
        b.away = 1.6;
      } else if (b.away > 0) {
        b.away -= dt;
        d.x += Math.sin(d.ang) * 22 * dt;
        d.z += Math.cos(d.ang) * 22 * dt;
        d.y += 9 * dt;
        d.pitch = -0.4;
        if (b.away <= 0) d.root.visible = false;
      }
    }
    const inSeg = (i) => (i - raptorSeg[0] + N) % N < (raptorSeg[1] - raptorSeg[0] + N) % N;
    if (!inSeg(player.idx)) armed = true;
    if (armed && !pack[0].behaviour.active && inSeg(player.idx) && player.speed > 15) {
      armed = false;
      events.raptors++;
      for (const d of pack) {
        const b = d.behaviour;
        b.active = true;
        b.s = player.idx + 4 + b.k * 7 - 10 * (b.k % 2);
        b.lat = (track.wallAt + 5 + (b.k % 3) * 2.5) * (b.k % 2 ? 1 : -1);
        b.speed = 27 + b.k * 0.8;
        d.root.visible = true;
      }
    }
    for (const d of all) {
      const b = d.behaviour;
      if (b.type === 'circle') {
        b.phase += (dt * b.speed * 10) / b.radius;
        d.x = b.cx + Math.cos(b.phase) * b.radius;
        d.z = b.cz + Math.sin(b.phase) * b.radius;
        d.ang = Math.atan2(-Math.sin(b.phase), Math.cos(b.phase));
      } else if (b.type === 'raptor' && b.active) {
        b.s += (b.speed * dt) / track.step;
        const i = ((Math.floor(b.s) % N) + N) % N;
        d.x = track.cx[i] + track.nx[i] * b.lat;
        d.z = track.cz[i] + track.nz[i] * b.lat;
        d.y = Math.max(0, track.hill[i] - Math.abs(b.lat) * 0.3);
        d.ang = track.ang[i];
        if (!inSeg(i)) {
          b.active = false;
          d.root.visible = false;
        }
      } else if (b.type === 'trex') {
        const dx = player.x - d.x, dz = player.z - d.z, dist = Math.hypot(dx, dz);
        if (dist < 50) d.ang += wrap(Math.atan2(dx, dz) - d.ang) * Math.min(1, dt * 2);
        if (!b.roared && dist < 46) {
          b.roared = true;
          b.timer = 2.4;
          d.play('Attack', 0.15);
          events.roar++;
        }
        if (b.timer > 0 && (b.timer -= dt) <= 0) d.play('Idle');
        if (dist > 90) b.roared = false;
      } else if (b.type === 'mosa') {
        // nage en rond, le dos à fleur d'eau ; saute quand le joueur est assez près pour le voir
        const L = spots.lake;
        const R = L.r * 0.55;
        b.phase += (dt * 7) / R;
        d.x = L.x + Math.cos(b.phase) * R;
        d.z = L.z + Math.sin(b.phase) * R;
        d.ang = Math.atan2(-Math.sin(b.phase), Math.cos(b.phase));
        if (b.jump < 0) {
          d.y = -0.5; // le dos dépasse de l'eau
          d.pitch = 0;
          b.wait -= dt;
          const p = b.wait <= 0 ? phaseInView(L.x, L.z, R, player, L.seen) : null;
          if (p !== null) {
            b.phase = p; // il saute là où le joueur regarde
            d.x = L.x + Math.cos(p) * R;
            d.z = L.z + Math.sin(p) * R;
            b.jump = 0;
            events.splash++;
            events.splashX = d.x;
            events.splashZ = d.z;
          }
        } else {
          b.jump += dt / 2.2;
          d.y = -0.5 + 13 * Math.sin(Math.PI * b.jump);
          d.pitch = -Math.cos(Math.PI * b.jump) * 0.9; // nez en l'air à la montée, en bas à la descente
          if (b.jump >= 1) {
            b.jump = -1;
            b.wait = 7;
            events.splash++;
            events.splashX = d.x;
            events.splashZ = d.z;
          }
        }
      } else if (b.type === 'ptero') {
        b.phase += (dt * b.speed * 30) / b.radius;
        d.x = spots.volcano.x + Math.cos(b.phase) * b.radius;
        d.z = spots.volcano.z + Math.sin(b.phase) * b.radius;
        d.y = b.h + Math.sin(b.phase * 3) * 4;
        d.ang = Math.atan2(-Math.sin(b.phase), Math.cos(b.phase));
      }
      // animation seulement si proche de la caméra
      const cdx = d.x - camera.position.x, cdz = d.z - camera.position.z;
      if (cdx * cdx + cdz * cdz < 280 * 280 && d.root.visible) d.mixer.update(dt);
    }
  }

  function render() {
    for (const d of all) {
      d.root.position.set(d.x, d.y, d.z);
      d.root.rotation.set(d.pitch, d.ang, d.behaviour.type === 'ptero' ? -0.35 : 0, 'YXZ');
      d.root.position.y = d.y;
    }
    for (let n = 0; n < grounded.length; n++) {
      const d = grounded[n];
      const s = d.root.visible ? d.length * 0.5 : 0;
      blobs.setMatrixAt(n, tmpM.compose(tmpV.set(d.x, d.y + 0.08, d.z), tmpQ.setFromAxisAngle(UP, d.ang), tmpS.set(s * 0.45, 1, s)));
    }
    blobs.instanceMatrix.needsUpdate = true;
  }

  const dbg = () => all.map((d) => [Math.round(d.x), Math.round(d.z), +d.y.toFixed(1), d.root.visible, d.key, d.current]);
  return { update, render, events, trex, mosa, count: all.length, dbg, all };
}
