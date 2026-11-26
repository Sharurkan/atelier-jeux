// Décor de l'île : terrain vallonné, lac, volcan (coulées + fumée), arche de départ, végétation.
// Tout est construit une fois au chargement ; le répété passe par InstancedMesh.
import { THREE } from '@kit/three.js';
import { paint, mergeGeometries, treeGeometry, palmGeometry } from './models.js';

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

// Bruit de valeur 2D (déterministe, sans dépendance)
function hash(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, z) => noise(x, z) * 0.55 + noise(x * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, z * 4.3) * 0.15;

/**
 * spots : { volcano: {x, z, r}, lake: {x, z, r} }
 * veg : scène GLB des plantes (Quaternius, CC0)
 */
export function buildWorld({ scene, track, look, rng, spots, veg }) {
  const { volcano, lake } = spots;
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3();
  const lambert = (o = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });

  // centre de l'île
  let ox = 0, oz = 0;
  for (let i = 0; i < track.N; i++) {
    ox += track.cx[i];
    oz += track.cz[i];
  }
  ox /= track.N;
  oz /= track.N;

  // ---------- Hauteur du terrain ----------
  // plat près de la piste, vallonné au loin, creux sous le lac, se relève au pied du volcan
  function heightAt(x, z) {
    // bassin de l'aquarium : fond de sable ; tranchée : le terrain descend au niveau de la route
    if (track.basinAt(x, z, 7).in) return track.floorY + 0.1; // (creusé un peu au-delà des murs : les margelles cachent la pente)
    const nn = track.nearest(x, z);
    const hl = track.hill[nn.i];
    if (hl < -0.05 && nn.d < track.wallAt + 4) return hl - 0.6;
    const c = track.clearance(x, z) - track.wallAt;
    let h = smooth((c - 10) / 70) * (fbm(x * 0.012, z * 0.012) * 26 - 4);
    const dl = Math.hypot(x - lake.x, z - lake.z);
    if (dl < lake.r + 10) h = Math.min(h, -2.2 * smooth((lake.r + 10 - dl) / 12));
    const dv = Math.hypot(x - volcano.x, z - volcano.z);
    if (dv < volcano.r + 14) h = Math.max(h, 5 * smooth((volcano.r + 14 - dv) / 14) * smooth((c - 3) / 8));
    return h;
  }

  // ---------- Terrain : grille à couleurs de sommets ----------
  {
    const size = 1000, seg = 140;
    const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(ox, 0, oz);
    const pos = g.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const cGrass = new THREE.Color(look.ground), cGrass2 = new THREE.Color(look.ground2), cDirt = new THREE.Color(look.dirt);
    const cSand = new THREE.Color(look.sand), c = new THREE.Color();
    for (let v = 0; v < pos.count; v++) {
      const x = pos.getX(v), z = pos.getZ(v);
      const h = heightAt(x, z);
      pos.setY(v, h - 0.05);
      const clear = track.clearance(x, z) - track.wallAt;
      const n = fbm(x * 0.05, z * 0.05);
      c.copy(cGrass).lerp(cGrass2, smooth((n - 0.35) * 3));
      if (clear < 6) c.lerp(cDirt, 0.55 * Math.min(1, 1 - clear / 6)); // terre battue au bord de la piste
      if (h < 0.2 && Math.hypot(x - lake.x, z - lake.z) < lake.r + 12) c.lerp(cSand, 0.85);
      if (h > 12) c.lerp(cDirt, smooth((h - 12) / 10) * 0.6);
      if (h < -5) c.copy(cSand); // fond du bassin
      cols[v * 3] = c.r;
      cols[v * 3 + 1] = c.g;
      cols[v * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, lambert()));
  }

  // ---------- Lac ----------
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(lake.r + 6, 40).rotateX(-Math.PI / 2).translate(lake.x, -0.35, lake.z),
    new THREE.MeshLambertMaterial({ color: look.water, emissive: look.water, emissiveIntensity: 0.25 }),
  );
  scene.add(water);
  // nénuphars
  {
    const lily = paint(new THREE.CylinderGeometry(1.1, 1.1, 0.08, 9), look.leaves2);
    const n = 14;
    const m = new THREE.InstancedMesh(lily, lambert(), n);
    for (let i = 0; i < n; i++) {
      const a = rng.range(0, Math.PI * 2), r = rng.range(4, lake.r - 4), k = rng.range(0.6, 1.4);
      m.setMatrixAt(i, tmpM.compose(tmpV.set(lake.x + Math.cos(a) * r, -0.3, lake.z + Math.sin(a) * r), tmpQ.identity(), tmpS.set(k, 1, k)));
    }
    m.computeBoundingSphere();
    scene.add(m);
  }

  // ---------- Volcan ----------
  const top = 46;
  {
    const g = new THREE.CylinderGeometry(9, volcano.r, top, 16, 6, true).translate(volcano.x, top / 2 - 1, volcano.z);
    const p = g.attributes.position;
    for (let v = 0; v < p.count; v++) {
      const x = p.getX(v), y = p.getY(v), z = p.getZ(v);
      if (y > top - 2) continue; // bord du cratère net
      const k = 1 + (fbm(x * 0.15, z * 0.15 + y * 0.1) - 0.5) * 0.35;
      p.setX(v, volcano.x + (x - volcano.x) * k);
      p.setZ(v, volcano.z + (z - volcano.z) * k);
    }
    const ng = g.toNonIndexed();
    const pp = ng.attributes.position;
    const cols = new Float32Array(pp.count * 3);
    const c0 = new THREE.Color(look.volcano), c1 = new THREE.Color(look.volcanoTop), c = new THREE.Color();
    for (let v = 0; v < pp.count; v++) {
      c.copy(c0).lerp(c1, smooth(pp.getY(v) / top));
      cols[v * 3] = c.r;
      cols[v * 3 + 1] = c.g;
      cols[v * 3 + 2] = c.b;
    }
    ng.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    ng.deleteAttribute('uv');
    ng.computeVertexNormals();
    scene.add(new THREE.Mesh(ng, lambert({ flatShading: true })));
  }
  // lave du cratère + coulées (matériau sans lumière : elles brillent)
  const lavaMat = new THREE.MeshBasicMaterial({ color: look.lava });
  {
    const parts = [new THREE.CircleGeometry(9.5, 16).rotateX(-Math.PI / 2).translate(volcano.x, top - 2, volcano.z)];
    for (let f = 0; f < 5; f++) {
      const a0 = (f / 5) * Math.PI * 2 + rng.range(-0.3, 0.3);
      const pos = [];
      const steps = 12;
      for (let s = 0; s < steps; s++) {
        const t0 = s / steps, t1 = (s + 1) / steps;
        const ring = (t, side) => {
          const r = 9 + (volcano.r - 9) * t * 0.92 + 0.6;
          const a = a0 + Math.sin(t * 6 + f) * 0.08 + side * (0.05 + t * 0.06) / (1 + t);
          return [volcano.x + Math.cos(a) * r, top - 1.5 - t * (top - 3) * 0.92, volcano.z + Math.sin(a) * r];
        };
        const A = ring(t0, -1), B = ring(t0, 1), C = ring(t1, -1), D = ring(t1, 1);
        pos.push(...A, ...C, ...B, ...B, ...C, ...D);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      parts.push(g);
    }
    for (const g of parts) {
      const m = new THREE.Mesh(g, lavaMat);
      m.material.side = THREE.DoubleSide;
      scene.add(m);
    }
  }
  // fumée : quelques boules grises qui montent et grossissent (1 draw call)
  const PUFFS = 10;
  const puffMesh = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(4, 1),
    new THREE.MeshLambertMaterial({ color: look.smoke, transparent: true, opacity: 0.55, flatShading: true }),
    PUFFS,
  );
  puffMesh.frustumCulled = false;
  scene.add(puffMesh);

  // ---------- Arche de départ : côtes de dinosaure + banderole ----------
  {
    const parts = [];
    const i0 = 0;
    const span = track.wallAt + 1.5;
    for (let r = 0; r < 3; r++) {
      const i = (i0 + track.N - 2 - r * 4) % track.N;
      const arc = new THREE.TorusGeometry(span, 0.55 - r * 0.08, 6, 18, Math.PI);
      // l'arc est dans le plan XY : on l'oriente en travers de la piste
      const yaw = Math.atan2(track.nx[i], track.nz[i]);
      arc.scale(1, 1.15, 1).rotateY(yaw - Math.PI / 2).translate(track.cx[i], track.height[i], track.cz[i]);
      parts.push(paint(arc, look.bone));
    }
    scene.add(new THREE.Mesh(mergeGeometries(parts), lambert({ flatShading: true })));
    // banderole
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 96;
    const x = cv.getContext('2d');
    for (let k = 0; k < 32; k++) {
      x.fillStyle = (k + (k >> 4)) % 2 ? look.line : look.lineDark;
      x.fillRect((k % 16) * 32, (k >> 4) * 48, 32, 48);
    }
    x.fillStyle = look.bannerBg;
    x.fillRect(96, 8, 320, 80);
    x.fillStyle = look.bannerFg;
    x.font = 'bold 54px Trebuchet MS, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('TURBO DINO', 256, 50);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const i = track.N - 2;
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(span * 1.5, span * 0.28), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
    banner.position.set(track.cx[i], track.height[i] + span * 1.02, track.cz[i]);
    banner.rotation.y = track.ang[i] + Math.PI;
    scene.add(banner);
  }

  // ---------- Placement du décor ----------
  const placeAll = (count, minC, maxC, avoid = 0) => {
    const out = [];
    let guard = 0;
    while (out.length < count && guard++ < count * 60) {
      const x = ox + rng.range(-330, 330), z = oz + rng.range(-330, 330);
      const c = track.clearance(x, z) - track.wallAt;
      if (c < minC || c > maxC) continue;
      if (Math.hypot(x - volcano.x, z - volcano.z) < volcano.r + 4) continue;
      if (Math.hypot(x - lake.x, z - lake.z) < lake.r + 3 + avoid) continue;
      if (track.basinAt(x, z, 8).in) continue;
      out.push([x, z, heightAt(x, z)]);
    }
    return out;
  };
  const instanced = (geo, mat, spots, scale) => {
    const m = new THREE.InstancedMesh(geo, mat, spots.length);
    spots.forEach(([x, z, y, kk, rot], i) => {
      const k = kk ?? rng.range(scale[0], scale[1]);
      tmpQ.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, rot ?? rng.range(0, Math.PI * 2));
      m.setMatrixAt(i, tmpM.compose(tmpV.set(x, y - 0.1, z), tmpQ, tmpS.set(k, k, k)));
    });
    m.computeBoundingSphere();
    scene.add(m);
    return m;
  };
  const flat = lambert({ flatShading: true });
  instanced(treeGeometry(look.trunk, look.leaves, look.leaves2), flat, placeAll(260, 26, 220), [0.9, 1.9]);
  instanced(palmGeometry(look.trunk, look.leaves2), flat, placeAll(70, 8, 50), [0.8, 1.3]);
  // palmiers au bord du lac
  {
    const s = [];
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2 + rng.range(-0.15, 0.15), r = lake.r + rng.range(5, 10);
      const x = lake.x + Math.cos(a) * r, z = lake.z + Math.sin(a) * r;
      if (track.clearance(x, z) - track.wallAt > 4) s.push([x, z, heightAt(x, z)]);
    }
    instanced(palmGeometry(look.trunk, look.leaves2), flat, s, [0.9, 1.3]);
  }
  instanced(paint(new THREE.DodecahedronGeometry(1.2, 0), look.rock), flat, placeAll(120, 3, 120), [0.6, 2.6]);

  // Plantes Quaternius (fougères, herbes, fleurs, champignons) : beaucoup, près de la piste
  if (veg) {
    const kinds = {
      Fern_1: [260, 1.5, 30, [1.2, 2.2]],
      Grass_Common_Tall: [420, 1.2, 25, [1.2, 2.2]],
      Plant_1: [120, 2, 40, [1.5, 2.6]],
      Plant_1_Big: [80, 4, 60, [1.2, 2]],
      Flower_3_Group: [120, 1.2, 18, [1.2, 1.8]],
      Flower_4_Group: [120, 1.2, 18, [1.2, 1.8]],
      Mushroom_Common: [60, 3, 40, [1.2, 2.2]],
      RockPath_Round_Small_1: [50, 1, 20, [1.5, 3]],
    };
    veg.updateMatrixWorld(true);
    veg.traverse((o) => {
      if (!o.isMesh) return;
      let node = o;
      while (node.parent && !kinds[node.name]) node = node.parent;
      const k = kinds[node.name];
      if (!k) return;
      // garde rotation et échelle du modèle, retire sa position dans le pack
      const mw = o.matrixWorld.clone();
      const np = new THREE.Vector3().setFromMatrixPosition(node.matrixWorld);
      mw.elements[12] -= np.x;
      mw.elements[13] -= np.y;
      mw.elements[14] -= np.z;
      const geo = o.geometry.clone().applyMatrix4(mw);
      const mat = o.material;
      mat.side = THREE.DoubleSide;
      // mêmes places, tailles et rotations pour les primitives d'un même modèle
      node.userData.spots ??= placeAll(k[0], k[1], k[2], 2).map((p) => [...p, rng.range(k[3][0], k[3][1]), rng.range(0, Math.PI * 2)]);
      instanced(geo, mat, node.userData.spots, k[3]);
    });
  }

  // Montagnes à l'horizon
  {
    const mts = [];
    for (let k = 0; k < 30; k++) {
      const a = (k / 30) * Math.PI * 2, r = rng.range(430, 500), h = rng.range(60, 130);
      mts.push(paint(new THREE.ConeGeometry(rng.range(50, 90), h, 5).translate(ox + Math.cos(a) * r, h / 2 - 4, oz + Math.sin(a) * r), look.mountains));
    }
    scene.add(new THREE.Mesh(mergeGeometries(mts), lambert({ flatShading: true, fog: false })));
  }

  // ---------- Animation du décor (visuel seulement) ----------
  const puffs = Array.from({ length: PUFFS }, (_, k) => ({ t: k / PUFFS, a: k * 2.4 }));
  function update(dt, t, erupting) {
    const pulse = 0.8 + Math.sin(t * 2.3) * 0.2;
    lavaMat.color.set(look.lava).multiplyScalar(pulse + (erupting ? 0.3 : 0));
    for (let k = 0; k < PUFFS; k++) {
      const p = puffs[k];
      p.t += dt * (erupting ? 0.35 : 0.09);
      if (p.t > 1) p.t -= 1;
      const s = 0.6 + p.t * 2.4;
      tmpV.set(volcano.x + Math.cos(p.a) * p.t * 10 + p.t * 18, top + p.t * 60, volcano.z + Math.sin(p.a) * p.t * 10);
      puffMesh.setMatrixAt(k, tmpM.compose(tmpV, tmpQ.identity(), tmpS.setScalar(s)));
    }
    puffMesh.instanceMatrix.needsUpdate = true;
  }

  return { heightAt, update, top, center: { x: ox, z: oz } };
}
