// Végétation réaliste, reprise de Super Kart Famille (src/vegetation.js) :
// - forêt d'« imposteurs » : arbres réalistes Poly Haven (CC0) photographiés sous 8 angles, rangés
//   dans un atlas (assets/arbres.webp + arbres.json). Chaque arbre est un rectangle qui se tourne
//   vers la caméra et montre la photo prise du bon côté. Toute la forêt = 1 InstancedMesh, 1 draw call ;
// - modèles réalistes (assets/realiste.glb) : cycas (Valykor, CC-BY 4.0), fougère et rochers
//   scannés (Poly Haven, CC0), en InstancedMesh.
import { THREE } from '@kit/three.js';
import { burnable } from './lava.js';
import { inClump } from './world.js';

const VUES = 8;
// teinte multipliée par arbre (un peu moins de jaune sur les sapins), comme dans l'original
const TEINTES = {
  sapin_a: [0.74, 0.8, 0.66], sapin_b: [0.74, 0.8, 0.66], ile_a: [0.92, 0.94, 0.84], jacaranda: [1.0, 0.98, 0.9],
  petit_arbre: [0.66, 0.74, 0.56], pachira_c: [1.0, 1.0, 0.92], pachira_d: [1.0, 1.0, 0.92], calathea: [1.0, 1.0, 0.94], anthurium: [1.0, 1.0, 0.94],
};
// [sprite, hauteur min, hauteur max, poids]
const SOUS_BOIS = [['anthurium', 1.6, 3.0, 3], ['calathea', 1.5, 2.8, 3], ['pachira_c', 2.0, 3.5, 2], ['pachira_d', 3.0, 5.5, 3]];
const ARBRES_PROCHES = [['ile_a', 9, 14, 6], ['petit_arbre', 7, 11, 3], ['pachira_d', 4.5, 7, 2], ['sapin_a', 17, 25, 3], ['sapin_b', 13, 19, 3], ['jacaranda', 13, 19, 1]];
const ARBRES_LOIN = [['sapin_a', 18, 26, 4], ['sapin_b', 14, 20, 3], ['ile_a', 11, 16, 4], ['jacaranda', 15, 22, 2]];

function weighted(rng, list) {
  let t = rng.next() * list.reduce((s, e) => s + e[3], 0);
  for (const e of list) if ((t -= e[3]) <= 0) return e;
  return list[list.length - 1];
}

/** Matériau des imposteurs (shader de l'original : rectangle tourné vers la caméra, 8 vues, fondu tramé). */
function impostorMaterial(info, texture) {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const names = Object.keys(info.sprites);
  const vues = [];
  for (const n of names) for (const v of info.sprites[n].vues) vues.push(new THREE.Vector4(...v));
  const mat = new THREE.MeshBasicMaterial({ map: texture, alphaTest: 0.5, alphaToCoverage: true });
  queueMicrotask(() => burnable(mat, 'impostor')); // (après la mise en place de son propre shader)
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uVues = { value: vues };
    sh.uniforms.uTaille = { value: new THREE.Vector2(...info.taille) };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aSprite;
        uniform vec4 uVues[${vues.length}];
        varying vec2 vUv0;
        varying vec2 vUv1;
        varying float vMelange;`)
      .replace('#include <project_vertex>', `
        vec4 centre = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vec3 axeX = (modelMatrix * instanceMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz;
        float sx = length(axeX), sy = length((modelMatrix * instanceMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
        vec2 versCam = cameraPosition.xz - centre.xz;
        versCam /= max(length(versCam), 1e-4);
        vec3 droite = vec3(versCam.y, 0.0, -versCam.x);
        vec4 mvPosition = viewMatrix * vec4(centre.xyz + droite * position.x * sx + vec3(0.0, position.y * sy, 0.0), 1.0);
        gl_Position = projectionMatrix * mvPosition;
        float angle = atan(versCam.x, versCam.y) - atan(-axeX.z, axeX.x);
        float f = fract(angle / 6.2831853) * ${VUES}.0;
        float k0 = floor(f);
        vMelange = smoothstep(0.3, 0.7, f - k0);
        int base = int(aSprite + 0.5) * ${VUES};
        vec4 r0 = uVues[base + int(k0)];
        vec4 r1 = uVues[base + int(mod(k0 + 1.0, ${VUES}.0))];
        vUv0 = r0.xy + uv * r0.zw;
        vUv1 = r1.xy + uv * r1.zw;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec2 uTaille;
        varying vec2 vUv0;
        varying vec2 vUv1;
        varying float vMelange;`)
      .replace('#include <map_fragment>', `
        vec4 c0 = texture2D(map, vUv0), c1 = texture2D(map, vUv1);
        float bruit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        vec4 sampledDiffuseColor = vMelange > bruit ? c1 : c0;
        vec2 ddx = dFdx(vUv0 * uTaille), ddy = dFdy(vUv0 * uTaille);
        float lod = 0.5 * log2(max(max(dot(ddx, ddx), dot(ddy, ddy)), 1e-8));
        sampledDiffuseColor.a = min(1.0, sampledDiffuseColor.a * (1.0 + max(lod, 0.0) * 0.35));
        diffuseColor *= sampledDiffuseColor;`);
  };
  return { mat, names };
}

/** Modèles réalistes : { nom: { pieces: [{ geo, mat }], radius } }, normalisés (hauteur 1, posés au sol). */
export function prepareModels(gltf) {
  const out = {};
  gltf.scene.updateMatrixWorld(true);
  for (const root of gltf.scene.children) {
    const name = root.name.replace(/\.?\d{3}$/, '');
    const box = new THREE.Box3().setFromObject(root);
    const h = Math.max(0.001, box.max.y - box.min.y);
    const c = box.getCenter(new THREE.Vector3());
    const pieces = [];
    root.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
      g.translate(-c.x, -box.min.y, -c.z);
      g.scale(1 / h, 1 / h, 1 / h);
      const old = o.material;
      const leaves = old.alphaTest > 0 || old.transparent || old.alphaMap;
      const m = new THREE.MeshLambertMaterial({
        map: old.map ?? null, color: old.color, normalMap: old.normalMap ?? null,
        alphaTest: leaves ? Math.max(0.4, old.alphaTest || 0.5) : 0, side: leaves ? THREE.DoubleSide : THREE.FrontSide,
      });
      if (m.map) m.map.anisotropy = 4;
      burnable(m, 'plant');
      pieces.push({ geo: g, mat: m });
    });
    // rayon au sol (hauteur 1) : 85 % des sommets sont plus près de l'axe
    const d = [];
    for (const { geo } of pieces) {
      const p = geo.attributes.position;
      for (let k = 0; k < p.count; k++) d.push(Math.hypot(p.getX(k), p.getZ(k)));
    }
    d.sort((a, b) => a - b);
    out[name] = { pieces, radius: d.length ? d[Math.floor(d.length * 0.85)] : 0.3 };
  }
  return out;
}

export const HEIGHTS = { Fougere: 1.05, Cycas: 3.2, Gros_Rocher: 3.4, Rocher_Mousse_A: 2.2, Rocher_Mousse_B: 1.6, Rocher_Mousse_C: 1.8, Rocher_07: 1.8, Caillou_A: 0.3, Caillou_B: 0.26 };

/**
 * scene, track, rng ; heightAt(x, z) ; free(x, z, r) : faux si le point est réservé (volcan, lac, troupeaux...)
 * info, texture : atlas des imposteurs ; realGltf : realiste.glb
 */
export function plantVegetation({ scene, track, rng, heightAt, free, info, texture, realGltf, center }) {
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3();
  const UP = THREE.Object3D.DEFAULT_UP;
  const models = prepareModels(realGltf);

  // repère local rapide autour de la piste : distance libre au bord (talus et tranchée compris)
  const clear = (x, z) => track.clearance(x, z) - track.wallAt;

  // ---------- Forêt d'imposteurs ----------
  const trees = [];
  const C = 3, R = 330;
  const add = (x, z, e, d, dark = 1) => trees.push({ x, z, sprite: e[0], h: e[1] + rng.next() * (e[2] - e[1]), r: rng.next() * 6.283, c: (0.86 + rng.next() * 0.16) * dark, d });
  for (let gx = -R; gx < R; gx += C) {
    for (let gz = -R; gz < R; gz += C) {
      const x = center.x + gx + rng.next() * C, z = center.z + gz + rng.next() * C;
      const d = clear(x, z);
      if (d < 2.5 || d > 300) continue;
      if (!free(x, z, 2)) continue;
      // densités (par m²) selon la distance à la route ; près de la route, des trouées pour voir les dinos
      const opening = 0.5 + 0.5 * Math.sin(x * 0.021 + z * 0.017) * Math.sin(x * 0.013 - z * 0.019);
      const o = opening > 0.62 ? 0.85 : 0;
      const dSous = (d < 7 ? 0 : d < 26 ? 0.16 : d < 70 ? 0.04 : 0) * (1 - o); // (rien de plat au bord de la route : vus de près, ils font carton)
      let dTree = d < 30 ? 1 / 16 : d < 60 ? 1 / 24 : d < 90 ? 1 / 40 : d < 170 ? 1 / 95 : 1 / 220;
      dTree *= 1 - o * 0.9;
      const list = d < 90 ? ARBRES_PROCHES : ARBRES_LOIN;
      for (let n = dSous * C * C; n > 0; n--) if (rng.next() < n) add(x + (rng.next() - 0.5) * C, z + (rng.next() - 0.5) * C, weighted(rng, SOUS_BOIS), d);
      // grands arbres pas trop près : ils ne doivent pas cacher la route à la caméra
      if (d > 12 && rng.next() < dTree * C * C) add(x, z, weighted(rng, list), d, d > 170 ? 0.92 : 1);
    }
  }
  // du plus près au plus loin : le GPU ne colorie pas deux fois les mêmes pixels
  trees.sort((a, b) => a.d - b.d);
  {
    const { mat, names } = impostorMaterial(info, texture);
    const geo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    const sprites = new Float32Array(trees.length);
    const im = new THREE.InstancedMesh(geo, mat, trees.length);
    im.frustumCulled = false; // les rectangles tournent dans le shader
    const col = new THREE.Color();
    trees.forEach((p, i) => {
      const s = info.sprites[p.sprite];
      tmpQ.setFromAxisAngle(UP, p.r);
      im.setMatrixAt(i, tmpM.compose(tmpV.set(p.x, heightAt(p.x, p.z) + s.bas * p.h - 0.15, p.z), tmpQ, tmpS.set(s.largeur * p.h, s.hauteur * p.h, 1)));
      const t = TEINTES[p.sprite] ?? [1, 1, 1];
      im.setColorAt(i, col.setRGB(t[0] * p.c, t[1] * p.c, t[2] * p.c, THREE.SRGBColorSpace));
      sprites[i] = names.indexOf(p.sprite);
    });
    geo.setAttribute('aSprite', new THREE.InstancedBufferAttribute(sprites, 1));
    scene.add(im);
  }

  // ---------- Modèles réalistes (cycas, fougères, rochers) ----------
  const instanced = (name, spots) => {
    const md = models[name];
    if (!md || !spots.length) return;
    for (const { geo, mat } of md.pieces) {
      const im = new THREE.InstancedMesh(geo, mat, spots.length);
      spots.forEach(([x, z, s, r], i) => {
        const e = HEIGHTS[name] * s;
        tmpQ.setFromAxisAngle(UP, r);
        im.setMatrixAt(i, tmpM.compose(tmpV.set(x, heightAt(x, z) - 0.05, z), tmpQ, tmpS.set(e, e, e)));
      });
      im.computeBoundingSphere();
      scene.add(im);
    }
  };
  const scatter = (count, minC, maxC, sMin, sMax, clump = false) => {
    const out = [];
    for (let guard = 0; out.length < count && guard < count * 60; guard++) {
      const x = center.x + (rng.next() - 0.5) * 2 * R, z = center.z + (rng.next() - 0.5) * 2 * R;
      const d = clear(x, z);
      if (d < minC || d > maxC || !free(x, z, 2)) continue;
      if (clump && !inClump(x, z)) continue;
      out.push([x, z, sMin + rng.next() * (sMax - sMin), rng.next() * 6.283]);
    }
    return out;
  };
  instanced('Fougere', scatter(320, 1.2, 14, 1.4, 2.8, false)); // (en vrai 3D au bord de la route, à la place des arbres plats) // (peu nombreuses, grandes, en touffes)
  instanced('Cycas', scatter(160, 2.5, 20, 1, 1.8, false));
  instanced('Gros_Rocher', scatter(40, 4, 120, 0.8, 1.8));
  for (const r of ['Rocher_Mousse_A', 'Rocher_Mousse_B', 'Rocher_Mousse_C', 'Rocher_07']) instanced(r, scatter(45, 2.5, 100, 0.7, 1.6));
  for (const r of ['Caillou_A', 'Caillou_B']) instanced(r, scatter(120, 1, 20, 0.8, 1.6));

  // ---------- Rochers de l'entonnoir avant le diplodocus (ce sont eux qui « font » les murs) ----------
  if (track.funnelLen) {
    const names = ['Rocher_Mousse_A', 'Rocher_Mousse_C', 'Rocher_07'];
    const spots = { Rocher_Mousse_A: [], Rocher_Mousse_C: [], Rocher_07: [] };
    const N = track.N;
    for (let k = track.moundLen + 2; k <= track.funnelLen + 8; k += 2) {
      const i = (track.diploStart - k + N) % N;
      for (const side of [1, -1]) {
        const name = names[(k + (side > 0 ? 1 : 2)) % 3];
        const s = 1.1 + ((k * 7) % 5) * 0.12;
        const rad = models[name].radius * HEIGHTS[name] * s;
        const lat = side * (track.limitAt(i) + 1.0 + rad * 0.8);
        if (Math.abs(lat) - rad > track.wallAt + 1) continue; // au-delà des murs : inutile
        spots[name].push([track.cx[i] + track.nx[i] * lat, track.cz[i] + track.nz[i] * lat, s, k * 1.3 + side]);
      }
    }
    for (const n of names) instanced(n, spots[n]);
  }

  return { trees: trees.length };
}
