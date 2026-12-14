// Vie du paysage (version PC) : fumée des cheminées et vols d'oiseaux. Tout bouge dans la carte graphique ; visuel seulement.
import { THREE } from '@kit/three.js';
import { hash2 } from './sol.js';
import { FOYERS } from './maisons.js';

const BRUME = 'uniform vec3 uBrumeV;\nuniform float uPorteeV;\nvec3 brume( vec3 c, float d ) { return mix( uBrumeV, c, exp( - d * 1.25 / uPorteeV ) ); }\n';

export function createVie({ scene, track, sol, ambiance, portee }) {
  const commun = { uT: { value: 0 }, uBrumeV: { value: ambiance.u.uBrume.value }, uPorteeV: { value: portee }, uJour: { value: 1 }, uVentV: { value: 1 } };
  const ajouter = (geo, vertexShader, fragmentShader, plus = {}) => {
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: commun, vertexShader, fragmentShader, ...plus }));
    m.frustumCulled = false; m.userData.roulant = true; m.visible = false;
    scene.add(m);
    return m;
  };
  const instances = (base, max, attr) => {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', base); g.instanceCount = 0;
    for (const [n, k] of attr) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(max * k), k));
    return g;
  };

  // ---------- Fumée ----------
  const MAXF = 26, BOUF = 16;
  const gf = instances(new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3), MAXF * BOUF, [['aPos', 4], ['aRang', 1]]);
  const fumee = ajouter(gf, /* glsl */`
attribute vec4 aPos; attribute float aRang;
uniform float uT, uVentV;
varying vec2 vQ; varying float vA, vD, vS;
void main() {
  float age = fract( uT * ( 0.085 + 0.03 * aPos.w ) + aRang / ${BOUF}.0 + aPos.w * 7.0 );
  float s = fract( aPos.w * 91.7 + aRang * 0.371 );
  vec3 p = aPos.xyz;
  p.y += 5.5 * pow( age, 0.7 ) * ( 0.8 + 0.4 * aPos.w );
  p.xz += vec2( 0.82, 0.57 ) * age * age * 13.0 * uVentV + vec2( sin( uT * 0.9 + aRang ), cos( uT * 0.7 + aRang * 2.0 ) ) * 0.35 * age;
  float r = 0.14 + 1.5 * age, a = s * 6.28 + uT * 0.15;
  vec4 mv = viewMatrix * vec4( p, 1.0 );
  mv.xy += mat2( cos( a ), sin( a ), - sin( a ), cos( a ) ) * position.xy * r;
  vQ = position.xy; vA = smoothstep( 0.0, 0.06, age ) * pow( 1.0 - age, 1.6 ) * 0.46; vD = - mv.z; vS = s;
  gl_Position = projectionMatrix * mv;
}`, BRUME + /* glsl */`
uniform float uJour;
varying vec2 vQ; varying float vA, vD, vS;
void main() {
  float r = length( vQ ), n = 0.75 + 0.25 * sin( vQ.x * 4.0 + vS * 20.0 ) * sin( vQ.y * 4.5 + vS * 33.0 );
  float a = vA * exp( - r * r * 3.2 ) * n * smoothstep( 1.0, 0.75, r );
  if ( a < 0.004 ) discard;
  gl_FragColor = vec4( brume( uBrumeV * 0.55 + vec3( 0.42, 0.43, 0.45 ) * uJour, vD ), a );
}`, { transparent: true, depthWrite: false });
  fumee.renderOrder = 5;

  // ---------- Oiseaux ----------
  // corps (2 triangles) et ailes (4) ; z = part de battement
  const MAXO = 60;
  const aile = (s) => [0, 0, 0.1, s * 0.5, 0, 0.16, 0, 0, -0.12, s * 0.5, 0, 0.16, s * 0.46, 0, -0.1, 0, 0, -0.12, s * 0.5, 0, 0.16, s * 1, 0, -0.04, s * 0.46, 0, -0.1];
  const go = instances(new THREE.Float32BufferAttribute([0, 0, 0.36, 0.06, 0, 0.1, -0.06, 0, 0.1, -0.06, 0, 0.1, 0.06, 0, 0.1, 0.03, 0, -0.32, -0.06, 0, 0.1, 0.03, 0, -0.32, -0.03, 0, -0.32, ...aile(1), ...aile(-1)], 3), MAXO, [['aVol', 4], ['aCentre', 4]]);
  const oiseaux = ajouter(go, /* glsl */`
attribute vec4 aVol; // rayon, vitesse, phase, hauteur
attribute vec4 aCentre; // x, y, z, taille
uniform float uT;
varying float vD;
void main() {
  float sens = aVol.y < 0.0 ? - 1.0 : 1.0, w = aVol.y / aVol.x, a = aVol.z + uT * w;
  float R = aVol.x * ( 1.0 + 0.25 * sin( a * 2.0 + aVol.z * 3.0 ) );
  vec3 c = aCentre.xyz + vec3( cos( a ) * R, aVol.w + sin( a * 3.0 + aVol.z * 5.0 ) * 1.6, sin( a ) * R * 0.7 );
  vec2 f = normalize( vec2( - sin( a ), cos( a ) * 0.7 ) ) * sens;
  float plane = smoothstep( - 0.2, 0.5, sin( uT * 0.45 + aVol.z * 11.0 ) );
  float bat = sin( uT * ( 17.0 + 3.0 * sin( aVol.z * 9.0 ) ) + aVol.z * 20.0 ) * mix( 0.12, 0.85, plane ) + 0.14;
  vec3 p = position * aCentre.w;
  float e = abs( p.x ); p.y = e * sin( bat * ( 0.6 + 0.6 * abs( position.x ) ) ); p.x *= cos( bat * 0.8 );
  vec3 m = c + vec3( f.x, 0.0, f.y ) * p.z + vec3( - f.y, 0.0, f.x ) * p.x + vec3( 0.0, p.y - p.x * 0.25 * sens, 0.0 );
  vec4 mv = viewMatrix * vec4( m, 1.0 ); vD = - mv.z;
  gl_Position = projectionMatrix * mv;
}`, BRUME + 'uniform float uJour;\nvarying float vD;\nvoid main() { gl_FragColor = vec4( brume( vec3( 0.022, 0.022, 0.026 ) * ( 0.2 + uJour ), vD ), 1.0 ); }', { side: THREE.DoubleSide });

  const F = {};
  let der = -1e9, tf = -1e9, sol0 = -1;
  function volees(u) {
    const C = go.attributes.aCentre, V = go.attributes.aVol;
    let n = 0;
    for (let k = -1; k <= 2; k++) { // une volée tous les 700 m environ
      const c = Math.floor(u / 700) + k, h = (q) => hash2(c, q + 500);
      if (h(0) > 0.75) continue;
      const a = (c + h(1)) * 700;
      if (a < 0 || a > track.length) continue;
      track.frame(a, F);
      const l = (h(2) < 0.5 ? -1 : 1) * (25 + 85 * h(3)), x = F.x + F.rx * l, z = F.z + F.rz * l, y = sol.hauteur(x, z), nb = h(4) < 0.35 ? 3 : 8 + Math.floor(h(5) * 12), s = h(6) < 0.5 ? -1 : 1, taille = h(7) < 0.7 ? 0.48 : 0.4;
      for (let i = 0; i < nb && n < MAXO; i++, n++) {
        C.setXYZW(n, x + (hash2(i, c) - 0.5) * 16, y, z + (hash2(i, c + 9) - 0.5) * 16, taille * (0.85 + 0.3 * hash2(i, 3)));
        V.setXYZW(n, 14 + 24 * hash2(i, c + 20), s * (8 + 3 * hash2(i, 5)), hash2(i, c + 30) * 6.283, 13 + 16 * h(8) + 7 * hash2(i, 7));
      }
    }
    go.instanceCount = n; C.needsUpdate = V.needsUpdate = true;
  }
  function cheminees(u) {
    track.frame(u + 130, F);
    const L = [];
    for (const [k, p] of FOYERS) { const d = Math.hypot(p[0] - F.x, p[2] - F.z); if (d > 1500) FOYERS.delete(k); else if (d < 420) L.push([d, p]); }
    L.sort((a, b) => a[0] - b[0]);
    const P = gf.attributes.aPos, R = gf.attributes.aRang, n = Math.min(MAXF, L.length);
    for (let i = 0; i < n; i++) for (let b = 0; b < BOUF; b++) { P.setXYZW(i * BOUF + b, ...L[i][1], (L[i][1][0] * 0.731 + 1e5) % 1); R.setX(i * BOUF + b, b); }
    gf.instanceCount = n * BOUF; P.needsUpdate = R.needsUpdate = true;
  }
  return {
    update(dt, u, e) {
      commun.uT.value = (commun.uT.value + dt) % 7200;
      const jour = 1 - ambiance.nuit;
      commun.uJour.value = 0.03 + 0.97 * jour;
      commun.uVentV.value = 0.6 + 0.9 * (e?.orage || 0) + 0.5 * (e?.pluie || 0);
      tf += dt;
      if (Math.abs(u - der) > 60) { der = u; volees(u); tf = 1e9; }
      if (tf > 3 || FOYERS.size !== sol0) { if (tf > 1) { tf = 0; sol0 = FOYERS.size; cheminees(u); } }
      oiseaux.visible = jour > 0.35 && (e?.pluie || 0) < 0.5 && go.instanceCount > 0;
      fumee.visible = gf.instanceCount > 0;
    },
  };
}
