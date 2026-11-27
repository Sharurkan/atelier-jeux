// Habillage du désert du virage est : vrais rochers dans l'entonnoir du T-rex couché, grandes
// formations rocheuses façon canyon (les rochers réalistes agrandis et teintés grès), arbres morts,
// cycas secs, et du sable soulevé par le vent autour de la caméra.
// Tout en InstancedMesh (une par pièce de modèle) + un seul THREE.Points pour le sable.
import { THREE } from '@kit/three.js';
import { fxRng } from '@kit/index.js';
import { prepareModels, HEIGHTS } from './vegetation.js';
import { mergeGeometries } from './models.js';

export const DESERT = {
  canyon: 26,
  canyonGap: 28, // m minimum entre deux formations // formations rocheuses
  canyonLat: [30, 85], // m du bord de la route
  canyonH: [8, 18], // hauteur (m)
  deadTrees: 16,
  dryCycas: 14,
  sand: 700, // grains de sable au vent
  sandBox: 46, // demi-taille de la zone de sable autour de la caméra (m)
  wind: [7, 1.2, 3], // vent (m/s)
};

export function createDesert({ scene, track, look, rng, heightAt, isDesert, realGltf, funnelSpots, avoid, from, to, farFromWater = () => true }) {
  const D = DESERT, N = track.N;
  const models = prepareModels(realGltf);
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpE = new THREE.Euler();

  /** Matériau d'un modèle teinté (grès, bois sec...) : une copie, le modèle d'origine reste intact. */
  const tinted = (mat, color, bright = 1.9) => {
    const m = new THREE.MeshLambertMaterial({ map: mat.map, normalMap: mat.normalMap, alphaTest: mat.alphaTest, side: mat.side, color });
    m.color.multiplyScalar(mat.map ? bright : 1); // (les textures de rocher sont sombres et moussues : éclaircies en grès)
    return m;
  };
  /** Pose un modèle en instances : spots = [{ x, z, sx, sy, sz, a, tilt, sink }]. */
  const place = (name, spots, color, bright) => {
    const md = models[name];
    if (!md || !spots.length) return;
    for (const { geo, mat } of md.pieces) {
      const im = new THREE.InstancedMesh(geo, color ? tinted(mat, color, bright) : mat, spots.length);
      spots.forEach((p, i) => {
        tmpQ.setFromEuler(tmpE.set(p.tilt ?? 0, p.a, 0, 'YXZ'));
        im.setMatrixAt(i, tmpM.compose(tmpV.set(p.x, heightAt(p.x, p.z) - (p.sink ?? 0.1), p.z), tmpQ, tmpS.set(p.sx, p.sy, p.sz)));
      });
      im.computeBoundingSphere();
      scene.add(im);
    }
  };

  // ---------- rochers de l'entonnoir (avant la gueule du T-rex) ----------
  {
    const names = ['Gros_Rocher', 'Rocher_07', 'Rocher_Mousse_A'];
    const by = { Gros_Rocher: [], Rocher_07: [], Rocher_Mousse_A: [] };
    funnelSpots.forEach((p, k) => {
      const name = names[k % 3], e = (p.r * 2.1) / (models[name].radius * 2 + 0.01) / HEIGHTS[name];
      const s = HEIGHTS[name] * Math.min(e, 1.6) * 1.5;
      by[name].push({ x: p.x, z: p.z, sx: s * 1.2, sy: s, sz: s * 1.2, a: p.a, sink: 0.3 });
    });
    for (const n of names) place(n, by[n], look.sandstone);
  }

  // points libres du désert, à distance de la route (lat), loin du T-rex et des autres routes
  const span = (to - from + N) % N;
  const spot = (latMin, latMax, minClear) => {
    for (let guard = 0; guard < 400; guard++) {
      const i = (from + Math.floor(rng.next() * span)) % N;
      const lat = (rng.next() < 0.5 ? -1 : 1) * (track.wallAt + latMin + rng.next() * (latMax - latMin));
      const x = track.cx[i] + track.nx[i] * lat, z = track.cz[i] + track.nz[i] * lat;
      if (!isDesert(x, z) || avoid(x, z)) continue;
      if (track.clearance(x, z) - track.wallAt < minClear) continue;
      return [x, z];
    }
    return null;
  };

  // ---------- formations rocheuses façon canyon (grès, étirées en hauteur) ----------
  {
    const by = { Gros_Rocher: [], Rocher_07: [] }, placed = [];
    for (let k = 0; k < D.canyon * 3 && placed.length < D.canyon; k++) {
      const p = spot(D.canyonLat[0], D.canyonLat[1], D.canyonLat[0] - 4);
      if (!p || placed.some(([x, z]) => Math.hypot(x - p[0], z - p[1]) < D.canyonGap) || !farFromWater(p[0], p[1])) continue;
      placed.push(p);
      const name = k % 3 === 2 ? 'Rocher_07' : 'Gros_Rocher';
      const h = D.canyonH[0] + rng.next() * (D.canyonH[1] - D.canyonH[0]);
      const w = h * (0.45 + rng.next() * 0.35); // (plus hautes que larges : des pitons de grès)
      by[name].push({ x: p[0], z: p[1], sx: w, sy: h, sz: w * (0.8 + rng.next() * 0.5), a: rng.next() * 6.283, sink: h * 0.12 });
      // éboulis au pied
      for (let q = 0; q < 2; q++) {
        const r = w * 0.45, a = rng.next() * 6.283, s = 1.2 + rng.next() * 2.2;
        by.Rocher_07.push({ x: p[0] + Math.cos(a) * r, z: p[1] + Math.sin(a) * r, sx: s, sy: s * 0.8, sz: s, a: rng.next() * 6.283, sink: 0.3 });
      }
    }
    place('Gros_Rocher', by.Gros_Rocher, look.sandstone);
    place('Rocher_07', by.Rocher_07, look.sandstone2);
  }

  // ---------- cycas secs ----------
  {
    const spots = [];
    for (let k = 0; k < D.dryCycas; k++) {
      const p = spot(4, 45, 4);
      if (!p) continue;
      const s = HEIGHTS.Cycas * (0.7 + rng.next() * 0.6);
      spots.push({ x: p[0], z: p[1], sx: s, sy: s, sz: s, a: rng.next() * 6.283, tilt: (rng.next() - 0.5) * 0.25 });
    }
    place('Cycas', spots, look.dryPlant, 1.7);
  }

  // ---------- arbres morts (troncs tordus et branches nues, 3 modèles) ----------
  {
    const bark = new THREE.Color(look.deadWood), bark2 = new THREE.Color(look.deadWood2);
    const tree = (seed) => {
      let s = seed;
      const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      const parts = [];
      const branch = (p0, dir, len, r, depth) => {
        const pts = [p0.clone()];
        const d = dir.clone();
        for (let k = 1; k <= 4; k++) {
          d.x += (rnd() - 0.5) * 0.5;
          d.z += (rnd() - 0.5) * 0.5;
          d.y += 0.12;
          d.normalize();
          pts.push(pts[k - 1].clone().addScaledVector(d, len / 4));
        }
        const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 6, r, 6, false);
        const pa = g.attributes.position, col = new Float32Array(pa.count * 3), c = new THREE.Color();
        for (let k = 0; k < pa.count; k++) {
          c.copy(bark).lerp(bark2, rnd() * 0.6);
          col.set([c.r, c.g, c.b], k * 3);
        }
        // (le tube s'affine : rayon réduit vers le bout)
        const t = new THREE.Vector3();
        for (let k = 0; k < pa.count; k++) {
          const u = Math.floor(k / 7) / 6;
          t.fromBufferAttribute(pa, k);
          const cpt = new THREE.CatmullRomCurve3(pts).getPoint(u);
          t.sub(cpt).multiplyScalar(1 - u * 0.6).add(cpt);
          pa.setXYZ(k, t.x, t.y, t.z);
        }
        const n = g.toNonIndexed();
        const cn = new Float32Array(n.attributes.position.count * 3);
        for (let k = 0; k < cn.length; k += 3) cn.set([col[0], col[1], col[2]], k);
        n.setAttribute('color', new THREE.BufferAttribute(cn, 3));
        n.deleteAttribute('uv');
        parts.push(n);
        if (depth > 0) {
          const nb = depth === 2 ? 3 : 2;
          for (let b = 0; b < nb; b++) {
            const at = pts[2 + Math.floor(rnd() * 3)];
            const nd = new THREE.Vector3(rnd() - 0.5, 0.5 + rnd() * 0.4, rnd() - 0.5).normalize();
            branch(at, nd, len * (0.5 + rnd() * 0.2), r * 0.5, depth - 1);
          }
        }
      };
      branch(new THREE.Vector3(0, -0.3, 0), new THREE.Vector3(0, 1, 0), 5, 0.38, 2);
      const g = mergeGeometries(parts);
      g.computeVertexNormals();
      return g;
    };
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const geos = [tree(7), tree(91), tree(523)];
    const lists = [[], [], []];
    for (let k = 0; k < D.deadTrees; k++) {
      const p = spot(5, 55, 5);
      if (p) lists[k % 3].push([p[0], p[1], 0.8 + rng.next() * 0.9, rng.next() * 6.283, (rng.next() - 0.5) * 0.3]);
    }
    geos.forEach((g, n) => {
      if (!lists[n].length) return;
      const im = new THREE.InstancedMesh(g, mat, lists[n].length);
      lists[n].forEach(([x, z, s, a, tilt], i) => {
        tmpQ.setFromEuler(tmpE.set(tilt, a, 0, 'YXZ'));
        im.setMatrixAt(i, tmpM.compose(tmpV.set(x, heightAt(x, z), z), tmpQ, tmpS.setScalar(s)));
      });
      im.computeBoundingSphere();
      scene.add(im);
    });
  }

  // ---------- sable soulevé par le vent (autour de la caméra, seulement dans le désert) ----------
  const NS = D.sand, B = D.sandBox;
  const sandPos = new Float32Array(NS * 3);
  for (let k = 0; k < NS; k++) {
    sandPos[k * 3] = (fxRng.next() - 0.5) * 2 * B;
    sandPos[k * 3 + 1] = fxRng.next() * 6;
    sandPos[k * 3 + 2] = (fxRng.next() - 0.5) * 2 * B;
  }
  const sg = new THREE.BufferGeometry();
  const sAttr = new THREE.BufferAttribute(sandPos, 3).setUsage(THREE.DynamicDrawUsage);
  sg.setAttribute('position', sAttr);
  const sm = new THREE.PointsMaterial({ color: look.sandDust, size: 0.16, transparent: true, opacity: 0, depthWrite: false });
  sm.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'void main() {\n  if (length(gl_PointCoord - 0.5) > 0.5) discard;');
  };
  const sand = new THREE.Points(sg, sm);
  sand.frustumCulled = false;
  scene.add(sand);
  const origin = new THREE.Vector3();
  let fade = 0, t = 0;

  return {
    /** Effet visuel : le sable suit la caméra (grille qui boucle), plus ou moins visible selon le désert. */
    update(dt, cam) {
      t += dt;
      const inside = isDesert(cam.x, cam.z) && !avoid(cam.x, cam.z, -20) ? 1 : 0;
      fade += (inside - fade) * Math.min(1, dt * 1.5);
      sm.opacity = 0.55 * fade;
      sand.visible = fade > 0.01;
      if (!sand.visible) return;
      origin.set(cam.x, heightAt(cam.x, cam.z), cam.z);
      sand.position.copy(origin);
      const gust = 0.7 + 0.3 * Math.sin(t * 0.7);
      for (let k = 0; k < NS; k++) {
        let x = sandPos[k * 3] + D.wind[0] * gust * dt, y = sandPos[k * 3 + 1] + (Math.sin(t * 2 + k) * 0.5 - 0.15) * dt, z = sandPos[k * 3 + 2] + D.wind[2] * gust * dt;
        if (x > B) x -= 2 * B;
        if (z > B) z -= 2 * B;
        if (y < 0.05) y = 4 + fxRng.next() * 2;
        if (y > 7) y = 0.2;
        sandPos[k * 3] = x;
        sandPos[k * 3 + 1] = y;
        sandPos[k * 3 + 2] = z;
      }
      sAttr.needsUpdate = true;
    },
  };
}
