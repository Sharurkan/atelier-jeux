// Eau « réaliste » sans texture : la surface reste plate (pas de sommets en plus), mais le shader
// calcule des vagues (somme de houles qui défilent + clapot fin) pour perturber la normale.
// Ça donne : reflets du ciel au loin (Fresnel), transparence quand on regarde vers le bas,
// éclats du soleil qui scintillent (spéculaire Phong sur les vagues) et des crêtes plus claires.
// Un seul uniform de temps partagé par toutes les eaux du jeu : water.tick(dt) dans update().
import { THREE } from '@kit/three.js';

const uTime = { value: 0 };
/** Temps des vagues (partagé avec les reflets au fond du lac). */
export const waterTime = uTime;

/**
 * Matériau d'eau. `extra(sh)` permet d'ajouter un patch de shader en plus (ex : découpe de la mer).
 * scale : taille des vagues (m), alpha : [vu de dessus, rasant].
 */
export function waterMaterial({ color, deep, sky, scale = 1, alpha = [0.62, 0.96], extra = null, side = THREE.FrontSide }) {
  const mat = new THREE.MeshPhongMaterial({
    color, emissive: color, emissiveIntensity: 0.12, specular: '#9c968a', shininess: 55, // (reflets du soleil discrets)
    transparent: true, depthWrite: false, side,
  });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.uniforms.uSky = { value: new THREE.Color(sky) };
    sh.uniforms.uDeep = { value: new THREE.Color(deep) };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWPos;
        uniform float uTime;
        uniform vec3 uSky, uDeep;
        // pente (d/dx, d/dz) d'une houle : direction d, longueur d'onde l, amplitude a, vitesse s
        vec2 wave(vec2 p, vec2 d, float l, float a, float s, inout float h) {
          float k = 6.2832 / l, f = dot(p, d) * k + uTime * s;
          h += sin(f) * a;
          return d * (cos(f) * a * k);
        }
        float wh;
        vec2 waves(vec2 p) {
          vec2 g = vec2(0.0);
          wh = 0.0;
          float S = ${(1 / scale).toFixed(3)};
          p *= S;
          g += wave(p, vec2(0.80, 0.60), 9.0, 0.10, 1.3, wh);
          g += wave(p, vec2(-0.45, 0.89), 5.3, 0.07, 1.9, wh);
          g += wave(p, vec2(0.97, -0.24), 3.1, 0.040, 2.6, wh);
          g += wave(p, vec2(-0.71, -0.70), 1.7, 0.022, 3.4, wh);
          g += wave(p, vec2(0.20, 0.98), 0.9, 0.012, 4.6, wh);
          g += wave(p + vec2(sin(p.y * 0.7), cos(p.x * 0.6)) * 0.8, vec2(0.6, -0.8), 0.55, 0.008, 6.0, wh);
          return g * S * 1.3;
        }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 wg = waves(vWPos.xz);
        float far = clamp(length(vViewPosition) / 260.0, 0.0, 1.0);
        wg *= 1.0 - far * 0.75; // (au loin : plus lisse, pas de scintillement)
        normal = normalize((viewMatrix * vec4(normalize(vec3(-wg.x, 1.0, -wg.y)), 0.0)).xyz);
        if (!gl_FrontFacing) normal = -normal;`)
      .replace('#include <opaque_fragment>', `
        vec3 vd = normalize(vViewPosition);
        float fres = pow(1.0 - clamp(abs(dot(normal, vd)), 0.0, 1.0), 4.0);
        outgoingLight = mix(outgoingLight, uDeep, (0.5 + 0.35 * far) * (1.0 - fres)); // plus profond (et bleu) au loin
        outgoingLight = mix(outgoingLight, uSky * 1.05, clamp(fres * 0.55, 0.0, 0.55)); // ciel reflété
        outgoingLight *= 0.82 + 0.3 * smoothstep(-0.18, 0.18, wh); // creux plus sombres, crêtes plus claires
        outgoingLight += vec3(0.1) * smoothstep(0.12, 0.24, wh);
        diffuseColor.a = mix(${alpha[0].toFixed(2)}, ${alpha[1].toFixed(2)}, max(fres, far));
        #include <opaque_fragment>`);
    extra?.(sh);
  };
  // (même fonction onBeforeCompile pour toutes les eaux : la clé doit dire ce qui change dans le shader)
  const key = `eau-${scale}-${alpha.join('-')}-${extra ? extra.toString().length : 0}`;
  mat.customProgramCacheKey = () => key;
  return mat;
}

export const water = {
  tick(dt) {
    uTime.value = (uTime.value + dt) % 10000;
  },
};
