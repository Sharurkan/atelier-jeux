// Arbres réalistes en « imposteurs » (repris de Turbo Dino) : des arbres Poly Haven (CC0) photographiés
// sous 8 angles, rangés dans un atlas (assets/arbres.webp + arbres.json). Chaque arbre est un rectangle
// tourné vers la caméra qui montre la photo prise du bon côté. Toute la forêt = 1 InstancedMesh, 2 triangles par arbre.
import { THREE } from '@kit/three.js';
import { PARS_LUMIERE } from './ambiance.js';
import info from './assets/arbres.json';

const VUES = 8;
// [sprite, hauteur min, hauteur max, poids, teinte]
export const ESSENCES = {
  feuillu: [['ile_a', 11, 17, 6, [1.0, 1.02, 0.92]], ['petit_arbre', 8, 12, 3, [0.9, 0.98, 0.8]], ['jacaranda', 12, 16, 1, [0.95, 1.0, 0.9]]],
  conifere: [['sapin_a', 16, 24, 1, [0.92, 0.98, 0.86]], ['sapin_b', 13, 19, 1, [0.92, 0.98, 0.86]]],
};

export function createTreeImpostors(max) {
  const texture = new THREE.TextureLoader().load(new URL('./assets/arbres.webp', import.meta.url).href);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const names = Object.keys(info.sprites);
  const vues = [];
  for (const n of names) for (const v of info.sprites[n].vues) vues.push(new THREE.Vector4(...v));
  const mat = new THREE.MeshBasicMaterial({ map: texture, alphaTest: 0.5, alphaToCoverage: true });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uVues = { value: vues };
    sh.uniforms.uTaille = { value: new THREE.Vector2(...info.taille) };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aSprite;
        uniform vec4 uVues[${vues.length}];
        varying vec2 vUv0;
        varying vec2 vUv1;
        varying float vMelange;
        varying vec3 vMonde;`)
      .replace('#include <project_vertex>', `
        vec4 centre = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vec3 axeX = (modelMatrix * instanceMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz;
        float sx = length(axeX), sy = length((modelMatrix * instanceMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
        vec2 versCam = cameraPosition.xz - centre.xz;
        versCam /= max(length(versCam), 1e-4);
        vec3 droite = vec3(versCam.y, 0.0, -versCam.x);
        vec4 mvPosition = viewMatrix * vec4(centre.xyz + droite * position.x * sx + vec3(0.0, position.y * sy, 0.0), 1.0);
        vMonde = centre.xyz + droite * position.x * sx + vec3(0.0, position.y * sy, 0.0);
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
        varying float vMelange;
        varying vec3 vMonde;`)
      .replace('#include <map_fragment>', `
        vec4 c0 = texture2D(map, vUv0), c1 = texture2D(map, vUv1);
        float bruit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        vec4 sampledDiffuseColor = vMelange > bruit ? c1 : c0;
        vec2 ddx = dFdx(vUv0 * uTaille), ddy = dFdy(vUv0 * uTaille);
        float lod = 0.5 * log2(max(max(dot(ddx, ddx), dot(ddy, ddy)), 1e-8));
        sampledDiffuseColor.a = min(1.0, sampledDiffuseColor.a * (1.0 + max(lod, 0.0) * 0.35));
        diffuseColor *= sampledDiffuseColor;
        diffuseColor.rgb *= aFond + lampesEn(vMonde.xz) * 0.35 * smoothstep(11.0, 2.0, vMonde.y) + phareEn(vMonde, normalize(cameraPosition - vMonde)) * 0.16;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + PARS_LUMIERE);
  };
  const geo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const sprites = new Float32Array(max);
  geo.setAttribute('aSprite', new THREE.InstancedBufferAttribute(sprites, 1));
  const mesh = new THREE.InstancedMesh(geo, mat, max);
  mesh.frustumCulled = false; // les rectangles tournent dans le shader
  mesh.count = 0;
  const tmpM = new THREE.Matrix4();
  const tmpQ = new THREE.Quaternion();
  const tmpV = new THREE.Vector3();
  const tmpS = new THREE.Vector3();
  const tmpC = new THREE.Color();
  const UP = new THREE.Vector3(0, 1, 0);

  // Pose l'arbre i : essence [nom, hMin, hMax, poids, teinte], t (0..1) pour la taille, rot, luminosité
  function set(i, x, y, z, ess, t, rot, light) {
    const s = info.sprites[ess[0]];
    const h = ess[1] + (ess[2] - ess[1]) * t;
    tmpQ.setFromAxisAngle(UP, rot);
    mesh.setMatrixAt(i, tmpM.compose(tmpV.set(x, y + s.bas * h - 0.15, z), tmpQ, tmpS.set(s.largeur * h, s.hauteur * h, 1)));
    const c = ess[4];
    mesh.setColorAt(i, tmpC.setRGB(c[0] * light, c[1] * light, c[2] * light, THREE.SRGBColorSpace));
    sprites[i] = names.indexOf(ess[0]);
  }
  function commit(n) {
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    geo.attributes.aSprite.needsUpdate = true;
  }
  const pick = (list, r) => {
    let t = r * list.reduce((s, e) => s + e[3], 0);
    for (const e of list) if ((t -= e[3]) <= 0) return e;
    return list[list.length - 1];
  };
  return { mesh, set, commit, pick };
}
