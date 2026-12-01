// Dinosaures animés, modèles réalistes texturés repris de Super Kart Famille (CC-BY 4.0, voir assets/CREDITS.txt).
// - herbivores qui broutent ou marchent en rond, brachio géant près du pont ;
// - meute de raptors qui court à côté du kart sur la ligne droite de départ ;
// - T-rex qui rugit quand on passe devant lui ;
// - mosasaure qui nage dans le lac et saute hors de l'eau ;
// - ptéranodons qui tournent autour du volcan.
import { THREE } from '@kit/three.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const JAW_AXIS = new THREE.Vector3(0, 0, 1), JAW_OPEN = 0.75; // axe local de l'os bn_Jaw qui abaisse la mâchoire // rad : gueule grande ouverte
const jawQ = new THREE.Quaternion();
const TREX_SHUT = -0.12; // (gueule du T-rex fermée hors attaque)
const headP = new THREE.Vector3(), headP2 = new THREE.Vector3(); // (position de la tête du T-rex, pour viser le kart)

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
  mega: { file: 'megalodon.glb', length: 18, relief: 1 },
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
  const pose = gltf.animations.find((a) => ['Idle', 'Nager', 'plane'].includes(a.name) || a.name.endsWith('|Swim')) ?? gltf.animations[0];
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
export function makeDino(m, size, rng, center = false) {
  const model = cloneSkinned(m.scene);
  const sp = m.sp;
  const ref = sp.span ? m.size.x : sp.length ? Math.max(m.size.x, m.size.z) : m.size.y;
  const k = size / ref;
  model.scale.setScalar(k);
  model.position.y = sp.length || sp.span ? -((m.box.min.y + m.box.max.y) / 2) * k : -m.box.min.y * k;
  if (center) {
    // centré en largeur et en longueur (le brachio enjambe la route)
    model.position.x = -((m.box.min.x + m.box.max.x) / 2) * k;
    model.position.z = -((m.box.min.z + m.box.max.z) / 2) * k;
  }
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
  const add = (key, size, x, z, ang, behaviour, anim = 'Idle', center = false) => {
    const d = makeDino(models[key], size, rng, center);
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
  // (géant, au bord de la route : il se penche au-dessus et tente de croquer le kart)
  const trex = (() => {
    const i = spots.trexI, lat = spots.trexLat;
    const x = track.cx[i] + track.nx[i] * lat, z = track.cz[i] + track.nz[i] * lat;
    const sg = Math.sign(lat) || 1;
    const t = add('trex', spots.trexSize ?? 14, x, z, faceTrack(x, z), {
      type: 'trex', i, base: faceTrack(x, z), roared: false, clac: false, timer: 0, lean: 0, jaw: 0, shut: 0,
      // attaque : il recule la tête, se jette vers la route (lunge, m), plonge (pitch) et claque juste devant le kart
      x0: x, z0: z, dx: -track.nx[i] * sg, dz: -track.nz[i] * sg, lunge: 0, pitch: 0, phase: 0, strikeT: 0, recoil: 0,
    });
    // mâchoire pilotée par le jeu (os bn_Jaw), comme dans l'original ; tête (bn_Head) pour viser le kart
    t.model.traverse((o) => {
      if (o.isBone && !t.jawBone && o.name.startsWith('bn_Jaw')) t.jawBone = o;
      if (o.isBone && !t.headBone && o.name.startsWith('bn_Head')) t.headBone = o;
      if (o.isBone && !t.mouthBone && o.name.startsWith('bn_Tongue3')) t.mouthBone = o; // (bout de la langue : le milieu de la gueule)
    });
    if (t.jawBone) t.jawRest = t.jawBone.quaternion.clone();
    t.y = spots.trexY ?? 0;
    return t;
  })();
  // Meute de raptors (cachés tant que le joueur n'est pas sur leur ligne droite)
  const pack = [];
  for (let n = 0; n < 5; n++) {
    const d = add('raptor', 2.6, 0, 0, 0, { type: 'raptor', s: 0, lat: 0, speed: 0, active: false, k: n, off: [-2, 4, 9, -6, 14][n], peel: 0 }, 'Run');
    d.root.visible = false;
    pack.push(d);
  }
  // Ptéranodons autour du volcan
  for (let n = 0; n < 4; n++) {
    add('ptero', SPECIES.ptero.span * rng.range(0.85, 1.15), 0, 0, 0, {
      type: 'ptero', phase: (n / 4) * Math.PI * 2, radius: 50 + n * 22, h: 24 + n * 7, speed: 0.12 + n * 0.02,
    }, n % 2 ? 'battement' : 'plane');
  }

  // Public de l'arrivée : herbivores qui regardent la course (animation de repos)
  for (const c of spots.crowd ?? []) {
    const d = add(c.key, H(c.key) * rng.range(0.9, 1.15), c.x, c.z, c.ang, { type: 'idle' }, rng.chance(0.5) ? 'Idle' : 'Eat');
    d.y = 0;
  }
  // Ptéranodons posés sur le pont en tronc : ils s'envolent quand le joueur arrive
  const perched = [];
  for (const p of spots.perch ?? []) {
    const d = add('ptero', 6.5 * rng.range(0.9, 1.1), p.x, p.z, p.ang, { type: 'perch', ...p, t: -1, dir: rng.sign() }, 'plane');
    d.y = p.y;
    d.action.timeScale = 0;
    perched.push(d);
  }

  // Meute qui traverse la route juste après le dernier tremplin : on saute par-dessus
  const crossers = [];
  if (spots.jumpI != null) {
    for (let n = 0; n < 7; n++) {
      const d = add('raptor', 2.6, 0, 0, 0, { type: 'cross', k: n, s: 5 + (n % 3) * 4.5, lat: -45 + n * 13, start: false }, 'Run');
      d.action.timeScale = 1.6;
      crossers.push(d);
    }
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
  const grounded = all.filter((d) => !['ptero', 'mosa', 'carrier', 'perch'].includes(d.behaviour.type));
  /** L'échantillon i est-il sur le dernier tremplin (celui des raptors) ? */
  /** CLAC : le T-rex referme la gueule (le kart vient de sauter au travers, ou il est passé). */
  function close(d) {
    const b = d.behaviour;
    if (b.phase !== 4) return;
    b.clac = true;
    b.shut = 0.35;
    events.clac++;
    b.phase = 3;
    b.recoil = 1;
  }
  const overJump = (i) => {
    if (spots.jumpI == null) return false;
    const d = (spots.jumpI - i + track.N) % track.N;
    return d < 16 || d > track.N - 8;
  };
  const blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), blobMat, grounded.length);
  blobs.frustumCulled = false;
  scene.add(blobs);

  const events = { roar: 0, raptors: 0, splash: 0, splashX: 0, splashZ: 0, clac: 0, coucou: 0 };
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
        // ils arrivent de derrière en courant, puis tiennent leur place à côté du kart
        b.s = player.idx + player.f - 18 - b.k * 4;
        b.lat = (track.wallAt + 3 + (b.k % 3) * 2.2) * (b.k % 2 ? 1 : -1);
        b.speed = player.speed;
        b.peel = 0;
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
        // vitesse : celle du joueur, plus un rattrapage vers leur place (écart signé le plus court)
        const ps = player.idx + player.f;
        const gap = ((((ps + b.off - b.s) % N) + N * 1.5) % N) - N / 2;
        if (!inSeg(player.idx)) b.peel += dt; // fin de la ligne droite : ils s'écartent et ralentissent
        const want = b.peel > 0 ? player.speed * 0.5 : Math.max(6, player.speed + gap * 2.2);
        b.speed += (want - b.speed) * Math.min(1, dt * 3);
        b.s += (b.speed * dt) / track.step;
        if (b.peel > 0) b.lat += Math.sign(b.lat) * 7 * dt;
        // position et cap interpolés entre deux échantillons : mouvement fluide
        const fi = Math.floor(b.s), f = b.s - fi;
        const i = ((fi % N) + N) % N, j = (i + 1) % N;
        const nxs = track.nx[i] + (track.nx[j] - track.nx[i]) * f, nzs = track.nz[i] + (track.nz[j] - track.nz[i]) * f;
        d.x = track.cx[i] + (track.cx[j] - track.cx[i]) * f + nxs * b.lat;
        d.z = track.cz[i] + (track.cz[j] - track.cz[i]) * f + nzs * b.lat;
        d.y = 0;
        const a0 = track.ang[i];
        d.ang = a0 + wrap(track.ang[j] - a0) * f + (b.peel > 0 ? Math.sign(b.lat) * -0.35 : 0);
        // foulée accordée à la vitesse (les pattes ne glissent pas)
        d.action.timeScale = Math.min(2.6, Math.max(0.5, b.speed / 11));
        if (b.peel > 2.2) {
          b.active = false;
          d.root.visible = false;
        }
      } else if (b.type === 'cross' && b.start) {
        // départ : une seule traversée, juste devant la grille, puis retour au tremplin
        b.lat += 20 * dt;
        const i = (startI + b.k % 3) % N;
        d.x = track.cx[i] + track.nx[i] * b.lat;
        d.z = track.cz[i] + track.nz[i] * b.lat;
        d.y = track.hill[i];
        d.ang = Math.atan2(track.nx[i], track.nz[i]);
        d.root.visible = true;
        if (b.lat > 46) {
          b.start = false;
          b.lat = -46 + b.k * 13;
        }
      } else if (b.type === 'cross') {
        // de gauche à droite en travers de la route, en boucle, à ~16 m/s
        b.lat += 16 * dt;
        if (b.lat > 46) b.lat -= 92;
        const i = (spots.jumpI + Math.round(b.s / track.step)) % N;
        d.x = track.cx[i] + track.nx[i] * b.lat;
        d.z = track.cz[i] + track.nz[i] * b.lat;
        d.y = track.hill[i];
        d.ang = Math.atan2(track.nx[i], track.nz[i]);
        // visibles seulement quand le joueur approche du tremplin (économie de draw calls)
        const before = (spots.jumpI - player.idx + N) % N;
        d.root.visible = before < 140 || (player.idx - spots.jumpI + N) % N < 30;
      } else if (b.type === 'trex') {
        // approche : échantillons avant son point de la route ; passé : échantillons après
        const ahead = (b.i - player.idx + N) % N, after = (player.idx - b.i + N) % N;
        const coming = ahead < 80, passed = after < 45;
        if (coming && !b.roared && ahead < 78) {
          b.roared = true;
          b.timer = 2.6; // (durée du cri : la gueule reste grande ouverte, il pose la tête ensuite)
          // (il rugit bien avant le bond, gueule grande ouverte qui vibre pendant tout le cri)
          events.roar++;
        }
        // 1. il guette ; 2. il lève la tête, gueule ouverte (on le voit venir) ;
        // 3. il pose la tête en travers de la route, gueule grande ouverte : le kart du joueur saute entre ses mâchoires (main.js) ;
        // 4. CLAC juste derrière le kart (close()), il secoue la tête et se redresse
        if (b.phase < 4 && b.phase !== 3 && coming && ahead <= 42) { b.phase = 4; b.strikeT = 0; b.timer = 0; d.play('Idle', 0.25); if (d.action) d.action.time = 0; } // (pas d'animation d'attaque : elle jette la tête en avant)
        else if (b.phase === 0 && coming && ahead <= 48) b.phase = 1;
        if (b.phase === 4 && (passed && after >= 6)) close(d); // (si le kart n'a pas sauté : il claque quand même, derrière lui)
        const roadY = track.height[b.i];
        let tx = track.cx[b.i], tz = track.cz[b.i], ty = roadY + 8, gain = 2;
        let ctrl = d.headBone;
        if (b.phase === 1) {
          // tête levée, au bord de la route
          tx = track.cx[b.i] - b.dx * 11; tz = track.cz[b.i] - b.dz * 11; ty = roadY + 10; gain = 3;
        } else if (b.phase === 4) {
          // le bout de la langue (dans la gueule) au milieu de la route, à la hauteur du bond
          ctrl = d.mouthBone || d.headBone;
          ty = roadY + (spots.trexMouthY ?? 3.6);
          gain = 6;
          b.strikeT += dt;
        } else {
          // (il guette, ou il revient à sa place après la morsure)
          tx = b.x0 + b.dx * 14; tz = b.z0 + b.dz * 14; ty = roadY + 8;
        }
        // pose tenue : une fois la tête en place, elle ne bouge plus du tout (animation figée) jusqu'au CLAC
        const frozen = b.phase === 4 && b.strikeT > 0.3; // (pose figée toujours au même instant de l'animation : tête droite, pas tournée au hasard)
        if (d.action) d.action.timeScale = frozen ? 0 : 1;
        if (!(b.phase === 4 && b.strikeT > 0.9) && ctrl && (coming || passed || b.lunge > 0.05 || Math.abs(b.pitch) > 0.01)) {
          ctrl.getWorldPosition(headP);
          const along = (headP.x - tx) * b.dx + (headP.z - tz) * b.dz; // > 0 : le point a dépassé la cible vers la route
          const resting = (!coming && !passed) || b.phase === 3; // (après la morsure : il se redresse vite, on revoit la route)
          b.lunge = clamp(b.lunge + (resting ? -b.lunge * 3 : -along * gain) * dt, 0, 14);
          // (hors de la pose, le crâne reste à plus de 7,5 m au-dessus de la route : la mâchoire ne touche pas le tronc)
          let floorErr = 0;
          if (b.phase !== 4 && d.headBone) { d.headBone.getWorldPosition(headP2); floorErr = Math.min(0, headP2.y - (roadY + 7.5)); }
          b.pitch = clamp(b.pitch + (resting ? -b.pitch * 3 : (headP.y - ty) * gain * 0.05 + floorErr * 2) * dt, -0.25, 0.55);
        }
        d.x = b.x0 + b.dx * b.lunge;
        d.z = b.z0 + b.dz * b.lunge;
        d.pitch = b.pitch;
        b.lean = clamp(b.lunge / 14, 0, 1); // (lu par les tests)
        // gueule : ouverte en guettant, très grande ouverte en posant la tête, CLAC, puis rouverte pour rugir
        if (b.shut > 0) b.shut -= dt;
        // (gueule fermée en guettant : elle ne s'ouvre en grand qu'au moment de poser la tête, juste avant le bond)
        const wantJaw = b.shut > 0 ? 0 : b.phase === 4 ? 1.0 : b.timer > 0 && b.phase !== 3 ? 0.85 + 0.15 * Math.sin(b.timer * 11) : TREX_SHUT; // (l'animation de repos a la gueule ouverte : on la referme)
        b.jaw += (wantJaw - b.jaw) * Math.min(1, dt * (b.shut > 0 ? 35 : 7));
        // la tête reste en travers de la route (museau vers l'autre bord) ; raté : il secoue la tête
        if (b.recoil > 0) b.recoil = Math.max(0, b.recoil - dt * 1.2);
        const follow = b.phase === 4 ? 0 : coming || passed ? clamp(wrap(Math.atan2(track.cx[(player.idx + 12) % N] - d.x, track.cz[(player.idx + 12) % N] - d.z) - b.base), -0.6, 0.6) : 0;
        // (pose : museau bien perpendiculaire à la route, le kart traverse la gueule de côté, juste derrière les dents de devant)
        const across = b.phase === 4 ? wrap(Math.atan2(b.dx, b.dz) - b.base) : 0;
        const aim = b.base + follow + across + Math.sin(b.recoil * 30) * 0.18 * b.recoil;
        d.ang += wrap(aim - d.ang) * Math.min(1, dt * (b.phase === 4 ? 9 : 4)); // (pose : il se met vite en travers, toujours tourné vers la route)
        if (b.timer > 0 && (b.timer -= dt) <= 0) d.play('Idle');
        if (!coming && !passed) { b.roared = b.clac = false; b.phase = 0; }
      } else if (b.type === 'brachio') {
        const ahead = (b.i - player.idx + N) % N, after = (player.idx - b.i + N) % N;
        if (ahead < 75 && !b.waved) {
          b.waved = true;
          d.play('Eat', 0.8); // il baisse la tête vers la route : coucou !
          events.coucou++;
        }
        if (after > 25 && after < 200 && b.waved) {
          b.waved = false;
          d.play('Idle', 1.2);
        }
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
      } else if (b.type === 'perch') {
        // posé (ailes repliées, immobile) ; envol quand le joueur est à moins de 45 échantillons
        const ahead = (b.i - player.idx + N) % N;
        if (b.t < 0 && ahead < 45) {
          b.t = 0;
          d.play('battement', 0.15);
          d.action.timeScale = 1.8;
          events.flap = (events.flap || 0) + 1;
        }
        if (b.t >= 0) {
          b.t += dt;
          const k = b.t;
          d.x = b.x + b.nx * b.dir * k * k * 4 + Math.sin(b.ang) * k * 9;
          d.z = b.z + b.nz * b.dir * k * k * 4 + Math.cos(b.ang) * k * 9;
          d.y = b.y + k * 6 + k * k * 2;
          d.ang = b.ang + b.dir * Math.min(1.2, k * 0.8);
          d.pitch = -0.3;
          if (b.t > 9) d.root.visible = false;
          if (ahead > 300 && ahead < 600) { // (loin derrière : il revient se poser pour le tour suivant)
            b.t = -1;
            d.x = b.x; d.z = b.z; d.y = b.y; d.ang = b.ang; d.pitch = 0;
            d.root.visible = true;
            d.play('plane');
            d.action.timeScale = 0;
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
      if (cdx * cdx + cdz * cdz < 280 * 280 && d.root.visible) {
        // (la mâchoire repart de sa pose de repos avant le mixer : sinon nos rotations s'additionnent)
        if (d.jawBone) d.jawBone.quaternion.copy(d.jawRest);
        d.mixer.update(dt);
        if (d.jawBone) {
          jawQ.setFromAxisAngle(JAW_AXIS, d.behaviour.jaw * JAW_OPEN);
          d.jawBone.quaternion.multiply(jawQ);
        }
      }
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
  // traversée du départ (les karts attendent qu'elle soit finie)
  let startI = 0;
  function startCrossing(i) {
    startI = i;
    crossers.forEach((d, n) => {
      d.behaviour.start = true;
      d.behaviour.lat = -30 - n * 4.5;
    });
  }
  /** Vrai quand tous les raptors du départ ont quitté la route. */
  const startClear = () => crossers.every((d) => !d.behaviour.start || d.behaviour.lat > track.wallAt + 3);
  return { update, render, events, trex, trexClose: () => close(trex), overJump, startCrossing, startClear, count: all.length, dbg, all };
}
