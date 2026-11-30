// Ciel : un dôme qui suit la caméra (1 draw call), dessiné en premier.
// Dégradé horizon -> zénith, soleil bas et halo, nuages qui dérivent (bruit dans le shader).
// L'horizon EST la couleur du brouillard (même objet Color) : le lointain se fond dans le ciel.
import { THREE } from '@kit/three.js';

const vert = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww; // (collé au fond)
}`;

const frag = /* glsl */ `
uniform vec3 uHorizon, uMid, uZenith, uSunDir, uSunCol, uCloudLit, uCloudShade;
uniform float uSun, uClouds, uTime;
varying vec3 vDir;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
  return s;
}
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  // dégradé : reste longtemps chaud près de l'horizon, bleu en haut
  vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.12, h));
  col = mix(col, uZenith, smoothstep(0.06, 0.65, h));
  float sd = max(dot(d, uSunDir), 0.0);
  // halo large + disque
  col += uSunCol * (pow(sd, 6.0) * 0.35 + pow(sd, 90.0) * 0.6) * uSun;
  col = mix(col, uSunCol, smoothstep(0.9992, 0.9996, sd) * uSun);
  // nuages : projetés sur un plafond, plus rares et plus fins vers l'horizon
  if (h > 0.0 && uClouds > 0.0) {
    vec2 uv = d.xz / (h + 0.15) * 1.4 + vec2(uTime * 0.012, uTime * 0.005);
    float n = fbm(uv);
    float c = smoothstep(0.48, 0.72, n) * smoothstep(0.0, 0.22, h) * uClouds;
    vec3 cc = mix(uCloudLit, uCloudShade, smoothstep(0.6, 0.95, n)); // (coeur épais plus sombre)
    cc += uSunCol * pow(sd, 5.0) * 0.45 * uSun; // (bords dorés côté soleil)
    col = mix(col, cc, c * 0.92);
    // voile de cirrus en hauteur
    float ci = noise(uv * vec2(0.35, 3.0) + 7.0);
    col = mix(col, uCloudLit, smoothstep(0.62, 0.95, ci) * smoothstep(0.12, 0.5, h) * 0.25 * uClouds);
  }
  // sous l'horizon : la couleur du brouillard, sans couture
  col = mix(uHorizon, col, smoothstep(-0.01, 0.05, h));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

export function createSky({ scene, look, horizon, radius = 600 }) {
  const c = (hex) => new THREE.Color(hex);
  const base = { mid: c(look.skyMid), zenith: c(look.skyTop), sun: c(look.sunColor), lit: c(look.cloud), shade: c(look.cloudShade) };
  const lava = { mid: c(look.lavaSkyMid), zenith: c(look.lavaSkyTop), sun: c(look.lava), lit: c(look.lavaCloud), shade: c(look.lavaCloudShade) };
  const u = {
    uHorizon: { value: horizon }, // (référence : suit le brouillard sans copie)
    uMid: { value: base.mid.clone() },
    uZenith: { value: base.zenith.clone() },
    uSunDir: { value: new THREE.Vector3(...look.sunDir).normalize() },
    uSunCol: { value: base.sun.clone() },
    uCloudLit: { value: base.lit.clone() },
    uCloudShade: { value: base.shade.clone() },
    uSun: { value: 1 }, uClouds: { value: 1 }, uTime: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, vertexShader: vert, fragmentShader: frag,
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 16), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1000;
  mesh.matrixAutoUpdate = false;
  scene.add(mesh);

  // lavaK 0..1 : monde en lave ; fade 0..1 : sous l'eau / dans le ventre (le ciel disparaît)
  function render(camera, t, lavaK, fadeColor, fade) {
    mesh.position.copy(camera.position);
    mesh.updateMatrix();
    u.uTime.value = t;
    u.uMid.value.copy(base.mid).lerp(lava.mid, lavaK).lerp(fadeColor, fade);
    u.uZenith.value.copy(base.zenith).lerp(lava.zenith, lavaK).lerp(fadeColor, fade);
    u.uSunCol.value.copy(base.sun).lerp(lava.sun, lavaK);
    u.uCloudLit.value.copy(base.lit).lerp(lava.lit, lavaK);
    u.uCloudShade.value.copy(base.shade).lerp(lava.shade, lavaK);
    u.uSun.value = (1 - 0.55 * lavaK) * (1 - fade);
    u.uClouds.value = 1 - fade;
  }
  return { mesh, render };
}
