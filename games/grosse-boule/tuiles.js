// Le monde des tuiles magnétiques : plastique transparent coloré, lumière colorée au sol, tours, route qui s'assemble toute seule.
import { THREE } from '@kit/three.js';
import { SOLEIL } from './lumiere.js';

export const TEINTES = ['#ff3b4e', '#ff8a1f', '#ffd21f', '#2fc25b', '#22b8e6', '#3b62f0', '#9a45e8', '#ff5fb0'];
const PI = Math.PI, C = new THREE.Color(), V = new THREE.Vector3(), E = new THREE.Vector3(), Q = new THREE.Quaternion(), M4 = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);

// Cadre épais, quatre facettes en pointe de diamant : bd = distance à chacun des 4 bords (0 à 1)
const MOTIF = `
  float dB = min(min(bdi.x, bdi.y), min(bdi.z, bdi.w)), cadre = 1. - smoothstep(.06, .085, dB);
  float facette = dB == bdi.x ? .74 : dB == bdi.y ? 1.02 : dB == bdi.z ? .88 : 1.24;`;
// route : le motif suit la distance et l'écart (attribut su, en tuiles)
export function matTuile(route = false) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 0.12, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = `${route ? 'attribute vec2 su; varying vec2 vSu;' : 'attribute vec4 bd; varying vec4 vBd;'}\n${sh.vertexShader}`
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n ${route ? 'vSu = su;' : 'vBd = bd;'}`);
    sh.fragmentShader = `${route ? 'varying vec2 vSu;' : 'varying vec4 vBd;'}\n${sh.fragmentShader}`
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${route ? 'vec4 bdi = vec4(fract(vSu), 1. - fract(vSu));' : 'vec4 bdi = vBd;'} ${MOTIF}
        diffuseColor.rgb *= mix(facette, .92, cadre);
        diffuseColor.a = mix(${route ? '.66' : '.5'}, .94, cadre);`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * mix(.34, .16, cadre);')
      // les bords vus de biais et les reflets sont moins transparents, comme du vrai plastique
      .replace('#include <opaque_fragment>', `float biais = 1. - abs(dot(normal, normalize(vViewPosition)));
        diffuseColor.a = clamp(diffuseColor.a + .3 * biais * biais * biais + dot(reflectedLight.directSpecular + reflectedLight.indirectSpecular, vec3(.3)), 0., 1.);
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => `tuile${route}`;
  mat.userData.tuile = true;
  return mat;
}
// Lumière colorée : la même forme, projetée au sol dans la direction du soleil
export function matLumiere(ySol, route = false) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.MultiplyBlending, premultipliedAlpha: true,
    vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: `${route ? 'attribute vec2 su; varying vec2 vSu;' : 'attribute vec4 bd; varying vec4 vBd;'} varying vec3 vC; varying float vL;
      void main(){ vec4 p = vec4(position, 1.); vC = color; ${route ? 'vSu = su;' : 'vBd = bd;'}
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
        #endif
        #ifdef USE_INSTANCING_COLOR
          vC *= instanceColor;
        #endif
        p = modelMatrix * p; p.xz -= vec2(${(SOLEIL.x / SOLEIL.y).toFixed(4)}, ${(SOLEIL.z / SOLEIL.y).toFixed(4)}) * max(0., p.y - ${ySol.toFixed(3)}); p.y = ${(ySol + 0.05).toFixed(3)};
        p = viewMatrix * p; vL = length(p.xyz); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `varying vec3 vC; varying float vL; ${route ? 'varying vec2 vSu;' : 'varying vec4 vBd;'}
      void main(){ ${route ? 'vec4 bdi = vec4(fract(vSu), 1. - fract(vSu));' : 'vec4 bdi = vBd;'} ${MOTIF}
        gl_FragColor = vec4(mix(vC, vec3(1.), .3), 1.);
        #include <colorspace_fragment>
        gl_FragColor = vec4(mix(vec3(1.), gl_FragColor.rgb * mix(1.1, .82, cadre), .34 * smoothstep(330., 80., vL)), 1.); }`,
  });
  return mat;
}

// ---------- Assembler des tuiles ----------
const COIN = [[0, 0], [1, 0], [1, 1], [0, 1]];
export function tuiles() {
  const p = [], c = [], b = [];
  const pt = (v, hex, d) => { C.set(hex); p.push(v[0], v[1], v[2]); c.push(C.r, C.g, C.b); b.push(...d); };
  const t = {
    carre(A, B, D, F, hex) { // coins dans l'ordre
      const q = [A, B, D, F];
      for (const i of [0, 1, 2, 0, 2, 3]) { const [x, y] = COIN[i]; pt(q[i], hex, [x, y, 1 - x, 1 - y]); }
    },
    tri(A, B, D, hex) { pt(A, hex, [0.86, 0, 0, 1]); pt(B, hex, [0, 0.86, 0, 1]); pt(D, hex, [0, 0, 0.86, 1]); },
    // boîte creuse posée à y, sans fond ; k = première couleur
    cube(x, y, z, l, h, k, cos = 1, sin = 0, toit = true, uni = null) {
      const r = l / 2, P = (a, d, e) => [x + a * cos - e * sin, d, z + a * sin + e * cos], S4 = [[-r, -r], [r, -r], [r, r], [-r, r]];
      for (let i = 0; i < 4; i++) { const [a, e] = S4[i], [a2, e2] = S4[(i + 1) % 4]; t.carre(P(a, y, e), P(a2, y, e2), P(a2, y + h, e2), P(a, y + h, e), uni || TEINTES[(k + i * 2) % 8]); }
      if (toit) t.carre(...S4.map(([a, e]) => P(a, y + h, e)), TEINTES[(k + 5) % 8]);
    },
    toit(x, y, z, l, h, k, n = 4) { // pyramide
      for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * PI * 2, a2 = ((i + 1.5) / n) * PI * 2, R = l / 2 / Math.cos(PI / n); t.tri([x + Math.cos(a) * R, y, z + Math.sin(a) * R], [x + Math.cos(a2) * R, y, z + Math.sin(a2) * R], [x, y + h, z], TEINTES[(k + i) % 8]); }
    },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)).setAttribute('color', new THREE.Float32BufferAttribute(c, 3)).setAttribute('bd', new THREE.Float32BufferAttribute(b, 4));
      g.computeVertexNormals();
      return g;
    },
  };
  return t;
}

// ---------- Décor ----------
const forme = (f) => { const t = tuiles(); f(t); return t.geo(); };
export const maisonTuiles = (k) => forme((t) => { t.cube(0, 0, 0, 3, 3, k, 1, 0, false); t.toit(0, 3, 0, 3, 2.4, k + 3); });
export const chateauTuiles = () => forme((t) => {
  for (const [x, z, n] of [[-4.5, -4.5, 4], [4.5, -4.5, 3], [4.5, 4.5, 4], [-4.5, 4.5, 3]]) { for (let i = 0; i < n; i++) t.cube(x, i * 3, z, 3, 3, i * 3 + n, 1, 0, false); t.toit(x, n * 3, z, 3, 3.4, n + 1); }
  for (let i = -1; i <= 1; i += 2) for (let j = 0; j < 2; j++) for (const x of [-1.5, 1.5]) { t.carre([x - 1.5, j * 3, i * 4.5], [x + 1.5, j * 3, i * 4.5], [x + 1.5, j * 3 + 3, i * 4.5], [x - 1.5, j * 3 + 3, i * 4.5], TEINTES[(j * 3 + i + x + 9.5) % 8 | 0]); t.carre([i * 4.5, j * 3, x - 1.5], [i * 4.5, j * 3, x + 1.5], [i * 4.5, j * 3 + 3, x + 1.5], [i * 4.5, j * 3 + 3, x - 1.5], TEINTES[(j * 3 + i + x + 11.5) % 8 | 0]); }
  for (let i = 0; i < 5; i++) t.cube(0, i * 3, 0, 3, 3, i * 2, 1, 0, false);
  t.toit(0, 15, 0, 3, 4, 2);
});
export const fuseeTuiles = () => forme((t) => {
  for (let i = 0; i < 4; i++) { const n = 6, R = 1.75, y = 1.5 + i * 3; for (let j = 0; j < n; j++) { const a = (j / n) * PI * 2, b = ((j + 1) / n) * PI * 2; t.carre([Math.cos(a) * R, y, Math.sin(a) * R], [Math.cos(b) * R, y, Math.sin(b) * R], [Math.cos(b) * R, y + 3, Math.sin(b) * R], [Math.cos(a) * R, y + 3, Math.sin(a) * R], TEINTES[(i * 2 + j) % 8]); } }
  t.toit(0, 13.5, 0, 3.03, 4, 0, 6);
  for (let j = 0; j < 3; j++) { const a = (j / 3) * PI * 2, c = Math.cos(a), s = Math.sin(a); t.tri([c * 1.7, 1.5, s * 1.7], [c * 4.6, 0, s * 4.6], [c * 1.7, 5.5, s * 1.7], TEINTES[j * 2]); }
});
export const etoileTuiles = () => forme((t) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2, b = ((i + 1) / 6) * PI * 2, m = (a + b) / 2, P = (r, x) => [Math.cos(x) * r, 0.06, Math.sin(x) * r]; t.tri([0, 0.06, 0], P(1.5, a), P(1.5, b), TEINTES[i]); t.tri(P(1.5, a), P(1.5, b), P(2.8, m), TEINTES[(i + 3) % 8]); } });
export const tuileSeule = (k) => forme((t) => t.carre([-1, 0.05, -1], [1, 0.05, -1], [1, 0.05, 1], [-1, 0.05, 1], TEINTES[k]));

// ---------- Tours sous la route ---------- appuis : [distance]
export function tours(piste, appuis, ySol) {
  const t = tuiles(), l = 3;
  appuis.forEach((s, k) => {
    piste.pos(s, 0, -0.62, V);
    const H = V.y - ySol, n = Math.max(1, Math.round(H / l)), a = piste.cap(s);
    for (let i = 0; i < n; i++) t.cube(V.x, ySol + (i * H) / n, V.z, l, H / n, 0, Math.cos(a), Math.sin(a), false, i % 2 ? '#eaf4ff' : TEINTES[(k * 3) % 8]); // une couleur par tour, une tuile claire sur deux : la route reste la plus vive
  });
  return t.geo();
}

// ---------- La route qui s'assemble ---------- les tuiles flottent, puis se collent devant la boule : clic, clac
export function routeAimantee({ piste, zones, mat, matSol, rng, larg = 2 }) {
  const L = [];
  for (const [s0, s1] of zones) {
    const col = Math.max(2, Math.round(piste.largeur((s0 + s1) / 2) / larg)), n = Math.round((s1 - s0) / larg);
    for (let i = 0; i < n; i++) for (let j = 0; j < col; j++) {
      const s = s0 + ((i + 0.5) * (s1 - s0)) / n, w = piste.largeur(s) / col, u = (j + 0.5 - col / 2) * w;
      L.push({ s, k: 0, i, base: piste.pos(s, u, 0, new THREE.Vector3()), q: new THREE.Quaternion().setFromAxisAngle(UP, -piste.cap(s)), l: w / 2, p: (s1 - s0) / n / 2,
        d: new THREE.Vector3(rng.sign() * rng.range(5, 17), rng.range(-7, 12), rng.range(-12, 12)), axe: new THREE.Vector3(rng.range(-1, 1), rng.range(-1, 1), rng.range(-1, 1)).normalize(), a: rng.range(2, 5), ph: rng.range(0, 6.28), avance: rng.range(0, 5), teinte: (i + j * 3) % 8 });
    }
  }
  const g = forme((t) => t.carre([-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1], '#ffffff'));
  const im = new THREE.InstancedMesh(g, mat, L.length), om = new THREE.InstancedMesh(g, matSol, L.length);
  L.forEach((o, i) => im.setColorAt(i, C.set(TEINTES[o.teinte])));
  om.instanceMatrix = im.instanceMatrix;
  om.instanceColor = im.instanceColor;
  im.frustumCulled = om.frustumCulled = false;
  im.renderOrder = 4;
  im.receiveShadow = true;
  const q2 = new THREE.Quaternion(), ph = { t: 0 };
  return {
    meshes: [im, om],
    // Une rangée se colle : renvoie vrai (pour le bruit)
    maj(joueur) {
      let clic = false;
      for (const o of L) {
        const k = Math.min(1, Math.max(0, (joueur + 34 + o.avance - o.s) / 17));
        if (k === 1 && o.k < 1) clic = true;
        o.k = k;
      }
      return clic;
    },
    dessine(t) {
      ph.t = t;
      L.forEach((o, i) => {
        const r = 1 - o.k, e = r * r * (1 + 1.4 * o.k); // arrive vite, puis se colle
        V.copy(o.base).addScaledVector(o.d, e);
        V.y += Math.sin(t * 1.3 + o.ph) * 0.5 * r;
        Q.copy(o.q).multiply(q2.setFromAxisAngle(o.axe, (o.a + t * 0.5) * e));
        im.setMatrixAt(i, M4.compose(V, Q, E.set(o.l, 1, o.p)));
      });
      im.instanceMatrix.needsUpdate = true;
    },
  };
}
