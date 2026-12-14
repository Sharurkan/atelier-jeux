// Finition d'image : courbe de lumière, couleurs (étalonnage ou LUT .cube), vignette.
//
//   const finish = createFinish(three, { look: 'jouet' });        // après createThree, avant le premier rendu
//   const finish = createFinish(three, { look: 'cine', vignette: 0.5, lut: await loadLUT('./assets/film.cube') });
//
// Deux modes, même rendu à peu de chose près :
//   'direct' (tablette) : calcul glissé dans les matériaux, aucune passe en plus, vignette en CSS. Presque gratuit.
//   'full'   (PC)       : l'image passe par une texture HDR puis une passe finale (LUT exacte, anti-bandes).
// Le mode vient de createThree({ quality }), sinon 'direct' au doigt et 'full' à la souris.
import * as THREE from 'three';
import { LUTCubeLoader } from 'three/addons/loaders/LUTCubeLoader.js';
import { isTouch } from './input.js';

// exposure : luminosité · contrast, saturation : 1 = neutre · warmth : -1 froid, 1 chaud
// shadows, highlights : teinte des ombres et des lumières · vignette : 0 à 1 · tone : 'aces' | 'neutral' | 'none'
export const FINISH_LOOKS = {
  naturel: { tone: 'aces', exposure: 1, contrast: 1, saturation: 1.04, warmth: 0.05, shadows: '#000000', highlights: '#ffffff', vignette: 0.15 },
  jouet: { tone: 'neutral', exposure: 1, contrast: 1.06, saturation: 1.18, warmth: 0.18, shadows: '#0a0612', highlights: '#ffffff', vignette: 0.18 },
  doux: { tone: 'neutral', exposure: 1.02, contrast: 0.92, saturation: 0.95, warmth: 0.25, shadows: '#1a1420', highlights: '#fffaf0', vignette: 0.12 },
  cine: { tone: 'aces', exposure: 1.05, contrast: 1.1, saturation: 0.94, warmth: 0.1, shadows: '#04101a', highlights: '#fff6e6', vignette: 0.4 },
  nuit: { tone: 'aces', exposure: 0.9, contrast: 1.08, saturation: 0.85, warmth: -0.45, shadows: '#050a1e', highlights: '#eef3ff', vignette: 0.45 },
};
const TONES = ['none', 'aces', 'neutral'];

/** Lit une LUT au format .cube (Resolve, Photoshop…). À charger avant createFinish. */
export const loadLUT = (url) => new LUTCubeLoader().loadAsync(url);

// ---------- Réglages → matrice 3 x 4 appliquée à la couleur affichée ----------
const LUMA = [0.2126, 0.7152, 0.0722];
const mul = (a, b) => [0, 1, 2].map((i) => [0, 1, 2, 3].map((j) => a[i][0] * b[0][j] + a[i][1] * b[1][j] + a[i][2] * b[2][j] + (j === 3 ? a[i][3] : 0)));
function gradeMatrix(o) {
  const diag = (d, t) => [0, 1, 2].map((i) => [0, 1, 2, 3].map((j) => (j === 3 ? t[i] : i === j ? d[i] : 0)));
  const c = o.contrast, s = o.saturation, w = o.warmth * 0.08;
  const lo = new THREE.Color(o.shadows).getRGB({}, THREE.SRGBColorSpace), hi = new THREE.Color(o.highlights).getRGB({}, THREE.SRGBColorSpace);
  let m = diag([c, c, c], [0.5 - c / 2, 0.5 - c / 2, 0.5 - c / 2]);
  m = mul([0, 1, 2].map((i) => [0, 1, 2, 3].map((j) => (j === 3 ? 0 : LUMA[j] * (1 - s) + (i === j ? s : 0)))), m);
  m = mul(diag([1 + w, 1, 1 - w], [0, 0, 0]), m);
  return mul(diag([hi.r - lo.r, hi.g - lo.g, hi.b - lo.b], [lo.r, lo.g, lo.b]), m);
}
// Meilleure matrice qui imite une LUT (moindres carrés) : sert au mode 'direct'
function fitLUT(lut) {
  const img = lut.texture3D.image, n = img.width, D = img.data, k = D instanceof Uint8Array ? 255 : 1, st = D.length / n ** 3;
  const A = Array.from({ length: 4 }, () => [0, 0, 0, 0, 0, 0, 0]);
  for (let b = 0, i = 0; b < n; b++) for (let g = 0; g < n; g++) for (let r = 0; r < n; r++, i += st) {
    const v = [r / (n - 1), g / (n - 1), b / (n - 1), 1];
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) A[y][x] += v[y] * v[x];
      for (let c = 0; c < 3; c++) A[y][4 + c] += (v[y] * D[i + c]) / k;
    }
  }
  for (let p = 0; p < 4; p++) {
    const d = A[p][p];
    for (let x = 0; x < 7; x++) A[p][x] /= d;
    for (let y = 0; y < 4; y++) if (y !== p) { const f = A[y][p]; for (let x = 0; x < 7; x++) A[y][x] -= f * A[p][x]; }
  }
  return [0, 1, 2].map((c) => [0, 1, 2, 3].map((x) => A[x][4 + c]));
}

// ---------- Les mêmes courbes, en GLSL et en JS (couleur du ciel et de la brume) ----------
const GLSL = /* glsl */`
vec3 kitTone0( vec3 c ) { return c; }
vec3 kitTone1( vec3 c ) { // ACES (Stephen Hill), comme three.js
  const mat3 I = mat3( 0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777 );
  const mat3 O = mat3( 1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602 );
  c = I * ( c / 0.6 );
  c = ( c * ( c + 0.0245786 ) - 0.000090537 ) / ( c * ( 0.983729 * c + 0.4329510 ) + 0.238081 );
  return O * c;
}
vec3 kitTone2( vec3 c ) { // Neutral (Khronos) : garde les couleurs vives
  float x = min( c.r, min( c.g, c.b ) ), o = x < 0.08 ? x - 6.25 * x * x : 0.04;
  c -= o;
  float p = max( c.r, max( c.g, c.b ) );
  if ( p < 0.76 ) return c;
  float d = 0.24, q = 1.0 - d * d / ( p + d - 0.76 ), g;
  c *= q / p;
  g = 1.0 - 1.0 / ( 0.15 * ( p - q ) + 1.0 );
  return mix( c, vec3( q ), g );
}
vec3 kitToScreen( vec3 c ) { c = clamp( c, 0.0, 1.0 ); return mix( 1.055 * pow( c, vec3( 0.41666 ) ) - 0.055, c * 12.92, lessThanEqual( c, vec3( 0.0031308 ) ) ); }
vec3 kitToLinear( vec3 c ) { return mix( pow( c * 0.9478672986 + 0.0521327014, vec3( 2.4 ) ), c * 0.0773993808, lessThanEqual( c, vec3( 0.04045 ) ) ); }
`;
const TONE_JS = {
  none: (c) => c,
  aces(c) {
    const m = (M, v) => M.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
    const v = m([[0.59719, 0.35458, 0.04823], [0.076, 0.90834, 0.01566], [0.0284, 0.13383, 0.83777]], c.map((x) => x / 0.6))
      .map((x) => (x * (x + 0.0245786) - 0.000090537) / (x * (0.983729 * x + 0.432951) + 0.238081));
    return m([[1.60475, -0.53108, -0.07367], [-0.10208, 1.10813, -0.00605], [-0.00327, -0.07276, 1.07602]], v);
  },
  neutral(c) {
    const x = Math.min(...c), o = x < 0.08 ? x - 6.25 * x * x : 0.04;
    c = c.map((v) => v - o);
    const p = Math.max(...c);
    if (p < 0.76) return c;
    const q = 1 - 0.0576 / (p + 0.24 - 0.76), g = 1 - 1 / (0.15 * (p - q) + 1);
    return c.map((v) => (v * q) / p * (1 - g) + q * g);
  },
};
const f = (x) => { const s = (+x).toFixed(6); return s.includes('.') ? s : s + '.0'; };
const glslMatrix = (m) => `mat3( ${[0, 1, 2].map((j) => m.map((r) => f(r[j])).join(', ')).join(', ')} ) * c + vec3( ${m.map((r) => f(r[3])).join(', ')} )`;

// Remplace le fond uni et la brume pendant un rendu. Recalcul seulement quand la couleur change.
function skySwap(scene, change) {
  const slot = () => ({ target: null, keep: new THREE.Color(), seen: new THREE.Color(-1, 0, 0), out: new THREE.Color() }), slots = [slot(), slot()];
  const apply = (s, color) => {
    s.target = color;
    if (!color) return;
    s.keep.copy(color);
    if (!s.seen.equals(color)) { s.seen.copy(color); change(color, s.out); }
    color.copy(s.out);
  };
  return {
    on() { apply(slots[0], scene.background?.isColor ? scene.background : null); apply(slots[1], scene.fog?.color ?? null); },
    off() { for (const s of slots) if (s.target) s.target.copy(s.keep); },
  };
}

/**
 * options : look (voir FINISH_LOOKS), n'importe quel réglage du look, lut (de loadLUT), lutIntensity, mode.
 * Remplace three.render() et three.info(). Réglages figés à la création.
 */
export function createFinish(three, { look = 'naturel', mode, lut = null, lutIntensity = 1, ...custom } = {}) {
  const { renderer, scene, camera, quality } = three;
  const o = { ...FINISH_LOOKS[look], ...custom };
  mode ??= quality?.finish ?? (isTouch ? 'direct' : 'full');
  const tone = Math.max(0, TONES.indexOf(o.tone));
  let matrix = gradeMatrix(o);
  renderer.toneMappingExposure = o.exposure;

  if (mode === 'direct') {
    if (lut) {
      const fit = fitLUT(lut);
      matrix = matrix.map((r, i) => mul(fit, matrix)[i].map((v, j) => r[j] + (v - r[j]) * lutIntensity));
    }
    // three.js prévoit une courbe « sur mesure » : on y met la nôtre, elle est compilée avec chaque matériau
    const chunk = THREE.ShaderChunk;
    const ref = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
    if (!chunk.tonemapping_pars_fragment.includes(ref)) console.error('kit/finish : three.js a changé, finition ignorée');
    chunk.tonemapping_pars_fragment = chunk.tonemapping_pars_fragment.replace(ref, `${GLSL}
vec3 CustomToneMapping( vec3 color ) {
  vec3 c = kitToScreen( kitTone${tone}( color * toneMappingExposure ) );
  return kitToLinear( clamp( ${glslMatrix(matrix)}, 0.0, 1.0 ) );
}`);
    renderer.toneMapping = THREE.CustomToneMapping;
    let shade = null;
    if (o.vignette > 0) {
      shade = document.createElement('div');
      shade.style.cssText = `position:absolute;inset:0;pointer-events:none;background:radial-gradient(farthest-corner,transparent 45%,rgba(0,0,0,${(o.vignette * 0.75).toFixed(3)}) 100%)`;
      renderer.domElement.after(shade);
    }
    // three.js n'applique rien au fond uni ni à la brume : on les étalonne ici, le temps du rendu
    const swap = skySwap(scene, (color, out) => {
      color.getRGB(out, THREE.SRGBColorSpace);
      out.setRGB(...matrix.map((r) => Math.min(1, Math.max(0, r[0] * out.r + r[1] * out.g + r[2] * out.b + r[3]))), THREE.SRGBColorSpace);
    });
    const draw = three.render;
    three.render = () => { swap.on(); draw(); swap.off(); };
    return { mode, options: o, dispose() { shade?.remove(); three.render = draw; } };
  }

  // ---------- 'full' : texture HDR puis passe finale ----------
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const target = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: quality?.samples ?? 4 });
  const n = lut ? lut.texture3D.image.width : 2;
  const material = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: {
      tImage: { value: target.texture }, tLut: { value: lut?.texture3D ?? null }, uLut: { value: lutIntensity },
      uExposure: { value: o.exposure }, uVignette: { value: o.vignette },
    },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
    fragmentShader: `precision highp sampler3D;
uniform sampler2D tImage; uniform float uExposure, uVignette, uLut; varying vec2 vUv;
${lut ? 'uniform sampler3D tLut;' : ''}
${GLSL}
void main() {
  vec3 c = kitToScreen( kitTone${tone}( texture2D( tImage, vUv ).rgb * uExposure ) );
  c = clamp( ${glslMatrix(matrix)}, 0.0, 1.0 );
  ${lut ? `c = mix( c, texture( tLut, c * ${f((n - 1) / n)} + ${f(0.5 / n)} ).rgb, uLut );` : ''}
  float d = length( ( vUv - 0.5 ) * 2.0 ) / 1.41421;
  c *= 1.0 - uVignette * 0.75 * smoothstep( 0.45, 1.0, d );
  // bruit d'un demi-niveau : pas de bandes dans les ciels
  c += ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) - 0.5 ) / 255.0;
  gl_FragColor = vec4( c, 1.0 );
}`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const flat = new THREE.Scene().add(quad), eye = new THREE.Camera(), last = { calls: 0, tris: 0 };
  // Fond et brume : couleur inversée par la courbe, pour retrouver à l'écran celle choisie par le jeu
  const curve = TONE_JS[TONES[tone]], swap = skySwap(scene, (color, out) => {
    const want = [color.r, color.g, color.b].map((x) => Math.min(0.95, Math.max(0.001, x)));
    let x = [...want];
    for (let k = 0; k < 60; k++) { const y = curve(x); x = x.map((v, i) => Math.min(8, v * (want[i] / Math.max(1e-4, y[i])) ** 0.7)); }
    out.setRGB(...x.map((v) => v / o.exposure));
  });
  const draw = three.render, info = three.info;
  three.render = () => {
    three.tick?.();
    renderer.getDrawingBufferSize(size);
    if (size.x !== target.width || size.y !== target.height) target.setSize(size.x, size.y);
    renderer.setRenderTarget(target);
    swap.on();
    renderer.render(scene, camera);
    swap.off();
    last.calls = renderer.info.render.calls + 1;
    last.tris = renderer.info.render.triangles;
    renderer.setRenderTarget(null);
    renderer.render(flat, eye);
  };
  three.info = () => ({ ...info(), ...last });
  return { mode, options: o, dispose() { target.dispose(); material.dispose(); quad.geometry.dispose(); three.render = draw; three.info = info; } };
}
