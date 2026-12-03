// Les « wow » des Abysses, pour la balade : un requin géant qui passe au-dessus de la route,
// une pieuvre géante accrochée au tube de verre, un champ de méduses lumineuses qui pulsent,
// une tornade de poissons argentés et un squelette de baleine fluo sur le fond.
// Tout en mode « esprit » (contour lumineux, brouillard allégé) pour les voir de loin.
import { THREE } from '@kit/three.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { glowSkin } from './abyssdeco.js';

const T = {
  sharkSize: 48, // m : le très gros requin
  sharkR: 55, // rayon de son cercle
  sharkSpeed: 0.1, // rad/s
  sharkUp: 15, // m au-dessus de la route
  octoSize: 38, // pieuvre géante sur le tube
  jellies: 120,
  fish: 600,
  view: 340, // m : distance d'affichage
};

/** Boîte d'un clone animé (pose de repos), sans toucher au modèle d'origine. */
function measure(g) {
  g.updateMatrixWorld(true);
  const box = new THREE.Box3();
  g.traverse((o) => {
    if (!o.isMesh) return;
    if (o.isSkinnedMesh) { o.skeleton.update(); o.computeBoundingBox(); box.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld)); }
    else { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); }
  });
  return { box, size: box.getSize(new THREE.Vector3()) };
}

/** Clone centré, mis à l'échelle (grand côté = size), dans un groupe. */
function fit(m, size, src) {
  const k = size / Math.max(m.size.x, m.size.y, m.size.z), c = m.box.getCenter(new THREE.Vector3());
  src.scale.setScalar(k);
  src.position.set(-c.x * k, -c.y * k, -c.z * k);
  const root = new THREE.Group();
  root.add(src);
  return { root, k, h: m.size.y * k };
}

/**
 * sharkI : échantillon autour duquel tourne le requin ; octoI : échantillon du tube où est la pieuvre ;
 * jellyFrom/jellyTo : portion du champ de méduses ; fishAt / boneAt : {x, z} de la tornade et du squelette.
 */
export function createWow({ scene, track, rng, gltfs, heightAt, sharkI, octoI, jellyFrom, jellyTo, fishAt, boneAt, colors, surface = 36 }) {
  const { N, cx, cz, nx, nz, hill, ang } = track;
  const events = { shark: 0 };
  const uTime = { value: 0 };
  const list = []; // objets à cacher de loin

  // ---------- Très gros requin ----------
  const shark = (() => {
    const m = gltfs['megalodon'];
    const g = cloneSkinned(m.scene);
    g.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); glowSkin(o.material, colors.shark, 0.14, 0.2, 2.6); o.frustumCulled = false; } });
    const mixer = new THREE.AnimationMixer(g);
    const clip = m.animations.find((a) => a.name.endsWith('Swim')) ?? m.animations[0];
    if (clip) { const a = mixer.clipAction(clip); a.timeScale = 0.5; a.play(); mixer.update(0.01); }
    const f = fit(measure(g), T.sharkSize, g); // (mesuré dans la pose animée)
    scene.add(f.root);
    return { root: f.root, mixer, th: rng.range(0, Math.PI * 2), cx: cx[sharkI], cz: cz[sharkI], y: hill[sharkI] + T.sharkUp, cd: 5, x: 0, z: 0 };
  })();

  // ---------- Pieuvre géante accrochée au tube ----------
  const octo = (() => {
    const m = gltfs['mer-pieuvre'];
    const g = cloneSkinned(m.scene);
    g.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); glowSkin(o.material, colors.octo, 0.14, 0.35, 2.6); o.frustumCulled = false; } });
    const mixer = new THREE.AnimationMixer(g);
    const clip = m.animations.find((a) => a.name.includes('Idle')) ?? m.animations[0];
    if (clip) { const a = mixer.clipAction(clip); a.timeScale = 0.6; a.play(); mixer.update(0.01); }
    const f = fit(measure(g), T.octoSize, g);
    // posée sur le dos du tube, le corps penché d'un côté, les bras qui pendent de part et d'autre
    f.root.position.set(cx[octoI] + nx[octoI] * 3, hill[octoI] + 7.5 + f.h * 0.12, cz[octoI] + nz[octoI] * 3);
    f.root.rotation.set(0, ang[octoI] + Math.PI / 2, 0.25);
    scene.add(f.root);
    return { root: f.root, mixer };
  })();

  // ---------- Champ de méduses lumineuses (1 draw call, pulsations dans le shader) ----------
  // Cloche douce (bord lumineux, centre presque transparent, cœur qui luit), longs filaments
  // qui ondulent et s'effacent vers le bout, bras frisés au centre. Toujours sous la surface.
  {
    const parts = [], kinds = [];
    const add = (g, kind) => { if (g.index) g = g.toNonIndexed(); parts.push(g); kinds.push(kind); };
    // cloche : demi-sphère un peu aplatie, bord qui s'évase
    const bell = new THREE.SphereGeometry(1, 20, 7, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const bp = bell.attributes.position;
    for (let n = 0; n < bp.count; n++) {
      const y = bp.getY(n), fl = 1 + 0.18 * Math.max(0, 0.35 - y) / 0.35;
      bp.setXYZ(n, bp.getX(n) * fl, y * 0.72, bp.getZ(n) * fl);
    }
    add(bell, 0);
    add(new THREE.SphereGeometry(0.42, 8, 4).scale(1, 0.7, 1).translate(0, 0.28, 0), 1); // cœur
    // filaments : rubans croisés (visibles de partout), segmentés pour onduler
    for (let t = 0; t < 8; t++) {
      const a = (t / 8) * Math.PI * 2, len = 3.2 + (t % 3) * 0.9;
      for (const rot of [0, Math.PI / 2]) add(new THREE.PlaneGeometry(0.08, len, 1, 6).translate(0, -len / 2, 0).rotateY(rot + a).translate(Math.cos(a) * 0.95, 0.02, Math.sin(a) * 0.95), 2);
    }
    // bras frisés au centre (plus larges, plus courts)
    for (let t = 0; t < 4; t++) {
      const a = (t / 4) * Math.PI * 2 + 0.4;
      add(new THREE.PlaneGeometry(0.34, 2.2, 1, 5).translate(0, -1.1, 0).rotateY(a).translate(Math.cos(a) * 0.18, 0.1, Math.sin(a) * 0.18), 3);
    }
    let cnt = 0;
    for (const p of parts) cnt += p.attributes.position.count;
    const pos = new Float32Array(cnt * 3), kind = new Float32Array(cnt);
    let o = 0;
    parts.forEach((p, n) => { pos.set(p.attributes.position.array, o * 3); kind.fill(kinds[n], o, o + p.attributes.position.count); o += p.attributes.position.count; });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
    const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uTime;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
uniform float uTime;
attribute float aKind;
varying float vA;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float ph = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.3;
          float pulse = sin(uTime * 2.0 + ph);
          float down = max(0.0, -position.y);
          if (aKind < 0.5) {
            // cloche : se contracte et s'ouvre ; bord brillant, sommet translucide
            float r = length(position.xz);
            transformed.xz *= 1.0 + 0.16 * pulse * (1.0 - position.y);
            transformed.y *= 1.0 - 0.1 * pulse;
            vA = 0.12 + 0.75 * pow(clamp(r, 0.0, 1.0), 4.0);
          } else if (aKind < 1.5) {
            vA = 0.35 + 0.15 * pulse;
          } else {
            // filaments et bras : ondulent (le bout bouge plus) et s'effacent vers le bout
            float w = aKind < 2.5 ? 0.35 : 0.22;
            transformed.x += sin(uTime * 1.6 + ph + down * 1.3) * w * down;
            transformed.z += cos(uTime * 1.3 + ph + down * 1.1) * w * 0.7 * down;
            transformed.y *= 1.0 + 0.06 * pulse;
            vA = (aKind < 2.5 ? 0.55 : 0.4) * (1.0 - smoothstep(0.0, 4.5, down));
          }
          transformed.y += sin(uTime * 0.6 + ph) * 1.2;`)
        .replace('#include <fog_vertex>', `#include <fog_vertex>
  vFogDepth *= 0.12;`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
varying float vA;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
  diffuseColor.a *= vA;`);
    };
    const m = new THREE.InstancedMesh(geo, mat, T.jellies);
    const span = (jellyTo - jellyFrom + N) % N, tm = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
    let k = 0;
    for (let g = 0; g < T.jellies * 4 && k < T.jellies; g++) {
      const i = (jellyFrom + Math.floor(rng.next() * span)) % N;
      const lat = (rng.next() < 0.5 ? 1 : -1) * (track.wallAt + 3 + rng.next() * 40);
      const x = cx[i] + nx[i] * lat, z = cz[i] + nz[i] * lat;
      if (track.nearest(x, z).d < track.wallAt + 2) continue;
      const sc = rng.range(0.8, 2.4);
      // (sous la surface : cloche, balancement et pulsation compris)
      const lo = Math.max(heightAt(x, z) + 3 + sc * 4.5, hill[i] - 10), hi = surface - 3 - sc * 1.2 - 1.2;
      if (hi < lo) continue;
      m.setMatrixAt(k, tm.compose(v.set(x, lo + rng.next() * Math.min(24, hi - lo), z), q.setFromEuler(new THREE.Euler(rng.range(-0.2, 0.2), rng.range(0, 6.3), rng.range(-0.2, 0.2))), s.setScalar(sc)));
      m.setColorAt(k, c.set(colors.jellies[k % colors.jellies.length]));
      k++;
    }
    m.count = k;
    m.computeBoundingSphere();
    scene.add(m);
  }

  // ---------- Tornade de poissons argentés (1 draw call, orbite dans le shader) ----------
  const fishY = heightAt(fishAt.x, fishAt.z);
  {
    // un poisson : corps losange + queue (8 triangles)
    const p = new Float32Array([
      0, 0, 0.5, 0.12, 0, 0, 0, 0.15, 0, 0, 0, 0.5, 0, 0.15, 0, -0.12, 0, 0,
      0, 0, 0.5, -0.12, 0, 0, 0, -0.12, 0, 0, 0, 0.5, 0, -0.12, 0, 0.12, 0, 0,
      0.12, 0, 0, 0, 0.15, 0, 0, 0, -0.35, -0.12, 0, 0, 0, -0.12, 0, 0, 0, -0.35,
      0, 0, -0.3, 0, 0.18, -0.55, 0, -0.18, -0.55, 0, 0, -0.35, 0, 0.15, 0, -0.12, 0, 0,
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    geo.computeVertexNormals();
    const orbit = new Float32Array(T.fish * 4);
    for (let n = 0; n < T.fish; n++) orbit.set([rng.range(0, Math.PI * 2), rng.range(5, 13), rng.range(1, 34), rng.range(0.5, 0.9)], n * 4);
    geo.setAttribute('aOrbit', new THREE.InstancedBufferAttribute(orbit, 4));
    const mat = new THREE.MeshBasicMaterial({ color: colors.fish, side: THREE.DoubleSide });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uTime;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
uniform float uTime;
attribute vec4 aOrbit;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float th = aOrbit.x + uTime * aOrbit.w * (1.4 - aOrbit.z / 40.0);
          float r = aOrbit.y * (0.55 + aOrbit.z / 50.0);
          vec3 p = transformed * 2.2;
          p.x += sin(uTime * 9.0 + aOrbit.x * 5.0) * 0.06 * step(position.z, -0.2);
          float c = -sin(th), s = cos(th);
          // le poisson regarde dans le sens de la rotation
          transformed = vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c) + vec3(-sin(th) * r, aOrbit.z + sin(uTime + aOrbit.x) * 0.8, cos(th) * r);`)
        .replace('#include <fog_vertex>', `#include <fog_vertex>
  vFogDepth *= 0.18;`);
    };
    const m = new THREE.InstancedMesh(geo, mat, T.fish);
    const tm = new THREE.Matrix4().makeTranslation(fishAt.x, fishY, fishAt.z);
    for (let n = 0; n < T.fish; n++) m.setMatrixAt(n, tm);
    m.frustumCulled = false;
    scene.add(m);
    list.push({ o: m, x: fishAt.x, z: fishAt.z });
  }

  // ---------- Squelette de baleine fluo sur le fond (1 draw call) ----------
  {
    const parts = [];
    const L = 42, by = heightAt(boneAt.x, boneAt.z);
    const dir = boneAt.yaw ?? 0, dx = Math.sin(dir), dz = Math.cos(dir);
    const put = (g, t, up, side = 0) => {
      // t : position le long du squelette (0 = queue, 1 = tête)
      const along = (t - 0.5) * L;
      g.translate(boneAt.x + dx * along + dz * side, by + up, boneAt.z + dz * along - dx * side);
      parts.push(g.toNonIndexed());
    };
    for (let v = 0; v < 34; v++) {
      const t = v / 33, h = 2 + Math.sin(t * Math.PI) * 4.5;
      put(new THREE.BoxGeometry(0.9 * (0.5 + t), 0.9 * (0.5 + t), 0.8).rotateY(dir), t * 0.82, h);
    }
    for (let k = 0; k < 13; k++) {
      const t = 0.35 + k * 0.035, h = 2 + Math.sin(t * Math.PI) * 4.5, r = 3 + Math.sin(((k + 1) / 14) * Math.PI) * 4.2;
      // côte : demi-anneau qui descend jusqu'au sable, un peu ouvert
      const rib = new THREE.TorusGeometry(r, 0.18, 4, 12, Math.PI * 0.95).rotateZ(Math.PI * 1.02).rotateY(dir + Math.PI / 2);
      put(rib, t, h);
    }
    // crâne et mâchoires
    put(new THREE.ConeGeometry(2.6, 9, 6).rotateX(Math.PI / 2).rotateY(dir), 0.93, 1.6);
    for (const s of [1, -1]) put(new THREE.BoxGeometry(0.4, 0.5, 10).rotateY(dir + s * 0.12), 0.95, 0.4, s * 1.8);
    let cnt = 0;
    for (const p of parts) for (const k of Object.keys(p.attributes)) if (k !== 'position') p.deleteAttribute(k);
    for (const p of parts) cnt += p.attributes.position.count;
    const pos = new Float32Array(cnt * 3);
    let o = 0;
    for (const p of parts) { pos.set(p.attributes.position.array, o * 3); o += p.attributes.position.count; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    const mat = new THREE.MeshLambertMaterial({ color: colors.bone });
    glowSkin(mat, colors.boneGlow, 0.14, 0.45, 2);
    scene.add(new THREE.Mesh(geo, mat));
  }

  return {
    events,
    focus: { shark: shark.root, octo: octo.root, fish: { position: new THREE.Vector3(fishAt.x, fishY + 15, fishAt.z) }, bone: { position: new THREE.Vector3(boneAt.x, heightAt(boneAt.x, boneAt.z) + 3, boneAt.z) }, jelly: { position: new THREE.Vector3(cx[jellyFrom], hill[jellyFrom] + 8, cz[jellyFrom]) } },
    /** cam : position de la caméra ; pl : du joueur ; under : caméra sous l'eau. */
    update(dt, time, cam, pl, under) {
      uTime.value = time;
      const near = (x, z, d = T.view) => (x - cam.x) ** 2 + (z - cam.z) ** 2 < d * d;
      // requin géant : grand cercle lent au-dessus de la route
      shark.th += T.sharkSpeed * dt;
      shark.x = shark.cx + Math.cos(shark.th) * T.sharkR;
      shark.z = shark.cz + Math.sin(shark.th) * T.sharkR;
      shark.root.position.set(shark.x, shark.y + Math.sin(time * 0.3) * 3, shark.z);
      shark.root.rotation.set(0, Math.atan2(-Math.sin(shark.th), Math.cos(shark.th)), Math.sin(time * 0.5) * 0.08);
      shark.root.visible = under && near(shark.x, shark.z);
      if (shark.root.visible) shark.mixer.update(dt);
      if (shark.cd > 0) shark.cd -= dt;
      if (under && pl.racing && shark.cd <= 0 && (shark.x - pl.x) ** 2 + (shark.z - pl.z) ** 2 < 50 * 50) { shark.cd = 20; events.shark = 1; }
      // pieuvre géante
      octo.root.visible = under && near(octo.root.position.x, octo.root.position.z);
      if (octo.root.visible) octo.mixer.update(dt);
      for (const l of list) l.o.visible = under && near(l.x, l.z);
    },
    state: () => ({ shark: [Math.round(shark.x), Math.round(shark.z)], octo: octoI }),
  };
}
