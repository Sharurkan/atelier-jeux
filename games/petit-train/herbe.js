// Herbe en volume (version PC) : des dizaines de milliers de touffes, brin par brin, autour de la cabine.
// Une vue du dessus, faite par la carte graphique, dit où le sol est visible (ni ballast, ni route, ni quai, ni maison) et à
// quelle hauteur. La couleur et la densité viennent de la photo aérienne ; la hauteur des brins, de la distance aux voies.
import { THREE } from '@kit/three.js';
import { hash2 } from './sol.js';
import { PHOTO } from './photosol.js';

const CADRE = 300, PX = 1500, PAS_VOIE = 2; // m, pixels, m par case de la carte des voies
const ANNEAUX = [ // écart entre touffes (m), touffes par côté, brins, largeur, distances de début et de fin
  { pas: 0.21, n: 240, brins: 9, larg: 0.0075, d0: 0, d1: 23 },
  { pas: 0.5, n: 300, brins: 8, larg: 0.017, d0: 20, d1: 72 },
  { pas: 1.15, n: 250, brins: 7, larg: 0.04, d0: 66, d1: 140 },
];

const VS = /* glsl */`
uniform sampler2D uVueH, uVoieH, uPhoto, uLoin;
uniform vec4 uCadreH; // coin x, z, 1/taille, 0
uniform vec3 uCamH, uPCadre;
uniform vec4 uEn, uVue, uAnneau; // pas, n, d0, d1
uniform vec2 uEnO, uRegard;
uniform float uLarg, uTempsH, uVent, uSouffle, uMouilleH;
attribute vec4 aBrin; // décalage x, z, angle, hauteur
attribute vec2 aCase;
varying vec3 vHerbe;
varying float vHaut;
uvec3 melange( uvec3 v ) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
vec3 alea3( ivec2 p, uint k ) { return vec3( melange( uvec3( uint( p.x + 1000000 ), uint( p.y + 1000000 ), k ) ) >> 8u ) / 16777216.0; }
float grain( vec2 p ) { ivec2 i = ivec2( floor( p ) ); vec2 f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( alea3( i, 7u ).x, alea3( i + ivec2( 1, 0 ), 7u ).x, f.x ), mix( alea3( i + ivec2( 0, 1 ), 7u ).x, alea3( i + ivec2( 1, 1 ), 7u ).x, f.x ), f.y ); }
`;
const CORPS = /* glsl */`
vec3 transformed = vec3( 0.0, -1e4, 0.0 );
vec3 objectNormal = vec3( 0.0, 1.0, 0.0 );
vHerbe = vec3( 0.0 ); vHaut = 0.0;
{
  ivec2 c = ivec2( aCase ) + ivec2( round( ( uCamH.xz / uAnneau.x - aCase ) / uAnneau.y ) ) * int( uAnneau.y );
  vec3 h = alea3( c, 1u ), h2 = alea3( c, 2u );
  vec2 p = ( vec2( c ) + h.xy ) * uAnneau.x, dv = p - uCamH.xz;
  float d = length( dv );
  bool bon = d < uAnneau.w && d > uAnneau.z * ( 0.93 + 0.14 * h.z ) && ( dot( dv, uRegard ) > - 2.0 + d * 0.35 );
  if ( bon ) {
    float a0 = h2.x * 6.2831853, ca = cos( a0 ), sa = sin( a0 );
    vec2 b = p + mat2( ca, sa, - sa, ca ) * aBrin.xy * uAnneau.x * 1.1;
    vec2 q = ( b - uCadreH.xy ) * uCadreH.z; q.y = 1.0 - q.y;
    vec4 vu = texture2D( uVueH, q );
    float voie = texture2D( uVoieH, vec2( q.x, 1.0 - q.y ) ).r * 64.0;
    if ( vu.g > 0.98 && voie > 2.3 && q.x > 0.01 && q.y > 0.01 && q.x < 0.99 && q.y < 0.99 ) {
      vec2 pq = ( b - uPCadre.xy ) * uPCadre.z; pq.y = 1.0 - pq.y;
      vec4 pp = textureLod( uPhoto, pq, 1.0 );
      vec3 ph = pp.a > 0.5 ? pp.rgb / pp.a : vec3( 0.09, 0.105, 0.055 );
      ph = max( ph - vec3( 0.010, 0.016, 0.024 ), 0.004 );
      float vert = smoothstep( 0.0, 0.1, ( ph.g - ph.r ) / ( ph.g + ph.r + 1e-4 ) ), lu = clamp( dot( ph, vec3( 0.25, 0.65, 0.1 ) ), 0.02, 0.2 );
      float t1 = grain( p * 0.33 ), t2 = grain( p * 0.085 + 40.0 ), rive = 1.0 - smoothstep( 7.0, 15.0, voie + t2 * 5.0 );
      float dens = mix( 0.02 + 0.2 * smoothstep( 0.55, 0.8, t1 ), 1.0, max( vert, rive ) );
      dens *= smoothstep( 2.4, 4.3, voie + ( t1 - 0.5 ) * 2.4 ) * mix( 1.0, smoothstep( 0.16, 0.42, t1 + t2 * 0.35 ), rive * 0.75 );
      float bord = smoothstep( uAnneau.w, uAnneau.w * 0.86, d * ( 0.97 + 0.06 * h.z ) );
      if ( h2.y < dens * bord ) {
        // pré et semis : court ; abords de la voie : herbes folles, sèches
        float folle = rive * smoothstep( 0.32, 0.72, t1 * 0.6 + t2 * 0.5 + ( h.z - 0.5 ) * 0.2 );
        float H = mix( 0.07 + 0.09 * t1 * t2, 0.12 + 0.62 * folle, rive ) * ( 0.4 + h2.z * h2.z * 1.15 ) * aBrin.w;
        float sec = clamp( mix( 0.12 + 0.3 * t2, 0.45 + 0.5 * folle, rive ) + ( fract( aBrin.z * 7.3 + h.z ) - 0.5 ) * 0.9, 0.0, 1.0 );
        vec3 frais = mix( vec3( 0.86, 1.0, 0.36 ) * lu, vec3( 0.066, 0.085, 0.027 ), 0.45 ) * 1.05;
        frais = mix( frais, dot( frais, vec3( 0.333 ) ) * vec3( 1.5, 1.14, 0.56 ), smoothstep( 0.3, 0.8, t2 * 0.6 + t1 * 0.4 ) * 0.5 );
        vec3 paille = mix( vec3( 0.25, 0.2, 0.115 ), vec3( 0.135, 0.1, 0.06 ), fract( aBrin.z * 3.7 + h.x ) );
        sec = mix( sec, 0.42 + ( t2 - 0.5 ) * 0.6, smoothstep( 25.0, 90.0, d ) * 0.7 ); // au loin, pas de points clairs isolés
        vHerbe = mix( frais, paille, smoothstep( 0.35, 0.9, sec ) ) * ( 0.8 + 0.4 * h.z ) * ( 1.0 - 0.3 * uMouilleH );
        float t = position.y, an = aBrin.z * 6.2831853 + a0;
        vHaut = t;
        vec2 dir = vec2( cos( an ), sin( an ) ), cote = vec2( - dir.y, dir.x );
        // vent : rafales qui traversent les prés, et souffle du train près de la voie
        float rafale = grain( p * 0.06 - vec2( uTempsH * 0.55, uTempsH * 0.3 ) ), fr = sin( uTempsH * ( 2.3 + h.z * 1.7 ) + h.x * 20.0 );
        float souffle = uSouffle * exp( - voie * 0.16 ) * smoothstep( 45.0, 4.0, d );
        vec2 v = vec2( 0.82, 0.57 ) * ( rafale * 0.65 + 0.12 * fr ) * uVent + normalize( dv + 1e-3 ) * souffle * ( 0.7 + 0.5 * sin( uTempsH * 17.0 + h.y * 30.0 ) );
        float pli = ( 0.22 + 0.5 * fract( aBrin.z * 5.1 + h2.x ) ) * ( 1.0 + sec * 0.6 );
        vec2 f = dir * pli + v;
        float lf = length( f );
        float larg = max( uLarg, d * 0.00062 ) * ( 1.0 - t * 0.82 );
        // brin toujours un peu tourné vers la caméra : jamais invisible par la tranche
        vec2 face = normalize( vec2( - dv.y, dv.x ) );
        cote = normalize( mix( cote, dot( cote, face ) < 0.0 ? - face : face, 0.55 ) );
        transformed = vec3( b.x, vu.r - 0.015, b.y );
        transformed.xz += f * H * t * t + cote * position.x * larg;
        transformed.y += H * t * ( 1.0 - 0.28 * min( lf, 1.4 ) * t );
        objectNormal = normalize( vec3( 0.0, 1.0, 0.0 ) + vec3( dir.x, 0.0, dir.y ) * 0.45 + vec3( cote.x, 0.0, cote.y ) * position.x * 0.5 );
      }
    }
  }
}`;

export function createHerbe({ scene, renderer, sol, receveurs, cacher = [], fine = true }) {
  // ---------- Vue du dessus : hauteur du sol (rouge), 1 là où rien ne le couvre (vert) ----------
  const rt = new THREE.WebGLRenderTarget(PX, PX, { type: THREE.HalfFloatType, format: THREE.RGFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const cam = new THREE.OrthographicCamera(-CADRE / 2, CADRE / 2, CADRE / 2, -CADRE / 2, 1, 400);
  cam.up.set(0, 0, -1);
  const plat = (v, decale) => new THREE.ShaderMaterial({
    uniforms: { v: { value: v } }, side: THREE.DoubleSide, polygonOffset: !!decale, polygonOffsetFactor: 0, polygonOffsetUnits: decale,
    vertexShader: 'varying float vY;\n#include <common>\n#include <batching_pars_vertex>\nvoid main() {\n#include <batching_vertex>\n#include <begin_vertex>\n#include <project_vertex>\nvec4 m = vec4( transformed, 1.0 );\n#ifdef USE_BATCHING\nm = batchingMatrix * m;\n#endif\n#ifdef USE_INSTANCING\nm = instanceMatrix * m;\n#endif\nvY = ( modelMatrix * m ).y;\n}',
    fragmentShader: 'varying float vY;\nuniform float v;\nvoid main() { gl_FragColor = vec4( vY, v, 0.0, 1.0 ); }',
  });
  const oui = plat(1, 0), non = plat(0, -40), R = new Set(receveurs), caches = new Set(cacher);
  let cx = 1e9, cz = 1e9;
  const nV = CADRE / PAS_VOIE, dV = new Uint8Array(nV * nV), tV = new THREE.DataTexture(dV, nV, nV, THREE.RedFormat);
  tV.minFilter = tV.magFilter = THREE.LinearFilter; tV.needsUpdate = true;
  const U = {
    uVueH: { value: rt.texture }, uVoieH: { value: tV }, uCadreH: { value: new THREE.Vector4(0, 0, 1 / CADRE, 0) }, uCamH: { value: new THREE.Vector3() }, uRegard: { value: new THREE.Vector2(0, -1) },
    uTempsH: { value: 0 }, uVent: { value: 0.3 }, uSouffle: { value: 0 }, uMouilleH: { value: 0 },
  };
  const masques = [], mats = [];
  // en plusieurs images pour ne pas saccader : d'abord la distance aux voies, ligne par ligne, puis la vue du dessus
  let cours = null;
  const aCote = new Uint8Array(nV * nV);
  function preparer(x, z, lignes) {
    cours ||= { x: Math.round(x / 4) * 4, z: Math.round(z / 4) * 4, j: 0 };
    const x0 = cours.x - CADRE / 2, z0 = cours.z - CADRE / 2;
    for (const fin = Math.min(nV, cours.j + lignes); cours.j < fin; cours.j++) for (let i = 0; i < nV; i++) aCote[cours.j * nV + i] = Math.min(255, sol.distVoie(x0 + (i + 0.5) * PAS_VOIE, z0 + (cours.j + 0.5) * PAS_VOIE) * 4);
    return cours.j === nV;
  }
  function regarder(y) {
    cx = cours.x; cz = cours.z; cours = null;
    const x0 = cx - CADRE / 2, z0 = cz - CADRE / 2;
    dV.set(aCote); tV.needsUpdate = true;
    masques.length = mats.length = 0;
    scene.traverseVisible((o) => {
      if (o === scene) return;
      const m = o.material;
      if (o.isLine || o.isPoints || o.isSprite || caches.has(o) || o.userData.roulant || (o.isMesh && (!m || m.isShaderMaterial || m.transparent || m.depthTest === false))) masques.push(o);
      else if (o.isMesh) mats.push(o, m);
    });
    for (const o of masques) o.visible = false;
    for (let i = 0; i < mats.length; i += 2) { const m = mats[i + 1]; if (m.colorWrite === false) continue; /* couvercle des fosses (creux.js) : cache le terrain au-dessus */ mats[i].material = R.has(Array.isArray(m) ? m[0] : m) ? oui : non; }
    cam.position.set(cx, y + 250, cz); cam.lookAt(cx, 0, cz); cam.updateMatrixWorld();
    const a = renderer.getRenderTarget(), om = renderer.shadowMap.autoUpdate, al = renderer.getClearAlpha(), col = renderer.getClearColor(new THREE.Color());
    renderer.shadowMap.autoUpdate = false; renderer.setClearColor(0, 0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(a); renderer.setClearColor(col, al); renderer.shadowMap.autoUpdate = om;
    for (const o of masques) o.visible = true;
    for (let i = 0; i < mats.length; i += 2) mats[i].material = mats[i + 1];
    U.uCadreH.value.set(x0, z0, 1 / CADRE, 0);
  }

  // ---------- Touffes ----------
  const groupe = new THREE.Group();
  groupe.name = 'herbe';
  groupe.userData.roulant = true; // ignorée par outils/gabarit.js et outils/defauts.js
  for (const [k, A0] of ANNEAUX.entries()) {
    const A = fine ? A0 : { ...A0, pas: A0.pas * 1.5, n: Math.round(A0.n / 1.5), larg: A0.larg * 1.35 };
    if (!fine && k === 2) continue;
    const P = [], B = [], I = [], N = k ? 1 : 2; // segments par brin
    for (let b = 0; b < A.brins; b++) {
      const h = (q) => hash2(b * 13 + k * 71, q), r = Math.sqrt(h(1)), a = h(2) * 6.283, d = [Math.cos(a) * r, Math.sin(a) * r, h(3), 0.6 + 0.65 * h(4)], s = P.length / 3;
      for (let i = 0; i < N; i++) { P.push(-1, i / N, 0, 1, i / N, 0); B.push(...d, ...d); }
      P.push(0, 1, 0); B.push(...d);
      for (let i = 0; i < N; i++) { const q = s + i * 2; if (i < N - 1) I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); else I.push(q, q + 1, q + 2); }
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => +(i % 3 === 1)), 3)); g.setAttribute('aBrin', new THREE.Float32BufferAttribute(B, 4)); g.setIndex(I);
    const c = new Uint16Array(A.n * A.n * 2);
    for (let i = 0; i < A.n * A.n; i++) { c[i * 2] = i % A.n; c[i * 2 + 1] = (i / A.n) | 0; }
    g.setAttribute('aCase', new THREE.InstancedBufferAttribute(c, 2)); g.instanceCount = A.n * A.n;
    const m = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.6 });
    const prop = { uAnneau: { value: new THREE.Vector4(A.pas, A.n, A.d0, Math.min(A.d1, (A.pas * A.n) / 2)) }, uLarg: { value: A.larg } };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U, PHOTO, prop);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VS).replace('#include <beginnormal_vertex>', CORPS).replace('#include <begin_vertex>', '');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHerbe;\nvarying float vHaut;')
        .replace('#include <color_fragment>', 'diffuseColor.rgb = vHerbe * ( 0.42 + 0.78 * vHaut );')
        // un brin s'éclaire comme le sol, des deux côtés
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;');
    };
    m.customProgramCacheKey = () => 'herbe3d';
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false; o.receiveShadow = true;
    groupe.add(o);
  }
  scene.add(groupe);
  const pC = new THREE.Vector3(), dC = new THREE.Vector3();
  // à appeler juste avant le dessin ; v : vitesse du train (m/s), pluie, orage : 0 à 1
  function update(camera, dt, v = 0, meteo = null) {
    camera.getWorldPosition(pC); camera.getWorldDirection(dC);
    U.uCamH.value.copy(pC); U.uRegard.value.set(dC.x, dC.z).normalize();
    U.uTempsH.value = (U.uTempsH.value + dt) % 3600;
    U.uVent.value = 0.3 + 0.35 * (meteo?.pluie || 0) + 0.5 * (meteo?.orage || 0);
    U.uSouffle.value = Math.min(1.1, v / 32);
    U.uMouilleH.value = meteo?.mouille || 0;
    groupe.visible = pC.y < 45;
    // le cadre avance avec la vue : 35 m devant
    const x = pC.x + dC.x * 35, z = pC.z + dC.z * 35;
    const loin = Math.hypot(x - cx, z - cz);
    if (groupe.visible && (cours || loin > 20)) {
      if (loin > 80) cours = null;
      if (preparer(x, z, loin > 80 ? nV : 15)) regarder(pC.y);
    }
  }
  return { update, groupe, refaire() { cx = 1e9; cours = null; }, vue: rt };
}
