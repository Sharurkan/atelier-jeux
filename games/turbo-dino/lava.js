// Le monde en lave, version allégée de celui de Super Kart Famille (src/lave.js) :
// au 3e tour, une vague part du volcan et transforme tout sur son passage : le sol devient de la
// roche volcanique craquelée où la lave rougeoie, des mares de lave s'ouvrent loin de la route,
// les arbres et les plantes se calcinent. La route ne change pas.
//
// Vraies textures libres (ambientCG, CC0, reprises de l'original) : roche-lave.jpg + roche-lave-braise.jpg
// (« Lava 001 » : roche et fissures), lave.jpg (« Lava 004 » : lave en fusion, les mares).
// Tout passe par quelques uniforms partagés lus par les matériaux existants (onBeforeCompile) :
// aucune géométrie ni aucun matériau en plus, rien n'est alloué à chaque image.
import { THREE } from '@kit/three.js';

const WIDTH = 60; // m : largeur du front (derrière lui, tout est transformé)

export const LAVA = {
  uniforms: {
    uLavaCenter: { value: new THREE.Vector2() },
    uLavaR: { value: -500 }, // front de la vague (m depuis le volcan) ; négatif : rien
    uLavaTime: { value: 0 },
    tRock: { value: null },
    tGlow: { value: null },
    tLava: { value: null },
    tRoad: { value: null }, // distance à la route (pour les mares : jamais sur la piste)
    uRoadMin: { value: new THREE.Vector2() },
    uRoadSize: { value: 1 },
  },
};

const GLSL = `
uniform vec2 uLavaCenter, uRoadMin;
uniform float uLavaR, uLavaTime, uRoadSize;
uniform sampler2D tRock, tGlow, tLava, tRoad;
varying vec3 vLavaW;
float lavaBurn(vec2 xz) { return smoothstep(uLavaR, uLavaR - ${WIDTH.toFixed(1)}, distance(xz, uLavaCenter)); }
float lavaRing(vec2 xz) { float e = uLavaR - distance(xz, uLavaCenter); return exp(-(e - 6.0) * (e - 6.0) / 40.0) * step(-100.0, uLavaR); }
`;

/** Charge les textures et la carte de distance à la route. */
export function initLava({ url, track, center, size = 1000 }) {
  const ld = new THREE.TextureLoader();
  const tex = (f) => {
    const t = ld.load(url(f));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const u = LAVA.uniforms;
  u.tRock.value = tex('roche-lave.jpg');
  u.tGlow.value = tex('roche-lave-braise.jpg');
  u.tLava.value = tex('lave.jpg');
  // distance libre à la route (talus compris), 0..60 m, sur une grille de 128 × 128
  const R = 128, data = new Uint8Array(R * R * 4);
  for (let j = 0; j < R; j++)
    for (let i = 0; i < R; i++) {
      const x = center.x - size / 2 + ((i + 0.5) / R) * size, z = center.z - size / 2 + ((j + 0.5) / R) * size;
      const d = Math.max(0, Math.min(60, track.clearance(x, z) - track.wallAt));
      data[(j * R + i) * 4] = (d / 60) * 255;
      data[(j * R + i) * 4 + 3] = 255;
    }
  const road = new THREE.DataTexture(data, R, R);
  road.magFilter = road.minFilter = THREE.LinearFilter;
  road.needsUpdate = true;
  u.tRoad.value = road;
  u.uRoadMin.value.set(center.x - size / 2, center.z - size / 2);
  u.uRoadSize.value = size;
}

/** Nouvelle course : plus de lave ; la vague partira de ce point. */
export function resetLava(x, z) {
  LAVA.uniforms.uLavaCenter.value.set(x, z);
  LAVA.uniforms.uLavaR.value = -500;
}

/**
 * Rend un matériau « brûlable ». kind : 'ground' (roche + fissures + mares), 'plant' (calciné),
 * 'impostor' (arbres-photos : le pied de l'arbre est dans la variable centre du shader).
 */
export function burnable(mat, kind) {
  if (mat.userData.burnable) return;
  mat.userData.burnable = true;
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r);
    Object.assign(sh.uniforms, LAVA.uniforms);
    const world = kind === 'impostor'
      ? 'vLavaW = centre.xyz;'
      : `vec4 lw = vec4(transformed, 1.0);
         #ifdef USE_INSTANCING
           lw = instanceMatrix * lw;
         #endif
         vLavaW = (modelMatrix * lw).xyz;`;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${GLSL}`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>\n${world}`);
    let frag;
    if (kind === 'ground') {
      frag = `
        float burn = lavaBurn(vLavaW.xz);
        if (burn > 0.001) {
          vec2 tuv = vLavaW.xz * 0.045;
          vec3 rock = texture2D(tRock, tuv).rgb * 0.75;
          float pulse = 0.75 + 0.25 * sin(uLavaTime * 2.0 + vLavaW.x * 0.05 + vLavaW.z * 0.07);
          vec3 glow = texture2D(tGlow, tuv).rgb * vec3(2.4, 1.0, 0.35) * pulse;
          // mares de lave : zones claires de la photo vue de haut, à plus de 14 m de la route
          float far = smoothstep(14.0 / 60.0, 22.0 / 60.0, texture2D(tRoad, (vLavaW.xz - uRoadMin) / uRoadSize).r);
          float g = dot(texture2D(tLava, vLavaW.xz / 420.0 + vec2(0.13, 0.71)).rgb, vec3(0.45, 0.45, 0.1));
          float pool = smoothstep(0.30, 0.36, g) * far;
          vec3 lavaCol = texture2D(tLava, vLavaW.xz * 0.03).rgb * vec3(2.2, 1.1, 0.4) * (0.85 + 0.15 * sin(uLavaTime * 1.5 + vLavaW.z * 0.1));
          vec3 burnt = mix(rock * (0.35 + 0.65 * (outgoingLight.r + outgoingLight.g + outgoingLight.b) / 1.5) + glow, lavaCol, pool);
          outgoingLight = mix(outgoingLight, burnt, burn);
        }
        outgoingLight += vec3(1.0, 0.35, 0.05) * lavaRing(vLavaW.xz) * 0.9;`;
    } else {
      frag = `
        float burn = lavaBurn(vLavaW.xz);
        float ember = step(0.93, fract(sin(dot(floor(vLavaW.xz * 0.5), vec2(12.9898, 78.233))) * 43758.5453));
        vec3 charred = outgoingLight * vec3(0.16, 0.12, 0.1) + vec3(0.9, 0.25, 0.04) * ember * (0.6 + 0.4 * sin(uLavaTime * 5.0 + vLavaW.y));
        outgoingLight = mix(outgoingLight, charred, burn);
        outgoingLight += vec3(1.0, 0.35, 0.05) * lavaRing(vLavaW.xz) * 0.5;`;
    }
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${GLSL}`)
      .replace('#include <opaque_fragment>', `${frag}\n#include <opaque_fragment>`);
  };
  mat.needsUpdate = true;
}

/** Fait avancer la vague (m/s) ; renvoie la part du monde transformée (0..1) autour d'un point. */
export function updateLava(dt, speed, x, z) {
  const u = LAVA.uniforms;
  u.uLavaTime.value += dt;
  if (u.uLavaR.value > -100) u.uLavaR.value += speed * dt;
  const d = Math.hypot(x - u.uLavaCenter.value.x, z - u.uLavaCenter.value.y);
  return THREE.MathUtils.smoothstep(u.uLavaR.value - d, 0, WIDTH);
}

/** Lance la vague depuis le centre. */
export function startLava() {
  LAVA.uniforms.uLavaR.value = 0;
}
