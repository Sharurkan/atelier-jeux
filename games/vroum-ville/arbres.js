// Arbres d'été en « imposteurs » : un rectangle tourné vers la caméra, avec la photo prise du bon côté (8 angles, rendues par
// outils/arbres_ete.py). Toute la forêt tient en un appel de dessin, 2 triangles par arbre. Les ombres sont vues du soleil.
import { THREE } from '@kit/three.js';
import { SOLEIL } from './ciel.js';
import info from './assets/arbres.json';

const VUES = 8, NOMS = Object.keys(info.sprites);
const VERTEX = (vers) => /* glsl */`
  vec4 centre = modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
  vec3 axeX = ( modelMatrix * instanceMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz;
  float sx = length( axeX ), sy = length( ( modelMatrix * instanceMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
  vec2 vers = ${vers};
  vers /= max( length( vers ), 1e-4 );
  vec3 droite = vec3( vers.y, 0.0, - vers.x );
  vec3 monde = centre.xyz + droite * position.x * sx + vec3( 0.0, position.y * sy, 0.0 );
  monde += vec3( 0.03, 0.0, 0.02 ) * position.y * position.y * sin( uT * 1.2 + centre.x * 0.2 + centre.z * 0.13 ) * step( 0.5, sy );
  vec4 mvPosition = viewMatrix * vec4( monde, 1.0 );
  gl_Position = projectionMatrix * mvPosition;
  float f = fract( ( atan( vers.x, vers.y ) - atan( - axeX.z, axeX.x ) ) / 6.2831853 ) * ${VUES}.0, k0 = floor( f );
  vMelange = smoothstep( 0.3, 0.7, f - k0 );
  int base = int( aSprite + 0.5 ) * ${VUES};
  vec4 r0 = uVues[ base + int( k0 ) ], r1 = uVues[ base + int( mod( k0 + 1.0, ${VUES}.0 ) ) ];
  vUv0 = r0.xy + uv * r0.zw;
  vUv1 = r1.xy + uv * r1.zw;`;

export const chargerArbres = () => new THREE.TextureLoader().loadAsync(new URL('./assets/arbres.webp', import.meta.url).href);

// liste : [{ x, z, h (hauteur en m), nom, rot, clair }]
export function creerArbres(scene, liste, texture) {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const vues = [];
  for (const n of NOMS) for (const v of info.sprites[n].vues) vues.push(new THREE.Vector4(...v));
  const u = { uVues: { value: vues }, uSoleil: { value: SOLEIL }, uT: { value: 0 } };
  const decl = `#include <common>
attribute float aSprite; uniform vec4 uVues[ ${vues.length} ]; uniform vec3 uSoleil; uniform float uT;
varying vec2 vUv0; varying vec2 vUv1; varying float vMelange; varying vec3 vJour;`;
  const geo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  geo.setAttribute('aSprite', new THREE.InstancedBufferAttribute(new Float32Array(liste.map((a) => NOMS.indexOf(a.nom))), 1));
  const mat = new THREE.MeshBasicMaterial({ map: texture, alphaToCoverage: true });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', decl).replace('#include <project_vertex>', VERTEX('cameraPosition.xz - centre.xz') + /* glsl */`
  // le houppier est éclairé comme une boule
  vec3 nB = normalize( droite * position.x * 2.0 + vec3( vers.x, 0.0, vers.y ) * sqrt( max( 0.0, 1.0 - position.x * position.x * 3.4 ) ) + vec3( 0.0, position.y * 1.6 - 0.8, 0.0 ) );
  vJour = mix( vec3( 0.42, 0.50, 0.58 ), vec3( 1.55, 1.42, 1.08 ), smoothstep( -0.45, 0.9, dot( nB, uSoleil ) ) );`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vUv0; varying vec2 vUv1; varying float vMelange; varying vec3 vJour;')
      .replace('#include <map_fragment>', /* glsl */`
  vec4 c0 = texture2D( map, vUv0 ), c1 = texture2D( map, vUv1 );
  float a = max( mix( c0.a, c1.a, vMelange ), max( c0.a * ( 1.0 - vMelange ), c1.a * vMelange ) );
  vec2 dx = dFdx( vUv0 * 2048.0 ), dy = dFdy( vUv0 * 2048.0 );
  float lod = 0.5 * log2( max( max( dot( dx, dx ), dot( dy, dy ) ), 1e-8 ) );
  diffuseColor.rgb *= mix( c0.rgb * c0.a, c1.rgb * c1.a, vMelange ) / max( mix( c0.a, c1.a, vMelange ), 0.001 ) * vJour;
  diffuseColor.a = min( 1.0, a * ( 1.15 + max( lod, 0.0 ) * 0.2 ) );`)
      .replace('#include <alphatest_fragment>', 'if ( diffuseColor.a < 0.12 ) discard;');
  };
  const mesh = new THREE.InstancedMesh(geo, mat, liste.length);
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ map: texture, side: THREE.DoubleSide });
  mesh.customDepthMaterial.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', decl).replace('#include <project_vertex>', VERTEX('uSoleil.xz') + '\n  vJour = vec3( 0.0 );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vUv0;').replace('#include <map_fragment>', 'if ( texture2D( map, vUv0 ).a < 0.35 ) discard;');
  };
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), haut = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  liste.forEach((a, i) => {
    const k = info.sprites[a.nom];
    m.compose(p.set(a.x, -0.05, a.z), q.setFromAxisAngle(haut, a.rot), s.set(k.largeur * a.h, k.hauteur * a.h, 1));
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, c.setRGB(a.clair * 1.02, a.clair, a.clair * 0.94));
  });
  mesh.castShadow = true;
  mesh.frustumCulled = false; // les rectangles tournent dans le shader
  scene.add(mesh);
  return { temps(t) { u.uT.value = t; } };
}
