// Habillage de la mer et du tuyau : rayons de lumière qui descendent de la surface, colonnes de
// bulles qui montent du fond, entrée et sortie du tuyau dans des rochers (façon grotte), rochers
// et coraux sur le fond marin. Les animaux (modèles libres) sont ajoutés dans sealife.js.
import { THREE } from '@kit/three.js';
import { prepareModels } from './vegetation.js';

export const SEADECO = { rays: 46, vents: 14, perVent: 10, seabedRocks: 110, underRocks: 90 };

export function createSeaDeco({ scene, track, look, rng, heightAt, realGltf }) {
  const aq = track.aquarium;
  if (!aq || track.aqStart < 0) return { update() {} };
  const N = track.N, side = aq.side, len = (track.aqEnd - track.aqStart + N) % N, out = track.wallAt + 0.8;
  const SURF = aq.surface ?? -0.4;
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpE = new THREE.Euler();
  const uTime = { value: 0 };
  const P = (i, lat) => [track.cx[i] + track.nx[i] * lat * side, track.cz[i] + track.nz[i] * lat * side];
  /** Point du fond marin près du tuyau (hors chenal sec). */
  const seaSpot = (latMin, latMax) => {
    for (let g = 0; g < 50; g++) {
      const i = (track.aqStart + Math.floor(rng.next() * len)) % N;
      if (track.dryTube[i]) continue;
      const outer = rng.next() < 0.7, lat = outer ? rng.range(latMin, latMax) : -rng.range(latMin, Math.min(latMax, aq.inner + 6));
      const [x, z] = P(i, lat);
      const y = heightAt(x, z);
      if (y > SURF - 2.5) continue;
      return { i, x, z, y };
    }
    return null;
  };

  // ---------- rayons de lumière (plans croisés, dégradé, mélange additif) ----------
  {
    const cv = document.createElement('canvas');
    cv.width = 32;
    cv.height = 128;
    const g = cv.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 128);
    grd.addColorStop(0, 'rgba(255,255,255,0.9)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 32, 128);
    const side2 = g.createLinearGradient(0, 0, 32, 0);
    side2.addColorStop(0, 'rgba(0,0,0,1)');
    side2.addColorStop(0.5, 'rgba(0,0,0,0)');
    side2.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = side2;
    g.fillRect(0, 0, 32, 128);
    const tex = new THREE.CanvasTexture(cv);
    const geo = new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0);
    const g2 = geo.clone().rotateY(Math.PI / 2);
    const merged = new THREE.BufferGeometry();
    const pa = [...geo.attributes.position.array, ...g2.attributes.position.array];
    const uv = [...geo.attributes.uv.array, ...g2.attributes.uv.array];
    merged.setAttribute('position', new THREE.Float32BufferAttribute(pa, 3));
    merged.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    merged.setIndex([0, 2, 1, 2, 3, 1, 4, 6, 5, 6, 7, 5]);
    const mat = new THREE.MeshBasicMaterial({ map: tex, color: look.lightRay, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uTime;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying float vPulse;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float ph = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.17;
          vPulse = 0.55 + 0.45 * sin(uTime * 0.6 + ph);
          transformed.x += sin(uTime * 0.4 + ph) * (-position.y) * 0.08;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPulse;')
        .replace('#include <opaque_fragment>', 'diffuseColor.a *= vPulse;\n#include <opaque_fragment>');
    };
    const list = [];
    for (let k = 0; k < SEADECO.rays; k++) {
      const p = seaSpot(out + 1, aq.outer + 10);
      if (p) list.push(p);
    }
    const im = new THREE.InstancedMesh(merged, mat, list.length);
    list.forEach((p, k) => {
      const h = SURF - p.y, w = 2 + rng.next() * 4;
      tmpQ.setFromEuler(tmpE.set(0.12, rng.next() * 6.28, 0.08));
      im.setMatrixAt(k, tmpM.compose(tmpV.set(p.x, SURF, p.z), tmpQ, tmpS.set(w, h, w)));
    });
    im.frustumCulled = false;
    im.renderOrder = 3;
    scene.add(im);
  }

  // ---------- colonnes de bulles (sorties du sable, elles montent jusqu'à la surface) ----------
  const vents = [];
  for (let k = 0; k < SEADECO.vents; k++) {
    // la moitié juste à côté du tuyau, l'autre sous la route de verre (on les voit passer dessous)
    const under = k % 2 === 0;
    const i = (track.aqStart + 10 + Math.floor(rng.next() * (len - 20))) % N;
    if (track.dryTube[i]) continue;
    const lat = under ? rng.range(-3, 3) : rng.range(out + 1.5, out + 6) * rng.sign();
    const [x, z] = P(i, lat);
    vents.push({ x, z, y0: heightAt(x, z), top: under ? track.hill[i] - 0.3 : SURF });
  }
  const NB = vents.length * SEADECO.perVent;
  const bub = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 6, 4), new THREE.MeshBasicMaterial({ color: '#e6f8ff', transparent: true, opacity: 0.7 }), Math.max(1, NB));
  bub.frustumCulled = false;
  scene.add(bub);
  const bubs = [];
  vents.forEach((v) => {
    for (let q = 0; q < SEADECO.perVent; q++) bubs.push({ v, t: rng.next(), s: 0.5 + rng.next() * 1.2, sp: 0.12 + rng.next() * 0.1 });
  });

  // ---------- rochers : entrée et sortie du tuyau façon grotte, et fond marin ----------
  const models = prepareModels(realGltf);
  const rocks = { Gros_Rocher: [], Rocher_07: [], Rocher_Mousse_A: [], Rocher_Mousse_B: [] };
  const addRock = (name, x, z, y, sx, sy, sz, a) => rocks[name].push({ x, z, y, sx, sy, sz, a });
  // le long du chenal sec (de chaque côté des digues) et une voûte de rochers au-dessus de l'entrée
  for (const dir of [1, -1]) {
    const pts = [];
    for (let i = dir > 0 ? track.aqStart : track.aqEnd, k = 0; track.dryTube[i] && k < 200; i = (i + dir + N) % N, k++) pts.push(i);
    pts.forEach((i, k) => {
      if (k % 6) return;
      if (dir < 0 && track.hill[i] > -1) return; // (sortie : pas de gros rochers sur la plage)
      for (const s of [1, -1]) {
        const name = k % 8 ? 'Gros_Rocher' : 'Rocher_07';
        const h = (dir < 0 ? 3 : 4) + rng.next() * 2.5 + Math.max(0, -track.hill[i]) * 0.6, w = h * 1.1;
        // (le bord du rocher reste derrière le mur du tuyau : décalé de son rayon)
        const [x, z] = P(i, s * (out + 1.2 + models[name].radius * w * 1.15 + rng.next() * 2));
        addRock(name, x, z, Math.min(track.hill[i], heightAt(x, z)) - 1.5, w, h, w, rng.next() * 6.28);
      }
    });
    // voûte au-dessus du tuyau, là où il plonge sous l'eau
    const iA = pts[Math.max(0, pts.length - 3)] ?? (dir > 0 ? track.aqStart : track.aqEnd);
    for (let q = -1; q <= 1; q++) {
      const [x, z] = P(iA, q * 6);
      const h = 7 + rng.next() * 2;
      addRock('Gros_Rocher', x, z, track.hill[iA] + track.tunnelH + 0.6, 9, h * 0.55, 8, rng.next() * 6.28);
    }
  }
  // sous la route de verre : rochers et pierres posés au fond (on sent qu'on roule au-dessus du vide)
  for (let k = 0; k < SEADECO.underRocks; k++) {
    const i = (track.aqStart + 4 + Math.floor(rng.next() * (len - 8))) % N;
    if (track.dryTube[i]) continue;
    const [x, z] = P(i, rng.range(-track.wallAt, track.wallAt));
    const name = ['Rocher_Mousse_A', 'Rocher_Mousse_B', 'Rocher_07'][k % 3], s = 0.8 + rng.next() * 2.2;
    addRock(name, x, z, heightAt(x, z) - 0.2, s, s * (0.5 + rng.next() * 0.5), s, rng.next() * 6.28);
  }
  for (let k = 0; k < SEADECO.seabedRocks; k++) {
    const p = seaSpot(out + 3, aq.outer + 20);
    if (!p) continue;
    const name = ['Rocher_Mousse_A', 'Rocher_Mousse_B', 'Rocher_07', 'Gros_Rocher'][k % 4], s = 1.5 + rng.next() * 4;
    addRock(name, p.x, p.z, p.y - 0.3, s, s * (0.6 + rng.next() * 0.5), s, rng.next() * 6.28);
  }
  for (const name of Object.keys(rocks)) {
    const md = models[name], list = rocks[name];
    if (!md || !list.length) continue;
    for (const { geo, mat } of md.pieces) {
      const m = new THREE.MeshLambertMaterial({ map: mat.map, normalMap: mat.normalMap, color: look.seaRock });
      const im = new THREE.InstancedMesh(geo, m, list.length);
      list.forEach((r, k) => {
        tmpQ.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, r.a);
        im.setMatrixAt(k, tmpM.compose(tmpV.set(r.x, r.y, r.z), tmpQ, tmpS.set(r.sx, r.sy, r.sz)));
      });
      im.computeBoundingSphere();
      scene.add(im);
    }
  }

  return {
    update(dt) {
      uTime.value += dt;
      for (let k = 0; k < bubs.length; k++) {
        const b = bubs[k];
        b.t += dt * b.sp;
        if (b.t > 1) b.t -= 1;
        const v = b.v, y = v.y0 + (v.top - v.y0) * b.t;
        bub.setMatrixAt(k, tmpM.compose(tmpV.set(v.x + Math.sin(b.t * 18 + k) * 0.25, y, v.z + Math.cos(b.t * 15 + k) * 0.25), tmpQ.identity(), tmpS.setScalar(b.s * (0.6 + b.t * 0.8))));
      }
      bub.instanceMatrix.needsUpdate = true;
    },
  };
}
