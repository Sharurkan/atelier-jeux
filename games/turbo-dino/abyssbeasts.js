// Trois moments des Abysses en vrais modèles 3D (Sketchfab CC-BY, voir assets/CREDITS.txt) :
// - poisson-lanterne géant au bord de la route : sa lampe brille dans le noir, il mord quand on passe ;
// - baleine à bosse qui tourne lentement au-dessus du circuit, chante quand elle passe au-dessus de nous ;
// - forêt d'anguilles qui sortent du sable et ondulent des deux côtés de la route (1 draw call).
import { THREE } from '@kit/three.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { prepare, glowSkin } from './abyssdeco.js';
import { createEscort, faceMotion } from './abyssescort.js';

export const BEAST_MODELS = ['poisson-lanterne', 'baleine', 'anguille'];

const T = {
  anglerSize: 24, // m (gueule ouverte au bord de la route)
  anglerOff: 17, // m derrière le mur
  biteDist: 38, // m : il mord quand le joueur arrive à cette distance
  biteCd: 5, // s entre deux morsures
  whaleSize: 68,
  whaleR: 80, // rayon de son cercle
  whaleSpeed: 0.09, // rad/s
  whaleDepth: 9, // m sous la surface
  whaleSongCd: 18,
  eels: 90,
};

/**
 * anglerI : échantillon de la route où il attend ; anglerSide : côté (+1 / −1) ;
 * whaleC : centre du cercle de la baleine ; eelFrom / eelTo : portion de route de la forêt d'anguilles.
 */
export function createBeasts({ scene, track, rng, gltfs, heightAt, surface, anglerI, anglerSide, whaleC, eelFrom, eelTo, colors }) {
  const events = { bite: 0, song: 0 };
  const tmpV = new THREE.Vector3();
  const glowTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.3, 'rgba(255,255,255,0.4)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(cv);
  })();

  // ---------- Poisson-lanterne ----------
  const angler = (() => {
    const m = prepare(gltfs['poisson-lanterne']), g = m.scene;
    const k = T.anglerSize / Math.max(m.size.x, m.size.y, m.size.z);
    const i = anglerI, lat = anglerSide * (track.wallAt + T.anglerOff);
    const x = track.cx[i] + track.nx[i] * lat, z = track.cz[i] + track.nz[i] * lat;
    const root = new THREE.Group();
    const c = m.box.getCenter(new THREE.Vector3());
    g.scale.setScalar(k);
    g.position.set(-c.x * k, -c.y * k, -c.z * k);
    root.add(g);
    const y = track.height[i] + m.size.y * k * 0.32; // (bas de la gueule au niveau de la route)
    root.position.set(x, y, z);
    // gueule tournée vers la route et un peu vers les karts qui arrivent
    const j = (i + 1) % track.N, tx = track.cx[j] - track.cx[i], tz = track.cz[j] - track.cz[i], tl = Math.hypot(tx, tz);
    const fx = (track.cx[i] - x) / Math.abs(lat) - (tx / tl) * 0.8, fz = (track.cz[i] - z) / Math.abs(lat) - (tz / tl) * 0.8;
    root.rotation.y = Math.atan2(fx, fz);
    scene.add(root);
    // mode « esprit » : corps sombre et presque transparent, contour lumineux bleu-vert (comme la baleine)
    g.traverse((o) => { if (o.isMesh) { o.material.color.multiplyScalar(0.35); o.material.transparent = true; o.material.opacity = 0.82; glowSkin(o.material, '#6ff7e8', 0.14, 0.12, 3); } });
    const mixer = new THREE.AnimationMixer(g);
    const clip = (n) => m.animations.find((a) => a.name.endsWith(n));
    const idle = mixer.clipAction(clip('Defualt') ?? m.animations[0]);
    idle.play();
    const bite = mixer.clipAction(clip('BitingOne') ?? m.animations[0]);
    bite.setLoop(THREE.LoopOnce, 1);
    bite.clampWhenFinished = false;
    mixer.addEventListener('finished', () => { idle.reset().fadeIn(0.3).play(); bite.fadeOut(0.3); });
    // la lampe : le bout d'os le plus haut (la tige au-dessus de la tête), avec un halo
    root.updateMatrixWorld(true);
    let tip = null, best = -Infinity;
    g.traverse((o) => {
      if (!o.isBone || !o.name.includes('_end')) return;
      o.getWorldPosition(tmpV);
      if (tmpV.y > best) { best = tmpV.y; tip = o; }
    });
    const ws = tip ? tip.getWorldScale(new THREE.Vector3()).x : 1;
    const mat = (size, op) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: colors.lure, transparent: true, opacity: op, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
      s.scale.setScalar(size / ws);
      (tip ?? root).add(s);
      return s;
    };
    const halo = mat(9, 0.8), core = mat(2.2, 1);
    return { root, mixer, bite, idle, halo, core, x, z, i, cd: 0, pend: -1 };
  })();

  // ---------- Baleine ----------
  const whale = (() => {
    const m = prepare(gltfs['baleine']), g = m.scene;
    const k = T.whaleSize / Math.max(m.size.x, m.size.y, m.size.z);
    const c = m.box.getCenter(new THREE.Vector3());
    g.scale.setScalar(k);
    g.position.set(-c.x * k, -c.y * k, -c.z * k);
    g.traverse((o) => { if (o.isMesh) glowSkin(o.material, '#7fc8ff', 0.14, 0.35, 2.4); });
    const root = new THREE.Group();
    root.add(g);
    scene.add(root);
    const mixer = new THREE.AnimationMixer(g);
    if (m.animations[0]) { const a = mixer.clipAction(m.animations[0]); a.timeScale = 0.6; a.play(); }
    // baleineau : la baleine en petit, collé à sa mère (un peu en dessous, à côté de sa nageoire)
    const baby = cloneSkinned(g);
    baby.scale.setScalar(k * 0.32);
    baby.position.set(-c.x * k * 0.32 + T.whaleSize * 0.32, -c.y * k * 0.32 - T.whaleSize * 0.17, -c.z * k * 0.32 + T.whaleSize * 0.08);
    root.add(baby);
    const babyMixer = new THREE.AnimationMixer(baby);
    if (m.animations[0]) { const a = babyMixer.clipAction(m.animations[0]); a.timeScale = 1.1; a.play(); }
    return { root, mixer, babyMixer, th: rng.next() * Math.PI * 2, dir: 1, cd: 8, x: 0, z: 0, prev: { x: 0, z: 0, yaw: 0 }, home: new THREE.Vector3(),
      // (elle vient nager au-dessus et à côté du kart quand il passe près d'elle)
      escort: createEscort(track, { near: 150, dur: 16, cd: 35, blendIn: 5, blendOut: 5, ahead: 45, lat: 46, up: 18 }) };
  })();

  // ---------- Forêt d'anguilles (InstancedMesh, ondulation dans le shader) ----------
  const uTime = { value: 0 };
  {
    let src = null;
    gltfs['anguille'].scene.updateMatrixWorld(true);
    gltfs['anguille'].scene.traverse((o) => { if (o.isMesh && !src) src = o; });
    const geo = src.geometry.clone();
    for (const a of ['skinIndex', 'skinWeight']) geo.deleteAttribute(a);
    geo.computeBoundingBox();
    // grand axe de l'anguille → vertical, queue au sol, longueur 1
    const s = geo.boundingBox.getSize(new THREE.Vector3());
    if (s.x >= s.y && s.x >= s.z) geo.rotateZ(Math.PI / 2);
    else if (s.z >= s.y) geo.rotateX(Math.PI / 2);
    geo.computeBoundingBox();
    const b = geo.boundingBox, h = b.max.y - b.min.y;
    geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2).scale(1 / h, 1 / h, 1 / h);
    geo.computeVertexNormals();
    const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: colors.eelGlow, side: THREE.DoubleSide });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uTime;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23;
          float y = position.y;
          transformed.x += sin(uTime * 2.4 + ph - y * 5.0) * 0.18 * y;
          transformed.z += cos(uTime * 1.9 + ph - y * 4.0) * 0.12 * y;`);
    };
    const m = new THREE.InstancedMesh(geo, mat, T.eels);
    const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpC = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
    const N = track.N, span = (eelTo - eelFrom + N) % N;
    let n = 0;
    for (let g = 0; g < T.eels * 4 && n < T.eels; g++) {
      const i = (eelFrom + Math.floor(((g * 0.6180339887) % 1) * span)) % N;
      const lat = (rng.next() < 0.5 ? -1 : 1) * (track.wallAt + 0.8 + rng.next() * 7);
      const x = track.cx[i] + track.nx[i] * lat, z = track.cz[i] + track.nz[i] * lat;
      const near = track.nearest(x, z);
      if (near.d < track.wallAt + 0.6) continue;
      const len = rng.range(4, 9);
      tmpQ.setFromAxisAngle(UP, rng.range(0, Math.PI * 2));
      m.setMatrixAt(n, tmpM.compose(tmpV.set(x, Math.max(heightAt(x, z), track.hill[near.i] - 0.5) - 0.3, z), tmpQ, tmpS.set(len, len, len)));
      m.setColorAt(n, tmpC.set(colors.eels[n % colors.eels.length]));
      n++;
    }
    m.count = n;
    m.computeBoundingSphere();
    scene.add(m);
  }

  return {
    events,
    angler,
    whale,
    /** pl : { x, z, idx, racing } du joueur ; under : caméra sous l'eau. */
    update(dt, time, pl, under) {
      uTime.value = time;
      // poisson-lanterne : la lampe palpite ; il mord quand le joueur arrive devant lui
      const a = angler;
      const pulse = 0.75 + Math.sin(time * 2.2) * 0.2;
      a.halo.material.opacity = pulse;
      if (a.cd > 0) a.cd -= dt;
      let d = (a.i - pl.idx + track.N) % track.N;
      if (d > track.N / 2) d -= track.N;
      const dAhead = d * track.step;
      if (pl.racing && a.cd <= 0 && dAhead > 4 && dAhead < T.biteDist) {
        a.cd = T.biteCd;
        a.bite.reset().fadeIn(0.15).play();
        a.idle.fadeOut(0.15);
        a.pend = 0.45; // (la gueule se referme)
      }
      if (a.pend >= 0 && (a.pend -= dt) < 0) events.bite = 1;
      const dx = a.x - pl.cx, dz = a.z - pl.cz, near = dx * dx + dz * dz < 320 * 320;
      a.root.visible = under && near;
      if (a.root.visible) a.mixer.update(dt);

      // baleine : grand cercle lent au-dessus du circuit ; elle tourne du côté du joueur pour passer au-dessus de lui
      const w = whale;
      let diff = Math.atan2(pl.z - whaleC.z, pl.x - whaleC.x) - w.th;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      const want = Math.abs(diff) > 0.15 ? Math.sign(diff) : w.dir;
      w.dir += (want - w.dir) * Math.min(1, dt * 0.25); // (demi-tour lent et large)
      w.th += T.whaleSpeed * w.dir * dt;
      w.x = whaleC.x + Math.cos(w.th) * (whaleC.r ?? T.whaleR);
      w.z = whaleC.z + Math.sin(w.th) * (whaleC.r ?? T.whaleR);
      w.home.set(w.x, surface - T.whaleDepth + Math.sin(time * 0.3) * 1.5, w.z);
      w.escort.update(dt, pl, w.home, null, true, under);
      w.home.y = Math.min(w.home.y, surface - 9); // (jamais hors de l'eau)
      w.root.position.copy(w.home);
      faceMotion(w.root, w.prev, dt, 2); // (dans le sens où elle nage)
      w.root.visible = under;
      if (under) { w.mixer.update(dt); w.babyMixer.update(dt); }
      if (w.cd > 0) w.cd -= dt;
      const wx = w.x - pl.x, wz = w.z - pl.z;
      if (under && pl.racing && w.cd <= 0 && wx * wx + wz * wz < 70 * 70) {
        w.cd = T.whaleSongCd;
        events.song = 1;
      }
    },
    state: () => ({ whaleR: Math.round(whaleC.r ?? T.whaleR), anglerI: angler.i, anglerCd: Math.round(angler.cd * 10) / 10, whale: [Math.round(whale.x), Math.round(whale.z)], whaleEscorts: whale.escort.st.count }),
  };
}
