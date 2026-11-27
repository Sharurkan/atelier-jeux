// Décor de l'île : terrain vallonné, lac, volcan (coulées + fumée), arche de départ, végétation.
// Tout est construit une fois au chargement ; le répété passe par InstancedMesh.
import { THREE } from '@kit/three.js';
import { waterMaterial } from './water.js';
import { paint, mergeGeometries } from './models.js';
import { burnable } from './lava.js';
import { groundDetail } from './ground.js';

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** Touffes : vrai dans environ 45 % de la carte (taches de 20 à 40 m), faux dans les clairières. */
export function inClump(x, z) {
  const n = Math.sin(x * 0.045 + 1.3) * Math.sin(z * 0.05 - 0.7) + 0.6 * Math.sin(x * 0.11 - z * 0.09 + 2.1);
  return n > 0.15;
}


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
export function buildWorld({ scene, track, look, rng, spots, veg, volcanoGltf, volcanoTex }) {
  // (textures chargées avant la course par main.js ; lues sans conversion sRGB, comme dans l'original)
  for (const t of [volcanoTex.rock, volcanoTex.ash]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = 4;
  }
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
  let groundMesh = null, meshH = null;
  function heightAt(x, z) {
    // bassin de l'aquarium : fond de sable ; tranchée : le terrain descend au niveau de la route
    // mer : plage puis fond marin ; le volcan au large devient une île
    if (track.basinAt(x, z, 30).in) {
      const dv = Math.hypot(x - volcano.x, z - volcano.z);
      const island = dv < volcano.r + 60 ? 1.5 - 14 * smooth((dv - volcano.r) / 60) : -99;
      const sea = track.lakeFloor(x, z);
      const land = track.seaDist(x, z) < 0 ? Math.max(sea, 0.2 * smooth(-track.seaDist(x, z) / 30)) : sea;
      // près de la route (et du tuyau) : le terrain reste sous la chaussée, sans couper le tunnel
      const nr = track.nearest(x, z);
      // sous la route de verre du tuyau : le fond est creusé (des poissons passent dessous)
      const lim = track.aqua[nr.i] ? track.hill[nr.i] - (track.dryTube?.[nr.i] ? 0.6 : 11) : track.hill[nr.i] - 0.08;
      const k = smooth((nr.d - track.wallAt - 4) / 14);
      const hh = Math.max(land, island);
      // chenal sec du tuyau : terrain sous la route sur toute la largeur des murets (la grille du terrain est grossière)
      if (track.dryTube?.[nr.i] && nr.d < track.wallAt + 16) return Math.min(hh, lim);
      // (fosse sous le tuyau, large : le mosasaure passe dessous en s'enroulant)
      if (track.aqua[nr.i] && !track.dryTube?.[nr.i] && nr.d < track.wallAt + 28) return Math.min(hh, lim - 7 + smooth((nr.d - track.wallAt - 16) / 12) * (hh - lim + 7));
      return nr.d < track.wallAt + 4 ? Math.min(hh, lim) : Math.min(hh, lim + (hh - lim) * k + (hh > lim ? 0 : 0));
    }
    const nn = track.nearest(x, z);
    const hl = track.hill[nn.i];
    if (hl < -0.05 && nn.d < track.wallAt + 4) return hl - 0.6;
    const c = track.clearance(x, z) - track.wallAt;
    let h = smooth((c - 10) / 70) * (fbm(x * 0.012, z * 0.012) * 26 - 4);
    if (track.desertAt?.(x, z)) h = smooth((c - 8) / 40) * (Math.sin(x * 0.05 + z * 0.02) * 0.5 + 0.5) * 6; // dunes douces
    if (track.bellyAt?.(x, z, 6)) h = Math.min(h, 0); // (sol plat sous le T-rex couché)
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
    const cols = new Float32Array(pos.count * 3), soil = new Float32Array(pos.count);
    const cGrass = new THREE.Color(look.ground), cGrass2 = new THREE.Color(look.ground2), cDirt = new THREE.Color(look.dirt);
    const cSand = new THREE.Color(look.sand), c = new THREE.Color(), cSea = new THREE.Color(look.seabed);
    const cDesert = new THREE.Color(look.desertSand), cAsh = new THREE.Color(look.desertAsh);
    for (let v = 0; v < pos.count; v++) {
      const x = pos.getX(v), z = pos.getZ(v);
      const h = heightAt(x, z);
      pos.setY(v, h - 0.05);
      const clear = track.clearance(x, z) - track.wallAt;
      const n = fbm(x * 0.05, z * 0.05);
      c.copy(cGrass).lerp(cGrass2, smooth((n - 0.35) * 3));
      if (clear < 6) c.lerp(cDirt, 0.55 * Math.min(1, 1 - clear / 6)); // terre battue au bord de la piste
      let sw = 0; // (poids « sable » : texture de sable au lieu d'herbe)
      if (h < 0.2 && Math.hypot(x - lake.x, z - lake.z) < lake.r + 12) { c.lerp(cSand, 0.85); sw = 1; }
      if (h > 12) c.lerp(cDirt, smooth((h - 12) / 10) * 0.6);
      if (track.basinAt(x, z, 22).in) sw = 1;
      if (track.desertAt?.(x, z)) sw = 1;
      soil[v] = sw;
      if (track.basinAt(x, z, 22).in) c.copy(cSand).lerp(cDirt, smooth(-h / 12) * 0.35).lerp(cSea, smooth((-h - 6) / 10) * 0.75); // plage et fond marin (plus sombre en profondeur)
      if (track.desertAt?.(x, z)) c.copy(cDesert).lerp(cAsh, smooth((fbm(x * 0.03, z * 0.03) - 0.35) * 2.5) * 0.7); // désert : sable et cendre
      cols[v * 3] = c.r;
      cols[v * 3 + 1] = c.g;
      cols[v * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.setAttribute('aSoil', new THREE.BufferAttribute(soil, 1));
    g.computeVertexNormals();
    const groundMat = lambert();
    groundDetail(groundMat, { lake, waterY: -0.35 });
    burnable(groundMat, 'ground'); // devient roche volcanique au 3e tour
    groundMesh = new THREE.Mesh(g, groundMat);
    // hauteur réelle du maillage (triangles de la grille), pour trouver la vraie rive du lac
    meshH = (x, z) => {
      const gx = ((x - ox) / size + 0.5) * seg, gz = ((z - oz) / size + 0.5) * seg;
      const ix = Math.min(seg - 1, Math.max(0, Math.floor(gx))), iz = Math.min(seg - 1, Math.max(0, Math.floor(gz)));
      const fx = gx - ix, fz = gz - iz, Y = (i, j) => pos.getY(j * (seg + 1) + i);
      const a = Y(ix, iz), b = Y(ix, iz + 1), c = Y(ix + 1, iz + 1), d = Y(ix + 1, iz);
      return fx + fz <= 1 ? a + (d - a) * fx + (b - a) * fz : c + (b - c) * (1 - fx) + (d - c) * (1 - fz);
    };
    scene.add(groundMesh);
  }

  // ---------- Lac ----------
  // bord : eau turquoise peu profonde, ligne d'écume qui va et vient, bord adouci ; milieu plus sombre
  const shallow = new THREE.Color(look.shallowWater);
  // rive : pour 64 directions, distance au centre où le sol sort de l'eau (le bord du disque sinon)
  const SHORE = 64, shoreR = new Float32Array(SHORE);
  for (let k = 0; k < SHORE; k++) {
    const a = (k / SHORE) * Math.PI * 2 - Math.PI;
    let r = lake.r + 6;
    while (r > 0 && meshH(lake.x + Math.cos(a) * r, lake.z + Math.sin(a) * r) > -0.35) r -= 0.2;
    shoreR[k] = r;
  }
  const lakeShore = (sh) => {
    sh.uniforms.uShore = { value: shoreR };
    sh.fragmentShader = sh.fragmentShader.replace('uniform vec3 uSky, uDeep;', 'uniform vec3 uSky, uDeep;\nuniform float uShore[64];');
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
      {
        vec2 dp = vWPos.xz - vec2(${lake.x.toFixed(1)}, ${lake.z.toFixed(1)});
        float dl = length(dp), an = atan(dp.y, dp.x);
        float fi = (an / 6.2832 + 0.5) * 64.0;
        int i0 = int(floor(fi));
        float sr = mix(uShore[i0 % 64], uShore[(i0 + 1) % 64], fract(fi));
        float edge = sr - dl;
        // eau colorée : bleu-vert profond au milieu, turquoise au bord (au lieu du reflet pâle du ciel) ;
        // la lumière des vagues est gardée (luminance)
        float lum = dot(outgoingLight, vec3(0.3, 0.45, 0.25));
        vec3 base = mix(vec3(0.05, 0.36, 0.47), vec3(${shallow.r.toFixed(3)}, ${shallow.g.toFixed(3)}, ${shallow.b.toFixed(3)}), 1.0 - smoothstep(1.0, 12.0, edge));
        outgoingLight = mix(outgoingLight, base * (0.45 + 0.85 * lum), 0.7);
        float swash = 1.8 + 0.8 * sin(uTime * 0.9 + an * 3.0) + 0.45 * sin(an * 17.0 - uTime * 0.6);
        float lace = 0.5 + 0.5 * sin(an * 41.0 + wh * 25.0 + uTime * 1.7);
        diffuseColor.a *= mix(1.0, 0.55, 1.0 - smoothstep(0.5, 7.0, edge)); // (peu profond : on voit le fond)
        float foam = (1.0 - smoothstep(0.0, swash, edge)) * smoothstep(-0.05, 0.4, edge) * (0.55 + 0.45 * lace);
        foam += (1.0 - smoothstep(swash + 0.6, swash + 1.8, edge)) * smoothstep(swash + 0.1, swash + 0.6, edge) * 0.6 * lace;
        outgoingLight = mix(outgoingLight, vec3(0.97, 1.0, 1.0), clamp(foam, 0.0, 1.0));
        diffuseColor.a = max(diffuseColor.a, foam);
      }
      #include <opaque_fragment>`);
  };
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(lake.r + 6, 40).rotateX(-Math.PI / 2).translate(lake.x, -0.35, lake.z),
    waterMaterial({ color: look.water, deep: look.deepWater, sky: new THREE.Color(look.sky).lerp(new THREE.Color('#bfe6f2'), 0.55), alpha: [0.72, 0.97], extra: lakeShore }),
  );
  water.renderOrder = 1;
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

  // ---------- Ailerons de requins dans le lac (1 draw call pour les ailerons, 1 pour l'écume) ----------
  const FINS = 5;
  const finShape = new THREE.Shape();
  finShape.moveTo(-1.3, 0);
  finShape.quadraticCurveTo(-0.6, 1.2, 0.9, 2.4);
  finShape.quadraticCurveTo(0.7, 1.0, 1.4, 0);
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 1, curveSegments: 6 })
    .translate(0, -0.4, -0.09).rotateY(Math.PI / 2); // le bord d'attaque vers +Z (sens de la nage)
  const finMesh = new THREE.InstancedMesh(finGeo, new THREE.MeshLambertMaterial({ color: look.finColor }), FINS);
  const foamMesh = new THREE.InstancedMesh(
    new THREE.RingGeometry(0.6, 1.4, 16, 1, Math.PI * 0.15, Math.PI * 0.7).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false }),
    FINS,
  );
  // sillages : traînées d'écume douce derrière chaque aileron (et derrière le mégalodon quand il fend l'eau)
  const TRAIL = 14, MEGA_TRAIL = 18;
  const wakeTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.45, 'rgba(255,255,255,0.55)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(cv);
  })();
  const wakeMesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: wakeTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    FINS * TRAIL + MEGA_TRAIL,
  );
  wakeMesh.renderOrder = 2;
  const wakeCol = new THREE.Color();
  for (let k = 0; k < wakeMesh.count; k++) wakeMesh.setColorAt(k, wakeCol.setScalar(0));
  const megaWake = Array.from({ length: MEGA_TRAIL }, () => ({ x: 0, z: 0, age: 99 }));
  let megaHead = 0, megaT = 0;
  finMesh.frustumCulled = foamMesh.frustumCulled = wakeMesh.frustumCulled = false;
  scene.add(finMesh, foamMesh, wakeMesh);
  const fins = Array.from({ length: FINS }, (_, n) => ({
    r: lake.r * (0.3 + n * 0.12), phase: rng.range(0, Math.PI * 2), speed: rng.range(0.25, 0.4) * (n % 2 ? 1 : -1), s: rng.range(0.9, 1.4),
  }));

  // ---------- Volcan : modèle réaliste « Zheltovsky volcano » (SebastianSosnowski, CC-BY 4.0), repris de l'original ----------
  // 380 m de large, 140 m de haut ; le pied du modèle plonge sous le sol (pas de bord visible).
  let top = 140, crater = { x: volcano.x, z: volcano.z, r: 25 }, volcanoModel = null;
  {
    const model = volcanoGltf.scene;
    model.traverse((o) => {
      if (!o.isMesh) return;
      const old = o.material;
      // comme dans l'original : la photo du modèle garde ses formes (ravines, arêtes), la couleur vient
      // de photos de roche volcanique sombre (ambientCG Rock031) et de cendres (Gravel024) plaquées en triplanaire
      o.material = new THREE.MeshLambertMaterial({ map: old.map ?? null, normalMap: old.normalMap ?? null });
      if (old.normalMap) o.material.normalScale.copy(old.normalScale).multiplyScalar(1.3);
      o.material.onBeforeCompile = (sh) => {
        sh.uniforms.tRocheV = { value: volcanoTex.rock };
        sh.uniforms.tCendre = { value: volcanoTex.ash };
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vMonde, vNormalMonde;')
          .replace('#include <project_vertex>', '#include <project_vertex>\nvMonde = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvNormalMonde = normalize(mat3(modelMatrix) * objectNormal);');
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vMonde, vNormalMonde;\nuniform sampler2D tRocheV, tCendre;')
          .replace('#include <map_fragment>', `#include <map_fragment>
            float lumP = dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2));
            vec3 nW = normalize(vNormalMonde + vec3(0.0, 1e-3, 0.0));
            vec3 bw = abs(nW); bw *= bw; bw *= bw; bw /= max(bw.x + bw.y + bw.z, 1e-4);
            vec3 det = texture2D(tRocheV, vMonde.zy / 11.0).rgb * bw.x + texture2D(tRocheV, vMonde.xz / 11.0).rgb * bw.y + texture2D(tRocheV, vMonde.xy / 11.0).rgb * bw.z;
            vec3 det2 = texture2D(tRocheV, vMonde.xz / 63.0 + 0.4).rgb;
            vec3 roche = det * (0.3 + 2.6 * lumP * lumP) * (0.7 + 2.0 * dot(det2, vec3(0.33)));
            vec3 cendre = texture2D(tCendre, vMonde.xz / 6.0).rgb * (0.5 + lumP);
            diffuseColor.rgb = mix(roche, cendre, clamp(smoothstep(0.78, 0.95, nW.y) * 0.7, 0.0, 1.0));`);
      };
      o.material.fog = false; // (le brouillard le blanchissait de loin)
      if (o.material.map) o.material.map.anisotropy = 4;
    });
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const sh = 380 / Math.max(size.x, size.z), sv = 140 / size.y;
    model.scale.set(sh, sv, sh);
    model.position.set(volcano.x, -2, volcano.z);
    scene.add(model);
    model.updateMatrixWorld(true);
    volcanoModel = model;
    // bord du cratère : sommets les plus hauts (centre et rayon)
    const v = new THREE.Vector3(), pts = [];
    let yMax = -Infinity;
    model.traverse((o) => {
      if (!o.isMesh) return;
      const p = o.geometry.attributes.position;
      for (let k = 0; k < p.count; k++) {
        v.fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld);
        yMax = Math.max(yMax, v.y);
        pts.push(v.x, v.y, v.z);
      }
    });
    let sx = 0, sz = 0, n = 0;
    for (let k = 0; k < pts.length; k += 3) if (pts[k + 1] > yMax - 7) { sx += pts[k]; sz += pts[k + 2]; n++; }
    crater.x = sx / n;
    crater.z = sz / n;
    let sr = 0;
    for (let k = 0; k < pts.length; k += 3) if (pts[k + 1] > yMax - 7) sr += Math.hypot(pts[k] - crater.x, pts[k + 2] - crater.z);
    crater.r = sr / n;
    top = yMax;
  }
  // lave du cratère (matériau sans lumière : elle brille, pulse avec l'éruption)
  const lavaMat = new THREE.MeshBasicMaterial({ color: look.lava, fog: false });
  {
    const m = new THREE.Mesh(new THREE.CircleGeometry(crater.r * 0.8, 24).rotateX(-Math.PI / 2).translate(crater.x, top - 6, crater.z), lavaMat);
    scene.add(m);
  }
  // Coulées de lave sur les flancs (comme dans l'original) : depuis le bord du cratère, chaque coulée
  // descend en suivant la plus forte pente du vrai relief (relevé par rayons sur le modèle) ; ruban
  // texturé « Lava 004 » (ambientCG, CC0) qui défile vers le bas, sans lumière : il brille.
  const flowTex = volcanoTex.lava.clone();
  flowTex.wrapS = flowTex.wrapT = THREE.RepeatWrapping;
  flowTex.colorSpace = THREE.SRGBColorSpace;
  flowTex.needsUpdate = true;
  const flowMat = new THREE.MeshBasicMaterial({ map: flowTex, color: '#ffffff', fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 });
  {
    const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3();
    const H = (x, z) => {
      ray.set(from.set(x, 400, z), down);
      const hit = ray.intersectObject(volcanoModel, true)[0];
      return hit ? hit.point.y : -100;
    };
    // vers où regarde le circuit (les coulées sont surtout sur la face visible)
    const toTrack = Math.atan2(oz - crater.z, ox - crater.x);
    const pos = [], uv = [];
    const flows = [-0.9, -0.45, -0.1, 0.3, 0.7, 1.15, 2.6];
    for (let f = 0; f < flows.length; f++) {
      let ang = toTrack + flows[f] + rng.range(-0.12, 0.12);
      let r = crater.r * 0.95, x = crater.x + Math.cos(ang) * r, z = crater.z + Math.sin(ang) * r;
      let y = H(x, z), s = 0, prev = null;
      for (let k = 0; k < 70; k++) {
        // pas suivant : la direction la plus en pente parmi 5 essais autour du cap
        let best = null;
        for (const da of [-0.5, -0.25, 0, 0.25, 0.5]) {
          const a = ang + da, nx = x + Math.cos(a) * 4, nz = z + Math.sin(a) * 4, ny = H(nx, nz);
          if (ny < -50) continue;
          const score = y - ny - Math.abs(da) * 0.6; // préfère tout droit à pente égale
          if (!best || score > best.score) best = { a, x: nx, z: nz, y: ny, score };
        }
        if (!best || best.y < 3) break;
        ang += (best.a - ang) * 0.6;
        const t = k / 70, half = 2 + t * 6 + Math.sin(k * 0.7 + f) * 0.8;
        const px = -Math.sin(ang) * half, pz = Math.cos(ang) * half;
        const cur = [x + px, y + 0.5, z + pz, x - px, y + 0.5, z - pz, s];
        if (prev) {
          pos.push(prev[0], prev[1], prev[2], prev[3], prev[4], prev[5], cur[0], cur[1], cur[2]);
          pos.push(prev[3], prev[4], prev[5], cur[3], cur[4], cur[5], cur[0], cur[1], cur[2]);
          uv.push(0, prev[6], 1, prev[6], 0, cur[6], 1, prev[6], 1, cur[6], 0, cur[6]);
        }
        prev = cur;
        s += 4 / 14;
        x = best.x;
        z = best.z;
        y = best.y;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    scene.add(new THREE.Mesh(g, flowMat));
  }
  // fumée : quelques boules grises qui montent et grossissent (1 draw call)
  const PUFFS = 10;
  const puffMesh = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(11, 1),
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
  const placeAll = (count, minC, maxC, avoid = 0, clump = false) => {
    const out = [];
    let guard = 0;
    while (out.length < count && guard++ < count * 60) {
      const x = ox + rng.range(-330, 330), z = oz + rng.range(-330, 330);
      const c = track.clearance(x, z) - track.wallAt;
      if (c < minC || c > maxC) continue;
      if (Math.hypot(x - volcano.x, z - volcano.z) < volcano.r + 4) continue;
      if (Math.hypot(x - lake.x, z - lake.z) < lake.r + 3 + avoid) continue;
      if (track.basinAt(x, z, 20).in) continue; // (rien sur la plage ni dans la mer)
      if (track.noPlant?.(x, z)) continue;
      if (track.desertAt?.(x, z)) continue;
      if (clump && !inClump(x, z)) continue; // (petites plantes : en touffes, pas partout)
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
  // (arbres, cycas, rochers : végétation réaliste, voir vegetation.js)

  // Plantes Quaternius (fougères, herbes, fleurs, champignons) : beaucoup, près de la piste
  if (veg) {
    const kinds = {
      Fern_1: [45, 1.5, 30, [1.6, 2.6]],
      Grass_Common_Tall: [90, 1.2, 25, [1.8, 2.8]],
      Plant_1: [40, 2, 40, [1.9, 3]],
      Plant_1_Big: [80, 4, 60, [1.2, 2]],
      Flower_3_Group: [40, 1.2, 18, [1.5, 2.2]],
      Flower_4_Group: [40, 1.2, 18, [1.5, 2.2]],
      Mushroom_Common: [60, 3, 40, [1.2, 2.2]],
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
      burnable(mat, 'plant');
      mat.side = THREE.DoubleSide;
      // couleurs de dessin animé adoucies (comme dans l'original) pour aller avec les plantes réalistes
      if (!mat.userData.soft) {
        const hsl = mat.color.getHSL({});
        mat.color.setHSL(hsl.h, hsl.s * 0.7, hsl.l * 0.92);
        mat.userData.soft = true;
      }
      // mêmes places, tailles et rotations pour les primitives d'un même modèle
      node.userData.spots ??= placeAll(k[0], k[1], k[2], 2, true).map((p) => [...p, rng.range(k[3][0], k[3][1]), rng.range(0, Math.PI * 2)]);
      instanced(geo, mat, node.userData.spots, k[3]);
    });
  }


  // ---------- Animation du décor (visuel seulement) ----------
  const puffs = Array.from({ length: PUFFS }, (_, k) => ({ t: k / PUFFS, a: k * 2.4 }));
  function update(dt, t, erupting, megaFin = null) {
    const pulse = 0.8 + Math.sin(t * 2.3) * 0.2;
    lavaMat.color.set(look.lava).multiplyScalar(pulse + (erupting ? 0.3 : 0));
    flowTex.offset.y -= dt * (erupting ? 0.5 : 0.18); // la lave coule vers le bas
    flowMat.color.setScalar(0.9 + 0.25 * pulse + (erupting ? 0.4 : 0));
    for (let k = 0; k < PUFFS; k++) {
      const p = puffs[k];
      p.t += dt * (erupting ? 0.35 : 0.09);
      if (p.t > 1) p.t -= 1;
      const s = 0.6 + p.t * 2.4;
      tmpV.set(crater.x + Math.cos(p.a) * p.t * 25 + p.t * 50, top + p.t * 150, crater.z + Math.sin(p.a) * p.t * 25);
      puffMesh.setMatrixAt(k, tmpM.compose(tmpV, tmpQ.identity(), tmpS.setScalar(s)));
    }
    puffMesh.instanceMatrix.needsUpdate = true;
    // ailerons : ils tournent en rond, ondulent un peu et laissent une écume derrière eux
    for (let k = 0; k < FINS; k++) {
      const f = fins[k];
      f.phase += dt * f.speed;
      const x = lake.x + Math.cos(f.phase) * f.r, z = lake.z + Math.sin(f.phase) * f.r;
      const head = Math.atan2(-Math.sin(f.phase) * Math.sign(f.speed), Math.cos(f.phase) * Math.sign(f.speed)) ;
      tmpQ.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, head + Math.sin(t * 2 + k) * 0.12);
      finMesh.setMatrixAt(k, tmpM.compose(tmpV.set(x, -0.35 + Math.sin(t * 1.5 + k) * 0.12, z), tmpQ, tmpS.setScalar(f.s)));
      tmpQ.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, head + Math.PI);
      foamMesh.setMatrixAt(k, tmpM.compose(tmpV.set(x, -0.28, z), tmpQ, tmpS.set(f.s * 1.3, 1, f.s * (1.6 + 0.3 * Math.sin(t * 6 + k)))));
    }
    // traînées des ailerons : points déjà parcourus sur leur cercle, qui s'élargissent et s'effacent
    for (let k = 0; k < FINS; k++) {
      const f = fins[k], sg = Math.sign(f.speed);
      for (let j = 0; j < TRAIL; j++) {
        const u = (j + 1) / TRAIL, ph = f.phase - sg * (j + 1) * (0.75 / f.r);
        const x = lake.x + Math.cos(ph) * f.r, z = lake.z + Math.sin(ph) * f.r;
        tmpQ.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, -ph);
        const w = f.s * (1.1 + u * 2.6), n = k * TRAIL + j;
        wakeMesh.setMatrixAt(n, tmpM.compose(tmpV.set(x, -0.3, z), tmpQ, tmpS.set(w, 1, f.s * 1.4)));
        wakeMesh.setColorAt(n, wakeCol.setScalar(0.55 * (1 - u) * (0.8 + 0.2 * Math.sin(t * 7 + j))));
      }
    }
    // mégalodon : un point d'écume toutes les 0,06 s tant que l'aileron fend l'eau
    megaT -= dt;
    if (megaFin && megaT <= 0) {
      megaT = 0.06;
      const p = megaWake[megaHead];
      p.x = megaFin.x;
      p.z = megaFin.z;
      p.age = 0;
      megaHead = (megaHead + 1) % MEGA_TRAIL;
    }
    for (let j = 0; j < MEGA_TRAIL; j++) {
      const p = megaWake[j];
      p.age += dt;
      const u = Math.min(1, p.age / 1.1), n = FINS * TRAIL + j;
      wakeMesh.setMatrixAt(n, tmpM.compose(tmpV.set(p.x, -0.3, p.z), tmpQ.identity(), tmpS.set(2 + u * 5, 1, 2 + u * 5)));
      wakeMesh.setColorAt(n, wakeCol.setScalar(0.7 * (1 - u)));
    }
    wakeMesh.instanceMatrix.needsUpdate = true;
    wakeMesh.instanceColor.needsUpdate = true;
    finMesh.instanceMatrix.needsUpdate = true;
    foamMesh.instanceMatrix.needsUpdate = true;
  }

  return { heightAt, update, top, crater, center: { x: ox, z: oz }, ground: groundMesh };
}
