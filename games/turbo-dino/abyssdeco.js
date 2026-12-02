// Décor proche des Abysses en vrais modèles 3D (ceux de la mer de l'île : aucun fichier en plus) :
// coraux et algues le long de la route, épave sur le fond, pieuvres, raies, tortues, méduses,
// bancs de poissons, mosasaure et mégalodon qui nagent près du circuit. Le lointain reste en code.
// Les animaux ne sont affichés et animés qu'à moins de SHOW m de la caméra, sous l'eau.
import { THREE } from '@kit/three.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { paint, mergeGeometries } from './models.js';

const SHOW = 320;
const MAX_CALLS = 12; // draw calls des animaux affichés en même temps, au plus (les plus proches d'abord)
export const ABYSS_MODELS = ['mer-corail', 'mer-algue', 'mer-epave', 'mer-pieuvre', 'mer-meduse', 'mer-raie', 'mer-tortue', 'mer-poissons', 'mosasaure', 'megalodon'];

/** Brouillard allégé sur un matériau (k < 1 : on le voit de plus loin dans le noir). */
export function farSight(mat, k) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
  vFogDepth *= ${k.toFixed(2)};`);
  };
  mat.customProgramCacheKey = () => 'far' + k;
}

/**
 * Peau « fluo » : contour lumineux (plus fort sur les bords, face à la caméra) + brouillard allégé (k).
 * On voit la silhouette de l'animal de loin dans le noir.
 */
export function glowSkin(mat, rim, k = 0.3, base = 0.25, str = 1.6) {
  const c = new THREE.Color(rim);
  mat.emissive = c.clone().multiplyScalar(base);
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uRim = { value: c };
    sh.vertexShader = sh.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
  vFogDepth *= ${k.toFixed(2)};`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform vec3 uRim;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  float rimF = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));
  totalEmissiveRadiance += uRim * (pow(rimF, 2.0) * ${str.toFixed(2)});`);
  };
  mat.customProgramCacheKey = () => 'rim' + k + rim + str;
}

/** Matériaux Lambert (texture couleur gardée), mesure dans la pose animée. */
export function prepare(gltf, anim) {
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const old = o.material;
    const transparent = old.transparent || old.opacity < 1;
    o.material = new THREE.MeshLambertMaterial({ map: old.map ?? null, color: old.map ? '#ffffff' : old.color, side: THREE.DoubleSide, transparent, opacity: transparent ? Math.min(0.85, old.opacity) : 1, depthWrite: !transparent, alphaTest: old.alphaTest || 0, forceSinglePass: true });
    o.frustumCulled = false;
  });
  const clip = gltf.animations.find((a) => a.name === anim || a.name.endsWith('|' + anim)) ?? gltf.animations[0];
  if (clip) {
    const mixer = new THREE.AnimationMixer(gltf.scene);
    mixer.clipAction(clip).play();
    mixer.setTime(0.01);
  }
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => { if (o.isSkinnedMesh) { o.skeleton.update(); o.computeBoundingBox(); } });
  const box = new THREE.Box3().setFromObject(gltf.scene);
  return { scene: gltf.scene, animations: gltf.animations, clip, box, size: box.getSize(new THREE.Vector3()) };
}

/** Géométrie fusionnée d'un modèle (couleur par pièce), posée au sol, hauteur 1. */
function flatGeometry(gltf, tint) {
  const parts = [];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    parts.push(paint(g.index ? g.toNonIndexed() : g, tint ?? o.material.color ?? '#ffffff'));
  });
  const g = mergeGeometries(parts);
  g.computeBoundingBox();
  const b = g.boundingBox, h = b.max.y - b.min.y;
  g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2).scale(1 / h, 1 / h, 1 / h);
  g.computeVertexNormals();
  return g;
}

/** Géométrie texturée du premier mesh d'un modèle, posée au sol, hauteur 1 (pour un InstancedMesh). */
function texturedGeometry(gltf) {
  let mesh = null;
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => { if (o.isMesh && !mesh) mesh = o; });
  const g = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
  g.computeBoundingBox();
  const b = g.boundingBox, h = b.max.y - b.min.y;
  g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2).scale(1 / h, 1 / h, 1 / h);
  return { geo: g, map: mesh.material.map ?? null };
}

/**
 * gltfs : { 'mer-corail': gltf, ... } (voir ABYSS_MODELS) ; heightAt(x, z) : fond de la mer ;
 * deep(i) : l'échantillon i est assez profond pour y mettre de la vie ; avoid(x, z) : place réservée.
 */
export function createAbyssDeco({ scene, track, rng, heightAt, gltfs, colors, deep, avoid, surface }) {
  const N = track.N, UP = new THREE.Vector3(0, 1, 0);
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpC = new THREE.Color();
  // échantillons profonds, parcourus par pas du nombre d'or : la vie s'étale sur tout le parcours
  const deepList = [];
  for (let i = 0; i < N; i++) if (deep(i)) deepList.push(i);
  let walk = rng.next();
  const deepI = () => {
    if (!deepList.length) return 0;
    walk = (walk + 0.6180339887) % 1;
    return deepList[Math.floor(walk * deepList.length)];
  };
  /** Un point au bord de la route (entre a et b m derrière le mur), sur le fond. */
  // swim : un animal qui nage (au-dessus du gouffre, il reste près de la route) ; sinon posé sur le fond
  const beside = (a, b, swim = false) => {
    for (let g = 0; g < 60; g++) {
      const i = deepI(), lat = (rng.next() < 0.5 ? 1 : -1) * (track.wallAt + a + rng.next() * (b - a));
      const x = track.cx[i] + track.nx[i] * lat, z = track.cz[i] + track.nz[i] * lat;
      if (avoid(x, z)) continue;
      // (pas sur une autre portion de la route) ; sur le talus de la spirale : posé sur sa pente
      const n = track.nearest(x, z);
      if (n.d < track.wallAt + a * 0.5) continue;
      const y = track.hill[n.i] > 0.5 ? Math.max(heightAt(x, z), track.hill[n.i] + 0.7 - Math.max(0, n.d - track.wallAt - 0.8) / 1.6) : heightAt(x, z); // (talus seulement sous une route surélevée)
      if (!swim && y < track.hill[n.i] - 4) continue; // (au-dessus du gouffre : rien à poser)
      return { i, x, z, y: swim ? Math.max(y, track.hill[i] - 6) : y, lat };
    }
    return null;
  };

  // ---------- Coraux texturés (1 draw call), teintés de couleurs vives ----------
  {
    const { geo, map } = texturedGeometry(gltfs['mer-corail']);
    const n = 100, m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ map, emissive: colors.coralGlow, side: THREE.DoubleSide }), n);
    let k = 0;
    for (let g = 0; g < n * 3 && k < n; g++) {
      const p = beside(0.6, 13);
      if (!p) continue;
      tmpQ.setFromAxisAngle(UP, rng.range(0, Math.PI * 2));
      const s = rng.range(1.4, 3.8) * (Math.abs(p.lat) > track.wallAt + 6 ? 1.4 : 1);
      m.setMatrixAt(k, tmpM.compose(tmpV.set(p.x, p.y - 0.2, p.z), tmpQ, tmpS.setScalar(s)));
      m.setColorAt(k, tmpC.set(colors.coral[k % colors.coral.length]));
      k++;
    }
    m.count = k;
    m.computeBoundingSphere();
    scene.add(m);
  }
  // ---------- Algues qui ondulent (1 draw call) ----------
  const uTime = { value: 0 };
  {
    const geo = flatGeometry(gltfs['mer-algue'], '#ffffff');
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uTime;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float ph = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.17;
          float sw = position.y * position.y;
          transformed.x += sin(uTime * 1.3 + ph) * 0.14 * sw;
          transformed.z += cos(uTime * 1.1 + ph) * 0.1 * sw;`);
    };
    const n = 100, m = new THREE.InstancedMesh(geo, mat, n);
    let k = 0;
    for (let g = 0; g < n * 3 && k < n; g++) {
      const p = beside(0.4, 16);
      if (!p) continue;
      const h = rng.range(3, 9);
      tmpQ.setFromAxisAngle(UP, rng.range(0, Math.PI * 2));
      m.setMatrixAt(k, tmpM.compose(tmpV.set(p.x, p.y - 0.2, p.z), tmpQ, tmpS.set(h * 0.8, h, h * 0.8)));
      m.setColorAt(k, tmpC.set(colors.seaweed[k % colors.seaweed.length]));
      k++;
    }
    m.count = k;
    m.computeBoundingSphere();
    scene.add(m);
  }
  // ---------- Coraux fluo (1 draw call) : ils brillent dans le noir, sur le fond et dans le gouffre ----------
  {
    // corail en code, très léger (~150 triangles) : un pied et des branches qui finissent par une boule
    const parts = [];
    const crng = { v: 0.37, next() { this.v = (this.v * 9301 + 49297) % 233280 / 233280; return this.v; } };
    for (let b = 0; b < 6; b++) {
      const a = (b / 6) * Math.PI * 2 + crng.next(), tilt = 0.25 + crng.next() * 0.45, h = 0.55 + crng.next() * 0.45;
      const br = new THREE.CylinderGeometry(0.035, 0.07, h, 5, 1).translate(0, h / 2, 0).rotateZ(tilt).rotateY(a);
      const tip = new THREE.IcosahedronGeometry(0.09, 0).translate(0, h, 0).rotateZ(tilt).rotateY(a);
      parts.push(br.toNonIndexed(), tip.toNonIndexed());
    }
    for (const p of parts) for (const k of Object.keys(p.attributes)) if (k !== 'position') p.deleteAttribute(k);
    let cnt = 0;
    for (const p of parts) cnt += p.attributes.position.count;
    const pos = new Float32Array(cnt * 3);
    let o = 0;
    for (const p of parts) { pos.set(p.attributes.position.array, o * 3); o += p.attributes.position.count; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    farSight(mat, 0.12);
    const n = 340, m = new THREE.InstancedMesh(geo, mat, n);
    let k = 0;
    for (let g = 0; g < n * 4 && k < n; g++) {
      const i = deepI(), far = rng.next() < 0.4;
      const lat = (rng.next() < 0.5 ? 1 : -1) * (track.wallAt + (far ? rng.range(40, 110) : rng.range(8, 40)));
      const x = track.cx[i] + track.nx[i] * lat, z = track.cz[i] + track.nz[i] * lat;
      if (avoid(x, z) || track.nearest(x, z).d < track.wallAt + 5) continue;
      const y = heightAt(x, z), deepK = Math.min(1, Math.max(0, (track.hill[i] - y) / 60));
      if (y < track.hill[i] - 70 && rng.next() < 0.75) continue; // (tout au fond du gouffre : on ne les verrait pas)
      tmpQ.setFromAxisAngle(UP, rng.range(0, Math.PI * 2));
      m.setMatrixAt(k, tmpM.compose(tmpV.set(x, y - 0.3, z), tmpQ, tmpS.setScalar(rng.range(2.5, 5.5) * (1 + deepK * 1.5))));
      m.setColorAt(k, tmpC.set(colors.fluo[k % colors.fluo.length]));
      k++;
    }
    m.count = k;
    m.computeBoundingSphere();
    scene.add(m);
  }
  // ---------- Épave sur le fond, à côté de la route ----------
  {
    const m = prepare(gltfs['mer-epave']), g = m.scene;
    const k = 38 / Math.max(m.size.x, m.size.z);
    const p = beside(14, 18) ?? { x: 0, z: 0, y: 0, i: 0 };
    g.scale.setScalar(k);
    g.position.set(p.x - ((m.box.min.x + m.box.max.x) / 2) * k, p.y - m.box.min.y * k - 1.2, p.z - ((m.box.min.z + m.box.max.z) / 2) * k);
    g.rotation.set(0.12, track.ang[p.i] + 0.5, 0.18); // (penchée, à moitié enfoncée)
    scene.add(g);
  }

  // ---------- Animaux ----------
  const SPEC = {
    pieuvre: { file: 'mer-pieuvre', anim: 'Idle_1', size: 14, count: 5 },
    meduse: { file: 'mer-meduse', anim: '100', size: 5, count: 10 },
    raie: { file: 'mer-raie', anim: 'Swim_F_IP', size: 7, count: 8 },
    tortue: { file: 'mer-tortue', anim: 'Swim_cycle', size: 4, count: 3 },
    poissons: { file: 'mer-poissons', anim: 'Animation', size: 10, count: 5 },
    mosa: { file: 'mosasaure', anim: 'Nager', size: 18, count: 1 },
    mega: { file: 'megalodon', anim: 'Swim', size: 16, count: 1 },
    requin: { file: 'megalodon', anim: 'Swim', size: 7, count: 4 }, // (le mégalodon en petit)
  };
  // pieuvre : les yeux et un bec du modèle sont mal accrochés (loin du corps) : ils faussaient sa taille (elle était minuscule)
  {
    const drop = [];
    gltfs['mer-pieuvre'].scene.traverse((o) => { if (o.isMesh && (o.material?.name === 'Eyes' || o.name === 'Object_19')) drop.push(o); });
    for (const o of drop) o.removeFromParent();
  }
  const models = {};
  const byFile = {};
  for (const [key, s] of Object.entries(SPEC)) models[key] = byFile[s.file] ??= prepare(gltfs[s.file], s.anim);
  // méduses et pieuvres un peu lumineuses (on les voit dans le noir)
  // tous les animaux ont un contour fluo de leur couleur : on les voit de loin dans le noir
  const RIM = { meduse: [colors.jellyGlow, 0.6], pieuvre: ['#ff4fd8', 0.9], raie: ['#4ff2ff', 0.25], tortue: ['#9dff6a', 0.25], poissons: ['#ffd84f', 0.3], mosa: ['#7f9fff', 0.25], mega: ['#ff8a4f', 0.25] };
  for (const [key, [rim, base]] of Object.entries(RIM)) models[key].scene.traverse((o) => { if (o.isMesh) glowSkin(o.material, rim, 0.14, base, 2.4); });

  const all = [];
  const make = (key) => {
    const S = SPEC[key], m = models[key];
    const model = cloneSkinned(m.scene);
    const k = S.size / Math.max(m.size.x, m.size.y, m.size.z);
    model.scale.setScalar(k);
    const c = m.box.getCenter(new THREE.Vector3());
    model.position.set(-c.x * k, -c.y * k, -c.z * k);
    const root = new THREE.Group();
    root.add(model);
    root.visible = false;
    scene.add(root);
    const mixer = new THREE.AnimationMixer(model);
    if (m.clip) {
      const act = mixer.clipAction(m.clip);
      act.timeScale = 0.85 + rng.next() * 0.3;
      act.play();
      mixer.update(rng.next() * 5);
    }
    let calls = 0;
    model.traverse((o) => { if (o.isMesh) calls += Array.isArray(o.material) ? o.material.length : 1; });
    const a = { key, root, mixer, calls, x: 0, y: 0, z: 0, ang: 0, t: rng.next() * 100, move: null };
    all.push(a);
    return a;
  };
  const circle = (a, cx, cz, r, y, speed) => {
    a.move = (t) => {
      const th = t * speed;
      a.x = cx + Math.cos(th) * r;
      a.z = cz + Math.sin(th) * r;
      a.y = y + Math.sin(t * 0.5) * 0.8;
      a.ang = Math.atan2(-Math.sin(th) * Math.sign(speed), Math.cos(th) * Math.sign(speed));
    };
  };
  const top = surface - 3;
  for (let n = 0; n < SPEC.pieuvre.count; n++) {
    const a = make('pieuvre'), p = beside(10, 16);
    if (!p) continue;
    const look = Math.atan2(track.cx[p.i] - p.x, track.cz[p.i] - p.z);
    a.move = (t) => { a.x = p.x; a.z = p.z; a.y = p.y + 8 + Math.sin(t * 0.8 + n) * 0.6; a.ang = look; };
  }
  for (let n = 0; n < SPEC.meduse.count; n++) {
    const a = make('meduse'), p = beside(1, 14, true);
    if (!p) continue;
    const h0 = p.y + 1, span = Math.max(4, Math.min(top, p.y + 22) - h0), sp = 0.25 + rng.next() * 0.2;
    a.move = (t) => { a.x = p.x + Math.sin(t * 0.3) * 0.8; a.z = p.z + Math.cos(t * 0.27) * 0.8; a.y = h0 + ((t * sp) % span); a.ang = t * 0.1; };
  }
  for (let n = 0; n < SPEC.raie.count; n++) {
    // (au-dessus du gouffre, elles glissent sous la route de verre)
    const a = make('raie'), p = beside(4, 12, true);
    if (p) circle(a, p.x, p.z, 9, Math.min(top, p.y + 3), 0.16 * (n % 2 ? 1 : -1));
  }
  for (let n = 0; n < SPEC.tortue.count; n++) {
    const a = make('tortue'), p = beside(8, 16, true);
    if (p) circle(a, p.x, p.z, 7, Math.min(top, p.y + 5), 0.07 * (n % 2 ? 1 : -1));
  }
  for (let n = 0; n < SPEC.poissons.count; n++) {
    const a = make('poissons'), p = beside(7, 14, true);
    if (p) circle(a, p.x, p.z, 5 + rng.next() * 4, Math.min(top, p.y + 3 + rng.next() * 5), (rng.next() < 0.5 ? -1 : 1) * (0.25 + rng.next() * 0.15));
  }
  for (let n = 0; n < SPEC.requin.count; n++) {
    // requins : ils tournent vite à côté du tube, à hauteur des karts
    const a = make('requin'), p = beside(14, 18, true);
    if (p) circle(a, p.x, p.z, 8, track.hill[p.i] + 2 + rng.next() * 3, (n % 2 ? 1 : -1) * (0.45 + rng.next() * 0.2));
  }
  {
    // mosasaure : grand cercle au-dessus de la route en bas de la spirale
    const a = make('mosa'), p = beside(20, 28, true);
    if (p) circle(a, p.x, p.z, 26, Math.min(top - 4, p.y + 14), 0.09);
  }
  {
    // mégalodon : tourne au fond, loin du calmar
    const a = make('mega'), p = beside(24, 32, true);
    if (p) circle(a, p.x, p.z, 30, p.y + 9, -0.08);
  }

  for (const a of all) if (a.move) a.move(a.t);
  return {
    count: () => all.length,
    seen: () => all.filter((a) => a.root.visible).map((a) => a.key).join(','),
    update(dt, time, cam, under) {
      uTime.value = time;
      const D2 = SHOW * SHOW;
      // distance de chacun ; les plus proches sont affichés tant que MAX_CALLS n'est pas atteint
      for (const a of all) {
        a.t += dt;
        a.d2 = Infinity;
        if (under && a.move) {
          a.move(a.t);
          const dx = a.x - cam.x, dy = a.y - cam.y, dz = a.z - cam.z;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < D2) a.d2 = d2;
        }
      }
      let lim = -1, used = 0;
      for (;;) {
        let best = null;
        for (const a of all) if (a.d2 > lim && a.d2 !== Infinity && (!best || a.d2 < best.d2)) best = a;
        if (!best || used + best.calls > MAX_CALLS) break;
        used += best.calls;
        lim = best.d2;
      }
      for (const a of all) {
        const vis = a.d2 <= lim;
        a.root.visible = vis;
        if (!vis) continue;
        a.root.position.set(a.x, a.y, a.z);
        a.root.rotation.y = a.ang;
        // animé de près ; plus loin, une image sur trois
        a.skip = a.d2 < 45 * 45 ? 0 : ((a.skip ?? 0) + 1) % 3;
        a.acc = (a.acc ?? 0) + dt;
        if (a.skip === 0) { a.mixer.update(a.acc); a.acc = 0; }
      }
    },
  };
}
